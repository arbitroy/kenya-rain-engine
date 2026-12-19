'use client';

import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  GEO_FEATURES,
  type LonLat,
  getKenyaElevationXZ,
  projectLonLat,
} from '@/data/kenyaGeography';
import { useSimulationStore } from '@/store/useSimulationStore';

function buildLakeShapeGeometry(ring: LonLat[]): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  ring.forEach((coord, idx) => {
    const [x, z] = projectLonLat(coord);
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildDrapeTubeGeometry(coords: LonLat[], radius: number): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const [x0, z0] = projectLonLat(coords[i]);
    const [x1, z1] = projectLonLat(coords[i + 1]);
    for (let s = 0; s < 6; s++) {
      const t = s / 6;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      pts.push(new THREE.Vector3(x, getKenyaElevationXZ(x, z) + 0.025, z));
    }
  }
  const [lx, lz] = projectLonLat(coords[coords.length - 1]);
  pts.push(new THREE.Vector3(lx, getKenyaElevationXZ(lx, lz) + 0.025, lz));

  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 56, radius, 6, false);
}

export function HydrologyLayer3D() {
  const riverMatsRef = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const megaLakeMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const megaLakeMeshRef = useRef<THREE.Mesh>(null);
  const nileMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const nileMeshRef = useRef<THREE.Mesh>(null);

  const turkanaMixRef = useRef(0);
  const elapsedRef = useRef(0);

  const {
    victoriaGeo,
    turkanaGeo,
    megaTurkanaGeo,
    nileTubeGeo,
    nileLinePts,
    riverGeos,
  } = useMemo(() => {
    const vic = buildLakeShapeGeometry(GEO_FEATURES.lakeVictoriaKenya.coordinates[0] as LonLat[]);
    const turk = buildLakeShapeGeometry(GEO_FEATURES.lakeTurkana.coordinates[0] as LonLat[]);
    const mega = buildLakeShapeGeometry(GEO_FEATURES.megaLakeTurkana.coordinates[0] as LonLat[]);

    const nilePts: [number, number, number][] = GEO_FEATURES.nileOverflow.coordinates.map(
      (c) => {
        const [x, z] = projectLonLat(c);
        return [x, Math.max(0.06, getKenyaElevationXZ(x, z)) + 0.03, z];
      }
    );
    const nileCurve = new THREE.CatmullRomCurve3(
      nilePts.map(([x, y, z]) => new THREE.Vector3(x, y, z))
    );
    const nileTube = new THREE.TubeGeometry(nileCurve, 44, 0.038, 6, false);

    const rGeos = GEO_FEATURES.rivers.map((rv) => ({
      id: rv.id,
      geo: buildDrapeTubeGeometry(rv.coords, rv.id === 'tana' ? 0.034 : 0.026),
    }));

    return {
      victoriaGeo: vic,
      turkanaGeo: turk,
      megaTurkanaGeo: mega,
      nileTubeGeo: nileTube,
      nileLinePts: nilePts,
      riverGeos: rGeos,
    };
  }, []);

  useEffect(() => {
    return () => {
      victoriaGeo.dispose();
      turkanaGeo.dispose();
      megaTurkanaGeo.dispose();
      nileTubeGeo.dispose();
      riverGeos.forEach((r) => r.geo.dispose());
    };
  }, [victoriaGeo, turkanaGeo, megaTurkanaGeo, nileTubeGeo, riverGeos]);

  useFrame((_, delta) => {
    elapsedRef.current += Math.min(delta, 0.1);
    const state = useSimulationStore.getState();
    const isTurkana = state.era === 'turkana';
    const effectiveCover = isTurkana
      ? 0.96
      : Math.min(1, (state.cover + (state.corridor ? 12 : 0)) / 100);

    const k = Math.min(1, delta * 4.5);
    turkanaMixRef.current += ((isTurkana ? 1 : 0) - turkanaMixRef.current) * k;

    const pulse = 0.88 + 0.12 * Math.sin(elapsedRef.current * 2.2);

    // River glow intensity scales with canopy cover & biotic pump strength
    const riverEmissive = (0.28 + effectiveCover * 1.15) * pulse;
    const riverOpacity = 0.42 + effectiveCover * 0.58;

    riverMatsRef.current.forEach((mat) => {
      if (!mat) return;
      mat.emissiveIntensity = riverEmissive;
      mat.opacity = riverOpacity;
    });

    // Mega-Lake Turkana + Sobat-Nile overflow rise smoothly in 10,000 BP mode
    const m = turkanaMixRef.current;
    if (megaLakeMeshRef.current && megaLakeMatRef.current) {
      megaLakeMeshRef.current.visible = m > 0.02;
      megaLakeMeshRef.current.position.y = 0.03 + m * 0.14;
      megaLakeMatRef.current.opacity = m * 0.82;
      megaLakeMatRef.current.emissiveIntensity = m * 0.75 * pulse;
    }

    if (nileMeshRef.current && nileMatRef.current) {
      nileMeshRef.current.visible = m > 0.02;
      nileMeshRef.current.position.y = m * 0.04;
      nileMeshRef.current.scale.set(1, m, 1);
      nileMatRef.current.opacity = m * 0.92;
      nileMatRef.current.emissiveIntensity = m * 1.2 * pulse;
    }
  });

  return (
    <group>
      {/* Lake Victoria */}
      <mesh geometry={victoriaGeo} position={[0, 0.09, 0]}>
        <meshStandardMaterial
          color="#0284C7"
          emissive="#0369A1"
          emissiveIntensity={0.45}
          roughness={0.18}
          metalness={0.2}
        />
      </mesh>

      {/* Present-Day Lake Turkana */}
      <mesh geometry={turkanaGeo} position={[0, 0.095, 0]}>
        <meshStandardMaterial
          color="#0284C7"
          emissive="#0EA5E9"
          emissiveIntensity={0.5}
          roughness={0.18}
          metalness={0.2}
        />
      </mesh>

      {/* Ancient Mega-Lake Turkana (10,000 BP) */}
      <mesh ref={megaLakeMeshRef} geometry={megaTurkanaGeo} position={[0, 0.12, 0]}>
        <meshStandardMaterial
          ref={megaLakeMatRef}
          color="#0EA5E9"
          emissive="#38BDF8"
          emissiveIntensity={0.75}
          roughness={0.14}
          metalness={0.25}
          transparent
          opacity={0}
          toneMapped={false}
        />
      </mesh>

      {/* Sobat-Nile Overflow Channel (10,000 BP) */}
      <mesh ref={nileMeshRef} geometry={nileTubeGeo}>
        <meshStandardMaterial
          ref={nileMatRef}
          color="#7DD3FC"
          emissive="#38BDF8"
          emissiveIntensity={1.1}
          roughness={0.2}
          transparent
          opacity={0}
          toneMapped={false}
        />
      </mesh>
      <Line
        points={nileLinePts}
        color="#BAE6FD"
        lineWidth={1.2}
        dashed
        dashSize={0.2}
        gapSize={0.12}
        transparent
        opacity={0.4}
      />

      {/* Major Kenyan Rivers (Tana, Ewaso Ng'iro, Athi-Galana, Mara) */}
      {riverGeos.map((rv, idx) => (
        <mesh key={rv.id} geometry={rv.geo}>
          <meshStandardMaterial
            ref={(el) => {
              riverMatsRef.current[idx] = el;
            }}
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={0.9}
            roughness={0.25}
            transparent
            opacity={0.85}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
