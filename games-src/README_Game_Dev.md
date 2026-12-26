# Mandervia — Game Developer Guide

Interactive 3D games and simulations for `mandervia.com` live under `games-src/` as an **npm workspace** powered by **TypeScript**, **Three.js**, and **Vite**.

Each game builds to a standalone static bundle inside `static/games/<game-name>/` and is embedded into Hugo posts via the `{{< game "<game-name>" >}}` shortcode.

---

## Prerequisites

- **Node.js** and **npm** (workspaces are managed with standard `npm`)
- **Hugo Extended `>= 0.158.0`** (for previewing games embedded in posts and serving `/models/...` assets)

Install dependencies once from `games-src/`:

```bash
cd games-src
npm install
```

All shared packages (`three`, `@types/three`, `typescript`, `vite`) are hoisted into a single `games-src/node_modules/`.

---

## Workspace Layout

```text
games-src/
├── package.json              # Root workspace config, shared deps, and scripts
├── tsconfig.base.json        # Shared strict TypeScript compiler options
├── engine/                   # Shared game engine (@mandervia/engine)
│   ├── package.json          # Exports ./src/index.ts directly (no build step)
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts          # Barrel exports + re-exported THREE
│       ├── app.ts            # createGameApp(): scene, camera, renderer, OrbitControls, resize, loop
│       ├── lighting.ts       # addDaylightRig(): hemisphere fill + shadow-casting sun
│       ├── materials.ts      # createMatteMaterial(): stylized matte MeshStandardMaterial
│       └── assets.ts         # loadGLTFModel(): shared GLTFLoader + DRACOLoader helper
└── games/
    └── hansa-tower/          # Example game workspace
        ├── package.json      # Depends on "@mandervia/engine": "*"
        ├── tsconfig.json     # Extends ../../tsconfig.base.json
        ├── vite.config.ts    # Builds to ../../../static/games/hansa-tower
        ├── index.html        # Game viewport & HUD markup/styles
        └── src/
            └── main.ts       # Game-specific scene, entities, UI, and update loop
```

---

## Common Commands

Run all commands from the `games-src/` directory:

```bash
# Start Vite dev server with HMR for one game (engine edits hot-reload too)
npm run dev -w hansa-tower

# Build one game into static/games/<name>/
npm run build -w hansa-tower

# Build every game under games-src/games/*
npm run build:all

# Typecheck the engine and all games
npm run typecheck

# Start the Hugo site preview safely from games-src/ (forwards flags, e.g. npm run site -- -D)
npm run site
```

---

## Using `@mandervia/engine`

The engine package exports its TypeScript sources directly (`"main": "./src/index.ts"`), so Vite compiles it on the fly with zero extra build step.

### Core API (`@mandervia/engine`)

- **`THREE`** — Re-exported Three.js namespace (single shared instance across engine and games).
- **`createGameApp(options)`** — Sets up `scene`, `camera`, `renderer` (soft shadows, ACES filmic tone mapping, capped DPR), optional `OrbitControls`, `ResizeObserver` + window resize handling, and the `requestAnimationFrame` loop.
  - `app.start(({ dt, elapsed }) => { ... })` — Starts the update/render loop (`dt` is clamped to `<= 0.1s`).
  - `app.stop()` / `app.dispose()` — Stops the loop or tears down listeners and WebGL resources.
- **`addDaylightRig(scene, options?)`** — Adds a hemisphere sky/ground light and shadow-casting directional sun light.
- **`createMatteMaterial(color, { roughness?, metalness? })`** — Creates a stylized `MeshStandardMaterial` (defaults: `roughness: 0.85`, `metalness: 0.05`).
- **`loadGLTFModel(url, options?)`** — Async helper wrapping a shared `GLTFLoader` + `DRACOLoader` with automatic mesh shadow flags (`castShadow`, `receiveShadow`), `position`, and `scale`.

### Minimal Example

```ts
import {
  THREE,
  addDaylightRig,
  createGameApp,
  createMatteMaterial,
} from '@mandervia/engine';

const app = createGameApp({
  container: document.getElementById('app')!,
  background: 0x87c5eb,
  camera: { fov: 35, position: [12, 10, 12] },
  controls: { target: [0, 1, 0] },
});

addDaylightRig(app.scene);

const cube = new THREE.Mesh(
  new THREE.BoxGeometry(2, 2, 2),
  createMatteMaterial(0xc8553d)
);
cube.castShadow = true;
app.scene.add(cube);

app.start(({ dt }) => {
  cube.rotation.y += dt;
});
```

---

## Adding a New Game

1. **Copy an existing game folder** as a starting template:
   ```bash
   cp -r games-src/games/hansa-tower games-src/games/<new-game>
   ```
2. **Update `games-src/games/<new-game>/package.json`:**
   Set `"name"` to `"<new-game>"`.
3. **Update `games-src/games/<new-game>/vite.config.ts`:**
   Keep `base: './'` (required for relative asset loading inside Hugo iframes) and point `outDir` to the matching Hugo static folder:
   ```ts
   import { defineConfig } from 'vite';

   export default defineConfig({
     base: './',
     build: {
       outDir: '../../../static/games/<new-game>',
       emptyOutDir: true,
     },
   });
   ```
4. **Update `games-src/games/<new-game>/index.html` and `src/main.ts`:**
   Set the `<title>`, HUD elements, and game logic.
5. **Register the workspace and build:**
   ```bash
   cd games-src
   npm install
   npm run build -w <new-game>
   ```
6. **Embed in a Hugo post** (under `content/posts/`):
   ```markdown
   {{< game "<new-game>" "560px" >}}
   ```

If a specific game needs an extra dependency (such as a physics engine or charting library), install it into just that workspace:

```bash
cd games-src
npm install <package-name> -w <new-game>
```

---

## 3D Models & Static Assets

- Shared `.glb` models (such as Blender exports) live in `static/models/` and are loaded from games via root-relative URLs like `/models/mandervia/hansa-tower.glb`.
- Because `static/models/` is served by Hugo (not Vite's standalone dev server), test games that load `/models/...` by building the game (`npm run build -w <game>`) and previewing the site with `npm run site` from `games-src/` (or `./serve.sh` from the repo root). Avoid running bare `hugo server` inside `games-src/`, as it creates a stray `games-src/public/` folder.
- Game-private assets imported via ES modules (e.g., textures in `src/assets/`) are bundled directly into `static/games/<game>/assets/` by Vite.

---

## Publishing Changes

GitHub Actions deploys Hugo only and does **not** run Vite builds. Before pushing to `main`:

1. Run `npm run typecheck` and `npm run build:all` in `games-src/`.
2. Preview the embedded game with `npm run site` (from `games-src/`) or `./serve.sh` (from the repo root).
3. Commit both your source changes under `games-src/` and the built output under `static/games/<game-name>/`.
