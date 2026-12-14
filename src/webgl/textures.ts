import * as THREE from 'three';
import type { BrandMode } from '../lib/types';

export interface MarineTextureSet {
  teakMap: THREE.CanvasTexture;
  teakBump: THREE.CanvasTexture;
  teakRoughness: THREE.CanvasTexture;
  sailMap: THREE.CanvasTexture;
  sailNormal: THREE.CanvasTexture;
  hullStripeMap: THREE.CanvasTexture;
  hullFlybridgeMap: THREE.CanvasTexture;
  fiberglassRoughness: THREE.CanvasTexture;
  solarMap: THREE.CanvasTexture;
  trampolineMap: THREE.CanvasTexture;
  spraySprite: THREE.CanvasTexture;
  flagMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createMarineTextures(
  brand: BrandMode,
  maxAnisotropy: number
): MarineTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Weathered Golden Teak Deck Planking + Caulking Seams (Albedo + Bump + Roughness)
  const [teakCanvas, teakCtx] = makeCanvas(512, 512);
  const [bumpCanvas, bumpCtx] = makeCanvas(512, 512);
  const [roughCanvas, roughCtx] = makeCanvas(512, 512);

  teakCtx.fillStyle = '#c59660';
  teakCtx.fillRect(0, 0, 512, 512);
  bumpCtx.fillStyle = '#909090';
  bumpCtx.fillRect(0, 0, 512, 512);
  roughCtx.fillStyle = '#a8a8a8';
  roughCtx.fillRect(0, 0, 512, 512);

  const plankCount = 16;
  const plankH = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const toneShift = ((i * 19) % 16) - 8;
    const r = 192 + toneShift;
    const g = 144 + Math.round(toneShift * 0.75);
    const b = 91 + Math.round(toneShift * 0.5);
    teakCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    teakCtx.fillRect(0, y + 3, 512, plankH - 3);

    // Fine teak grain streaks
    for (let s = 0; s < 14; s++) {
      const sy = y + 4 + ((s * 7) % (plankH - 6));
      teakCtx.fillStyle = s % 2 === 0 ? 'rgba(95, 58, 26, 0.14)' : 'rgba(235, 198, 145, 0.12)';
      teakCtx.fillRect(0, sy, 512, 1.5);
      bumpCtx.fillStyle = s % 2 === 0 ? '#7c7c7c' : '#9c9c9c';
      bumpCtx.fillRect(0, sy, 512, 1.5);
    }

    // Black Sikaflex caulking seam
    teakCtx.fillStyle = '#181a1c';
    teakCtx.fillRect(0, y, 512, 3);
    bumpCtx.fillStyle = '#202020';
    bumpCtx.fillRect(0, y, 512, 3);
    roughCtx.fillStyle = '#505050';
    roughCtx.fillRect(0, y, 512, 3);

    // Staggered butt joint
    const buttX = ((i * 173 + 64) % 440) + 36;
    teakCtx.fillRect(buttX, y, 2.5, plankH);
    bumpCtx.fillRect(buttX, y, 2.5, plankH);
  }

  const teakMap = new THREE.CanvasTexture(teakCanvas);
  teakMap.colorSpace = THREE.SRGBColorSpace;
  teakMap.wrapS = teakMap.wrapT = THREE.RepeatWrapping;
  teakMap.repeat.set(3, 5);
  teakMap.anisotropy = aniso;

  const teakBump = new THREE.CanvasTexture(bumpCanvas);
  teakBump.wrapS = teakBump.wrapT = THREE.RepeatWrapping;
  teakBump.repeat.set(3, 5);
  teakBump.anisotropy = aniso;

  const teakRoughness = new THREE.CanvasTexture(roughCanvas);
  teakRoughness.wrapS = teakRoughness.wrapT = THREE.RepeatWrapping;
  teakRoughness.repeat.set(3, 5);
  teakRoughness.anisotropy = aniso;

  // 2. Stitched Dacron Sailcloth Albedo + Ripstop Normal Map (Data Space)
  const [sailCanvas, sailCtx] = makeCanvas(512, 1024);
  const sailGrad = sailCtx.createLinearGradient(0, 0, 512, 1024);
  sailGrad.addColorStop(0, '#fcfbf7');
  sailGrad.addColorStop(0.55, '#f6f3ea');
  sailGrad.addColorStop(1, '#ebe6da');
  sailCtx.fillStyle = sailGrad;
  sailCtx.fillRect(0, 0, 512, 1024);

  const [sailNormCanvas, sailNormCtx] = makeCanvas(256, 512);
  sailNormCtx.fillStyle = 'rgb(128, 128, 255)';
  sailNormCtx.fillRect(0, 0, 256, 512);

  // Fine stitched Dacron warp/weft grid in normal map
  for (let gx = 0; gx < 256; gx += 4) {
    sailNormCtx.fillStyle = gx % 8 === 0 ? 'rgba(140, 128, 255, 0.35)' : 'rgba(116, 128, 255, 0.35)';
    sailNormCtx.fillRect(gx, 0, 1, 512);
  }
  for (let gy = 0; gy < 512; gy += 4) {
    sailNormCtx.fillStyle = gy % 8 === 0 ? 'rgba(128, 142, 255, 0.35)' : 'rgba(128, 114, 255, 0.35)';
    sailNormCtx.fillRect(0, gy, 256, 1);
  }

  // Horizontal Dacron panel seams & full batten pockets (synced in both Albedo & Normal)
  for (let row = 1; row < 14; row++) {
    const sy = (row / 14) * 1024;
    sailCtx.strokeStyle = 'rgba(110, 122, 136, 0.24)';
    sailCtx.lineWidth = row % 3 === 0 ? 4.5 : 1.5;
    sailCtx.beginPath();
    sailCtx.moveTo(0, sy);
    sailCtx.lineTo(512, sy);
    sailCtx.stroke();

    const ny = (row / 14) * 512;
    sailNormCtx.fillStyle = 'rgb(128, 175, 250)';
    sailNormCtx.fillRect(0, ny - 1, 256, row % 3 === 0 ? 3 : 1.5);
    sailNormCtx.fillStyle = 'rgb(128, 86, 250)';
    sailNormCtx.fillRect(0, ny + (row % 3 === 0 ? 2 : 0.5), 256, 1.5);
  }

  // Brand emblem wave & insignia
  const accentHex = brand === 'despedidas' ? '#FF674D' : '#087D91';
  const secondaryHex = brand === 'despedidas' ? '#FFB44F' : '#49C9C4';
  sailCtx.strokeStyle = accentHex;
  sailCtx.lineWidth = 14;
  sailCtx.lineCap = 'round';
  sailCtx.beginPath();
  sailCtx.moveTo(46, 540);
  sailCtx.bezierCurveTo(150, 490, 260, 580, 380, 520);
  sailCtx.stroke();

  sailCtx.strokeStyle = secondaryHex;
  sailCtx.lineWidth = 8;
  sailCtx.beginPath();
  sailCtx.moveTo(58, 566);
  sailCtx.bezierCurveTo(165, 525, 255, 602, 360, 550);
  sailCtx.stroke();

  sailCtx.fillStyle = '#061C2B';
  sailCtx.font = 'bold 34px Georgia, serif';
  sailCtx.fillText('BLUE SAIL', 54, 465);
  sailCtx.fillStyle = accentHex;
  sailCtx.font = '600 19px sans-serif';
  sailCtx.fillText('COSTA BRAVA · LLORET', 56, 495);

  const sailMap = new THREE.CanvasTexture(sailCanvas);
  sailMap.colorSpace = THREE.SRGBColorSpace;
  sailMap.anisotropy = aniso;

  const sailNormal = new THREE.CanvasTexture(sailNormCanvas);
  sailNormal.colorSpace = THREE.NoColorSpace;
  sailNormal.anisotropy = aniso;

  // 3A. Maxi Charter Hull Gelcoat Livery with Crisp Waterline Boot-Top & Porthole Accent
  const [hullCanvas, hullCtx] = makeCanvas(512, 256);
  hullCtx.fillStyle = '#f8f9fa';
  hullCtx.fillRect(0, 0, 512, 256);
  hullCtx.fillStyle = brand === 'despedidas' ? '#FF674D' : '#087D91';
  hullCtx.fillRect(0, 34, 512, 10);
  hullCtx.fillStyle = '#061C2B';
  hullCtx.fillRect(0, 198, 512, 14);
  hullCtx.fillStyle = brand === 'despedidas' ? '#FFB44F' : '#49C9C4';
  hullCtx.fillRect(0, 188, 512, 5);
  // Dark recessed hull windows strip + gloss reflection line
  hullCtx.fillStyle = '#0b1e2c';
  hullCtx.beginPath();
  hullCtx.roundRect(140, 82, 210, 32, 12);
  hullCtx.fill();
  hullCtx.fillStyle = 'rgba(130, 210, 230, 0.22)';
  hullCtx.fillRect(150, 86, 190, 4);

  const hullStripeMap = new THREE.CanvasTexture(hullCanvas);
  hullStripeMap.colorSpace = THREE.SRGBColorSpace;
  hullStripeMap.anisotropy = aniso;

  // 3B. Luxury Flybridge 46 Hull Livery (Metallic Pearl Gelcoat, Navy Sheer Band, Twin Panoramic Glazing)
  const [flyHullCanvas, flyHullCtx] = makeCanvas(512, 256);
  const flyGrad = flyHullCtx.createLinearGradient(0, 0, 0, 256);
  flyGrad.addColorStop(0, '#f3f5f8');
  flyGrad.addColorStop(0.75, '#e8ecf1');
  flyGrad.addColorStop(1, '#dce3ea');
  flyHullCtx.fillStyle = flyGrad;
  flyHullCtx.fillRect(0, 0, 512, 256);
  // Signature champagne-gold & deep navy waterline cove stripes
  flyHullCtx.fillStyle = '#c89e5a';
  flyHullCtx.fillRect(0, 32, 512, 6);
  flyHullCtx.fillStyle = '#071b2b';
  flyHullCtx.fillRect(0, 194, 512, 18);
  flyHullCtx.fillStyle = '#c89e5a';
  flyHullCtx.fillRect(0, 184, 512, 4);
  // Long continuous dark multi-pane hull window fascia
  flyHullCtx.fillStyle = '#081824';
  flyHullCtx.beginPath();
  flyHullCtx.roundRect(108, 72, 278, 44, 10);
  flyHullCtx.fill();
  // Window mullions & sky sheen highlight
  flyHullCtx.fillStyle = '#253c4c';
  flyHullCtx.fillRect(195, 72, 5, 44);
  flyHullCtx.fillRect(295, 72, 5, 44);
  flyHullCtx.fillStyle = 'rgba(170, 224, 244, 0.26)';
  flyHullCtx.fillRect(118, 78, 256, 5);

  const hullFlybridgeMap = new THREE.CanvasTexture(flyHullCanvas);
  hullFlybridgeMap.colorSpace = THREE.SRGBColorSpace;
  hullFlybridgeMap.anisotropy = aniso;

  // 3C. Subtle Fiberglass Gelcoat Roughness Variation (NoColorSpace)
  const [fgCanvas, fgCtx] = makeCanvas(128, 128);
  fgCtx.fillStyle = '#282828';
  fgCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const jitter = ((x * 37 + y * 73) % 24) - 12;
      const v = 36 + jitter;
      fgCtx.fillStyle = `rgb(${v},${v},${v})`;
      fgCtx.fillRect(x, y, 2, 2);
    }
  }
  const fiberglassRoughness = new THREE.CanvasTexture(fgCanvas);
  fiberglassRoughness.colorSpace = THREE.NoColorSpace;
  fiberglassRoughness.wrapS = fiberglassRoughness.wrapT = THREE.RepeatWrapping;
  fiberglassRoughness.repeat.set(4, 2);

  // 3D. Monocrystalline Marine Solar Panel Array Texture (for Flybridge Hardtop)
  const [solarCanvas, solarCtx] = makeCanvas(256, 256);
  solarCtx.fillStyle = '#0b1829';
  solarCtx.fillRect(0, 0, 256, 256);
  solarCtx.strokeStyle = 'rgba(130, 175, 220, 0.35)';
  solarCtx.lineWidth = 2;
  for (let c = 0; c <= 4; c++) {
    const pos = (c / 4) * 256;
    solarCtx.beginPath();
    solarCtx.moveTo(pos, 0);
    solarCtx.lineTo(pos, 256);
    solarCtx.stroke();
    solarCtx.beginPath();
    solarCtx.moveTo(0, pos);
    solarCtx.lineTo(256, pos);
    solarCtx.stroke();
  }
  solarCtx.strokeStyle = 'rgba(180, 210, 240, 0.16)';
  solarCtx.lineWidth = 1;
  for (let c = 1; c < 16; c++) {
    const p = (c / 16) * 256;
    solarCtx.beginPath();
    solarCtx.moveTo(p, 0);
    solarCtx.lineTo(p, 256);
    solarCtx.stroke();
  }
  const solarMap = new THREE.CanvasTexture(solarCanvas);
  solarMap.colorSpace = THREE.SRGBColorSpace;
  solarMap.wrapS = solarMap.wrapT = THREE.RepeatWrapping;
  solarMap.repeat.set(3, 2);
  solarMap.anisotropy = aniso;

  // 4. Braided Knotless Bow Trampoline Marine Net Texture
  const [netCanvas, netCtx] = makeCanvas(256, 256);
  netCtx.clearRect(0, 0, 256, 256);
  netCtx.strokeStyle = '#18242e';
  netCtx.lineWidth = 4.5;
  const step = 24;
  for (let i = -256; i < 512; i += step) {
    netCtx.beginPath();
    netCtx.moveTo(i, 0);
    netCtx.lineTo(i + 256, 256);
    netCtx.stroke();

    netCtx.beginPath();
    netCtx.moveTo(i + 256, 0);
    netCtx.lineTo(i, 256);
    netCtx.stroke();
  }
  const trampolineMap = new THREE.CanvasTexture(netCanvas);
  trampolineMap.colorSpace = THREE.SRGBColorSpace;
  trampolineMap.wrapS = trampolineMap.wrapT = THREE.RepeatWrapping;
  trampolineMap.repeat.set(6, 5);
  trampolineMap.anisotropy = aniso;

  // 5. Soft Sunlit Sea Mist / Spray Sprite
  const [sprayCanvas, sprayCtx] = makeCanvas(128, 128);
  const sprayGrad = sprayCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  sprayGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  sprayGrad.addColorStop(0.35, 'rgba(220, 248, 255, 0.4)');
  sprayGrad.addColorStop(1, 'rgba(220, 248, 255, 0)');
  sprayCtx.fillStyle = sprayGrad;
  sprayCtx.fillRect(0, 0, 128, 128);
  const spraySprite = new THREE.CanvasTexture(sprayCanvas);
  spraySprite.colorSpace = THREE.SRGBColorSpace;

  // 6. Stern Pennant Flag Texture
  const [flagCanvas, flagCtx] = makeCanvas(256, 128);
  flagCtx.fillStyle = brand === 'despedidas' ? '#FF674D' : '#087D91';
  flagCtx.fillRect(0, 0, 256, 128);
  flagCtx.fillStyle = '#FFFFFF';
  flagCtx.fillRect(0, 48, 256, 32);
  flagCtx.fillStyle = '#061C2B';
  flagCtx.font = 'bold 20px sans-serif';
  flagCtx.fillText('BLUE SAIL', 64, 71);
  const flagMap = new THREE.CanvasTexture(flagCanvas);
  flagMap.colorSpace = THREE.SRGBColorSpace;

  return {
    teakMap,
    teakBump,
    teakRoughness,
    sailMap,
    sailNormal,
    hullStripeMap,
    hullFlybridgeMap,
    fiberglassRoughness,
    solarMap,
    trampolineMap,
    spraySprite,
    flagMap,
    dispose: () => {
      teakMap.dispose();
      teakBump.dispose();
      teakRoughness.dispose();
      sailMap.dispose();
      sailNormal.dispose();
      hullStripeMap.dispose();
      hullFlybridgeMap.dispose();
      fiberglassRoughness.dispose();
      solarMap.dispose();
      trampolineMap.dispose();
      spraySprite.dispose();
      flagMap.dispose();
    },
  };
}
