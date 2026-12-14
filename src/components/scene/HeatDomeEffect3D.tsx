'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GEO_FEATURES, getKenyaElevationXZ, projectLonLat } from '@/data/kenyaGeography';
import { useSimulationStore } from '@/store/useSimulationStore';

export function HeatDomeEffect3D() {
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);

  const domes = useMemo(() => {
    return GEO_FEATURES.heatDomes.map((hd) => {
      const [x, z] = projectLonLat(hd.coords);
      const y = getKenyaElevationXZ(x, z);
      return { x, y, z, r: hd.r };
    });
  }, []);

  const domeMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uStrength: { value: 0.3 },
        uTime: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uStrength;
        varying vec3 vNormalDir;
        varying vec3 vViewDir;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          // Subtle convective heat shimmer rising vertically
          float shimmer = sin(pos.x * 5.0 + uTime * 2.6) * cos(pos.z * 5.0 - uTime * 2.1);
          pos.y += shimmer * 0.05 * uStrength;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vNormalDir = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uStrength;
        uniform float uTime;
        varying vec3 vNormalDir;
        varying vec3 vViewDir;
        varying vec2 vUv;
        void main() {
          float fresnel = pow(1.0 - abs(dot(normalize(vNormalDir), normalize(vViewDir))), 1.7);
          float pulse = 0.78 + 0.22 * sin(uTime * 2.2 + vUv.y * 8.0);
          vec3 amber = vec3(0.961, 0.620, 0.043);      // #F59E0B
          vec3 terracotta = vec3(0.784, 0.353, 0.196); // #C85A32
          vec3 col = mix(terracotta, amber, fresnel);
          float alpha = (0.16 + fresnel * 0.48) * uStrength * pulse;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }, []);

  useEffect(() => {
    return () => {
      domeMaterial.dispose();
    };
  }, [domeMaterial]);

  const strengthRef = useRef(0.3);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    const state = useSimulationStore.getState();
    const isTurkana = state.era === 'turkana';
    const effectiveCover = Math.min(100, state.cover + (state.corridor ? 12 : 0));
    const targetStrength = isTurkana
      ? 0
      : Math.max(0, Math.min(1, ((62 - effectiveCover) / 55) * 1.05));

    strengthRef.current += (targetStrength - strengthRef.current) * Math.min(1, delta * 4);
    timeRef.current += delta;

    const firstMat = meshRefs.current[0]?.material as THREE.ShaderMaterial | undefined;
    if (firstMat?.uniforms) {
      firstMat.uniforms.uStrength.value = strengthRef.current;
      firstMat.uniforms.uTime.value = timeRef.current;
    }

    const visible = strengthRef.current > 0.02;
    meshRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.visible = visible;
      const scale = 0.65 + strengthRef.current * 0.45;
      mesh.scale.set(scale, scale * (0.7 + strengthRef.current * 0.4), scale);
      mesh.rotation.y += delta * 0.15 * (idx % 2 === 0 ? 1 : -1);
    });

    ringRefs.current.forEach((ring, idx) => {
      if (!ring) return;
      ring.visible = visible;
      const t = (timeRef.current * 0.45 + idx * 0.33) % 1;
      const s = 0.55 + t * 0.65;
      ring.scale.set(s, s, 1);
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - t) * 0.38 * strengthRef.current;
    });
  });

  return (
    <group>
      {domes.map((dome, idx) => (
        <group key={idx} position={[dome.x, dome.y + 0.02, dome.z]}>
          {/* Half-sphere thermal dome */}
          <mesh
            ref={(el) => {
              meshRefs.current[idx] = el;
            }}
            material={domeMaterial}
          >
            <sphereGeometry args={[dome.r, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          </mesh>
          {/* Expanding thermal ground wave ring */}
          <mesh
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.02, 0]}
          >
            <ringGeometry args={[dome.r * 0.72, dome.r * 0.84, 36]} />
            <meshBasicMaterial
              color="#F59E0B"
              transparent
              opacity={0.25}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
