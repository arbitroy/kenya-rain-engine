'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { ACTIVIST_TOOLKIT_COPY } from '@/data/scientificCopy';
import { useSimulationStore } from '@/store/useSimulationStore';
import { ActivistMap } from './ActivistMap';

export function ActivistToolkit() {
  const showToast = useSimulationStore((s) => s.showToast);
  const [activePillar, setActivePillar] = useState(0);

  const handleCopyQuote = async (quote: string) => {
    try {
      await navigator.clipboard.writeText(quote);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = quote;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        // Ignore fallback error
      }
      document.body.removeChild(textarea);
    }
    showToast('Activist quote copied!');
  };

  const handleSelectFromCard = (index: number) => {
    setActivePillar(index);
    document.getElementById('action-map')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <>
      <section id="toolkit" className="py-14 sm:py-20 bg-parchment/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl mb-10"
          >
            <span className="font-mono text-xs uppercase tracking-widest text-leaf font-semibold">
              {ACTIVIST_TOOLKIT_COPY.kicker}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-canopy mt-1">
              {ACTIVIST_TOOLKIT_COPY.title}
            </h2>
            <p className="text-base text-muted mt-2 leading-relaxed">
              {ACTIVIST_TOOLKIT_COPY.subtitle}
            </p>
          </motion.div>

          {/* Shareable Quotes Grid */}
          <div className="grid sm:grid-cols-2 gap-4 mb-10">
            {ACTIVIST_TOOLKIT_COPY.quotes.map((q) => {
              const toneClass =
                q.tone === 'terracotta'
                  ? 'text-terracotta'
                  : q.tone === 'monsoon'
                    ? 'text-monsoon'
                    : 'text-leaf';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => handleCopyQuote(q.text)}
                  className="text-left p-6 rounded-3xl bg-white border border-ink/10 hover:border-leaf shadow-sm hover:shadow-md transition-all group cursor-pointer"
                >
                  <div
                    className={`flex items-center justify-between text-xs font-mono mb-2 ${toneClass}`}
                  >
                    <span>{q.label}</span>
                    <span className="group-hover:underline">Click to Copy</span>
                  </div>
                  <p className="font-serif text-lg text-canopy font-medium leading-snug">
                    {q.text}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Interactive Action Map */}
          <ActivistMap activePillar={activePillar} onSelect={setActivePillar} />

          {/* Three Action Pillars for Rehabilitation */}
          <div className="grid md:grid-cols-3 gap-6">
            {ACTIVIST_TOOLKIT_COPY.pillars.map((pillar, idx) => {
              const isActive = idx === activePillar;
              const actionTone =
                pillar.tone === 'emerald'
                  ? 'text-emerald-300'
                  : pillar.tone === 'amber'
                    ? 'text-amber-300'
                    : 'text-sky-300';
              const activeRing =
                pillar.tone === 'emerald'
                  ? 'ring-emerald-300'
                  : pillar.tone === 'amber'
                    ? 'ring-amber-300'
                    : 'ring-sky-300';

              return (
                <button
                  key={pillar.action}
                  type="button"
                  onClick={() => handleSelectFromCard(idx)}
                  className={`text-left p-6 rounded-3xl bg-canopy text-savanna space-y-2.5 transition-all duration-300 cursor-pointer ${
                    isActive
                      ? `ring-2 ${activeRing} ring-offset-2 ring-offset-parchment -translate-y-1 shadow-lg`
                      : 'opacity-80 hover:opacity-100 hover:-translate-y-0.5'
                  }`}
                >
                  <span
                    className={`text-xs font-mono uppercase tracking-wider block ${actionTone}`}
                  >
                    {pillar.action}
                  </span>
                  <h3 className="font-serif text-xl font-bold text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-emerald-100/85 leading-relaxed">
                    {pillar.body}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 pt-1 text-[10px] font-mono uppercase tracking-wider ${
                      isActive ? actionTone : 'text-emerald-100/50'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? 'bg-current' : 'bg-emerald-100/40'
                      }`}
                    />
                    {isActive ? 'Highlighted on map' : 'Click to highlight on map'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="bg-canopy text-emerald-100/75 py-10 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="font-serif font-bold text-base text-white">
              Kenya’s Rain Engine
            </span>
            <span>•</span>
            <span>Conceptual Atmospheric &amp; Forest Rehabilitation Simulator</span>
          </div>
          <div className="font-mono text-[11px] text-emerald-300/70">
            Built for Climate Literacy &amp; Grassroots Land Restoration in Kenya
          </div>
        </div>
      </footer>
    </>
  );
}
