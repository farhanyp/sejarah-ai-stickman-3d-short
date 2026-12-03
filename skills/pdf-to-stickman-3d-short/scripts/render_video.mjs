#!/usr/bin/env node
/**
 * Deterministic headless Chrome frame capturer + ffmpeg MP4 muxer.
 * Expects the target HTML page to expose:
 *   window.__SHORT_READY__ === true
 *   window.__SHORT_META__ = { totalFrames, fps, width, height }
 *   window.renderFrame(frameIndex) -> Promise<void> | void
 *
 * Usage:
 *   node render_video.mjs <http_url_to_scene> <out_dir> [--stills 0,150,450]
 */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawnSync, spawn } from "node:child_process";

const args = process.argv.slice(2);
if (args.length < 2) {
  console.error("Usage: node render_video.mjs <dist_or_html_dir> <out_dir> [--stills 0,150,450]");
  process.exit(1);
}

const serveDir = path.resolve(args[0]);
const outDir = path.resolve(args[1]);
const stillsIdx = args.indexOf("--stills");
const stillsList = stillsIdx >= 0 ? args[stillsIdx + 1].split(",").map((n) => parseInt(n.trim(), 10)) : null;

fs.mkdirSync(outDir, { recursive: true });
const framesDir = path.join(outDir, "frames");
fs.mkdirSync(framesDir, { recursive: true });

// Minimal static server for the Three.js scene folder
const MIME = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  let filePath = path.join(serveDir, urlPath === "/" ? "index.html" : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(serveDir, "index.html");
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}/index.html`;

// Require playwright or puppeteer-core installed in the project or globally
let chromiumLauncher;
try {
  const pw = await import("playwright");
  chromiumLauncher = async () =>
    pw.chromium.launch({
      executablePath: "/usr/bin/google-chrome",
      headless: true,
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-webgl",
        "--ignore-gpu-blocklist",
        "--no-sandbox",
      ],
    });
} catch {
  const pup = await import("puppeteer-core");
  chromiumLauncher = async () =>
    pup.default.launch({
      executablePath: "/usr/bin/google-chrome",
      headless: "new",
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-webgl",
        "--ignore-gpu-blocklist",
        "--no-sandbox",
      ],
    });
}

const browser = await chromiumLauncher();
const page = await browser.newPage();
await page.setViewportSize?.({ width: 1080, height: 1920 }) ?? page.setViewport({ width: 1080, height: 1920 });
page.on("console", (msg) => {
  if (msg.type() === "error") console.error("[browser error]", msg.text());
});

await page.goto(baseUrl, { waitUntil: "networkidle0" }).catch(() => page.goto(baseUrl, { waitUntil: "load" }));
await page.waitForFunction(() => window.__SHORT_READY__ === true, { timeout: 30000 });
const meta = await page.evaluate(() => window.__SHORT_META__);
console.log("Scene ready:", meta);

const targetFrames = stillsList ?? Array.from({ length: meta.totalFrames }, (_, i) => i);

for (const f of targetFrames) {
  await page.evaluate(async (frameIdx) => {
    await window.renderFrame(frameIdx);
  }, f);
  const outPng = stillsList
    ? path.join(outDir, `still_${String(f).padStart(4, "0")}.png`)
    : path.join(framesDir, `frame_${String(f).padStart(5, "0")}.png`);
  await page.screenshot({ path: outPng, type: "png" });
  if (f % 60 === 0 || stillsList) {
    console.log(`Captured frame ${f}/${meta.totalFrames}`);
  }
}

await browser.close();
server.close();

if (!stillsList) {
  const outMp4 = path.join(outDir, "video_silent.mp4");
  const ff = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-framerate",
      String(meta.fps || 30),
      "-i",
      path.join(framesDir, "frame_%05d.png"),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "16",
      outMp4,
    ],
    { stdio: "inherit" }
  );
  if (ff.status !== 0) process.exit(ff.status || 1);
  console.log("Rendered video:", outMp4);
}
