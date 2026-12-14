import { geoMercator } from 'd3-geo';
import type { Feature, LineString, Polygon } from 'geojson';

export type LonLat = [number, number];

export interface WaterTowerData {
  id: string;
  name: string;
  shortName: string;
  coords: LonLat;
  baseRadius: number;
  peakElevationM: number;
  rivers: string;
  desc: string;
}

export interface BiomeInfoData {
  id: 'montane' | 'savanna' | 'coastal' | 'arid' | 'holocene' | 'corridor';
  kicker: string;
  title: string;
  desc: string;
  metaLabel: string;
  metaValue: string;
  coords: LonLat;
}

export interface MontaneClusterData {
  id: string;
  name: string;
  center: LonLat;
  coords: LonLat[];
}

export interface RiverData {
  id: 'tana' | 'ewaso' | 'athi' | 'mara';
  label: string;
  labelPos: LonLat;
  coords: LonLat[];
}

export interface CityData {
  name: string;
  coords: LonLat;
  highlight: boolean;
}

export interface HeatDomeData {
  coords: LonLat;
  r: number;
}

export const MAP_CENTER: LonLat = [37.8, 0.4];
export const MAP_SCALE = 95;

// Shared D3 Mercator projection mapping [lon, lat] -> [x, z] in Three.js world space
// +X = East, +Z = South, -Z = North, +Y = Elevation
export const kenyaProjection = geoMercator()
  .center(MAP_CENTER)
  .scale(MAP_SCALE)
  .translate([0, 0]);

export function projectLonLat(coords: LonLat): [number, number] {
  const projected = kenyaProjection(coords);
  if (!projected) return [0, 0];
  return [projected[0], projected[1]];
}

export function unprojectXZ(x: number, z: number): LonLat {
  const inverted = kenyaProjection.invert?.([x, z]);
  if (!inverted) return MAP_CENTER;
  return [inverted[0], inverted[1]];
}

// High-precision offline GeoJSON boundary of Kenya
export const KENYA_FALLBACK_GEOJSON: Feature<Polygon> = {
  type: 'Feature',
  id: '404',
  properties: { name: 'Kenya' },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        // Mandera Triangle & Ethiopia Border (Northeast to Northwest)
        [41.88, 3.94],
        [41.55, 3.98],
        [41.15, 3.91],
        [40.72, 4.18],
        [40.15, 4.12],
        [39.65, 3.72],
        [39.12, 3.55],
        [38.55, 3.58],
        [38.12, 3.68],
        [37.45, 3.85],
        [36.85, 4.42],
        [36.45, 4.45],
        [36.15, 4.46],
        // Ilemi Triangle & South Sudan Border
        [35.95, 4.62],
        [35.42, 4.62],
        [34.85, 4.58],
        [34.45, 4.35],
        [34.02, 4.22],
        // Uganda Border (Kidepo, Moroto, Mt. Elgon, Malaba, Busia)
        [34.18, 3.65],
        [34.48, 3.12],
        [34.88, 2.45],
        [34.95, 1.85],
        [34.72, 1.38],
        [34.56, 1.13],
        [34.35, 0.85],
        [34.12, 0.45],
        [33.92, 0.12],
        // Lake Victoria Shoreline & Winam Gulf (Kisumu, Rusinga, Migori)
        [34.05, -0.08],
        [34.35, -0.15],
        [34.62, -0.1],
        [34.76, -0.14],
        [34.55, -0.32],
        [34.25, -0.42],
        [34.08, -0.68],
        [34.02, -0.92],
        [33.92, -1.04],
        // Tanzania Border (Straight Rift & Kilimanjaro/Taveta Notch to Vanga)
        [34.55, -1.35],
        [35.35, -1.78],
        [36.15, -2.18],
        [36.95, -2.58],
        [37.58, -2.92],
        [37.68, -3.12],
        [37.65, -3.38],
        [37.82, -3.55],
        [38.35, -3.88],
        [38.85, -4.25],
        [39.21, -4.67],
        // Indian Ocean Coastline (Vanga, Shimoni, Mombasa, Kilifi, Malindi, Tana Delta, Lamu, Kiunga)
        [39.38, -4.48],
        [39.58, -4.18],
        [39.68, -4.02],
        [39.85, -3.65],
        [40.02, -3.35],
        [40.14, -3.18],
        [40.18, -2.85],
        [40.35, -2.58],
        [40.68, -2.42],
        [40.95, -2.22],
        [41.22, -1.95],
        [41.56, -1.67],
        // Somalia Straight Border back to Mandera
        [40.99, -0.85],
        [40.99, 0.0],
        [40.99, 0.85],
        [40.99, 1.75],
        [41.35, 2.65],
        [41.68, 3.45],
        [41.88, 3.94],
      ],
    ],
  },
};

// Embedded Neighboring Countries Polygons for instant zero-network regional context
export const NEIGHBOR_FALLBACK_FEATURES: Feature<Polygon>[] = [
  {
    type: 'Feature',
    id: '800',
    properties: { name: 'UGANDA' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [31.0, 4.2],
          [34.02, 4.22],
          [34.18, 3.65],
          [34.48, 3.12],
          [34.88, 2.45],
          [34.95, 1.85],
          [34.72, 1.38],
          [34.56, 1.13],
          [34.35, 0.85],
          [34.12, 0.45],
          [33.92, 0.12],
          [33.5, -0.4],
          [33.92, -1.04],
          [31.5, -1.1],
          [31.0, 4.2],
        ],
      ],
    },
  },
  {
    type: 'Feature',
    id: '834',
    properties: { name: 'TANZANIA' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [31.5, -1.1],
          [33.92, -1.04],
          [34.55, -1.35],
          [35.35, -1.78],
          [36.15, -2.18],
          [36.95, -2.58],
          [37.58, -2.92],
          [37.68, -3.12],
          [37.65, -3.38],
          [37.82, -3.55],
          [38.35, -3.88],
          [38.85, -4.25],
          [39.21, -4.67],
          [39.05, -5.8],
          [31.5, -5.8],
          [31.5, -1.1],
        ],
      ],
    },
  },
  {
    type: 'Feature',
    id: '231',
    properties: { name: 'ETHIOPIA' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [35.42, 4.62],
          [35.95, 4.62],
          [36.15, 4.46],
          [36.45, 4.45],
          [36.85, 4.42],
          [37.45, 3.85],
          [38.12, 3.68],
          [38.55, 3.58],
          [39.12, 3.55],
          [39.65, 3.72],
          [40.15, 4.12],
          [40.72, 4.18],
          [41.15, 3.91],
          [41.55, 3.98],
          [41.88, 3.94],
          [43.5, 4.8],
          [43.5, 6.5],
          [35.42, 6.5],
          [35.42, 4.62],
        ],
      ],
    },
  },
  {
    type: 'Feature',
    id: '706',
    properties: { name: 'SOMALIA' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [41.88, 3.94],
          [41.68, 3.45],
          [41.35, 2.65],
          [40.99, 1.75],
          [40.99, 0.85],
          [40.99, 0.0],
          [40.99, -0.85],
          [41.56, -1.67],
          [42.6, -0.6],
          [44.2, 1.2],
          [44.5, 4.8],
          [43.5, 4.8],
          [41.88, 3.94],
        ],
      ],
    },
  },
  {
    type: 'Feature',
    id: '728',
    properties: { name: 'SOUTH SUDAN' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [31.0, 4.2],
          [34.02, 4.22],
          [34.45, 4.35],
          [34.85, 4.58],
          [35.42, 4.62],
          [35.42, 6.5],
          [31.0, 6.5],
          [31.0, 4.2],
        ],
      ],
    },
  },
];

export const NEIGHBOR_CONFIG: Record<string, { name: string; labelPos: LonLat }> = {
  '800': { name: 'UGANDA', labelPos: [32.95, 1.45] },
  '834': { name: 'TANZANIA', labelPos: [35.45, -3.55] },
  '231': { name: 'ETHIOPIA', labelPos: [38.6, 5.15] },
  '706': { name: 'SOMALIA', labelPos: [42.2, 1.65] },
  '728': { name: 'SOUTH SUDAN', labelPos: [33.6, 4.75] },
};

// Real geographic coordinates [longitude, latitude] for Kenya's Five Water Towers
export const WATER_TOWERS: WaterTowerData[] = [
  {
    id: 'elgon',
    name: 'Mount Elgon Ecosystem',
    shortName: 'MT. ELGON',
    coords: [34.56, 1.13],
    baseRadius: 24,
    peakElevationM: 4321,
    rivers: 'Nzoia, Turkwel, Malakisi',
    desc: 'Transboundary volcanic water tower intercepting moist westerly Congo-Lake Victoria air and feeding Lake Turkana and Lake Victoria.',
  },
  {
    id: 'cherangany',
    name: 'Cherangany Hills',
    shortName: 'CHERANGANY HILLS',
    coords: [35.45, 1.25],
    baseRadius: 23,
    peakElevationM: 3581,
    rivers: 'Kerio, Nzoia, Weiwei',
    desc: 'Ancient fault-block forest ridge bridging the Rift Valley escarpment and sustaining dryland pastoral basins to the north.',
  },
  {
    id: 'mau',
    name: 'Mau Forest Complex',
    shortName: 'MAU COMPLEX',
    coords: [35.58, -0.42],
    baseRadius: 34,
    peakElevationM: 3098,
    rivers: 'Mara, Sondu, Njoro, Ewaso Nyiro',
    desc: "East Africa's largest closed-canopy montane forest, generating massive transpiration and cloud-seeding aerosols that water western Kenya and the Mara.",
  },
  {
    id: 'aberdare',
    name: 'Aberdare Range (Nyandarua)',
    shortName: 'ABERDARE RANGE',
    coords: [36.68, -0.42],
    baseRadius: 27,
    peakElevationM: 3999,
    rivers: 'Tana, Athi, Malewa, Chania',
    desc: 'High-altitude cloud forest capturing southeast monsoon winds and supplying over 80% of Nairobi’s drinking water.',
  },
  {
    id: 'mtkenya',
    name: 'Mount Kenya Ecosystem',
    shortName: 'MOUNT KENYA',
    coords: [37.31, -0.15],
    baseRadius: 33,
    peakElevationM: 5199,
    rivers: 'Tana, Ewaso Ng’iro North',
    desc: 'Kenya’s highest peak; its montane bamboo and podocarpus belt condenses Indian Ocean moisture to power Tana hydropower and northern rivers.',
  },
];

// Ecological Vegetation & Land-Cover Biomes Metadata (for Interactive Inspector)
export const BIOME_INFO: Record<BiomeInfoData['id'], BiomeInfoData> = {
  montane: {
    id: 'montane',
    kicker: 'Closed-Canopy Montane & Sky-Island Forests',
    title: 'Highland Water Towers & Cloud Forests',
    desc: 'Dense indigenous canopies (Podocarpus, Croton, Bamboo, Olea) at 1,800–3,400m elevation. Each hectare releases millions of liters of water vapor and biogenic terpenes that nucleate raindrops and create the Biotic Pump vacuum.',
    metaLabel: 'Moisture Role:',
    metaValue: 'Primary Condensation Engine',
    coords: [36.4, -0.2],
  },
  savanna: {
    id: 'savanna',
    kicker: 'Semi-Humid Woodland & Savanna Mosaic',
    title: 'Central & Western Agro-Ecological Belt',
    desc: 'Combretum-Acacia woodlands and highland farm mosaics across the Rift Valley, Lake Victoria basin, and Ukambani. Relies directly on moisture recycled downwind from the Five Water Towers.',
    metaLabel: 'Moisture Role:',
    metaValue: 'Downwind Rain Relay',
    coords: [37.8, -1.6],
  },
  coastal: {
    id: 'coastal',
    kicker: 'Indian Ocean Moisture Gateway',
    title: 'Coastal Forest Belt & Mangrove Estuaries',
    desc: 'Stretching from Lamu’s mangrove creeks through Arabuko-Sokoke and the Lower Tana to Shimoni. Captures incoming Indian Ocean monsoon humidity first and stabilizes coastal rainfall.',
    metaLabel: 'Moisture Role:',
    metaValue: 'First Monsoon Landfall',
    coords: [39.9, -2.9],
  },
  arid: {
    id: 'arid',
    kicker: 'Northern & Northeastern Drylands',
    title: 'Acacia-Commiphora & Chalbi-Kaisut Scrub',
    desc: 'Hot, low-elevation arid plains where intense surface heat creates high-pressure thermal domes. When highland forests are cleared, this arid boundary expands southward into Laikipia, Samburu, and Kitui.',
    metaLabel: 'Climate Risk:',
    metaValue: 'Heat-Dome Expansion Zone',
    coords: [38.6, 2.3],
  },
  holocene: {
    id: 'holocene',
    kicker: '10,000 BP African Humid Period Biome',
    title: 'Holocene Green Turkana Savanna-Woodland',
    desc: 'During the African Humid Period, stronger orbital monsoons supported lush Sudanian savanna-woodlands, gallery forests, and hippo-rich wetlands across Northern Kenya.',
    metaLabel: 'Historical Era:',
    metaValue: '10,000 Years Before Present',
    coords: [36.2, 3.2],
  },
  corridor: {
    id: 'corridor',
    kicker: 'Active Restoration Intervention',
    title: 'Dryland Agroforestry & Greenbelt Bridge',
    desc: 'Drought-resilient native tree corridors (Melia volkensii, Acacia tortilis, Baobab) planted across Machakos, Kitui, Laikipia, and Samburu to cool surface soils and relay monsoon vapor inland.',
    metaLabel: 'Impact:',
    metaValue: 'Halts Desert Encroachment',
    coords: [37.9, -1.3],
  },
};

export const VEGETATION_POLYGONS = {
  aridCore: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [34.2, 4.4],
        [36.2, 4.5],
        [38.5, 3.7],
        [41.9, 4.0],
        [41.1, 1.0],
        [41.0, -0.8],
        [40.2, -1.6],
        [39.3, -1.2],
        [38.4, 0.2],
        [37.4, 1.1],
        [36.3, 1.8],
        [35.4, 2.2],
        [34.5, 2.8],
        [34.2, 4.4],
      ],
    ],
  },
  aridEncroach: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [35.0, 2.4],
        [36.5, 1.7],
        [37.6, 1.0],
        [38.6, 0.1],
        [39.5, -1.3],
        [40.3, -2.2],
        [39.4, -3.5],
        [38.2, -2.9],
        [37.5, -1.6],
        [36.7, -0.7],
        [36.0, 0.3],
        [35.2, 1.3],
        [35.0, 2.4],
      ],
    ],
  },
  coastalBelt: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [41.58, -1.67],
        [41.05, -2.18],
        [40.42, -2.55],
        [40.15, -3.18],
        [39.68, -4.02],
        [39.21, -4.67],
        [38.88, -4.22],
        [39.35, -3.55],
        [39.72, -2.85],
        [39.85, -1.95],
        [40.25, -1.85],
        [40.95, -1.78],
        [41.58, -1.67],
      ],
    ],
  },
  holoceneWoodland: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [34.1, 4.4],
        [36.5, 4.5],
        [39.2, 3.8],
        [41.8, 3.9],
        [41.0, 0.5],
        [39.8, -0.8],
        [38.0, 0.2],
        [36.2, 0.9],
        [34.8, 1.8],
        [34.1, 4.4],
      ],
    ],
  },
  holoceneRiparian: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [34.8, 4.5],
        [36.9, 4.4],
        [37.3, 2.5],
        [36.7, 1.4],
        [35.4, 1.7],
        [34.9, 3.1],
        [34.8, 4.5],
      ],
    ],
  },
  montaneClusters: [
    {
      id: 'mau-canopy',
      name: 'Mau Forest Complex',
      center: [35.58, -0.42] as LonLat,
      coords: [
        [35.12, -0.05],
        [35.75, 0.08],
        [36.05, -0.35],
        [35.88, -0.85],
        [35.32, -0.88],
        [35.08, -0.45],
        [35.12, -0.05],
      ] as LonLat[],
    },
    {
      id: 'mtkenya-canopy',
      name: 'Mount Kenya Ecosystem',
      center: [37.31, -0.15] as LonLat,
      coords: [
        [37.02, 0.18],
        [37.58, 0.14],
        [37.68, -0.25],
        [37.42, -0.52],
        [37.0, -0.38],
        [36.95, -0.05],
        [37.02, 0.18],
      ] as LonLat[],
    },
    {
      id: 'aberdare-canopy',
      name: 'Aberdare Range',
      center: [36.68, -0.42] as LonLat,
      coords: [
        [36.48, -0.05],
        [36.85, -0.12],
        [36.88, -0.68],
        [36.58, -0.85],
        [36.42, -0.45],
        [36.48, -0.05],
      ] as LonLat[],
    },
    {
      id: 'cherangany-canopy',
      name: 'Cherangany Hills',
      center: [35.45, 1.25] as LonLat,
      coords: [
        [35.22, 1.52],
        [35.68, 1.48],
        [35.72, 1.02],
        [35.3, 0.96],
        [35.18, 1.25],
        [35.22, 1.52],
      ] as LonLat[],
    },
    {
      id: 'elgon-canopy',
      name: 'Mount Elgon',
      center: [34.56, 1.13] as LonLat,
      coords: [
        [34.42, 1.35],
        [34.82, 1.32],
        [34.85, 0.95],
        [34.45, 0.92],
        [34.42, 1.35],
      ] as LonLat[],
    },
    {
      id: 'kakamega-canopy',
      name: 'Kakamega Rainforest',
      center: [34.88, 0.28] as LonLat,
      coords: [
        [34.72, 0.48],
        [35.05, 0.45],
        [35.02, 0.12],
        [34.74, 0.15],
        [34.72, 0.48],
      ] as LonLat[],
    },
    {
      id: 'mathews-sky-island',
      name: 'Mathews Range Sky Island',
      center: [37.32, 1.35] as LonLat,
      coords: [
        [37.12, 1.65],
        [37.52, 1.58],
        [37.48, 1.08],
        [37.15, 1.12],
        [37.12, 1.65],
      ] as LonLat[],
    },
    {
      id: 'marsabit-sky-island',
      name: 'Marsabit Sky Island',
      center: [37.98, 2.32] as LonLat,
      coords: [
        [37.78, 2.52],
        [38.18, 2.48],
        [38.12, 2.12],
        [37.8, 2.15],
        [37.78, 2.52],
      ] as LonLat[],
    },
    {
      id: 'chyulu-taita-canopy',
      name: 'Chyulu & Taita Hills',
      center: [38.15, -3.05] as LonLat,
      coords: [
        [37.75, -2.55],
        [38.45, -3.15],
        [38.35, -3.55],
        [37.85, -3.25],
        [37.65, -2.75],
        [37.75, -2.55],
      ] as LonLat[],
    },
  ] satisfies MontaneClusterData[],
};

export const GEO_FEATURES = {
  lakeTurkana: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [35.92, 4.48],
        [36.22, 4.45],
        [36.32, 3.92],
        [36.42, 3.35],
        [36.65, 2.85],
        [36.68, 2.42],
        [36.52, 2.38],
        [36.28, 2.75],
        [36.05, 3.35],
        [35.88, 3.95],
        [35.92, 4.48],
      ],
    ],
  },
  megaLakeTurkana: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [35.55, 4.78],
        [36.55, 4.72],
        [36.85, 3.85],
        [37.15, 3.05],
        [37.05, 2.25],
        [36.45, 2.05],
        [35.85, 2.55],
        [35.48, 3.45],
        [35.38, 4.25],
        [35.55, 4.78],
      ],
    ],
  },
  nileOverflow: {
    type: 'LineString' as const,
    coordinates: [
      [35.62, 4.55],
      [35.05, 4.85],
      [34.35, 5.25],
      [33.55, 5.75],
      [32.75, 6.25],
    ] as LonLat[],
  } satisfies LineString,
  lakeVictoriaKenya: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [33.92, 0.12],
        [34.12, -0.08],
        [34.48, -0.15],
        [34.76, -0.12],
        [34.62, -0.28],
        [34.28, -0.38],
        [34.08, -0.68],
        [33.92, -1.04],
        [33.25, -0.85],
        [33.15, -0.15],
        [33.92, 0.12],
      ],
    ],
  },
  riftValleyAxis: {
    type: 'LineString' as const,
    coordinates: [
      [36.15, 3.65],
      [36.05, 2.45],
      [36.08, 1.25],
      [36.07, -0.25],
      [36.35, -1.15],
      [36.08, -2.05],
    ] as LonLat[],
  } satisfies LineString,
  rivers: [
    {
      id: 'tana',
      label: 'Tana River',
      labelPos: [39.15, -0.45] as LonLat,
      coords: [
        [37.32, -0.22],
        [37.85, -0.48],
        [38.45, -0.35],
        [39.15, -0.15],
        [39.68, -0.55],
        [39.95, -1.35],
        [40.15, -2.15],
        [40.52, -2.53],
      ] as LonLat[],
    },
    {
      id: 'ewaso',
      label: "Ewaso Ng'iro",
      labelPos: [38.15, 0.85] as LonLat,
      coords: [
        [36.75, -0.12],
        [37.15, 0.35],
        [37.65, 0.62],
        [38.35, 0.72],
        [39.05, 0.68],
        [39.65, 0.55],
      ] as LonLat[],
    },
    {
      id: 'athi',
      label: 'Athi–Galana',
      labelPos: [38.35, -2.35] as LonLat,
      coords: [
        [36.72, -0.95],
        [37.15, -1.35],
        [37.75, -1.85],
        [38.35, -2.45],
        [39.15, -2.95],
        [40.13, -3.17],
      ] as LonLat[],
    },
    {
      id: 'mara',
      label: 'Mara River',
      labelPos: [34.88, -1.25] as LonLat,
      coords: [
        [35.55, -0.55],
        [35.32, -0.95],
        [35.02, -1.35],
        [34.65, -1.55],
        [34.05, -1.52],
      ] as LonLat[],
    },
  ] satisfies RiverData[],
  corridors: {
    north: [
      [36.75, 0.05],
      [37.05, 0.45],
      [37.35, 0.95],
      [37.65, 1.45],
      [37.95, 2.05],
    ] as LonLat[],
    south: [
      [39.85, -3.25],
      [39.05, -2.65],
      [38.25, -2.05],
      [37.65, -1.55],
      [37.15, -1.15],
    ] as LonLat[],
  },
  heatDomes: [
    { coords: [38.35, 2.45] as LonLat, r: 1.55 },
    { coords: [39.55, 0.45] as LonLat, r: 1.42 },
    { coords: [38.45, -2.25] as LonLat, r: 1.28 },
  ] satisfies HeatDomeData[],
  cities: [
    { name: 'Nairobi', coords: [36.82, -1.29] as LonLat, highlight: true },
    { name: 'Mombasa', coords: [39.66, -4.04] as LonLat, highlight: true },
    { name: 'Kisumu', coords: [34.76, -0.09] as LonLat, highlight: false },
    { name: 'Lodwar', coords: [35.6, 3.12] as LonLat, highlight: false },
    { name: 'Garissa', coords: [39.64, -0.45] as LonLat, highlight: false },
    { name: 'Mandera', coords: [41.85, 3.93] as LonLat, highlight: false },
  ] satisfies CityData[],
};

// Analytical topographic elevation model for Kenya in Three.js world units (Y axis).
//Sculpts the Five Water Towers into highland massifs, carves the Great Rift Valley trough,
//and slopes coastal plains gently toward the Indian Ocean on the east.
function gaussianPeak(
  lon: number,
  lat: number,
  cLon: number,
  cLat: number,
  radiusLon: number,
  radiusLat: number,
  amp: number
): number {
  const dx = (lon - cLon) / radiusLon;
  const dy = (lat - cLat) / radiusLat;
  return amp * Math.exp(-(dx * dx + dy * dy));
}

function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  return Math.hypot(px - cx, py - cy);
}

export function getKenyaElevationLonLat(lon: number, lat: number): number {
  // Base continental shelf elevation sloping up from the Indian Ocean coast toward central highlands
  const coastLon = 40.3 + (lat + 2.5) * 0.25;
  const coastFactor = Math.max(0, Math.min(1, (coastLon - lon) / 4.2));
  let h = 0.08 + coastFactor * 0.28;

  // Northern arid plains remain lower elevation
  if (lat > 1.2) {
    const northDrop = Math.min(1, (lat - 1.2) / 2.6);
    h -= northDrop * 0.12;
  }

  // Central & Western Highland Plateau
  h += gaussianPeak(lon, lat, 36.1, -0.1, 2.2, 1.8, 0.42);

  // Five Water Towers Massifs
  h += gaussianPeak(lon, lat, 37.31, -0.15, 0.42, 0.4, 1.38); // Mount Kenya
  h += gaussianPeak(lon, lat, 36.68, -0.42, 0.34, 0.45, 0.96); // Aberdare Range
  h += gaussianPeak(lon, lat, 35.58, -0.42, 0.56, 0.48, 0.88); // Mau Complex
  h += gaussianPeak(lon, lat, 35.45, 1.25, 0.36, 0.42, 0.78); // Cherangany Hills
  h += gaussianPeak(lon, lat, 34.56, 1.13, 0.36, 0.34, 0.95); // Mount Elgon

  // Secondary Sky Islands & Coastal Hills (Marsabit, Mathews, Chyulu/Taita)
  h += gaussianPeak(lon, lat, 37.98, 2.32, 0.32, 0.28, 0.44); // Marsabit
  h += gaussianPeak(lon, lat, 37.32, 1.35, 0.28, 0.36, 0.48); // Mathews Range
  h += gaussianPeak(lon, lat, 38.15, -3.05, 0.44, 0.42, 0.38); // Chyulu / Taita

  // Great Rift Valley geological trough cutting north-south
  const axis = GEO_FEATURES.riftValleyAxis.coordinates;
  let minDist = 999;
  for (let i = 0; i < axis.length - 1; i++) {
    const d = pointToSegmentDist(
      lon,
      lat,
      axis[i][0],
      axis[i][1],
      axis[i + 1][0],
      axis[i + 1][1]
    );
    if (d < minDist) minDist = d;
  }
  const riftCarve = 0.52 * Math.exp(-(minDist * minDist) / (0.28 * 0.28));
  h -= riftCarve;

  // Lake Victoria & Lake Turkana basin depressions
  h -= gaussianPeak(lon, lat, 36.25, 3.45, 0.48, 0.95, 0.24);
  h -= gaussianPeak(lon, lat, 34.15, -0.35, 0.55, 0.48, 0.2);

  // Subtle deterministic organic micro-relief
  const ridge =
    Math.sin(lon * 4.7 + lat * 3.1) * 0.028 +
    Math.cos(lon * 8.3 - lat * 6.5) * 0.014;

  return Math.max(0.05, h + ridge);
}

export function getKenyaElevationXZ(x: number, z: number): number {
  const [lon, lat] = unprojectXZ(x, z);
  return getKenyaElevationLonLat(lon, lat);
}

// Point-in-polygon helper for [lon, lat]
export function isPointInPolygon(point: LonLat, ring: LonLat[]): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
