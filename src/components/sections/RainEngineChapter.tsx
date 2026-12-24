'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { BioticPumpScene } from '@/components/illustrations/BioticPumpScene';
import { MonsoonReliefScene } from '@/components/illustrations/MonsoonReliefScene';
import { RAIN_ENGINE_COPY } from '@/data/scientificCopy';

const RAIN_ENGINE_PHASE_MS = 4800;
type EngineView = 'pump' | 'monsoon';

export function RainEngineChapter() {
  const [activeStep, setActiveStep] = useState(0);
  const [view, setView] = useState<EngineView>('pump');

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveStep((s) => (s + 1) % RAIN_ENGINE_COPY.steps.length);
    }, RAIN_ENGINE_PHASE_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section
      id="rain-engine"
      className="py-14 sm:py-20 bg-parchment/50 border-b border-ink/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl"
          >
            <span className="font-mono text-xs uppercase tracking-widest text-leaf font-semibold">
              {RAIN_ENGINE_COPY.kicker}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-canopy mt-1">
              {RAIN_ENGINE_COPY.title}
            </h2>
            <p className="text-base text-muted mt-3 leading-relaxed">
              {RAIN_ENGINE_COPY.subtitle}
            </p>
          </motion.div>

          {/* 3D Scene Switcher */}
          <div className="inline-flex p-1 rounded-2xl bg-white border border-ink/10 self-start shrink-0 shadow-xs">
            <button
              type="button"
              onClick={() => setView('pump')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                view === 'pump' ? 'bg-canopy text-savanna' : 'text-canopy'
              }`}
            >
              Biotic Pump Cutaway
            </button>
            <button
              type="button"
              onClick={() => setView('monsoon')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                view === 'monsoon' ? 'bg-monsoon text-white' : 'text-canopy'
              }`}
            >
              Monsoon Relief Winds
            </button>
          </div>
        </div>

        {/* Interactive 3D Cutaway Illustration */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mb-8"
        >
          <div className="rounded-3xl overflow-hidden border border-ink/10 bg-[#F7F6F2] shadow-md">
            <div className="relative">
              {view === 'pump' ? (
                <BioticPumpScene embedded />
              ) : (
                <MonsoonReliefScene embedded />
              )}

              {/* Subtle Legend Overlay */}
              <div className="pointer-events-none absolute inset-x-3 top-3 sm:inset-x-5 sm:top-5 flex flex-wrap items-start justify-between gap-2">
                <div className="rounded-2xl bg-white/85 backdrop-blur-sm border border-ink/10 px-3 py-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-canopy font-semibold block">
                    {view === 'pump'
                      ? '3D Cutaway • Highland Biotic Pump'
                      : '3D Relief • Indian Ocean Monsoon'}
                  </span>
                  <span className="text-[11px] text-muted">
                    Drag to inspect the 3D angle
                  </span>
                </div>

                {view === 'pump' ? (
                  <div className="hidden sm:flex items-center gap-3 rounded-2xl bg-white/85 backdrop-blur-sm border border-ink/10 px-3.5 py-1.5 text-[11px] font-mono text-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#8FD8E8]" />
                      Canopy Vapor
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#D8B25E]" />
                      Inland Pull
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#3F3025]" />
                      3-Strata Soil
                    </span>
                  </div>
                ) : (
                  <div className="hidden sm:flex items-center gap-3 rounded-2xl bg-white/85 backdrop-blur-sm border border-ink/10 px-3.5 py-1.5 text-[11px] font-mono text-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#7FDCD6]" />
                      Monsoon Ribbons
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#5F8767]" />
                      Inland Highland Relief
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-white/90 border-t border-ink/10 text-xs text-muted leading-relaxed">
              {view === 'pump' ? (
                <>
                  <strong className="text-canopy">Reading the 3D Cutaway:</strong>{' '}
                  Deep roots descend through dark loam topsoil, terracotta subsoil, and
                  basalt rock to draw groundwater. Flat-topped acacias and highland trees
                  exhale <strong className="text-ink">pale cyan vapor plumes</strong>{' '}
                  into the storm cloud above, creating a low-pressure pull that draws{' '}
                  <strong className="text-ink">gold monsoon airflow arrows</strong>{' '}
                  inland from the coast.
                </>
              ) : (
                <>
                  <strong className="text-canopy">Reading the Monsoon Relief:</strong>{' '}
                  Sculpted Indian Ocean swells carry{' '}
                  <strong className="text-ink">translucent wind ribbons</strong> across
                  the shoreline and up Kenya’s terraced coastal and highland relief,
                  delivering raw ocean humidity to the forest canopy pump.
                </>
              )}
            </div>
          </div>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {RAIN_ENGINE_COPY.steps.map((step, idx) => {
            const isActive = idx === activeStep;
            const badgeBg =
              step.accent === 'leaf'
                ? 'bg-leaf/10 text-leaf'
                : step.accent === 'monsoon'
                  ? 'bg-monsoon/10 text-monsoon'
                  : 'bg-canopy text-savanna';
            const tagColor =
              step.accent === 'leaf'
                ? 'text-leaf'
                : step.accent === 'monsoon'
                  ? 'text-monsoon'
                  : 'text-canopy';
            const activeBorder =
              step.accent === 'leaf'
                ? 'border-leaf'
                : step.accent === 'monsoon'
                  ? 'border-monsoon'
                  : 'border-canopy';
            const dotBg =
              step.accent === 'leaf'
                ? 'bg-leaf'
                : step.accent === 'monsoon'
                  ? 'bg-monsoon'
                  : 'bg-canopy';

            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.1 }}
                className={`bg-white rounded-3xl p-7 border-2 flex flex-col justify-between transition-all duration-500 ${
                  isActive
                    ? `${activeBorder} shadow-lg -translate-y-1`
                    : 'border-ink/10 shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center font-mono font-bold text-lg ${badgeBg}`}
                    >
                      {step.num}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider transition-opacity duration-500 ${tagColor} ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <span className="relative flex w-1.5 h-1.5">
                        <span
                          className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${dotBg}`}
                        />
                        <span
                          className={`relative inline-flex rounded-full w-1.5 h-1.5 ${dotBg}`}
                        />
                      </span>
                      Now showing
                    </span>
                  </div>
                  <span
                    className={`font-mono text-xs uppercase tracking-wider font-semibold ${tagColor}`}
                  >
                    {step.tag}
                  </span>
                  <h3 className="font-serif text-2xl font-bold text-canopy mt-1 mb-3">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">{step.body}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-ink/10 text-xs font-mono text-canopy">
                  {step.formula}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
