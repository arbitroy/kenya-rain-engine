'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useSimulationStore } from '@/store/useSimulationStore';

export function InspectorPopover() {
  const selectedFeature = useSimulationStore((s) => s.selectedFeature);
  const clearSelectedFeature = useSimulationStore((s) => s.clearSelectedFeature);

  return (
    <AnimatePresence>
      {selectedFeature && (
        <motion.div
          key={selectedFeature.id}
          initial={{ opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.96 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="absolute bottom-3 left-3 max-w-[285px] bg-slate-950/95 backdrop-blur-md border border-emerald-400/40 rounded-2xl p-3.5 text-white shadow-2xl z-20"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 block">
                {selectedFeature.kicker}
              </span>
              <h4 className="font-serif font-bold text-base text-white leading-tight">
                {selectedFeature.title}
              </h4>
            </div>
            <button
              type="button"
              onClick={clearSelectedFeature}
              aria-label="Close card"
              className="text-white/60 hover:text-white p-1 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-200/90 mt-1.5 leading-relaxed">
            {selectedFeature.desc}
          </p>

          <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono">
            <span className="text-sky-300 shrink-0">{selectedFeature.metaLabel}</span>
            <span className="text-emerald-300 font-semibold text-right">
              {selectedFeature.metaValue}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
