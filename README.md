# FUTURE 2006–2046 — The Interactive Time Capsule

Nuit de l'Info 2026 project scaffold. The experience is one timeline and one guide connected to five independent challenge mini-applications.

## Technology

- HTML5
- CSS3 (custom properties, responsive layout, scoped challenge styles)
- Vanilla JavaScript using native ES modules
- Browser History API for client-side routing
- Node.js built-in HTTP server for local development

**No React, no frontend framework, no bundler, and no external npm dependencies.**

## Run locally

Requirements: Node.js 18 or later.

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

To use another port:

```bash
PORT=8080 npm run dev
```

On PowerShell:

```powershell
$env:PORT=8080; npm run dev
```

The development server is implemented in `scripts/dev-server.mjs` using Node's built-in modules. It also serves the application entry point for client-side routes such as `/timeline`, `/chapter/1`, and `/defi/1`.

## Routes

| Route | Purpose |
|---|---|
| `/` | Time Capsule landing page |
| `/timeline` | Scroll-driven journey through all five eras |
| `/chapter/1` … `/chapter/5` | Chapter briefing and entry choices |
| `/defi/1` … `/defi/5` | Independent challenge mini-applications |

The timeline's five visual eras are currently configured as 2006–2010, 2011–2020, 2021–2030, 2031–2040, and 2041–2046. The playable fourth chapter is Salle de jeux 2046.

## Project map

```text
public/assets/             Shared static images, audio and backgrounds
scripts/                   Zero-dependency Node development server
src/app/                   Application bootstrap, router and navigation
src/capsule/               Time Capsule pages, chapters and timeline behavior
src/owl/                   Reusable owl guide, dialogue and visual states
src/challenges/             Challenge registry and five independent applications
src/shared/                 Generic reusable UI and utilities
src/design-system/          Theme tokens and motion conventions
src/styles/                 Global reset, variables and base styles
docs/                       Architecture and collaboration documentation
```

Run `npm run check` to validate the five challenge entry contracts and CSS namespaces.

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) before implementing a challenge.

## Challenge implementation status

Défi 04 opens Salle de jeux 2046 at `/defi/4`. The same ten-table game room appears as the fourth project in the standalone Gameverse launcher. Its entrance, games and rules live in `src/challenges/defi-04/`.
