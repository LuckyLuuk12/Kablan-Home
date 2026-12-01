# Kablan.nl

Personal project discovery platform for Luuk Kablan. Built with SvelteKit and deployed to Cloudflare.

## Development

```bash
npm ci
npm run dev
npm run check
npm run build
```

## Homepage environment

The homepage uses a browser-only Three.js scene in `src/lib/components/Yggdrasil.svelte` and a deterministic procedural generator in `src/lib/trees/generateYggdrasil.ts`.

The scene includes:

- A broad, asymmetrical, Yggdrasil-inspired tree with a substantial trunk and six primary limbs.
- Curved tapered branch meshes with procedural vertical bark grain and bump detail.
- Thousands of instanced, pointed leaf meshes with natural colour variation.
- A continuous rolling rocky hillside rather than a circular ground platform.
- Instanced rock formations and exposed roots that follow the terrain.
- Layered distant mountain silhouettes, atmospheric fog and warm sunset lighting.
- Deterministic scroll-driven branch and foliage growth, including reverse scrolling.
- Scroll-triggered birds, reduced-motion handling, visibility pausing and WebGL fallback.

The tree generator uses a fixed seed. The same scroll position always reveals the same geometry. Three.js is initialized after mount to preserve SvelteKit server-side rendering.

## Routes

- `/` — homepage
- `/projects` — searchable and filterable project directory
- `/about` — developer profile
- `/privacy` and `/terms` — policy pages
- `/api/projects.json` — canonical project catalogue
- `/api/projects/<slug>.json` — individual project record
- `/api/portfolio.json` — structured profile and featured projects
- `/mcp` — stateless, read-only MCP JSON-RPC endpoint
- `/llms.txt` and `/llms-full.txt` — AI-readable site documentation
- `/<short-name>` — existing short redirects

## Project data

`src/lib/projects.ts` is the canonical project catalogue used by the directory, APIs and MCP tools. Update it when project descriptions, links, technologies or maintenance states change.

## Redirects

Short redirects remain implemented in `src/routes/[redirect]/+server.ts`. Preserve this route when changing the site.
