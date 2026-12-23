# India Open World (South Delhi) — Asset Pipeline & Production Manifest

> **Status:** Playable Stage 1–5 Integrated Build (South Delhi + Extended Delhi NCR)
> **Hardware Target:** NVIDIA GTX 1650 (4 GB VRAM) · Intel Core i5 10th Gen · 8 GB RAM · Desktop WebGL2
> **Visual Direction:** Grounded Delhi urban architecture inspired by colonial arches, dense mixed-use concrete blocks, corrugated metal shutters, rooftop water tanks, overhead power cables, footpaths/drains, and warm golden-hour rural-to-urban lighting. No proprietary KitBash3D assets, textures, or layouts are copied.

---

## 1. Modular Code Architecture

| Subsystem | Module(s) | Responsibility |
| --- | --- | --- |
| Core Engine & Loop | `src/game/engine.ts` | WebGL2 renderer, DPR/shadow scaling, smoothed frame pacing, distance culling, camera occlusion, input |
| World Layout & Collisions | `src/game/worldLayout.ts`, `src/game/worldFeatures.ts` | Road network, intersections, 12 districts, `STATIC_COLLIDERS` (buildings, landmarks, Haweli walls, Yamuna banks), flyover elevation math |
| Environment Builders | `src/game/worldBuilder.ts`, `src/game/ncrLandmarksBuilder.ts` | KitBash3D-inspired Delhi buildings, drains, poles/cables, festoons, Haweli/Khet compound, Yamuna River, flyovers, NHAI gantries, instanced infill |
| Procedural PBR Textures | `src/game/textures.ts` | Seamless organic earth/grass (`512×512`), asphalt, puddles, cobblestone, footpath, sandstone + normal maps, glass facade, signboard generator |
| Asset Loading & Rigging | `src/game/glbLoader.ts` | Cached GLTF/GLB + Draco loader, skeletal bone swing binding, shared material optimization, cached vehicle colormap recoloring |
| Entities & Procedural Rigs | `src/game/models.ts` | Procedural vehicles (Gypsy, Thar, Auto, E-Rickshaw, Motorcycle, Bus), player fallback rig, nameplates |
| Physics & Vehicles | `src/game/physics.ts` | Player jump/gravity/sprint, 21-vehicle catalog, motorcycle/SUV/tractor dynamics, circle-AABB collision |
| Farming & Living City | `src/game/farming.ts` | Choudhary Jat Ki Haweli safehouse, 12-plot wheat/corn Khet lifecycle |
| Missions & Progression | `src/game/missions.ts` | 9 missions including pickup/delivery runs, timed chases, rewards, fail/restart |
| Audio | `src/game/audio.ts` | Web Audio procedural engine, horn, footsteps, hookah bubble, steam whistle, rain ambience |
| Localization & Persistence | `src/game/i18n.ts`, `src/game/saveSystem.ts` | English / Hindi / Haryanvi strings, `localStorage` save & graphics presets |
| UI & Minimap | `src/components/*` | Game HUD, full NCR map, Garage fleet spawner, Pause, Settings |
| Multiplayer | `src/game/multiplayer.ts`, `src/game/multiplayerProtocol.ts` | Live room sync & protocol sanitization |

---

## 2. Verified Free 3D Assets (Checked Locally in `/public/models/`)

> **Important honesty note:** Remote scraping/downloading from Fab/Sketchfab requires user authentication or manual asset inspection, so this build relies strictly on verified bundled **CC0** `.glb` packs in `/public/models/` plus original procedural Delhi PBR assets. No paywalled or unverified assets are included.

| Asset Group | Local Files | Source / Author | Format | Licence | Commercial Use | Attribution |
| --- | --- | --- | --- | --- | --- | --- |
| Vehicles (8 models) | `/public/models/vehicles/police.glb`, `sedan.glb`, `sedan-sports.glb`, `suv.glb`, `suv-luxury.glb`, `tractor.glb`, `truck.glb`, `van.glb` | [Kenney](https://kenney.nl/assets) Car Kit / Farm assets | GLB | CC0 1.0 Public Domain | Yes | Optional (not required) |
| Human Characters (8 models) | `/public/models/humans/man_Casual.glb`, `man_Casual2.glb`, `man_Farmer.glb`, `man_Suit.glb`, `woman_Casual.glb`, `woman_Formal.glb`, `woman_Suit.glb`, `woman_Worker.glb` | Quaternius Modular Characters (bundled GLB) | GLB | CC0 1.0 Public Domain | Yes | Optional (not required) |
| Animals & Crops (10 models) | `/public/models/farm/cow.glb`, `horse.glb`, `wheat_1..4.glb`, `corn_1..4.glb` | Quaternius Farm Pack (bundled GLB) | GLB | CC0 1.0 Public Domain | Yes | Optional (not required) |

### Original Procedural Indian Assets Created In-Engine
- **Delhi Commercial / Residential Blocks:** Stone plinth, corner pilasters, roof parapet, corrugated slanted awnings, metal rolling shutters, balcony railings, drying laundry, AC condenser units, black Sintex-style rooftop water tanks.
- **Overhead Electrical Infrastructure:** Roadside poles + sagging overhead power cable spans (`THREE.LineSegments`, batched single draw call).
- **Roadside Storm Drains & Kerbs:** Concrete footpath gutters along Hauz Khas Village commercial lane.
- **Choudhary Jat Ki Haweli & Khet:** `HR-26` arch gate, veranda charpai + hookah with radial smoke, tractor shed, irrigation pump/hauz, weathered thatch khet hut, stacked hay mound (`bhoosa`), reflective field puddle, wooden cart wheel prop.
- **Street Vehicles (Procedural):** Olive Desi Gypsy 4x4 (7-slot grille, bull-bar, mirrors, wipers), Kala Sher Thar SUV, Delhi CNG Auto-Rickshaw, Blue E-Rickshaw, Royal Bullet 350 Motorcycle, DTC City Bus.
- **Delhi Landmarks:** Qutub Minar, Hauz Khas Fort & Lake, Jama Masjid, Red Fort, India Gate, Connaught Place, CyberHub, Lotus Temple, Akshardham Temple (sandstone PBR), National Rail Museum, IGI Airport T3, 3 elevated Yamuna flyovers with bilingual NHAI gantries.

---

## 3. Controls

| Key | Action |
| --- | --- |
| `W A S D` / Arrows | Move / Drive |
| `Mouse Drag` | Rotate third-person camera |
| `Shift` | Sprint / Boost gallop |
| `Space` | Jump / Handbrake |
| `E` | Interact (Hookah, Food, Shops, Farming, Landmarks, Delivery) |
| `F` | Enter / Exit Vehicle (Motorcycle, Gypsy, Thar, Tractor, etc.) |
| `G` | Open Garage Fleet Spawner |
| `M` | Full Delhi NCR Map & GPS Waypoint |
| `C` | Camera Zoom |
| `T` / `R` | Cycle Time of Day / Toggle Monsoon Rain |
| `Esc` | Pause Menu |

---

## 4. GTX 1650 Performance Budget & Applied Optimizations

- **Draw calls:** Reduced `2,187` → **`868`** (`-60%`) via NPC (`>95m`), parked car (`>220m`), and traffic (`>190m`) visibility culling.
- **Triangles:** Reduced `601,218` → **`285,398`** (`-53%`).
- **Textures in GPU memory:** Reduced `542` → **`34`** (`-94%`) via shared NPC material binding and cached vehicle colormap recoloring.
- **Lighting & Shadows:** `1024×1024 PCFShadowMap` with `2m` texel snapping and smart throttled refresh (`autoUpdate = false`); `EffectComposer` + half-res bloom runs only on **High** during night/rain.
- **CPU / GC:** Analytical Ray-vs-AABB camera pull-in (`<0.01ms/frame`), dirty-flagged GPS/dust/smoke GPU buffer uploads, `smoothedDt` frame pacing, `8 Hz` React HUD sync.
- **Graphics Presets:** `Low` (DPR 1, shadows off), `Medium` (DPR 1, throttled PCF shadows), `High` (DPR ≤ 1.25, throttled PCF shadows + night/rain bloom).
