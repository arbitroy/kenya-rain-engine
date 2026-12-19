'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { RAIN_ENGINE_COPY } from '@/data/scientificCopy';
import { RAIN_ENGINE_PHASE_MS, RainEngineLoop } from './RainEngineLoop';

export function RainEngineChapter() {
  const [activeStep, setActiveStep] = useState(0);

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
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="max-w-3xl mb-10"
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

        {/* Looping cross-section animation */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mb-8"
        >
          <RainEngineLoop activeStep={activeStep} />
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
