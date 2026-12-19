'use client';

import { geoArea, geoPath } from 'd3-geo';
import { motion } from 'framer-motion';
import type { Feature, Polygon } from 'geojson';
import {
  GEO_FEATURES,
  KENYA_FALLBACK_GEOJSON,
  type LonLat,
  NEIGHBOR_FALLBACK_FEATURES,
  VEGETATION_POLYGONS,
  WATER_TOWERS,
  kenyaProjection,
  projectLonLat,
} from '@/data/kenyaGeography';
import { ACTIVIST_TOOLKIT_COPY } from '@/data/scientificCopy';

const MONO = 'var(--font-mono), ui-monospace, monospace';

const pathGen = geoPath(kenyaProjection);

// d3-geo reads a wrong ring direction as "the whole world minus the polygon".
// Reverse any ring whose spherical area is larger than a hemisphere.
function orient<T extends Feature<Polygon>>(feature: T): T {
  if (geoArea(feature) <= Math.PI * 2) return feature;
  return {
    ...feature,
    geometry: {
      ...feature.geometry,
      coordinates: feature.geometry.coordinates.map((ring) => [...ring].reverse()),
    },
  } as T;
}

const KENYA_ONLY = orient(KENYA_FALLBACK_GEOJSON);
const KENYA_PATH = pathGen(KENYA_ONLY) ?? '';
const [[minX, minY], [maxX, maxY]] = pathGen.bounds(KENYA_ONLY);
const PAD = 0.7;
const VIEW_BOX = `${minX - PAD} ${minY - PAD} ${maxX - minX + PAD * 2} ${maxY - minY + PAD * 2}`;

function polygonPath(ring: LonLat[]): string {
  const feature: Feature<Polygon> = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
  return pathGen(orient(feature)) ?? '';
}

function polylinePath(coords: LonLat[]): string {
  return coords
    .map((c, i) => {
      const [x, y] = projectLonLat(c);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`;
    })
    .join(' ');
}

const NEIGHBOR_PATHS = NEIGHBOR_FALLBACK_FEATURES.map((f) => pathGen(orient(f)) ?? '');
const TURKANA_PATH = polygonPath(GEO_FEATURES.lakeTurkana.coordinates[0] as LonLat[]);
const VICTORIA_PATH = polygonPath(
  GEO_FEATURES.lakeVictoriaKenya.coordinates[0] as LonLat[]
);
const MONTANE_ZONES = VEGETATION_POLYGONS.montaneClusters.map((cluster) => ({
  id: cluster.id,
  d: polygonPath(cluster.coords),
  center: projectLonLat(cluster.center),
}));
const CORRIDOR_PATHS = [
  polylinePath(GEO_FEATURES.corridors.north),
  polylinePath(GEO_FEATURES.corridors.south),
];

const CORRIDOR_COUNTIES: {
  name: string;
  coords: LonLat;
  labelDx: number;
  labelDy: number;
  anchor: 'start' | 'end';
}[] = [
  { name: 'Samburu', coords: [37.2, 1.3], labelDx: 0.26, labelDy: -0.22, anchor: 'start' },
  { name: 'Laikipia', coords: [36.9, 0.35], labelDx: -0.26, labelDy: 0.12, anchor: 'end' },
  { name: 'Kitui', coords: [38.0, -1.35], labelDx: 0.28, labelDy: 0.12, anchor: 'start' },
  { name: 'Machakos', coords: [37.4, -1.45], labelDx: -0.28, labelDy: 0.12, anchor: 'end' },
];

const [LAKE_LABEL_X, LAKE_LABEL_Y] = projectLonLat([36.65, 3.45]);

interface PillarHighlight {
  legendTitle: string;
  items: { label: string; num?: number }[];
  note?: string;
  accent: 'emerald' | 'amber' | 'sky';
}

const PILLAR_HIGHLIGHTS: PillarHighlight[] = [
  {
    legendTitle: 'Five Water Towers (numbered on map)',
    items: WATER_TOWERS.map((tw, i) => ({ label: tw.name, num: i + 1 })),
    note: 'Back Community Forest Associations and perimeter protection.',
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
    note: 'Skip thirsty exotics such as eucalyptus.',
    accent: 'emerald',
  },
  {
    legendTitle: 'Dryland corridor counties',
    items: [
      { label: 'Samburu' },
      { label: 'Laikipia' },
      { label: 'Kitui' },
      { label: 'Machakos' },
    ],
    note: 'Plant Melia volkensii (Mukau) and native Acacia along the corridor.',
    accent: 'amber',
  },
];

const TAB_LABELS = ['Water Towers', 'Native Species', 'Dryland Corridors'];

function TowersLayer() {
  return (
    <g>
      {WATER_TOWERS.map((tw, i) => {
        const [x, y] = projectLonLat(tw.coords);
        return (
          <g key={tw.id}>
            <motion.circle
              cx={x}
              cy={y}
              fill="none"
              stroke="#1F7A5A"
              strokeWidth={0.07}
              initial={{ r: 0.32, opacity: 0.75 }}
              animate={{ r: 0.98, opacity: 0 }}
              transition={{ duration: 1.9, repeat: Infinity, delay: i * 0.22, ease: 'easeOut' }}
            />
            <circle cx={x} cy={y} r={0.3} fill="#1F7A5A" stroke="#FBF9F5" strokeWidth={0.07} />
            <text
              x={x}
              y={y + 0.125}
              textAnchor="middle"
              fontSize={0.36}
              fontWeight={700}
              fill="#FBF9F5"
              fontFamily={MONO}
            >
              {i + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function SpeciesLayer() {
  return (
    <g>
      {MONTANE_ZONES.map((zone, i) => (
        <g key={zone.id}>
          <motion.path
            d={zone.d}
            fill="#34D399"
            stroke="#047857"
            strokeWidth={0.07}
            initial={{ opacity: 0.3 }}
            animate={{ opacity: [0.3, 0.72, 0.3] }}
            transition={{
              duration: 2.4,
              repeat: Infinity,
              delay: i * 0.18,
              ease: 'easeInOut',
            }}
          />
          <motion.circle
            cx={zone.center[0]}
            cy={zone.center[1]}
            fill="#065F46"
            initial={{ r: 0.12 }}
            animate={{ r: [0.12, 0.2, 0.12] }}
            transition={{
              duration: 1.6 + (i % 3) * 0.3,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        </g>
      ))}
    </g>
  );
}

function CorridorLayer() {
  return (
    <g>
      {CORRIDOR_PATHS.map((d, idx) => (
        <g key={idx}>
          <path
            d={d}
            fill="none"
            stroke="#D98A2B"
            strokeWidth={0.26}
            strokeLinecap="round"
            opacity={0.28}
          />
          <motion.path
            d={d}
            fill="none"
            stroke="#B45309"
            strokeWidth={0.11}
            strokeLinecap="round"
            strokeDasharray="0.22 0.18"
            animate={{ strokeDashoffset: [0, -0.8] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
          />
        </g>
      ))}
      {CORRIDOR_COUNTIES.map((county, i) => {
        const [x, y] = projectLonLat(county.coords);
        return (
          <g key={county.name}>
            <circle
              cx={x}
              cy={y}
              r={0.62}
              fill="#D98A2B"
              fillOpacity={0.14}
              stroke="#D98A2B"
              strokeOpacity={0.5}
              strokeWidth={0.05}
              strokeDasharray="0.12 0.1"
            />
            <motion.circle
              cx={x}
              cy={y}
              fill="none"
              stroke="#C85A32"
              strokeWidth={0.07}
              initial={{ r: 0.22, opacity: 0.8 }}
              animate={{ r: 0.7, opacity: 0 }}
              transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.25, ease: 'easeOut' }}
            />
            <circle cx={x} cy={y} r={0.2} fill="#C85A32" stroke="#FBF9F5" strokeWidth={0.06} />
            <text
              x={x + county.labelDx}
              y={y + county.labelDy}
              textAnchor={county.anchor}
              fontSize={0.38}
              fontWeight={600}
              fill="#172320"
              fontFamily={MONO}
            >
              {county.name}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function ActivistMap({
  activePillar,
  onSelect,
}: {
  activePillar: number;
  onSelect: (index: number) => void;
}) {
  const pillar = ACTIVIST_TOOLKIT_COPY.pillars[activePillar];
  const highlight = PILLAR_HIGHLIGHTS[activePillar];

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
              Action Map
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

        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          {/* Map */}
          <div className="rounded-2xl bg-[#F7F2E7] border border-ink/10 p-2 sm:p-4 flex items-center justify-center">
            <svg
              viewBox={VIEW_BOX}
              className="w-full max-w-[380px] sm:max-w-[420px] h-auto"
              role="img"
              aria-label={`Map of Kenya with the active action highlighted: ${pillar.title}`}
            >
              {/* Neighbor context */}
              {NEIGHBOR_PATHS.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="#EFE8DA"
                  stroke="#D6CBB6"
                  strokeWidth={0.06}
                  strokeDasharray="0.16 0.12"
                />
              ))}

              {/* Kenya */}
              <path d={KENYA_PATH} fill="#DCE9D8" stroke="#0B2822" strokeWidth={0.13} />

              {/* Lakes */}
              <path d={TURKANA_PATH} fill="#7DD3FC" fillOpacity={0.75} />
              <path d={VICTORIA_PATH} fill="#93C5FD" fillOpacity={0.7} />
              <text
                x={LAKE_LABEL_X}
                y={LAKE_LABEL_Y}
                textAnchor="middle"
                fontSize={0.27}
                fill="#0C4A6E"
                fillOpacity={0.85}
                fontFamily={MONO}
                letterSpacing="0.04"
              >
                LAKE TURKANA
              </text>

              {/* Active pillar layer */}
              <motion.g
                key={activePillar}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35 }}
              >
                {activePillar === 0 && <TowersLayer />}
                {activePillar === 1 && <SpeciesLayer />}
                {activePillar === 2 && <CorridorLayer />}
              </motion.g>
            </svg>
          </div>

          {/* Pillar detail */}
          <div className="rounded-2xl bg-canopy text-savanna p-6 flex flex-col justify-between">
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
