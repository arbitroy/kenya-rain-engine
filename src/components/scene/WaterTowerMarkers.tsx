'use client';

import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  WATER_TOWERS,
  getKenyaElevationXZ,
  projectLonLat,
} from '@/data/kenyaGeography';
import { useSimulationStore } from '@/store/useSimulationStore';

export function WaterTowerMarkers() {
  const selectTower = useSimulationStore((s) => s.selectTower);
  const selectedId = useSimulationStore((s) => s.selectedFeature?.id);
  const hoveredId = useSimulationStore((s) => s.hoveredTowerId);
  const setHoveredTowerId = useSimulationStore((s) => s.setHoveredTowerId);

  const pulseRefs = useRef<(THREE.Mesh | null)[]>([]);
  const elapsedRef = useRef(0);
  const beaconRefs = useRef<(THREE.Mesh | null)[]>([]);

  const projectedTowers = useMemo(() => {
    return WATER_TOWERS.map((tw) => {
      const [x, z] = projectLonLat(tw.coords);
      const y = getKenyaElevationXZ(x, z);
      return { ...tw, x, y, z };
    });
  }, []);

  useFrame((_, delta) => {
    elapsedRef.current += Math.min(delta, 0.1);
    const t = elapsedRef.current;
    const state = useSimulationStore.getState();
    const coverNorm = state.era === 'turkana' ? 0.96 : state.cover / 100;

    pulseRefs.current.forEach((ring, idx) => {
      if (!ring) return;
      const phase = (t * 0.55 + idx * 0.21) % 1;
      const scale = 0.8 + phase * (1.2 + coverNorm * 0.9);
      ring.scale.set(scale, scale, 1);
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - phase) * (0.45 + coverNorm * 0.4);
    });

    beaconRefs.current.forEach((beacon, idx) => {
      if (!beacon) return;
      beacon.rotation.y = t * 0.8 + idx;
      beacon.position.y = 0.34 + Math.sin(t * 2 + idx) * 0.04;
    });
  });

  return (
    <group>
      {/* Five Water Towers Interactive 3D Beacons */}
      {projectedTowers.map((tw, idx) => {
        const isSelected = selectedId === tw.id;
        const isHovered = hoveredId === tw.id;
        return (
          <group key={tw.id} position={[tw.x, tw.y, tw.z]}>
            {/* Ground Beacon Pedestal */}
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.12, 0.16, 0.1, 16]} />
              <meshStandardMaterial
                color={isSelected ? '#34D399' : '#10B981'}
                emissive="#10B981"
                emissiveIntensity={isSelected || isHovered ? 1.2 : 0.6}
              />
            </mesh>

            {/* Floating Crystal Beacon */}
            <mesh
              ref={(el) => {
                beaconRefs.current[idx] = el;
              }}
              position={[0, 0.34, 0]}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                selectTower(tw);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredTowerId(tw.id);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredTowerId(null);
                document.body.style.cursor = 'auto';
              }}
            >
              <octahedronGeometry args={[isSelected || isHovered ? 0.16 : 0.12, 0]} />
              <meshStandardMaterial
                color="#A7F3D0"
                emissive="#34D399"
                emissiveIntensity={isSelected || isHovered ? 1.8 : 1.1}
                toneMapped={false}
              />
            </mesh>

            {/* Pulsing Atmospheric Condenser Ring */}
            <mesh
              ref={(el) => {
                pulseRefs.current[idx] = el;
              }}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.06, 0]}
            >
              <ringGeometry args={[0.2, 0.25, 32]} />
              <meshBasicMaterial
                color="#34D399"
                transparent
                opacity={0.7}
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
