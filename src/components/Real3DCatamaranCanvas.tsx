import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GENERATED_MEDIA } from '../lib/catalog';
import { UI_TEXT } from '../lib/i18n';
import type { AtmosphereMode } from '../lib/voyageTimeline';
import type { BrandMode, CatamaranVariant, GpuQualityMode, LocaleCode } from '../lib/types';
import {
  animateCatamaranSailsAndFlag,
  createCatamaranRig,
  type CatamaranRig,
} from '../webgl/catamaranModel';
import { createCoastalEnvironment } from '../webgl/coastalCoastline';
import {
  createOceanMaterial,
  getAtmosphereLighting,
  sampleOceanHeight,
  type OceanLightingParams,
} from '../webgl/oceanShader';
import { createMarineTextures, type MarineTextureSet } from '../webgl/textures';

export type CameraPresetId = 'bow34' | 'orbit360' | 'deck' | 'drone' | 'bowLadder';
export type SeaStateId = 'calm' | 'sailing' | 'party';

interface Real3DCatamaranCanvasProps {
  brand: BrandMode;
  vesselVariant?: CatamaranVariant;
  locale?: LocaleCode;
  atmosphere: AtmosphereMode;
  seaState: SeaStateId;
  cameraPreset: CameraPresetId;
  gpuQuality: GpuQualityMode;
  zenMode: boolean;
  zoomStepSignal?: number;
  onUserOrbitStart?: () => void;
  onWebglCapability?: (supported: boolean) => void;
}

interface PresetPose {
  yaw: number;
  pitch: number;
  dist: number;
  target: [number, number, number];
  autoOrbit: number;
}

const CAMERA_PRESETS: Record<CameraPresetId, PresetPose> = {
  bow34: {
    yaw: 0.62,
    pitch: 0.21,
    dist: 27.2,
    target: [-3.3, 4.1, 0.2],
    autoOrbit: 0.032,
  },
  orbit360: {
    yaw: 0.9,
    pitch: 0.28,
    dist: 24.5,
    target: [0, 3.2, 0],
    autoOrbit: 0.22,
  },
  deck: {
    yaw: -2.45,
    pitch: 0.18,
    dist: 12.2,
    target: [0, 2.7, -2.8],
    autoOrbit: 0.015,
  },
  drone: {
    yaw: 0.85,
    pitch: 0.72,
    dist: 34.0,
    target: [-1.5, 2.2, -2.5],
    autoOrbit: 0.04,
  },
  bowLadder: {
    yaw: 0.36,
    pitch: 0.17,
    dist: 14.5,
    target: [0, 1.4, 7.2],
    autoOrbit: 0.02,
  },
};

function getSeaParams(seaState: SeaStateId) {
  if (seaState === 'calm') {
    return { amp: 0.42, speed: 0.65, wake: 0.12, wind: 0.35 };
  }
  if (seaState === 'party') {
    return { amp: 0.95, speed: 1.15, wake: 0.75, wind: 0.75 };
  }
  return { amp: 1.05, speed: 1.25, wake: 1.0, wind: 1.0 };
}

export const Real3DCatamaranCanvas: React.FC<Real3DCatamaranCanvasProps> = ({
  brand,
  vesselVariant = 'charter_maxi',
  locale = 'es',
  atmosphere,
  seaState,
  cameraPreset,
  gpuQuality,
  zenMode,
  zoomStepSignal = 0,
  onUserOrbitStart,
  onWebglCapability,
}) => {
  const t = UI_TEXT[locale];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglStatus, setWebglStatus] = useState<'initializing' | 'ready' | 'fallback'>(
    'initializing'
  );

  const livePropsRef = useRef({
    brand,
    vesselVariant,
    atmosphere,
    seaState,
    cameraPreset,
    gpuQuality,
    zenMode,
    onUserOrbitStart,
    onWebglCapability,
  });
  livePropsRef.current = {
    brand,
    vesselVariant,
    atmosphere,
    seaState,
    cameraPreset,
    gpuQuality,
    zenMode,
    onUserOrbitStart,
    onWebglCapability,
  };

  const orbitRef = useRef({
    yaw: CAMERA_PRESETS.bow34.yaw,
    pitch: CAMERA_PRESETS.bow34.pitch,
    dist: CAMERA_PRESETS.bow34.dist,
    targetX: CAMERA_PRESETS.bow34.target[0],
    targetY: CAMERA_PRESETS.bow34.target[1],
    targetZ: CAMERA_PRESETS.bow34.target[2],
    goalYaw: CAMERA_PRESETS.bow34.yaw,
    goalPitch: CAMERA_PRESETS.bow34.pitch,
    goalDist: CAMERA_PRESETS.bow34.dist,
    goalTargetX: CAMERA_PRESETS.bow34.target[0],
    goalTargetY: CAMERA_PRESETS.bow34.target[1],
    goalTargetZ: CAMERA_PRESETS.bow34.target[2],
    userDragging: false,
    userControlledUntil: 0,
    lastPreset: cameraPreset,
    lastZen: zenMode,
    lastZoomSignal: zoomStepSignal,
  });

  useEffect(() => {
    const o = orbitRef.current;
    const pose = CAMERA_PRESETS[cameraPreset];
    o.goalYaw = pose.yaw;
    o.goalPitch = pose.pitch;
    o.goalDist = zenMode && cameraPreset === 'bow34' ? 22.0 : pose.dist;
    o.goalTargetX = zenMode && cameraPreset === 'bow34' ? 0 : pose.target[0];
    o.goalTargetY = pose.target[1];
    o.goalTargetZ = pose.target[2];
    o.userControlledUntil = 0;
    o.lastPreset = cameraPreset;
    o.lastZen = zenMode;
  }, [cameraPreset, zenMode]);

  useEffect(() => {
    const o = orbitRef.current;
    const delta = zoomStepSignal - o.lastZoomSignal;
    if (delta !== 0) {
      o.lastZoomSignal = zoomStepSignal;
      o.goalDist = THREE.MathUtils.clamp(o.goalDist - Math.sign(delta) * 3.2, 10.5, 42);
    }
  }, [zoomStepSignal]);

  // Swap livery or vessel hull architecture cleanly without recreating WebGLRenderer
  const rebuildRigFnRef = useRef<
    ((nextBrand: BrandMode, nextVariant: CatamaranVariant) => void) | null
  >(null);
  useEffect(() => {
    rebuildRigFnRef.current?.(brand, vesselVariant);
  }, [brand, vesselVariant]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!probeGl) {
        setWebglStatus('fallback');
        livePropsRef.current.onWebglCapability?.(false);
        return;
      }
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg
        ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        : '';
      const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
        rendererStr
      );

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });

      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      const maxDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(maxDpr);
      renderer.setSize(w, h);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFShadowMap;

      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'pan-y';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const initLighting = getAtmosphereLighting(livePropsRef.current.atmosphere);
      scene.fog = new THREE.FogExp2(initLighting.fogColor, initLighting.fogDensity);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.92;
      roomEnv.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(42, w / h, 0.25, 2200);

      const hemiLight = new THREE.HemisphereLight(0xbbe8f7, 0x16556b, 1.15);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(initLighting.sunColor, 2.75);
      sunLight.position.copy(initLighting.sunDir).multiplyScalar(85);
      if (!isSoftwareGl) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(2048, 2048);
        sunLight.shadow.camera.near = 15;
        sunLight.shadow.camera.far = 175;
        const d = 22;
        sunLight.shadow.camera.left = -d;
        sunLight.shadow.camera.right = d;
        sunLight.shadow.camera.top = d;
        sunLight.shadow.camera.bottom = -d;
        sunLight.shadow.bias = -0.0004;
      }
      scene.add(sunLight);

      const seaBounceLight = new THREE.DirectionalLight(0x5ae2d8, 0.55);
      seaBounceLight.position.set(-22, -6, 26);
      scene.add(seaBounceLight);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      let currentKey = `${livePropsRef.current.brand}:${livePropsRef.current.vesselVariant}`;
      let currentTextures: MarineTextureSet = createMarineTextures(
        livePropsRef.current.brand,
        maxAniso
      );
      let currentRig: CatamaranRig = createCatamaranRig(
        livePropsRef.current.brand,
        currentTextures,
        isSoftwareGl,
        livePropsRef.current.vesselVariant
      );
      scene.add(currentRig.group);

      rebuildRigFnRef.current = (nextBrand: BrandMode, nextVariant: CatamaranVariant) => {
        const nextKey = `${nextBrand}:${nextVariant}`;
        if (nextKey === currentKey) return;
        currentKey = nextKey;
        scene.remove(currentRig.group);
        currentRig.dispose();
        currentTextures.dispose();
        currentTextures = createMarineTextures(nextBrand, maxAniso);
        currentRig = createCatamaranRig(nextBrand, currentTextures, isSoftwareGl, nextVariant);
        scene.add(currentRig.group);
      };

      const oceanSegs = isSoftwareGl ? 68 : 138;
      const oceanGeo = new THREE.PlaneGeometry(420, 420, oceanSegs, oceanSegs);
      oceanGeo.rotateX(-Math.PI / 2);
      const oceanMat = createOceanMaterial(isSoftwareGl);
      const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
      oceanMesh.position.set(0, 0, -25);
      oceanMesh.receiveShadow = !isSoftwareGl;
      scene.add(oceanMesh);

      const coastEnv = createCoastalEnvironment(isSoftwareGl);
      scene.add(coastEnv.group);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Reusable lighting state (zero per-frame allocations)
      const lightingFrame: OceanLightingParams = {
        sunDir: initLighting.sunDir.clone(),
        sunColor: initLighting.sunColor.clone(),
        skyTop: initLighting.skyTop.clone(),
        skyHorizon: initLighting.skyHorizon.clone(),
        deepColor: initLighting.deepColor.clone(),
        shallowColor: initLighting.shallowColor.clone(),
        fogColor: initLighting.fogColor.clone(),
        fogDensity: initLighting.fogDensity,
        exposure: initLighting.exposure,
      };

      let pointerDown = false;
      let lastPx = 0;
      let lastPy = 0;
      const dom = renderer.domElement;

      const onPointerDown = (e: PointerEvent) => {
        pointerDown = true;
        lastPx = e.clientX;
        lastPy = e.clientY;
        orbitRef.current.userDragging = true;
        orbitRef.current.userControlledUntil = performance.now() + 9000;
        dom.setPointerCapture?.(e.pointerId);
        livePropsRef.current.onUserOrbitStart?.();
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!pointerDown) return;
        const dx = e.clientX - lastPx;
        const dy = e.clientY - lastPy;
        lastPx = e.clientX;
        lastPy = e.clientY;
        const o = orbitRef.current;
        o.goalYaw -= dx * 0.0062;
        o.goalPitch = THREE.MathUtils.clamp(o.goalPitch + dy * 0.0048, 0.08, 1.18);
        o.userControlledUntil = performance.now() + 9000;
      };

      const onPointerUp = (e: PointerEvent) => {
        pointerDown = false;
        orbitRef.current.userDragging = false;
        dom.releasePointerCapture?.(e.pointerId);
      };

      const onWheel = (e: WheelEvent) => {
        if (!livePropsRef.current.zenMode && !e.ctrlKey) return;
        e.preventDefault();
        const o = orbitRef.current;
        o.goalDist = THREE.MathUtils.clamp(o.goalDist + e.deltaY * 0.018, 10.5, 42);
      };

      dom.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('wheel', onWheel, { passive: false });

      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const cw = Math.max(320, Math.round(entry.contentRect.width));
          const ch = Math.max(240, Math.round(entry.contentRect.height));
          camera.aspect = cw / ch;
          camera.updateProjectionMatrix();
          renderer.setSize(cw, ch);
        }
      });
      ro.observe(container);

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setWebglStatus('fallback');
        livePropsRef.current.onWebglCapability?.(false);
      };
      const onContextRestored = () => {
        setWebglStatus('ready');
        livePropsRef.current.onWebglCapability?.(true);
      };
      dom.addEventListener('webglcontextlost', onContextLost);
      dom.addEventListener('webglcontextrestored', onContextRestored);

      let disposed = false;
      let rafId = 0;
      let timerId = 0;
      let lastSec = performance.now() * 0.001;
      let simTime = 0;
      let markedReady = false;
      let isTabVisible = !document.hidden;
      let isInViewport = true;
      let isContextLost = false;
      const glCtx = renderer.getContext() as WebGL2RenderingContext;

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      const isPaused = () => disposed || !isTabVisible || !isInViewport || isContextLost;

      const renderFrame = (nowMs: number) => {
        if (disposed) return;

        const nowSec = nowMs * 0.001;
        const rawDt = Math.min(0.05, Math.max(0.001, nowSec - lastSec));
        lastSec = nowSec;

        const {
          atmosphere: curAtmos,
          seaState: curSea,
          cameraPreset: curPreset,
          gpuQuality: curQuality,
        } = livePropsRef.current;

        const timeScale = prefersReducedMotion
          ? 0.08
          : curQuality === 'eco'
          ? 0.65
          : 1.0;
        simTime += rawDt * timeScale;

        if (!isSoftwareGl) {
          const targetDpr =
            curQuality === 'high'
              ? Math.min(window.devicePixelRatio || 1, 2)
              : curQuality === 'eco'
              ? 1
              : Math.min(window.devicePixelRatio || 1, 1.5);
          if (Math.abs(renderer.getPixelRatio() - targetDpr) > 0.05) {
            renderer.setPixelRatio(targetDpr);
          }
        }

        const targetLight = getAtmosphereLighting(curAtmos);
        const lerpK = Math.min(1, rawDt * 4.5);
        lightingFrame.sunDir.lerp(targetLight.sunDir, lerpK).normalize();
        lightingFrame.sunColor.lerp(targetLight.sunColor, lerpK);
        lightingFrame.skyTop.lerp(targetLight.skyTop, lerpK);
        lightingFrame.skyHorizon.lerp(targetLight.skyHorizon, lerpK);
        lightingFrame.deepColor.lerp(targetLight.deepColor, lerpK);
        lightingFrame.shallowColor.lerp(targetLight.shallowColor, lerpK);
        lightingFrame.fogColor.lerp(targetLight.fogColor, lerpK);
        lightingFrame.fogDensity = THREE.MathUtils.lerp(
          lightingFrame.fogDensity,
          targetLight.fogDensity,
          lerpK
        );
        lightingFrame.exposure = THREE.MathUtils.lerp(
          lightingFrame.exposure,
          targetLight.exposure,
          lerpK
        );

        renderer.toneMappingExposure = lightingFrame.exposure;
        sunLight.position.copy(lightingFrame.sunDir).multiplyScalar(85);
        sunLight.color.copy(lightingFrame.sunColor);
        sunLight.intensity = curAtmos === 'sunset' ? 3.1 : 2.65;
        hemiLight.color.copy(lightingFrame.skyHorizon);
        hemiLight.groundColor.copy(lightingFrame.deepColor);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(lightingFrame.fogColor);
          scene.fog.density = lightingFrame.fogDensity;
        }

        const sea = getSeaParams(curSea);
        const bowH = sampleOceanHeight(0, 6.2, simTime, sea.amp, sea.speed);
        const sternH = sampleOceanHeight(0, -6.2, simTime, sea.amp, sea.speed);
        const portH = sampleOceanHeight(-2.7, 0, simTime, sea.amp, sea.speed);
        const stbdH = sampleOceanHeight(2.7, 0, simTime, sea.amp, sea.speed);

        const avgH = (bowH + sternH + portH + stbdH) * 0.25;
        const targetPitch = Math.atan2(sternH - bowH, 12.4) * 0.65;
        const targetRoll = Math.atan2(portH - stbdH, 5.4) * 0.65;

        const boatX = Math.sin(simTime * 0.25) * (curSea === 'sailing' ? 0.55 : 0.35);
        const boatZ = Math.cos(simTime * 0.18) * 0.35;
        const boatYaw = Math.sin(simTime * 0.22) * (curSea === 'calm' ? 0.07 : 0.04);

        currentRig.group.position.set(boatX, avgH - 0.05, boatZ);
        currentRig.group.rotation.set(targetPitch, boatYaw, targetRoll);

        currentRig.partyMatGroup.visible =
          curSea !== 'sailing' && currentRig.variant === 'charter_maxi';
        if (currentRig.partyMatGroup.visible) {
          currentRig.partyMatGroup.position.y =
            sampleOceanHeight(-4.2, -10.8, simTime, sea.amp, sea.speed) - avgH + 0.06;
          currentRig.partyMatGroup.rotation.x = Math.sin(simTime * 1.3) * 0.04;
          currentRig.partyMatGroup.rotation.z = Math.cos(simTime * 1.1) * 0.05;
        }
        currentRig.underwaterLight.intensity = curAtmos === 'sunset' ? 3.2 : 1.4;
        if (currentRig.cabinGlowLight) {
          currentRig.cabinGlowLight.intensity = curAtmos === 'sunset' ? 2.4 : 0.7;
        }

        animateCatamaranSailsAndFlag(currentRig, simTime, sea.wind);

        const u = oceanMat.uniforms;
        u.uTime.value = simTime;
        u.uAmpScale.value = THREE.MathUtils.lerp(u.uAmpScale.value, sea.amp, lerpK);
        u.uSpeedScale.value = THREE.MathUtils.lerp(u.uSpeedScale.value, sea.speed, lerpK);
        u.uWakeStrength.value = THREE.MathUtils.lerp(u.uWakeStrength.value, sea.wake, lerpK);
        u.uSunDir.value.copy(lightingFrame.sunDir);
        u.uSunColor.value.copy(lightingFrame.sunColor);
        u.uSkyTop.value.copy(lightingFrame.skyTop);
        u.uSkyHorizon.value.copy(lightingFrame.skyHorizon);
        u.uDeepColor.value.copy(lightingFrame.deepColor);
        u.uShallowColor.value.copy(lightingFrame.shallowColor);
        u.uFogColor.value.copy(lightingFrame.fogColor);
        u.uFogDensity.value = lightingFrame.fogDensity;
        u.uBoatPos.value.copy(currentRig.group.position);
        u.uBoatYaw.value = boatYaw;

        coastEnv.update(
          simTime,
          currentRig.group.position,
          boatYaw,
          sea.speed,
          sea.wake,
          curAtmos,
          lightingFrame
        );

        const o = orbitRef.current;
        const presetPose = CAMERA_PRESETS[curPreset];
        if (!o.userDragging && nowMs > o.userControlledUntil && !prefersReducedMotion) {
          o.goalYaw += presetPose.autoOrbit * rawDt;
        }

        o.yaw = THREE.MathUtils.damp(o.yaw, o.goalYaw, 4.5, rawDt);
        o.pitch = THREE.MathUtils.damp(o.pitch, o.goalPitch, 4.5, rawDt);
        o.dist = THREE.MathUtils.damp(o.dist, o.goalDist, 4.5, rawDt);
        o.targetX = THREE.MathUtils.damp(o.targetX, o.goalTargetX, 4.5, rawDt);
        o.targetY = THREE.MathUtils.damp(o.targetY, o.goalTargetY, 4.5, rawDt);
        o.targetZ = THREE.MathUtils.damp(o.targetZ, o.goalTargetZ, 4.5, rawDt);

        const cosP = Math.cos(o.pitch);
        const camX = o.targetX + o.dist * Math.sin(o.yaw) * cosP;
        const camY = Math.max(1.2, o.targetY + o.dist * Math.sin(o.pitch));
        const camZ = o.targetZ + o.dist * Math.cos(o.yaw) * cosP;

        camera.position.set(camX, camY, camZ);
        camera.lookAt(o.targetX, o.targetY, o.targetZ);

        renderer.render(scene, camera);

        if (!markedReady) {
          markedReady = true;
          setWebglStatus('ready');
          livePropsRef.current.onWebglCapability?.(true);
        }
      };

      const afterDraw = (onNext: () => void) => {
        if (isPaused()) return;
        if (!isSoftwareGl) {
          rafId = requestAnimationFrame(onNext);
          return;
        }
        const sync = glCtx.fenceSync?.(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          glCtx.flush();
          const poll = () => {
            if (isPaused()) {
              glCtx.deleteSync(sync);
              timerId = 0;
              return;
            }
            const status = glCtx.clientWaitSync(sync, 0, 0);
            if (status === glCtx.TIMEOUT_EXPIRED) {
              timerId = window.setTimeout(poll, 8);
              return;
            }
            glCtx.deleteSync(sync);
            timerId = window.setTimeout(onNext, 75);
          };
          timerId = window.setTimeout(poll, 8);
        } else {
          timerId = window.setTimeout(onNext, 85);
        }
      };

      const loop = () => {
        rafId = 0;
        timerId = 0;
        if (isPaused()) return;
        renderFrame(performance.now());
        afterDraw(loop);
      };

      const resumeLoop = () => {
        if (isPaused() || rafId || timerId) return;
        lastSec = performance.now() * 0.001;
        afterDraw(loop);
      };

      const onVisibilityChange = () => {
        isTabVisible = !document.hidden;
        if (isTabVisible) {
          resumeLoop();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      const io = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          isInViewport = visible;
          if (visible) {
            resumeLoop();
          }
        },
        { threshold: 0.02 }
      );
      io.observe(container);

      const onContextLostGuard = (e: Event) => {
        isContextLost = true;
        onContextLost(e);
      };
      const onContextRestoredGuard = () => {
        isContextLost = false;
        onContextRestored();
        resumeLoop();
      };
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      dom.addEventListener('webglcontextlost', onContextLostGuard);
      dom.addEventListener('webglcontextrestored', onContextRestoredGuard);

      renderFrame(performance.now());
      afterDraw(loop);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
        io.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        ro.disconnect();
        dom.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('wheel', onWheel);
        dom.removeEventListener('webglcontextlost', onContextLostGuard);
        dom.removeEventListener('webglcontextrestored', onContextRestoredGuard);
        rebuildRigFnRef.current = null;
        currentRig.dispose();
        currentTextures.dispose();
        coastEnv.dispose();
        oceanGeo.dispose();
        oceanMat.dispose();
        envRT.dispose();
        renderer.dispose();
      };
    } catch {
      setWebglStatus('fallback');
      livePropsRef.current.onWebglCapability?.(false);
    }
  }, []);

  const fallbackImg =
    brand === 'despedidas' || atmosphere === 'sunset'
      ? GENERATED_MEDIA.heroDespedidas
      : GENERATED_MEDIA.heroCatamaran;

  return (
    <div
      data-webgl-ready={webglStatus === 'ready' ? 'true' : 'false'}
      data-webgl-status={webglStatus}
      data-vessel-variant={vesselVariant}
      data-camera-preset={cameraPreset}
      data-sea-state={seaState}
      data-atmosphere={atmosphere}
      className="absolute inset-0 z-0 overflow-hidden select-none"
    >
      <img
        src={fallbackImg}
        alt={t.heroImgAlt}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className={`h-full w-full object-cover object-center transition-opacity duration-500 ${
          webglStatus === 'ready' ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      />

      <div
        ref={mountRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        aria-label={t.heroCanvasAria}
      />
    </div>
  );
};
