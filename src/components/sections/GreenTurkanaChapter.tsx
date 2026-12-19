'use client';

import { motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { GREEN_TURKANA_COPY } from '@/data/scientificCopy';
import { useSimulationStore } from '@/store/useSimulationStore';
import { TurkanaTimeline3D } from './TurkanaTimeline3D';

export function GreenTurkanaChapter() {
  const setEra = useSimulationStore((s) => s.setEra);
  const [timeline, setTimeline] = useState(0);

  const wet = 1 - timeline;
  const year = Math.round(10000 - 5000 * timeline);
  const levelM = Math.round(100 * wet);
  const monsoonPct = Math.round(100 * wet);
  const monsoonLabel = wet >= 0.66 ? 'Strong' : wet >= 0.33 ? 'Fading' : 'Weak';

  const handleJumpToTurkana = () => {
    setEra('turkana');
    const el = document.getElementById('simulator');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="green-turkana" className="py-14 sm:py-20 border-b border-ink/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-5"
          >
            <span className="font-mono text-xs uppercase tracking-widest text-terracotta font-semibold">
              {GREEN_TURKANA_COPY.kicker}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-canopy leading-tight">
              {GREEN_TURKANA_COPY.title}
            </h2>
            <p className="text-base text-muted leading-relaxed">
              {GREEN_TURKANA_COPY.p1Before}
              <strong className="text-ink">{GREEN_TURKANA_COPY.p1Strong1}</strong>
              {GREEN_TURKANA_COPY.p1Mid}
              <strong className="text-ink">{GREEN_TURKANA_COPY.p1Strong2}</strong>
              {GREEN_TURKANA_COPY.p1After}
            </p>
            <p className="text-base text-muted leading-relaxed">
              {GREEN_TURKANA_COPY.p2}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleJumpToTurkana}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-monsoon/10 text-monsoon border border-monsoon/25 font-semibold text-sm hover:bg-monsoon hover:text-white transition-colors cursor-pointer"
              >
                <span>{GREEN_TURKANA_COPY.cta}</span>
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </motion.div>

          {/* Activist Callout Box */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="rounded-3xl bg-canopy text-savanna p-7 sm:p-9 shadow-lg relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-leaf/20 blur-2xl pointer-events-none" />
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-terracotta/25 border border-terracotta/40 text-amber-200 text-xs font-mono uppercase tracking-wider mb-4">
                {GREEN_TURKANA_COPY.calloutBadge}
              </div>
              <blockquote className="font-serif text-xl sm:text-2xl text-white leading-snug">
                {GREEN_TURKANA_COPY.quote}
              </blockquote>
              <p className="text-sm sm:text-base text-emerald-100/85 mt-4 leading-relaxed">
                {GREEN_TURKANA_COPY.calloutBody}
              </p>
              <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="font-mono text-emerald-300 block uppercase">
                    {GREEN_TURKANA_COPY.holoceneLabel}
                  </span>
                  <span className="text-white/85">
                    {GREEN_TURKANA_COPY.holoceneDesc}
                  </span>
                </div>
                <div>
                  <span className="font-mono text-amber-300 block uppercase">
                    {GREEN_TURKANA_COPY.modernLabel}
                  </span>
                  <span className="text-white/85">
                    {GREEN_TURKANA_COPY.modernDesc}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 3D Timeline: 5,000-year Holocene Shift */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mt-12"
        >
          <span className="font-mono text-xs uppercase tracking-widest text-leaf font-semibold">
            3D Timeline • 5,000-Year Holocene Shift
          </span>
          <h3 className="font-serif text-2xl sm:text-3xl font-bold text-canopy mt-1 mb-5">
            Watch Lake Turkana and the Monsoon Change Over 5,000 Years
          </h3>

          <div className="rounded-3xl overflow-hidden border border-sky-400/25 bg-[#082538] shadow-md">
            <div className="relative">
              <TurkanaTimeline3D wet={wet} />

              {/* Timeline readouts */}
              <div className="pointer-events-none absolute inset-x-3 top-3 sm:inset-x-5 sm:top-5 flex items-start justify-between gap-3">
                <div className="rounded-2xl bg-canopy/85 backdrop-blur-sm border border-sky-300/25 px-3 py-1.5">
                  <div className="font-mono text-[11px] sm:text-xs font-semibold text-sky-200">
                    {year.toLocaleString('en-US')} BP
                  </div>
                  <div className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-sky-100/70">
                    {wet > 0.5 ? 'African Humid Period' : 'Orbital Drying Shift'}
                  </div>
                </div>
                <div className="rounded-2xl bg-canopy/85 backdrop-blur-sm border border-sky-300/25 px-3 py-2 text-right space-y-1">
                  <div>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-sky-200/70 block">
                      Lake Turkana
                    </span>
                    <span className="font-mono text-xs sm:text-sm font-semibold text-sky-300">
                      +{levelM} m vs today
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-sky-200/70 block">
                      Monsoon
                    </span>
                    <span className="font-mono text-xs sm:text-sm font-semibold text-emerald-300">
                      {monsoonLabel} · {monsoonPct}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Timeline slider */}
            <div className="px-4 sm:px-6 pb-5 pt-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] text-sky-200/70 shrink-0">10,000 BP</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={timeline}
                  onChange={(e) => setTimeline(Number(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                  aria-label="Timeline from 10,000 to 5,000 years before present"
                />
                <span className="font-mono text-[10px] text-sky-200/70 shrink-0">5,000 BP</span>
              </div>
              <div className="flex items-center justify-between mt-1 text-[10px] font-mono text-sky-100/60">
                <span>Strong monsoon • High lake</span>
                <span>Weakening monsoon • Lake falls</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-muted mt-3 leading-relaxed">
            Drag the timeline through 5,000 years. Move back toward 10,000 BP and Lake
            Turkana rises to its ancient shoreline, overflows toward the Nile, and the
            monsoon arrows grow strong. Move forward toward 5,000 BP and the monsoon
            fades, the lake falls, and the woodland pulls back. Heights are exaggerated
            for clarity. Drag the scene to orbit.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
