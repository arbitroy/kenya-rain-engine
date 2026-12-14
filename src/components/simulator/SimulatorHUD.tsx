'use client';

import { motion } from 'framer-motion';
import { getSimulationTelemetry } from '@/data/scientificCopy';
import { useSimulationStore } from '@/store/useSimulationStore';
import { KenyaSceneCanvas } from '@/components/scene/KenyaSceneCanvas';
import { ControlDeck } from './ControlDeck';
import { InspectorPopover } from './InspectorPopover';
import { TelemetryPanel } from './TelemetryPanel';

export function SimulatorHUD() {
  const era = useSimulationStore((s) => s.era);
  const season = useSimulationStore((s) => s.season);
  const cover = useSimulationStore((s) => s.cover);
  const corridor = useSimulationStore((s) => s.corridor);
  const showBiomes = useSimulationStore((s) => s.showBiomes);
  const setEra = useSimulationStore((s) => s.setEra);
  const toggleBiomes = useSimulationStore((s) => s.toggleBiomes);
  const selectBiome = useSimulationStore((s) => s.selectBiome);

  const isTurkana = era === 'turkana';
  const telemetry = getSimulationTelemetry(cover, corridor, era);

  const aridLabel = isTurkana
    ? 'Holocene Green Woodland'
    : cover < 35
      ? 'Expanding Arid Scrubland'
      : 'Arid Acacia-Commiphora Scrub';

  return (
    <section id="simulator" className="py-12 sm:py-16 bg-parchment/70 border-b border-ink/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header & Era Switcher */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8"
        >
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-leaf font-semibold">
              Interactive Atmospheric Sandbox
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-canopy mt-1">
              Test the Engine: What Happens If We Restore Our Water Towers?
            </h2>
            <p className="text-sm sm:text-base text-muted mt-2 max-w-2xl">
              Adjust forest cover across Kenya’s Five Water Towers or jump 10,000 years back to the African Humid Period to watch how wind currents, vegetation biomes, and cloud condensation respond.
            </p>
          </div>

          {/* Era Mode Pill Switcher */}
          <div className="inline-flex p-1.5 rounded-2xl bg-canopy/10 border border-canopy/15 self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setEra('modern')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                !isTurkana
                  ? 'bg-canopy text-savanna shadow-sm'
                  : 'text-canopy hover:bg-canopy/10'
              }`}
            >
              Present &amp; Future Scenario
            </button>
            <button
              type="button"
              onClick={() => setEra('turkana')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                isTurkana
                  ? 'bg-monsoon text-white shadow-sm'
                  : 'text-canopy hover:bg-canopy/10'
              }`}
            >
              10,000 Yrs Ago (Green Turkana)
            </button>
          </div>
        </motion.div>

        {/* Main Simulator Grid: 3D Map Stage (Left) + Controls & Telemetry (Right) */}
        <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* 3D TOPOGRAPHIC STAGE */}
          <div className="lg:col-span-7 bg-[#082538] rounded-3xl p-3 sm:p-5 shadow-xl border border-sky-400/25 relative overflow-hidden">
            {/* Top Map HUD Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-mono font-semibold border ${
                    isTurkana
                      ? 'bg-sky-400/20 text-sky-200 border-sky-300/30'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                  }`}
                >
                  {telemetry.eraBadge}
                </span>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-sky-500/20 text-sky-200 border border-sky-400/30">
                  {season === 'long'
                    ? 'SE Monsoon (Long Rains)'
                    : 'NE Monsoon (Short Rains)'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleBiomes}
                  title="Toggle Vegetation & Ecological Biomes Overlay"
                  className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 hover:bg-emerald-500/35 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      showBiomes ? 'bg-emerald-400' : 'bg-slate-400'
                    }`}
                  />
                  <span>Vegetation Biomes: {showBiomes ? 'ON' : 'OFF'}</span>
                </button>
                <span className="text-[11px] font-mono text-sky-200/80 hidden sm:inline">
                  Click any tower or biome
                </span>
              </div>
            </div>

            {/* 3D Canvas + Floating Inspector */}
            <div className="relative">
              <KenyaSceneCanvas />
              <InspectorPopover />
            </div>

            {/* Compact Ecological Biomes & Wind Legend */}
            <div className="mt-3 pt-2.5 border-t border-sky-400/20 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] text-sky-100/90 px-1">
              <div
                className={`flex flex-wrap items-center gap-3 transition-opacity ${
                  showBiomes ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectBiome('montane')}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                >
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 border border-emerald-200 inline-block" />
                  <span>Montane Closed Canopy</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectBiome('savanna')}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                >
                  <span className="w-2.5 h-2.5 rounded-sm bg-lime-600 border border-lime-300/60 inline-block" />
                  <span>Savanna-Woodland</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectBiome('coastal')}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                >
                  <span className="w-2.5 h-2.5 rounded-sm bg-teal-500 border border-teal-200/60 inline-block" />
                  <span>Coastal Mangrove</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectBiome(isTurkana ? 'holocene' : 'arid')}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-sm border inline-block ${
                      isTurkana
                        ? 'bg-emerald-500 border-emerald-300/60'
                        : 'bg-amber-600 border-amber-300/60'
                    }`}
                  />
                  <span>{aridLabel}</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-sky-400 inline-block" />
                  <span>Ocean Wind</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-300 inline-block" />
                  <span>Condensation</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                  <span>Heat Dome</span>
                </div>
              </div>
            </div>
          </div>

          {/* CONTROLS & LIVE TELEMETRY PANEL */}
          <div className="lg:col-span-5 space-y-5">
            <ControlDeck />
            <TelemetryPanel />
          </div>
        </div>
      </div>
    </section>
  );
}
