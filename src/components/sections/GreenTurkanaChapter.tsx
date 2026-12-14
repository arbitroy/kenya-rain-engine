'use client';

import { motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { GREEN_TURKANA_COPY } from '@/data/scientificCopy';
import { useSimulationStore } from '@/store/useSimulationStore';

export function GreenTurkanaChapter() {
  const setEra = useSimulationStore((s) => s.setEra);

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
      </div>
    </section>
  );
}
