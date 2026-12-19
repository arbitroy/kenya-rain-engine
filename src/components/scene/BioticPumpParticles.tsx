'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  GEO_FEATURES,
  WATER_TOWERS,
  getKenyaElevationXZ,
  projectLonLat,
} from '@/data/kenyaGeography';
import { useSimulationStore } from '@/store/useSimulationStore';

const RIBBON_COUNT = 480;
const TRAIL_LEN = 8;
const RAIN_COUNT = 180;
const CLOUD_COUNT = 90;

interface WindParticle {
  x: number;
  y: number;
  z: number;
  speed: number;
  moisture: number;
  raining: number;
  life: number;
  maxLife: number;
  trailX: Float32Array;
  trailY: Float32Array;
  trailZ: Float32Array;
}

interface RainDrop {
  x: number;
  y: number;
  z: number;
  vy: number;
  life: number;
}

interface CloudPuff {
  x: number;
  y: number;
  z: number;
  baseScale: number;
  phase: number;
  towerIdx: number;
}

export function BioticPumpParticles() {
  const ribbonMeshRef = useRef<THREE.Mesh>(null);
  const rainMeshRef = useRef<THREE.InstancedMesh>(null);
  const cloudMeshRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { towerNodes, heatNodes, corridorNodes } = useMemo(() => {
    const tNodes = WATER_TOWERS.map((tw) => {
      const [x, z] = projectLonLat(tw.coords);
      return { x, y: getKenyaElevationXZ(x, z), z };
    });
    const hNodes = GEO_FEATURES.heatDomes.map((hd) => {
      const [x, z] = projectLonLat(hd.coords);
      return { x, z, r: hd.r };
    });
    const cNodes = [...GEO_FEATURES.corridors.north, ...GEO_FEATURES.corridors.south].map(
      (c) => {
        const [x, z] = projectLonLat(c);
        return { x, z };
      }
    );
    return { towerNodes: tNodes, heatNodes: hNodes, corridorNodes: cNodes };
  }, []);

  const { ribbonGeo, ribbonMat, rainGeo, rainMat, cloudGeo, cloudMat } = useMemo(() => {
    const vertsPerRibbon = TRAIL_LEN * 2;
    const totalVerts = RIBBON_COUNT * vertsPerRibbon;
    const positions = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 3);

    const indices: number[] = [];
    for (let r = 0; r < RIBBON_COUNT; r++) {
      const base = r * vertsPerRibbon;
      for (let s = 0; s < TRAIL_LEN - 1; s++) {
        const a = base + s * 2;
        const b = base + s * 2 + 1;
        const c = base + (s + 1) * 2;
        const d = base + (s + 1) * 2 + 1;
        indices.push(a, b, c, c, b, d);
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    rGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    rGeo.setIndex(indices);

    const rMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    const rnGeo = new THREE.CylinderGeometry(0.008, 0.014, 0.24, 4);
    const rnMat = new THREE.MeshBasicMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    const clGeo = new THREE.DodecahedronGeometry(0.24, 1);
    const clMat = new THREE.MeshStandardMaterial({
      color: '#E0F2FE',
      emissive: '#38BDF8',
      emissiveIntensity: 0.22,
      roughness: 0.9,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });

    return {
      ribbonGeo: rGeo,
      ribbonMat: rMat,
      rainGeo: rnGeo,
      rainMat: rnMat,
      cloudGeo: clGeo,
      cloudMat: clMat,
    };
  }, []);

  const particlesRef = useRef<WindParticle[]>([]);
  const rainDropsRef = useRef<RainDrop[]>([]);
  const cloudsRef = useRef<CloudPuff[]>([]);

  const spawnParticle = (p: WindParticle, randomScatter: boolean, season: string, era: string) => {
    const isShort = season === 'short';
    const isTurkana = era === 'turkana';

    p.x = randomScatter ? -6.2 + Math.random() * 16.5 : 4.2 + Math.random() * 6.5;
    if (isTurkana) {
      p.z = -7.2 + Math.random() * 14.5;
    } else if (isShort) {
      p.z = -6.8 + Math.random() * 9.8;
    } else {
      p.z = -2.2 + Math.random() * 10.2;
    }

    const baseElev = getKenyaElevationXZ(p.x, p.z);
    p.y = Math.max(0.28, baseElev + 0.3 + Math.random() * 0.28);
    p.speed = 1.65 + Math.random() * 1.15;
    p.moisture = 0.74;
    p.raining = 0;
    p.life = 0;
    p.maxLife = 3.2 + Math.random() * 2.4;

    for (let j = 0; j < TRAIL_LEN; j++) {
      p.trailX[j] = p.x;
      p.trailY[j] = p.y;
      p.trailZ[j] = p.z;
    }
  };

  useEffect(() => {
    const state = useSimulationStore.getState();
    const list: WindParticle[] = [];
    for (let i = 0; i < RIBBON_COUNT; i++) {
      const p: WindParticle = {
        x: 0,
        y: 0.5,
        z: 0,
        speed: 2,
        moisture: 0.75,
        raining: 0,
        life: 0,
        maxLife: 4,
        trailX: new Float32Array(TRAIL_LEN),
        trailY: new Float32Array(TRAIL_LEN),
        trailZ: new Float32Array(TRAIL_LEN),
      };
      spawnParticle(p, true, state.season, state.era);
      list.push(p);
    }
    particlesRef.current = list;

    const drops: RainDrop[] = [];
    for (let i = 0; i < RAIN_COUNT; i++) {
      drops.push({ x: 0, y: -10, z: 0, vy: 2.8 + Math.random() * 1.5, life: 0 });
    }
    rainDropsRef.current = drops;

    const puffs: CloudPuff[] = [];
    for (let i = 0; i < CLOUD_COUNT; i++) {
      const tIdx = i % towerNodes.length;
      const tw = towerNodes[tIdx];
      const angle = (i * 2.39996) % (Math.PI * 2);
      const rad = 0.15 + (i % 7) * 0.14;
      puffs.push({
        x: tw.x + Math.cos(angle) * rad,
        y: tw.y + 0.75 + (i % 4) * 0.14,
        z: tw.z + Math.sin(angle) * rad,
        baseScale: 0.65 + (i % 5) * 0.18,
        phase: i * 0.6,
        towerIdx: tIdx,
      });
    }
    cloudsRef.current = puffs;

    return () => {
      ribbonGeo.dispose();
      ribbonMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
    };
  }, [ribbonGeo, ribbonMat, rainGeo, rainMat, cloudGeo, cloudMat, towerNodes]);

  const rainCursorRef = useRef(0);
  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += Math.min(delta, 0.1);
    const state = useSimulationStore.getState();
    const isTurkana = state.era === 'turkana';
    const isShort = state.season === 'short';
    const effectiveCover = isTurkana ? 0.96 : state.cover / 100;

    const particles = particlesRef.current;
    const activeGeo = ribbonMeshRef.current?.geometry;
    if (!activeGeo) return;
    const posAttr = activeGeo.attributes.position as THREE.BufferAttribute;
    const colAttr = activeGeo.attributes.color as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;
    const colArr = colAttr.array as Float32Array;

    const rainDrops = rainDropsRef.current;
    const tNow = elapsedRef.current;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.life += dt;

      // Base Monsoon Wind Vector in 3D world space
      let vx = isShort ? -1.48 : -1.58;
      let vz = isShort ? 0.62 : -0.82;

      // 1. Biotic Pump Low-Pressure Pull toward Kenya's Five Water Towers
      let nearestDist = 999;
      for (let t = 0; t < towerNodes.length; t++) {
        const tw = towerNodes[t];
        const dx = tw.x - p.x;
        const dz = tw.z - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist < nearestDist) nearestDist = dist;

        if (dist < 5.6 && dist > 0.18) {
          const pull = effectiveCover * 0.95 * (1 - dist / 5.6);
          vx += (dx / dist) * pull;
          vz += (dz / dist) * pull;
        }
      }

      // 2. Dryland Agroforestry Corridor Relay
      if (state.corridor && !isTurkana) {
        for (let c = 0; c < corridorNodes.length; c++) {
          const cn = corridorNodes[c];
          const dx = cn.x - p.x;
          const dz = cn.z - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 2.6 && dist > 0.15) {
            vx += (dx / dist) * 0.32;
            vz += (dz / dist) * 0.28;
            p.moisture = Math.min(1, p.moisture + dt * 0.45);
          }
        }
      }

      // 3. Heat Dome High-Pressure Deflection at low cover
      if (!isTurkana && effectiveCover < 0.55) {
        const heatStrength = (0.55 - effectiveCover) * 2.1;
        for (let h = 0; h < heatNodes.length; h++) {
          const hd = heatNodes[h];
          const dx = p.x - hd.x;
          const dz = p.z - hd.z;
          const dist = Math.hypot(dx, dz);
          const maxR = hd.r * 1.55;
          if (dist < maxR && dist > 0.1) {
            const repel = heatStrength * (1 - dist / maxR);
            vx += (dx / dist) * repel * 1.15;
            vz += (dz / dist) * repel * 1.15;
            p.moisture = Math.max(0.08, p.moisture - dt * 0.85 * heatStrength);
          }
        }
      }

      // 4. Canopy Condensation, Uplift & Rain Spawning
      const condensationRadius = 0.72 + effectiveCover * 1.1;
      let upliftTarget = 0.34;
      if (nearestDist < condensationRadius && effectiveCover > 0.22) {
        p.moisture = Math.min(1, p.moisture + dt * 1.35 * effectiveCover);
        upliftTarget = 0.55 + effectiveCover * 0.55;
        if (Math.random() < dt * 4.5 * effectiveCover) {
          p.raining = 0.35;
          const drop = rainDrops[rainCursorRef.current % RAIN_COUNT];
          rainCursorRef.current++;
          drop.x = p.x + (Math.random() - 0.5) * 0.22;
          drop.y = p.y;
          drop.z = p.z + (Math.random() - 0.5) * 0.22;
          drop.life = 0.45;
        }
      } else if (isTurkana && p.z < -0.5 && p.x > -4.5 && p.x < 3.5) {
        p.moisture = Math.min(1, p.moisture + dt * 0.95);
        upliftTarget = 0.62;
        if (Math.random() < dt * 2.8) {
          const drop = rainDrops[rainCursorRef.current % RAIN_COUNT];
          rainCursorRef.current++;
          drop.x = p.x + (Math.random() - 0.5) * 0.25;
          drop.y = p.y;
          drop.z = p.z + (Math.random() - 0.5) * 0.25;
          drop.life = 0.45;
        }
      } else {
        p.moisture = Math.max(0.12, p.moisture - dt * 0.35 * (1.15 - effectiveCover));
      }

      if (p.raining > 0) p.raining -= dt;

      // Smooth wave turbulence & terrain-following elevation + canopy uplift
      const wave = Math.sin((p.x + p.life * 2.2) * 0.9) * 0.22;
      p.x += vx * p.speed * dt;
      p.z += (vz * p.speed + wave) * dt;

      const groundY = p.x < 4.5 && p.x > -6.5 && p.z > -7.5 && p.z < 8.0
        ? getKenyaElevationXZ(p.x, p.z)
        : 0.05;
      const targetY = Math.max(0.25, groundY + upliftTarget);
      p.y += (targetY - p.y) * Math.min(1, dt * 4.5);

      // Shift trail history
      for (let j = 0; j < TRAIL_LEN - 1; j++) {
        p.trailX[j] = p.trailX[j + 1];
        p.trailY[j] = p.trailY[j + 1];
        p.trailZ[j] = p.trailZ[j + 1];
      }
      p.trailX[TRAIL_LEN - 1] = p.x;
      p.trailY[TRAIL_LEN - 1] = p.y;
      p.trailZ[TRAIL_LEN - 1] = p.z;

      if (p.x < -7.5 || p.z < -8.2 || p.z > 8.6 || p.life > p.maxLife) {
        spawnParticle(p, false, state.season, state.era);
      }

      // Determine ribbon color from moisture level:
      // Cyan (#38BDF8) -> Emerald-Mint (#34D399) -> Amber (#FBBF24)
      let cr = 0.22;
      let cg = 0.74;
      let cb = 0.97;
      if (p.moisture > 0.78) {
        // #34D399
        cr = 0.204;
        cg = 0.827;
        cb = 0.6;
      } else if (p.moisture > 0.42) {
        // #38BDF8
        cr = 0.22;
        cg = 0.741;
        cb = 0.973;
      } else {
        // #FBBF24
        cr = 0.984;
        cg = 0.749;
        cb = 0.141;
      }

      // Write ribbon triangle-strip vertices
      const baseVert = i * TRAIL_LEN * 2;
      for (let j = 0; j < TRAIL_LEN; j++) {
        const px = p.trailX[j];
        const py = p.trailY[j];
        const pz = p.trailZ[j];

        const nextJ = Math.min(TRAIL_LEN - 1, j + 1);
        const prevJ = Math.max(0, j - 1);
        let dx = p.trailX[nextJ] - p.trailX[prevJ];
        let dz = p.trailZ[nextJ] - p.trailZ[prevJ];
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;

        // Lateral perpendicular vector in XZ
        const sx = -dz;
        const sz = dx;
        const tFrac = j / (TRAIL_LEN - 1);
        const halfW = tFrac * 0.032;

        const vIdx0 = (baseVert + j * 2) * 3;
        const vIdx1 = (baseVert + j * 2 + 1) * 3;

        posArr[vIdx0] = px + sx * halfW;
        posArr[vIdx0 + 1] = py;
        posArr[vIdx0 + 2] = pz + sz * halfW;

        posArr[vIdx1] = px - sx * halfW;
        posArr[vIdx1 + 1] = py;
        posArr[vIdx1 + 2] = pz - sz * halfW;

        const fade = tFrac * tFrac;
        colArr[vIdx0] = cr * fade;
        colArr[vIdx0 + 1] = cg * fade;
        colArr[vIdx0 + 2] = cb * fade;

        colArr[vIdx1] = cr * fade;
        colArr[vIdx1 + 1] = cg * fade;
        colArr[vIdx1 + 2] = cb * fade;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;

    // Update falling 3D rain streaks
    const rainMesh = rainMeshRef.current;
    if (rainMesh) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        const d = rainDrops[i];
        if (d.life > 0) {
          d.life -= dt;
          d.y -= d.vy * dt;
          d.x -= 0.35 * dt;
          const ground = getKenyaElevationXZ(d.x, d.z);
          if (d.y < ground) d.life = 0;

          dummy.position.set(d.x, d.y, d.z);
          dummy.rotation.set(0, 0, 0.14);
          dummy.scale.setScalar(d.life > 0 ? 1 : 0);
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0);
        }
        dummy.updateMatrix();
        rainMesh.setMatrixAt(i, dummy.matrix);
      }
      rainMesh.instanceMatrix.needsUpdate = true;
    }

    // Update soft condensation cloud puffs above highlands
    const cloudMesh = cloudMeshRef.current;
    if (cloudMesh) {
      const puffs = cloudsRef.current;
      const cloudVis = Math.max(0, (effectiveCover - 0.18) / 0.82);
      for (let i = 0; i < puffs.length; i++) {
        const c = puffs[i];
        const driftX = Math.sin(tNow * 0.45 + c.phase) * 0.22;
        const driftZ = Math.cos(tNow * 0.38 + c.phase) * 0.18;
        const puffScale = c.baseScale * cloudVis * (0.85 + 0.15 * Math.sin(tNow + c.phase));

        dummy.position.set(c.x + driftX, c.y, c.z + driftZ);
        dummy.rotation.set(0, c.phase + tNow * 0.08, 0);
        dummy.scale.set(puffScale * 1.45, puffScale * 0.55, puffScale * 1.15);
        dummy.updateMatrix();
        cloudMesh.setMatrixAt(i, dummy.matrix);
      }
      cloudMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <mesh ref={ribbonMeshRef} geometry={ribbonGeo} material={ribbonMat} frustumCulled={false} />
      <instancedMesh
        ref={rainMeshRef}
        args={[rainGeo, rainMat, RAIN_COUNT]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={cloudMeshRef}
        args={[cloudGeo, cloudMat, CLOUD_COUNT]}
        frustumCulled={false}
      />
    </group>
  );
}
