'use client';

import { Line } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  GEO_FEATURES,
  KENYA_FALLBACK_GEOJSON,
  type LonLat,
  NEIGHBOR_FALLBACK_FEATURES,
  VEGETATION_POLYGONS,
  getKenyaElevationXZ,
  isPointInPolygon,
  projectLonLat,
  unprojectXZ,
} from '@/data/kenyaGeography';
import { useSimulationStore } from '@/store/useSimulationStore';

const TEX_SIZE = 512;
const ALPHA_SIZE = 1024;
const PLINTH_BOTTOM = -0.34;

function drawRingsOnCanvas(
  ctx: CanvasRenderingContext2D,
  rings: LonLat[][],
  minX: number,
  minZ: number,
  width: number,
  height: number,
  size: number,
  fillStyle: string
) {
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  for (const ring of rings) {
    ring.forEach((coord, idx) => {
      const [wx, wz] = projectLonLat(coord);
      const cx = ((wx - minX) / width) * size;
      const cy = ((wz - minZ) / height) * size;
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.closePath();
  }
  ctx.fill();
}

function drawPolylineOnCanvas(
  ctx: CanvasRenderingContext2D,
  coords: LonLat[],
  minX: number,
  minZ: number,
  width: number,
  height: number,
  size: number,
  strokeStyle: string,
  lineWidth: number
) {
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  coords.forEach((coord, idx) => {
    const [wx, wz] = projectLonLat(coord);
    const cx = ((wx - minX) / width) * size;
    const cy = ((wz - minZ) / height) * size;
    if (idx === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
}

function buildWatertightSkirtGeometry(ring: LonLat[]): THREE.BufferGeometry {
  const sampled: [number, number][] = [];
  const stepMax = 0.14;

  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, z0] = projectLonLat(ring[i]);
    const [x1, z1] = projectLonLat(ring[i + 1]);
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(dist / stepMax));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      sampled.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  if (sampled.length > 0) {
    sampled.push(sampled[0]);
  }

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < sampled.length; i++) {
    const [x, z] = sampled[i];
    const topY = getKenyaElevationXZ(x, z);
    positions.push(x, topY, z);
    positions.push(x, PLINTH_BOTTOM, z);
  }

  for (let i = 0; i < sampled.length - 1; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, b, c);
    indices.push(c, b, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function KenyaTerrainMesh() {
  const selectBiome = useSimulationStore((s) => s.selectBiome);
  const terrainMeshRef = useRef<THREE.Mesh>(null);
  const oceanMeshRef = useRef<THREE.Mesh>(null);

  const smoothStateRef = useRef({
    cover: 0.45,
    corridor: 0,
    turkana: 0,
    showBiomes: 1,
    time: 0,
  });

  const {
    terrainGeo,
    skirtGeo,
    borderPoints,
    riftPoints,
    neighborGeos,
    neighborBorders,
    alphaTex,
    biomeTex1,
    biomeTex2,
    centerX,
    centerZ,
  } = useMemo(() => {
    const ring = KENYA_FALLBACK_GEOJSON.geometry.coordinates[0] as LonLat[];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    const borderPts: [number, number, number][] = [];
    for (const coord of ring) {
      const [x, z] = projectLonLat(coord);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      borderPts.push([x, getKenyaElevationXZ(x, z) + 0.02, z]);
    }

    const pad = 0.25;
    minX -= pad;
    maxX += pad;
    minZ -= pad;
    maxZ += pad;

    const width = maxX - minX;
    const height = maxZ - minZ;
    const cX = (minX + maxX) / 2;
    const cZ = (minZ + maxZ) / 2;

    // 1. Displaced terrain plane
    const plane = new THREE.PlaneGeometry(width, height, 144, 160);
    plane.rotateX(-Math.PI / 2);
    const pos = plane.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cX;
      const wz = pos.getZ(i) + cZ;
      pos.setY(i, getKenyaElevationXZ(wx, wz));
    }
    pos.needsUpdate = true;
    plane.computeVertexNormals();

    // 2. Watertight vertical perimeter skirt
    const skirt = buildWatertightSkirtGeometry(ring);

    // 3. Alpha cutout texture (1024x1024) for exact national silhouette
    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = ALPHA_SIZE;
    alphaCanvas.height = ALPHA_SIZE;
    const aCtx = alphaCanvas.getContext('2d')!;
    aCtx.fillStyle = '#000000';
    aCtx.fillRect(0, 0, ALPHA_SIZE, ALPHA_SIZE);
    drawRingsOnCanvas(aCtx, [ring], minX, minZ, width, height, ALPHA_SIZE, '#ffffff');
    const alphaTexture = new THREE.CanvasTexture(alphaCanvas);
    alphaTexture.needsUpdate = true;

    // 4. Biome mask texture 1 (R: aridCore, G: aridEncroach, B: coastalBelt)
    const c1 = document.createElement('canvas');
    c1.width = TEX_SIZE;
    c1.height = TEX_SIZE;
    const ctx1 = c1.getContext('2d')!;
    ctx1.fillStyle = '#000000';
    ctx1.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    ctx1.globalCompositeOperation = 'lighter';
    drawRingsOnCanvas(
      ctx1,
      VEGETATION_POLYGONS.aridCore.coordinates as LonLat[][],
      minX,
      minZ,
      width,
      height,
      TEX_SIZE,
      'rgb(255, 0, 0)'
    );
    drawRingsOnCanvas(
      ctx1,
      VEGETATION_POLYGONS.aridEncroach.coordinates as LonLat[][],
      minX,
      minZ,
      width,
      height,
      TEX_SIZE,
      'rgb(0, 255, 0)'
    );
    drawRingsOnCanvas(
      ctx1,
      VEGETATION_POLYGONS.coastalBelt.coordinates as LonLat[][],
      minX,
      minZ,
      width,
      height,
      TEX_SIZE,
      'rgb(0, 0, 255)'
    );
    const tex1 = new THREE.CanvasTexture(c1);
    tex1.needsUpdate = true;

    // 5. Biome mask texture 2 (R: holocene, G: montane, B: corridor)
    const c2 = document.createElement('canvas');
    c2.width = TEX_SIZE;
    c2.height = TEX_SIZE;
    const ctx2 = c2.getContext('2d')!;
    ctx2.fillStyle = '#000000';
    ctx2.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    ctx2.globalCompositeOperation = 'lighter';
    drawRingsOnCanvas(
      ctx2,
      VEGETATION_POLYGONS.holoceneWoodland.coordinates as LonLat[][],
      minX,
      minZ,
      width,
      height,
      TEX_SIZE,
      'rgb(190, 0, 0)'
    );
    drawRingsOnCanvas(
      ctx2,
      VEGETATION_POLYGONS.holoceneRiparian.coordinates as LonLat[][],
      minX,
      minZ,
      width,
      height,
      TEX_SIZE,
      'rgb(65, 0, 0)'
    );
    drawRingsOnCanvas(
      ctx2,
      VEGETATION_POLYGONS.montaneClusters.map((m) => m.coords),
      minX,
      minZ,
      width,
      height,
      TEX_SIZE,
      'rgb(0, 255, 0)'
    );
    ctx2.filter = 'blur(3px)';
    drawPolylineOnCanvas(
      ctx2,
      GEO_FEATURES.corridors.north,
      minX,
      minZ,
      width,
      height,
      TEX_SIZE,
      'rgb(0, 0, 255)',
      16
    );
    drawPolylineOnCanvas(
      ctx2,
      GEO_FEATURES.corridors.south,
      minX,
      minZ,
      width,
      height,
      TEX_SIZE,
      'rgb(0, 0, 255)',
      15
    );
    ctx2.filter = 'none';
    const tex2 = new THREE.CanvasTexture(c2);
    tex2.needsUpdate = true;

    // 6. Rift Valley axis line conforming to terrain trough
    const riftRaw = GEO_FEATURES.riftValleyAxis.coordinates;
    const riftPts: [number, number, number][] = [];
    for (let i = 0; i < riftRaw.length - 1; i++) {
      const [x0, z0] = projectLonLat(riftRaw[i]);
      const [x1, z1] = projectLonLat(riftRaw[i + 1]);
      for (let s = 0; s < 12; s++) {
        const t = s / 12;
        const rx = x0 + (x1 - x0) * t;
        const rz = z0 + (z1 - z0) * t;
        riftPts.push([rx, getKenyaElevationXZ(rx, rz) + 0.025, rz]);
      }
    }
    const [lastRx, lastRz] = projectLonLat(riftRaw[riftRaw.length - 1]);
    riftPts.push([lastRx, getKenyaElevationXZ(lastRx, lastRz) + 0.025, lastRz]);

    // 7. Neighboring countries flat context slabs
    const nbGeos: THREE.BufferGeometry[] = [];
    const nbBorders: [number, number, number][][] = [];
    for (const feat of NEIGHBOR_FALLBACK_FEATURES) {
      const nbRing = feat.geometry.coordinates[0] as LonLat[];
      const shape = new THREE.Shape();
      const bPts: [number, number, number][] = [];
      nbRing.forEach((coord, idx) => {
        const [px, pz] = projectLonLat(coord);
        // Shape lies in XY, later rotated -PI/2 around X so (x, y) -> (x, -y)
        if (idx === 0) shape.moveTo(px, -pz);
        else shape.lineTo(px, -pz);
        bPts.push([px, 0.025, pz]);
      });
      const extrude = new THREE.ExtrudeGeometry(shape, {
        depth: 0.34,
        bevelEnabled: false,
      });
      extrude.rotateX(-Math.PI / 2);
      extrude.translate(0, -0.32, 0);
      nbGeos.push(extrude);
      nbBorders.push(bPts);
    }

    return {
      terrainGeo: plane,
      skirtGeo: skirt,
      borderPoints: borderPts,
      riftPoints: riftPts,
      neighborGeos: nbGeos,
      neighborBorders: nbBorders,
      alphaTex: alphaTexture,
      biomeTex1: tex1,
      biomeTex2: tex2,
      centerX: cX,
      centerZ: cZ,
    };
  }, []);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      skirtGeo.dispose();
      alphaTex.dispose();
      biomeTex1.dispose();
      biomeTex2.dispose();
      neighborGeos.forEach((g) => g.dispose());
    };
  }, [terrainGeo, skirtGeo, alphaTex, biomeTex1, biomeTex2, neighborGeos]);

  const terrainMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.86,
      metalness: 0.04,
      alphaMap: alphaTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uBiomeTex1 = { value: biomeTex1 };
      shader.uniforms.uBiomeTex2 = { value: biomeTex2 };
      shader.uniforms.uCover = { value: 0.45 };
      shader.uniforms.uCorridor = { value: 0 };
      shader.uniforms.uTurkana = { value: 0 };
      shader.uniforms.uShowBiomes = { value: 1 };
      shader.uniforms.uTime = { value: 0 };
      mat.userData.shader = shader;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 vKenyaUv;
          varying float vElev;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vKenyaUv = uv;
          vElev = position.y;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uBiomeTex1;
          uniform sampler2D uBiomeTex2;
          uniform float uCover;
          uniform float uCorridor;
          uniform float uTurkana;
          uniform float uShowBiomes;
          uniform float uTime;
          varying vec2 vKenyaUv;
          varying float vElev;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec3 b1 = texture2D(uBiomeTex1, vKenyaUv).rgb;
          vec3 b2 = texture2D(uBiomeTex2, vKenyaUv).rgb;

          float aridCore = b1.r;
          float aridEncroach = b1.g;
          float coastalBelt = b1.b;
          float holoceneMask = b2.r;
          float montaneMask = b2.g;
          float corridorMask = b2.b;

          // Base terrain olive-earth vs dryland ochre depending on cover
          vec3 lushSavanna = vec3(0.302, 0.486, 0.059);   // #4D7C0F
          vec3 midSavanna  = vec3(0.260, 0.415, 0.145);
          vec3 drySavanna  = vec3(0.631, 0.384, 0.027);   // #A16207
          float coverDry = clamp((0.55 - uCover) / 0.45, 0.0, 1.0);
          vec3 baseCol = mix(midSavanna, lushSavanna, smoothstep(0.35, 0.75, uCover));
          baseCol = mix(baseCol, drySavanna, coverDry * 0.72);

          // Northern Arid Ochre (#B45309 / #D97706)
          vec3 aridBaseCol = vec3(0.706, 0.325, 0.035);   // #B45309
          vec3 aridHotCol  = vec3(0.851, 0.467, 0.024);   // #D97706

          float aridCoreStrength = aridCore * (1.0 - uTurkana * 0.88);
          baseCol = mix(baseCol, aridBaseCol, aridCoreStrength * 0.78);

          // Southward desertification encroachment when cover < 55% (buffered by agroforestry corridor)
          float encroachAmt = clamp(((0.55 - uCover) / 0.50) * 0.92 - uCorridor * 0.48, 0.0, 0.92);
          baseCol = mix(baseCol, aridHotCol, aridEncroach * encroachAmt * (1.0 - uTurkana));

          // Coastal Mangrove & Forest Belt (#0D9488)
          vec3 coastalCol = vec3(0.051, 0.580, 0.533);
          baseCol = mix(baseCol, coastalCol, coastalBelt * 0.72);

          // Montane Closed-Canopy Water Towers (#10B981 -> degraded brown-olive at low cover)
          vec3 montaneLush = vec3(0.063, 0.725, 0.506);
          vec3 montaneCleared = vec3(0.45, 0.34, 0.18);
          float effectiveMontane = mix(uCover, 0.96, uTurkana);
          vec3 montaneCol = mix(montaneCleared, montaneLush, smoothstep(0.15, 0.80, effectiveMontane));
          baseCol = mix(baseCol, montaneCol, montaneMask * 0.86);

          // Dryland Agroforestry Corridor (Woven Emerald & Gold)
          float stripe = 0.5 + 0.5 * sin((vKenyaUv.x + vKenyaUv.y) * 260.0);
          vec3 corrCol = mix(vec3(0.204, 0.827, 0.600), vec3(0.984, 0.749, 0.141), stripe * 0.65);
          baseCol = mix(baseCol, corrCol, corridorMask * uCorridor * (1.0 - uTurkana) * 0.88);

          // 10,000 BP Holocene Green Turkana Savanna-Woodland (#059669 / #34D399)
          vec3 holoCol = mix(vec3(0.020, 0.588, 0.412), vec3(0.204, 0.827, 0.600), clamp(vElev * 0.7, 0.0, 1.0));
          baseCol = mix(baseCol, holoCol, holoceneMask * uTurkana * 0.86);

          // Elevation highland emerald rim tint
          float elevTint = smoothstep(0.45, 1.75, vElev);
          vec3 alpineMoss = mix(vec3(0.32, 0.44, 0.25), vec3(0.12, 0.68, 0.46), effectiveMontane);
          baseCol = mix(baseCol, alpineMoss, elevTint * 0.32);

          // Neutral slate-earth fallback when Vegetation Biomes overlay is toggled OFF
          vec3 neutralTopo = mix(vec3(0.13, 0.21, 0.18), vec3(0.25, 0.36, 0.30), elevTint);
          diffuseColor.rgb *= mix(neutralTopo, baseCol, uShowBiomes);`
        );
    };

    return mat;
  }, [alphaTex, biomeTex1, biomeTex2]);

  const oceanMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          // Sapphire-Teal Indian Ocean Depth Gradient (#0C4A6E -> #082F49 -> #051E30)
          float depthMix = clamp((vWorldPos.x + 8.0) / 22.0, 0.0, 1.0);
          vec3 shallowCol = vec3(0.047, 0.290, 0.431);
          vec3 midCol     = vec3(0.031, 0.184, 0.286);
          vec3 deepCol    = vec3(0.020, 0.118, 0.188);
          vec3 col = mix(shallowCol, midCol, smoothstep(0.1, 0.55, depthMix));
          col = mix(col, deepCol, smoothstep(0.55, 1.0, depthMix));

          // Subtle animated swell ripples
          float wave1 = sin(vWorldPos.x * 1.9 - vWorldPos.z * 1.3 + uTime * 0.9);
          float wave2 = cos(vWorldPos.x * 3.1 + vWorldPos.z * 2.2 - uTime * 0.65);
          float shimmer = smoothstep(0.72, 1.0, (wave1 + wave2) * 0.5);
          col += vec3(0.06, 0.20, 0.28) * shimmer * 0.55;

          // Subtle bathymetric grid lines
          float gx = abs(fract(vWorldPos.x * 0.35) - 0.5);
          float gz = abs(fract(vWorldPos.z * 0.35) - 0.5);
          float grid = 1.0 - smoothstep(0.0, 0.015, min(gx, gz));
          col += vec3(0.06, 0.22, 0.32) * grid * 0.22;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  useEffect(() => {
    return () => {
      terrainMaterial.dispose();
      oceanMaterial.dispose();
    };
  }, [terrainMaterial, oceanMaterial]);

  useFrame((_, delta) => {
    const state = useSimulationStore.getState();
    const targetTurkana = state.era === 'turkana' ? 1 : 0;
    const targetCover = state.era === 'turkana' ? 0.95 : state.cover / 100;
    const targetCorridor = state.corridor && state.era !== 'turkana' ? 1 : 0;
    const targetBiomes = state.showBiomes ? 1 : 0;

    const k = Math.min(1, delta * 5.5);
    const s = smoothStateRef.current;
    s.cover += (targetCover - s.cover) * k;
    s.corridor += (targetCorridor - s.corridor) * k;
    s.turkana += (targetTurkana - s.turkana) * k;
    s.showBiomes += (targetBiomes - s.showBiomes) * k;
    s.time += delta;

    const terrainMat = terrainMeshRef.current?.material as
      | (THREE.MeshStandardMaterial & {
          userData: { shader?: { uniforms: Record<string, { value: number }> } };
        })
      | undefined;
    const shader = terrainMat?.userData?.shader;
    if (shader) {
      shader.uniforms.uCover.value = s.cover;
      shader.uniforms.uCorridor.value = s.corridor;
      shader.uniforms.uTurkana.value = s.turkana;
      shader.uniforms.uShowBiomes.value = s.showBiomes;
      shader.uniforms.uTime.value = s.time;
    }

    const oceanMat = oceanMeshRef.current?.material as THREE.ShaderMaterial | undefined;
    if (oceanMat?.uniforms?.uTime) {
      oceanMat.uniforms.uTime.value = s.time;
    }
  });

  const handleTerrainClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const [lon, lat] = unprojectXZ(e.point.x, e.point.z);
    const state = useSimulationStore.getState();

    if (state.era === 'turkana' && lat > 0.5) {
      selectBiome('holocene');
      return;
    }
    if (isPointInPolygon([lon, lat], VEGETATION_POLYGONS.coastalBelt.coordinates[0] as LonLat[])) {
      selectBiome('coastal');
      return;
    }
    const inMontane = VEGETATION_POLYGONS.montaneClusters.some((c) =>
      isPointInPolygon([lon, lat], c.coords)
    );
    if (inMontane) {
      selectBiome('montane');
      return;
    }
    if (isPointInPolygon([lon, lat], VEGETATION_POLYGONS.aridCore.coordinates[0] as LonLat[])) {
      selectBiome('arid');
      return;
    }
    selectBiome('savanna');
  };

  return (
    <group>
      {/* Stylized Indian Ocean Water Plane */}
      <mesh
        ref={oceanMeshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[2, -0.05, 0]}
        material={oceanMaterial}
        receiveShadow
      >
        <planeGeometry args={[48, 48]} />
      </mesh>

      {/* Neighboring Countries Context Slabs */}
      <group>
        {neighborGeos.map((geo, idx) => (
          <mesh key={idx} geometry={geo} receiveShadow>
            <meshStandardMaterial color="#162231" roughness={0.92} metalness={0.05} />
          </mesh>
        ))}
        {neighborBorders.map((pts, idx) => (
          <Line
            key={`nb-line-${idx}`}
            points={pts}
            color="#2D4159"
            lineWidth={1.2}
            transparent
            opacity={0.85}
          />
        ))}
      </group>

      {/* Kenya Sculpted 3D Relief Top Surface */}
      <mesh
        ref={terrainMeshRef}
        geometry={terrainGeo}
        material={terrainMaterial}
        position={[centerX, 0, centerZ]}
        castShadow
        receiveShadow
        onClick={handleTerrainClick}
      />

      {/* Watertight Extruded Side Skirt Along Kenya's National Border */}
      <mesh geometry={skirtGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#172A24" roughness={0.88} metalness={0.08} />
      </mesh>

      {/* Crisp Glowing National Border Outline */}
      <Line
        points={borderPoints}
        color="#7DD3FC"
        lineWidth={2}
        transparent
        opacity={0.9}
      />

      {/* Great Rift Valley Subtle Trough Axis */}
      <Line
        points={riftPoints}
        color="#94A3B8"
        lineWidth={1.2}
        dashed
        dashSize={0.22}
        gapSize={0.14}
        transparent
        opacity={0.55}
      />
    </group>
  );
}
