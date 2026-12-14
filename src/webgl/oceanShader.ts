import * as THREE from 'three';
import type { AtmosphereMode } from '../lib/voyageTimeline';

export interface OceanLightingParams {
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
  skyTop: THREE.Color;
  skyHorizon: THREE.Color;
  deepColor: THREE.Color;
  shallowColor: THREE.Color;
  fogColor: THREE.Color;
  fogDensity: number;
  exposure: number;
}

export function getAtmosphereLighting(atmosphere: AtmosphereMode): OceanLightingParams {
  if (atmosphere === 'morning') {
    return {
      sunDir: new THREE.Vector3(0.42, 0.45, -0.78).normalize(),
      sunColor: new THREE.Color('#fff4dd'),
      skyTop: new THREE.Color('#277ec0'),
      skyHorizon: new THREE.Color('#b6e4f2'),
      deepColor: new THREE.Color('#043352'),
      shallowColor: new THREE.Color('#18c8be'),
      fogColor: new THREE.Color('#a4dcee'),
      fogDensity: 0.0026,
      exposure: 1.06,
    };
  }
  if (atmosphere === 'sunset') {
    return {
      sunDir: new THREE.Vector3(-0.38, 0.16, -0.91).normalize(),
      sunColor: new THREE.Color('#ff8e4b'),
      skyTop: new THREE.Color('#1b2a52'),
      skyHorizon: new THREE.Color('#f7935c'),
      deepColor: new THREE.Color('#061f36'),
      shallowColor: new THREE.Color('#138f98'),
      fogColor: new THREE.Color('#c87e6c'),
      fogDensity: 0.003,
      exposure: 1.12,
    };
  }
  // afternoon — bright Mediterranean cobalt & crystal turquoise
  return {
    sunDir: new THREE.Vector3(0.32, 0.68, -0.66).normalize(),
    sunColor: new THREE.Color('#fff8e8'),
    skyTop: new THREE.Color('#135ea2'),
    skyHorizon: new THREE.Color('#9ad7ec'),
    deepColor: new THREE.Color('#032a48'),
    shallowColor: new THREE.Color('#14c4ba'),
    fogColor: new THREE.Color('#8ecfe6'),
    fogDensity: 0.0024,
    exposure: 1.08,
  };
}

/**
 * CPU Gerstner height evaluator synchronized with the ocean vertex shader
 * so the catamaran hulls pitch, roll, and heave accurately with the trochoidal waves.
 */
export function sampleOceanHeight(
  x: number,
  z: number,
  time: number,
  ampScale: number,
  speedScale: number
): number {
  const t = time * speedScale;
  const w1 = Math.sin(x * 0.14 + z * 0.09 + t * 1.35) * 0.28;
  const w2 = Math.sin(-x * 0.08 + z * 0.19 + t * 1.75) * 0.18;
  const w3 = Math.cos(x * 0.27 - z * 0.21 + t * 2.25) * 0.09;
  return (w1 + w2 + w3) * ampScale;
}

export function createOceanMaterial(isSoftwareGl: boolean): THREE.ShaderMaterial {
  const initLighting = getAtmosphereLighting('afternoon');

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAmpScale: { value: 1.0 },
      uSpeedScale: { value: 1.0 },
      uSunDir: { value: initLighting.sunDir.clone() },
      uSunColor: { value: initLighting.sunColor.clone() },
      uSkyTop: { value: initLighting.skyTop.clone() },
      uSkyHorizon: { value: initLighting.skyHorizon.clone() },
      uDeepColor: { value: initLighting.deepColor.clone() },
      uShallowColor: { value: initLighting.shallowColor.clone() },
      uFogColor: { value: initLighting.fogColor.clone() },
      uFogDensity: { value: initLighting.fogDensity },
      uBoatPos: { value: new THREE.Vector3(0, 0, 0) },
      uBoatYaw: { value: 0 },
      uWakeStrength: { value: 1.0 },
      uShorePos: { value: new THREE.Vector2(-38, -58) },
      uHighQuality: { value: isSoftwareGl ? 0.0 : 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uAmpScale;
      uniform float uSpeedScale;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      void addGerstner(
        vec2 k,
        float phaseSpeed,
        float amp,
        float steepness,
        vec2 p,
        float t,
        bool useCos,
        inout vec3 disp,
        inout vec3 tangent,
        inout vec3 binormal
      ) {
        float kLen = max(0.0001, length(k));
        vec2 dir = k / kLen;
        float ph = dot(p, k) + t * phaseSpeed;
        float s = useCos ? cos(ph) : sin(ph);
        float c = useCos ? -sin(ph) : cos(ph);

        float q = clamp(steepness, 0.0, 0.85);
        float wa = kLen * amp;

        disp.x += dir.x * (q * amp * c);
        disp.z += dir.y * (q * amp * c);
        disp.y += amp * s;

        tangent += vec3(
          -dir.x * dir.x * q * wa * s,
          dir.x * wa * c,
          -dir.x * dir.y * q * wa * s
        );
        binormal += vec3(
          -dir.x * dir.y * q * wa * s,
          dir.y * wa * c,
          -dir.y * dir.y * q * wa * s
        );
      }

      void main() {
        vec4 worldBase = modelMatrix * vec4(position, 1.0);
        float t = uTime * uSpeedScale;

        vec3 disp = vec3(0.0);
        vec3 tangent = vec3(1.0, 0.0, 0.0);
        vec3 binormal = vec3(0.0, 0.0, 1.0);

        addGerstner(vec2(0.14, 0.09), 1.35, 0.28 * uAmpScale, 0.58, worldBase.xz, t, false, disp, tangent, binormal);
        addGerstner(vec2(-0.08, 0.19), 1.75, 0.18 * uAmpScale, 0.52, worldBase.xz, t, false, disp, tangent, binormal);
        addGerstner(vec2(0.27, -0.21), 2.25, 0.09 * uAmpScale, 0.45, worldBase.xz, t, true, disp, tangent, binormal);
        addGerstner(vec2(0.55, 0.48), -2.9, 0.032 * uAmpScale, 0.35, worldBase.xz, t, false, disp, tangent, binormal);

        worldBase.xyz += disp;
        vWorldPos = worldBase.xyz;
        vNormal = normalize(cross(binormal, tangent));
        if (vNormal.y < 0.0) vNormal = -vNormal;
        vCrest = clamp((disp.y / max(0.2, uAmpScale * 0.55)) * 0.5 + 0.5, 0.0, 1.0);

        gl_Position = projectionMatrix * viewMatrix * worldBase;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyHorizon;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uBoatPos;
      uniform float uBoatYaw;
      uniform float uWakeStrength;
      uniform vec2 uShorePos;
      uniform float uHighQuality;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbmCapillary(vec2 p) {
        float v = 0.0;
        v += 0.62 * noise2(p);
        v += 0.38 * noise2(p * 2.13 + vec2(4.7, -3.1));
        return v;
      }

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        float distCam = length(cameraPosition - vWorldPos);

        // Distance-damped directional wind capillary ripples (prevents aliasing far out)
        float rippleFade = 1.0 - smoothstep(28.0, 185.0, distCam);
        vec2 uvA = vWorldPos.xz * 0.72 + vec2(uTime * 0.24, -uTime * 0.17);
        vec2 uvB = vWorldPos.xz * 1.48 + vec2(-uTime * 0.19, uTime * 0.27);
        float n1 = mix(noise2(uvA), fbmCapillary(uvA), uHighQuality);
        float n2 = mix(noise2(uvB), fbmCapillary(uvB), uHighQuality);
        float eps = 0.18;
        float gx = (noise2(uvA + vec2(eps, 0.0)) - n1) + (noise2(uvB + vec2(eps, 0.0)) - n2) * 0.65;
        float gz = (noise2(uvA + vec2(0.0, eps)) - n1) + (noise2(uvB + vec2(0.0, eps)) - n2) * 0.65;
        vec3 microPerturb = vec3(-gx, 0.0, -gz) * 0.52 * rippleFade;
        vec3 N = normalize(vNormal + microPerturb);

        // Coastal shallow water bathymetry near cove cliffs
        float distShore = length(vWorldPos.xz - uShorePos);
        float coveFactor = 1.0 - smoothstep(14.0, 58.0, distShore);

        // Beer-Lambert water color + animated underwater caustics + backlit wave crest subsurface scatter
        vec3 waterCol = mix(uDeepColor, uShallowColor, coveFactor * 0.88 + vCrest * 0.12);
        float caustic = pow(clamp(1.0 - abs(n1 - n2) * 3.1, 0.0, 1.0), 3.0);
        waterCol += uShallowColor * caustic * (0.1 + coveFactor * 0.48) * rippleFade;

        float sssDir = pow(clamp(dot(V, -uSunDir + N * 0.45), 0.0, 1.0), 3.0);
        float sssCrest = smoothstep(0.45, 0.96, vCrest);
        waterCol += uShallowColor * sssDir * sssCrest * 0.55;

        // Schlick Fresnel reflection (F0 = 0.02 for seawater)
        float NdotV = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);
        vec3 R = reflect(-V, N);
        float skyGrad = clamp(R.y * 0.82 + 0.18, 0.0, 1.0);
        vec3 skyRefl = mix(uSkyHorizon, uSkyTop, skyGrad);

        vec3 color = mix(waterCol, skyRefl, clamp(0.08 + fresnel * 0.86, 0.0, 0.94));

        // Dual-lobe solar glitter path (sharp microfacet + subtle warm sun aura)
        vec3 H = normalize(uSunDir + V);
        float NdotH = max(dot(N, H), 0.0);
        float specTight = pow(NdotH, mix(170.0, 320.0, uHighQuality));
        float specBroad = pow(NdotH, 32.0) * 0.12;
        color += uSunColor * (specTight * 1.65 + specBroad);

        // Boat-local transform for hull ambient occlusion, Kelvin wake & bow splash
        vec2 rel = vWorldPos.xz - uBoatPos.xz;
        float cy = cos(-uBoatYaw);
        float sy = sin(-uBoatYaw);
        vec2 local = vec2(rel.x * cy - rel.y * sy, rel.x * sy + rel.y * cy);

        // Subtle Hull Bridgedeck Contact AO shadow beneath the catamarans
        float hullShadow = exp(-pow(local.x / 3.4, 2.0) - pow(local.y / 8.2, 2.0));
        color *= 1.0 - hullShadow * 0.34;

        // Twin Kelvin Wake V-foam behind stern (+z bow, -z astern)
        float aftDist = -local.y;
        float wakeMask = 0.0;
        if (aftDist > -6.0 && aftDist < 44.0 && uWakeStrength > 0.01) {
          float spread = max(0.0, aftDist + 3.0) * 0.175 + 2.7;
          float portStream = exp(-pow((abs(local.x) - spread) * 0.88, 2.0));
          float centerFoam = exp(-pow(local.x * 0.45, 2.0)) * 0.52;
          float fade = smoothstep(-6.0, 1.2, aftDist) * (1.0 - smoothstep(14.0, 44.0, aftDist));
          float foamNoise = smoothstep(0.32, 0.78, noise2(vWorldPos.xz * 0.78 + vec2(0.0, uTime * 1.45)));
          wakeMask = (portStream + centerFoam) * fade * foamNoise * uWakeStrength;
        }

        // Twin Bow Splash Collar around port & starboard stems
        float portBow = length(local - vec2(-2.75, 6.2));
        float stbdBow = length(local - vec2(2.75, 6.2));
        float bowSplash = (exp(-portBow * 0.78) + exp(-stbdBow * 0.78)) * (0.45 + 0.55 * n1) * uWakeStrength;

        // Shoreline surf foam lapping cove rocks
        float surfBand = smoothstep(23.0, 17.0, distShore) * smoothstep(11.0, 16.5, distShore);
        float surfFoam = surfBand * smoothstep(0.42, 0.75, sin(distShore * 0.9 - uTime * 1.6) * 0.5 + n2 * 0.65);

        // Wave crest whitecaps
        float crestFoam = smoothstep(0.77, 0.96, vCrest) * smoothstep(0.5, 0.85, n1) * 0.42;

        float totalFoam = clamp(wakeMask + bowSplash * 0.85 + surfFoam * 0.8 + crestFoam, 0.0, 0.94);
        vec3 foamColor = mix(vec3(0.88, 0.96, 1.0), uSunColor * 0.32 + vec3(0.72), 0.34);
        color = mix(color, foamColor, totalFoam);

        // Exponential distance fog matching the atmospheric sky horizon
        float fogFactor = 1.0 - exp(-pow(distCam * uFogDensity, 1.85));
        color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
