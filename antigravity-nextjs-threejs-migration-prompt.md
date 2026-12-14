# Objective

Migrate the existing single-file HTML/D3/Canvas climate advocacy prototype (`kenya-rain-engine.html`, representing **Kenya’s Rain Engine: Forests, Winds & The Biotic Pump**) into a production-grade, high-performance **Next.js (App Router) + TypeScript + Tailwind CSS + Three.js (`@react-three/fiber` & `@react-three/drei`) + Framer Motion** web application.

Elevate the flat 2D cartography and 2D particle lines into a **tactile, cinematic 3D topographic relief map of Kenya** with smooth camera choreography, volumetric wind streamlines, dynamic vegetation shaders, condensation cloud plumes, and polished scrollytelling transitions—while keeping mobile performance smooth (60fps) and preserving every piece of scientific copy and activist tooling.

---

## 1. Tech Stack & Architecture

Initialize a Next.js 15+ (App Router, TypeScript) project with:

- **3D Engine:** `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing` (subtle bloom on rain condensation & glowing river networks).
- **Cartography & Geometry:** `d3-geo`, `topojson-client`, `@types/d3-geo`, `@types/topojson-client` (used to extrude Kenya's true national boundary, neighboring borders, Rift Valley depression, and Water Tower highland topography into 3D meshes).
- **UI & Scroll Animations:** `framer-motion` (for editorial scrollytelling reveals, smooth numeric telemetry counters, and interactive drawer/HUD transitions) + `lucide-react` icons.
- **State Management:** `zustand` (clean reactive store bridging the HTML UI controls, scrollytelling triggers, and the 60fps Three.js `useFrame` render loop without triggering React re-renders per frame).

### Directory Structure

```text
src/
├── app/
│   ├── layout.tsx              # Fraunces, Plus Jakarta Sans, JetBrains Mono fonts + SEO metadata
│   ├── page.tsx                # Main scrollytelling & interactive simulator experience
│   └── globals.css             # Custom editorial palette & range slider styling
├── components/
│   ├── scene/
│   │   ├── KenyaSceneCanvas.tsx    # R3F <Canvas> wrapper with CameraControls, Lighting & Environment
│   │   ├── KenyaTerrainMesh.tsx    # Extruded 3D relief map of Kenya + Great Rift Valley + Indian Ocean plane
│   │   ├── VegetationBiomes3D.tsx  # Instanced 3D canopy clusters & dynamic desert-scrub shader transition
│   │   ├── HydrologyLayer3D.tsx    # Glowing Tana, Athi-Galana, Ewaso Ng'iro, Mara rivers + Lake Turkana / Mega-Turkana
│   │   ├── BioticPumpParticles.tsx # Custom GPU / InstancedMesh 3D wind ribbons, moisture color shift & rain streaks
│   │   ├── WaterTowerMarkers.tsx   # Interactive 3D beacons for Mau, Mt. Kenya, Aberdares, Cherangany, Mt. Elgon
│   │   └── HeatDomeEffect3D.tsx    # Shimmering amber thermal domes when forest cover drops < 55%
│   ├── simulator/
│   │   ├── SimulatorHUD.tsx        # Era switcher (Modern vs 10,000 BP Green Turkana), Season toggle, Biome toggle
│   │   ├── ControlDeck.tsx         # Canopy Cover slider, Presets, Dryland Agroforestry Corridor switch
│   │   ├── TelemetryPanel.tsx      # Animated inland reach (km), rain recycling (%), river flow & WhatsApp/X share card
│   │   └── InspectorPopover.tsx    # Contextual detail card when clicking any Water Tower or Vegetation Biome
│   └── sections/
│       ├── HeroSection.tsx
│       ├── GreenTurkanaChapter.tsx # Chapter 01: 10,000 BP African Humid Period warning
│       ├── RainEngineChapter.tsx   # Chapter 02: 3-step Canopy Pump -> Cloud Seeds -> Low-Pressure Vacuum
│       ├── TippingPointChapter.tsx # Chapter 03: Interactive Intact Canopy vs. Cleared Land comparison
│       └── ActivistToolkit.tsx     # Chapter 04: 1-click copy quotes & native Kenyan tree rehabilitation pillars
├── data/
│   ├── kenyaGeography.ts       # High-precision GeoJSON coordinates, Water Towers, Rivers, Cities, Biomes
│   └── scientificCopy.ts       # All narrative text, activist quotes, and dynamic threshold messages
└── store/
    └── useSimulationStore.ts   # Zustand store: cover (5-100), corridor, season ('long'|'short'), era ('modern'|'turkana'), selectedFeature
```

2. 3D Map & Visual Polish Specifications
   A. Elevated Topographic Relief (KenyaTerrainMesh.tsx)
   True Geographic Extrusion: Project Kenya's GeoJSON coordinates ([lon, lat]) using d3.geoMercator() centered at [37.8, 0.4] into 3D world space (X, Z plane, Y as elevation).

Heightmap Displacement: Displace the terrain mesh vertices in Y so that:

The Five Water Towers (Mt. Kenya, Aberdares, Mau Complex, Cherangany Hills, Mt. Elgon) rise into sculpted emerald highland massifs.

The Great Rift Valley forms a visible north–south geological trough running through Lake Turkana, Naivasha, and Magadi.

Coastal plains slope gently down into a stylized, subtly animated Indian Ocean water shader plane on the east.

Neighboring Context: Render low-profile, muted slate outlines for Uganda, Tanzania, Ethiopia, Somalia, and South Sudan so Kenya stands out cleanly as the hero subject.

B. Dynamic Vegetation & Desertification Shaders (VegetationBiomes3D.tsx)
Instanced Highland Canopies: Populate the Five Water Towers, Kakamega Forest, and northern Sky Islands (Marsabit, Mathews Range) with instanced low-poly stylized tree canopies (THREE.InstancedMesh). Dragging the Water Tower Canopy Cover slider smoothly scales and populates/depopulates tree instances in real time.

Desert Encroachment Blending: Blend the terrain surface material between lush savanna-olive (#4D7C0F) and parched northern arid ochre (#B45309 / #D97706). When forest cover drops below 55%, the northern arid scrub zone visibly creeps southward into Laikipia, Samburu, and Kitui—unless the Dryland Agroforestry Corridor toggle is activated, which illuminates a woven emerald-and-gold tree belt across Machakos, Kitui, Laikipia, and Samburu.

10,000 BP "Green Turkana" Era Transformation: Switching to 10,000 Yrs Ago smoothly animates:

Northern Kenya's arid plains transforming into lush Holocene savanna-woodland.

Lake Turkana rising and expanding into Mega-Lake Turkana, complete with an animated Sobat–Nile overflow river channel connecting northwest toward the Nile basin.

C. Volumetric 3D Wind Streamlines & Condensation (BioticPumpParticles.tsx)
3D Ribbon Trails: Upgrade the 2D canvas particles into 450+ smooth 3D wind ribbons flowing off the Indian Ocean (SE Monsoon during Long Rains Mar–May; NE Monsoon during Short Rains Oct–Dec).

Atmospheric Physics in useFrame:

Biotic Pump Pull: High forest cover creates a low-pressure vector field that curves ocean streamlines inland toward the elevated Water Towers and accelerates vertical uplift (+Y) over the canopies.

Moisture Color Transition: Ribbons enter from the ocean in luminous cyan (#38BDF8), shift to emerald-mint (#34D399) as they absorb transpired vapor and biogenic cloud seeds over forests, and spawn falling 3D rain streaks + soft volumetric cloud puffs above the highlands.

Heat Dome Deflection: At low forest cover, amber thermal domes (HeatDomeEffect3D.tsx) rise over bare plains, drying ribbons to amber (#FBBF24) and physically deflecting wind currents away from the interior.

D. Camera Choreography & Polish
Smooth Camera Presets (CameraControls / damped lerp):

Default overview: Angled 3/4 isometric view showcasing the Indian Ocean coast, highland Water Towers, and northern plains together.

Clicking a Water Tower or Biome smoothly glides the camera focus toward that region while opening the InspectorPopover.

Switching to 10,000 Yrs Ago (Green Turkana) subtly tilts the camera northward to highlight Mega-Lake Turkana and the Nile overflow channel.

Micro-Interactions & Typography:

Keep the warm editorial palette (#FBF9F5 savanna background, #0B2822 deep canopy green, #1F7A5A leaf green, #C85A32 terracotta warning) paired with Fraunces serif display headings and JetBrains Mono telemetry readouts.

Animate telemetry numbers (Inland Reach km, Rain Recycling %) smoothly on slider changes and preserve the 1-click Copy Scenario Card for WhatsApp / X and Activist Quote clipboard actions with non-blocking toast notifications.

3. Execution Steps for Antigravity
   Scaffold the Next.js + TypeScript + Tailwind project and install three, @types/three, @react-three/fiber, @react-three/drei, d3-geo, topojson-client, framer-motion, zustand, and lucide-react.

Port all geographic coordinates, Water Tower metadata, river polylines, and scientific copy from kenya-rain-engine.html into src/data/.

Build the Zustand simulation store (useSimulationStore.ts) and the 3D R3F scene components (KenyaTerrainMesh, VegetationBiomes3D, HydrologyLayer3D, BioticPumpParticles, WaterTowerMarkers).

Build the responsive HUD controls, telemetry gauges, and the four editorial scrollytelling chapters (GreenTurkanaChapter, RainEngineChapter, TippingPointChapter, ActivistToolkit).

Verify responsive layout on mobile and desktop viewports, ensure zero TypeScript or hydration errors, and optimize InstancedMesh / geometry disposal for smooth 60fps rendering.
