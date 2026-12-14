'use client';

import { animate, useMotionValue } from 'framer-motion';
import { Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getSimulationTelemetry } from '@/data/scientificCopy';
import { useSimulationStore } from '@/store/useSimulationStore';

function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const motionVal = useMotionValue(value);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 0.45,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, motionVal]);

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
}

export function TelemetryPanel() {
  const cover = useSimulationStore((s) => s.cover);
  const corridor = useSimulationStore((s) => s.corridor);
  const era = useSimulationStore((s) => s.era);
  const showToast = useSimulationStore((s) => s.showToast);

  const telemetry = getSimulationTelemetry(cover, corridor, era);

  const statusPillStyle =
    telemetry.tone === 'turkana'
      ? 'bg-sky-400/20 text-sky-200 border-sky-300/30'
      : telemetry.tone === 'critical'
        ? 'bg-terracotta/30 text-amber-200 border-terracotta/50'
        : telemetry.tone === 'fragile'
          ? 'bg-amber-400/20 text-amber-200 border-amber-300/30'
          : 'bg-emerald-400/25 text-emerald-200 border-emerald-300/40';

  const riversTone =
    telemetry.tone === 'turkana'
      ? 'text-sky-300'
      : telemetry.tone === 'critical'
        ? 'text-amber-400'
        : telemetry.tone === 'fragile'
          ? 'text-amber-300'
          : 'text-emerald-300';

  const handleCopySnapshot = async () => {
    const shareText = `${telemetry.snapshotQuote.trim()} — Explore Kenya's Rain Engine & Biotic Pump Simulator.`;
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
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
    showToast('Campaign snapshot copied for sharing!');
  };

  return (
    <div className="bg-canopy text-savanna rounded-3xl p-6 shadow-md space-y-5">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`px-3 py-1 rounded-full text-xs font-mono font-semibold border ${statusPillStyle}`}
        >
          {telemetry.statusPill}
        </span>
        <span className="text-xs font-mono text-emerald-300/80">
          Live Atmospheric Model
        </span>
      </div>

      <p className="text-sm text-emerald-50/95 leading-relaxed">
        {telemetry.feedbackText}
      </p>

      {/* 3 Live Telemetry Gauges */}
      <div className="grid grid-cols-3 gap-3 pt-1">
        <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
          <span className="text-[10px] font-mono uppercase text-emerald-300/80 block">
            Inland Reach
          </span>
          <span className="font-serif text-xl sm:text-2xl font-bold text-white mt-0.5 block">
            <AnimatedNumber
              value={telemetry.reachKm}
              suffix={era === 'turkana' ? '+ km' : ' km'}
            />
          </span>
          <span className="text-[10px] text-white/60">Moisture penetration</span>
        </div>

        <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
          <span className="text-[10px] font-mono uppercase text-emerald-300/80 block">
            Rain Recycling
          </span>
          <span className="font-serif text-xl sm:text-2xl font-bold text-white mt-0.5 block">
            <AnimatedNumber value={telemetry.recyclingPct} suffix="%" />
          </span>
          <span className="text-[10px] text-white/60">Canopy transpired</span>
        </div>

        <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
          <span className="text-[10px] font-mono uppercase text-emerald-300/80 block">
            River Stability
          </span>
          <span
            className={`font-serif text-xl sm:text-2xl font-bold mt-0.5 block ${riversTone}`}
          >
            {telemetry.riversLabel}
          </span>
          <span className="text-[10px] text-white/60">Tana • Mara • Ewaso</span>
        </div>
      </div>

      {/* Activist Snapshot Share Generator */}
      <div className="pt-3 border-t border-white/10">
        <div className="bg-black/25 rounded-2xl p-3.5 border border-white/10 mb-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 block mb-1">
            Activist Campaign Snapshot
          </span>
          <p className="text-xs text-white/90 italic leading-relaxed">
            {telemetry.snapshotQuote}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopySnapshot}
          className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-canopy font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <Copy className="w-4 h-4" />
          <span>Copy Scenario Card for WhatsApp / X</span>
        </button>
      </div>
    </div>
  );
}
