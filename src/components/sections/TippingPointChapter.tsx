'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { DeforestationScene } from '@/components/illustrations/DeforestationScene';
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

        {/* 3D Split-Composition Cutaway */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mb-8 rounded-3xl overflow-hidden border border-ink/10 bg-[#F7F6F2] shadow-md"
        >
          <div className="relative">
            <DeforestationScene embedded />

            <div className="pointer-events-none absolute inset-x-3 top-3 sm:inset-x-5 sm:top-5 flex items-start justify-between gap-3">
              <div className="rounded-2xl bg-emeraldDeep/90 backdrop-blur-sm border border-emerald-400/25 px-3 py-1.5 text-white">
                <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-300 block font-semibold">
                  Left • Intact Forest
                </span>
                <span className="text-[11px] text-emerald-50/90">
                  Dark loam, cool canopy & falling rain
                </span>
              </div>
              <div className="rounded-2xl bg-white/90 backdrop-blur-sm border border-terracotta/30 px-3 py-1.5 text-right">
                <span className="font-mono text-[10px] uppercase tracking-wider text-terracotta block font-semibold">
                  Right • Cleared Slope
                </span>
                <span className="text-[11px] text-ink">
                  Cracked earth, heat shimmer & rain shadow
                </span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-white/90 border-t border-ink/10 text-xs text-muted leading-relaxed">
            <strong className="text-canopy">Split Cutaway Comparison:</strong>{' '}
            Drag to orbit around the dividing seam. On the left, rich dark loam and a
            dense emerald canopy sustain a calm rain cloud; on the right, cut stumps on
            cracked terracotta soil radiate{' '}
            <strong className="text-terracotta">amber heat-shimmer columns</strong>{' '}
            that break up clouds into a dispersing grey rain-shadow drift.
          </div>
        </motion.div>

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
