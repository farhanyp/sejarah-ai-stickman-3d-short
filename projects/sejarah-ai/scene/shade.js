// Custom Two-Tone World Shader + Lit 2D Character Card Shader (@RicksClips3000 style)
import * as THREE from "three";

export const TONE = {
  uLitCol: { value: new THREE.Vector3(1.5, 1.42, 1.25) },
  uShadeCol: { value: new THREE.Vector3(0.28, 0.27, 0.38) },
  uShadeLift: { value: new THREE.Vector3(0.05, 0.06, 0.12) },
  uLambert: { value: 0.35 },
  uSideK: { value: 0.84 },
  uTerm: { value: 0.18 },
  uSat: { value: 1.08 },
};

export const CHAR_UNI = {
  uCharTint: { value: new THREE.Vector3(1.0, 0.95, 0.92) },
  uCharShade: { value: 0.78 },
  uGrad: { value: 0.16 },
  uSideTint: { value: new THREE.Vector3(0.84, 0.85, 0.98) },
  uRimStrength: { value: 0.0 },
  uRimColor: { value: new THREE.Vector3(1.0, 0.62, 0.22) },
};

const LFB = THREE.ShaderChunk.lights_fragment_begin
  .replace(
    "directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]",
    "sunVis = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]"
  )
  .replace(
    "vDirectionalShadowCoord[ i ] ) : 1.0;",
    "vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= sunVis;"
  );

const TWO_TONE = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float ndl = max( dot( geometryNormal, sunV ), 0.0 );
  float sunTerm = sunVis * smoothstep( 0.0, uTerm, ndl );
  float skyK = mix( uSideK, 1.0, 0.5 + 0.5 * dot( geometryNormal, upV ) );
  vec3 lit = uLitCol * mix( 1.0, ndl, uLambert );
  vec3 alb = max( mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, uSat ), 0.0 );
  // Keep local point/spot light contribution while replacing directional+ambient with crisp two-tone indigo shade
  vec3 extraLights = max( reflectedLight.directDiffuse - ( diffuseColor.rgb * directionalLights[0].color * ndl * sunVis / PI ), vec3( 0.0 ) );
  reflectedLight.directDiffuse = alb * mix( uShadeCol, lit, sunTerm ) * skyK + uShadeLift * ( 1.0 - sunTerm ) + extraLights * 0.85;
  reflectedLight.indirectDiffuse = vec3( 0.0 );
}
#endif
`;

const WORLD_DECL = /* glsl */ `
#include <common>
uniform vec3 uLitCol;
uniform vec3 uShadeCol;
uniform vec3 uShadeLift;
uniform float uLambert;
uniform float uSideK;
uniform float uTerm;
uniform float uSat;
`;

export function twoTone(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, TONE);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", WORLD_DECL)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + TWO_TONE);
  };
  mat.customProgramCacheKey = () => "ricks_twoTone_v1";
  return mat;
}

const CARD_DECL = /* glsl */ `
#include <common>
uniform vec3 uCharTint;
uniform float uCharShade;
uniform float uGrad;
uniform vec3 uSideTint;
uniform float uRimStrength;
uniform vec3 uRimColor;
`;

const CARD_OUT = /* glsl */ `
vec3 tintK = mix( vec3( 1.0 ), uCharTint, 0.55 );
vec3 outgoingLight = diffuseColor.rgb * tintK;
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  float side = sign( sunV.x + 1e-4 ) * smoothstep( 0.0, 0.3, abs( sunV.x ) + 0.15 );
  float uu = clamp( ( vMapUv.x - 0.5 ) / 0.28, -1.0, 1.0 );
  float t = uu * side;
  float dark = smoothstep( -0.15, 0.9, -t );
  vec3 sideK = mix( vec3( 1.0 ), uSideTint, dark * 0.55 );
  // Receive real directional light pools & cast shadows across the 2D character card!
  float shadowMix = mix( uCharShade, 1.04, sunVis );
  outgoingLight *= shadowMix * ( 1.0 - uGrad * dark ) * sideK;
  // Subtle inner warm rim on golden/heroic shots
  #ifdef USE_MAP
  if ( uRimStrength > 0.01 ) {
    vec2 duv = vec2( 0.008 * sign( sunV.x + 1e-4 ), 0.004 );
    float edge = step( texture2D( map, vMapUv + duv ).a, 0.5 );
    float bodyBand = step( 0.22, vMapUv.y ) * step( vMapUv.y, 0.86 );
    outgoingLight += uRimColor * edge * bodyBand * uRimStrength * mix( 0.5, 1.0, sunVis );
  }
  #endif
}
#endif
`;

export function cardShade(mat) {
  mat.emissive.set(0x000000);
  mat.emissiveIntensity = 0;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CHAR_UNI);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", CARD_DECL)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace(
        "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
        CARD_OUT
      );
  };
  mat.customProgramCacheKey = () => "ricks_cardShade_v1";
  return mat;
}

export function blobMaterial(map) {
  return new THREE.MeshBasicMaterial({
    map,
    transparent: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });
}
