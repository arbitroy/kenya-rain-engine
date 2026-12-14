export type EraMode = 'modern' | 'turkana';
export type SeasonMode = 'long' | 'short';

export interface SimulationStatusContent {
  eraBadge: string;
  statusPill: string;
  tone: 'turkana' | 'critical' | 'fragile' | 'restored';
  feedbackText: string;
  reachKm: number;
  reachDisplay: string;
  recyclingPct: number;
  riversLabel: string;
  snapshotQuote: string;
}

export function getSimulationTelemetry(
  cover: number,
  corridor: boolean,
  era: EraMode
): SimulationStatusContent {
  const isTurkana = era === 'turkana';
  const effectiveCover = isTurkana
    ? 95
    : Math.min(100, cover + (corridor ? 12 : 0));

  if (isTurkana) {
    return {
      eraBadge: '10,000 BP • AFRICAN HUMID PERIOD',
      statusPill: 'ANCIENT GREEN TURKANA',
      tone: 'turkana',
      feedbackText:
        'Strong orbital monsoons once pushed humid ocean winds all the way across Northern Kenya, sustaining savanna woodlands and swelling Lake Turkana 100 meters higher into the Nile basin.',
      reachKm: 650,
      reachDisplay: '650+ km',
      recyclingPct: 52,
      riversLabel: 'Overflowing',
      snapshotQuote:
        '"10,000 years ago, Green Turkana overflowed into the Nile until shifting winds cut off northern rain. Today, protecting Kenya’s Water Towers keeps our modern monsoon pump alive."',
    };
  }

  const reachKm = Math.round(115 + effectiveCover * 3.7);
  const recyclingPct = Math.round(8 + effectiveCover * 0.42);

  if (effectiveCover < 30) {
    return {
      eraBadge: 'MODERN ERA • MONSOON RELAY',
      statusPill: 'CRITICAL DEGRADATION',
      tone: 'critical',
      feedbackText:
        'Heat domes dominate the highlands and arid scrub pushes southward. Ocean moisture stalls near the coast, river basins suffer severe dry-ups, and desertification expands.',
      reachKm,
      reachDisplay: `${reachKm} km`,
      recyclingPct,
      riversLabel: 'Severe Dry-Up',
      snapshotQuote: `"At ${cover}% Water Tower cover, heat domes block Indian Ocean rain clouds and arid scrub pushes south. Restoring Kenya's highland forests is urgent water security."`,
    };
  }

  if (effectiveCover < 70) {
    return {
      eraBadge: 'MODERN ERA • MONSOON RELAY',
      statusPill: 'FRAGILE BASELINE',
      tone: 'fragile',
      feedbackText:
        'Partial moisture recycling continues, but erratic rains and prolonged dry spells threaten agriculture, wildlife corridors, and hydropower reservoirs.',
      reachKm,
      reachDisplay: `${reachKm} km`,
      recyclingPct,
      riversLabel: 'Seasonal',
      snapshotQuote: `"At ${cover}% Water Tower cover, Kenya's Biotic Pump pulls monsoon moisture ~${reachKm} km inland—but restoring native canopies is essential to stabilize our rains."`,
    };
  }

  return {
    eraBadge: 'MODERN ERA • MONSOON RELAY',
    statusPill: 'RESTORED BIOTIC PUMP',
    tone: 'restored',
    feedbackText:
      'Strong low-pressure condensation pulls monsoon winds deep inland. Downwind rainfall stabilizes, groundwater tables rise, and perennial rivers flow year-round.',
    reachKm,
    reachDisplay: `${reachKm} km`,
    recyclingPct,
    riversLabel: 'Perennial',
    snapshotQuote: `"Restoring Kenya's Water Towers to ${cover}% canopy cover pulls Indian Ocean moisture ${reachKm} km inland and recycles ${recyclingPct}% of our rain!"`,
  };
}

export const HERO_COPY = {
  eyebrow: 'Atmospheric Ecology & Land Rehabilitation',
  headlineLead: 'Trees Don’t Just Need Rain.',
  headlineAccent: 'They Pull It Inland.',
  subtitle:
    'Discover how Kenya’s highland forests act as a living atmospheric engine—condensing Indian Ocean monsoon winds into inland rainfall—and what happens to our rivers, farms, and drylands when we cut them down.',
  primaryCta: 'Explore the Wind & Forest Simulator',
  secondaryCta: 'Why Northern Kenya Dried Up',
  cards: [
    {
      kicker: 'Single Mature Tree',
      metric: '~400 L',
      desc: 'Water vapor exhaled skyward daily via leaf stomata.',
      footer: 'Vertical River Effect',
    },
    {
      kicker: 'Five Water Towers',
      metric: '75%+',
      desc: 'Of Kenya’s renewable surface water originates in highland forests.',
      footer: 'Mau • Mt. Kenya • Aberdares',
    },
  ],
  historicalWarning: {
    kicker: 'Historical Warning • ~10,000 Yrs Ago',
    lead: 'Lake Turkana once stood',
    highlight: '100m higher',
    tail: 'and overflowed into the Nile—until shifting monsoon winds cut off northern moisture.',
  },
};

export const GREEN_TURKANA_COPY = {
  kicker: 'Chapter 01 • 10,000 Years Ago',
  title: 'Kenya Was Once Green From Coast to Border. Then the Winds Shifted.',
  p1Before:
    'Long before modern cities or chainsaws, Northern Kenya was a landscape of vast lakes, savanna woodlands, and flowing rivers. During the ',
  p1Strong1: 'African Humid Period',
  p1Mid: ', Lake Turkana sat nearly ',
  p1Strong2: '100 meters higher',
  p1After:
    ' than it does today, overflowing across the plains into the Sobat and Nile river systems.',
  p2: 'Northern Kenya did not turn arid because people cut down trees—it dried out over millennia as gradual shifts in Earth’s orbit weakened the monsoon winds that carried ocean moisture inland. When the winds stopped delivering rain, the vegetation collapsed, and the desert locked in.',
  cta: 'View Green Turkana on the Map Above',
  calloutBadge: 'Why This History Matters Today',
  quote:
    '“Ancient Turkana proves that Kenya’s climate is not permanent. Once a landscape loses its moisture cycle, desert heat creates a high-pressure barrier that pushes rain clouds away.”',
  calloutBody:
    'Today, we are triggering that same atmospheric cutoff ourselves—not over thousands of years through planetary orbit, but in a single generation by stripping our highland Water Towers.',
  holoceneLabel: 'Holocene Shift',
  holoceneDesc: "Driven by Earth's orbital wobble over ~5,000 years",
  modernLabel: 'Modern Threat',
  modernDesc: 'Driven by highland deforestation in under 50 years',
};

export const RAIN_ENGINE_COPY = {
  kicker: 'Chapter 02 • How The System Works',
  title: 'From the Indian Ocean to the Water Towers',
  subtitle:
    'Every year, the Southeast and Northeast Monsoons carry trillions of liters of water vapor off the Indian Ocean toward East Africa. But ocean wind alone is not enough to water the interior—Kenya relies on a three-step biological engine to turn ocean air into inland rain:',
  steps: [
    {
      num: '01',
      tag: 'Evapotranspiration',
      title: 'The Canopy Pump',
      body: 'A single mature indigenous tree draws hundreds of liters of groundwater through deep roots and exhales it into the sky as water vapor. Across intact forests like the Mau Complex and Mount Kenya, millions of trees act like a giant invisible river flowing upward into the atmosphere.',
      formula: 'Roots → Stomata → Atmospheric Vapor',
      accent: 'leaf' as const,
    },
    {
      num: '02',
      tag: 'Biogenic Aerosols',
      title: 'Microscopic Cloud Seeds',
      body: 'Raindrops cannot form out of pure water vapor; they need a physical speck to cling to. Healthy forests release organic compounds—terpenes, pollen, and harmless fungal spores—that rise into the clouds and act as natural “cloud seeds,” helping moisture condense into heavy rain rather than drifting away as dry haze.',
      formula: 'Terpenes + Spores → Droplet Nucleation',
      accent: 'monsoon' as const,
    },
    {
      num: '03',
      tag: 'The Biotic Pump',
      title: 'The Low-Pressure Vacuum',
      body: 'When massive amounts of water vapor condense into clouds above a dense forest, air volume contracts and atmospheric pressure drops. That sudden drop creates a gentle vacuum that actively pulls fresh, moisture-laden monsoon air further inland from the Indian Ocean.',
      formula: 'Condensation Drop → Inland Monsoon Pull',
      accent: 'canopy' as const,
    },
  ],
};

export const TIPPING_POINT_COPY = {
  kicker: 'Chapter 03 • The Tipping Point',
  title: 'Bare Land Doesn’t Just Lose Trees—It Pushes Rain Away.',
  intact: {
    badge: 'HEALTHY CYCLE',
    label: 'Intact Forest Canopy',
    title: 'Cool Air, Recycled Clouds & Perennial Rivers',
    items: [
      {
        heading: 'Cooler Surface Temperature:',
        body: 'Dense shade keeps ground temperatures low, allowing moist ocean air to rise smoothly and condense into rain.',
      },
      {
        heading: 'Inland Moisture Recycling:',
        body: 'Up to half of inland rainfall is recycled forest moisture passed westward across the Rift Valley and Lake Victoria basin.',
      },
      {
        heading: 'The Highland Sponge Effect:',
        body: "Deep root networks trap heavy downpours, releasing clean water steadily into the Tana, Mara, Ewaso Ng'iro, and Athi rivers during dry months.",
      },
    ],
  },
  cleared: {
    badge: 'BROKEN CYCLE',
    label: 'Cleared & Degraded Land',
    title: 'Heat Domes, Cloud Evaporation & Flash Floods',
    items: [
      {
        heading: 'The Heat Dome Barrier:',
        body: 'Bare soil bakes under the equatorial sun, creating rising columns of hot, dry air that evaporate approaching clouds before rain can reach the ground.',
      },
      {
        heading: 'Downwind Moisture Cutoff:',
        body: 'Without transpiration and condensation over the highlands, the low-pressure pull weakens, starving downwind counties of reliable rain.',
      },
      {
        heading: 'Flood-to-Drought Whiplash:',
        body: 'When rare storms hit bare slopes, water rushes off in destructive flash floods instead of recharging groundwater—leaving rivers dry weeks later.',
      },
    ],
  },
};

export const ACTIVIST_TOOLKIT_COPY = {
  kicker: 'Chapter 04 • Grassroots Advocacy',
  title: 'The Activist Toolkit: Take the Science to the Ground',
  subtitle:
    'Protecting Kenya’s forests is not just about saving wildlife or scenery—it is about defending our national water infrastructure. Tap any quote below to copy it for community barazas, school clubs, or social campaigns.',
  quotes: [
    {
      id: '01',
      label: 'SOUND-BITE 01 • DOWNWIND IMPACT',
      tone: 'leaf' as const,
      text: "“Cutting down a highland forest doesn't just clear land—it turns off the atmospheric pump that brings rain to farms 200 kilometers away.”",
    },
    {
      id: '02',
      label: 'SOUND-BITE 02 • HISTORICAL LESSON',
      tone: 'terracotta' as const,
      text: '“Northern Kenya dried up when ancient monsoon winds shifted. If we strip the Mau and Mount Kenya, we are shutting off our own monsoon tap.”',
    },
    {
      id: '03',
      label: 'SOUND-BITE 03 • INFRASTRUCTURE FRAMING',
      tone: 'monsoon' as const,
      text: "“Planting indigenous trees isn't charity for nature. It is critical national infrastructure for rain.”",
    },
    {
      id: '04',
      label: 'SOUND-BITE 04 • BIOTIC PUMP',
      tone: 'leaf' as const,
      text: '“A tree is a vertical river: it pulls water from the earth, seeds the clouds, and calls the ocean winds inland.”',
    },
  ],
  pillars: [
    {
      action: 'Action 01',
      tone: 'emerald' as const,
      title: 'Guard the Five Water Towers',
      body: 'Back Community Forest Associations (CFAs) and perimeter protection around the Mau Complex, Mt. Kenya, Aberdares, Cherangany Hills, and Mt. Elgon—where condensation pressure is strongest.',
    },
    {
      action: 'Action 02',
      tone: 'amber' as const,
      title: 'Plant Indigenous, Not Thirsty Exotics',
      body: 'Fast-growing eucalyptus drains riparian groundwater without building healthy cloud-seeding ecology. Prioritize native species like Croton megalocarpus, Prunus africana, Podocarpus, and Olea europaea.',
    },
    {
      action: 'Action 03',
      tone: 'sky' as const,
      title: 'Weave Dryland Agroforestry Corridors',
      body: 'Integrate drought-hardy native trees like Melia volkensii (Mukau) and native Acacia across farms in Machakos, Kitui, Laikipia, and Samburu to relay moisture inland.',
    },
  ],
};
