'use client';

import { motion } from 'framer-motion';
import { RAIN_ENGINE_COPY } from '@/data/scientificCopy';

export function RainEngineChapter() {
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

        <div className="grid md:grid-cols-3 gap-6">
          {RAIN_ENGINE_COPY.steps.map((step, idx) => {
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

            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.1 }}
                className="bg-white rounded-3xl p-7 border border-ink/10 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center font-mono font-bold text-lg mb-5 ${badgeBg}`}
                  >
                    {step.num}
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
