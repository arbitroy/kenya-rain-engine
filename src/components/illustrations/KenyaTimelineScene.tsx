'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const TILE_W = 6;
const TILE_D = 4.5;
const TILE_BASE_Y = -0.9;
const SEG = 64;
const TREE_COUNT = 250;

/** Deterministic pseudo-random helper in [0, 1). */
function hash2(x: number, y: number, seed = 0): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Smooth 2D value noise in [0, 1]. */
function noise2D(x: number, y: number, seed = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/**
 * Stylized Kenyan topographic relief heightfield:
 * - Left (x < -1.1): Northern basin / Lake Turkana depression
 * - Center (-0.8 .. 1.0): Elevated Central Highlands (Water Towers)
 * - Right (x > 1.3): Sloping eastern plains toward the coastal edge
 */
function sampleElevation(x: number, z: number): number {
  // Northern basin depression (left side, slightly toward back-left)
  const dxBasin = (x + 2.05) / 1.15;
  const dzBasin = (z + 0.15) / 1.55;
  const basinDist2 = dxBasin * dxBasin + dzBasin * dzBasin;
  const basinDip = -0.28 * Math.exp(-basinDist2 * 1.1);

  // Central Highlands & Water Towers ridge
  const dxPeak1 = (x - 0.15) / 0.95;
  const dzPeak1 = (z + 0.35) / 0.95;
  const peak1 = 0.72 * Math.exp(-(dxPeak1 * dxPeak1 + dzPeak1 * dzPeak1) * 1.15);

  const dxPeak2 = (x + 0.35) / 0.85;
  const dzPeak2 = (z - 0.65) / 0.85;
  const peak2 = 0.56 * Math.exp(-(dxPeak2 * dxPeak2 + dzPeak2 * dzPeak2) * 1.25);

  const dxPeak3 = (x - 0.65) / 0.75;
  const dzPeak3 = (z - 0.2) / 0.8;
  const peak3 = 0.44 * Math.exp(-(dxPeak3 * dxPeak3 + dzPeak3 * dzPeak3) * 1.35);

  // Gentle coastal slope on the right
  const coastSlope = THREE.MathUtils.smoothstep(x, 1.1, 2.95) * -0.06;

  // Multi-frequency organic terrain detail
  const ridgeNoise =
    (noise2D(x * 1.3 + 4, z * 1.3 + 4, 2) - 0.5) * 0.14 +
    (noise2D(x * 2.8 + 9, z * 2.8 + 9, 5) - 0.5) * 0.05;

  const base = 0.1 + basinDip + peak1 + peak2 + peak3 + coastSlope + ridgeNoise;
  return Math.max(-0.22, base);
}

/**
 * Builds a clean architectural plinth/skirt around the perimeter of the 64x64 relief grid
 * so the diorama has solid matte clay walls down to y = TILE_BASE_Y.
 */
function buildDioramaSkirt(topPositions: THREE.BufferAttribute): THREE.BufferGeometry {
  const cols = SEG + 1;
  const rows = SEG + 1;
  const positions: number[] = [];
  const indices: number[] = [];

  const addStrip = (edgeIndices: number[], flip: boolean) => {
    const startVert = positions.length / 3;
    for (const idx of edgeIndices) {
      const x = topPositions.getX(idx);
      const y = topPositions.getY(idx);
      const z = topPositions.getZ(idx);
      positions.push(x, y, z);
      positions.push(x, TILE_BASE_Y, z);
    }
    for (let i = 0; i < edgeIndices.length - 1; i++) {
      const a = startVert + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (flip) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  };

  // Front edge (z = +TILE_D/2, last row)
  const front: number[] = [];
  for (let c = 0; c < cols; c++) front.push((rows - 1) * cols + c);
  addStrip(front, false);

  // Back edge (z = -TILE_D/2, first row)
  const back: number[] = [];
  for (let c = 0; c < cols; c++) back.push(c);
  addStrip(back, true);

  // Left edge (x = -TILE_W/2, col 0)
  const left: number[] = [];
  for (let r = 0; r < rows; r++) left.push(r * cols);
  addStrip(left, false);

  // Right edge (x = +TILE_W/2, last col)
  const right: number[] = [];
  for (let r = 0; r < rows; r++) right.push(r * cols + (cols - 1));
  addStrip(right, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const ERA_WATER_Y = [0.075, -0.045, -0.115, -0.015];
const ERA_WATER_SCALE = [1.08, 0.72, 0.52, 0.84];

interface TreeRecord {
  x: number;
  y: number;
  z: number;
  rotY: number;
  isAcacia: boolean;
  eraScales: [number, number, number, number];
  stagger: number;
  color: THREE.Color;
}

interface StumpRecord {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
}

const RIBBON_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIBBON_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float flow = fract(vUv.x * 4.5 - uTime * 0.5 + uPhase);
    float pulse = smoothstep(0.05, 0.25, flow) * (1.0 - smoothstep(0.55, 0.9, flow));
    float ends = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
    float alpha = (0.16 + 0.65 * pulse) * ends * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const SHIMMER_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(uv.y * 9.0 - uTime * 2.4 + uPhase) * 0.045 * smoothstep(0.0, 0.35, uv.y);
    pos.x += wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const SHIMMER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float core = 1.0 - smoothstep(0.12, 0.85, abs(vUv.x - 0.5) * 2.0);
    float vert = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
    float pulse = 0.65 + 0.35 * sin(uTime * 2.0 - vUv.y * 4.5 + uPhase);
    float alpha = core * vert * pulse * 0.55 * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Core animated 3D diorama scene driven by activeEraIndex (0..3).
 */
function DioramaContent({ activeEraIndex }: { activeEraIndex: number }) {
  const terrainGeoRef = useRef<THREE.PlaneGeometry>(null);
  const waterRef = useRef<THREE.Mesh>(null);
  const trunkInstRef = useRef<THREE.InstancedMesh>(null);
  const crownInstRef = useRef<THREE.InstancedMesh>(null);
  const stumpInstRef = useRef<THREE.InstancedMesh>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const cloudMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const rainRef = useRef<THREE.Points>(null);
  const rainMatRef = useRef<THREE.PointsMaterial>(null);
  const streamMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const moistureMatRefs = useRef<(THREE.ShaderMaterial | null)[]>([]);
  const vaporMatRefs = useRef<(THREE.ShaderMaterial | null)[]>([]);
  const shimmerMatRefs = useRef<(THREE.ShaderMaterial | null)[]>([]);

  // Pre-compute terrain geometry, skirt, and 4 Float32Array color targets
  const { terrainGeo, skirtGeo, eraColors } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(TILE_W, TILE_D, SEG, SEG);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const count = pos.count;

    const c0 = new Float32Array(count * 3);
    const c1 = new Float32Array(count * 3);
    const c2 = new Float32Array(count * 3);
    const c3 = new Float32Array(count * 3);

    // Matte clay / porcelain diorama palette
    const emeraldDeep = new THREE.Color('#2E5A36');
    const emeraldMid = new THREE.Color('#417247');
    const savannaLush = new THREE.Color('#699453');
    const sageMuted = new THREE.Color('#8D9B74');
    const ochreMuted = new THREE.Color('#B58E5B');
    const terraDry = new THREE.Color('#B86B43');
    const terraCrack = new THREE.Color('#8F4C2B');
    const mossHeal = new THREE.Color('#3C6E43');
    const loamHeal = new THREE.Color('#527D4E');
    const basinBed = new THREE.Color('#6E6B5E');
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = sampleElevation(x, z);
      pos.setY(i, h);

      const n = noise2D(x * 1.9 + 3, z * 1.9 + 3, 11);
      const highMask = THREE.MathUtils.smoothstep(h, 0.22, 0.55);
      const peakMask = THREE.MathUtils.smoothstep(h, 0.42, 0.72);
      const basinMask = 1 - THREE.MathUtils.smoothstep(h, -0.15, 0.08);

      // Era 0: Ancient Green Sahara / Humid Northern Kenya
      tmp
        .copy(savannaLush)
        .lerp(emeraldMid, 0.35 + 0.4 * n)
        .lerp(emeraldDeep, highMask * 0.75)
        .lerp(basinBed, basinMask * 0.35);
      c0[i * 3] = tmp.r;
      c0[i * 3 + 1] = tmp.g;
      c0[i * 3 + 2] = tmp.b;

      // Era 1: Pre-Colonial Balanced Water Towers
      tmp
        .copy(ochreMuted)
        .lerp(sageMuted, 0.35 + 0.45 * n)
        .lerp(emeraldDeep, THREE.MathUtils.smoothstep(h, 0.3, 0.48) * 0.92)
        .lerp(basinBed, basinMask * 0.45);
      c1[i * 3] = tmp.r;
      c1[i * 3 + 1] = tmp.g;
      c1[i * 3 + 2] = tmp.b;

      // Era 2: Modern Deforestation & Pressures
      tmp
        .copy(terraDry)
        .lerp(terraCrack, (1 - n) * 0.45)
        .lerp(ochreMuted, 0.2 * n)
        .lerp(emeraldDeep, peakMask * 0.72)
        .lerp(basinBed, basinMask * 0.55);
      c2[i * 3] = tmp.r;
      c2[i * 3 + 1] = tmp.g;
      c2[i * 3 + 2] = tmp.b;

      // Era 3: Reforestation & Restored Biotic Pump
      const corridor =
        Math.exp(-Math.pow((z + 0.15) / 0.85, 2)) *
        THREE.MathUtils.smoothstep(x, -1.2, 1.4);
      tmp
        .copy(sageMuted)
        .lerp(loamHeal, 0.4 + 0.35 * corridor)
        .lerp(mossHeal, Math.min(1, highMask * 0.85 + corridor * 0.35))
        .lerp(emeraldDeep, peakMask * 0.6)
        .lerp(basinBed, basinMask * 0.35);
      c3[i * 3] = tmp.r;
      c3[i * 3 + 1] = tmp.g;
      c3[i * 3 + 2] = tmp.b;
    }

    // Initialize vertex colors to Era 0
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c0), 3));
    geo.computeVertexNormals();

    const skirt = buildDioramaSkirt(pos);

    return {
      terrainGeo: geo,
      skirtGeo: skirt,
      eraColors: [c0, c1, c2, c3],
    };
  }, []);

  // Pre-allocate 250 trees + cut stumps for cleared outer-highland patches
  const { trees, stumps, dummy } = useMemo(() => {
    const treeList: TreeRecord[] = [];
    const stumpList: StumpRecord[] = [];
    const palette = [
      new THREE.Color('#2E5A36'),
      new THREE.Color('#37673F'),
      new THREE.Color('#417247'),
    ];

    let attempts = 0;
    while (treeList.length < TREE_COUNT && attempts < 2400) {
      attempts++;
      const idx = attempts;
      const x = -2.65 + hash2(idx, 1, 17) * 5.3;
      const z = -1.95 + hash2(idx, 2, 29) * 3.9;
      const y = sampleElevation(x, z);

      // Skip submerged basin bed
      if (y < 0.08) continue;

      const baseScale = 0.68 + hash2(idx, 3, 41) * 0.55;
      const rotY = hash2(idx, 4, 53) * Math.PI * 2;
      const isAcacia = y < 0.34;
      const color = palette[Math.floor(hash2(idx, 5, 67) * palette.length)].clone();

      // Determine era visibility thresholds without recreating InstancedMesh
      let s0 = baseScale;
      let s1 = 0.001;
      let s2 = 0.001;
      let s3 = baseScale * 0.95;

      const inCorridor = Math.abs(z + 0.1) < 0.72 && x > -1.0 && x < 1.5;

      if (y > 0.42) {
        // Core Water Towers
        s1 = baseScale;
        s2 = hash2(idx, 6, 71) < 0.75 ? baseScale * 0.9 : 0.001;
        s3 = baseScale * 1.04;
      } else if (y > 0.24) {
        // Outer Highland slopes: ~50% cleared in Era 2 -> replaced by stumps
        s1 = baseScale * 0.92;
        const survivesModern = hash2(idx, 7, 83) > 0.52;
        s2 = survivesModern ? baseScale * 0.82 : 0.001;
        s3 = baseScale * 0.98;
        if (!survivesModern && stumpList.length < 48) {
          stumpList.push({ x, y, z, rotY, scale: baseScale });
        }
      } else {
        // Lowlands & Savanna
        s0 = baseScale * 0.88;
        s1 = hash2(idx, 8, 97) < 0.32 ? baseScale * 0.78 : 0.001;
        s2 = hash2(idx, 9, 101) < 0.08 ? baseScale * 0.7 : 0.001;
        s3 = inCorridor || hash2(idx, 10, 109) < 0.48 ? baseScale * 0.9 : 0.001;
      }

      const stagger = hash2(idx, 11, 127);

      treeList.push({
        x,
        y,
        z,
        rotY,
        isAcacia,
        eraScales: [s0, s1, s2, s3],
        stagger,
        color,
      });
    }

    return { trees: treeList, stumps: stumpList, dummy: new THREE.Object3D() };
  }, []);

  // Pre-compute current scales in refs for zero-GC lerping
  const currentTreeScalesRef = useRef<Float32Array | null>(null);
  const currentStumpScalesRef = useRef<Float32Array | null>(null);

  // Initialize tree colors and Era 0 matrices once on mount
  useEffect(() => {
    currentTreeScalesRef.current = new Float32Array(trees.map((t) => t.eraScales[0]));
    currentStumpScalesRef.current = new Float32Array(stumps.length).fill(0.001);

    const trunkMesh = trunkInstRef.current;
    const crownMesh = crownInstRef.current;
    const stumpMesh = stumpInstRef.current;
    if (trunkMesh && crownMesh) {
      trees.forEach((tr, i) => {
        const s = tr.eraScales[0];
        dummy.position.set(tr.x, tr.y + 0.09 * s, tr.z);
        dummy.rotation.set(0, tr.rotY, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunkMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tr.x, tr.y + (tr.isAcacia ? 0.2 : 0.24) * s, tr.z);
        dummy.scale.set(
          s * (tr.isAcacia ? 1.25 : 0.92),
          s * (tr.isAcacia ? 0.58 : 1.05),
          s * (tr.isAcacia ? 1.25 : 0.92)
        );
        dummy.updateMatrix();
        crownMesh.setMatrixAt(i, dummy.matrix);
        crownMesh.setColorAt(i, tr.color);
      });
      trunkMesh.instanceMatrix.needsUpdate = true;
      crownMesh.instanceMatrix.needsUpdate = true;
      if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
    }

    if (stumpMesh) {
      stumps.forEach((st, i) => {
        dummy.position.set(st.x, st.y, st.z);
        dummy.rotation.set(0, st.rotY, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        stumpMesh.setMatrixAt(i, dummy.matrix);
      });
      stumpMesh.instanceMatrix.needsUpdate = true;
    }
  }, [trees, stumps, dummy]);

  // Clouds
  const clouds = useMemo(
    () => [
      { pos: [-1.45, 1.85, -0.2] as [number, number, number], scale: [0.68, 0.32, 0.52] as [number, number, number], speed: 0.4 },
      { pos: [-0.35, 2.02, 0.15] as [number, number, number], scale: [0.82, 0.36, 0.6] as [number, number, number], speed: 0.35 },
      { pos: [0.65, 1.92, -0.35] as [number, number, number], scale: [0.64, 0.3, 0.48] as [number, number, number], speed: 0.45 },
      { pos: [0.15, 2.12, 0.48] as [number, number, number], scale: [0.58, 0.28, 0.46] as [number, number, number], speed: 0.38 },
      { pos: [-0.85, 1.95, 0.55] as [number, number, number], scale: [0.54, 0.26, 0.44] as [number, number, number], speed: 0.42 },
    ],
    []
  );

  // Rain particles
  const { rainGeo, rainSpeeds } = useMemo(() => {
    const count = 200;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = -2.1 + hash2(i, 1, 13) * 3.1;
      positions[i * 3 + 1] = 0.25 + hash2(i, 2, 19) * 1.6;
      positions[i * 3 + 2] = -1.2 + hash2(i, 3, 23) * 2.4;
      speeds[i] = 1.25 + hash2(i, 4, 31) * 0.7;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { rainGeo: geo, rainSpeeds: speeds };
  }, []);

  // Cerulean restored streams (Era 3)
  const streamGeos = useMemo(() => {
    const defs = [
      [
        new THREE.Vector3(0.12, 0.62, -0.25),
        new THREE.Vector3(-0.45, 0.36, -0.15),
        new THREE.Vector3(-1.1, 0.14, -0.05),
        new THREE.Vector3(-1.68, 0.01, -0.08),
      ],
      [
        new THREE.Vector3(-0.25, 0.52, 0.55),
        new THREE.Vector3(-0.78, 0.28, 0.38),
        new THREE.Vector3(-1.38, 0.09, 0.18),
        new THREE.Vector3(-1.75, 0.0, 0.1),
      ],
      [
        new THREE.Vector3(0.55, 0.44, 0.25),
        new THREE.Vector3(1.15, 0.24, 0.35),
        new THREE.Vector3(1.85, 0.12, 0.45),
        new THREE.Vector3(2.55, 0.06, 0.5),
      ],
    ];
    return defs.map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.024, 6, false));
  }, []);

  // Era 1 Moisture Ribbons (eastern edge -> highland towers)
  const moistureGeos = useMemo(() => {
    const defs = [
      [
        new THREE.Vector3(2.85, 0.36, -0.6),
        new THREE.Vector3(1.9, 0.46, -0.45),
        new THREE.Vector3(1.05, 0.68, -0.35),
        new THREE.Vector3(0.35, 0.92, -0.28),
      ],
      [
        new THREE.Vector3(2.9, 0.38, 0.25),
        new THREE.Vector3(1.95, 0.5, 0.18),
        new THREE.Vector3(1.05, 0.72, 0.12),
        new THREE.Vector3(0.25, 0.96, 0.05),
      ],
      [
        new THREE.Vector3(2.8, 0.34, 0.95),
        new THREE.Vector3(1.85, 0.46, 0.8),
        new THREE.Vector3(0.95, 0.66, 0.65),
        new THREE.Vector3(0.15, 0.88, 0.52),
      ],
    ];
    return defs.map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.022, 8, false));
  }, []);

  // Era 3 Pale-Cyan Evapotranspiration Ribbons
  const vaporGeos = useMemo(() => {
    const defs = [
      [
        new THREE.Vector3(-0.3, 0.75, 0.45),
        new THREE.Vector3(-0.38, 1.18, 0.32),
        new THREE.Vector3(-0.3, 1.62, 0.2),
        new THREE.Vector3(-0.25, 1.92, 0.12),
      ],
      [
        new THREE.Vector3(0.18, 0.85, -0.25),
        new THREE.Vector3(0.12, 1.28, -0.18),
        new THREE.Vector3(0.2, 1.68, -0.1),
        new THREE.Vector3(0.14, 1.95, -0.04),
      ],
      [
        new THREE.Vector3(0.65, 0.66, 0.22),
        new THREE.Vector3(0.58, 1.12, 0.14),
        new THREE.Vector3(0.52, 1.56, 0.06),
        new THREE.Vector3(0.45, 1.88, 0.02),
      ],
    ];
    return defs.map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.026, 8, false));
  }, []);

  const shimmerDefs = useMemo(
    () => [
      { x: 0.95, y: 0.42, z: 0.68, phase: 0.0 },
      { x: 1.45, y: 0.36, z: -0.35, phase: 1.7 },
      { x: 0.48, y: 0.46, z: -0.82, phase: 3.1 },
      { x: 1.82, y: 0.32, z: 0.45, phase: 4.5 },
    ],
    []
  );

  // Clean up procedural geometries on unmount
  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      skirtGeo.dispose();
      rainGeo.dispose();
      streamGeos.forEach((g) => g.dispose());
      moistureGeos.forEach((g) => g.dispose());
      vaporGeos.forEach((g) => g.dispose());
    };
  }, [terrainGeo, skirtGeo, rainGeo, streamGeos, moistureGeos, vaporGeos]);

  // Persistent animation state refs
  const eraProgressRef = useRef(0);
  const cloudDriftRef = useRef(0);
  const ribbonOpacityRef = useRef({ moisture: 0, vapor: 0, shimmer: 0, stream: 0, rain: 1 });

  const moistureColor = useMemo(() => new THREE.Color('#7CC6D6'), []);
  const vaporColor = useMemo(() => new THREE.Color('#8FD8E8'), []);
  const shimmerColor = useMemo(() => new THREE.Color('#E08A4E'), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const lerpAlpha = 1 - Math.exp(-3.4 * dt);

    // 1. Lerp terrain vertex colors ONLY while transition delta is active
    const geo = terrainGeoRef.current;
    if (geo) {
      const colorAttr = geo.attributes.color as THREE.BufferAttribute;
      const arr = colorAttr.array as Float32Array;
      const target = eraColors[activeEraIndex];
      let maxDiff = 0;

      for (let i = 0; i < arr.length; i++) {
        const diff = target[i] - arr[i];
        if (Math.abs(diff) > 0.0015) {
          arr[i] += diff * lerpAlpha;
          if (Math.abs(diff) > maxDiff) maxDiff = Math.abs(diff);
        }
      }
      if (maxDiff > 0.0015) {
        colorAttr.needsUpdate = true;
      }
    }

    // 2. Lerp northern Lake Turkana water level & scale
    if (waterRef.current) {
      const targetY = ERA_WATER_Y[activeEraIndex];
      const targetS = ERA_WATER_SCALE[activeEraIndex];
      waterRef.current.position.y = THREE.MathUtils.lerp(
        waterRef.current.position.y,
        targetY,
        lerpAlpha
      );
      const curS = waterRef.current.scale.x;
      const nextS = THREE.MathUtils.lerp(curS, targetS, lerpAlpha);
      waterRef.current.scale.set(nextS, 1, nextS);
    }

    // 3. Lerp 250 InstancedMesh trees (staggered wave in Era 3)
    const trunkMesh = trunkInstRef.current;
    const crownMesh = crownInstRef.current;
    const currentTreeScales = currentTreeScalesRef.current;
    if (trunkMesh && crownMesh && currentTreeScales) {
      let anyTreeMoved = false;
      for (let i = 0; i < trees.length; i++) {
        const tr = trees[i];
        const target = tr.eraScales[activeEraIndex];
        const cur = currentTreeScales[i];
        const diff = target - cur;

        if (Math.abs(diff) > 0.002) {
          anyTreeMoved = true;
          const speedMult =
            activeEraIndex === 3 ? Math.max(0.35, 1.25 - tr.stagger * 0.75) : 1.0;
          const next = THREE.MathUtils.lerp(
            cur,
            target,
            Math.min(1, lerpAlpha * speedMult)
          );
          currentTreeScales[i] = next;

          // Trunk
          dummy.position.set(tr.x, tr.y + 0.09 * next, tr.z);
          dummy.rotation.set(0, tr.rotY, 0);
          dummy.scale.set(next, next, next);
          dummy.updateMatrix();
          trunkMesh.setMatrixAt(i, dummy.matrix);

          // Crown (flat-topped acacia vs taller highland canopy)
          dummy.position.set(tr.x, tr.y + (tr.isAcacia ? 0.2 : 0.24) * next, tr.z);
          dummy.scale.set(
            next * (tr.isAcacia ? 1.25 : 0.92),
            next * (tr.isAcacia ? 0.58 : 1.05),
            next * (tr.isAcacia ? 1.25 : 0.92)
          );
          dummy.updateMatrix();
          crownMesh.setMatrixAt(i, dummy.matrix);
        }
      }

      if (anyTreeMoved) {
        trunkMesh.instanceMatrix.needsUpdate = true;
        crownMesh.instanceMatrix.needsUpdate = true;
      }
    }

    // 4. Lerp cut stumps (visible in Era 2)
    const stumpMesh = stumpInstRef.current;
    const currentStumpScales = currentStumpScalesRef.current;
    if (stumpMesh && currentStumpScales) {
      let anyStumpMoved = false;
      const targetBase = activeEraIndex === 2 ? 1.0 : 0.001;
      for (let i = 0; i < stumps.length; i++) {
        const s = stumps[i];
        const target = targetBase * s.scale;
        const cur = currentStumpScales[i];
        if (Math.abs(target - cur) > 0.002) {
          anyStumpMoved = true;
          const next = THREE.MathUtils.lerp(cur, target, lerpAlpha);
          currentStumpScales[i] = next;
          dummy.position.set(s.x, s.y + 0.03 * next, s.z);
          dummy.rotation.set(0, s.rotY, 0);
          dummy.scale.set(next, next, next);
          dummy.updateMatrix();
          stumpMesh.setMatrixAt(i, dummy.matrix);
        }
      }
      if (anyStumpMoved) {
        stumpMesh.instanceMatrix.needsUpdate = true;
      }
    }

    // 5. Clouds: thickness, opacity, and drift speed per era
    const targetCloudScale =
      activeEraIndex === 0
        ? 1.1
        : activeEraIndex === 1
          ? 0.85
          : activeEraIndex === 2
            ? 0.55
            : 1.02;
    const targetCloudOpacity = activeEraIndex === 2 ? 0.52 : 0.94;
    const driftSpeed = activeEraIndex === 2 ? 0.42 : 0.08;
    cloudDriftRef.current = (cloudDriftRef.current + dt * driftSpeed) % (Math.PI * 2);

    if (cloudGroupRef.current) {
      const s = THREE.MathUtils.lerp(cloudGroupRef.current.scale.x, targetCloudScale, lerpAlpha);
      cloudGroupRef.current.scale.set(s, s * (activeEraIndex === 2 ? 0.72 : 1), s);
      cloudGroupRef.current.position.x = Math.sin(cloudDriftRef.current) * 0.35;
      cloudGroupRef.current.position.y = Math.sin(t * 0.6) * 0.03;
    }
    for (const mat of cloudMatRefs.current) {
      if (mat) {
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetCloudOpacity, lerpAlpha);
      }
    }

    // 6. Rain particles (active in Era 0 and Era 3)
    const targetRain = activeEraIndex === 0 ? 0.55 : activeEraIndex === 3 ? 0.45 : 0.0;
    ribbonOpacityRef.current.rain = THREE.MathUtils.lerp(
      ribbonOpacityRef.current.rain,
      targetRain,
      lerpAlpha
    );
    if (rainMatRef.current) {
      rainMatRef.current.opacity = ribbonOpacityRef.current.rain;
    }
    if (rainRef.current && ribbonOpacityRef.current.rain > 0.02) {
      const posAttr = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < rainSpeeds.length; i++) {
        arr[i * 3 + 1] -= rainSpeeds[i] * dt;
        if (arr[i * 3 + 1] < 0.2) arr[i * 3 + 1] = 1.82;
      }
      posAttr.needsUpdate = true;
    }

    // 7. Streams (Era 3), Moisture Ribbons (Era 1), Vapor Plumes (Era 3), Heat Shimmer (Era 2)
    eraProgressRef.current = THREE.MathUtils.lerp(
      eraProgressRef.current,
      activeEraIndex,
      lerpAlpha
    );

    const streamTarget = activeEraIndex === 3 ? 0.78 : 0.0;
    ribbonOpacityRef.current.stream = THREE.MathUtils.lerp(
      ribbonOpacityRef.current.stream,
      streamTarget,
      lerpAlpha
    );
    for (const mat of streamMatRefs.current) {
      if (mat) mat.opacity = ribbonOpacityRef.current.stream;
    }

    const moistureTarget = activeEraIndex === 1 ? 1.0 : 0.0;
    ribbonOpacityRef.current.moisture = THREE.MathUtils.lerp(
      ribbonOpacityRef.current.moisture,
      moistureTarget,
      lerpAlpha
    );
    for (const mat of moistureMatRefs.current) {
      if (mat) {
        mat.uniforms.uTime.value = t;
        mat.uniforms.uOpacity.value = ribbonOpacityRef.current.moisture;
      }
    }

    const vaporTarget = activeEraIndex === 3 ? 1.0 : 0.0;
    ribbonOpacityRef.current.vapor = THREE.MathUtils.lerp(
      ribbonOpacityRef.current.vapor,
      vaporTarget,
      lerpAlpha
    );
    for (const mat of vaporMatRefs.current) {
      if (mat) {
        mat.uniforms.uTime.value = t;
        mat.uniforms.uOpacity.value = ribbonOpacityRef.current.vapor;
      }
    }

    const shimmerTarget = activeEraIndex === 2 ? 1.0 : 0.0;
    ribbonOpacityRef.current.shimmer = THREE.MathUtils.lerp(
      ribbonOpacityRef.current.shimmer,
      shimmerTarget,
      lerpAlpha
    );
    for (const mat of shimmerMatRefs.current) {
      if (mat) {
        mat.uniforms.uTime.value = t;
        mat.uniforms.uOpacity.value = ribbonOpacityRef.current.shimmer;
      }
    }
  });

  return (
    <group position={[0, 0.05, 0]}>
      {/* Morphing topographic relief surface */}
      <mesh geometry={terrainGeo} ref={(m) => {
        if (m) terrainGeoRef.current = m.geometry as THREE.PlaneGeometry;
      }} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.92}
          metalness={0.02}
          flatShading
        />
      </mesh>

      {/* Matte architectural clay plinth skirt */}
      <mesh geometry={skirtGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color="#CFC2B2"
          roughness={0.94}
          metalness={0.01}
          flatShading
        />
      </mesh>

      {/* Northern Lake Turkana water plane */}
      <mesh
        ref={waterRef}
        position={[-1.95, ERA_WATER_Y[0], -0.15]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <circleGeometry args={[0.92, 24]} />
        <meshStandardMaterial
          color="#1D6A8C"
          roughness={0.35}
          metalness={0.06}
          transparent
          opacity={0.86}
          flatShading
        />
      </mesh>

      {/* 250 persistent InstancedMesh trees */}
      <instancedMesh
        ref={trunkInstRef}
        args={[undefined, undefined, trees.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.018, 0.028, 0.18, 5]} />
        <meshStandardMaterial color="#523D2E" roughness={0.92} flatShading />
      </instancedMesh>

      <instancedMesh
        ref={crownInstRef}
        args={[undefined, undefined, trees.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <icosahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial roughness={0.88} flatShading />
      </instancedMesh>

      {/* Cut stumps (Era 2) */}
      <instancedMesh
        ref={stumpInstRef}
        args={[undefined, undefined, stumps.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.024, 0.03, 0.055, 7]} />
        <meshStandardMaterial color="#C9A77C" roughness={0.88} flatShading />
      </instancedMesh>

      {/* Restored cerulean streams (Era 3) */}
      {streamGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshStandardMaterial
            ref={(el) => {
              streamMatRefs.current[idx] = el;
            }}
            color="#4CB5D8"
            roughness={0.3}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Era 1 moisture ribbons */}
      {moistureGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo} renderOrder={2}>
          <shaderMaterial
            ref={(el) => {
              moistureMatRefs.current[idx] = el;
            }}
            vertexShader={RIBBON_VERT}
            fragmentShader={RIBBON_FRAG}
            transparent
            depthWrite={false}
            uniforms={{
              uTime: { value: 0 },
              uPhase: { value: idx * 0.33 },
              uOpacity: { value: 0 },
              uColor: { value: moistureColor },
            }}
          />
        </mesh>
      ))}

      {/* Era 3 evapotranspiration ribbons */}
      {vaporGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo} renderOrder={2}>
          <shaderMaterial
            ref={(el) => {
              vaporMatRefs.current[idx] = el;
            }}
            vertexShader={RIBBON_VERT}
            fragmentShader={RIBBON_FRAG}
            transparent
            depthWrite={false}
            uniforms={{
              uTime: { value: 0 },
              uPhase: { value: idx * 0.28 },
              uOpacity: { value: 0 },
              uColor: { value: vaporColor },
            }}
          />
        </mesh>
      ))}

      {/* Era 2 rising amber heat-shimmer lines */}
      {shimmerDefs.map((s, idx) => (
        <mesh key={idx} position={[s.x, s.y + 0.55, s.z]} renderOrder={3}>
          <planeGeometry args={[0.12, 1.05, 1, 20]} />
          <shaderMaterial
            ref={(el) => {
              shimmerMatRefs.current[idx] = el;
            }}
            vertexShader={SHIMMER_VERT}
            fragmentShader={SHIMMER_FRAG}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            uniforms={{
              uTime: { value: 0 },
              uPhase: { value: s.phase },
              uOpacity: { value: 0 },
              uColor: { value: shimmerColor },
            }}
          />
        </mesh>
      ))}

      {/* Soft matte low-poly clouds (#F2F5F7) */}
      <group ref={cloudGroupRef}>
        {clouds.map((c, idx) => (
          <mesh key={idx} position={c.pos} scale={c.scale} castShadow>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              ref={(el) => {
                cloudMatRefs.current[idx] = el;
              }}
              color="#F2F5F7"
              roughness={0.92}
              transparent
              opacity={0.94}
              flatShading
            />
          </mesh>
        ))}
      </group>

      {/* Gentle rain particle lines */}
      <points ref={rainRef} geometry={rainGeo}>
        <pointsMaterial
          ref={rainMatRef}
          color="#C9E3F2"
          size={0.045}
          transparent
          opacity={0.55}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

/**
 * Locked isometric-feel camera (~35° elevation) with gentle mouse parallax sway only.
 */
function ParallaxIsometricCamera() {
  const size = useThree((s) => s.size);

  const basePos = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect >= 1.25 ? 1 : 1.25 / aspect;
    // ~35° elevation isometric-style view
    return new THREE.Vector3(5.6 * k, 5.2 * k, 6.8 * k);
  }, [size.width, size.height]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const cam = state.camera;
    const targetX = basePos.x + state.pointer.x * 0.45;
    const targetY = basePos.y + state.pointer.y * 0.25;
    cam.position.x = THREE.MathUtils.lerp(cam.position.x, targetX, 1 - Math.exp(-4 * dt));
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, targetY, 1 - Math.exp(-4 * dt));
    cam.position.z = basePos.z;
    cam.lookAt(0, 0.25, 0);
  });

  return null;
}

export function KenyaTimelineScene({ activeEraIndex }: { activeEraIndex: number }) {
  return (
    <div className="relative w-full h-[360px] sm:h-[450px] lg:h-[500px] select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [5.6, 5.2, 6.8], fov: 30, near: 0.1, far: 80 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        {/* Warm key light casting soft shadows */}
        <directionalLight
          position={[-6, 10, 6]}
          intensity={1.75}
          color="#FFF2DC"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
          shadow-camera-near={1}
          shadow-camera-far={25}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />

        {/* Cool hemisphere fill light */}
        <hemisphereLight args={['#E6F1FA', '#C7B8A5', 0.68]} />

        {/* Subtle rim light */}
        <directionalLight position={[6, 5, -7]} intensity={0.58} color="#FFFFFF" />

        <Suspense fallback={null}>
          <DioramaContent activeEraIndex={activeEraIndex} />
        </Suspense>

        <ParallaxIsometricCamera />
      </Canvas>
    </div>
  );
}
