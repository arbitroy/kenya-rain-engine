'use client';

import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  GEO_FEATURES,
  WATER_TOWERS,
  getKenyaElevationXZ,
  projectLonLat,
} from '@/data/kenyaGeography';
import { useSimulationStore } from '@/store/useSimulationStore';

export function WaterTowerMarkers() {
  const selectTower = useSimulationStore((s) => s.selectTower);
  const selectedId = useSimulationStore((s) => s.selectedFeature?.id);
  const era = useSimulationStore((s) => s.era);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const pulseRefs = useRef<(THREE.Mesh | null)[]>([]);
  const beaconRefs = useRef<(THREE.Mesh | null)[]>([]);

  const projectedTowers = useMemo(() => {
    return WATER_TOWERS.map((tw) => {
      const [x, z] = projectLonLat(tw.coords);
      const y = getKenyaElevationXZ(x, z);
      return { ...tw, x, y, z };
    });
  }, []);

  const projectedCities = useMemo(() => {
    return GEO_FEATURES.cities.map((c) => {
      const [x, z] = projectLonLat(c.coords);
      const y = getKenyaElevationXZ(x, z);
      return { ...c, x, y, z };
    });
  }, []);

  const landmarkLabels = useMemo(() => {
    const [ltX, ltZ] = projectLonLat([36.35, 3.45]);
    const [lvX, lvZ] = projectLonLat([33.7, -0.5]);
    const [ioX, ioZ] = projectLonLat([41.8, -3.4]);
    const [nileX, nileZ] = projectLonLat([34.35, 5.35]);
    return {
      turkana: { x: ltX, y: 0.18, z: ltZ },
      victoria: { x: lvX, y: 0.18, z: lvZ },
      ocean: { x: ioX, y: 0.14, z: ioZ },
      nile: { x: nileX, y: 0.25, z: nileZ },
    };
  }, []);

  useFrame((clockState) => {
    const t = clockState.clock.elapsedTime;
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
                setHoveredId(tw.id);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredId(null);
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

            {/* Crisp Floating Label */}
            <Html
              position={[0, 0.62, 0]}
              center
              distanceFactor={15}
              zIndexRange={[10, 0]}
            >
              <button
                type="button"
                onClick={() => selectTower(tw)}
                className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold tracking-wider whitespace-nowrap shadow-md border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-400 text-canopy border-white scale-110'
                    : 'bg-slate-950/85 text-emerald-100 border-emerald-400/50 hover:bg-emerald-900/90'
                }`}
              >
                {tw.shortName}
              </button>
            </Html>
          </group>
        );
      })}

      {/* Reference Kenyan Cities */}
      {projectedCities.map((city) => (
        <group key={city.name} position={[city.x, city.y + 0.03, city.z]}>
          <mesh>
            <sphereGeometry args={[city.highlight ? 0.075 : 0.055, 12, 12]} />
            <meshStandardMaterial
              color={city.highlight ? '#34D399' : '#F8FAFC'}
              emissive={city.highlight ? '#10B981' : '#94A3B8'}
              emissiveIntensity={0.4}
            />
          </mesh>
          <Html
            position={[0, 0.16, 0]}
            center
            distanceFactor={18}
            zIndexRange={[5, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <span
              className={`font-sans uppercase tracking-wider whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                city.highlight
                  ? 'text-[10px] font-extrabold text-white'
                  : 'text-[9px] font-semibold text-slate-200/85'
              }`}
            >
              {city.name}
            </span>
          </Html>
        </group>
      ))}

      {/* Geographic Water & Region Labels */}
      <Html
        position={[landmarkLabels.turkana.x, landmarkLabels.turkana.y, landmarkLabels.turkana.z]}
        center
        distanceFactor={20}
        zIndexRange={[4, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <span className="font-mono text-[9px] font-bold tracking-widest text-sky-200 whitespace-nowrap drop-shadow-[0_1px_3px_rgba(8,47,73,0.95)]">
          {era === 'turkana' ? 'MEGA-LAKE TURKANA' : 'LAKE TURKANA'}
        </span>
      </Html>

      <Html
        position={[landmarkLabels.victoria.x, landmarkLabels.victoria.y, landmarkLabels.victoria.z]}
        center
        distanceFactor={20}
        zIndexRange={[4, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <span className="font-mono text-[9px] font-bold tracking-widest text-sky-200 whitespace-nowrap drop-shadow-[0_1px_3px_rgba(8,47,73,0.95)]">
          LAKE VICTORIA
        </span>
      </Html>

      <Html
        position={[landmarkLabels.ocean.x, landmarkLabels.ocean.y, landmarkLabels.ocean.z]}
        center
        distanceFactor={22}
        zIndexRange={[4, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <span className="font-mono text-[10px] font-extrabold tracking-[0.22em] text-sky-300/90 whitespace-nowrap">
          INDIAN OCEAN
        </span>
      </Html>

      {era === 'turkana' && (
        <Html
          position={[landmarkLabels.nile.x, landmarkLabels.nile.y, landmarkLabels.nile.z]}
          center
          distanceFactor={18}
          zIndexRange={[6, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <span className="px-2 py-0.5 rounded-full bg-sky-950/85 border border-sky-300/50 font-mono text-[9px] font-bold text-sky-200 whitespace-nowrap">
            Sobat–Nile Overflow
          </span>
        </Html>
      )}
    </group>
  );
}
