'use client';

import { KenyaAtlasMap3D } from '@/components/illustrations/KenyaAtlasMap3D';
import { WATER_TOWERS } from '@/data/kenyaGeography';
import { ACTIVIST_TOOLKIT_COPY } from '@/data/scientificCopy';

interface PillarHighlight {
  legendTitle: string;
  items: { label: string; num?: number }[];
  note?: string;
  accent: 'emerald' | 'amber' | 'sky';
}

const PILLAR_HIGHLIGHTS: PillarHighlight[] = [
  {
    legendTitle: 'Five Water Towers (highlighted on 3D relief)',
    items: WATER_TOWERS.map((tw, i) => ({ label: tw.name, num: i + 1 })),
    note: 'Back Community Forest Associations and perimeter protection across the central highlands.',
    accent: 'emerald',
  },
  {
    legendTitle: 'Native highland species to plant',
    items: [
      { label: 'Croton megalocarpus' },
      { label: 'Prunus africana' },
      { label: 'Podocarpus' },
      { label: 'Olea europaea' },
    ],
    note: 'Skip thirsty exotics such as eucalyptus on montane slopes.',
    accent: 'emerald',
  },
  {
    legendTitle: 'Dryland & basin reference nodes',
    items: [
      { label: 'Lake Turkana (North basin)' },
      { label: 'Nairobi (Highland edge)' },
      { label: 'Mombasa (Indian Ocean coast)' },
      { label: 'Samburu • Laikipia • Kitui • Machakos' },
    ],
    note: 'Plant Melia volkensii (Mukau) and native Acacia along dryland corridors.',
    accent: 'amber',
  },
];

const TAB_LABELS = ['Water Towers', 'Native Species', 'Dryland Corridors'];

interface ActivistMapProps {
  activePillar: number;
  onSelect: (index: number) => void;
}

export function ActivistMap({ activePillar, onSelect }: ActivistMapProps) {
  const pillar = ACTIVIST_TOOLKIT_COPY.pillars[activePillar] ?? ACTIVIST_TOOLKIT_COPY.pillars[0];
  const highlight = PILLAR_HIGHLIGHTS[activePillar] ?? PILLAR_HIGHLIGHTS[0];

  const actionTone =
    pillar.tone === 'emerald'
      ? 'text-emerald-300'
      : pillar.tone === 'amber'
        ? 'text-amber-300'
        : 'text-sky-300';

  const badgeTone =
    highlight.accent === 'amber'
      ? 'bg-amber-400/20 text-amber-200'
      : highlight.accent === 'sky'
        ? 'bg-sky-400/20 text-sky-200'
        : 'bg-emerald-400/20 text-emerald-200';

  return (
    <section id="action-map" className="mb-10 scroll-mt-24">
      <div className="rounded-3xl bg-white border border-ink/10 shadow-sm p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-leaf font-semibold">
              3D Climate Atlas • Mercator Relief
            </span>
            <h3 className="font-serif text-2xl font-bold text-canopy mt-0.5">
              Where Each Action Lands
            </h3>
          </div>
          <div className="inline-flex flex-wrap p-1 rounded-2xl bg-parchment border border-ink/10 self-start">
            {TAB_LABELS.map((label, i) => (
              <button
                key={label}
                type="button"
                onClick={() => onSelect(i)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  i === activePillar
                    ? 'bg-canopy text-savanna'
                    : 'text-canopy hover:bg-canopy/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* 3D Topographic Relief Map */}
          <div className="lg:col-span-7 rounded-2xl overflow-hidden bg-[#F7F6F2] border border-ink/10 relative">
            <KenyaAtlasMap3D activePillar={activePillar} />
            <div className="pointer-events-none absolute left-3 bottom-3 rounded-xl bg-white/85 backdrop-blur-sm border border-ink/10 px-3 py-1.5 font-mono text-[10px] text-muted">
              Drag to orbit • Click any pin to inspect coordinates
            </div>
          </div>

          {/* Pillar detail */}
          <div className="lg:col-span-5 rounded-2xl bg-canopy text-savanna p-6 flex flex-col justify-between">
            <div>
              <span
                className={`font-mono text-xs uppercase tracking-wider block ${actionTone}`}
              >
                {pillar.action}
              </span>
              <h4 className="font-serif text-xl sm:text-2xl font-bold text-white mt-1">
                {pillar.title}
              </h4>
              <p className="text-sm text-emerald-100/85 mt-3 leading-relaxed">
                {pillar.body}
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-white/10">
              <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-300">
                {highlight.legendTitle}
              </span>
              <ul className="mt-3 space-y-2">
                {highlight.items.map((item) => (
                  <li key={item.label} className="flex items-center gap-2.5 text-sm text-savanna/90">
                    {item.num !== undefined ? (
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[11px] font-bold shrink-0 ${badgeTone}`}
                      >
                        {item.num}
                      </span>
                    ) : (
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          highlight.accent === 'amber' ? 'bg-amber-300' : 'bg-emerald-300'
                        }`}
                      />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
              {highlight.note && (
                <p className="mt-3 text-xs text-amber-200/85 leading-relaxed">
                  {highlight.note}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
