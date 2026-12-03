#!/usr/bin/env node
/**
 * Resumable parallel deterministic headless Chrome renderer for 1080x1920 @ 30fps Three.js Shorts.
 * Usage:
 *   node render_short.mjs --stills 40,220,...
 *   node render_short.mjs --chunks 4 --from 0 --to 2
 *   node render_short.mjs --chunks 4 --from 2 --to 4 --mux
 */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn, spawnSync } from "node:child_process";
import puppeteer from "puppeteer-core";

const ROOT = "/home/antigravity/work/sejarah-ai";
const args = process.argv.slice(2);
const getArg = (flag, def = null) => {
  const i = args.indexOf(flag);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : def;
};
const stillsRaw = getArg("--stills");
const stills = stillsRaw ? stillsRaw.split(",").map((x) => parseInt(x.trim(), 10)) : null;
const totalChunks = parseInt(getArg("--chunks", "4"), 10);
const fromChunk = parseInt(getArg("--from", "0"), 10);
const toChunk = parseInt(getArg("--to", String(totalChunks)), 10);
const doMux = args.includes("--mux");

const CAP_W = 540;
const CAP_H = 960;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".wav": "audio/wav",
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  let fp = path.join(ROOT, urlPath === "/" ? "index.html" : urlPath);
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) fp = path.join(ROOT, "index.html");
  res.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "application/octet-stream" });
  fs.createReadStream(fp).pipe(res);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const url = `http://127.0.0.1:${port}/index.html`;

async function launchPage(w, h) {
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: "new",
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--no-sandbox",
      "--disable-dev-shm-usage",
    ],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  page.on("pageerror", (err) => console.error("[pageerror]", err.message));
  await page.goto(url, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__SHORT_READY__ === true, { timeout: 30000 });
  const meta = await page.evaluate(() => window.__SHORT_META__);
  return { browser, page, meta };
}

const t0 = Date.now();

if (stills) {
  const { browser, page, meta } = await launchPage(CAP_W, CAP_H);
  console.log("QA Scene ready:", meta);
  const qaDir = path.join(ROOT, "qa");
  fs.mkdirSync(qaDir, { recursive: true });
  for (const f of stills) {
    const sf0 = Date.now();
    await page.evaluate((idx) => window.renderFrame(idx), f);
    const outPath = path.join(qaDir, `still_${String(f).padStart(4, "0")}.png`);
    await page.screenshot({ path: outPath, type: "png" });
    console.log(`QA still f=${f} (${Date.now() - sf0} ms) -> ${outPath}`);
  }
  await browser.close();
} else {
  const outDir = path.join(ROOT, "out");
  fs.mkdirSync(outDir, { recursive: true });

  const probe = await launchPage(CAP_W, CAP_H);
  const { totalFrames, fps } = probe.meta;
  await probe.browser.close();

  const chunkSize = Math.ceil(totalFrames / totalChunks);
  console.log(`Rendering chunks [${fromChunk}..${toChunk - 1}] of ${totalChunks} (${totalFrames} frames @ ${fps}fps)`);

  const tasks = [];
  for (let c = fromChunk; c < toChunk; c++) {
    const startF = c * chunkSize;
    const endF = Math.min(totalFrames, (c + 1) * chunkSize);
    if (startF >= endF) continue;
    const chunkPath = path.join(outDir, `part_${c}.mp4`);

    tasks.push(
      (async () => {
        const { browser, page } = await launchPage(CAP_W, CAP_H);
        const ff = spawn(
          "ffmpeg",
          [
            "-y",
            "-v", "error",
            "-f", "image2pipe",
            "-vcodec", "mjpeg",
            "-framerate", String(fps),
            "-i", "pipe:0",
            "-vf", "scale=1080:1920:flags=lanczos",
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "17",
            "-pix_fmt", "yuv420p",
            chunkPath,
          ],
          { stdio: ["pipe", "inherit", "inherit"] }
        );
        const ffDone = new Promise((res, rej) => {
          ff.on("close", (code) => (code === 0 ? res() : rej(new Error(`chunk ${c} ffmpeg exit ${code}`))));
          ff.on("error", rej);
        });

        for (let f = startF; f < endF; f++) {
          await page.evaluate((idx) => window.renderFrame(idx), f);
          const buf = await page.screenshot({ type: "jpeg", quality: 94 });
          if (!ff.stdin.write(buf)) {
            await new Promise((r) => ff.stdin.once("drain", r));
          }
          if ((f - startF) % 150 === 0 || f === endF - 1) {
            const done = f - startF + 1;
            const tot = endF - startF;
            const sec = ((Date.now() - t0) / 1000).toFixed(1);
            console.log(`[chunk ${c}] ${done}/${tot} (${((done / tot) * 100).toFixed(1)}%) | ${sec}s`);
          }
        }
        ff.stdin.end();
        await ffDone;
        await browser.close();
        console.log(`[chunk ${c}] DONE -> ${chunkPath}`);
      })()
    );
  }

  await Promise.all(tasks);

  if (doMux) {
    const chunkFiles = Array.from({ length: totalChunks }, (_, i) => path.join(outDir, `part_${i}.mp4`)).filter((p) =>
      fs.existsSync(p)
    );
    const concatList = path.join(outDir, "concat.txt");
    fs.writeFileSync(concatList, chunkFiles.map((f) => `file '${f}'`).join("\n"), "utf-8");
    const mixWav = path.join(ROOT, "audio", "mix.wav");
    const finalMp4 = path.join(outDir, "final.mp4");

    const mux = spawnSync(
      "ffmpeg",
      [
        "-y",
        "-v", "error",
        "-f", "concat",
        "-safe", "0",
        "-i", concatList,
        "-i", mixWav,
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        "-shortest",
        finalMp4,
      ],
      { stdio: "inherit" }
    );
    if (mux.status !== 0) process.exit(mux.status || 1);
    console.log(`SUCCESS: Muxed ${finalMp4} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
}

server.close();
