# Kenya’s Rain Engine: Forests, Winds & The Biotic Pump

> **“Trees don’t just need rain. They pull it inland.”**

An interactive climate-literacy web application and advocacy simulator illustrating how Kenya’s highland forests act as a living atmospheric engine—condensing Indian Ocean monsoon winds into inland rainfall—and what happens to our rivers, farms, and drylands when those canopies are stripped away.

---

## 🌍 Why This Project Exists

Many public conversations treat tree planting solely as aesthetic conservation or carbon accounting. In East Africa, **forests are hydrological infrastructure**:

1. **The Historical Warning (10,000 BP Green Turkana):** During the African Humid Period, Northern Kenya was a landscape of savanna woodlands and overflowing lakes—Lake Turkana stood nearly 100 meters higher and drained into the Nile basin. It dried out over millennia when gradual orbital shifts weakened the monsoon winds.
2. **The Modern Emergency:** Today, deforestation across Kenya’s **Five Water Towers** (*Mau Forest Complex, Mount Kenya, the Aberdares, Cherangany Hills, and Mount Elgon*) threatens to trigger that same inland moisture cutoff within a single human generation.

This platform is designed for two audiences:
- **The General Public & Students:** To build an intuitive, visual understanding of how wind currents, topography, and forest canopies interact.
- **Grassroots Activists, CFAs & Policymakers:** To provide a persuasive visual tool and shareable campaign snapshots for defending indigenous forests and dryland restoration corridors.

---

## ✨ Key Features

- **Interactive Atmospheric & Biotic Pump Simulator:**
  - **Water Tower Canopy Cover Slider (`5% – 100%`):** Adjust forest restoration across Kenya’s Five Water Towers and observe real-time shifts in low-pressure condensation pull, inland moisture penetration (`km`), rainfall recycling (`%`), and river flow stability.
  - **Dryland Agroforestry Corridor Toggle:** Model how native tree-planting belts across *Machakos, Kitui, Laikipia, and Samburu* cool surface soils and relay ocean moisture inland while halting southward desert encroachment.
  - **Monsoon Wind Regime Switcher:** Toggle between the **Long Rains (March–May • Southeast Monsoon)** and **Short Rains (October–December • Northeast Monsoon)**.
  - **10,000 BP "Green Turkana" Era Mode:** Jump back to the African Humid Period to visualize Holocene savanna-woodlands and Mega-Lake Turkana overflowing into the Sobat–Nile river system.
- **Cartographic Vegetation & Ecological Biomes Map:**
  - Powered by **D3-geo (`d3.geoMercator`)** with embedded high-precision GeoJSON boundaries and Natural Earth TopoJSON support.
  - Interactive inspector cards for every Water Tower and ecological biome (*Montane Closed Canopy, Savanna-Woodland Mosaic, Coastal & Mangrove Belt, and Arid Acacia-Commiphora Scrub*).
- **Activist Toolkit & Campaign Snapshot Generator:**
  - Generates dynamic, stat-backed scenario cards ready for 1-click sharing on WhatsApp and X.
  - Curated grassroots talking points and native Kenyan tree rehabilitation guidelines (*Croton megalocarpus, Prunus africana, Podocarpus, Olea europaea, Melia volkensii*).

---

## 🔬 Scientific Foundations & Framing

- **Evapotranspiration & Biogenic Cloud Seeds:** Mature indigenous trees transpire hundreds of liters of water vapor daily while releasing volatile organic compounds (terpenes, pollen, fungal spores) that act as cloud condensation nuclei.
- **The Biotic Pump Hypothesis (Makarieva & Gorshkov):** Rapid condensation above dense forest canopies reduces local atmospheric pressure, creating a gentle vacuum that helps draw moisture-laden oceanic monsoon air deeper inland rather than letting it stall at the coast.
- **Thermal Heat Domes:** When highland and semi-arid canopies are cleared, bare soil bakes under the equatorial sun, generating rising columns of hot, dry air that evaporate approaching clouds and deflect moist winds.

*(Note: Current simulation physics use conceptual atmospheric rules designed for visual clarity. Future versions will integrate historical gridded datasets such as CHIRPS rainfall, ERA5 wind vectors, and Global Forest Watch canopy loss.)*

---

## 🚀 Getting Started

### Running the Lightweight Prototype (`kenya-rain-engine.html`)
The current prototype is completely self-contained with zero build steps required:

1. Clone or download the repository.
2. Open `kenya-rain-engine.html` directly in any modern browser (Chrome, Firefox, Safari, Edge), or serve it locally:
   ```bash
   npx serve .
   ```

### Roadmap: Next.js + Three.js 3D Relief Edition
The next phase migrates this prototype into a full-stack **Next.js (App Router) + TypeScript + React Three Fiber (`Three.js`)** application featuring:
- Extruded 3D topographic relief of Kenya, the Great Rift Valley, and highland Water Towers.
- Volumetric 3D monsoon wind ribbons and instanced canopy shaders.
- Integration of open climate & remote-sensing datasets (CHIRPS, ERA5, Global Forest Watch).

---

## 🤝 Contributing & Localization

Contributions from ecologists, meteorologists, frontend developers, and Kenyan conservation groups are welcome! Priority areas include:
- **Kiswahili & Local Language Localization** for broader community baraza and school outreach.
- **County-Level Water Tower Spotlights** and Community Forest Association (CFA) directories.
- **Real GIS / Climate Data Layer Integration** for historical rainfall and tree-cover comparisons.

---

## 📄 License

Open-source for educational, environmental advocacy, and non-commercial conservation initiatives.