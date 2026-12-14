'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { TIPPING_POINT_COPY } from '@/data/scientificCopy';

type CompareMode = 'both' | 'intact' | 'cleared';

export function TippingPointChapter() {
  const [mode, setMode] = useState<CompareMode>('both');

  return (
    <section id="tipping-point" className="py-14 sm:py-20 border-b border-ink/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-terracotta font-semibold">
              {TIPPING_POINT_COPY.kicker}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-canopy mt-1">
              {TIPPING_POINT_COPY.title}
            </h2>
          </div>

          {/* Comparison Focus Toggle */}
          <div className="inline-flex p-1 rounded-2xl bg-parchment border border-ink/10 self-start">
            <button
              type="button"
              onClick={() => setMode('both')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'both' ? 'bg-canopy text-savanna' : 'text-canopy'
              }`}
            >
              Side-by-Side
            </button>
            <button
              type="button"
              onClick={() => setMode('intact')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'intact' ? 'bg-canopy text-savanna' : 'text-canopy'
              }`}
            >
              Intact Canopy
            </button>
            <button
              type="button"
              onClick={() => setMode('cleared')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'cleared' ? 'bg-terracotta text-white' : 'text-canopy'
              }`}
            >
              Cleared Land
            </button>
          </div>
        </div>

        <div
          className={
            mode === 'both'
              ? 'grid md:grid-cols-2 gap-6'
              : 'grid grid-cols-1 max-w-2xl mx-auto gap-6'
          }
        >
          {/* Intact Forest Card */}
          {mode !== 'cleared' && (
            <motion.div
              layout
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35 }}
              className="rounded-3xl bg-emeraldDeep text-savanna p-7 sm:p-8 shadow-md border border-emerald-700/40 space-y-5"
            >
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-400/20 text-emerald-300">
                  {TIPPING_POINT_COPY.intact.badge}
                </span>
                <span className="text-xs font-mono text-emerald-200/70">
                  {TIPPING_POINT_COPY.intact.label}
                </span>
              </div>
              <h3 className="font-serif text-2xl font-bold text-white">
                {TIPPING_POINT_COPY.intact.title}
              </h3>
              <ul className="space-y-4 text-sm text-emerald-50/90">
                {TIPPING_POINT_COPY.intact.items.map((item) => (
                  <li key={item.heading} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5 font-bold">
                      ✓
                    </span>
                    <div>
                      <strong className="text-white block">{item.heading}</strong>
                      {item.body}
                    </div>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}

          {/* Cleared Land Card */}
          {mode !== 'intact' && (
            <motion.div
              layout
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35 }}
              className="rounded-3xl bg-white text-ink p-7 sm:p-8 shadow-sm border-2 border-terracotta/30 space-y-5"
            >
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-terracotta/15 text-terracotta">
                  {TIPPING_POINT_COPY.cleared.badge}
                </span>
                <span className="text-xs font-mono text-muted">
                  {TIPPING_POINT_COPY.cleared.label}
                </span>
              </div>
              <h3 className="font-serif text-2xl font-bold text-canopy">
                {TIPPING_POINT_COPY.cleared.title}
              </h3>
              <ul className="space-y-4 text-sm text-muted">
                {TIPPING_POINT_COPY.cleared.items.map((item) => (
                  <li key={item.heading} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-terracotta/15 text-terracotta flex items-center justify-center shrink-0 mt-0.5 font-bold">
                      !
                    </span>
                    <div>
                      <strong className="text-ink block">{item.heading}</strong>
                      {item.body}
                    </div>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
