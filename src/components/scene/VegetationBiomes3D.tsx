'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  GEO_FEATURES,
  type LonLat,
  VEGETATION_POLYGONS,
  getKenyaElevationXZ,
  isPointInPolygon,
  projectLonLat,
} from '@/data/kenyaGeography';
import { useSimulationStore } from '@/store/useSimulationStore';

interface TreeInstance {
  x: number;
  y: number;
  z: number;
  baseScale: number;
  threshold: number;
  rotY: number;
  group: 'montane' | 'holocene' | 'corridor';
}

// Deterministic PRNG so tree placement is stable across renders
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getPolygonBounds(ring: LonLat[]) {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  return { minLon, maxLon, minLat, maxLat };
}

export function VegetationBiomes3D() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const scalesRef = useRef<Float32Array | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { treeGeo, treeMat, instances, colors } = useMemo(() => {
    const rng = mulberry32(4042026);
    const list: TreeInstance[] = [];
    const colList: THREE.Color[] = [];

    const montanePalette = [
      new THREE.Color('#10B981'),
      new THREE.Color('#059669'),
      new THREE.Color('#34D399'),
      new THREE.Color('#047857'),
    ];
    const holocenePalette = [
      new THREE.Color('#22C55E'),
      new THREE.Color('#10B981'),
      new THREE.Color('#65A30D'),
    ];
    const corridorPalette = [
      new THREE.Color('#34D399'),
      new THREE.Color('#10B981'),
      new THREE.Color('#FBBF24'),
    ];

    // 1. Montane Closed-Canopy & Sky-Island Clusters (~720 trees)
    const countPerCluster: Record<string, number> = {
      'mau-canopy': 155,
      'mtkenya-canopy': 140,
      'aberdare-canopy': 105,
      'cherangany-canopy': 85,
      'elgon-canopy': 75,
      'kakamega-canopy': 55,
      'mathews-sky-island': 40,
      'marsabit-sky-island': 30,
      'chyulu-taita-canopy': 45,
    };

    for (const cluster of VEGETATION_POLYGONS.montaneClusters) {
      const targetCount = countPerCluster[cluster.id] ?? 50;
      const bounds = getPolygonBounds(cluster.coords);
      let placed = 0;
      let attempts = 0;

      while (placed < targetCount && attempts < targetCount * 12) {
        attempts++;
        const lon = bounds.minLon + rng() * (bounds.maxLon - bounds.minLon);
        const lat = bounds.minLat + rng() * (bounds.maxLat - bounds.minLat);
        if (!isPointInPolygon([lon, lat], cluster.coords)) continue;

        const [x, z] = projectLonLat([lon, lat]);
        const y = getKenyaElevationXZ(x, z);
        list.push({
          x,
          y,
          z,
          baseScale: 0.72 + rng() * 0.62,
          threshold: 0.04 + rng() * 0.92,
          rotY: rng() * Math.PI * 2,
          group: 'montane',
        });
        colList.push(montanePalette[Math.floor(rng() * montanePalette.length)]);
        placed++;
      }
    }

    // 2. 10,000 BP Holocene Green Turkana Savanna-Woodland (~320 trees)
    const holoRing = VEGETATION_POLYGONS.holoceneWoodland.coordinates[0] as LonLat[];
    const holoBounds = getPolygonBounds(holoRing);
    let holoPlaced = 0;
    let holoAttempts = 0;
    while (holoPlaced < 320 && holoAttempts < 3200) {
      holoAttempts++;
      const lon = holoBounds.minLon + rng() * (holoBounds.maxLon - holoBounds.minLon);
      const lat = holoBounds.minLat + rng() * (holoBounds.maxLat - holoBounds.minLat);
      if (!isPointInPolygon([lon, lat], holoRing)) continue;
      // Avoid spawning inside Mega-Lake Turkana water area
      if (isPointInPolygon([lon, lat], GEO_FEATURES.megaLakeTurkana.coordinates[0] as LonLat[])) {
        continue;
      }

      const [x, z] = projectLonLat([lon, lat]);
      const y = getKenyaElevationXZ(x, z);
      list.push({
        x,
        y,
        z,
        baseScale: 0.62 + rng() * 0.52,
        threshold: rng() * 0.5,
        rotY: rng() * Math.PI * 2,
        group: 'holocene',
      });
      colList.push(holocenePalette[Math.floor(rng() * holocenePalette.length)]);
      holoPlaced++;
    }

    // 3. Dryland Agroforestry Corridor Trees (~180 trees along north & south corridors)
    const corridorLines = [GEO_FEATURES.corridors.north, GEO_FEATURES.corridors.south];
    for (const line of corridorLines) {
      for (let i = 0; i < line.length - 1; i++) {
        const [lon0, lat0] = line[i];
        const [lon1, lat1] = line[i + 1];
        for (let s = 0; s < 22; s++) {
          const t = rng();
          const jitterLon = (rng() - 0.5) * 0.28;
          const jitterLat = (rng() - 0.5) * 0.24;
          const lon = lon0 + (lon1 - lon0) * t + jitterLon;
          const lat = lat0 + (lat1 - lat0) * t + jitterLat;
          const [x, z] = projectLonLat([lon, lat]);
          const y = getKenyaElevationXZ(x, z);
          list.push({
            x,
            y,
            z,
            baseScale: 0.68 + rng() * 0.45,
            threshold: rng() * 0.5,
            rotY: rng() * Math.PI * 2,
            group: 'corridor',
          });
          colList.push(corridorPalette[Math.floor(rng() * corridorPalette.length)]);
        }
      }
    }

    // Stylized low-poly canopy crown geometry (elevated slightly so base rests on terrain)
    const geo = new THREE.ConeGeometry(0.085, 0.22, 6);
    geo.translate(0, 0.11, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.72,
      metalness: 0.04,
      flatShading: true,
    });

    return { treeGeo: geo, treeMat: mat, instances: list, colors: colList };
  }, []);

  useEffect(() => {
    scalesRef.current = new Float32Array(instances.length);
    const mesh = meshRef.current;
    if (mesh) {
      for (let i = 0; i < instances.length; i++) {
        mesh.setColorAt(i, colors[i]);
        dummy.position.set(instances[i].x, instances[i].y, instances[i].z);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    return () => {
      treeGeo.dispose();
      treeMat.dispose();
    };
  }, [instances, colors, treeGeo, treeMat, dummy]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    const scales = scalesRef.current;
    if (!mesh || !scales) return;

    const state = useSimulationStore.getState();
    const isTurkana = state.era === 'turkana';
    const coverNorm = isTurkana ? 0.98 : state.cover / 100;
    const showBiomes = state.showBiomes;
    const corridorActive = state.corridor && !isTurkana;
    const k = Math.min(1, delta * 7.5);

    let changed = false;
    for (let i = 0; i < instances.length; i++) {
      const inst = instances[i];
      let target = 0;

      if (showBiomes) {
        if (inst.group === 'montane') {
          if (coverNorm >= inst.threshold) {
            const fullness = Math.min(1, 0.65 + (coverNorm - inst.threshold) * 1.1);
            target = inst.baseScale * fullness;
          }
        } else if (inst.group === 'holocene') {
          target = isTurkana ? inst.baseScale : 0;
        } else if (inst.group === 'corridor') {
          target = corridorActive ? inst.baseScale : 0;
        }
      }

      const curr = scales[i];
      if (Math.abs(target - curr) > 0.004) {
        const next = curr + (target - curr) * k;
        scales[i] = next;
        dummy.position.set(inst.x, inst.y, inst.z);
        dummy.rotation.set(0, inst.rotY, 0);
        dummy.scale.set(next, next * 1.15, next);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        changed = true;
      }
    }

    if (changed) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[treeGeo, treeMat, instances.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}
