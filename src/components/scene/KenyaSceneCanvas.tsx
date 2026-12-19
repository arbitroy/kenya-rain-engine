'use client';

import { CameraControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { RotateCcw } from 'lucide-react';
import { Suspense, useEffect, useRef } from 'react';
import { getKenyaElevationXZ, projectLonLat } from '@/data/kenyaGeography';
import { useSimulationStore } from '@/store/useSimulationStore';
import { BioticPumpParticles } from './BioticPumpParticles';
import { HeatDomeEffect3D } from './HeatDomeEffect3D';
import { HydrologyLayer3D } from './HydrologyLayer3D';
import { KenyaTerrainMesh } from './KenyaTerrainMesh';
import { VegetationBiomes3D } from './VegetationBiomes3D';
import { WaterTowerMarkers } from './WaterTowerMarkers';
import { SceneLabelOverlay, SceneLabelProjector } from './SceneLabelOverlay';

function CameraRig() {
  const controlsRef = useRef<CameraControls>(null);
  const era = useSimulationStore((s) => s.era);
  const selectedFeature = useSimulationStore((s) => s.selectedFeature);
  const cameraFocusNonce = useSimulationStore((s) => s.cameraFocusNonce);
  const mountedRef = useRef(false);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const animate = mountedRef.current;
    mountedRef.current = true;

    if (selectedFeature) {
      const [tx, tz] = projectLonLat(selectedFeature.focusCoords);
      const ty = getKenyaElevationXZ(tx, tz);
      controls.setLookAt(tx + 3.4, ty + 4.9, tz + 5.1, tx, ty + 0.2, tz, animate);
      return;
    }

    if (era === 'turkana') {
      // Tilt northward to highlight Mega-Lake Turkana & Sobat-Nile overflow channel
      controls.setLookAt(6.6, 10.6, 7.4, -1.1, 0.25, -3.1, animate);
      return;
    }

    // Default 3/4 isometric overview: Indian Ocean coast, Water Towers & northern plains
    controls.setLookAt(8.2, 11.4, 12.6, 0.2, 0.3, -0.2, animate);
  }, [era, selectedFeature, cameraFocusNonce]);

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      smoothTime={0.65}
      minDistance={5.5}
      maxDistance={26}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2.25}
      dollySpeed={0.75}
    />
  );
}

export function KenyaSceneCanvas() {
  const selectedFeature = useSimulationStore((s) => s.selectedFeature);
  const resetCamera = useSimulationStore((s) => s.resetCamera);
  const labelsRef = useRef<Map<string, HTMLDivElement>>(new Map());

  return (
    <div className="relative w-full h-[460px] sm:h-[580px] lg:h-[680px] rounded-2xl bg-[#051E30] border border-sky-400/30 overflow-hidden select-none shadow-inner">
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ position: [8.2, 11.4, 12.6], fov: 38, near: 0.1, far: 120 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#051E30']} />
        <fog attach="fog" args={['#051E30', 22, 46]} />

        {/* Atmospheric Equatorial Lighting */}
        <ambientLight intensity={0.62} color="#E0F2FE" />
        <hemisphereLight args={['#BAE6FD', '#0B2822', 0.68]} />
        <directionalLight
          position={[11, 16, 9]}
          intensity={1.75}
          color="#FFFBEB"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-9, 8, -9]} intensity={0.5} color="#38BDF8" />

        <Suspense fallback={null}>
          <KenyaTerrainMesh />
          <VegetationBiomes3D />
          <HydrologyLayer3D />
          <HeatDomeEffect3D />
          <BioticPumpParticles />
          <WaterTowerMarkers />
          <SceneLabelProjector labelsRef={labelsRef} />
          <CameraRig />

          <EffectComposer multisampling={0}>
            <Bloom
              mipmapBlur
              luminanceThreshold={0.9}
              luminanceSmoothing={0.25}
              intensity={0.42}
            />
          </EffectComposer>
        </Suspense>
      </Canvas>

      <SceneLabelOverlay labelsRef={labelsRef} />

      {/* Camera Reset Pill when inspecting a tower/biome */}
      {selectedFeature && (
        <button
          type="button"
          onClick={resetCamera}
          className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/85 hover:bg-slate-900 text-sky-200 border border-sky-400/40 text-[11px] font-mono shadow-lg backdrop-blur-md transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Overview Camera</span>
        </button>
      )}

      {/* Subtle 3D Orbit Hint */}
      <div className="pointer-events-none absolute bottom-3 right-3 z-10 hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-950/60 border border-white/10 text-[10px] font-mono text-sky-200/80 backdrop-blur-sm">
        <span>Drag to orbit • Scroll to zoom • Click beacons</span>
      </div>
    </div>
  );
}
