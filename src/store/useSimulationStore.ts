import { create } from 'zustand';
import {
  BIOME_INFO,
  type BiomeInfoData,
  type LonLat,
  WATER_TOWERS,
  type WaterTowerData,
} from '@/data/kenyaGeography';
import type { EraMode, SeasonMode } from '@/data/scientificCopy';

export interface SelectedInspectorFeature {
  kind: 'tower' | 'biome';
  id: string;
  kicker: string;
  title: string;
  desc: string;
  metaLabel: string;
  metaValue: string;
  focusCoords: LonLat;
}

interface SimulationState {
  cover: number;
  corridor: boolean;
  season: SeasonMode;
  era: EraMode;
  showBiomes: boolean;
  selectedFeature: SelectedInspectorFeature | null;
  hoveredTowerId: string | null;
  cameraFocusNonce: number;
  toastMessage: string | null;

  setHoveredTowerId: (towerId: string | null) => void;
  setCover: (cover: number) => void;
  toggleCorridor: () => void;
  setSeason: (season: SeasonMode) => void;
  setEra: (era: EraMode) => void;
  toggleBiomes: () => void;
  selectTower: (tower: WaterTowerData) => void;
  selectBiome: (biomeId: BiomeInfoData['id']) => void;
  clearSelectedFeature: () => void;
  resetCamera: () => void;
  showToast: (message: string) => void;
  clearToast: () => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  cover: 45,
  corridor: false,
  season: 'long',
  era: 'modern',
  showBiomes: true,
  selectedFeature: null,
  hoveredTowerId: null,
  cameraFocusNonce: 0,
  toastMessage: null,

  setHoveredTowerId: (towerId) => set({ hoveredTowerId: towerId }),

  setCover: (cover) =>
    set({
      era: 'modern',
      cover: Math.max(5, Math.min(100, Math.round(cover))),
    }),

  toggleCorridor: () =>
    set((state) => ({
      era: 'modern',
      corridor: !state.corridor,
    })),

  setSeason: (season) => set({ season }),

  setEra: (era) =>
    set((state) => ({
      era,
      cameraFocusNonce: state.cameraFocusNonce + 1,
    })),

  toggleBiomes: () => set((state) => ({ showBiomes: !state.showBiomes })),

  selectTower: (tower) =>
    set((state) => ({
      selectedFeature: {
        kind: 'tower',
        id: tower.id,
        kicker: 'Kenya Water Tower',
        title: tower.name,
        desc: tower.desc,
        metaLabel: 'Rivers Fed:',
        metaValue: tower.rivers,
        focusCoords: tower.coords,
      },
      cameraFocusNonce: state.cameraFocusNonce + 1,
    })),

  selectBiome: (biomeId) => {
    const info = BIOME_INFO[biomeId] ?? BIOME_INFO[WATER_TOWERS[0]?.id as BiomeInfoData['id']];
    if (!info) return;
    set((state) => ({
      selectedFeature: {
        kind: 'biome',
        id: info.id,
        kicker: info.kicker,
        title: info.title,
        desc: info.desc,
        metaLabel: info.metaLabel,
        metaValue: info.metaValue,
        focusCoords: info.coords,
      },
      cameraFocusNonce: state.cameraFocusNonce + 1,
    }));
  },

  clearSelectedFeature: () =>
    set((state) => ({
      selectedFeature: null,
      cameraFocusNonce: state.cameraFocusNonce + 1,
    })),

  resetCamera: () =>
    set((state) => ({
      selectedFeature: null,
      cameraFocusNonce: state.cameraFocusNonce + 1,
    })),

  showToast: (message) => set({ toastMessage: message }),
  clearToast: () => set({ toastMessage: null }),
}));
