import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import type { AtmosphereMode } from '../lib/voyageTimeline';
import type { OceanLightingParams } from './oceanShader';

export interface CoastalEnvironment {
  group: THREE.Group;
  sky: Sky;
  buoys: THREE.Group[];
  distantBoats: THREE.Group[];
  sprayPoints: THREE.Points;
  update: (
    elapsed: number,
    boatPos: THREE.Vector3,
    boatYaw: number,
    seaSpeed: number,
    wakeStrength: number,
    atmosphere: AtmosphereMode,
    lighting: OceanLightingParams
  ) => void;
  dispose: () => void;
}

function ridgeNoise(x: number, z: number): number {
  const n1 = Math.sin(x * 0.11 + z * 0.08) * Math.cos(z * 0.13 - x * 0.06);
  const n2 = Math.sin(x * 0.27 - z * 0.23) * 0.5;
  const n3 = Math.cos(x * 0.58 + z * 0.51) * 0.24;
  const crag = Math.abs(Math.sin(x * 0.92 - z * 0.84)) * 0.22;
  return n1 + n2 + n3 - crag;
}

/**
 * Computes the height of the main Cala Futadera / Costa Brava cove headland
 * centered around (-38, -58) with a protected crescent beach bay facing the catamaran.
 */
function sampleCoveCliffHeight(wx: number, wz: number): number {
  const lx = wx - -38;
  const lz = wz - -58;

  const bayDist = Math.hypot(lx - 14, lz - 16);
  const headlandDist = Math.hypot(lx * 0.85, lz * 0.95);

  const ridge = Math.max(0, 1 - headlandDist / 48);
  const rock = ridgeNoise(wx, wz);

  let h = -3.8 + Math.pow(ridge, 1.35) * 28.0 + rock * 2.1 * ridge;

  const coveCarve = Math.exp(-Math.pow(bayDist / 16.5, 2.2));
  h -= coveCarve * 10.5;

  const pointDist = Math.hypot(lx + 18, lz - 12);
  if (pointDist < 17) {
    const pFactor = 1 - pointDist / 17;
    h += Math.pow(pFactor, 1.5) * (9.5 + rock * 1.4);
  }

  return h;
}

export function createCoastalEnvironment(
  isSoftwareGl: boolean
): CoastalEnvironment {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // 1. Preetham/Rayleigh Atmospheric Sky Dome
  const sky = new Sky();
  sky.scale.setScalar(1800);
  group.add(sky);

  // 2. Main Sculpted Costa Brava Granite Headland + Crescent Beach
  const terrainW = 92;
  const terrainD = 84;
  const segW = isSoftwareGl ? 44 : 68;
  const segD = isSoftwareGl ? 40 : 62;
  const cliffGeo = new THREE.PlaneGeometry(terrainW, terrainD, segW, segD);
  cliffGeo.rotateX(-Math.PI / 2);

  const posAttr = cliffGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const offsetX = -42;
  const offsetZ = -62;

  const sandWet = new THREE.Color('#9a7d52');
  const sandDry = new THREE.Color('#dfd0b0');
  const rockWet = new THREE.Color('#44332a');
  const graniteBase = new THREE.Color('#8a7262');
  const graniteDark = new THREE.Color('#5a483d');
  const scrubGreen = new THREE.Color('#3a5c32');
  const oliveScrub = new THREE.Color('#4f6e3c');
  const tmpColor = new THREE.Color();

  const treeSpots: { x: number; y: number; z: number; scale: number }[] = [];

  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getZ(i);
    const wx = lx + offsetX;
    const wz = lz + offsetZ;
    const h = sampleCoveCliffHeight(wx, wz);
    posAttr.setXYZ(i, wx, h, wz);

    // Geological coloring by elevation, damp waterline collar & rocky limestone strata
    const n = THREE.MathUtils.clamp(ridgeNoise(wx * 1.4, wz * 1.4) * 0.45 + 0.5, 0, 1);
    if (h < 0.28) {
      tmpColor.copy(sandWet).lerp(sandDry, THREE.MathUtils.clamp((h + 0.8) / 1.15, 0, 1));
    } else if (h < 1.1) {
      tmpColor.copy(rockWet).lerp(graniteBase, 0.32 + n * 0.35);
    } else if (h < 2.8) {
      tmpColor.copy(graniteBase).lerp(graniteDark, n * 0.48);
    } else if (h < 7.2) {
      tmpColor.copy(graniteBase).lerp(graniteDark, n * 0.78);
    } else {
      const grassMix = THREE.MathUtils.clamp((h - 6.6) / 3.8, 0, 1) * (0.55 + n * 0.45);
      const canopyTone = n > 0.5 ? oliveScrub : scrubGreen;
      tmpColor.copy(graniteDark).lerp(canopyTone, grassMix);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;

    if (h > 5.8 && h < 21.5 && (i * 37) % 13 === 0 && treeSpots.length < 72) {
      treeSpots.push({
        x: wx + ((i % 5) - 2) * 0.55,
        y: h - 0.28,
        z: wz + ((i % 3) - 1) * 0.55,
        scale: 0.72 + ((i * 13) % 12) * 0.055,
      });
    }
  }

  cliffGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  cliffGeo.computeVertexNormals();
  disposables.push(cliffGeo);

  const cliffMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.03,
  });
  disposables.push(cliffMat);

  const cliffMesh = new THREE.Mesh(cliffGeo, cliffMat);
  cliffMesh.receiveShadow = true;
  cliffMesh.castShadow = !isSoftwareGl;
  group.add(cliffMesh);

  // 3. Distant Background Costa Brava Ridge Silhouette (Cap de Tossa Horizon)
  const ridgeGeo = new THREE.PlaneGeometry(185, 62, 40, 20);
  ridgeGeo.rotateX(-Math.PI / 2);
  const rPos = ridgeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const rx = rPos.getX(i) + 64;
    const rz = rPos.getZ(i) - 118;
    const d = Math.hypot((rx - 64) * 0.58, (rz + 118) * 1.15);
    const dome = Math.max(0, 1 - d / 58);
    const ry = -3.2 + Math.pow(dome, 1.4) * 26.5 + ridgeNoise(rx * 0.7, rz * 0.7) * 2.5 * dome;
    rPos.setXYZ(i, rx, ry, rz);
  }
  ridgeGeo.computeVertexNormals();
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0x5c6966,
    roughness: 0.92,
    metalness: 0.0,
  });
  disposables.push(ridgeGeo, ridgeMat);
  group.add(new THREE.Mesh(ridgeGeo, ridgeMat));

  // 4. Instanced Mediterranean Umbrella Pines (Pinus pinea) on Cliff Crown
  if (treeSpots.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.15, 0.28, 3.6, 7);
    trunkGeo.translate(0, 1.8, 0);
    const canopyGeo = new THREE.SphereGeometry(2.1, 10, 7);
    canopyGeo.scale(1.22, 0.48, 1.18);
    canopyGeo.translate(0, 3.7, 0);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x614635, roughness: 0.92 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    disposables.push(trunkGeo, canopyGeo, trunkMat, canopyMat);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeSpots.length);
    const dummy = new THREE.Object3D();
    const pineTones = [
      new THREE.Color('#34582e'),
      new THREE.Color('#426b38'),
      new THREE.Color('#2c4b27'),
      new THREE.Color('#517843'),
    ];

    treeSpots.forEach((spot, idx) => {
      dummy.position.set(spot.x, spot.y, spot.z);
      dummy.rotation.set(((idx % 5) - 2) * 0.03, (idx * 1.17) % (Math.PI * 2), ((idx % 3) - 1) * 0.03);
      dummy.scale.setScalar(spot.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      canopies.setMatrixAt(idx, dummy.matrix);
      canopies.setColorAt(idx, pineTones[idx % pineTones.length]);
    });

    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    group.add(trunks, canopies);
  }

  // 5. Cove Mooring Buoys marking protected anchorage zone
  const buoys: THREE.Group[] = [];
  const buoyGeo = new THREE.SphereGeometry(0.36, 12, 10);
  const buoyBandGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.14, 12);
  const buoyMat = new THREE.MeshStandardMaterial({ color: 0xff9436, roughness: 0.38 });
  const buoyWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.42 });
  disposables.push(buoyGeo, buoyBandGeo, buoyMat, buoyWhiteMat);

  [
    [-19, -31],
    [-25, -39],
    [-14, -44],
  ].forEach(([bx, bz]) => {
    const bGroup = new THREE.Group();
    bGroup.add(new THREE.Mesh(buoyGeo, buoyMat));
    bGroup.add(new THREE.Mesh(buoyBandGeo, buoyWhiteMat));
    bGroup.position.set(bx, 0, bz);
    group.add(bGroup);
    buoys.push(bGroup);
  });

  // 6. Subtle Distant Anchored Sailboats in Outer Costa Brava Bay (for depth & scale)
  const distantBoats: THREE.Group[] = [];
  const distHullGeo = new THREE.BoxGeometry(1.4, 0.65, 4.6);
  const distMastGeo = new THREE.CylinderGeometry(0.04, 0.05, 5.8, 6);
  const distSailGeo = new THREE.BufferGeometry();
  distSailGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0.6, 0, 0, 5.4, 0, 0, 0.8, -2.2], 3)
  );
  distSailGeo.computeVertexNormals();
  const distHullMat = new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 0.35 });
  const distSailMat = new THREE.MeshStandardMaterial({
    color: 0xfaf7ef,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  disposables.push(distHullGeo, distMastGeo, distSailGeo, distHullMat, distSailMat);

  [
    { x: -58, z: -74, yaw: 0.65 },
    { x: 48, z: -86, yaw: -0.9 },
  ].forEach(({ x, z, yaw }) => {
    const sg = new THREE.Group();
    const hull = new THREE.Mesh(distHullGeo, distHullMat);
    hull.position.y = 0.15;
    const mast = new THREE.Mesh(distMastGeo, distHullMat);
    mast.position.set(0, 3.0, 0.35);
    const sail = new THREE.Mesh(distSailGeo, distSailMat);
    sail.position.set(0, 0.35, 0.35);
    sg.add(hull, mast, sail);
    sg.position.set(x, 0, z);
    sg.rotation.y = yaw;
    group.add(sg);
    distantBoats.push(sg);
  });

  // 7. Soft Sunlit Sea-Spray Particles at Port & Starboard Wave-Piercing Stems
  const sprayCount = isSoftwareGl ? 36 : 72;
  const sprayPos = new Float32Array(sprayCount * 3);
  const sprayPhases = new Float32Array(sprayCount);
  for (let i = 0; i < sprayCount; i++) {
    sprayPhases[i] = i / sprayCount;
    sprayPos[i * 3] = 0;
    sprayPos[i * 3 + 1] = -10;
    sprayPos[i * 3 + 2] = 0;
  }
  const sprayCanvas = document.createElement('canvas');
  sprayCanvas.width = 128;
  sprayCanvas.height = 128;
  const sprayCtx = sprayCanvas.getContext('2d');
  if (sprayCtx) {
    const sprayGrad = sprayCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
    sprayGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    sprayGrad.addColorStop(0.35, 'rgba(220, 248, 255, 0.4)');
    sprayGrad.addColorStop(1, 'rgba(220, 248, 255, 0)');
    sprayCtx.fillStyle = sprayGrad;
    sprayCtx.fillRect(0, 0, 128, 128);
  }
  const sprayTexture = new THREE.CanvasTexture(sprayCanvas);
  sprayTexture.colorSpace = THREE.SRGBColorSpace;

  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const sprayMat = new THREE.PointsMaterial({
    size: 1.55,
    map: sprayTexture,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.NormalBlending,
    color: 0xf4fcff,
  });
  disposables.push(sprayTexture, sprayGeo, sprayMat);
  const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
  sprayPoints.frustumCulled = false;
  group.add(sprayPoints);

  return {
    group,
    sky,
    buoys,
    distantBoats,
    sprayPoints,
    update: (elapsed, boatPos, boatYaw, seaSpeed, wakeStrength, atmosphere, lighting) => {
      const skyUniforms = sky.material.uniforms;
      skyUniforms['sunPosition'].value.copy(lighting.sunDir);
      if (atmosphere === 'sunset') {
        skyUniforms['turbidity'].value = 8.5;
        skyUniforms['rayleigh'].value = 2.6;
        skyUniforms['mieCoefficient'].value = 0.008;
        skyUniforms['mieDirectionalG'].value = 0.86;
      } else if (atmosphere === 'morning') {
        skyUniforms['turbidity'].value = 3.2;
        skyUniforms['rayleigh'].value = 1.4;
        skyUniforms['mieCoefficient'].value = 0.004;
        skyUniforms['mieDirectionalG'].value = 0.78;
      } else {
        skyUniforms['turbidity'].value = 2.6;
        skyUniforms['rayleigh'].value = 1.15;
        skyUniforms['mieCoefficient'].value = 0.0035;
        skyUniforms['mieDirectionalG'].value = 0.8;
      }

      buoys.forEach((b, idx) => {
        b.position.y = Math.sin(elapsed * 1.6 + idx * 1.9) * 0.14 + 0.05;
        b.rotation.z = Math.sin(elapsed * 1.4 + idx) * 0.12;
      });

      distantBoats.forEach((db, idx) => {
        db.position.y = Math.sin(elapsed * 0.9 + idx * 2.4) * 0.11;
        db.rotation.z = Math.sin(elapsed * 0.85 + idx * 1.7) * 0.045;
      });

      const attr = sprayGeo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const cy = Math.cos(boatYaw);
      const sy = Math.sin(boatYaw);

      sprayMat.opacity = wakeStrength > 0.1 ? 0.45 * wakeStrength : 0.1;

      for (let i = 0; i < sprayCount; i++) {
        const life = (sprayPhases[i] + elapsed * 0.55 * seaSpeed) % 1;
        const side = i % 2 === 0 ? -1 : 1;
        const jitter = Math.sin(i * 17.3) * 0.45;
        const localX = side * (2.8 + life * 1.8) + jitter * life;
        const localZ = 7.4 - life * 7.8;
        const localY = Math.sin(life * Math.PI) * (0.85 * wakeStrength + 0.15) - 0.05;

        const wx = boatPos.x + localX * cy + localZ * sy;
        const wz = boatPos.z - localX * sy + localZ * cy;
        arr[i * 3] = wx;
        arr[i * 3 + 1] = boatPos.y + localY;
        arr[i * 3 + 2] = wz;
      }
      attr.needsUpdate = true;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
