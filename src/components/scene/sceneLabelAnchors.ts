import {
  GEO_FEATURES,
  WATER_TOWERS,
  getKenyaElevationXZ,
  projectLonLat,
} from '@/data/kenyaGeography';

export interface SceneLabelAnchor {
  id: string;
  position: [number, number, number];
  distanceFactor: number;
}

let cached: SceneLabelAnchor[] | null = null;

/** World-space anchor points for every floating DOM label in the scene. */
export function getSceneLabelAnchors(): SceneLabelAnchor[] {
  if (cached) return cached;

  const anchors: SceneLabelAnchor[] = [];

  for (const tw of WATER_TOWERS) {
    const [x, z] = projectLonLat(tw.coords);
    const y = getKenyaElevationXZ(x, z);
    anchors.push({ id: `tower:${tw.id}`, position: [x, y + 0.62, z], distanceFactor: 15 });
  }

  for (const city of GEO_FEATURES.cities) {
    const [x, z] = projectLonLat(city.coords);
    const y = getKenyaElevationXZ(x, z) + 0.03;
    anchors.push({ id: `city:${city.name}`, position: [x, y + 0.16, z], distanceFactor: 18 });
  }

  const [ltX, ltZ] = projectLonLat([36.35, 3.45]);
  const [lvX, lvZ] = projectLonLat([33.7, -0.5]);
  const [ioX, ioZ] = projectLonLat([41.8, -3.4]);
  const [nileX, nileZ] = projectLonLat([34.35, 5.35]);

  anchors.push(
    { id: 'landmark:turkana', position: [ltX, 0.18, ltZ], distanceFactor: 20 },
    { id: 'landmark:victoria', position: [lvX, 0.18, lvZ], distanceFactor: 20 },
    { id: 'landmark:ocean', position: [ioX, 0.14, ioZ], distanceFactor: 22 },
    { id: 'landmark:nile', position: [nileX, 0.25, nileZ], distanceFactor: 18 },
  );

  cached = anchors;
  return anchors;
}
