# Solar System Explorer

An interactive 3D model of the solar system built with [Three.js](https://threejs.org/) and [Vite](https://vitejs.dev/). Designed for an after-school science club — kids can explore the planets, control the simulation speed, and add or edit celestial bodies in real time.

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or newer (includes `npm`)
- A modern browser (Chrome, Firefox, Edge, Safari)
- An internet connection on first load (for planet textures from NASA's public image archive)

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd orbit

# 2. Install dependencies
npm install
```

### Running in development

```bash
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`) in your browser. The page hot-reloads automatically when you edit source files.

### Building for production

```bash
npm run build
```

The optimised output is written to the `dist/` folder. To preview the production build locally:

```bash
npm run preview
```

---

## How to Use the App

### Navigating the scene

| Action | How |
|---|---|
| Rotate the view | Click and drag on the canvas |
| Zoom in / out | Scroll wheel |
| Pan the camera | Right-click and drag |
| Reset camera | Click the **↺** button in the top bar |

### Simulation speed

The speed bar at the top centre of the screen controls how fast time passes in the simulation.

| Button | Effect |
|---|---|
| `◀◀` | Slow down (steps: 0.1× → 0.25× → 0.5× → 1× → …) |
| `⏸` / `▶` | Pause or resume the simulation |
| `▶▶` | Speed up (steps: … → 10× → 25× → 50× → 100×) |

At the default **1×** speed, Earth completes one orbit in about 30 seconds. Increase the speed to watch the outer planets move visibly.

### Hovering for information

Move your cursor over any planet, moon, or orbital path to see a tooltip showing:

- Name
- Type (Planet / Moon of …)
- Diameter (in scene units)
- Distance from the Sun (or from the parent planet for moons)

### Managing planets

#### Add a planet
Click **+ Add Planet** in the left sidebar. Fill in the form and click **Save**.

#### Edit a planet
Click the **Edit** button next to a planet's name in the sidebar.

#### Delete a planet
Click **Del** next to a planet's name. A confirmation dialog will appear.

#### Planet properties

| Field | Description |
|---|---|
| Name | Display name |
| Size (radius) | Radius in scene units (0.1 – 8) |
| Colour | Pick any colour; used as fallback when no texture is loaded |
| Distance from Sun | Orbital radius in scene units (3 – 200) |
| Orbit period | How long one orbit takes, in Earth years (0.05 – 500) |

### Managing moons

Click the **▼** arrow next to a planet to expand its moon list.

- **+ Add Moon** — opens the moon form for that planet
- **Edit** — edit an existing moon
- **Del** — delete a moon

#### Moon properties

| Field | Description |
|---|---|
| Name | Display name |
| Size (radius) | Radius in scene units (0.05 – 2) |
| Colour | Base colour |
| Distance from planet | Orbital radius relative to the parent planet (1.2 – 30) |
| Orbit period | How long one orbit takes, in Earth days (0.5 – 1000) |

---

## Default Solar System

The app loads the eight planets of the solar system on startup, with proportionally scaled sizes and distances.

| Planet | Radius | Distance | Orbit period | Notable moons |
|---|---|---|---|---|
| Mercury | 0.45 | 8 | 0.24 yr | — |
| Venus | 0.95 | 13 | 0.62 yr | — |
| Earth | 1.00 | 19 | 1.00 yr | Moon |
| Mars | 0.55 | 27 | 1.88 yr | Phobos, Deimos |
| Jupiter | 3.40 | 52 | 11.86 yr | Io, Europa, Ganymede, Callisto |
| Saturn | 2.80 | 74 | 29.46 yr | Titan, Enceladus |
| Uranus | 1.90 | 100 | 84.01 yr | Titania |
| Neptune | 1.80 | 130 | 164.80 yr | Triton |

---

## Project Structure

```
orbit/
├── index.html          # Page layout — canvas, sidebar, modal, tooltip
├── style.css           # Dark space theme; all UI styling
├── main.js             # Entry point — wires SolarSystem and UI together
├── src/
│   ├── data.js         # Planet data, texture URLs, speed step list
│   ├── Planet.js       # Planet class — 3D mesh, orbit, rings, moons
│   ├── Moon.js         # Moon class — orbits its parent planet
│   ├── SolarSystem.js  # Three.js scene, renderer, camera, raycasting
│   └── UI.js           # Sidebar, modal form, tooltip, speed controls
├── package.json        # npm scripts and dependencies
└── .gitignore
```

### Source files in detail

#### `src/data.js`
Holds the default planet configurations (name, radius, distance, orbit period, colour, texture name, axial tilt, moons) and the URL map for NASA planet textures hosted on GitHub. Also exports the speed step array and a `generateId()` helper.

#### `src/Planet.js`
The `Planet` class creates and manages one planet:
- Builds a `THREE.SphereGeometry` with a `MeshPhongMaterial` (texture + colour fallback)
- Earth additionally gets bump map, specular map, and an animated cloud layer
- Saturn gets a `THREE.RingGeometry` ring with texture
- Axial tilt is applied to an inner `tiltGroup` so the orbital path stays in the ecliptic plane
- Creates a visible orbit line (`THREE.Line`) and an invisible torus hit-mesh (`THREE.TorusGeometry`) for hover detection
- Manages its own array of `Moon` instances
- Exposes `updateConfig()`, `addMoon()`, `updateMoon()`, `removeMoon()`, and `dispose()`

#### `src/Moon.js`
The `Moon` class works the same way as `Planet` but is parented to the planet's group — so the moon's orbit line and position automatically follow the planet as it moves around the Sun.

#### `src/SolarSystem.js`
Sets up the entire Three.js scene:
- `WebGLRenderer` with anti-aliasing and shadow maps
- `PerspectiveCamera` with `OrbitControls` (rotate, zoom, pan)
- `PointLight` at the Sun's position for realistic planet illumination and shadows
- Low `AmbientLight` so the dark side of planets is faintly visible
- 6 000-point star field as a `THREE.Points` particle system
- Animated, glowing Sun sphere with `MeshBasicMaterial` (always fully lit)
- `THREE.Raycaster` checks all registered meshes on every frame to detect hovering
- Exposes the public API used by `UI.js`: `addPlanet`, `updatePlanet`, `removePlanet`, `addMoon`, `updateMoon`, `removeMoon`, `setSpeed`, `pause`, `resume`, `togglePause`, `resetCamera`, `onHover`

#### `src/UI.js`
Manages all DOM interactions:
- **Speed controls** — reads/writes `SPEED_STEPS` index, calls `ss.setSpeed()` and `ss.togglePause()`
- **Sidebar planet list** — dynamically builds planet and moon rows with Edit/Delete buttons and an expandable moon sub-list
- **Modal form** — single reusable modal for adding or editing both planets and moons; sliders update their value labels in real time
- **Hover tooltip** — positioned at the cursor, updated via the `onHover` callback registered with `SolarSystem`

---

## Technologies Used

| Library | Version | Purpose |
|---|---|---|
| [Three.js](https://threejs.org/) | ^0.166 | 3D rendering (WebGL abstraction) |
| [Vite](https://vitejs.dev/) | ^5.3 | Dev server and production bundler |

Textures are loaded at runtime from the public [threex.planets](https://github.com/jeromeetienne/threex.planets) image archive (NASA imagery, public domain). The app falls back to plain colours if the network is unavailable.

---

## Troubleshooting

**Planets appear as solid colours, no textures**
The texture images are fetched from GitHub on first load. Check your internet connection, or wait a few seconds for them to download and apply automatically.

**The page is blank / black screen**
Open the browser's developer console (F12 → Console). A WebGL error usually means the browser doesn't support hardware acceleration — enable it in browser settings or try a different browser.

**`npm install` fails**
Make sure you are running Node.js v18 or newer: `node --version`. Update Node if needed.

**Performance is slow with many planets/moons**
Reduce the number of added bodies, or lower your display scaling / resolution. The default eight planets and their moons run smoothly on any modern GPU.
