'use client';

import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const BLOCK_W = 5;
const BLOCK_H = 1.2;
const BLOCK_D = 3;
const HALF_W = BLOCK_W / 2; // 2.5
const HALF_D = BLOCK_D / 2; // 1.5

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
 * Computes cellular crack distance in [0, 1] where 0 is right on a crevice
 * and 1 is the center of a dry earth plate.
 */
function crackFactor(x: number, z: number): number {
  const scale = 3.2;
  const px = x * scale + (noise2D(x * 2.1, z * 2.1, 3) - 0.5) * 0.45;
  const pz = z * scale + (noise2D(x * 2.1, z * 2.1, 9) - 0.5) * 0.45;

  const cellX = Math.floor(px);
  const cellZ = Math.floor(pz);

  let d1 = 99;
  let d2 = 99;

  for (let oz = -1; oz <= 1; oz++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cx = cellX + ox;
      const cz = cellZ + oz;
      const jx = cx + 0.15 + 0.7 * hash2(cx, cz, 11);
      const jz = cz + 0.15 + 0.7 * hash2(cx, cz, 23);
      const dx = px - jx;
      const dz = pz - jz;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < d1) {
        d2 = d1;
        d1 = dist;
      } else if (dist < d2) {
        d2 = dist;
      }
    }
  }

  const edge = d2 - d1;
  return THREE.MathUtils.smoothstep(edge, 0.03, 0.22);
}

/**
 * Split Earth Block (5 x 1.2 x 3) cleanly divided at x = 0.
 * Left half (x < 0): dark loam topsoil (#362B22) + lush emerald ground (#386641).
 * Right half (x > 0): cracked terracotta-ochre earth (#B86B43 with darker crevice variation).
 */
function SplitEarthBlock() {
  const { leftTopGeo, rightTopGeo } = useMemo(() => {
    const segX = 64;
    const segZ = 72;

    // Left emerald top plane (x in [-2.5, 0], z in [-1.5, 1.5])
    const lGeo = new THREE.PlaneGeometry(HALF_W, BLOCK_D, segX, segZ);
    lGeo.rotateX(-Math.PI / 2);
    lGeo.translate(-HALF_W / 2, 0, 0);

    const lPos = lGeo.attributes.position as THREE.BufferAttribute;
    const lColors = new Float32Array(lPos.count * 3);
    const emeraldBase = new THREE.Color('#386641');
    const emeraldRich = new THREE.Color('#2E5636');
    const emeraldHighlight = new THREE.Color('#44784D');
    const tmp = new THREE.Color();

    for (let i = 0; i < lPos.count; i++) {
      const x = lPos.getX(i);
      const z = lPos.getZ(i);
      // Keep the x = 0 seam and outer edges crisp while giving gentle organic undulation inside
      const edgeFade =
        THREE.MathUtils.smoothstep(Math.abs(x), 0.0, 0.28) *
        THREE.MathUtils.smoothstep(HALF_W - Math.abs(x), 0.0, 0.25) *
        THREE.MathUtils.smoothstep(HALF_D - Math.abs(z), 0.0, 0.25);

      const n = noise2D(x * 1.6 + 5, z * 1.6 + 5, 1);
      const h = (n - 0.4) * 0.06 * edgeFade;
      lPos.setY(i, 0.004 + h);

      tmp.copy(emeraldBase);
      if (n < 0.45) {
        tmp.lerp(emeraldRich, (0.45 - n) * 1.4);
      } else {
        tmp.lerp(emeraldHighlight, (n - 0.45) * 0.9);
      }
      lColors[i * 3] = tmp.r;
      lColors[i * 3 + 1] = tmp.g;
      lColors[i * 3 + 2] = tmp.b;
    }
    lGeo.setAttribute('color', new THREE.BufferAttribute(lColors, 3));
    lGeo.computeVertexNormals();

    // Right cracked terracotta-ochre top plane (x in [0, 2.5], z in [-1.5, 1.5])
    const rGeo = new THREE.PlaneGeometry(HALF_W, BLOCK_D, segX, segZ);
    rGeo.rotateX(-Math.PI / 2);
    rGeo.translate(HALF_W / 2, 0, 0);

    const rPos = rGeo.attributes.position as THREE.BufferAttribute;
    const rColors = new Float32Array(rPos.count * 3);
    const terraBase = new THREE.Color('#B86B43');
    const terraWarm = new THREE.Color('#C87B50');
    const creviceDark = new THREE.Color('#66311A');

    for (let i = 0; i < rPos.count; i++) {
      const x = rPos.getX(i);
      const z = rPos.getZ(i);
      const seamFade = THREE.MathUtils.smoothstep(x, 0.0, 0.14);
      const crack = crackFactor(x, z);
      const dust = noise2D(x * 2.2, z * 2.2, 7);

      const creviceDepth = (1 - crack) * 0.036 * seamFade;
      const plateTilt = (dust - 0.5) * 0.025 * seamFade;
      rPos.setY(i, 0.004 + plateTilt - creviceDepth);

      tmp.copy(terraBase).lerp(terraWarm, dust * 0.42);
      tmp.lerp(creviceDark, (1 - crack) * 0.85);

      rColors[i * 3] = tmp.r;
      rColors[i * 3 + 1] = tmp.g;
      rColors[i * 3 + 2] = tmp.b;
    }
    rGeo.setAttribute('color', new THREE.BufferAttribute(rColors, 3));
    rGeo.computeVertexNormals();

    return { leftTopGeo: lGeo, rightTopGeo: rGeo };
  }, []);

  return (
    <group>
      {/* Left cutaway block: Rich dark loam topsoil (#362B22) */}
      <mesh position={[-HALF_W / 2, -BLOCK_H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[HALF_W, BLOCK_H, BLOCK_D]} />
        <meshStandardMaterial color="#362B22" roughness={0.92} metalness={0.02} />
      </mesh>

      {/* Left emerald turf lip & top ground plane (#386641) */}
      <mesh position={[-HALF_W / 2, -0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[HALF_W, 0.08, BLOCK_D]} />
        <meshStandardMaterial color="#386641" roughness={0.86} metalness={0.02} />
      </mesh>
      <mesh geometry={leftTopGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.86} metalness={0.02} />
      </mesh>

      {/* Right cutaway block: Dry terracotta-ochre earth (#B86B43) */}
      <mesh position={[HALF_W / 2, -BLOCK_H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[HALF_W, BLOCK_H, BLOCK_D]} />
        <meshStandardMaterial color="#9E5734" roughness={0.94} metalness={0.01} />
      </mesh>

      {/* Right dry surface crust & cracked top plane (#B86B43 + dark crevices) */}
      <mesh position={[HALF_W / 2, -0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[HALF_W, 0.08, BLOCK_D]} />
        <meshStandardMaterial color="#B86B43" roughness={0.92} metalness={0.01} />
      </mesh>
      <mesh geometry={rightTopGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.94} metalness={0.01} />
      </mesh>

      {/* Crisp divider seam at x = 0 */}
      <mesh position={[0, -BLOCK_H / 2 + 0.002, 0]}>
        <boxGeometry args={[0.016, BLOCK_H + 0.012, BLOCK_D + 0.004]} />
        <meshStandardMaterial color="#251D17" roughness={0.9} />
      </mesh>
    </group>
  );
}

interface TreeInstance {
  x: number;
  z: number;
  scale: number;
  rotY: number;
  color: THREE.Color;
}

/**
 * Dense InstancedMesh low-poly trees on the healthy left half (#2B5836 to #4F7D4E).
 */
function HealthyForest() {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const lowerCanopyRef = useRef<THREE.InstancedMesh>(null);
  const upperCanopyRef = useRef<THREE.InstancedMesh>(null);

  const trees = useMemo<TreeInstance[]>(() => {
    const palette = [
      new THREE.Color('#2B5836'),
      new THREE.Color('#35673E'),
      new THREE.Color('#3F7245'),
      new THREE.Color('#4F7D4E'),
    ];

    const list: TreeInstance[] = [];
    // Stratified jittered grid for dense, even forest coverage on x in [-2.35, -0.18]
    const cols = 7;
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const jx = hash2(c, r, 31) - 0.5;
        const jz = hash2(c, r, 47) - 0.5;
        const x = -2.32 + ((c + 0.5 + jx * 0.65) / cols) * 2.12;
        const z = -1.34 + ((r + 0.5 + jz * 0.65) / rows) * 2.68;

        // Slight organic thinning near the very corners
        if (hash2(c, r, 61) < 0.08) continue;

        const scale = 0.72 + hash2(c, r, 73) * 0.55;
        const rotY = hash2(c, r, 89) * Math.PI * 2;
        const colorMix = hash2(c, r, 97);
        const idx = Math.min(palette.length - 1, Math.floor(colorMix * palette.length));
        const color = palette[idx].clone().lerp(palette[(idx + 1) % palette.length], 0.35);

        list.push({ x, z, scale, rotY, color });
      }
    }
    return list;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const trunkMesh = trunkRef.current;
    const lowerMesh = lowerCanopyRef.current;
    const upperMesh = upperCanopyRef.current;
    if (!trunkMesh || !lowerMesh || !upperMesh) return;

    trees.forEach((t, i) => {
      // Trunk
      dummy.position.set(t.x, 0.14 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      // Lower canopy cone
      dummy.position.set(t.x, 0.4 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      lowerMesh.setMatrixAt(i, dummy.matrix);
      lowerMesh.setColorAt(i, t.color);

      // Upper canopy cone
      dummy.position.set(t.x, 0.64 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY + 0.5, 0);
      dummy.scale.set(t.scale * 0.74, t.scale * 0.78, t.scale * 0.74);
      dummy.updateMatrix();
      upperMesh.setMatrixAt(i, dummy.matrix);
      upperMesh.setColorAt(i, t.color.clone().offsetHSL(0, 0.02, 0.04));
    });

    trunkMesh.instanceMatrix.needsUpdate = true;
    lowerMesh.instanceMatrix.needsUpdate = true;
    upperMesh.instanceMatrix.needsUpdate = true;
    if (lowerMesh.instanceColor) lowerMesh.instanceColor.needsUpdate = true;
    if (upperMesh.instanceColor) upperMesh.instanceColor.needsUpdate = true;
  }, [trees]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.032, 0.048, 0.28, 6]} />
        <meshStandardMaterial color="#4D392B" roughness={0.9} />
      </instancedMesh>

      <instancedMesh ref={lowerCanopyRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[0.21, 0.44, 7]} />
        <meshStandardMaterial roughness={0.82} flatShading />
      </instancedMesh>

      <instancedMesh ref={upperCanopyRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[0.17, 0.38, 7]} />
        <meshStandardMaterial roughness={0.8} flatShading />
      </instancedMesh>
    </group>
  );
}

interface StumpDef {
  x: number;
  z: number;
  height: number;
  radius: number;
  rotY: number;
  tiltX: number;
  tiltZ: number;
}

const STUMPS: StumpDef[] = [
  { x: 0.38, z: -0.92, height: 0.17, radius: 0.095, rotY: 0.4, tiltX: 0.03, tiltZ: -0.02 },
  { x: 0.62, z: 0.34, height: 0.14, radius: 0.085, rotY: 1.2, tiltX: -0.02, tiltZ: 0.03 },
  { x: 0.94, z: -0.35, height: 0.19, radius: 0.105, rotY: 2.1, tiltX: 0.02, tiltZ: 0.02 },
  { x: 1.18, z: 0.95, height: 0.13, radius: 0.08, rotY: 0.8, tiltX: -0.03, tiltZ: -0.01 },
  { x: 1.38, z: -1.04, height: 0.16, radius: 0.09, rotY: 2.7, tiltX: 0.01, tiltZ: 0.04 },
  { x: 1.56, z: 0.14, height: 0.18, radius: 0.1, rotY: 1.7, tiltX: -0.02, tiltZ: -0.03 },
  { x: 1.86, z: -0.52, height: 0.14, radius: 0.082, rotY: 0.2, tiltX: 0.04, tiltZ: 0.01 },
  { x: 2.02, z: 0.72, height: 0.16, radius: 0.092, rotY: 2.4, tiltX: -0.01, tiltZ: 0.03 },
  { x: 2.22, z: -0.08, height: 0.13, radius: 0.078, rotY: 1.1, tiltX: 0.02, tiltZ: -0.02 },
];

/**
 * 9 short cut tree stumps on the deforested right half with pale exposed inner wood rings (#C9A77C).
 */
function CutTreeStumps() {
  return (
    <group>
      {STUMPS.map((s, idx) => (
        <group
          key={idx}
          position={[s.x, 0, s.z]}
          rotation={[s.tiltX, s.rotY, s.tiltZ]}
        >
          {/* Outer bark cylinder */}
          <mesh position={[0, s.height / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[s.radius * 0.88, s.radius * 1.12, s.height, 10]} />
            <meshStandardMaterial color="#5E4331" roughness={0.92} flatShading />
          </mesh>

          {/* Pale exposed inner wood top (#C9A77C) */}
          <mesh position={[0, s.height + 0.002, 0]} receiveShadow>
            <cylinderGeometry args={[s.radius * 0.8, s.radius * 0.8, 0.008, 12]} />
            <meshStandardMaterial color="#C9A77C" roughness={0.78} />
          </mesh>

          {/* Inner growth ring accent */}
          <mesh position={[0, s.height + 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[s.radius * 0.34, s.radius * 0.52, 14]} />
            <meshStandardMaterial color="#A8845A" roughness={0.82} />
          </mesh>

          {/* Heartwood center dot */}
          <mesh position={[0, s.height + 0.0075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[s.radius * 0.18, 10]} />
            <meshStandardMaterial color="#B38F66" roughness={0.82} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Calm, soft blue-white rain cloud (#E3ECF2) hovering over the healthy forest
 * with a subtle curtain of falling translucent rain particles (Points).
 */
function ForestRainCloud() {
  const cloudRef = useRef<THREE.Group>(null);
  const rainRef = useRef<THREE.Points>(null);

  const puffs = useMemo(
    () => [
      { pos: [-1.25, 2.08, 0.05] as [number, number, number], scale: [0.62, 0.42, 0.56] as [number, number, number] },
      { pos: [-1.68, 2.0, -0.12] as [number, number, number], scale: [0.48, 0.34, 0.44] as [number, number, number] },
      { pos: [-0.82, 1.98, 0.12] as [number, number, number], scale: [0.46, 0.32, 0.44] as [number, number, number] },
      { pos: [-1.34, 2.22, -0.05] as [number, number, number], scale: [0.44, 0.34, 0.42] as [number, number, number] },
      { pos: [-1.05, 2.02, -0.35] as [number, number, number], scale: [0.42, 0.3, 0.4] as [number, number, number] },
      { pos: [-1.45, 1.98, 0.38] as [number, number, number], scale: [0.4, 0.28, 0.38] as [number, number, number] },
    ],
    []
  );

  const { rainGeo, speeds } = useMemo(() => {
    const count = 220;
    const positions = new Float32Array(count * 3);
    const spd = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const rx = -2.1 + hash2(i, 1, 13) * 1.72;
      const ry = 0.25 + hash2(i, 2, 17) * 1.65;
      const rz = -0.85 + hash2(i, 3, 19) * 1.7;
      positions[i * 3] = rx;
      positions[i * 3 + 1] = ry;
      positions[i * 3 + 2] = rz;
      spd[i] = 1.35 + hash2(i, 4, 29) * 0.75;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { rainGeo: geo, speeds: spd };
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (cloudRef.current) {
      cloudRef.current.position.y = Math.sin(t * 0.7) * 0.04;
      cloudRef.current.position.x = Math.sin(t * 0.35) * 0.05;
    }

    if (rainRef.current) {
      const posAttr = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const step = Math.min(delta, 0.05);
      for (let i = 0; i < speeds.length; i++) {
        arr[i * 3 + 1] -= speeds[i] * step;
        if (arr[i * 3 + 1] < 0.18) {
          arr[i * 3 + 1] = 1.88;
        }
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <group>
      <group ref={cloudRef}>
        {puffs.map((p, idx) => (
          <mesh key={idx} position={p.pos} scale={p.scale} castShadow>
            <icosahedronGeometry args={[1, 2]} />
            <meshStandardMaterial
              color="#E3ECF2"
              roughness={0.92}
              metalness={0.0}
              flatShading
            />
          </mesh>
        ))}
      </group>

      <points ref={rainRef} geometry={rainGeo}>
        <pointsMaterial
          color="#CFE6F5"
          size={0.048}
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
 * Thinner, darker dispersing grey cloud (#9AA0A6) drifting away to the right
 * to visually tell the rain-shadow story.
 */
function DispersingShadowCloud() {
  const groupRef = useRef<THREE.Group>(null);
  const matRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  const puffs = useMemo(
    () => [
      { pos: [0.0, 0.0, 0.0] as [number, number, number], scale: [0.46, 0.18, 0.34] as [number, number, number] },
      { pos: [0.36, 0.04, 0.1] as [number, number, number], scale: [0.34, 0.14, 0.28] as [number, number, number] },
      { pos: [-0.34, -0.02, -0.08] as [number, number, number], scale: [0.32, 0.13, 0.25] as [number, number, number] },
      { pos: [0.62, 0.06, -0.05] as [number, number, number], scale: [0.24, 0.11, 0.2] as [number, number, number] },
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Smooth 10-second drift cycle moving rightward and fading slightly as it disperses
    const cycle = (t * 0.1) % 1;
    if (groupRef.current) {
      groupRef.current.position.x = 1.25 + cycle * 1.15;
      groupRef.current.position.y = 2.08 + Math.sin(t * 0.65) * 0.03 + cycle * 0.1;
      const spread = 1 + cycle * 0.14;
      groupRef.current.scale.set(spread, 1 - cycle * 0.16, spread);
    }
    const fade = Math.sin(cycle * Math.PI);
    const opacity = 0.28 + 0.52 * fade;
    for (const mat of matRefs.current) {
      if (mat) mat.opacity = opacity;
    }
  });

  return (
    <group ref={groupRef} position={[1.45, 2.08, 0.05]}>
      {puffs.map((p, idx) => (
        <mesh key={idx} position={p.pos} scale={p.scale}>
          <icosahedronGeometry args={[1, 2]} />
          <meshStandardMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            color="#9AA0A6"
            roughness={0.95}
            transparent
            opacity={0.75}
            depthWrite={false}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}

const SHIMMER_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float rise = uv.y;
    float wave = sin(rise * 10.0 - uTime * 2.6 + uPhase) * 0.055 * smoothstep(0.0, 0.35, rise);
    pos.x += wave;
    pos.z += cos(rise * 8.0 - uTime * 2.1 + uPhase) * 0.025 * smoothstep(0.0, 0.35, rise);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const SHIMMER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    // Crisp wavy vertical ribbon core with soft edge & top/bottom fade
    float centerDist = abs(vUv.x - 0.5) * 2.0;
    float lineCore = 1.0 - smoothstep(0.12, 0.85, centerDist);
    float vertFade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
    float pulse = 0.65 + 0.35 * sin(uTime * 2.2 - vUv.y * 5.0 + uPhase);

    float alpha = lineCore * vertFade * pulse * 0.58;
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(uColor, alpha);
  }
`;

const SHIMMER_LINES = [
  { x: 0.52, z: -0.58, height: 1.38, phase: 0.0, rotY: 0.25 },
  { x: 0.96, z: 0.44, height: 1.52, phase: 1.4, rotY: -0.35 },
  { x: 1.38, z: -0.18, height: 1.62, phase: 2.7, rotY: 0.15 },
  { x: 1.76, z: 0.62, height: 1.42, phase: 4.1, rotY: -0.2 },
  { x: 2.08, z: -0.68, height: 1.32, phase: 5.2, rotY: 0.4 },
];

/**
 * 5 wavy vertical heat-shimmer lines rising from the bare deforested soil
 * using a subtle amber-orange translucent shader (#E08A4E).
 */
function HeatShimmerLines() {
  const matRefs = useRef<(THREE.ShaderMaterial | null)[]>([]);
  const shimmerColor = useMemo(() => new THREE.Color('#E08A4E'), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (const mat of matRefs.current) {
      if (mat) {
        mat.uniforms.uTime.value = t;
      }
    }
  });

  return (
    <group>
      {SHIMMER_LINES.map((line, idx) => (
        <mesh
          key={idx}
          position={[line.x, line.height / 2 + 0.04, line.z]}
          rotation={[0, line.rotY, 0]}
          renderOrder={3}
        >
          <planeGeometry args={[0.14, line.height, 1, 28]} />
          <shaderMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            vertexShader={SHIMMER_VERT}
            fragmentShader={SHIMMER_FRAG}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            uniforms={{
              uTime: { value: 0 },
              uPhase: { value: line.phase },
              uColor: { value: shimmerColor },
            }}
          />
        </mesh>
      ))}
    </group>
  );
}

function CameraFit() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect >= 1.25 ? 1 : 1.25 / aspect;
    camera.position.set(0.2 * k, 4.1 * k, 9.2 * k);
    camera.lookAt(0, 0.45, 0);
    camera.updateProjectionMatrix();
  }, [camera, size]);

  return null;
}

export function DeforestationScene({ embedded = false }: { embedded?: boolean }) {
  return (
    <div
      className={
        embedded
          ? 'relative w-full h-[360px] sm:h-[450px] lg:h-[500px] bg-[#F7F6F2] select-none'
          : 'fixed inset-0 h-dvh w-full bg-[#F7F6F2]'
      }
    >
      <Canvas
        shadows
        flat
        dpr={[1, 2]}
        camera={{ position: [0.2, 4.1, 9.2], fov: 32, near: 0.1, far: 100 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#F7F6F2']} />

        {/* Balanced base fill */}
        <ambientLight intensity={0.45} color="#FAF8F4" />
        <hemisphereLight args={['#EEF5FA', '#C8B8A2', 0.42]} />

        {/* Cooler, softer directional light hitting the left forest canopy */}
        <directionalLight
          position={[-6.5, 8.5, 4.5]}
          intensity={1.35}
          color="#DCEEFF"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-4.5}
          shadow-camera-right={1.5}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
          shadow-camera-near={1}
          shadow-camera-far={25}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />

        {/* Warmer, harsher sun angle illuminating the dry right slope */}
        <directionalLight
          position={[7.5, 6.2, 3.8]}
          intensity={2.15}
          color="#FFD6A0"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-1.5}
          shadow-camera-right={4.5}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
          shadow-camera-near={1}
          shadow-camera-far={25}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />

        <Suspense fallback={null}>
          <Environment resolution={128} frames={1}>
            <Lightformer
              form="rect"
              intensity={1.5}
              color="#FFFFFF"
              position={[0, 6, 0]}
              rotation-x={Math.PI / 2}
              scale={[10, 10, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.0}
              color="#D4EBFA"
              position={[-6, 2, 4]}
              rotation-y={Math.PI / 2}
              scale={[8, 4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.1}
              color="#FFE0B2"
              position={[6, 2, 3]}
              rotation-y={-Math.PI / 2}
              scale={[8, 4, 1]}
            />
          </Environment>

          <group position={[0, 0.1, 0]}>
            <SplitEarthBlock />
            <HealthyForest />
            <CutTreeStumps />
            <ForestRainCloud />
            <DispersingShadowCloud />
            <HeatShimmerLines />
          </group>

          {/* Ground shadow catcher below the cutaway block */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.105, 0]} receiveShadow>
            <planeGeometry args={[30, 30]} />
            <shadowMaterial transparent opacity={0.16} color="#26221E" />
          </mesh>
        </Suspense>

        <CameraFit />
        <OrbitControls
          makeDefault
          target={[0, 0.45, 0]}
          enableZoom={!embedded}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={5.5}
          maxDistance={22}
          minPolarAngle={0.35}
          maxPolarAngle={1.45}
        />
      </Canvas>
    </div>
  );
}
