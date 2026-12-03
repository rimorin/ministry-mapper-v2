<div align="center">

<img src="brand/logo.svg" alt="" width="96" />

# Ministry Mapper

**Territory management for door-to-door ministry.**<br/>
Share a map link, mark each home, and watch progress update live.

[![Release](https://img.shields.io/github/v/release/rimorin/ministry-mapper-v2?label=release)](https://github.com/rimorin/ministry-mapper-v2/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript 7](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)

[Docs](https://doc.ministry-mapper.com/) · [Backend](https://github.com/rimorin/ministry-mapper-be) · [Report a bug](https://github.com/rimorin/ministry-mapper-v2/issues)

<img src="https://assets.ministry-mapper.com/release-notes/2026-08-24/next-address.png" alt="A map in dark mode: each home is a cell, done homes are ticked, and a button jumps to the next home still to call on" height="300" />
&nbsp;
<img src="https://assets.ministry-mapper.com/release-notes/2026-10-01/filter.png" alt="The address filter in light mode, filtering by status and household language" height="300" />

</div>

> [!WARNING]
> Ministry Mapper stores home addresses, which privacy laws such as GDPR may cover. Check your local rules before you deploy it.

## What it does

A congregation has territories, a territory has maps (a street or a multi-storey block), and a map has homes. Each home is marked not done, done, not home, do not call, or invalid.

- **Share links.** A conductor picks a territory and gets a link to a nearby map with work left. Publishers open it on their phone with no account. The link expires after a set number of hours.
- **Live updates.** Everyone on the same map sees each change as it happens.
- **Works offline.** Changes made without signal are queued on the phone and sent when it reconnects.
- **Admin tools.** Manage territories, maps, members and groups; reset a territory for a new round; generate Excel reports.
- **Assistant.** Ask about your territories, or ask for a change in your own words. Nothing changes until you confirm.
- **For everyone.** Installable on phones and desktops, light and dark colour themes, and 8 languages (EN, ES, ID, JA, KO, MS, TA, ZH).
- **Sign-in.** Google, Apple, or email and password with a one-time code.

## How it works

```mermaid
sequenceDiagram
    actor C as Conductor
    participant MM as Ministry Mapper
    actor P as Publisher
    C->>MM: Ask for a map in a territory
    MM-->>C: Link to a nearby map with work left
    C->>P: Share the link
    loop At each door
        P->>MM: Mark the home
        MM-->>C: Progress updates live
    end
    Note over MM: The link expires after the set hours
```

```mermaid
flowchart LR
    subgraph Device["Phone or browser"]
        App["React app"]
        Queue[("Offline queue<br/>IndexedDB")]
    end
    App -- "REST + realtime (SSE)" --> BE["Backend<br/>Go + PocketBase"]
    Queue -. "sent when back online" .-> BE
    BE --- DB[("SQLite")]
    App --> Geo["Geoapify<br/>map tiles, search, routes"]
    App -.-> Opt["Optional: Sentry,<br/>LaunchDarkly, Umami"]
```

The app talks to the [backend](https://github.com/rimorin/ministry-mapper-be) through the [PocketBase JS SDK](https://github.com/pocketbase/js-sdk). Changes that need server rules (creating maps, resetting territories, share links) go through the backend's custom routes.

## Built with

| Area | Tools |
|---|---|
| UI | React 19 with the React Compiler, Tailwind CSS 4, shadcn/ui on Base UI, Lucide icons, Motion |
| Language and build | TypeScript 7 (strict), Vite 8 |
| Maps | Leaflet and React-Leaflet, with Geoapify tiles |
| Routing and forms | Wouter, React Hook Form |
| Data | PocketBase JS SDK, IndexedDB for the offline queue |
| Languages | i18next |
| Quality | Vitest, Oxlint, Oxfmt |
| Optional services | Sentry (errors), LaunchDarkly (feature flags), Umami (analytics) |
| Releases | GitHub Actions and semantic-release |

## Getting started

You need **Node.js 24.15 or newer** and a running backend.

1. Start the backend first: follow the [backend readme](https://github.com/rimorin/ministry-mapper-be#quick-start). It runs at `http://localhost:8090`.
2. Install and configure the app:

   ```bash
   git clone https://github.com/rimorin/ministry-mapper-v2.git
   cd ministry-mapper-v2
   npm install
   cp .env.example .env   # then fill in the values below
   npm start              # http://localhost:3000
   ```

### Environment variables

| Variable | Required | What it is |
|---|:---:|---|
| `VITE_POCKETBASE_URL` | ✅ | Backend URL, e.g. `http://localhost:8090` |
| `VITE_SYSTEM_ENVIRONMENT` | ✅ | `local`, `staging` or `production` |
| `VITE_GEOAPIFY_API_KEY` | ✅ | [Geoapify](https://www.geoapify.com/) key for map tiles, address search and walking routes |
| `VITE_PRIVACY_URL`, `VITE_TERMS_URL`, `VITE_ABOUT_URL` | ✅ | Links shown in the app |
| `VITE_LAUNCHDARKLY_CLIENT_ID` | | Feature flags. Leave empty to turn every flag off |
| `VITE_MAINTENANCE_MODE` | | `true` shows a maintenance page to everyone |
| `VITE_SENTRY_DSN` | | Error tracking |
| `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | | Upload source maps to Sentry at build time |
| `VITE_UMAMI_SRC_URL`, `VITE_UMAMI_WEBSITE_ID`, `VITE_UMAMI_DOMAINS` | | Umami analytics |

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Dev server with hot reload |
| `npm run build` | Production build into `build/` |
| `npm run serve` | Preview the production build |
| `npm test` | Run all tests once (`test:watch`, `test:hooks`, `test:components`, `test:coverage` also exist) |
| `npm run typecheck` | Type check |
| `npm run lint` / `lint:fix` | Lint with Oxlint |
| `npm run format` / `format:fix` | Check or fix formatting with Oxfmt |
| `npm run brand -- logo.svg` | Replace the logo and every icon made from it (needs `npx wrangler login`) |

## Deploying

`npm run build` writes a static site to `build/`, which any static host can serve. Two settings matter:

- **Never cache** `index.html` and `sw.js`, so phones pick up a new release.
- **Keep the previous builds' `/assets/` files** for a few weeks. A phone still running an older build loads its screens from those files.

The [deployment guide](https://doc.ministry-mapper.com/deployment/) covers the backend and hosting.

## Contributing

1. Branch from `staging` and open your pull request against it.
2. Run `npm run typecheck`, `npm run lint` and `npm test`. CI runs these, the format check and the build.
3. Write commit messages as [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, …). They decide the next version number.
4. Add new UI text to all eight files in `src/i18n/locales/`.

## License and security

MIT licensed: see [LICENSE](LICENSE). To report a vulnerability, see [SECURITY.md](SECURITY.md).
