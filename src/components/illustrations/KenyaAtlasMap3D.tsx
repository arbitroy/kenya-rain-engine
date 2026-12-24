'use client';

import { Line, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { geoMercator } from 'd3-geo';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GEO_FEATURES, KENYA_FALLBACK_GEOJSON, type LonLat } from '@/data/kenyaGeography';

// Shared geoMercator projection centered on [37.9, 0.02], scaled to ~6.0u tall x ~4.8u wide
const ATLAS_PROJECTION = geoMercator()
  .center([37.9, 0.02])
  .scale(36.5)
  .translate([0, 0]);

/**
 * Single shared projection helper: [lat, lng] => [x, z] in Three.js world space.
 * +X = East, +Z = South, -Z = North.
 */
export function projectLatLng(lat: number, lng: number): [number, number] {
  const pt = ATLAS_PROJECTION([lng, lat]);
  if (!pt) return [0, 0];
  return [pt[0], pt[1]];
}

const SLAB_DEPTH = 0.35;
const BEVEL_THICKNESS = 0.04;
const TOP_SURFACE_Y = SLAB_DEPTH + BEVEL_THICKNESS; // 0.39

export interface AtlasLandmark {
  id: string;
  name: string;
  category: 'tower' | 'basin' | 'city';
  lat: number;
  lng: number;
  elevLabel: string;
}

export const ATLAS_LANDMARKS: AtlasLandmark[] = [
  { id: 'mt-kenya', name: 'Mount Kenya', category: 'tower', lat: -0.1521, lng: 37.3084, elevLabel: '5,199 m' },
  { id: 'aberdare', name: 'Aberdare Range', category: 'tower', lat: -0.4167, lng: 36.7, elevLabel: '3,999 m' },
  { id: 'mau', name: 'Mau Forest Complex', category: 'tower', lat: -0.5333, lng: 35.75, elevLabel: '3,098 m' },
  { id: 'cherangani', name: 'Cherangani Hills', category: 'tower', lat: 1.25, lng: 35.4333, elevLabel: '3,581 m' },
  { id: 'mt-elgon', name: 'Mount Elgon', category: 'tower', lat: 1.1167, lng: 34.55, elevLabel: '4,321 m' },
  { id: 'turkana', name: 'Lake Turkana', category: 'basin', lat: 3.5833, lng: 36.0667, elevLabel: '360 m' },
  { id: 'nairobi', name: 'Nairobi', category: 'city', lat: -1.2921, lng: 36.8219, elevLabel: '1,795 m' },
  { id: 'mombasa', name: 'Mombasa', category: 'city', lat: -4.0435, lng: 39.6682, elevLabel: '12 m' },
];

const TOWER_PEAKS = ATLAS_LANDMARKS.filter((l) => l.category === 'tower').map((l) => {
  const [x, z] = projectLatLng(l.lat, l.lng);
  return { id: l.id, x, z };
});

const TURKANA_POS = projectLatLng(3.5833, 36.0667);

/**
 * Shared terrain elevation function at projected world (x, z) above TOP_SURFACE_Y.
 * Displaces highland Water Towers naturally as subtle faceted ridges.
 */
export function getElevation(x: number, z: number): number {
  let elev = 0.025;

  // Central highland plateau lift
  const dxPlateau = (x + 0.65) / 1.35;
  const dzPlateau = (z + 0.1) / 1.45;
  elev += 0.11 * Math.exp(-(dxPlateau * dxPlateau + dzPlateau * dzPlateau));

  // Five Water Towers faceted ridges
  const weights: Record<string, { amp: number; rx: number; rz: number }> = {
    'mt-kenya': { amp: 0.34, rx: 0.42, rz: 0.42 },
    aberdare: { amp: 0.24, rx: 0.34, rz: 0.52 },
    mau: { amp: 0.22, rx: 0.48, rz: 0.42 },
    cherangani: { amp: 0.2, rx: 0.36, rz: 0.38 },
    'mt-elgon': { amp: 0.23, rx: 0.36, rz: 0.36 },
  };

  for (const peak of TOWER_PEAKS) {
    const w = weights[peak.id];
    const dx = (x - peak.x) / w.rx;
    const dz = (z - peak.z) / w.rz;
    elev += w.amp * Math.exp(-(dx * dx + dz * dz));
  }

  // Slight basin dip near Lake Turkana
  const dxT = (x - TURKANA_POS[0]) / 0.55;
  const dzT = (z - TURKANA_POS[1]) / 0.85;
  elev -= 0.035 * Math.exp(-(dxT * dxT + dzT * dzT));

  // Gentle coastal slope toward southeast
  if (x > 0.7 && z > 0.8) {
    elev *= 0.65;
  }

  return Math.max(0.0, elev);
}

/** Point-in-polygon test in projected [x, z] coordinates. */
function pointInRing(x: number, z: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const zi = ring[i][1];
    const xj = ring[j][0];
    const zj = ring[j][1];
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Builds the extruded slate-basalt Kenya slab + clipped subdivided top relief mesh.
 */
function KenyaReliefSlab() {
  const { extrudeGeo, reliefGeo, turkanaGeo, victoriaGeo } = useMemo(() => {
    const rawRing = KENYA_FALLBACK_GEOJSON.geometry.coordinates[0] as LonLat[];
    const projectedRing: [number, number][] = rawRing.map(([lng, lat]) => projectLatLng(lat, lng));

    // Shape in (sx, sy) where sy = -z so rotation.x = -Math.PI/2 maps (sx, sy) -> (x, z)
    const shape = new THREE.Shape();
    projectedRing.forEach(([x, z], idx) => {
      if (idx === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();

    const ext = new THREE.ExtrudeGeometry(shape, {
      depth: SLAB_DEPTH,
      bevelEnabled: true,
      bevelThickness: BEVEL_THICKNESS,
      bevelSize: 0.03,
      bevelSegments: 2,
      curveSegments: 1,
    });
    ext.rotateX(-Math.PI / 2);

    // Clipped high-res top relief mesh inside the Kenya polygon
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [x, z] of projectedRing) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }

    const cols = 88;
    const rows = 104;
    const stepX = (maxX - minX) / cols;
    const stepZ = (maxZ - minZ) / rows;

    const positions: number[] = [];
    const colors: number[] = [];

    // Matte cartographic relief palette
    const ochreSand = new THREE.Color('#C8AE8C');
    const mutedSage = new THREE.Color('#7D9473');
    const forestDeep = new THREE.Color('#264A30');
    const tmp = new THREE.Color();

    const pushVertex = (vx: number, vz: number) => {
      const e = getElevation(vx, vz);
      positions.push(vx, TOP_SURFACE_Y + e, vz);

      // Biome color blending
      const northArid = THREE.MathUtils.smoothstep(-vz, 0.25, 1.85);
      const eastArid = THREE.MathUtils.smoothstep(vx, 0.15, 1.45);
      const aridMix = Math.min(1, Math.max(northArid, eastArid * 0.85));
      const highlandMix = THREE.MathUtils.smoothstep(e, 0.13, 0.28);

      tmp.copy(mutedSage).lerp(ochreSand, aridMix * 0.88);
      tmp.lerp(forestDeep, highlandMix);
      colors.push(tmp.r, tmp.g, tmp.b);
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x0 = minX + c * stepX;
        const x1 = x0 + stepX;
        const z0 = minZ + r * stepZ;
        const z1 = z0 + stepZ;
        const cx = (x0 + x1) * 0.5;
        const cz = (z0 + z1) * 0.5;

        if (!pointInRing(cx, cz, projectedRing)) continue;

        // Two triangles per interior cell
        pushVertex(x0, z0);
        pushVertex(x0, z1);
        pushVertex(x1, z0);

        pushVertex(x1, z0);
        pushVertex(x0, z1);
        pushVertex(x1, z1);
      }
    }

    const rel = new THREE.BufferGeometry();
    rel.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    rel.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    rel.computeVertexNormals();

    // Water bodies using the exact same projectLatLng helper
    const makeLakeGeo = (coords: LonLat[]) => {
      const s = new THREE.Shape();
      coords.forEach(([lng, lat], idx) => {
        const [lx, lz] = projectLatLng(lat, lng);
        if (idx === 0) s.moveTo(lx, -lz);
        else s.lineTo(lx, -lz);
      });
      s.closePath();
      const g = new THREE.ShapeGeometry(s);
      g.rotateX(-Math.PI / 2);
      return g;
    };

    const tGeo = makeLakeGeo(GEO_FEATURES.lakeTurkana.coordinates[0] as LonLat[]);
    const vGeo = makeLakeGeo(GEO_FEATURES.lakeVictoriaKenya.coordinates[0] as LonLat[]);

    return {
      extrudeGeo: ext,
      reliefGeo: rel,
      turkanaGeo: tGeo,
      victoriaGeo: vGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      extrudeGeo.dispose();
      reliefGeo.dispose();
      turkanaGeo.dispose();
      victoriaGeo.dispose();
    };
  }, [extrudeGeo, reliefGeo, turkanaGeo, victoriaGeo]);

  return (
    <group>
      {/* Extruded slate-basalt bevel slab */}
      <mesh geometry={extrudeGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color="#3D4043"
          roughness={0.88}
          metalness={0.02}
          flatShading
        />
      </mesh>

      {/* Clipped high-res cartographic relief top */}
      <mesh geometry={reliefGeo} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.88}
          metalness={0.02}
          flatShading
        />
      </mesh>

      {/* Lake Turkana */}
      <mesh geometry={turkanaGeo} position={[0, TOP_SURFACE_Y + 0.015, 0]}>
        <meshStandardMaterial
          color="#3B82A6"
          roughness={0.15}
          metalness={0.04}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Kenyan edge of Lake Victoria */}
      <mesh geometry={victoriaGeo} position={[0, TOP_SURFACE_Y + 0.032, 0]}>
        <meshStandardMaterial
          color="#3B82A6"
          roughness={0.15}
          metalness={0.04}
          transparent
          opacity={0.9}
        />
      </mesh>
    </group>
  );
}

/**
 * Minimal hairline graticule at 2° intervals on the base plane.
 */
function BaseGraticule() {
  const lines = useMemo(() => {
    const result: [number, number, number][][] = [];
    // Latitude lines: -4, -2, 0, 2, 4
    for (let lat = -4; lat <= 4; lat += 2) {
      const pts: [number, number, number][] = [];
      for (let lng = 33.5; lng <= 42.5; lng += 0.5) {
        const [x, z] = projectLatLng(lat, lng);
        pts.push([x, 0.002, z]);
      }
      result.push(pts);
    }
    // Longitude lines: 34, 36, 38, 40, 42
    for (let lng = 34; lng <= 42; lng += 2) {
      const pts: [number, number, number][] = [];
      for (let lat = -5; lat <= 5; lat += 0.5) {
        const [x, z] = projectLatLng(lat, lng);
        pts.push([x, 0.002, z]);
      }
      result.push(pts);
    }
    return result;
  }, []);

  return (
    <group>
      {lines.map((pts, idx) => (
        <Line
          key={idx}
          points={pts}
          color="#000000"
          lineWidth={0.75}
          transparent
          opacity={0.09}
        />
      ))}
    </group>
  );
}

interface PinProps {
  landmark: AtlasLandmark;
  highlighted: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
}

/**
 * Sleek architectural pin: thin hairline stem + tiny octahedron core + accent ring.
 */
function ArchitecturalPin({ landmark, highlighted, selected, onSelect }: PinProps) {
  const [hovered, setHovered] = useState(false);
  const ringRef = useRef<THREE.Mesh>(null);

  const [x, z] = useMemo(
    () => projectLatLng(landmark.lat, landmark.lng),
    [landmark.lat, landmark.lng]
  );
  const baseY = useMemo(() => TOP_SURFACE_Y + getElevation(x, z), [x, z]);
  const stemHeight = landmark.category === 'tower' ? 0.42 : 0.28;
  const ringColor = landmark.category === 'tower' ? '#2D6A4F' : '#D8B25E';
  const isActive = hovered || selected;

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    if (isActive || highlighted) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 3.5) * 0.22;
      ringRef.current.scale.set(s, s, 1);
    } else {
      ringRef.current.scale.set(1, 1, 1);
    }
  });

  return (
    <group position={[x, baseY, z]}>
      {/* Thin hairline stem (radius 0.012) */}
      <mesh
        position={[0, stemHeight / 2, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(landmark.id);
        }}
      >
        <cylinderGeometry args={[0.012, 0.012, stemHeight, 8]} />
        <meshStandardMaterial
          color={isActive ? '#D8B25E' : '#F7F6F2'}
          roughness={0.45}
          metalness={0.25}
        />
      </mesh>

      {/* Crisp octahedron core */}
      <mesh
        position={[0, stemHeight + 0.04, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(landmark.id);
        }}
      >
        <octahedronGeometry args={[isActive ? 0.062 : 0.046, 0]} />
        <meshStandardMaterial color="#F7F6F2" roughness={0.35} metalness={0.1} />
      </mesh>

      {/* Accent ring */}
      <mesh
        ref={ringRef}
        position={[0, stemHeight + 0.04, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.062, 0.088, 24]} />
        <meshBasicMaterial
          color={ringColor}
          side={THREE.DoubleSide}
          transparent
          opacity={isActive || highlighted ? 0.95 : 0.65}
        />
      </mesh>
    </group>
  );
}

/**
 * Projects 3D pin anchor positions to 2D overlay label coordinates via DOM refs
 * (avoids drei <Html> nested React roots that conflict with React 19).
 */
function PinLabelProjector({
  onProject,
}: {
  onProject: (index: number, px: number, py: number, visible: boolean) => void;
}) {
  const { camera, size } = useThree();
  const vec = useMemo(() => new THREE.Vector3(), []);

  const anchors = useMemo(
    () =>
      ATLAS_LANDMARKS.map((lm) => {
        const [x, z] = projectLatLng(lm.lat, lm.lng);
        const baseY = TOP_SURFACE_Y + getElevation(x, z);
        const stemHeight = lm.category === 'tower' ? 0.42 : 0.28;
        return new THREE.Vector3(x, baseY + stemHeight + 0.1, z);
      }),
    []
  );

  useFrame(() => {
    for (let i = 0; i < anchors.length; i++) {
      vec.copy(anchors[i]).project(camera);
      if (vec.z > 1) {
        onProject(i, 0, 0, false);
        continue;
      }
      const px = (vec.x * 0.5 + 0.5) * size.width;
      const py = (-vec.y * 0.5 + 0.5) * size.height;
      onProject(i, px, py, true);
    }
  });

  return null;
}

export function KenyaAtlasMap3D({ activePillar }: { activePillar: number }) {
  const [selectedId, setSelectedId] = useState<string | null>('mt-kenya');
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleProject = useCallback(
    (index: number, px: number, py: number, visible: boolean) => {
      const el = labelRefs.current[index];
      if (!el) return;
      if (!visible) {
        el.style.opacity = '0';
        return;
      }
      el.style.opacity = '1';
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
    },
    []
  );

  return (
    <div className="relative w-full h-[420px] sm:h-[520px] lg:h-[560px] bg-[#F7F6F2] select-none overflow-hidden">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.3, 6.4, 5.4], fov: 34, near: 0.1, far: 80 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#F7F6F2']} />

        {/* Three-point studio rig */}
        <directionalLight
          position={[-5.5, 9.5, 6.0]}
          intensity={1.65}
          color="#FFF3DF"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-4.5}
          shadow-camera-right={4.5}
          shadow-camera-top={4.5}
          shadow-camera-bottom={-4.5}
          shadow-camera-near={1}
          shadow-camera-far={25}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />
        <hemisphereLight args={['#E7F1FA', '#D4C7B4', 0.65]} />
        <directionalLight position={[6.0, 5.0, -6.5]} intensity={0.55} color="#FFFFFF" />

        <Suspense fallback={null}>
          <BaseGraticule />
          <KenyaReliefSlab />

          {ATLAS_LANDMARKS.map((lm) => {
            const highlighted =
              activePillar === 0
                ? lm.category === 'tower'
                : activePillar === 1
                  ? lm.category === 'tower'
                  : lm.category !== 'tower';
            return (
              <ArchitecturalPin
                key={lm.id}
                landmark={lm}
                highlighted={highlighted}
                selected={selectedId === lm.id}
                onSelect={setSelectedId}
              />
            );
          })}

          {/* Soft contact shadow plane */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
            <planeGeometry args={[20, 20]} />
            <shadowMaterial transparent opacity={0.14} color="#26221E" />
          </mesh>
        </Suspense>

        <PinLabelProjector onProject={handleProject} />

        <OrbitControls
          makeDefault
          target={[0, 0.25, 0]}
          enableZoom={false}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={0.35}
          maxPolarAngle={1.25}
        />
      </Canvas>

      {/* Anchored HTML atlas labels with leader ticks */}
      <div className="pointer-events-none absolute inset-0">
        {ATLAS_LANDMARKS.map((lm, idx) => {
          const highlighted =
            activePillar === 0
              ? lm.category === 'tower'
              : activePillar === 1
                ? lm.category === 'tower'
                : lm.category !== 'tower';
          const isSelected = selectedId === lm.id;
          const latStr = `${Math.abs(lm.lat).toFixed(2)}°${lm.lat >= 0 ? 'N' : 'S'}`;
          const lngStr = `${lm.lng.toFixed(2)}°E`;

          return (
            <button
              key={lm.id}
              ref={(el) => {
                labelRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => setSelectedId(lm.id)}
              style={{ opacity: 0 }}
              className="pointer-events-auto absolute left-0 top-0 flex flex-col items-center cursor-pointer transition-opacity duration-150"
            >
              <div
                className={`whitespace-nowrap rounded-lg px-2 py-1 backdrop-blur-md border transition-colors ${
                  isSelected
                    ? 'bg-canopy/95 text-white border-amber-300/70 shadow-md'
                    : highlighted
                      ? 'bg-white/90 text-canopy border-emerald-700/35 shadow-sm'
                      : 'bg-white/80 text-ink border-ink/15 shadow-xs'
                }`}
              >
                <div className="text-[10px] font-semibold leading-tight tracking-tight">
                  {lm.name}
                </div>
                <div className="font-mono tabular-nums text-[8.5px] opacity-75 leading-tight">
                  {latStr} · {lngStr}
                </div>
              </div>
              <span className="w-px h-2 bg-ink/35" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
