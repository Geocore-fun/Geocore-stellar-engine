## Getting Started

### Prerequisites

- **Node.js** ≥ 20.x
- **pnpm** (recommended) or npm

### Installation

```bash
# Clone the repository
git clone https://github.com/Geocore-fun/geocore-stellar-engine.git
cd geocore-stellar-engine

# Install dependencies
pnpm install

# Start the dev server
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173) in a browser with WebGL2 support.

### Build for Production

```bash
pnpm build
pnpm preview    # Serve the production build locally
```

### Run Tests

```bash
pnpm test       # Run vitest in watch mode
pnpm test --run # Run once
```

## Tech Stack

| Component    | Technology                                  |
| ------------ | ------------------------------------------- |
| Framework    | React 19 + TypeScript 5.9                   |
| Build        | Vite 7 (SWC)                                |
| Styling      | Tailwind CSS 4 (CSS-first tokens)           |
| State        | Zustand 5 (persist + subscribeWithSelector) |
| Rendering    | WebGL2 + GLSL 300 es                        |
| Math         | gl-matrix 3                                 |
| Color Picker | react-colorful 5                            |
| Compression  | fflate (ZIP export)                         |
| Testing      | Vitest 4                                    |

## Usage

### Controls

| Action          | Input                         |
| --------------- | ----------------------------- |
| Orbit camera    | Click + drag, or arrow keys with the viewport focused (Shift for bigger steps) |
| Zoom (FOV)      | Scroll wheel, or + / − with the viewport focused |
| Randomize seed  | Press **R** or 🎲 button      |
| Reset camera    | Press **F**                   |
| Load preset 1–9 | Press **1**–**9**             |
| Toggle perf HUD | Press **P**                   |
| Undo / Redo     | **Ctrl+Z** / **Ctrl+Shift+Z** |
| Close modal     | Press **Escape**              |

### Sidebar Panels

- **Presets** — Quick-load built-in presets (each with a one-line description) or manage custom presets
- **Background** — Background fill color
- **Star Field** — Star count, brightness range, size range, color variation
- **Catalog Stars** — Magnitude range, color mapping, star sizing
- **Nebula** — 3-color gradient, density, falloff, scale, octaves, FBM parameters
- **Milky Way** — Tilt, core intensity, arm structure, color
- **Constellations** — Line visibility, labels, boundary polygons, constellation selection
- **Sun** — Color, size, corona, glow, limb darkening, XYZ direction
- **God Rays** — Exposure, decay, density, weight
- **Bloom** — Threshold, soft knee, intensity, iterations
- **Lens Flare** — Intensity, ghost count/spacing, halo, chromatic aberration
- **Export** — Format, resolution, tiled rendering, batch export, and **Export for Geocore** (Cross Layout PNG at 1024, with a file-size check against the game's 16 MiB limit)

The toolbar's **Use in Geocore** button opens the import guide for Geocore Pro players; first-time visitors also see a dismissible tip pointing at it.

### Exporting for Unity

Export generates cubemap face images with the following naming convention:

| File Name    | Cubemap Face    | Unity Face  |
| ------------ | --------------- | ----------- |
| `right.png`  | Positive X (+X) | Right (+X)  |
| `left.png`   | Negative X (−X) | Left (−X)   |
| `top.png`    | Positive Y (+Y) | Top (+Y)    |
| `bottom.png` | Negative Y (−Y) | Bottom (−Y) |
| `front.png`  | Positive Z (+Z) | Front (+Z)  |
| `back.png`   | Negative Z (−Z) | Back (−Z)   |

#### Unity Import Steps

1. Prefer **Cross Layout PNG** for Unity skyboxes at your desired resolution (2048–4096 recommended)
2. Import the PNG into Unity and set **Texture Shape** to **Cube**
3. Set **Mapping** to **Auto** or **6 Frames Layout (Cubic Environment)**
4. Set **Convolution Type** to **None**, enable **Fixup Edge Seams** if available, and test first with compression disabled
5. Create a new **Material** with shader **Skybox/Cubemap** and assign the imported cubemap
6. Go to **Window → Rendering → Lighting**, and set the skybox material in the **Environment** tab

#### Individual Face Import

Use **Individual PNGs (ZIP)** only when a six-texture workflow is required. Unzip the files into your Unity project, create a **Material** with shader **Skybox/6 Sided**, then assign each face texture to the corresponding slot:

- Front (+Z): `front.png`
- Back (−Z): `back.png`
- Left (−X): `left.png`
- Right (+X): `right.png`
- Up (+Y): `top.png`
- Down (−Y): `bottom.png`

> **Important**: Exported cubemap faces intentionally preserve WebGL cubemap row orientation for Unity. Do not vertically flip the PNGs in an image editor; doing so breaks the +Y/-Y joins and creates visible seams in Milky Way and nebula layers.

> **Tip**: The cross layout produces a 4:3 aspect image (4×face width, 3×face height). The preferred Unity path is importing that single image as a cubemap texture rather than assigning six independent 2D textures.

## Project Structure

```
src/
├── data/              # Star catalogs, constellation data, color mapping
├── export/            # PNG/ZIP/HDR export pipeline, tiled rendering
├── hooks/             # React hooks (keyboard shortcuts)
├── layers/            # WebGL render layers (10 layers)
│   ├── BackgroundLayer.ts
│   ├── PointStarLayer.ts
│   ├── CatalogStarLayer.ts
│   ├── ConstellationLayer.ts
│   ├── ConstellationBoundaryLayer.ts
│   ├── ConstellationLabelLayer.ts
│   ├── MilkyWayLayer.ts
│   ├── NamedStarLabelLayer.ts
│   ├── NebulaLayer.ts
│   └── SunLayer.ts
├── presets/            # Built-in & custom preset system
├── renderer/          # WebGL2 core engine
│   ├── Renderer.ts       # Context manager, shader compilation
│   ├── CubemapFBO.ts     # Cubemap framebuffer
│   ├── FullscreenQuad.ts # Fullscreen geometry
│   ├── SkyboxPipeline.ts # Pipeline orchestrator
│   ├── RenderScheduler.ts # Demand-driven frames (dirty flags, one frame per tick)
│   ├── applySceneParams.ts # The one store → layers mapping
│   ├── BloomPass.ts      # Multi-pass Gaussian bloom
│   ├── GodRayPass.ts     # Volumetric light scattering
│   ├── LensFlarePass.ts  # Analytical lens flare
│   └── AsyncReadback.ts  # PBO-based async pixel readback
├── shaders/           # GLSL 300 es shaders
├── state/             # Zustand store (persisted, with undo/redo)
├── types/             # TypeScript interfaces
├── ui/
│   ├── components/    # Toolbar, Viewport, controls, histogram, A/B comparison
│   ├── layout/        # AppLayout
│   └── panels/        # Parameter panels
├── utils/             # RNG, color conversion, cubemap math, perf monitor
├── App.tsx            # Root component
└── index.css          # Tailwind theme + glassmorphism styles
```

## Keyboard Shortcuts

| Key            | Action                     |
| -------------- | -------------------------- |
| `R`            | Randomize seed             |
| `F`            | Reset camera to default    |
| `P`            | Toggle performance overlay |
| `1` – `9`      | Load built-in preset 1–9   |
| `Ctrl+Z`       | Undo                       |
| `Ctrl+Shift+Z` | Redo                       |
| `Escape`       | Close modal/popover        |

## Development

### Code Style

- **TypeScript strict mode** — no implicit any, strict null checks
- **Prettier** — auto-formatting on save
- **Path aliases** — `@/` maps to `src/`
- **GLSL imports** — `?raw` suffix for shader source strings
- **Form controls** — use `Select` / `SelectField`, `Checkbox` and `ToggleControl` from `src/ui/components`, not native `<select>` or bare checkboxes. They share the dark theme, keyboard behaviour (arrows, Home/End, type-ahead, Esc) and focus ring, and the select's list flips upward near the window edge.
- **Rendering** — never start your own animation loop. Change the store (the renderer listens) or call the scheduler through `useSkyboxRenderer`; see `docs/architecture.md`, Render Scheduling.
- **Geocore limits** — format, face size and the 16 MiB cap live only in `src/export/geocoreTarget.ts`.

### Adding a New Render Layer

1. Create a new class implementing `RenderLayer` in `src/layers/`
2. Write GLSL shaders in `src/shaders/`
3. Register the layer in `SkyboxPipeline` constructor
4. Add parameters to `appStore.ts`
5. Create a UI panel in `src/ui/panels/`

## Hosting

`skybox.geocore.fun` moves from Vercel to **Cloudflare Workers static assets** (Worker `geocore-skybox`, D2.0-4067): the
Vite build in `dist/`, no Worker code.

| File | Role |
| --- | --- |
| `wrangler.jsonc` | the Worker, its route `skybox.geocore.fun/*`, the SPA fallback (any unknown path answers `index.html` with 200, as vercel.json's catch-all rewrite did), and a `staging` environment on workers.dev |
| `public/_headers` | the headers Vercel sent: `/assets/*` immutable for a year, `/data/*` a day, ACAO `*` and HSTS on everything. Vite copies it into `dist/`; the upload reads it and never serves it |
| `vercel.json` | Vercel, kept while it is the rollback; change its headers and `public/_headers` together |

Build and deploy from a clean export of a commit, never the working tree: a Windows checkout has CRLF line endings,
which change the bundle (an export of `d602fae` built the same `index-DaTAnmP-.js` Vercel serves):

```bash
git -c core.autocrlf=false archive --format=tar HEAD | tar -x -C <empty folder>
cd <empty folder>
pnpm install --frozen-lockfile     # or junction this checkout's node_modules in
pnpm build                         # or npm run build
npx wrangler@4.162.0 deploy --env staging   # geocore-skybox-staging on workers.dev
npx wrangler@4.162.0 deploy                 # production route
```

The route only serves once the `skybox` DNS record is proxied in Cloudflare; until then (and after a rollback to DNS
only) Vercel answers.
