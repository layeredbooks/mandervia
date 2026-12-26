# Mandervia — Site Developer Guide

This repository hosts the [mandervia.com](https://mandervia.com) website, built with **Hugo** and the **PaperMod** theme, and deployed automatically to **GitHub Pages** via GitHub Actions.

---

## Prerequisites

- **Hugo Extended `>= 0.158.0`** (required by the PaperMod theme; check with `hugo version`)
- **Git** (with submodule support for `themes/PaperMod`)

If cloning the repository fresh, include the theme submodule:

```bash
git clone --recursive git@github.com:layeredbooks/mandervia.git
```

Or initialize it after cloning:

```bash
git submodule update --init --recursive
```

---

## Repository Layout

```text
mandervia/
├── .github/workflows/hugo.yaml   # GitHub Pages build & deploy workflow
├── hugo.yaml                     # Hugo site config (menus, math, theme, baseURL)
├── serve.sh                      # Safe wrapper for running `hugo server` from the repo root
├── content/
│   ├── book.md                   # /book/ page
│   ├── mandervia.md              # /mandervia/ page
│   └── posts/                    # Blog articles & game dispatches (/posts/)
├── layouts/
│   ├── index.html                # Custom home page layout
│   ├── _partials/extend_head.html# KaTeX math rendering injection
│   └── _shortcodes/game.html     # {{< game >}} iframe embed shortcode
├── static/
│   ├── images/                   # Site images (e.g. cover.jpg)
│   ├── models/                   # Shared 3D .glb assets served at /models/...
│   └── games/                    # Built game bundles served at /games/<name>/
├── themes/PaperMod/              # PaperMod theme (Git submodule)
└── games-src/                    # TypeScript/Three.js game engine & game sources
```

---

## Running Locally

Use the `./serve.sh` script instead of invoking `hugo server` directly—it always points Hugo at the repository root, preventing stray `public/` directories if invoked from a subdirectory:

```bash
./serve.sh
```

Include draft posts while editing (any extra flags are forwarded to `hugo server`):

```bash
./serve.sh -D
```

Then open `http://localhost:1313/`.

---

## Authoring Content

### Adding a New Post

Create a Markdown file under `content/posts/`, for example `content/posts/my-article.md`:

```markdown
---
title: "My Article Title"
date: 2026-12-26
draft: false
---

Article text goes here.
```

New posts in `content/posts/` automatically appear in the **Latest Dispatches** section on the home page (up to 5 most recent) and on `/posts/`.

### Math Equations (KaTeX)

Math rendering is enabled globally (`params.math: true` in `hugo.yaml`) with Goldmark passthrough configured in `hugo.yaml` and KaTeX loaded via `layouts/_partials/extend_head.html`:

- Inline math: `\(\dot{x} = Ax + Bu\)` or `$E = mc^2$`
- Block math: `\[ ... \]` or `$$ ... $$`

### Embedding an Interactive Game

Use the `game` shortcode (`layouts/_shortcodes/game.html`):

```markdown
{{< game "hansa-tower" "560px" >}}
```

- **1st argument:** Game directory name under `static/games/` (e.g., `hansa-tower` loads `/games/hansa-tower/`).
- **2nd argument (optional):** Iframe height CSS value (defaults to `560px`).

For building or modifying games, see `games-src/README_Game_Dev.md`.

### Navigation & Theme Configuration

Site configuration lives in `hugo.yaml`:
- `baseURL`: `"https://mandervia.com/"`
- `menus.main`: top navigation bar items (`/book/`, `/mandervia/`, `/posts/`)
- `params.defaultTheme`: `auto` (follows system light/dark mode; user toggle in header)
- `params.math`: `true` (enables KaTeX)

Use Hugo's `relURL` helper (e.g., `{{ "book/" | relURL }}`) for internal links inside custom layouts so paths work both locally and on GitHub Pages.

---

## Building & Deploying

Pushing to `main` triggers `.github/workflows/hugo.yaml`, which:

1. Checks out the repository with `submodules: recursive`.
2. Installs Hugo Extended (`HUGO_VERSION` in the workflow; must stay `>= 0.158.0`).
3. Runs `hugo --gc --minify --baseURL "${{ steps.pages.outputs.base_url }}/"`.
4. Uploads `./public` and deploys to GitHub Pages (`https://mandervia.com/`).

You can also trigger a manual deploy from GitHub: **Actions → Deploy Hugo site to Pages → Run workflow**.

> **Important:** The GitHub Actions workflow builds Hugo only—it does **not** compile games in `games-src/`. Whenever a game is added or updated, build it first (`cd games-src && npm run build:all`) and commit the updated files in `static/games/` before pushing.

### Local Production Build Check

```bash
hugo --gc --minify
```

Build output in `public/` and `.hugo_build.lock` are ignored by `.gitignore` and should not be committed.
