'use client';

import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const BLOCK_W = 4;
const BLOCK_D = 3;
const BASALT_H = 0.48;
const SUBSOIL_H = 0.44;
const TOPSOIL_H = 0.28; // Total = 1.20

/**
 * 3 stacked strata layers (4 x 1.2 x 3):
 * - Dark basalt rock base (#3A3A3D)
 * - Terracotta subsoil (#9C5B43)
 * - Dark rich loam topsoil (#3F3025)
 */
function SoilCutawayBlock() {
  const basaltY = -TOPSOIL_H - SUBSOIL_H - BASALT_H / 2;
  const subsoilY = -TOPSOIL_H - SUBSOIL_H / 2;
  const topsoilY = -TOPSOIL_H / 2;

  return (
    <group>
      {/* Dark basalt rock base */}
      <mesh position={[0, basaltY, 0]} castShadow receiveShadow>
        <boxGeometry args={[BLOCK_W, BASALT_H, BLOCK_D]} />
        <meshStandardMaterial color="#3A3A3D" roughness={0.92} flatShading />
      </mesh>

      {/* Terracotta subsoil */}
      <mesh position={[0, subsoilY, 0]} castShadow receiveShadow>
        <boxGeometry args={[BLOCK_W, SUBSOIL_H, BLOCK_D]} />
        <meshStandardMaterial color="#9C5B43" roughness={0.92} flatShading />
      </mesh>

      {/* Dark rich loam topsoil */}
      <mesh position={[0, topsoilY, 0]} castShadow receiveShadow>
        <boxGeometry args={[BLOCK_W, TOPSOIL_H, BLOCK_D]} />
        <meshStandardMaterial color="#3F3025" roughness={0.92} flatShading />
      </mesh>
    </group>
  );
}

interface AcaciaProps {
  position: [number, number, number];
  scale?: number;
  rotY?: number;
  canopyColor: string;
}

/**
 * Stylized East African flat-topped acacia with curved/forked tapered trunk
 * and wide, flattened IcosahedronGeometry canopy crowns.
 */
function AcaciaTree({ position, scale = 1, rotY = 0, canopyColor }: AcaciaProps) {
  return (
    <group position={position} scale={scale} rotation={[0, rotY, 0]}>
      {/* Main slightly leaning trunk */}
      <mesh position={[0, 0.3, 0]} rotation={[0, 0, -0.06]} castShadow receiveShadow>
        <cylinderGeometry args={[0.042, 0.072, 0.62, 7]} />
        <meshStandardMaterial color="#594333" roughness={0.9} flatShading />
      </mesh>

      {/* Left fork */}
      <mesh position={[-0.14, 0.66, 0.03]} rotation={[0.06, 0, 0.48]} castShadow receiveShadow>
        <cylinderGeometry args={[0.024, 0.038, 0.36, 6]} />
        <meshStandardMaterial color="#594333" roughness={0.9} flatShading />
      </mesh>

      {/* Right fork */}
      <mesh position={[0.16, 0.64, -0.04]} rotation={[-0.06, 0, -0.52]} castShadow receiveShadow>
        <cylinderGeometry args={[0.022, 0.036, 0.34, 6]} />
        <meshStandardMaterial color="#594333" roughness={0.9} flatShading />
      </mesh>

      {/* Wide flat-topped main canopy */}
      <mesh position={[0.02, 0.84, 0]} scale={[0.68, 0.16, 0.56]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color={canopyColor} roughness={0.84} flatShading />
      </mesh>

      {/* Secondary overlapping flat crown */}
      <mesh position={[-0.22, 0.78, 0.1]} scale={[0.42, 0.13, 0.38]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#417247" roughness={0.84} flatShading />
      </mesh>
    </group>
  );
}

interface HighlandTreeProps {
  position: [number, number, number];
  scale?: number;
  rotY?: number;
  canopyColor: string;
}

/**
 * Tall East African highland tree with tapered trunk and layered flattened crowns.
 */
function HighlandTree({ position, scale = 1, rotY = 0, canopyColor }: HighlandTreeProps) {
  return (
    <group position={position} scale={scale} rotation={[0, rotY, 0]}>
      {/* Tall tapered trunk */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.04, 0.078, 0.96, 7]} />
        <meshStandardMaterial color="#4E3A2B" roughness={0.9} flatShading />
      </mesh>

      {/* Lower broad crown */}
      <mesh position={[0, 0.92, 0]} scale={[0.46, 0.24, 0.44]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color={canopyColor} roughness={0.84} flatShading />
      </mesh>

      {/* Upper crown */}
      <mesh position={[0.04, 1.12, -0.02]} scale={[0.34, 0.2, 0.32]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#417247" roughness={0.82} flatShading />
      </mesh>
    </group>
  );
}

/**
 * 6 stylized East African trees + thin curved root lines on the front cutaway face
 * descending into the topsoil layer.
 */
function CanopyTreesAndRoots() {
  const rootGeos = useMemo(() => {
    const zFront = BLOCK_D / 2 + 0.008;
    const curves = [
      // Roots under front-left acacia
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.12, 0.0, zFront),
        new THREE.Vector3(-1.18, -0.1, zFront),
        new THREE.Vector3(-1.34, -0.21, zFront),
        new THREE.Vector3(-1.52, -0.28, zFront),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.08, -0.02, zFront),
        new THREE.Vector3(-1.0, -0.13, zFront),
        new THREE.Vector3(-0.86, -0.23, zFront),
      ]),
      // Roots under front-center highland tree
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.08, 0.0, zFront),
        new THREE.Vector3(-0.15, -0.12, zFront),
        new THREE.Vector3(-0.28, -0.24, zFront),
        new THREE.Vector3(-0.4, -0.32, zFront),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.04, -0.02, zFront),
        new THREE.Vector3(0.08, -0.14, zFront),
        new THREE.Vector3(0.24, -0.25, zFront),
      ]),
      // Roots under front-right acacia
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.96, 0.0, zFront),
        new THREE.Vector3(0.88, -0.11, zFront),
        new THREE.Vector3(0.72, -0.22, zFront),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.0, -0.01, zFront),
        new THREE.Vector3(1.12, -0.13, zFront),
        new THREE.Vector3(1.28, -0.24, zFront),
        new THREE.Vector3(1.42, -0.29, zFront),
      ]),
    ];

    return curves.map((c) => new THREE.TubeGeometry(c, 20, 0.013, 6, false));
  }, []);

  useEffect(() => {
    return () => {
      rootGeos.forEach((g) => g.dispose());
    };
  }, [rootGeos]);

  return (
    <group>
      {/* 6 East African trees (acacias + tall highland trees) */}
      <AcaciaTree position={[-1.1, 0, 0.85]} scale={1.0} rotY={0.25} canopyColor="#2E5A36" />
      <HighlandTree position={[-0.06, 0, 0.72]} scale={1.05} rotY={0.8} canopyColor="#35663D" />
      <AcaciaTree position={[0.98, 0, 0.82]} scale={0.94} rotY={-0.4} canopyColor="#417247" />
      <HighlandTree position={[-1.05, 0, -0.58]} scale={1.12} rotY={1.5} canopyColor="#2E5A36" />
      <AcaciaTree position={[0.15, 0, -0.68]} scale={1.04} rotY={2.1} canopyColor="#386A40" />
      <HighlandTree position={[1.15, 0, -0.45]} scale={0.96} rotY={0.3} canopyColor="#2E5A36" />

      {/* Curved root lines on front cutaway face */}
      {rootGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshStandardMaterial color="#73553E" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Hovering layered low-poly storm cloud cluster (#E8EDF2).
 */
function StormCloudCluster() {
  const cloudRef = useRef<THREE.Group>(null);

  const puffs = useMemo(
    () => [
      { pos: [-0.2, 2.38, 0.05] as [number, number, number], scale: [0.76, 0.36, 0.58] as [number, number, number], color: '#E8EDF2' },
      { pos: [-0.85, 2.3, -0.1] as [number, number, number], scale: [0.56, 0.28, 0.46] as [number, number, number], color: '#E2E8EE' },
      { pos: [0.52, 2.32, 0.12] as [number, number, number], scale: [0.58, 0.28, 0.48] as [number, number, number], color: '#E8EDF2' },
      { pos: [-0.05, 2.58, -0.05] as [number, number, number], scale: [0.54, 0.32, 0.44] as [number, number, number], color: '#EEF2F6' },
      { pos: [-0.45, 2.46, 0.32] as [number, number, number], scale: [0.44, 0.24, 0.38] as [number, number, number], color: '#E8EDF2' },
      { pos: [0.22, 2.44, -0.32] as [number, number, number], scale: [0.46, 0.25, 0.38] as [number, number, number], color: '#DFE6EC' },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (cloudRef.current) {
      cloudRef.current.position.y = Math.sin(clock.getElapsedTime() * 0.65) * 0.035;
    }
  });

  return (
    <group ref={cloudRef}>
      {puffs.map((p, idx) => (
        <mesh key={idx} position={p.pos} scale={p.scale} castShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={p.color} roughness={0.92} flatShading />
        </mesh>
      ))}
    </group>
  );
}

const VAPOR_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const VAPOR_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    // TubeGeometry u = vUv.x goes from 0 (canopy) to 1 (cloud)
    float flow = fract(vUv.x * 3.8 - uTime * 0.55 + uPhase);
    float pulse = smoothstep(0.0, 0.3, flow) * (1.0 - smoothstep(0.55, 0.95, flow));
    float endFade = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
    float alpha = (0.18 + 0.62 * pulse) * endFade;

    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * 5 smooth rising TubeGeometry vapor plumes pulsing upward from tree canopies
 * into the hovering storm cloud (#8FD8E8 translucent pale cyan).
 */
function VaporPlumes() {
  const matRefs = useRef<(THREE.ShaderMaterial | null)[]>([]);
  const vaporColor = useMemo(() => new THREE.Color('#8FD8E8'), []);

  const plumes = useMemo(() => {
    const defs = [
      {
        pts: [
          new THREE.Vector3(-1.08, 0.92, 0.8),
          new THREE.Vector3(-1.14, 1.4, 0.55),
          new THREE.Vector3(-0.88, 1.88, 0.25),
          new THREE.Vector3(-0.7, 2.24, 0.05),
        ],
        phase: 0.0,
      },
      {
        pts: [
          new THREE.Vector3(-0.08, 1.18, 0.68),
          new THREE.Vector3(-0.18, 1.6, 0.44),
          new THREE.Vector3(-0.06, 1.98, 0.2),
          new THREE.Vector3(-0.14, 2.28, 0.06),
        ],
        phase: 0.25,
      },
      {
        pts: [
          new THREE.Vector3(0.95, 0.88, 0.78),
          new THREE.Vector3(0.82, 1.38, 0.52),
          new THREE.Vector3(0.58, 1.86, 0.28),
          new THREE.Vector3(0.42, 2.24, 0.12),
        ],
        phase: 0.5,
      },
      {
        pts: [
          new THREE.Vector3(-0.98, 1.24, -0.54),
          new THREE.Vector3(-0.84, 1.68, -0.36),
          new THREE.Vector3(-0.56, 2.02, -0.18),
          new THREE.Vector3(-0.42, 2.28, -0.06),
        ],
        phase: 0.72,
      },
      {
        pts: [
          new THREE.Vector3(0.22, 0.96, -0.62),
          new THREE.Vector3(0.28, 1.45, -0.42),
          new THREE.Vector3(0.18, 1.92, -0.22),
          new THREE.Vector3(0.12, 2.28, -0.1),
        ],
        phase: 0.88,
      },
    ];

    return defs.map((d) => ({
      geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(d.pts), 36, 0.032, 8, false),
      phase: d.phase,
    }));
  }, []);

  useEffect(() => {
    return () => {
      plumes.forEach((p) => p.geo.dispose());
    };
  }, [plumes]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (const mat of matRefs.current) {
      if (mat) mat.uniforms.uTime.value = t;
    }
  });

  return (
    <group>
      {plumes.map((p, idx) => (
        <mesh key={idx} geometry={p.geo} renderOrder={2}>
          <shaderMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            vertexShader={VAPOR_VERT}
            fragmentShader={VAPOR_FRAG}
            transparent
            depthWrite={false}
            uniforms={{
              uTime: { value: 0 },
              uPhase: { value: p.phase },
              uColor: { value: vaporColor },
            }}
          />
        </mesh>
      ))}
    </group>
  );
}

const PULL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    // Crisp animated dashes moving inward from 0 -> 1 toward the canopy
    float d = fract(vUv.x * 6.0 - uTime * 0.45 + uPhase);
    float dash = smoothstep(0.08, 0.16, d) * (1.0 - smoothstep(0.62, 0.72, d));
    float tipSolid = smoothstep(0.86, 0.96, vUv.x);
    float tailFade = smoothstep(0.0, 0.12, vUv.x);
    float alpha = max(dash, tipSolid) * tailFade * 0.92;

    if (alpha < 0.02) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * 3 sleek, sweeping horizontal-to-upward airflow arrows (#D8B25E muted gold)
 * slowly animating dashes inward toward the forest canopy.
 */
function InlandPullLines() {
  const matRefs = useRef<(THREE.ShaderMaterial | null)[]>([]);
  const goldColor = useMemo(() => new THREE.Color('#D8B25E'), []);

  const arrows = useMemo(() => {
    const defs = [
      {
        pts: [
          new THREE.Vector3(3.15, 0.42, 0.72),
          new THREE.Vector3(2.35, 0.44, 0.7),
          new THREE.Vector3(1.68, 0.56, 0.68),
          new THREE.Vector3(1.22, 0.92, 0.66),
        ],
        phase: 0.0,
      },
      {
        pts: [
          new THREE.Vector3(3.25, 0.52, 0.04),
          new THREE.Vector3(2.4, 0.54, 0.04),
          new THREE.Vector3(1.62, 0.68, 0.02),
          new THREE.Vector3(0.95, 1.12, 0.0),
        ],
        phase: 0.33,
      },
      {
        pts: [
          new THREE.Vector3(3.1, 0.46, -0.62),
          new THREE.Vector3(2.3, 0.48, -0.6),
          new THREE.Vector3(1.6, 0.62, -0.56),
          new THREE.Vector3(1.15, 1.02, -0.52),
        ],
        phase: 0.66,
      },
    ];

    const up = new THREE.Vector3(0, 1, 0);
    return defs.map((d) => {
      const curve = new THREE.CatmullRomCurve3(d.pts);
      const geo = new THREE.TubeGeometry(curve, 36, 0.022, 8, false);
      const tipPos = curve.getPointAt(1);
      const tangent = curve.getTangentAt(1).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, tangent);
      return { geo, tipPos, quat, phase: d.phase };
    });
  }, []);

  useEffect(() => {
    return () => {
      arrows.forEach((a) => a.geo.dispose());
    };
  }, [arrows]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (const mat of matRefs.current) {
      if (mat) mat.uniforms.uTime.value = t;
    }
  });

  return (
    <group>
      {arrows.map((a, idx) => (
        <group key={idx}>
          <mesh geometry={a.geo} renderOrder={2}>
            <shaderMaterial
              ref={(el) => {
                matRefs.current[idx] = el;
              }}
              vertexShader={VAPOR_VERT}
              fragmentShader={PULL_FRAG}
              transparent
              depthWrite={false}
              uniforms={{
                uTime: { value: 0 },
                uPhase: { value: a.phase },
                uColor: { value: goldColor },
              }}
            />
          </mesh>

          {/* Small ConeGeometry arrowhead */}
          <mesh position={a.tipPos} quaternion={a.quat} renderOrder={2}>
            <coneGeometry args={[0.068, 0.17, 10]} />
            <meshStandardMaterial color="#D8B25E" roughness={0.45} metalness={0.1} />
          </mesh>
        </group>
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
    camera.position.set(5.4 * k, 4.4 * k, 6.8 * k);
    camera.lookAt(0.25, 0.55, 0);
    camera.updateProjectionMatrix();
  }, [camera, size]);

  return null;
}

export function BioticPumpScene({ embedded = false }: { embedded?: boolean }) {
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
        camera={{ position: [5.4, 4.4, 6.8], fov: 30, near: 0.1, far: 100 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#F7F6F2']} />

        {/* Clean studio three-point lighting */}
        <ambientLight intensity={0.45} color="#FAF8F4" />
        <hemisphereLight args={['#FFFFFF', '#D6C7B2', 0.38]} />

        {/* 1. Key light (front-left elevated) */}
        <directionalLight
          position={[-5.5, 9.5, 6.5]}
          intensity={1.75}
          color="#FFF7EA"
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

        {/* 2. Fill light (right-side cool-neutral) */}
        <directionalLight position={[7.0, 4.5, 4.0]} intensity={0.75} color="#DCEBF7" />

        {/* 3. Rim / back light (separates cloud, canopies, and strata edges) */}
        <directionalLight position={[2.5, 6.0, -7.5]} intensity={0.65} color="#FFFFFF" />

        <Suspense fallback={null}>
          <Environment resolution={128} frames={1}>
            <Lightformer
              form="rect"
              intensity={1.6}
              color="#FFFFFF"
              position={[0, 6, 0]}
              rotation-x={Math.PI / 2}
              scale={[10, 10, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.9}
              color="#E2F0FA"
              position={[6, 2, 4]}
              rotation-y={-Math.PI / 2}
              scale={[8, 4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.8}
              color="#FFF0D8"
              position={[-6, 2, 4]}
              rotation-y={Math.PI / 2}
              scale={[8, 4, 1]}
            />
          </Environment>

          <group position={[0, 0.15, 0]}>
            <SoilCutawayBlock />
            <CanopyTreesAndRoots />
            <StormCloudCluster />
            <VaporPlumes />
            <InlandPullLines />
          </group>

          {/* Ground shadow catcher */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.055, 0]} receiveShadow>
            <planeGeometry args={[30, 30]} />
            <shadowMaterial transparent opacity={0.15} color="#26221E" />
          </mesh>
        </Suspense>

        <CameraFit />
        {/* Locked isometric-style OrbitControls (zoom disabled, limited polar/azimuth) */}
        <OrbitControls
          makeDefault
          target={[0.25, 0.55, 0]}
          enableZoom={false}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2.6}
          minAzimuthAngle={0.22}
          maxAzimuthAngle={0.82}
        />
      </Canvas>
    </div>
  );
}
