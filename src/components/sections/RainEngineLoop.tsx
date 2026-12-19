'use client';

import { motion } from 'framer-motion';
import { RAIN_ENGINE_COPY } from '@/data/scientificCopy';

export const RAIN_ENGINE_PHASE_MS = 4800;

const TREES = [
  { x: 330, y: 262, s: 0.72 },
  { x: 372, y: 245, s: 0.86 },
  { x: 418, y: 233, s: 1.0 },
  { x: 468, y: 228, s: 1.1 },
  { x: 520, y: 230, s: 1.14 },
  { x: 572, y: 236, s: 1.0 },
  { x: 618, y: 241, s: 0.92 },
  { x: 660, y: 253, s: 0.8 },
];

const CLOUD_PUFFS = [
  { cx: 430, cy: 92, r: 24 },
  { cx: 462, cy: 78, r: 30 },
  { cx: 498, cy: 84, r: 34 },
  { cx: 534, cy: 76, r: 32 },
  { cx: 568, cy: 78, r: 28 },
  { cx: 598, cy: 94, r: 22 },
  { cx: 520, cy: 100, r: 30 },
];

const VAPOR = Array.from({ length: 12 }, (_, i) => ({
  x: 412 + ((i * 53) % 208),
  y: 158 + ((i * 17) % 22),
  drift: ((i % 3) - 1) * 9,
  delay: (i % 6) * 0.42,
  duration: 2.4 + (i % 4) * 0.3,
}));

const SPORES = Array.from({ length: 14 }, (_, i) => ({
  x: 414 + ((i * 47) % 204),
  y: 160 + ((i * 11) % 20),
  tx: 440 + ((i * 41) % 150),
  ty: 82 + ((i * 7) % 14),
  drift: ((i % 3) - 1) * 10,
  delay: (i % 7) * 0.36,
  duration: 2.2 + (i % 3) * 0.35,
  color: i % 3 === 0 ? '#FBBF24' : i % 3 === 1 ? '#A7F3D0' : '#FDE68A',
}));

const RAIN = Array.from({ length: 18 }, (_, i) => ({
  x: 408 + ((i * 61) % 212),
  y: 112 + ((i * 13) % 18),
  delay: (i % 9) * 0.14,
  duration: 0.95 + (i % 3) * 0.12,
}));

const WIND_LANES = [
  'M 6 252 C 110 250 190 228 290 198 C 350 180 390 128 432 112',
  'M 6 276 C 120 274 205 252 310 220 C 375 200 420 148 462 128',
  'M 6 228 C 100 228 175 204 270 176 C 330 158 372 112 414 98',
];

const MONO_FONT = 'var(--font-mono), ui-monospace, monospace';

export function RainEngineLoop({ activeStep }: { activeStep: number }) {
  const step = RAIN_ENGINE_COPY.steps[activeStep];
  const isVapor = activeStep === 0;
  const isSeeds = activeStep === 1;
  const isPump = activeStep === 2;

  return (
    <div className="relative rounded-3xl overflow-hidden border border-sky-400/25 bg-[#07202E] shadow-md">
      <svg
        viewBox="0 0 800 420"
        className="block w-full h-auto"
        role="img"
        aria-label="Cross-section animation of Kenya's rain engine: trees release water vapor, forests release cloud seeds, and condensation pulls monsoon winds inland."
      >
        <defs>
          <linearGradient id="rel-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#071E2C" />
            <stop offset="60%" stopColor="#0B3042" />
            <stop offset="100%" stopColor="#10404A" />
          </linearGradient>
          <linearGradient id="rel-land" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B5E48" />
            <stop offset="40%" stopColor="#124236" />
            <stop offset="100%" stopColor="#0A2A24" />
          </linearGradient>
          <linearGradient id="rel-ocean" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#11617B" />
            <stop offset="100%" stopColor="#07283A" />
          </linearGradient>
          <marker
            id="rel-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#38BDF8" />
          </marker>
        </defs>

        {/* Sky */}
        <rect x="0" y="0" width="800" height="420" fill="url(#rel-sky)" />

        {/* Land cross-section */}
        <path
          d="M 170 300 C 240 298 280 285 330 262 C 370 244 400 232 450 228 C 500 224 540 234 590 236 C 640 238 680 262 730 280 C 760 290 780 294 800 296 L 800 420 L 170 420 Z"
          fill="url(#rel-land)"
        />
        <path
          d="M 170 300 C 240 298 280 285 330 262 C 370 244 400 232 450 228 C 500 224 540 234 590 236 C 640 238 680 262 730 280 C 760 290 780 294 800 296"
          fill="none"
          stroke="#34D399"
          strokeOpacity="0.25"
          strokeWidth="1.5"
        />

        {/* Ocean */}
        <path
          d="M 0 302 C 30 297 60 305 90 301 C 120 297 150 304 176 300 L 176 420 L 0 420 Z"
          fill="url(#rel-ocean)"
        />
        <motion.path
          d="M 0 302 C 30 297 60 305 90 301 C 120 297 150 304 176 300"
          fill="none"
          stroke="#7DD3FC"
          strokeOpacity="0.55"
          strokeWidth="1.6"
          animate={{ strokeOpacity: [0.35, 0.75, 0.35] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M 14 322 C 38 318 62 325 86 321 M 104 332 C 124 329 144 334 162 331"
          fill="none"
          stroke="#7DD3FC"
          strokeOpacity="0.25"
          strokeWidth="1.2"
        />

        {/* Roots under highland trees (highlight in Phase 01) */}
        <motion.g
          fill="none"
          stroke="#7DD3FC"
          strokeLinecap="round"
          animate={{ opacity: isVapor ? 0.6 : 0.1 }}
          transition={{ duration: 0.6 }}
        >
          {TREES.slice(2, 7).map((t) => (
            <g key={`root-${t.x}`}>
              <path d={`M ${t.x} ${t.y} C ${t.x - 4} ${t.y + 14} ${t.x - 10} ${t.y + 22} ${t.x - 14} ${t.y + 34}`} strokeWidth="1.2" />
              <path d={`M ${t.x} ${t.y} C ${t.x + 3} ${t.y + 16} ${t.x + 9} ${t.y + 24} ${t.x + 15} ${t.y + 36}`} strokeWidth="1.2" />
              <path d={`M ${t.x} ${t.y} L ${t.x - 1} ${t.y + 30}`} strokeWidth="1" strokeOpacity="0.7" />
            </g>
          ))}
        </motion.g>

        {/* Highland trees */}
        {TREES.map((t) => (
          <g key={t.x}>
            <rect
              x={t.x - 2.2 * t.s}
              y={t.y - 27 * t.s}
              width={4.4 * t.s}
              height={27 * t.s}
              rx={2 * t.s}
              fill="#5B4227"
            />
            <circle cx={t.x - 12 * t.s} cy={t.y - 32 * t.s} r={13 * t.s} fill="#1B7A57" />
            <circle cx={t.x + 12 * t.s} cy={t.y - 33 * t.s} r={14 * t.s} fill="#25996E" />
            <circle cx={t.x} cy={t.y - 40 * t.s} r={19 * t.s} fill="#1F8A63" />
            <circle cx={t.x + 4 * t.s} cy={t.y - 47 * t.s} r={8 * t.s} fill="#34D399" fillOpacity="0.45" />
          </g>
        ))}

        {/* Phase watermark labels */}
        <g fontFamily={MONO_FONT} fontSize="9.5" letterSpacing="1.3">
          <text x="86" y="338" textAnchor="middle" fill="#7DD3FC" fillOpacity="0.75">
            INDIAN OCEAN
          </text>
          <text x="512" y="392" textAnchor="middle" fill="#A7F3D0" fillOpacity="0.6">
            HIGHLAND FOREST
          </text>
          <text x="742" y="392" textAnchor="middle" fill="#A7F3D0" fillOpacity="0.45">
            INLAND
          </text>
        </g>

        {/* Cloud: faint before Phase 02, grows in Phase 02, full in Phase 03 */}
        <motion.g
          animate={{ opacity: isVapor ? 0.16 : isSeeds ? 0.75 : 0.95 }}
          transition={{ duration: 0.9 }}
        >
          {CLOUD_PUFFS.map((p, i) => (
            <circle key={i} cx={p.cx} cy={p.cy} r={p.r} fill="#CFE9F5" fillOpacity="0.72" />
          ))}
          <circle cx="498" cy="80" r="20" fill="#E8F6FC" fillOpacity="0.5" />
          <circle cx="546" cy="82" r="18" fill="#E8F6FC" fillOpacity="0.45" />
        </motion.g>

        {/* Phase 01: Evapotranspiration */}
        <motion.g
          animate={{ opacity: isVapor ? 1 : 0.07 }}
          transition={{ duration: 0.6 }}
        >
          {VAPOR.map((v, i) => (
            <motion.circle
              key={i}
              r={i % 3 === 0 ? 3.2 : 2.4}
              fill={i % 2 === 0 ? '#7DD3FC' : '#A5F3FC'}
              initial={{ cx: v.x, cy: v.y, opacity: 0 }}
              animate={{
                cx: [v.x, v.x + v.drift, v.x - v.drift * 0.6, v.x + v.drift * 0.4],
                cy: [v.y, v.y - 35, v.y - 70],
                opacity: [0, 0.95, 0],
              }}
              transition={{
                duration: v.duration,
                repeat: Infinity,
                delay: v.delay,
                ease: 'easeOut',
              }}
            />
          ))}
          {TREES.slice(2, 7).map((t) => (
            <motion.circle
              key={`glow-${t.x}`}
              cx={t.x}
              cy={t.y - 45 * t.s}
              r={26 * t.s}
              fill="#34D399"
              animate={{ opacity: [0.05, 0.22, 0.05] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}
          <text x="672" y="152" textAnchor="middle" fill="#7DD3FC" fontFamily={MONO_FONT} fontSize="9.5" letterSpacing="1.3">
            WATER VAPOR ↑
          </text>
        </motion.g>

        {/* Phase 02: Biogenic Aerosols */}
        <motion.g
          animate={{ opacity: isSeeds ? 1 : 0.07 }}
          transition={{ duration: 0.6 }}
        >
          {SPORES.map((s, i) => (
            <motion.circle
              key={i}
              r={i % 2 === 0 ? 2.8 : 2.1}
              fill={s.color}
              initial={{ cx: s.x, cy: s.y, opacity: 0 }}
              animate={{
                cx: [s.x, s.x + s.drift, s.tx, s.tx + s.drift * 0.4],
                cy: [s.y, s.y - 26, s.ty],
                opacity: [0, 1, 0.9, 0.35],
              }}
              transition={{
                duration: s.duration + 0.8,
                repeat: Infinity,
                delay: s.delay,
                ease: 'easeInOut',
              }}
            />
          ))}
          {/* Seeds inside the cloud */}
          {[
            [462, 80],
            [486, 92],
            [512, 76],
            [538, 86],
            [562, 78],
            [590, 92],
            [448, 96],
            [520, 98],
          ].map(([x, y], i) => (
            <motion.circle
              key={`seed-${i}`}
              cx={x}
              cy={y}
              r={2}
              fill="#FDE68A"
              animate={{ opacity: [0.15, 1, 0.15] }}
              transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.22, ease: 'easeInOut' }}
            />
          ))}
          <text x="672" y="152" textAnchor="middle" fill="#FDE68A" fontFamily={MONO_FONT} fontSize="9.5" letterSpacing="1.3">
            CLOUD SEEDS
          </text>
        </motion.g>

        {/* Phase 03: The Biotic Pump */}
        <motion.g
          animate={{ opacity: isPump ? 1 : 0.07 }}
          transition={{ duration: 0.6 }}
        >
          {WIND_LANES.map((d, i) => (
            <motion.path
              key={i}
              d={d}
              fill="none"
              stroke="#38BDF8"
              strokeWidth={i === 1 ? 2.4 : 1.8}
              strokeLinecap="round"
              strokeDasharray="12 10"
              markerEnd="url(#rel-arrow)"
              animate={{ strokeDashoffset: [0, -44] }}
              transition={{ duration: 1.2 + i * 0.15, repeat: Infinity, ease: 'linear' }}
            />
          ))}
          <text x="112" y="196" textAnchor="middle" fill="#7DD3FC" fontFamily={MONO_FONT} fontSize="9.5" letterSpacing="1.3">
            MONSOON WIND →
          </text>

          {RAIN.map((d, i) => (
            <motion.line
              key={i}
              x1={d.x}
              x2={d.x - 2}
              stroke="#7DD3FC"
              strokeWidth="1.6"
              strokeLinecap="round"
              initial={{ y1: d.y, y2: d.y + 14, opacity: 0 }}
              animate={{
                y1: [d.y, d.y + 46],
                y2: [d.y + 14, d.y + 60],
                opacity: [0, 0.95, 0.8, 0],
              }}
              transition={{
                duration: d.duration,
                repeat: Infinity,
                delay: d.delay,
                ease: 'easeIn',
              }}
            />
          ))}

          {/* Low pressure badge beside cloud */}
          <rect
            x="628"
            y="46"
            width="128"
            height="28"
            rx="14"
            fill="#072A3D"
            stroke="#38BDF8"
            strokeOpacity="0.55"
          />
          <text x="692" y="64.5" textAnchor="middle" fill="#BAE6FD" fontFamily={MONO_FONT} fontSize="9.5" fontWeight={600} letterSpacing="1.2">
            LOW PRESSURE
          </text>
          <motion.path
            d="M 684 82 L 692 90 L 700 82"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{ y: [0, 4, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.g>
      </svg>

      {/* Phase chip + cycle progress */}
      <div className="pointer-events-none absolute inset-x-3 top-3 sm:inset-x-5 sm:top-5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 rounded-full bg-canopy/85 px-3 py-1.5 border border-sky-300/25 backdrop-blur-sm">
          <span className="font-mono text-[10px] sm:text-[11px] font-semibold text-sky-300">
            PHASE {step.num}/03
          </span>
          <span className="w-1 h-1 rounded-full bg-sky-300/70" />
          <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-sky-50">
            {step.tag}
          </span>
        </div>
        <div className="flex items-center gap-1.5 pt-2">
          {RAIN_ENGINE_COPY.steps.map((s, i) => (
            <div key={s.num} className="h-1 w-8 sm:w-10 rounded-full bg-white/15 overflow-hidden">
              {i === activeStep && (
                <motion.div
                  key={activeStep}
                  className="h-full bg-sky-300 rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: RAIN_ENGINE_PHASE_MS / 1000, ease: 'linear' }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
