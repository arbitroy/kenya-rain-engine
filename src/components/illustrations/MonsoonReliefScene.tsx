'use client';

import { Environment, Lightformer, OrbitControls, RoundedBox } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const HALF = 3;
const SEG = 144;
const SLAB_TOP = -0.34;
const TERRACE = 0.085;
const UP = new THREE.Vector3(0, 1, 0);

const smooth = THREE.MathUtils.smoothstep;

const PALETTE = {
  oceanDeep: new THREE.Color('#0F2248'),
  oceanMid: new THREE.Color('#17335F'),
  oceanCrest: new THREE.Color('#235A78'),
  teal: new THREE.Color('#1D8C93'),
  foam: new THREE.Color('#CDEDEA'),
  shore: new THREE.Color('#FCFAF4'),
  sand: new THREE.Color('#DFA45C'),
  ochre: new THREE.Color('#C77F36'),
  sage: new THREE.Color('#98B08F'),
  green: new THREE.Color('#5F8767'),
};

/** Coastline runs roughly along z; land sits at larger x. */
function coastX(z: number) {
  return 0.08 + 0.52 * Math.sin(z * 0.62 + 0.4) + 0.2 * Math.sin(z * 1.7 + 1.15);
}

interface TerrainSample {
  h: number;
  color: THREE.Color;
}

/** Height + vertex color for one point on the relief tile. */
function sampleTerrain(x: number, z: number, out: THREE.Color): TerrainSample {
  const sd = x - coastX(z);

  if (sd < 0) {
    // Ocean: parallel sculpted swells that roll toward the shore and calm near it.
    const d = -sd;
    const shallow = smooth(d, 0.02, 0.62);
    const deep = smooth(d, 0.3, 2.3);
    const crestAmt = smooth(d, 0.08, 0.7);
    const wave = Math.sin(d * 9.4 + 0.5 * Math.sin(z * 0.9 + 0.6) + 0.8);
    let h =
      -0.015 -
      0.13 * shallow -
      0.115 * deep +
      (0.045 + 0.08 * smooth(d, 0.4, 1.9)) * wave * crestAmt;
    h = Math.max(h, SLAB_TOP + 0.02);

    out
      .copy(PALETTE.oceanDeep)
      .lerp(PALETTE.oceanMid, 0.2 + 0.6 * deep)
      .lerp(PALETTE.oceanCrest, Math.max(0, wave) * 0.55 * crestAmt)
      .lerp(PALETTE.teal, (1 - smooth(d, 0.02, 0.52)) * 0.88)
      .lerp(PALETTE.foam, 1 - smooth(d, 0.0, 0.06));

    return { h, color: out };
  }

  // Land: beach, then terraced ochre-and-green relief climbing inland.
  const beach = smooth(sd, 0.0, 0.24);
  const inland = smooth(sd, 0.2, 2.6);
  const hills =
    0.62 * Math.sin(z * 1.22 + sd * 1.05 + 0.8) +
    0.38 * Math.sin(z * 2.35 - sd * 1.55 + 2.1);
  let h =
    0.045 + beach * 0.035 + inland * (0.34 + 0.13 * hills * smooth(sd, 0.5, 1.7));

  // Blend in soft topographic terraces.
  const t = h / TERRACE;
  const fr = t - Math.floor(t);
  const stepped = (Math.floor(t) + smooth(fr, 0.0, 0.6)) * TERRACE;
  h = h * 0.45 + stepped * 0.55;

  const ochreMix = 0.5 + 0.5 * Math.sin(z * 1.8 + sd * 1.25 + 0.3);
  const greenNoise = 0.5 + 0.5 * Math.sin(z * 1.9 + sd * 0.9 + 1.7);
  const ochrePatch = smooth(0.45 * Math.sin(z * 1.35 - sd * 0.8 + 2.4), 0.1, 0.5);
  const g = THREE.MathUtils.clamp(
    (smooth(sd, 0.36, 1.55) * (0.62 + 0.38 * greenNoise) + smooth(sd, 1.2, 2.4) * 0.35) *
      (1 - 0.45 * ochrePatch),
    0,
    1
  );

  out
    .copy(PALETTE.sand)
    .lerp(PALETTE.ochre, ochreMix * 0.55)
    .lerp(PALETTE.sage, g * 0.88)
    .lerp(PALETTE.green, smooth(g, 0.55, 1.0) * 0.55);

  // Thin darker contour lines at terrace steps.
  const line = Math.max(1 - smooth(fr, 0.0, 0.1), 1 - smooth(1 - fr, 0.0, 0.1));
  out.multiplyScalar(1 - 0.1 * line);

  // Crisp white shoreline band.
  out.lerp(PALETTE.shore, 1 - smooth(sd, 0.085, 0.16));

  return { h, color: out };
}

interface RibbonDef {
  off: number;
  y: number;
  width: number;
  sweep: number;
  color: string;
}

const RIBBONS: RibbonDef[] = [
  { off: -1.32, y: 0.8, width: 0.24, sweep: -0.45, color: '#5FCFC7' },
  { off: -0.68, y: 1.05, width: 0.31, sweep: 0.35, color: '#FFFFFF' },
  { off: -0.02, y: 1.3, width: 0.28, sweep: -0.3, color: '#6FD6CE' },
  { off: 0.64, y: 0.92, width: 0.27, sweep: 0.45, color: '#FFFFFF' },
  { off: 1.28, y: 1.16, width: 0.21, sweep: -0.35, color: '#7ADBD4' },
];

function buildRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  width: number,
  tint: THREE.Color
): THREE.BufferGeometry {
  const N = 110;
  const positions = new Float32Array((N + 1) * 6);
  const colors = new Float32Array((N + 1) * 6);
  const indices: number[] = [];
  const white = new THREE.Color('#FFFFFF');
  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const nor = new THREE.Vector3();
  const c = new THREE.Color();

  for (let i = 0; i <= N; i++) {
    const u = i / N;
    curve.getPointAt(u, p);
    curve.getTangentAt(u, tan).normalize();
    side.crossVectors(tan, UP).normalize();
    nor.crossVectors(side, tan).normalize();

    // Gentle banking twist along the ribbon.
    const twist = 0.55 * Math.sin(u * Math.PI * 3.0);
    const ct = Math.cos(twist);
    const st = Math.sin(twist);
    const sx = side.x * ct + nor.x * st;
    const sy = side.y * ct + nor.y * st;
    const sz = side.z * ct + nor.z * st;

    const w = width * Math.pow(Math.sin(Math.PI * u), 0.55);
    positions.set(
      [p.x - sx * w, p.y - sy * w, p.z - sz * w, p.x + sx * w, p.y + sy * w, p.z + sz * w],
      i * 6
    );

    c.copy(tint).lerp(white, 0.04 + 0.22 * Math.sin(Math.PI * u));
    colors.set([c.r * 0.94, c.g * 0.94, c.b * 0.94, c.r, c.g, c.b], i * 6);

    if (i < N) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildFrondGeometry(length: number, width: number, lift: number, droop: number) {
  const N = 10;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = u * length;
    const y = lift * Math.sin(Math.PI * u * 0.85) - droop * u * u;
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.06)), 0.6) * (1 - 0.15 * u);
    pos.push(x, y, -w, x, y + 0.02, w);
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const TRUNK_MAT = new THREE.MeshStandardMaterial({ color: '#A9774B', roughness: 0.88, metalness: 0.02 });
const FROND_MAT = new THREE.MeshStandardMaterial({
  color: '#4E7A5C',
  roughness: 0.82,
  metalness: 0.02,
  side: THREE.DoubleSide,
});

function Palm({
  position,
  scale = 1,
  lean = 0.1,
  bend = 0.08,
  rotation = 0,
  height = 0.62,
  fronds = 7,
}: {
  position: [number, number, number];
  scale?: number;
  lean?: number;
  bend?: number;
  rotation?: number;
  height?: number;
  fronds?: number;
}) {
  const { trunkGeo, frondGeo } = useMemo(() => {
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.3, height * 0.55, bend * 0.5),
      new THREE.Vector3(lean, height, bend),
    ]);
    return {
      trunkGeo: new THREE.TubeGeometry(trunkCurve, 12, 0.026, 7, false),
      frondGeo: buildFrondGeometry(0.5, 0.08, 0.16, 0.3),
    };
  }, [lean, bend, height]);

  useEffect(() => {
    return () => {
      trunkGeo.dispose();
      frondGeo.dispose();
    };
  }, [trunkGeo, frondGeo]);

  return (
    <group position={position} scale={scale}>
      <mesh geometry={trunkGeo} material={TRUNK_MAT} castShadow />
      <group position={[lean, height, bend]} rotation={[0, rotation, 0]}>
        {Array.from({ length: fronds }).map((_, i) => (
          <mesh
            key={i}
            geometry={frondGeo}
            material={FROND_MAT}
            castShadow
            rotation={[0.12 * Math.sin(i * 2.3), (i / fronds) * Math.PI * 2 + 0.3, 0.42 + 0.14 * Math.sin(i * 2.1)]}
            scale={0.86 + 0.18 * ((i * 7) % 3) / 2}
          />
        ))}
      </group>
    </group>
  );
}

const PALM_DEFS = [
  { z: -1.95, sd: 0.62, scale: 0.95, lean: 0.12, bend: 0.08, rot: 0.4 },
  { z: -1.05, sd: 0.42, scale: 0.78, lean: -0.1, bend: 0.1, rot: 1.8 },
  { z: -0.15, sd: 0.85, scale: 1.05, lean: 0.08, bend: -0.12, rot: 2.6 },
  { z: 1.25, sd: 0.55, scale: 0.88, lean: -0.08, bend: 0.09, rot: 4.0 },
  { z: 2.05, sd: 0.95, scale: 1.0, lean: 0.14, bend: -0.06, rot: 5.2 },
];

function MonsoonTile() {
  const ribbonRefs = useRef<(THREE.Mesh | null)[]>([]);

  const { terrainGeo, skirtGeo, ribbonGeos, palms } = useMemo(() => {
    // --- Relief surface ---
    const plane = new THREE.PlaneGeometry(HALF * 2, HALF * 2, SEG, SEG);
    plane.rotateX(-Math.PI / 2);
    const pos = plane.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const s = sampleTerrain(pos.getX(i), pos.getZ(i), tmp);
      pos.setY(i, s.h);
      colors[i * 3] = s.color.r;
      colors[i * 3 + 1] = s.color.g;
      colors[i * 3 + 2] = s.color.b;
    }
    pos.needsUpdate = true;
    plane.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    plane.computeVertexNormals();

    // --- Side skirts: cut faces from the border down to the slab ---
    const sp: number[] = [];
    const sc: number[] = [];
    const si: number[] = [];
    let vertexBase = 0;
    const addSkirt = (point: (t: number) => [number, number]) => {
      for (let i = 0; i <= SEG; i++) {
        const [x, z] = point(i / SEG);
        const s = sampleTerrain(x, z, tmp);
        sp.push(x, s.h, z, x, SLAB_TOP, z);
        sc.push(
          s.color.r, s.color.g, s.color.b,
          s.color.r * 0.8, s.color.g * 0.8, s.color.b * 0.8
        );
        if (i < SEG) {
          const a = vertexBase + i * 2;
          si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      vertexBase += (SEG + 1) * 2;
    };
    addSkirt((t) => [HALF, -HALF + t * HALF * 2]);
    addSkirt((t) => [-HALF, -HALF + t * HALF * 2]);
    addSkirt((t) => [-HALF + t * HALF * 2, HALF]);
    addSkirt((t) => [-HALF + t * HALF * 2, -HALF]);

    const skirt = new THREE.BufferGeometry();
    skirt.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    skirt.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
    skirt.setIndex(si);
    skirt.computeVertexNormals();

    // --- Monsoon wind ribbons ---
    const ribbons = RIBBONS.map((r) => {
      const curve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-2.72, r.y * 0.86, r.off + 1.1),
          new THREE.Vector3(-1.35, r.y * 0.98, r.off + 0.62 + r.sweep * 0.4),
          new THREE.Vector3(0.05, r.y * 1.06, r.off + r.sweep * 0.3),
          new THREE.Vector3(1.45, r.y * 0.94, r.off - 0.55 + r.sweep * 0.35),
          new THREE.Vector3(2.6, 0.8 + r.y * 0.2, r.off - 1.1),
        ],
        false,
        'catmullrom',
        0.5
      );
      return buildRibbonGeometry(curve, r.width, new THREE.Color(r.color));
    });

    // --- Palms along the coastal strip ---
    const palmList = PALM_DEFS.map((p) => {
      const x = coastX(p.z) + p.sd;
      const { h } = sampleTerrain(x, p.z, tmp);
      return {
        ...p,
        position: [x, h - 0.012, p.z] as [number, number, number],
      };
    });

    return { terrainGeo: plane, skirtGeo: skirt, ribbonGeos: ribbons, palms: palmList };
  }, []);

  const terrainMat = useMemo(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 }),
    []
  );
  const skirtMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.86,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    []
  );
  const ribbonMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        vertexColors: true,
        roughness: 0.16,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.18,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        envMapIntensity: 0.8,
      }),
    []
  );

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      skirtGeo.dispose();
      ribbonGeos.forEach((g) => g.dispose());
      terrainMat.dispose();
      skirtMat.dispose();
      ribbonMat.dispose();
    };
  }, [terrainGeo, skirtGeo, ribbonGeos, terrainMat, skirtMat, ribbonMat]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    ribbonRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const phase = i * 1.37;
      mesh.position.y = Math.sin(t * 0.55 + phase) * 0.035;
      mesh.position.x = Math.sin(t * 0.32 + phase * 1.7) * 0.045;
    });
  });

  return (
    <group>
      <RoundedBox
        args={[6.12, 0.36, 6.12]}
        radius={0.07}
        smoothness={4}
        position={[0, SLAB_TOP - 0.18, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#10203F" roughness={0.72} metalness={0.04} />
      </RoundedBox>

      <mesh geometry={terrainGeo} material={terrainMat} castShadow receiveShadow />
      <mesh geometry={skirtGeo} material={skirtMat} receiveShadow />

      {palms.map((p, i) => (
        <Palm
          key={i}
          position={p.position}
          scale={p.scale}
          lean={p.lean}
          bend={p.bend}
          rotation={p.rot}
        />
      ))}

      {ribbonGeos.map((geo, i) => (
        <mesh
          key={i}
          ref={(el) => {
            ribbonRefs.current[i] = el;
          }}
          geometry={geo}
          material={ribbonMat}
          renderOrder={2}
        />
      ))}
    </group>
  );
}

function CameraFit() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect >= 1.2 ? 1 : 1.2 / aspect;
    camera.position.set(8.3 * k, 8.0 * k, 8.9 * k);
    camera.lookAt(0, -0.15, 0);
    camera.updateProjectionMatrix();
  }, [camera, size]);

  return null;
}

export function MonsoonReliefScene({ embedded = false }: { embedded?: boolean }) {
  return (
    <div
      className={
        embedded
          ? 'relative w-full h-[360px] sm:h-[450px] lg:h-[500px] bg-[#F7F6F2] select-none'
          : 'fixed inset-0 h-dvh w-full bg-[#F7F6F2]'
      }
    >
      <Canvas
        shadows="percentage"
        flat
        dpr={[1, 2]}
        camera={{ position: [8.3, 8.0, 8.9], fov: 30, near: 0.1, far: 100 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#F7F6F2']} />

        {/* Soft directional daylight */}
        <ambientLight intensity={0.62} color="#FFF9F0" />
        <hemisphereLight args={['#FFFFFF', '#DFD2BC', 0.5]} />
        <directionalLight
          position={[7.5, 12, 6.5]}
          intensity={2.1}
          color="#FFF4E2"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-6.5}
          shadow-camera-right={6.5}
          shadow-camera-top={6.5}
          shadow-camera-bottom={-6.5}
          shadow-camera-near={1}
          shadow-camera-far={30}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />
        <directionalLight position={[-8, 6, -7]} intensity={0.5} color="#C9E9E4" />

        <Suspense fallback={null}>
          <Environment resolution={128} frames={1}>
            <Lightformer
              form="rect"
              intensity={2.0}
              color="#FFFFFF"
              position={[0, 6, 0]}
              rotation-x={Math.PI / 2}
              scale={[10, 10, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.0}
              color="#CFEFEA"
              position={[-6, 2, 4]}
              rotation-y={Math.PI / 2}
              scale={[8, 4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.8}
              color="#FFE9C9"
              position={[6, 2, -4]}
              rotation-y={-Math.PI / 2}
              scale={[8, 4, 1]}
            />
          </Environment>

          <MonsoonTile />

          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.706, 0]} receiveShadow>
            <planeGeometry args={[40, 40]} />
            <shadowMaterial transparent opacity={0.16} color="#22303F" />
          </mesh>
        </Suspense>

        <CameraFit />
        <OrbitControls
          makeDefault
          target={[0, -0.15, 0]}
          enableZoom={!embedded}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={8}
          maxDistance={34}
          minPolarAngle={0.35}
          maxPolarAngle={1.32}
        />
      </Canvas>
    </div>
  );
}
