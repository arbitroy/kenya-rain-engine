'use client';

import { Line, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  GEO_FEATURES,
  type LonLat,
  getKenyaElevationLonLat,
  getKenyaElevationXZ,
  isPointInPolygon,
  projectLonLat,
} from '@/data/kenyaGeography';

const SCALE = 0.55;
const PATCH = { minLon: 31.6, maxLon: 42.0, minLat: 0.4, maxLat: 6.6 };
const MODERN_Y = 0.062;
const HIGH_Y = 0.3;
const TREE_COUNT = 150;

const LAKE_CENTER: LonLat = [36.35, 3.25];
const UP = new THREE.Vector3(0, 1, 0);
const DRY_COLOR = new THREE.Color('#BF8A55');
const WET_COLOR = new THREE.Color('#4C9459');

// Monsoon paths arrive from the east / southeast (Indian Ocean side).
const ARROW_STARTS: LonLat[] = [
  [41.4, 1.4],
  [41.6, 2.2],
  [41.3, 3.0],
  [41.5, 3.9],
  [41.0, 4.7],
  [40.4, 1.9],
  [40.2, 4.2],
  [39.6, 2.9],
];

const LAYOUT = (() => {
  const [ax, az] = projectLonLat([PATCH.minLon, PATCH.maxLat]);
  const [bx, bz] = projectLonLat([PATCH.maxLon, PATCH.minLat]);
  const minX = Math.min(ax, bx);
  const maxX = Math.max(ax, bx);
  const minZ = Math.min(az, bz);
  const maxZ = Math.max(az, bz);
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const [tx, tz] = projectLonLat(LAKE_CENTER);
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    cx,
    cz,
    width: maxX - minX,
    depth: maxZ - minZ,
    target: [(tx - cx) * SCALE, 0.1, (tz - cz) * SCALE] as [number, number, number],
  };
})();

function toLocal(lon: number, lat: number): [number, number] {
  const [wx, wz] = projectLonLat([lon, lat]);
  return [(wx - LAYOUT.cx) * SCALE, (wz - LAYOUT.cz) * SCALE];
}

function buildShapeGeometry(ring: LonLat[]): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  ring.forEach(([lon, lat], idx) => {
    const [lx, lz] = toLocal(lon, lat);
    if (idx === 0) shape.moveTo(lx, -lz);
    else shape.lineTo(lx, -lz);
  });
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

interface TreeInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  threshold: number;
}

const MODERN_LAKE_RING = GEO_FEATURES.lakeTurkana.coordinates[0] as LonLat[];
const MEGA_LAKE_RING = GEO_FEATURES.megaLakeTurkana.coordinates[0] as LonLat[];

function buildTreeData(): TreeInstance[] {
  const trees: TreeInstance[] = [];
  let seed = 20260419;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let guard = 0;
  while (trees.length < TREE_COUNT && guard < TREE_COUNT * 40) {
    guard++;
    const lon = 34.3 + rand() * 6.6; // Northern Kenya belt
    const lat = 2.0 + rand() * 3.1;
    const elev = getKenyaElevationLonLat(lon, lat);
    if (elev < 0.13) continue;
    if (isPointInPolygon([lon, lat], MODERN_LAKE_RING)) continue;
    if (isPointInPolygon([lon, lat], MEGA_LAKE_RING)) continue;
    const [x, z] = toLocal(lon, lat);
    trees.push({
      x,
      y: elev * SCALE,
      z,
      scale: 0.7 + rand() * 0.75,
      threshold: rand() * 0.6,
    });
  }
  return trees;
}

type LineHandle = { material: { opacity: number; dashOffset?: number } };

function TurkanaScene({ wet }: { wet: number }) {
  const wetRef = useRef(0);
  const introRef = useRef(0);
  const elapsedRef = useRef(0);

  const terrainMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const modernWaterRef = useRef<THREE.Mesh>(null);
  const megaWaterRef = useRef<THREE.Mesh>(null);
  const megaMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const treesRef = useRef<THREE.InstancedMesh>(null);
  const coneRefs = useRef<(THREE.Mesh | null)[]>([]);
  const strandRefs = useRef<(LineHandle | null)[]>([]);
  const nileRef = useRef<LineHandle | null>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { terrainGeo, modernGeo, megaGeo, trees, arrowCurves, nilePoints } = useMemo(() => {
    const plane = new THREE.PlaneGeometry(LAYOUT.width, LAYOUT.depth, 120, 90);
    plane.rotateX(-Math.PI / 2);
    const pos = plane.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + LAYOUT.cx;
      const wz = pos.getZ(i) + LAYOUT.cz;
      pos.setXYZ(
        i,
        pos.getX(i) * SCALE,
        getKenyaElevationXZ(wx, wz) * SCALE,
        pos.getZ(i) * SCALE
      );
    }
    pos.needsUpdate = true;
    plane.computeVertexNormals();

    const curves = ARROW_STARTS.map(([lon, lat], i) => {
      const [sx, sz] = toLocal(lon, lat);
      const endLon = LAKE_CENTER[0] + ((i % 3) - 1) * 0.16;
      const endLat = LAKE_CENTER[1] + ((Math.floor(i / 3) % 3) - 1) * 0.16;
      const [ex, ez] = toLocal(endLon, endLat);
      const mx = sx * 0.42 + ex * 0.58;
      const mz = sz * 0.42 + ez * 0.58 + 0.55;
      return new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.3 + (i % 3) * 0.045, sz),
        new THREE.Vector3(mx, 0.44 + (i % 2) * 0.05, mz),
        new THREE.Vector3(ex, 0.22, ez),
      ]);
    });

    const nile = (GEO_FEATURES.nileOverflow.coordinates as LonLat[]).map((c) => {
      const [x, z] = toLocal(c[0], c[1]);
      const y = Math.max(0.08, getKenyaElevationLonLat(c[0], c[1])) * SCALE + 0.05;
      return [x, y, z] as [number, number, number];
    });

    return {
      terrainGeo: plane,
      modernGeo: buildShapeGeometry(MODERN_LAKE_RING),
      megaGeo: buildShapeGeometry(MEGA_LAKE_RING),
      trees: buildTreeData(),
      arrowCurves: curves,
      nilePoints: nile,
    };
  }, []);

  const coneGeo = useMemo(() => new THREE.ConeGeometry(0.6, 1.8, 8), []);
  const coneMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#7DD3FC',
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
      }),
    []
  );
  const treeGeo = useMemo(() => new THREE.IcosahedronGeometry(0.085, 0), []);
  const treeMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#2FA36B', roughness: 0.85 }),
    []
  );

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      modernGeo.dispose();
      megaGeo.dispose();
      coneGeo.dispose();
      coneMat.dispose();
      treeGeo.dispose();
      treeMat.dispose();
    };
  }, [terrainGeo, modernGeo, megaGeo, coneGeo, coneMat, treeGeo, treeMat]);

  const strandPoints = useMemo(
    () =>
      arrowCurves.map((curve) =>
        curve.getPoints(26).map((p) => [p.x, p.y, p.z] as [number, number, number])
      ),
    [arrowCurves]
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    // Intro rise: the lake fills from modern level up to the ancient shoreline.
    introRef.current = Math.min(1, introRef.current + dt / 1.7);
    const p = introRef.current;
    const intro = p * p * (3 - 2 * p);

    const desired = wet * intro;
    wetRef.current += (desired - wetRef.current) * Math.min(1, dt * 5.5);
    const w = wetRef.current;

    const waterY = MODERN_Y + (HIGH_Y - MODERN_Y) * w;

    if (terrainMatRef.current) {
      terrainMatRef.current.color.copy(DRY_COLOR).lerp(WET_COLOR, w);
    }
    if (modernWaterRef.current) {
      modernWaterRef.current.position.y = waterY;
    }
    if (megaWaterRef.current && megaMatRef.current) {
      megaWaterRef.current.position.y = waterY + 0.006;
      megaMatRef.current.opacity = THREE.MathUtils.smoothstep(w, 0.08, 0.7) * 0.82;
      megaWaterRef.current.visible = megaMatRef.current.opacity > 0.02;
    }

    const m = THREE.MathUtils.smoothstep(w, 0.05, 0.85);

    // Monsoon arrowheads: slow and fade as the monsoon weakens.
    arrowCurves.forEach((curve, i) => {
      const cone = coneRefs.current[i];
      if (!cone) return;
            const speed = 0.05 + 0.13 * m;
        const u = (t * speed + i * 0.17) % 1;
        const pt = curve.getPointAt(u);
        const tan = curve.getTangentAt(u);
        cone.position.copy(pt);
        cone.quaternion.setFromUnitVectors(UP, tan.normalize());
        cone.scale.setScalar(0.065 + 0.06 * m);
        cone.visible = m > 0.02;
    });

    strandRefs.current.forEach((line) => {
      if (!line) return;
      line.material.opacity = 0.08 + 0.5 * m;
      if (line.material.dashOffset !== undefined) {
        line.material.dashOffset = -t * (0.25 + 1.6 * m);
      }
    });

    // Overflow channel toward the Nile: flows when the lake is near its high stand.
    if (nileRef.current) {
      const nileStrength = THREE.MathUtils.smoothstep(w, 0.35, 0.85);
      nileRef.current.material.opacity = nileStrength * 0.95;
      if (nileRef.current.material.dashOffset !== undefined) {
        nileRef.current.material.dashOffset = -t * (0.3 + 1.8 * w);
      }
    }

    // Woodland: trees grow in as the climate turns wet, and pull back as it dries.
    const mesh = treesRef.current;
    if (mesh) {
      for (let i = 0; i < trees.length; i++) {
        const tr = trees[i];
        const growth = THREE.MathUtils.clamp((w - tr.threshold) / 0.22, 0, 1);
        const s = tr.scale * growth;
        dummy.position.set(tr.x, tr.y + 0.05 * s, tr.z);
        dummy.scale.setScalar(s);
        dummy.rotation.set(0, tr.threshold * 6, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={['#082538']} />
      <fog attach="fog" args={['#082538', 9, 20]} />
      <ambientLight intensity={0.68} color="#E0F2FE" />
      <hemisphereLight args={['#BAE6FD', '#0B2822', 0.62]} />
      <directionalLight position={[5, 9, 5]} intensity={1.7} color="#FFFBEB" />
      <directionalLight position={[-6, 5, -5]} intensity={0.45} color="#38BDF8" />

      <mesh geometry={terrainGeo}>
        <meshStandardMaterial
          ref={terrainMatRef}
          color="#BF8A55"
          roughness={0.92}
          metalness={0.03}
        />
      </mesh>

      {/* Present-day Lake Turkana */}
      <mesh ref={modernWaterRef} geometry={modernGeo} position={[0, MODERN_Y, 0]}>
        <meshStandardMaterial
          color="#0EA5E9"
          emissive="#0284C7"
          emissiveIntensity={0.5}
          roughness={0.18}
          metalness={0.2}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Ancient high-stand lake: rises with the strong monsoon */}
      <mesh ref={megaWaterRef} geometry={megaGeo} position={[0, MODERN_Y, 0]} visible={false}>
        <meshStandardMaterial
          ref={megaMatRef}
          color="#38BDF8"
          emissive="#0EA5E9"
          emissiveIntensity={0.55}
          roughness={0.14}
          metalness={0.22}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      {/* Overflow channel toward the Nile */}
      <Line
        ref={(el) => {
          nileRef.current = el as unknown as LineHandle | null;
        }}
        points={nilePoints}
        color="#BAE6FD"
        lineWidth={2}
        dashed
        dashSize={0.16}
        gapSize={0.1}
        transparent
        opacity={0}
      />

      {/* Monsoon wind strands */}
      {strandPoints.map((pts, i) => (
        <Line
          key={i}
          ref={(el) => {
            strandRefs.current[i] = el as unknown as LineHandle | null;
          }}
          points={pts}
          color="#38BDF8"
          lineWidth={1.7}
          dashed
          dashSize={0.14}
          gapSize={0.11}
          transparent
          opacity={0.2}
        />
      ))}
      {arrowCurves.map((_, i) => (
        <mesh
          key={`cone-${i}`}
          ref={(el) => {
            coneRefs.current[i] = el;
          }}
          geometry={coneGeo}
          material={coneMat}
          visible={false}
        />
      ))}

      {/* Savanna woodland */}
      <instancedMesh
        ref={treesRef}
        args={[treeGeo, treeMat, trees.length]}
        frustumCulled={false}
      />

      <OrbitControls
        makeDefault
        target={LAYOUT.target}
        minDistance={3.5}
        maxDistance={14}
        minPolarAngle={0.35}
        maxPolarAngle={1.32}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  );
}

export function TurkanaTimeline3D({ wet }: { wet: number }) {
  const cameraPosition = useMemo(
    () =>
      [
        LAYOUT.target[0] + 2.7,
        LAYOUT.target[1] + 5.0,
        LAYOUT.target[2] + 4.9,
      ] as [number, number, number],
    []
  );

  return (
    <div className="relative w-full h-[340px] sm:h-[440px] lg:h-[480px] select-none">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: cameraPosition, fov: 40, near: 0.1, far: 80 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <TurkanaScene wet={wet} />
      </Canvas>
    </div>
  );
}
