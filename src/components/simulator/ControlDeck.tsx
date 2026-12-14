'use client';

import { useSimulationStore } from '@/store/useSimulationStore';

const PRESETS = [
  {
    value: 12,
    label: 'Crisis (12%)',
    classes:
      'bg-terracotta/10 text-terracotta border-terracotta/25 hover:bg-terracotta hover:text-white',
  },
  {
    value: 45,
    label: 'Baseline (45%)',
    classes:
      'bg-ochre/15 text-amber-900 border-ochre/30 hover:bg-ochre hover:text-white',
  },
  {
    value: 85,
    label: 'Restored (85%)',
    classes:
      'bg-leaf/15 text-leaf border-leaf/30 hover:bg-leaf hover:text-white',
  },
] as const;

export function ControlDeck() {
  const cover = useSimulationStore((s) => s.cover);
  const corridor = useSimulationStore((s) => s.corridor);
  const season = useSimulationStore((s) => s.season);
  const era = useSimulationStore((s) => s.era);
  const setCover = useSimulationStore((s) => s.setCover);
  const toggleCorridor = useSimulationStore((s) => s.toggleCorridor);
  const setSeason = useSimulationStore((s) => s.setSeason);
  const selectBiome = useSimulationStore((s) => s.selectBiome);

  const isTurkana = era === 'turkana';
  const effectiveCover = isTurkana
    ? 95
    : Math.min(100, cover + (corridor ? 12 : 0));

  const badgeTone =
    isTurkana || effectiveCover >= 70
      ? 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30'
      : effectiveCover >= 35
        ? 'bg-amber-500/15 text-amber-800 border-amber-500/30'
        : 'bg-terracotta/15 text-terracotta border-terracotta/30';

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-ink/10 space-y-6">
      {/* Water Tower Forest Cover Slider */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor="forest-slider"
            className="font-serif font-bold text-lg text-canopy"
          >
            Water Tower Canopy Cover
          </label>
          <span
            className={`px-3 py-1 rounded-xl font-mono text-sm font-bold border ${badgeTone}`}
          >
            {isTurkana ? 'Holocene Lush' : `${cover}%`}
          </span>
        </div>

        <input
          id="forest-slider"
          type="range"
          min={5}
          max={100}
          value={cover}
          onChange={(e) => setCover(Number(e.target.value))}
          className="w-full rain-slider"
        />

        <div className="flex justify-between text-[11px] font-mono text-muted mt-1.5">
          <span>10% Degraded</span>
          <span>45% Today</span>
          <span>85%+ Restored</span>
        </div>

        {/* Preset Scenario Quick Buttons */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          {PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setCover(preset.value)}
              className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${preset.classes}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dryland Greenbelt Corridor Toggle */}
      <div className="pt-4 border-t border-ink/10 flex items-center justify-between gap-4">
        <div>
          <div className="font-semibold text-sm text-canopy flex items-center gap-1.5">
            <span>Dryland Agroforestry Corridor</span>
            <button
              type="button"
              onClick={() => selectBiome('corridor')}
              className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-leaf/10 text-leaf hover:bg-leaf/20 transition-colors cursor-pointer"
            >
              Relay
            </button>
          </div>
          <p className="text-xs text-muted mt-0.5">
            Native tree belts bridging Machakos, Kitui, Laikipia &amp; Samburu to halt southward desert encroachment.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={corridor && !isTurkana}
          aria-label="Toggle Dryland Agroforestry Corridor"
          onClick={toggleCorridor}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
            corridor && !isTurkana ? 'bg-leaf' : 'bg-ink/20'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              corridor && !isTurkana ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Season Wind Direction Toggle */}
      <div className="pt-4 border-t border-ink/10">
        <span className="block text-xs font-mono uppercase tracking-wider text-muted mb-2">
          Monsoon Wind Regime
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSeason('long')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              season === 'long'
                ? 'bg-monsoon text-white shadow-sm'
                : 'bg-parchment text-canopy border border-ink/10 hover:bg-ink/5'
            }`}
          >
            Long Rains (Mar–May • SE)
          </button>
          <button
            type="button"
            onClick={() => setSeason('short')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              season === 'short'
                ? 'bg-monsoon text-white shadow-sm'
                : 'bg-parchment text-canopy border border-ink/10 hover:bg-ink/5'
            }`}
          >
            Short Rains (Oct–Dec • NE)
          </button>
        </div>
      </div>
    </div>
  );
}
