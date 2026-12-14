import * as THREE from 'three';
import type { BrandMode, CatamaranVariant } from '../lib/types';
import type { MarineTextureSet } from './textures';

export interface CatamaranRig {
  variant: CatamaranVariant;
  group: THREE.Group;
  mainsailMesh: THREE.Mesh;
  mainsailBasePos: Float32Array;
  jibMesh: THREE.Mesh;
  jibBasePos: Float32Array;
  flagMesh: THREE.Mesh;
  flagBasePos: Float32Array;
  partyMatGroup: THREE.Group;
  underwaterLight: THREE.PointLight;
  cabinGlowLight: THREE.PointLight | null;
  deckAccentStrips: THREE.MeshBasicMaterial[];
  dispose: () => void;
}

/**
 * Parametrically lofts a realistic wave-piercing twin catamaran hull:
 * sharp reverse axe bow at z = +bowZ, smooth beam flare amidships, chine knuckle,
 * flared sheerline, and sculpted transom swim steps at z = sternZ.
 */
function createLoftedHullGeometry(
  side: -1 | 1,
  sternZ = -8.2,
  bowZ = 8.6,
  maxHalfBeam = 0.72,
  sheerBaseY = 0.88,
  plumbBow = false
): THREE.BufferGeometry {
  const zStations = 30;
  const ringPts = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= zStations; i++) {
    const v = i / zStations; // 0 = stern, 1 = bow
    const z = THREE.MathUtils.lerp(sternZ, bowZ, v);

    let halfWidth = 0.03;
    if (v < 0.85) {
      halfWidth = maxHalfBeam * Math.pow(Math.sin(Math.min(1, v / 0.85) * Math.PI * 0.56), 0.65);
    } else {
      const tip = (v - 0.85) / 0.15;
      halfWidth = THREE.MathUtils.lerp(maxHalfBeam * 0.985, 0.025, Math.pow(tip, 0.85));
    }
    halfWidth = Math.max(0.025, halfWidth);

    const keelY =
      v < 0.18
        ? THREE.MathUtils.lerp(-0.45, -0.78, v / 0.18)
        : v > 0.82
        ? THREE.MathUtils.lerp(-0.78, -0.35, (v - 0.82) / 0.18)
        : -0.78;
    const deckY = sheerBaseY + Math.pow(v, 2.1) * 0.48 - (v < 0.09 ? (0.09 - v) * 4.2 : 0);

    for (let j = 0; j <= ringPts; j++) {
      const u = j / ringPts;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      let lx = sinT * halfWidth;
      if (lx * side < 0) lx *= 0.82;

      let ly: number;
      if (cosT < 0) {
        const tBot = -cosT;
        ly = THREE.MathUtils.lerp((keelY + deckY) * 0.45, keelY, Math.pow(tBot, 0.72));
      } else {
        const tTop = cosT;
        ly = THREE.MathUtils.lerp((keelY + deckY) * 0.45, deckY, Math.pow(tTop, 0.55));
      }

      // Vertical plumb stem for flybridge cruiser vs wave-piercing reverse bow rake
      const bowSweep = plumbBow
        ? v > 0.92 && cosT < 0
          ? -(v - 0.92) * -cosT * 0.55
          : 0
        : v > 0.88 && cosT > 0
        ? (v - 0.88) * cosT * 1.4
        : 0;

      positions.push(lx, ly, z + bowSweep);
      uvs.push(v, u);
    }
  }

  const stride = ringPts + 1;
  for (let i = 0; i < zStations; i++) {
    for (let j = 0; j < ringPts; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a realistic curved cambered Dacron sail mesh with batten taper & belly.
 */
function createCamberedSailGeometry(
  luffHeight: number,
  footLength: number,
  headWidth: number,
  camberDepth: number,
  segU = 14,
  segV = 18
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const chord =
      THREE.MathUtils.lerp(footLength, headWidth, Math.pow(v, 0.88)) +
      Math.sin(v * Math.PI) * 0.45;
    const y = v * luffHeight + Math.pow(v, 1.4) * 0.15;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const z = -u * chord;
      const airfoil = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const twist = v * 0.35 * u;
      const x = airfoil * camberDepth * (0.45 + 0.55 * Math.sin(v * Math.PI)) + twist;

      positions.push(x, y, z);
      uvs.push(1 - u, 1 - v);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = iv * stride + iu + 1;
      const c = (iv + 1) * stride + iu + 1;
      const d = (iv + 1) * stride + iu;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared marine hardware accents: rudders, bow windlass + anchor, radar radome, nav lights, life buoys.
 */
function addSharedMarineDetails(
  group: THREE.Group,
  disposables: { dispose: () => void }[],
  stainlessMat: THREE.Material,
  darkCarbonMat: THREE.Material,
  bridgeFiberglassMat: THREE.Material,
  hullX: number,
  sternZ: number,
  bowZ: number,
  mastZ: number,
  spreaderY: number,
  includeLifebuoys: boolean
) {
  // Twin Underwater Rudders + Bronze Saildrive Skegs
  const rudderGeo = new THREE.BoxGeometry(0.08, 0.92, 0.42);
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb98a47,
    roughness: 0.28,
    metalness: 0.88,
  });
  disposables.push(rudderGeo, bronzeMat);
  [-hullX, hullX].forEach((rx) => {
    const rudder = new THREE.Mesh(rudderGeo, darkCarbonMat);
    rudder.position.set(rx, -0.58, sternZ + 0.72);
    group.add(rudder);

    const propHub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bronzeMat);
    propHub.position.set(rx, -0.62, sternZ + 1.45);
    disposables.push(propHub.geometry);
    group.add(propHub);
  });

  // Bow Windlass + Stainless Anchor Roller & Bruce Anchor under Forward Crossbeam
  const anchorShankGeo = new THREE.BoxGeometry(0.1, 0.48, 0.65);
  const anchorFlukeGeo = new THREE.ConeGeometry(0.28, 0.48, 4);
  disposables.push(anchorShankGeo, anchorFlukeGeo);
  const anchorShank = new THREE.Mesh(anchorShankGeo, stainlessMat);
  anchorShank.position.set(0, 0.88, bowZ - 0.7);
  group.add(anchorShank);
  const anchorFluke = new THREE.Mesh(anchorFlukeGeo, stainlessMat);
  anchorFluke.rotation.x = Math.PI * 0.68;
  anchorFluke.position.set(0, 0.62, bowZ - 0.55);
  group.add(anchorFluke);

  // Port (Red) & Starboard (Green) Marine Navigation LED Lights
  const navHousingGeo = new THREE.BoxGeometry(0.14, 0.1, 0.22);
  const redNavMat = new THREE.MeshBasicMaterial({ color: 0xff2f2f });
  const greenNavMat = new THREE.MeshBasicMaterial({ color: 0x19e36b });
  disposables.push(navHousingGeo, redNavMat, greenNavMat);
  const portNav = new THREE.Mesh(navHousingGeo, redNavMat);
  portNav.position.set(-hullX - 0.55, 1.38, 1.5);
  const stbdNav = new THREE.Mesh(navHousingGeo, greenNavMat);
  stbdNav.position.set(hullX + 0.55, 1.38, 1.5);
  group.add(portNav, stbdNav);

  // Mast Radar Radome + Masthead Anchor White Beacon
  const radarGeo = new THREE.CylinderGeometry(0.29, 0.31, 0.22, 16);
  const mastBeaconGeo = new THREE.SphereGeometry(0.08, 10, 8);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  disposables.push(radarGeo, mastBeaconGeo, beaconMat);
  const radome = new THREE.Mesh(radarGeo, bridgeFiberglassMat);
  radome.position.set(0, spreaderY + 0.45, mastZ + 0.32);
  group.add(radome);
  const beacon = new THREE.Mesh(mastBeaconGeo, beaconMat);
  beacon.position.set(0, spreaderY + 8.6, mastZ);
  group.add(beacon);

  // SOLAS Orange Horseshoe Lifebuoys on Aft Pushpit Rails (Charter Maxi signature)
  if (includeLifebuoys) {
    const buoyGeo = new THREE.TorusGeometry(0.28, 0.085, 10, 18);
    const buoyMat = new THREE.MeshStandardMaterial({ color: 0xff6224, roughness: 0.36 });
    disposables.push(buoyGeo, buoyMat);
    [-hullX - 0.15, hullX + 0.15].forEach((bx) => {
      const ring = new THREE.Mesh(buoyGeo, buoyMat);
      ring.position.set(bx, 1.65, sternZ + 0.9);
      ring.rotation.y = Math.PI * 0.5;
      group.add(ring);
    });
  }
}

export function createCatamaranRig(
  brand: BrandMode,
  textures: MarineTextureSet,
  isSoftwareGl: boolean,
  variant: CatamaranVariant = 'charter_maxi'
): CatamaranRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const deckAccentStrips: THREE.MeshBasicMaterial[] = [];

  const accentHex =
    variant === 'flybridge_cruiser'
      ? 0xc89e5a
      : brand === 'despedidas'
      ? 0xff674d
      : 0x087d91;
  const glowHex =
    variant === 'flybridge_cruiser'
      ? 0x7ce6e0
      : brand === 'despedidas'
      ? 0xffb44f
      : 0x49c9c4;

  // Shared high-fidelity PBR materials with deliberate roughness contrast
  const hullGelcoatMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: variant === 'flybridge_cruiser' ? textures.hullFlybridgeMap : textures.hullStripeMap,
    roughnessMap: textures.fiberglassRoughness,
    roughness: variant === 'flybridge_cruiser' ? 0.11 : 0.14,
    metalness: variant === 'flybridge_cruiser' ? 0.08 : 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
  });

  const bridgeFiberglassMat = new THREE.MeshPhysicalMaterial({
    color: variant === 'flybridge_cruiser' ? 0xf1f3f5 : 0xf4f6f8,
    roughnessMap: textures.fiberglassRoughness,
    roughness: 0.2,
    metalness: 0.06,
    clearcoat: 0.88,
    clearcoatRoughness: 0.1,
  });

  const teakMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.teakMap,
    bumpMap: textures.teakBump,
    bumpScale: 0.045,
    roughnessMap: textures.teakRoughness,
    roughness: 0.72,
    metalness: 0.02,
  });

  const saloonGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x091f2d,
    roughness: 0.05,
    metalness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transmission: isSoftwareGl ? 0 : 0.48,
    transparent: true,
    opacity: isSoftwareGl ? 0.8 : 0.94,
  });

  const stainlessMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ea,
    roughness: 0.14,
    metalness: 0.95,
  });

  const darkCarbonMat = new THREE.MeshStandardMaterial({
    color: 0x152029,
    roughness: 0.32,
    metalness: 0.58,
  });

  const sunbrellaMat = new THREE.MeshStandardMaterial({
    color:
      variant === 'flybridge_cruiser'
        ? 0xf4ecdd
        : brand === 'despedidas'
        ? 0xfff5e8
        : 0xe9e1d2,
    roughness: 0.84,
    metalness: 0.0,
  });

  const cushionAccentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.65,
    metalness: 0.06,
  });

  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.sailMap,
    normalMap: textures.sailNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.5,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const jibMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5ef,
    normalMap: textures.sailNormal,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: 0.48,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const netMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.trampolineMap,
    alphaTest: 0.35,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });

  const solarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.solarMap,
    roughness: 0.18,
    metalness: 0.38,
  });

  const interiorWarmMat = new THREE.MeshStandardMaterial({
    color: 0xf4c27f,
    emissive: 0xffa748,
    emissiveIntensity: 0.45,
    roughness: 0.68,
  });

  const ledMat = new THREE.MeshBasicMaterial({ color: glowHex });
  deckAccentStrips.push(ledMat);

  disposables.push(
    hullGelcoatMat,
    bridgeFiberglassMat,
    teakMat,
    saloonGlassMat,
    stainlessMat,
    darkCarbonMat,
    sunbrellaMat,
    cushionAccentMat,
    sailMat,
    jibMat,
    netMat,
    solarMat,
    interiorWarmMat,
    ledMat
  );

  // =========================================================================
  // VARIANT B: LUXURY FLYBRIDGE CRUISER 46ft (Sailing 46 Flybridge)
  // =========================================================================
  if (variant === 'flybridge_cruiser') {
    const hullX = 2.55;
    const portHullGeo = createLoftedHullGeometry(-1, -7.4, 7.6, 0.68, 0.94, true);
    const stbdHullGeo = createLoftedHullGeometry(1, -7.4, 7.6, 0.68, 0.94, true);
    disposables.push(portHullGeo, stbdHullGeo);

    const portHull = new THREE.Mesh(portHullGeo, hullGelcoatMat);
    portHull.position.set(-hullX, 0, 0);
    portHull.castShadow = true;
    portHull.receiveShadow = true;
    const stbdHull = new THREE.Mesh(stbdHullGeo, hullGelcoatMat);
    stbdHull.position.set(hullX, 0, 0);
    stbdHull.castShadow = true;
    stbdHull.receiveShadow = true;
    group.add(portHull, stbdHull);

    // Sculpted Hull Recessed Glazing Frames
    const hullWinGeo = new THREE.BoxGeometry(0.08, 0.42, 6.4);
    disposables.push(hullWinGeo);
    [-hullX - 0.58, hullX + 0.58].forEach((wx) => {
      const hw = new THREE.Mesh(hullWinGeo, saloonGlassMat);
      hw.position.set(wx, 0.55, 0.2);
      group.add(hw);
    });

    // Bridgedeck Base + Raised Foredeck Side Coamings
    const deckShape = new THREE.Shape();
    deckShape.moveTo(-3.12, -6.5);
    deckShape.lineTo(3.12, -6.5);
    deckShape.lineTo(3.12, 4.4);
    deckShape.quadraticCurveTo(2.1, 4.85, 0, 4.9);
    deckShape.quadraticCurveTo(-2.1, 4.85, -3.12, 4.4);
    deckShape.closePath();

    const deckBaseGeo = new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 3,
    });
    deckBaseGeo.rotateX(-Math.PI / 2);
    disposables.push(deckBaseGeo);
    const bridgeDeck = new THREE.Mesh(deckBaseGeo, bridgeFiberglassMat);
    bridgeDeck.position.set(0, 0.68, 0);
    bridgeDeck.castShadow = true;
    bridgeDeck.receiveShadow = true;
    group.add(bridgeDeck);

    // Full Teak Cockpit & Foredeck Lounge Floor
    const teakShape = new THREE.Shape();
    teakShape.moveTo(-2.82, -6.25);
    teakShape.lineTo(2.82, -6.25);
    teakShape.lineTo(2.82, 4.35);
    teakShape.lineTo(-2.82, 4.35);
    teakShape.closePath();
    const teakGeo = new THREE.ExtrudeGeometry(teakShape, { depth: 0.04, bevelEnabled: false });
    teakGeo.rotateX(-Math.PI / 2);
    disposables.push(teakGeo);
    const teakFloor = new THREE.Mesh(teakGeo, teakMat);
    teakFloor.position.set(0, 1.15, 0);
    teakFloor.receiveShadow = true;
    group.add(teakFloor);

    // Hydraulic Aft Teak Swim Platform Bridge + Suspended RIB Tender on Stainless Davits
    const swimBridgeGeo = new THREE.BoxGeometry(3.8, 0.14, 0.95);
    disposables.push(swimBridgeGeo);
    const swimBridge = new THREE.Mesh(swimBridgeGeo, teakMat);
    swimBridge.position.set(0, 0.42, -7.05);
    group.add(swimBridge);

    // Suspended Dinghy Tender Astern
    const tenderGroup = new THREE.Group();
    const pontoonGeo = new THREE.CapsuleGeometry(0.22, 1.85, 6, 12);
    pontoonGeo.rotateZ(Math.PI / 2);
    const tenderFloorGeo = new THREE.BoxGeometry(1.9, 0.12, 0.85);
    const tenderConsoleMat = new THREE.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.35 });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1a2835, roughness: 0.55 });
    disposables.push(pontoonGeo, tenderFloorGeo, tenderConsoleMat, darkTrimMat);
    const tPontoonFront = new THREE.Mesh(pontoonGeo, tenderConsoleMat);
    tPontoonFront.position.set(0, 0.14, 0.42);
    const tPontoonBack = new THREE.Mesh(pontoonGeo, tenderConsoleMat);
    tPontoonBack.position.set(0, 0.14, -0.42);
    const tFloor = new THREE.Mesh(tenderFloorGeo, darkTrimMat);
    tenderGroup.add(tPontoonFront, tPontoonBack, tFloor);
    tenderGroup.position.set(0, 1.25, -7.35);
    group.add(tenderGroup);

    // Twin Curved Stainless Davit Arms
    [-1.15, 1.15].forEach((dx) => {
      const davitCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx, 1.18, -6.2),
        new THREE.Vector3(dx, 2.05, -6.9),
        new THREE.Vector3(dx, 1.82, -7.45),
      ]);
      const davitGeo = new THREE.TubeGeometry(davitCurve, 12, 0.045, 8, false);
      disposables.push(davitGeo);
      group.add(new THREE.Mesh(davitGeo, stainlessMat));
    });

    // Forward Crossbeam + Compact Forward Bow Trampoline Nets
    const crossbeamGeo = new THREE.CylinderGeometry(0.15, 0.15, 5.5, 16);
    crossbeamGeo.rotateZ(Math.PI / 2);
    disposables.push(crossbeamGeo);
    const fwdBeam = new THREE.Mesh(crossbeamGeo, bridgeFiberglassMat);
    fwdBeam.position.set(0, 1.18, 6.8);
    group.add(fwdBeam);

    const netGeo = new THREE.PlaneGeometry(2.05, 1.95);
    netGeo.rotateX(-Math.PI / 2);
    disposables.push(netGeo);
    [-1.25, 1.25].forEach((nx) => {
      const net = new THREE.Mesh(netGeo, netMat);
      net.position.set(nx, 1.18, 5.75);
      group.add(net);
    });

    // Forward Sunken Cockpit Lounge (Champagne U-Seating + Teak Coffee Table)
    const fwdSeatBackGeo = new THREE.BoxGeometry(3.4, 0.34, 0.55);
    const fwdSeatSideGeo = new THREE.BoxGeometry(0.55, 0.34, 1.6);
    const tableGeo = new THREE.BoxGeometry(1.15, 0.08, 0.72);
    disposables.push(fwdSeatBackGeo, fwdSeatSideGeo, tableGeo);
    const fwdBench = new THREE.Mesh(fwdSeatBackGeo, sunbrellaMat);
    fwdBench.position.set(0, 1.38, 4.15);
    const fwdLeft = new THREE.Mesh(fwdSeatSideGeo, sunbrellaMat);
    fwdLeft.position.set(-1.42, 1.38, 3.25);
    const fwdRight = new THREE.Mesh(fwdSeatSideGeo, sunbrellaMat);
    fwdRight.position.set(1.42, 1.38, 3.25);
    const fwdTable = new THREE.Mesh(tableGeo, teakMat);
    fwdTable.position.set(0, 1.56, 3.25);
    group.add(fwdBench, fwdLeft, fwdRight, fwdTable);

    // Tall Panoramic Vertical-Windshield Superyacht Saloon
    const saloonSide = new THREE.Shape();
    saloonSide.moveTo(-2.55, 0);
    saloonSide.lineTo(2.15, 0);
    saloonSide.lineTo(2.35, 1.58); // Crisp reverse-sloped maritime windshield
    saloonSide.lineTo(-3.9, 1.58);
    saloonSide.lineTo(-3.9, 1.4);
    saloonSide.lineTo(-2.2, 1.38);
    saloonSide.closePath();

    const glassGeo = new THREE.ExtrudeGeometry(saloonSide, {
      depth: 4.5,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    });
    glassGeo.rotateY(Math.PI / 2);
    glassGeo.translate(-2.25, 1.14, 0.05);
    disposables.push(glassGeo);
    const saloonBody = new THREE.Mesh(glassGeo, saloonGlassMat);
    saloonBody.castShadow = true;
    group.add(saloonBody);

    // Sculpted White Fiberglass Corner Mullions framing the Panoramic Saloon Windshield
    const mullionGeo = new THREE.BoxGeometry(0.14, 1.62, 0.16);
    disposables.push(mullionGeo);
    [
      [-2.24, 2.28],
      [2.24, 2.28],
      [-2.24, 0.2],
      [2.24, 0.2],
    ].forEach(([mx, mz]) => {
      const mul = new THREE.Mesh(mullionGeo, bridgeFiberglassMat);
      mul.position.set(mx, 1.93, mz);
      mul.rotation.x = mz > 1.5 ? 0.12 : 0;
      group.add(mul);
    });

    // Warm Amber Interior Saloon Lounge Glow visible through Panoramic Glass
    const interiorSofaGeo = new THREE.BoxGeometry(2.6, 0.45, 1.8);
    disposables.push(interiorSofaGeo);
    const interiorSofa = new THREE.Mesh(interiorSofaGeo, interiorWarmMat);
    interiorSofa.position.set(0, 1.62, 0.15);
    group.add(interiorSofa);

    const cabinGlowLight = new THREE.PointLight(0xffb15c, 1.6, 11);
    cabinGlowLight.position.set(0, 2.25, 0.1);
    group.add(cabinGlowLight);

    // Upper Teak Flybridge Deck Cap + Aft Overhang
    const roofGeo = new THREE.BoxGeometry(4.85, 0.22, 6.2);
    disposables.push(roofGeo);
    const upperCap = new THREE.Mesh(roofGeo, bridgeFiberglassMat);
    upperCap.position.set(0, 2.74, -0.75);
    upperCap.castShadow = true;
    upperCap.receiveShadow = true;
    group.add(upperCap);

    const flyTeakGeo = new THREE.BoxGeometry(4.45, 0.04, 5.65);
    disposables.push(flyTeakGeo);
    const flyTeak = new THREE.Mesh(flyTeakGeo, teakMat);
    flyTeak.position.set(0, 2.86, -0.82);
    flyTeak.receiveShadow = true;
    group.add(flyTeak);

    // Aft Flybridge Support Pillars + Teak Starboard Staircase to Flybridge
    const pillarGeo = new THREE.BoxGeometry(0.14, 1.56, 0.28);
    disposables.push(pillarGeo);
    [-2.25, 2.25].forEach((px) => {
      const p = new THREE.Mesh(pillarGeo, bridgeFiberglassMat);
      p.position.set(px, 1.92, -3.55);
      group.add(p);
    });

    const stairStepGeo = new THREE.BoxGeometry(0.68, 0.08, 0.28);
    disposables.push(stairStepGeo);
    for (let s = 0; s < 5; s++) {
      const st = new THREE.Mesh(stairStepGeo, teakMat);
      st.position.set(1.92, 1.38 + s * 0.28, -4.35 + s * 0.22);
      group.add(st);
    }

    // Flybridge Helm Console, Twin Spoked Steering Wheels, Chartplotter & Captain Lounge
    const helmGeo = new THREE.BoxGeometry(2.15, 0.85, 0.72);
    disposables.push(helmGeo);
    const helmConsole = new THREE.Mesh(helmGeo, bridgeFiberglassMat);
    helmConsole.position.set(0, 3.28, 0.85);
    helmConsole.castShadow = true;
    group.add(helmConsole);

    // Glowing Cyan Marine GPS Chartplotter Display
    const mfdGeo = new THREE.BoxGeometry(0.62, 0.34, 0.05);
    const mfdMat = new THREE.MeshBasicMaterial({ color: 0x3ae2d8 });
    disposables.push(mfdGeo, mfdMat);
    const chartplotter = new THREE.Mesh(mfdGeo, mfdMat);
    chartplotter.position.set(0, 3.55, 0.48);
    chartplotter.rotation.x = -0.35;
    group.add(chartplotter);

    // Twin Stainless Spoked Steering Wheels at Flybridge Helm
    const wheelRingGeo = new THREE.TorusGeometry(0.28, 0.025, 8, 24);
    disposables.push(wheelRingGeo);
    [-0.72, 0.72].forEach((wx) => {
      const wheel = new THREE.Mesh(wheelRingGeo, stainlessMat);
      wheel.position.set(wx, 3.56, 0.44);
      wheel.rotation.x = 0.25;
      group.add(wheel);
    });

    // Flybridge Aft Sunbed Lounge + Stainless Guardrails
    const flyLoungeGeo = new THREE.BoxGeometry(3.6, 0.26, 2.05);
    disposables.push(flyLoungeGeo);
    const flyLounge = new THREE.Mesh(flyLoungeGeo, sunbrellaMat);
    flyLounge.position.set(0, 3.01, -2.25);
    flyLounge.castShadow = true;
    group.add(flyLounge);

    const flyBenchGeo = new THREE.BoxGeometry(2.3, 0.36, 0.65);
    disposables.push(flyBenchGeo);
    const captainBench = new THREE.Mesh(flyBenchGeo, cushionAccentMat);
    captainBench.position.set(0, 3.16, -0.25);
    group.add(captainBench);

    // Flybridge Carbon & Solar Hardtop Bimini Canopy
    const flyArchSide = new THREE.Shape();
    flyArchSide.moveTo(-2.8, 0);
    flyArchSide.lineTo(-2.2, 1.55);
    flyArchSide.lineTo(0.95, 1.62);
    flyArchSide.lineTo(0.85, 1.48);
    flyArchSide.lineTo(-2.0, 1.42);
    flyArchSide.lineTo(-2.55, 0);
    flyArchSide.closePath();
    const archSupportGeo = new THREE.ExtrudeGeometry(flyArchSide, {
      depth: 0.16,
      bevelEnabled: false,
    });
    archSupportGeo.rotateY(Math.PI / 2);
    disposables.push(archSupportGeo);
    [-2.05, 1.89].forEach((ax) => {
      const archLeg = new THREE.Mesh(archSupportGeo, darkCarbonMat);
      archLeg.position.set(ax, 2.86, -0.5);
      group.add(archLeg);
    });

    const biminiRoofGeo = new THREE.BoxGeometry(4.2, 0.1, 3.25);
    const solarTopGeo = new THREE.PlaneGeometry(3.75, 2.85);
    solarTopGeo.rotateX(-Math.PI / 2);
    disposables.push(biminiRoofGeo, solarTopGeo);
    const biminiRoof = new THREE.Mesh(biminiRoofGeo, bridgeFiberglassMat);
    biminiRoof.position.set(0, 4.44, -1.1);
    biminiRoof.castShadow = true;
    group.add(biminiRoof);
    const solarArray = new THREE.Mesh(solarTopGeo, solarMat);
    solarArray.position.set(0, 4.5, -1.1);
    group.add(solarArray);

    // Recessed Under-Flybridge Warm Rim Strip
    const ledStripGeo = new THREE.BoxGeometry(4.4, 0.035, 0.05);
    disposables.push(ledStripGeo);
    const aftLed = new THREE.Mesh(ledStripGeo, ledMat);
    aftLed.position.set(0, 2.66, -3.72);
    group.add(aftLed);

    // Aft Main Deck Dining Lounge
    const mainAftLounge = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.42, 0.78), sunbrellaMat);
    disposables.push(mainAftLounge.geometry);
    mainAftLounge.position.set(0, 1.36, -5.65);
    group.add(mainAftLounge);

    // Sleek Perimeter Stainless Guardrails
    [-1, 1].forEach((side) => {
      const railCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 2.68, 1.66, -6.1),
        new THREE.Vector3(side * 2.86, 1.72, -1.8),
        new THREE.Vector3(side * 2.86, 1.78, 3.2),
        new THREE.Vector3(side * 2.62, 1.92, 6.8),
      ]);
      const railGeo = new THREE.TubeGeometry(railCurve, 24, 0.028, 8, false);
      disposables.push(railGeo);
      group.add(new THREE.Mesh(railGeo, stainlessMat));

      const stanchionGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8);
      disposables.push(stanchionGeo);
      [-5.8, -3.4, -1.0, 1.6, 4.0, 6.6].forEach((sz, idx) => {
        const st = new THREE.Mesh(stanchionGeo, stainlessMat);
        st.position.set(side * (idx === 0 || idx === 5 ? 2.65 : 2.84), 1.42 + idx * 0.04, sz);
        group.add(st);
      });
    });

    // Forward-Stepped Carbon Mast (clear ahead of flybridge helm) + Rigging + High-Aspect Sails
    const mastZ = 2.55;
    const mastHeight = 13.6;
    const mastGeo = new THREE.CylinderGeometry(0.1, 0.15, mastHeight, 16);
    disposables.push(mastGeo);
    const mast = new THREE.Mesh(mastGeo, darkCarbonMat);
    mast.position.set(0, 2.75 + mastHeight * 0.5, mastZ);
    mast.castShadow = true;
    group.add(mast);

    const spreaderGeo = new THREE.CylinderGeometry(0.032, 0.04, 3.3, 8);
    spreaderGeo.rotateZ(Math.PI / 2);
    disposables.push(spreaderGeo);
    [7.6, 11.8].forEach((sy, idx) => {
      const sp = new THREE.Mesh(spreaderGeo, stainlessMat);
      sp.scale.x = idx === 0 ? 1.0 : 0.72;
      sp.position.set(0, sy, mastZ);
      group.add(sp);
    });

    // Raised Boom clearing the Flybridge Solar Hardtop
    const boomGeo = new THREE.CylinderGeometry(0.07, 0.088, 5.1, 12);
    boomGeo.rotateX(Math.PI / 2);
    disposables.push(boomGeo);
    const boom = new THREE.Mesh(boomGeo, darkCarbonMat);
    boom.position.set(0, 4.78, mastZ - 2.6);
    boom.rotation.y = 0.07;
    group.add(boom);

    const wireMat = new THREE.MeshStandardMaterial({ color: 0xbac7d2, metalness: 0.9, roughness: 0.25 });
    disposables.push(wireMat);
    [
      [new THREE.Vector3(0, 15.8, mastZ), new THREE.Vector3(0, 1.25, 7.2)],
      [new THREE.Vector3(0, 15.4, mastZ), new THREE.Vector3(-2.75, 1.28, 0.4)],
      [new THREE.Vector3(0, 15.4, mastZ), new THREE.Vector3(2.75, 1.28, 0.4)],
      [new THREE.Vector3(0, 15.9, mastZ), new THREE.Vector3(-2.55, 1.2, -6.1)],
      [new THREE.Vector3(0, 15.9, mastZ), new THREE.Vector3(2.55, 1.2, -6.1)],
    ].forEach(([a, b]) => {
      const curve = new THREE.LineCurve3(a, b);
      const tube = new THREE.TubeGeometry(curve, 1, 0.017, 6, false);
      disposables.push(tube);
      group.add(new THREE.Mesh(tube, wireMat));
    });

    const mainGeo = createCamberedSailGeometry(11.3, 4.95, 1.55, 0.64);
    disposables.push(mainGeo);
    const mainsailBasePos = new Float32Array((mainGeo.attributes.position.array as Float32Array).slice());
    const mainsailMesh = new THREE.Mesh(mainGeo, sailMat);
    mainsailMesh.position.set(0, 4.86, mastZ - 0.12);
    mainsailMesh.rotation.y = 0.07;
    mainsailMesh.castShadow = true;
    group.add(mainsailMesh);

    const jibGeo = createCamberedSailGeometry(10.8, 3.15, 0.22, 0.48, 10, 14);
    disposables.push(jibGeo);
    const jibBasePos = new Float32Array((jibGeo.attributes.position.array as Float32Array).slice());
    const jibMesh = new THREE.Mesh(jibGeo, jibMat);
    jibMesh.position.set(0, 1.75, 6.7);
    jibMesh.rotation.x = -0.32;
    jibMesh.rotation.y = 0.09;
    jibMesh.castShadow = true;
    group.add(jibMesh);

    // Stern Pennant Flag
    const flagGeo = new THREE.PlaneGeometry(1.05, 0.5, 10, 4);
    flagGeo.translate(0.52, 0, 0);
    disposables.push(flagGeo);
    const flagBasePos = new Float32Array((flagGeo.attributes.position.array as Float32Array).slice());
    const flagMat = new THREE.MeshStandardMaterial({
      map: textures.flagMap,
      side: THREE.DoubleSide,
      roughness: 0.75,
    });
    const flagStaffGeo = new THREE.CylinderGeometry(0.018, 0.022, 1.5, 8);
    disposables.push(flagMat, flagStaffGeo);
    const flagStaff = new THREE.Mesh(flagStaffGeo, stainlessMat);
    flagStaff.position.set(2.5, 1.9, -6.3);
    group.add(flagStaff);
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(2.5, 2.4, -6.3);
    flagMesh.rotation.y = Math.PI * 0.5;
    group.add(flagMesh);

    // Shared Marine Accents (Rudders, Anchor, Radome, Nav Lights)
    addSharedMarineDetails(
      group,
      disposables,
      stainlessMat,
      darkCarbonMat,
      bridgeFiberglassMat,
      hullX,
      -7.4,
      7.6,
      mastZ,
      7.6,
      false
    );

    // Compact Swim Cushion Float (kept minimal on Flybridge mode)
    const partyMatGroup = new THREE.Group();
    const miniFloatGeo = new THREE.BoxGeometry(1.8, 0.1, 2.4);
    const miniFloatMat = new THREE.MeshStandardMaterial({ color: 0x49c9c4, roughness: 0.38 });
    disposables.push(miniFloatGeo, miniFloatMat);
    partyMatGroup.add(new THREE.Mesh(miniFloatGeo, miniFloatMat));
    partyMatGroup.position.set(-4.0, 0.04, -9.8);
    group.add(partyMatGroup);

    const underwaterLight = new THREE.PointLight(0x2ce0d2, 1.7, 16);
    underwaterLight.position.set(0, 0.4, -3.5);
    group.add(underwaterLight);

    return {
      variant,
      group,
      mainsailMesh,
      mainsailBasePos,
      jibMesh,
      jibBasePos,
      flagMesh,
      flagBasePos,
      partyMatGroup,
      underwaterLight,
      cabinGlowLight,
      deckAccentStrips,
      dispose: () => {
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  // =========================================================================
  // VARIANT A: MAXI CHARTER CATAMARAN 24m (Lady Joana / Sensation III)
  // Preserved intact and enriched with bow windlass, rudders, nav lights,
  // lifebuoys, radar dome & warm interior saloon lighting.
  // =========================================================================
  const hullX = 2.85;
  const portHullGeo = createLoftedHullGeometry(-1);
  const stbdHullGeo = createLoftedHullGeometry(1);
  disposables.push(portHullGeo, stbdHullGeo);

  const portHull = new THREE.Mesh(portHullGeo, hullGelcoatMat);
  portHull.position.set(-hullX, 0, 0);
  portHull.castShadow = true;
  portHull.receiveShadow = true;
  group.add(portHull);

  const stbdHull = new THREE.Mesh(stbdHullGeo, hullGelcoatMat);
  stbdHull.position.set(hullX, 0, 0);
  stbdHull.castShadow = true;
  stbdHull.receiveShadow = true;
  group.add(stbdHull);

  // Bridgedeck & Aft Cockpit Floor
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-3.45, -7.2);
  deckShape.lineTo(3.45, -7.2);
  deckShape.lineTo(3.45, 3.0);
  deckShape.quadraticCurveTo(2.4, 3.55, 0, 3.65);
  deckShape.quadraticCurveTo(-2.4, 3.55, -3.45, 3.0);
  deckShape.closePath();

  const deckBaseGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 3,
  });
  deckBaseGeo.rotateX(-Math.PI / 2);
  disposables.push(deckBaseGeo);

  const bridgeDeck = new THREE.Mesh(deckBaseGeo, bridgeFiberglassMat);
  bridgeDeck.position.set(0, 0.62, 0);
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;
  group.add(bridgeDeck);

  // Teak Cockpit & Side Walkways inlay
  const teakShape = new THREE.Shape();
  teakShape.moveTo(-3.1, -6.95);
  teakShape.lineTo(3.1, -6.95);
  teakShape.lineTo(3.1, 2.75);
  teakShape.lineTo(-3.1, 2.75);
  teakShape.closePath();
  const teakGeo = new THREE.ExtrudeGeometry(teakShape, { depth: 0.04, bevelEnabled: false });
  teakGeo.rotateX(-Math.PI / 2);
  disposables.push(teakGeo);
  const teakFloor = new THREE.Mesh(teakGeo, teakMat);
  teakFloor.position.set(0, 1.06, 0);
  teakFloor.receiveShadow = true;
  group.add(teakFloor);

  // Molded Transom Swim Platforms + Stainless Fold-Down Ladders
  const stepGeo = new THREE.BoxGeometry(1.15, 0.14, 0.72);
  disposables.push(stepGeo);
  [-hullX, hullX].forEach((hx) => {
    const step = new THREE.Mesh(stepGeo, teakMat);
    step.position.set(hx, 0.25, -7.85);
    group.add(step);

    const ladderCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx - 0.22, 0.32, -8.1),
      new THREE.Vector3(hx - 0.22, -0.32, -8.25),
      new THREE.Vector3(hx + 0.22, -0.32, -8.25),
      new THREE.Vector3(hx + 0.22, 0.32, -8.1),
    ]);
    const ladderGeo = new THREE.TubeGeometry(ladderCurve, 16, 0.032, 8, false);
    disposables.push(ladderGeo);
    group.add(new THREE.Mesh(ladderGeo, stainlessMat));
  });

  // Forward Crossbeam, Bowsprit & Dry-Sand Beach Boarding Bow Ladder
  const crossbeamGeo = new THREE.CylinderGeometry(0.16, 0.16, 6.2, 16);
  crossbeamGeo.rotateZ(Math.PI / 2);
  disposables.push(crossbeamGeo);
  const forwardCrossbeam = new THREE.Mesh(crossbeamGeo, bridgeFiberglassMat);
  forwardCrossbeam.position.set(0, 1.12, 7.6);
  forwardCrossbeam.castShadow = true;
  group.add(forwardCrossbeam);

  const spineGeo = new THREE.CylinderGeometry(0.11, 0.14, 4.9, 14);
  spineGeo.rotateX(Math.PI / 2);
  disposables.push(spineGeo);
  const bowsprit = new THREE.Mesh(spineGeo, darkCarbonMat);
  bowsprit.position.set(0, 1.14, 6.0);
  group.add(bowsprit);

  const bowLadderLeft = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.32, 1.15, 7.7),
    new THREE.Vector3(-0.32, 0.55, 8.95),
    new THREE.Vector3(-0.32, 0.1, 9.2),
  ]);
  const bowLadderRight = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 1.15, 7.7),
    new THREE.Vector3(0.32, 0.55, 8.95),
    new THREE.Vector3(0.32, 0.1, 9.2),
  ]);
  const bowLadderLGeo = new THREE.TubeGeometry(bowLadderLeft, 12, 0.035, 8, false);
  const bowLadderRGeo = new THREE.TubeGeometry(bowLadderRight, 12, 0.035, 8, false);
  disposables.push(bowLadderLGeo, bowLadderRGeo);
  group.add(new THREE.Mesh(bowLadderLGeo, stainlessMat));
  group.add(new THREE.Mesh(bowLadderRGeo, stainlessMat));

  const rungGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.64, 8);
  rungGeo.rotateZ(Math.PI / 2);
  disposables.push(rungGeo);
  for (let r = 0; r < 4; r++) {
    const f = 0.25 + r * 0.22;
    const rung = new THREE.Mesh(rungGeo, teakMat);
    rung.position.set(0, THREE.MathUtils.lerp(1.15, 0.15, f), THREE.MathUtils.lerp(7.7, 9.12, f));
    group.add(rung);
  }

  // Twin Braided Foredeck Trampoline Nets
  const netGeo = new THREE.PlaneGeometry(2.45, 3.85);
  netGeo.rotateX(-Math.PI / 2);
  disposables.push(netGeo);
  [-1.45, 1.45].forEach((nx) => {
    const net = new THREE.Mesh(netGeo, netMat);
    net.position.set(nx, 1.12, 5.55);
    group.add(net);
  });

  // Swept Panoramic Coachroof & Wrap-Around Glass Saloon
  const saloonSide = new THREE.Shape();
  saloonSide.moveTo(-2.7, 0);
  saloonSide.lineTo(2.7, 0);
  saloonSide.quadraticCurveTo(2.15, 1.45, 1.35, 1.62);
  saloonSide.lineTo(-4.1, 1.56);
  saloonSide.lineTo(-4.1, 1.4);
  saloonSide.lineTo(-2.3, 1.38);
  saloonSide.lineTo(-2.7, 0);

  const glassGeo = new THREE.ExtrudeGeometry(saloonSide, {
    depth: 4.9,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 2,
  });
  glassGeo.rotateY(Math.PI / 2);
  glassGeo.translate(-2.45, 1.08, 0.2);
  disposables.push(glassGeo);

  const saloonBody = new THREE.Mesh(glassGeo, saloonGlassMat);
  saloonBody.castShadow = true;
  group.add(saloonBody);

  // Warm Interior Cabin Lounge Depth & Sunset Glow
  const interiorBoothGeo = new THREE.BoxGeometry(2.9, 0.44, 1.9);
  disposables.push(interiorBoothGeo);
  const interiorBooth = new THREE.Mesh(interiorBoothGeo, interiorWarmMat);
  interiorBooth.position.set(0, 1.52, -0.35);
  group.add(interiorBooth);

  const cabinGlowLight = new THREE.PointLight(0xffa952, 1.4, 10);
  cabinGlowLight.position.set(0, 2.05, -0.35);
  group.add(cabinGlowLight);

  // Swept White Fiberglass Roof Cap & Aft Bimini Overhang
  const roofSide = new THREE.Shape();
  roofSide.moveTo(-4.35, 1.42);
  roofSide.lineTo(1.55, 1.58);
  roofSide.quadraticCurveTo(1.78, 1.66, 1.25, 1.72);
  roofSide.lineTo(-4.35, 1.56);
  roofSide.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofSide, {
    depth: 5.2,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-2.6, 1.08, 0.2);
  disposables.push(roofGeo);

  const roofCap = new THREE.Mesh(roofGeo, bridgeFiberglassMat);
  roofCap.castShadow = true;
  roofCap.receiveShadow = true;
  group.add(roofCap);

  const pillarGeo = new THREE.CylinderGeometry(0.065, 0.085, 1.55, 10);
  disposables.push(pillarGeo);
  [-2.42, 2.42].forEach((px) => {
    const pillar = new THREE.Mesh(pillarGeo, bridgeFiberglassMat);
    pillar.position.set(px, 1.82, -3.95);
    pillar.rotation.x = 0.08;
    group.add(pillar);
  });

  const ledStripGeo = new THREE.BoxGeometry(5.1, 0.04, 0.06);
  disposables.push(ledStripGeo);
  const aftLed = new THREE.Mesh(ledStripGeo, ledMat);
  aftLed.position.set(0, 2.48, -4.08);
  group.add(aftLed);

  // Aft Cockpit Life: Sunbrella U-Lounge, Central Bar / DJ Console & Stainless BBQ Grill
  const loungeGeo = new THREE.BoxGeometry(4.4, 0.44, 0.85);
  disposables.push(loungeGeo);
  const aftLounge = new THREE.Mesh(loungeGeo, sunbrellaMat);
  aftLounge.position.set(0, 1.28, -6.25);
  aftLounge.castShadow = true;
  group.add(aftLounge);

  const sunpadGeo = new THREE.BoxGeometry(2.3, 0.16, 1.85);
  disposables.push(sunpadGeo);
  const sunpad = new THREE.Mesh(sunpadGeo, sunbrellaMat);
  sunpad.position.set(0, 1.24, 3.05);
  group.add(sunpad);

  const barGeo = new THREE.BoxGeometry(2.1, 0.92, 0.85);
  disposables.push(barGeo);
  const barCounter = new THREE.Mesh(barGeo, teakMat);
  barCounter.position.set(-0.8, 1.52, -3.5);
  barCounter.castShadow = true;
  group.add(barCounter);

  const barTopGeo = new THREE.BoxGeometry(2.2, 0.07, 0.95);
  disposables.push(barTopGeo);
  const barTop = new THREE.Mesh(barTopGeo, cushionAccentMat);
  barTop.position.set(-0.8, 1.99, -3.5);
  group.add(barTop);

  const grillGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.42, 16);
  disposables.push(grillGeo);
  const bbqGrill = new THREE.Mesh(grillGeo, stainlessMat);
  bbqGrill.position.set(2.25, 1.82, -6.25);
  group.add(bbqGrill);

  // Curved Stainless Perimeter Guardrails & Stanchions along Hull Sheer
  [-1, 1].forEach((side) => {
    const railPts = [
      new THREE.Vector3(side * 2.95, 1.58, -6.9),
      new THREE.Vector3(side * 3.18, 1.62, -2.5),
      new THREE.Vector3(side * 3.18, 1.72, 2.4),
      new THREE.Vector3(side * 2.95, 1.94, 7.6),
    ];
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railTubeGeo = new THREE.TubeGeometry(railCurve, 24, 0.03, 8, false);
    disposables.push(railTubeGeo);
    group.add(new THREE.Mesh(railTubeGeo, stainlessMat));

    const stanchionGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8);
    disposables.push(stanchionGeo);
    [-6.5, -4.0, -1.5, 1.0, 3.5, 6.0, 7.5].forEach((sz, idx) => {
      const st = new THREE.Mesh(stanchionGeo, stainlessMat);
      st.position.set(side * (idx > 4 ? 2.98 : 3.16), 1.32 + idx * 0.05, sz);
      group.add(st);
    });
  });

  // Carbon Mast, Diamond Spreaders, Boom & Standing Rigging
  const mastPos = new THREE.Vector3(0, 2.75, 1.85);
  const mastHeight = 14.2;
  const mastGeo = new THREE.CylinderGeometry(0.11, 0.17, mastHeight, 16);
  disposables.push(mastGeo);
  const mast = new THREE.Mesh(mastGeo, darkCarbonMat);
  mast.position.set(mastPos.x, mastPos.y + mastHeight * 0.5, mastPos.z);
  mast.castShadow = true;
  group.add(mast);

  const spreaderGeo = new THREE.CylinderGeometry(0.035, 0.045, 3.8, 8);
  spreaderGeo.rotateZ(Math.PI / 2);
  disposables.push(spreaderGeo);
  [7.8, 12.2].forEach((sy, idx) => {
    const sp = new THREE.Mesh(spreaderGeo, stainlessMat);
    sp.scale.x = idx === 0 ? 1.0 : 0.72;
    sp.position.set(0, sy, mastPos.z);
    group.add(sp);
  });

  const boomGeo = new THREE.CylinderGeometry(0.075, 0.095, 5.9, 12);
  boomGeo.rotateX(Math.PI / 2);
  disposables.push(boomGeo);
  const boom = new THREE.Mesh(boomGeo, darkCarbonMat);
  boom.position.set(0, 3.55, mastPos.z - 3.0);
  boom.rotation.y = 0.08;
  group.add(boom);

  const wireMat = new THREE.MeshStandardMaterial({ color: 0xbac7d2, metalness: 0.9, roughness: 0.25 });
  disposables.push(wireMat);
  const stayPairs: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(0, 16.4, mastPos.z), new THREE.Vector3(0, 1.22, 8.2)],
    [new THREE.Vector3(0, 15.8, mastPos.z), new THREE.Vector3(-3.05, 1.25, 0.2)],
    [new THREE.Vector3(0, 15.8, mastPos.z), new THREE.Vector3(3.05, 1.25, 0.2)],
    [new THREE.Vector3(0, 16.5, mastPos.z), new THREE.Vector3(-2.85, 1.1, -6.8)],
    [new THREE.Vector3(0, 16.5, mastPos.z), new THREE.Vector3(2.85, 1.1, -6.8)],
  ];
  stayPairs.forEach(([a, b]) => {
    const curve = new THREE.LineCurve3(a, b);
    const tube = new THREE.TubeGeometry(curve, 1, 0.018, 6, false);
    disposables.push(tube);
    group.add(new THREE.Mesh(tube, wireMat));
  });

  // Sculpted 3D Cambered Dacron Mainsail & Genoa Jib
  const mainGeo = createCamberedSailGeometry(12.8, 5.65, 1.65, 0.72);
  disposables.push(mainGeo);
  const mainsailBasePos = new Float32Array(
    (mainGeo.attributes.position.array as Float32Array).slice()
  );
  const mainsailMesh = new THREE.Mesh(mainGeo, sailMat);
  mainsailMesh.position.set(0, 3.65, mastPos.z - 0.12);
  mainsailMesh.rotation.y = 0.08;
  mainsailMesh.castShadow = true;
  group.add(mainsailMesh);

  const jibGeo = createCamberedSailGeometry(11.6, 3.6, 0.25, 0.55, 10, 14);
  disposables.push(jibGeo);
  const jibBasePos = new Float32Array((jibGeo.attributes.position.array as Float32Array).slice());
  const jibMesh = new THREE.Mesh(jibGeo, jibMat);
  jibMesh.position.set(0, 1.8, 7.6);
  jibMesh.rotation.x = -0.34;
  jibMesh.rotation.y = 0.1;
  jibMesh.castShadow = true;
  group.add(jibMesh);

  // Waving Pennant Flag Astern
  const flagGeo = new THREE.PlaneGeometry(1.15, 0.55, 10, 4);
  flagGeo.translate(0.57, 0, 0);
  disposables.push(flagGeo);
  const flagBasePos = new Float32Array((flagGeo.attributes.position.array as Float32Array).slice());
  const flagMat = new THREE.MeshStandardMaterial({
    map: textures.flagMap,
    side: THREE.DoubleSide,
    roughness: 0.75,
  });
  disposables.push(flagMat);

  const flagStaffGeo = new THREE.CylinderGeometry(0.02, 0.025, 1.6, 8);
  disposables.push(flagStaffGeo);
  const flagStaff = new THREE.Mesh(flagStaffGeo, stainlessMat);
  flagStaff.position.set(2.8, 1.85, -7.2);
  group.add(flagStaff);

  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(2.8, 2.38, -7.2);
  flagMesh.rotation.y = Math.PI * 0.5;
  group.add(flagMesh);

  // Shared Marine Accents (Rudders, Anchor, Radome, Nav Lights, SOLAS Lifebuoys)
  addSharedMarineDetails(
    group,
    disposables,
    stainlessMat,
    darkCarbonMat,
    bridgeFiberglassMat,
    hullX,
    -8.2,
    8.6,
    mastPos.z,
    7.8,
    true
  );

  // Floating Giant Cove Party Mat Astern
  const partyMatGroup = new THREE.Group();
  const matBodyGeo = new THREE.BoxGeometry(2.6, 0.14, 4.2);
  const matRailGeo = new THREE.TorusGeometry(0.24, 0.09, 10, 18);
  const matColorMat = new THREE.MeshStandardMaterial({
    color: brand === 'despedidas' ? 0xff674d : 0x49c9c4,
    roughness: 0.38,
    metalness: 0.05,
  });
  const floatRingMat = new THREE.MeshStandardMaterial({ color: 0xffb44f, roughness: 0.35 });
  disposables.push(matBodyGeo, matRailGeo, matColorMat, floatRingMat);

  const matBody = new THREE.Mesh(matBodyGeo, matColorMat);
  matBody.receiveShadow = true;
  partyMatGroup.add(matBody);

  const floatRing = new THREE.Mesh(matRailGeo, floatRingMat);
  floatRing.rotation.x = Math.PI / 2;
  floatRing.position.set(1.65, 0.08, 0.9);
  partyMatGroup.add(floatRing);

  partyMatGroup.position.set(-4.2, 0.05, -10.8);
  partyMatGroup.rotation.y = 0.22;
  group.add(partyMatGroup);

  const underwaterLight = new THREE.PointLight(
    brand === 'despedidas' ? 0xff8855 : 0x2de0d2,
    1.8,
    18
  );
  underwaterLight.position.set(0, 0.4, -3.5);
  group.add(underwaterLight);

  return {
    variant,
    group,
    mainsailMesh,
    mainsailBasePos,
    jibMesh,
    jibBasePos,
    flagMesh,
    flagBasePos,
    partyMatGroup,
    underwaterLight,
    cabinGlowLight,
    deckAccentStrips,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Animates subtle live wind ripple across Dacron sail camber and stern flag.
 */
export function animateCatamaranSailsAndFlag(rig: CatamaranRig, elapsed: number, windFactor: number) {
  const mPos = rig.mainsailMesh.geometry.attributes.position as THREE.BufferAttribute;
  const mArr = mPos.array as Float32Array;
  const mBase = rig.mainsailBasePos;
  const amp = 0.08 * windFactor;

  for (let i = 0; i < mPos.count; i++) {
    const idx = i * 3;
    const bx = mBase[idx];
    const by = mBase[idx + 1];
    const bz = mBase[idx + 2];
    const chordFrac = Math.min(1, Math.abs(bz) / 5.5);
    const wave = Math.sin(elapsed * 2.4 + by * 0.45 + bz * 0.6) * amp * chordFrac;
    mArr[idx] = bx + wave;
  }
  mPos.needsUpdate = true;

  const jPos = rig.jibMesh.geometry.attributes.position as THREE.BufferAttribute;
  const jArr = jPos.array as Float32Array;
  const jBase = rig.jibBasePos;
  const jibAmp = 0.055 * windFactor;

  for (let i = 0; i < jPos.count; i++) {
    const idx = i * 3;
    const bx = jBase[idx];
    const by = jBase[idx + 1];
    const bz = jBase[idx + 2];
    const chordFrac = Math.min(1, Math.abs(bz) / 3.6);
    const wave = Math.sin(elapsed * 2.8 + by * 0.55 + bz * 0.75 + 0.9) * jibAmp * chordFrac;
    jArr[idx] = bx + wave;
  }
  jPos.needsUpdate = true;

  const fPos = rig.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
  const fArr = fPos.array as Float32Array;
  const fBase = rig.flagBasePos;
  for (let i = 0; i < fPos.count; i++) {
    const idx = i * 3;
    const fx = fBase[idx];
    const fy = fBase[idx + 1];
    const ripple = Math.sin(fx * 5.2 - elapsed * 7.5 + fy * 2.0) * (0.04 + fx * 0.09);
    fArr[idx + 2] = fBase[idx + 2] + ripple;
  }
  fPos.needsUpdate = true;
}
