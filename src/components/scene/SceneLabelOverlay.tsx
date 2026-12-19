'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, type RefObject } from 'react';
import * as THREE from 'three';
import { GEO_FEATURES, WATER_TOWERS } from '@/data/kenyaGeography';
import { useSimulationStore } from '@/store/useSimulationStore';
import { getSceneLabelAnchors } from './sceneLabelAnchors';

type LabelElements = RefObject<Map<string, HTMLDivElement>>;

function setLabelElement(refs: LabelElements, id: string) {
  return (el: HTMLDivElement | null) => {
    if (!refs.current) return;
    if (el) refs.current.set(id, el);
    else refs.current.delete(id);
  };
}

/**
 * Projects world-space anchors to screen pixels every frame and writes the
 * transform straight to the DOM label elements rendered by SceneLabelOverlay.
 * This keeps all labels in the outer React tree (no nested React roots).
 */
export function SceneLabelProjector({ labelsRef }: { labelsRef: LabelElements }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const anchors = useMemo(() => getSceneLabelAnchors(), []);
  const projected = useMemo(() => new THREE.Vector3(), []);
  const anchorVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const labels = labelsRef.current;
    if (!labels) return;

    const halfW = size.width / 2;
    const halfH = size.height / 2;
    const tanHalfFov = Math.tan((camera.fov * Math.PI) / 360);

    for (const anchor of anchors) {
      const el = labels.get(anchor.id);
      if (!el) continue;

      anchorVec.set(anchor.position[0], anchor.position[1], anchor.position[2]);
      const dist = camera.position.distanceTo(anchorVec);
      projected.copy(anchorVec).project(camera);

      if (projected.z < -1 || projected.z > 1 || dist <= 0) {
        if (el.style.display !== 'none') el.style.display = 'none';
        continue;
      }
      if (el.style.display === 'none') el.style.display = '';

      const x = projected.x * halfW + halfW;
      const y = -projected.y * halfH + halfH;
      const scale = anchor.distanceFactor / (2 * tanHalfFov * dist);

      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale})`;
    }
  });

  return null;
}

export function SceneLabelOverlay({ labelsRef }: { labelsRef: LabelElements }) {
  const selectedId = useSimulationStore((s) => s.selectedFeature?.id);
  const hoveredId = useSimulationStore((s) => s.hoveredTowerId);
  const era = useSimulationStore((s) => s.era);
  const selectTower = useSimulationStore((s) => s.selectTower);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* Five Water Towers Floating Labels */}
      {WATER_TOWERS.map((tw) => {
        const isSelected = selectedId === tw.id;
        const isHovered = hoveredId === tw.id;
        return (
          <div
            key={`tower:${tw.id}`}
            ref={setLabelElement(labelsRef, `tower:${tw.id}`)}
            className="absolute top-0 left-0 pointer-events-auto"
            style={{ display: 'none' }}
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
          </div>
        );
      })}

      {/* Reference Kenyan Cities */}
      {GEO_FEATURES.cities.map((city) => (
        <div
          key={`city:${city.name}`}
          ref={setLabelElement(labelsRef, `city:${city.name}`)}
          className="absolute top-0 left-0"
          style={{ display: 'none' }}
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
        </div>
      ))}

      {/* Geographic Water & Region Labels */}
      <div
        ref={setLabelElement(labelsRef, 'landmark:turkana')}
        className="absolute top-0 left-0"
        style={{ display: 'none' }}
      >
        <span className="font-mono text-[9px] font-bold tracking-widest text-sky-200 whitespace-nowrap drop-shadow-[0_1px_3px_rgba(8,47,73,0.95)]">
          {era === 'turkana' ? 'MEGA-LAKE TURKANA' : 'LAKE TURKANA'}
        </span>
      </div>

      <div
        ref={setLabelElement(labelsRef, 'landmark:victoria')}
        className="absolute top-0 left-0"
        style={{ display: 'none' }}
      >
        <span className="font-mono text-[9px] font-bold tracking-widest text-sky-200 whitespace-nowrap drop-shadow-[0_1px_3px_rgba(8,47,73,0.95)]">
          LAKE VICTORIA
        </span>
      </div>

      <div
        ref={setLabelElement(labelsRef, 'landmark:ocean')}
        className="absolute top-0 left-0"
        style={{ display: 'none' }}
      >
        <span className="font-mono text-[10px] font-extrabold tracking-[0.22em] text-sky-300/90 whitespace-nowrap">
          INDIAN OCEAN
        </span>
      </div>

      {era === 'turkana' && (
        <div
          ref={setLabelElement(labelsRef, 'landmark:nile')}
          className="absolute top-0 left-0"
          style={{ display: 'none' }}
        >
          <span className="px-2 py-0.5 rounded-full bg-sky-950/85 border border-sky-300/50 font-mono text-[9px] font-bold text-sky-200 whitespace-nowrap">
            Sobat–Nile Overflow
          </span>
        </div>
      )}
    </div>
  );
}
