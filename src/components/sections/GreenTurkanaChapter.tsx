'use client';

import { motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { KenyaTimelineScene } from '@/components/illustrations/KenyaTimelineScene';
import { GREEN_TURKANA_COPY } from '@/data/scientificCopy';
import { useSimulationStore } from '@/store/useSimulationStore';

const TIMELINE_ERAS = [
  {
    index: 0,
    era: 'Era 01 • ~10,000–5,000 BP',
    title: 'Ancient Green Sahara',
    badge: 'Humid Northern Kenya',
    summary:
      'Deep cerulean waters swell Lake Turkana across the northern basin while dense acacia and highland canopies blanket the hills under steady monsoon rains.',
    accent: 'border-sky-400 bg-sky-500/15 text-sky-200',
    dot: 'bg-sky-400',
  },
  {
    index: 1,
    era: 'Era 02 • Pre-1900s',
    title: 'Balanced Water Towers',
    badge: 'Pre-Colonial Equilibrium',
    summary:
      'Lake Turkana recedes to an arid-edge basin and coastal plains warm to ochre-sage, while lush montane forest towers pull eastern moisture ribbons inland.',
    accent: 'border-emerald-400 bg-emerald-500/15 text-emerald-200',
    dot: 'bg-emerald-400',
  },
  {
    index: 2,
    era: 'Era 03 • 1960s–Present',
    title: 'Modern Deforestation',
    badge: 'Heat & Canopy Loss',
    summary:
      'Half the outer highland canopy is cleared into stumps. Dry terracotta slopes radiate amber heat shimmer, pushing thinning clouds past without rain.',
    accent: 'border-terracotta bg-terracotta/20 text-amber-200',
    dot: 'bg-terracotta',
  },
  {
    index: 3,
    era: 'Era 04 • 2030s–Future',
    title: 'Restored Biotic Pump',
    badge: 'Connected Corridors',
    summary:
      'Staggered reforestation heals corridors back to deep moss. Cerulean streams carve down valleys as pale-cyan vapor plumes rebuild rain clouds overhead.',
    accent: 'border-cyan-400 bg-cyan-500/15 text-cyan-200',
    dot: 'bg-cyan-400',
  },
] as const;

export function GreenTurkanaChapter() {
  const setEra = useSimulationStore((s) => s.setEra);
  const [activeEraIndex, setActiveEraIndex] = useState(0);
  const currentEra = TIMELINE_ERAS[activeEraIndex];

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

        {/* 3D Timeline: Four Eras of Kenya's Moisture Engine */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mt-12"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-leaf font-semibold">
                3D Diorama Timeline • Four Ecological Eras
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-canopy mt-1">
                From Ancient Green Turkana to a Restored Biotic Pump
              </h3>
            </div>
            <span className="font-mono text-xs text-muted">
              Move pointer to tilt • Select an era below
            </span>
          </div>

          <div className="rounded-3xl overflow-hidden border border-ink/10 bg-gradient-to-b from-[#ECE8E0] to-[#F7F6F2] shadow-md">
            <div className="relative">
              <KenyaTimelineScene activeEraIndex={activeEraIndex} />

              {/* Active Era Badge */}
              <div className="pointer-events-none absolute inset-x-3 top-3 sm:inset-x-5 sm:top-5 flex items-start justify-between gap-3">
                <div className="rounded-2xl bg-canopy/90 backdrop-blur-sm border border-white/15 px-3.5 py-2 text-white">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
                    {currentEra.era}
                  </div>
                  <div className="font-serif text-sm sm:text-base font-bold leading-snug">
                    {currentEra.title}
                  </div>
                </div>
                <div className="hidden sm:block rounded-2xl bg-white/85 backdrop-blur-sm border border-ink/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-canopy font-semibold">
                  {currentEra.badge}
                </div>
              </div>
            </div>

            {/* 4 Step-Navigable Era Cards */}
            <div className="p-4 sm:p-5 bg-canopy text-savanna border-t border-ink/10">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {TIMELINE_ERAS.map((item) => {
                  const isActive = item.index === activeEraIndex;
                  return (
                    <button
                      key={item.index}
                      type="button"
                      onClick={() => setActiveEraIndex(item.index)}
                      className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                        isActive
                          ? `${item.accent} shadow-sm`
                          : 'border-white/10 bg-white/5 hover:bg-white/10 text-emerald-50/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-[10px] uppercase tracking-wider opacity-85">
                          {item.era}
                        </span>
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isActive ? item.dot : 'bg-white/25'
                          }`}
                        />
                      </div>
                      <div className="font-serif text-sm font-bold text-white mb-1">
                        {item.title}
                      </div>
                      <p className="text-[11px] leading-relaxed opacity-85">
                        {item.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
