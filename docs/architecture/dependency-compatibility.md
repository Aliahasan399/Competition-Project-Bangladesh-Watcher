# Dependency Compatibility Review

**Checked:** 25 December 2026 (Asia/Dhaka)  
**Scope:** Planned build-week stack only. No packages were installed and no `package.json` was created during this pre-build audit.  
**Inputs:** npm registry metadata (`npm view <pkg> version engines peerDependencies peerDependenciesMeta`, 25 Dec 2026) and official documentation via Context7 / TypeScript release notes.  
**Local environment:** Node v26.5.0, npm 11.17.0, Windows, Python 3.12.10.

## 1. Verdict

The planned stack is **compatible on Node 24 LTS or Node 26.5.0**, with six concrete adjustments to the earlier plan:

1. Use **TypeScript 6.0.3**, not npm-latest 7.1.2 (`typescript-eslint@8.77.0` supports `<6.1.0`).
2. Use **`react-router@8.5.5` only** — `react-router-dom` is removed in v8. Import `RouterProvider` from `react-router/dom`; import `createBrowserRouter`, `Link`, hooks, etc. from `react-router`.
3. Add **`react-is@19.3.1`** explicitly; it is a required peer of Recharts.
4. Add **`workbox-build@7.4.1`** and **`workbox-window@7.4.1`** (required peers of `vite-plugin-pwa@2.0.0`) plus the Workbox modules imported by the custom service worker.
5. Set **`engines.node` to `>=22.22.0`** (React Router 8 requires Node `>=22.22.0`; Vitest 5.1.2 supports `^22.12 || ^24 || >=26`). Use **Node 24.x** on the host; local Node 26.5.0 works. Do not use Node 22.0–22.21.
6. Do **not** install `@vercel/node` (it pulls a peer on `@vercel/build-utils=15.17.0`). Type the function handler with `IncomingMessage`/`ServerResponse` from `@types/node` and avoid an extra build dependency.

Also: configure TypeScript 6 for Vite (`moduleResolution: "bundler"`, no `baseUrl`, explicit `types`) and configure Tailwind 4 with the first-party Vite plugin and CSS-first `@theme` tokens — no `tailwind.config.js`, PostCSS or autoprefixer.

## 2. Package matrix

| Package | Version checked | Engines / Node | Relevant peers (declared) | Verdict / required action |
|---|---|---|---|---|
| `react` | 19.3.1 | — | — | OK |
| `react-dom` | 19.3.1 | — | `react ^19.3.1` | OK; exact match |
| `@types/react` | 19.3.4 | — | — | OK for React Router peer `>=19.2.0` |
| `@types/react-dom` | 19.3.0 | — | `@types/react ^19.3.0` | OK; resolves to 19.3.4 |
| `typescript` | **6.0.3** (npm latest 7.1.2) | `>=14.17` | — | Chosen for `typescript-eslint` support; see section 3 |
| `vite` | 8.4.6 | `^20.19.0 \|\| >=22.12.0` | many optional peers (tsx, sass, etc.) | OK on Node 24/26; no optional peers needed |
| `@vitejs/plugin-react` | 6.4.0 | `^20.19.0 \|\| >=22.12.0` | `vite ^8.0.0`; optional `oxc-transform-react`, `@rolldown/plugin-babel`, `babel-plugin-react-compiler` | OK; optional peers are not required |
| `tailwindcss` | 4.3.5 | — | — | OK |
| `@tailwindcss/vite` | 4.3.5 | — | `vite ^5.2.0 \|\| ^6 \|\| ^7 \|\| ^8` | OK with Vite 8 |
| `react-router` | 8.5.5 | **`>=22.22.0`** | `react >=19.2.7`, `react-dom >=19.2.7`, `@types/react >=19.2.0`, `@types/react-dom >=19.2.0` | OK; **do not use `react-router-dom`** (latest is 7.18.8) |
| `@tanstack/react-query` | 5.108.9 | — | `react ^18 \|\| ^19`, `@types/react ^18 \|\| ^19` | OK |
| `zod` | 4.6.7 | — | — | OK |
| `leaflet` | 1.9.4 | — | — | OK; import `leaflet/dist/leaflet.css` |
| `react-leaflet` | 5.0.0 | — | `react ^19.0.0`, `react-dom ^19.0.0`, `leaflet ^1.9.0` | OK |
| `@types/leaflet` | 1.9.23 | — | — | OK |
| `recharts` | 3.11.3 | `>=18` | `react ^16.8 \|\| ^17 \|\| ^18 \|\| ^19`, `react-dom ...`, **`react-is ^16.8 \|\| ^17 \|\| ^18 \|\| ^19`** | OK, but **add `react-is@19.3.1`** as a direct dependency |
| `react-is` | 19.3.1 | — | — | Must match React major/minor; install explicitly |
| `vite-plugin-pwa` | 2.0.0 | `>=20.19.0` | `vite ^3.1–^8`, **`workbox-build ^7.4.1`**, **`workbox-window ^7.4.1`** (both required); optional `@vite-pwa/assets-generator` | Add both required Workbox packages; generator not needed |
| `workbox-build` / `workbox-window` | 7.4.1 | `>=20.0.0` (build) | — | Required peers; devDependencies |
| `workbox-core`, `workbox-precaching`, `workbox-routing`, `workbox-strategies` | 7.4.1 | — | — | Add as devDependencies for the custom injected service worker |
| `vitest` | 5.1.2 | `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0` | `vite ^6.4.0 \|\| ^7.0.0 \|\| ^8.0.0`; `jsdom`, `happy-dom`, etc. optional | OK on Node 24.15+/26; no DOM environment required unless component unit tests are added |
| `@vitest/coverage-v8` | 5.1.2 | — | `vitest 5.1.2` | Add only if `test:coverage` is kept; pin the same version |
| `jsdom` (optional) | 31.3.0 | `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` | optional | Skip for now; Playwright covers DOM/browser tests |
| `@playwright/test` | 1.66.1 | `>=20` | — | OK; requires browser binary install |
| `@axe-core/playwright` | 4.14.1 | `>=22.12.0` | `playwright-core >=1.0.0` | OK with Playwright 1.66.1 (peer resolved from Playwright's `playwright-core`) |
| `eslint` | 10.17.0 | `^20.19.0 \|\| ^22.13.0 \|\| >=24` | optional `jiti` | OK; flat config |
| `@eslint/js` | 10.0.1 | same as ESLint 10 | `eslint ^10.0.0` | OK |
| `typescript-eslint` | 8.77.0 | `^18.18 \|\| ^20.9 \|\| >=21.1` | `eslint ^8.57 \|\| ^9 \|\| ^10`, **`typescript >=4.8.4 <6.1.0`** | OK only with TypeScript 6.0.3, not 7.1.2 |
| `eslint-plugin-react-hooks` | 7.1.1 | `>=18` | `eslint ... \|\| ^10.0.0` | OK |
| `eslint-plugin-react-refresh` | 0.5.8 | — | `eslint ^9 \|\| ^10` | OK |
| `@eslint/js` + `globals` | 10.0.1 / 17.15.1 | — | — | OK |
| `prettier` | 3.10.3 | `>=14` | — | OK |
| `fast-xml-parser` | 5.12.2 | — | — | OK; server/proxy parsing only |
| `lucide-react` | 1.96.0 | — | `react ^16.5 \|\| ^17 \|\| ^18 \|\| ^19`, `@types/react *` | OK |
| `@vercel/node` | 44.0.0 | — | `@vercel/build-utils=15.17.0` | **Do not install**; type handler with `@types/node` instead |
| `@types/node` | 26.6.12 latest; **use 24.19.5** | — | Vite/Vitest accept `>=22.12`/`^22 \|\| >=24` | Align with Node 24 host runtime; local Node 26 still runs |
| Fontsource: `@fontsource-variable/anek-bangla` 5.3.1, `@fontsource/hind-siliguri` 5.3.1, `@fontsource/ibm-plex-mono` 5.3.2 | checked | — | — | OK; CSS imports only |
| Geography dev tools: `@turf/simplify` 7.5.1, `@turf/point-on-feature` 7.5.1, `adm-zip` 0.6.1 | checked | `adm-zip >=14` | — | Build-script devDependencies only; not shipped to the client |
| `@vercel/build-utils` etc. | not needed | — | — | Avoid extra packages |

## 3. Configuration requirements discovered

### TypeScript 6.0.3 + Vite 8

TypeScript 6.0 changed defaults and deprecated several options (official release notes, 23 Mar 2026):

- `moduleResolution: "node"` / `"classic"` and `baseUrl` are deprecated/removed as lookup roots → use **`"moduleResolution": "bundler"`** and no `baseUrl`; put any aliases directly in `paths` (or avoid aliases).
- `module` defaults to `esnext`; `target` defaults to the current-year ES version; `strict` defaults to `true`. Set `strict: true`, `noUncheckedIndexedAccess: true` and related strict flags explicitly in the config.
- **`types` defaults to `[]`** → explicitly set:
  - App tsconfig: `"types": ["vite/client", "vite-plugin-pwa/client"]` (the PWA client type is needed for `virtual:pwa-register`).
  - Server/scripts tsconfig: `"types": ["node"]`.
  - Scripts run directly by Node (`.mjs` files) are not part of the TypeScript app project.
- `noUncheckedSideEffectImports` now defaults to `true`; CSS imports (`import "./styles.css"`) need ambient declarations. `vite/client` provides `*.css` declarations, so keep it in `types`.
- Do not use `esModuleInterop: false`, `allowSyntheticDefaultImports: false` or `outFile`; remove deprecated options rather than adding `"ignoreDeprecations": "6.0"`.
- React JSX: `"jsx": "react-jsx"`; Vite handles bundling, `tsc --noEmit` handles type checking.

Reference config shape (to be created on Day 1, not now):

```jsonc
// tsconfig.app.json (shape only)
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "verbatimModuleSyntax": true,
    "types": ["vite/client", "vite-plugin-pwa/client"],
    "noEmit": true
  },
  "include": ["src"]
}
```

### React Router 8.5.5

Official v8 docs:

- `react-router-dom` is removed in v8. Install only `react-router`.
- `RouterProvider` is a DOM-specific API and must be imported from **`react-router/dom`**.
- Everything else (`createBrowserRouter`, `Link`, `NavLink`, `Outlet`, `useSearchParams`, `useNavigate`, route objects) comes from **`react-router`**.
- Create the router once outside the React tree.
- Node **>= 22.22.0** is required by the package. React/ReactDOM must be **>= 19.2.7** (19.3.1 satisfies this).

```tsx
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
```

### Tailwind CSS 4.3.5 + `@tailwindcss/vite`

- Add `tailwindcss()` from `@tailwindcss/vite` to the Vite plugins array.
- In `src/app/styles.css`, use `@import "tailwindcss";` and define tokens in `@theme { ... }` (CSS-first config). No `tailwind.config.js`, `postcss.config.js` or `autoprefixer` needed.
- Keep semantic CSS custom properties (design tokens) in `:root` / `[data-theme="dark"]` and map Tailwind theme tokens to them.
- If any plugin/component still expects a JS config, stop and reassess; do not add legacy config preemptively.

### PWA: `vite-plugin-pwa@2.0.0` with `injectManifest`

- Required devDependencies: `vite-plugin-pwa@2.0.0`, `workbox-build@7.4.1`, `workbox-window@7.4.1`.
- Service-worker imports (devDependencies): `workbox-core`, `workbox-precaching`, `workbox-routing`, `workbox-strategies` at 7.4.1.
- Plugin config shape:
  - `strategies: "injectManifest"`
  - `srcDir: "src"`
  - `filename: "pwa/service-worker.ts"` (or `.js`)
  - `registerType: "prompt"`
  - `injectManifest.globPatterns` covering built assets (`**/*.{js,css,html,svg,png,woff2,json}`); `globIgnores` excluding large optional files
  - `manifest` with `name`, `short_name`, `start_url: "/"`, `display: "standalone"`, theme/background colours and icons
  - `devOptions.enabled: false` (test the SW against the production preview build; do not let dev caching confuse QA)
- Register inside the app with `registerSW` from `virtual:pwa-register` and show a Bangla update prompt; add `vite-plugin-pwa/client` to app `types`.
- Because the custom SW imports Workbox modules, the service worker is built as an ES module; Chromium supports module service workers. Verify Firefox/Safari support during Day 5/6; if unsupported, configure `rollupFormat: "iife"` (or equivalent Workbox bundling) so the SW registers as classic. This is a build-week browser test, not assumed.
- Never cache `/api/bmd-cap` in the SW; this is a code-review/test gate, not a plugin option.

### Vite 8.4.6

- Node engine: `^20.19.0 || >=22.12.0`. We target Node 24 LTS (satisfies Vite, Vitest, React Router and Playwright).
- `@vitejs/plugin-react@6.4.0` peers are `vite ^8.0.0`; its Oxc/Babel peers are **optional** and not needed for standard React fast refresh.
- Vitest 5.1.2 supports Vite 8 as a peer; keep both in devDependencies and do not install a second Vite version.
- Verify `npm install` peer output on Day 1; npm 11 fails or warns on unresolved required peers. Do not use `--force` or `--legacy-peer-deps`.

### Testing tools

- Playwright 1.66.1 requires Node >=20; run `npx playwright install chromium` (and optionally webkit/firefox) after `npm install`. Browser binaries are not committed.
- `@axe-core/playwright@4.14.1` needs Node >=22.12 and `playwright-core >=1.0.0`; `@playwright/test` brings `playwright-core`. If npm reports an unmet peer, add `playwright-core` at the exact Playwright version — do not force-install.
- Vitest 5.1.2: no jsdom by default; pure logic tests run in Node environment. If component DOM tests become necessary, add `jsdom@31.3.0` only on Node `^24.15+`/`>=26` and document it. `@vitest/coverage-v8` must be exactly 5.1.2 if coverage is used.
- `happy-dom` is optional and not planned.

### Lint and format

- ESLint 10 uses flat config (`eslint.config.js`) with `@eslint/js@10.0.1`, `typescript-eslint@8.77.0`, `eslint-plugin-react-hooks@7.1.1`, `eslint-plugin-react-refresh@0.5.8`, `globals@17.15.1`.
- TypeScript 6.0.3 is mandatory for `typescript-eslint@8.77.0` compatibility (`<6.1.0`). Do not upgrade TypeScript to 7.x until `typescript-eslint` widens its peer range and the toolchain is tested.
- Prettier 3.10.3 handles formatting; add `.prettierignore` for `dist`, lockfile, generated geography, evidence JSON if large.

## 4. Planned dependency groups for Day 1

```text
dependencies:
  react@19.3.1
  react-dom@19.3.1
  react-router@8.5.5
  @tanstack/react-query@5.108.9
  zod@4.6.7
  leaflet@1.9.4
  react-leaflet@5.0.0
  recharts@3.11.3
  react-is@19.3.1
  lucide-react@1.96.0
  fast-xml-parser@5.12.2
  @fontsource-variable/anek-bangla@5.3.1
  @fontsource/hind-siliguri@5.3.1
  @fontsource/ibm-plex-mono@5.3.2

devDependencies:
  vite@8.4.6
  @vitejs/plugin-react@6.4.0
  typescript@6.0.3
  tailwindcss@4.3.5
  @tailwindcss/vite@4.3.5
  @types/react@19.3.4
  @types/react-dom@19.3.0
  @types/leaflet@1.9.23
  @types/node@24.19.5
  vite-plugin-pwa@2.0.0
  workbox-build@7.4.1
  workbox-window@7.4.1
  workbox-core@7.4.1
  workbox-precaching@7.4.1
  workbox-routing@7.4.1
  workbox-strategies@7.4.1
  vitest@5.1.2
  @vitest/coverage-v8@5.1.2
  @playwright/test@1.66.1
  @axe-core/playwright@4.14.1
  eslint@10.17.0
  @eslint/js@10.0.1
  typescript-eslint@8.77.0
  eslint-plugin-react-hooks@7.1.1
  eslint-plugin-react-refresh@0.5.8
  globals@17.15.1
  prettier@3.10.3
  @turf/simplify@7.5.1
  @turf/point-on-feature@7.5.1
  adm-zip@0.6.1
```

Notes:

- This is a planned list, not an installed lockfile. Re-run `npm view` for these exact specs on Day 1 before installing; if any patch/minor has moved, choose the nearest compatible version and record the resolved versions.
- `@vercel/node` is intentionally omitted.
- `@types/node` is pinned to the Node 24 line (24.19.5 checked) to match the recommended host runtime; local Node 26.5.0 still runs the same code. Set `"engines": { "node": ">=22.22.0" }` (or `"24.x"`) in `package.json`.
- `workbox-*` modules are bundled into the service worker at build time, so they stay in devDependencies; `fast-xml-parser` is used by the serverless function at runtime, so it stays in dependencies.
- Fontsource packages ship CSS and woff2 assets; import only the needed weights/subsets to stay within the font budget.

## 5. Not yet verified (must be checked during build week)

- Actual `npm install` resolution under npm 11 (peer warnings/errors) — only allowed from 1 January 2027.
- Actual `npm run build` with Vite 8 + Tailwind 4 + PWA plugin, and service-worker registration across Chromium/Firefox/WebKit.
- Vercel project's Node 24 runtime availability and serverless function TypeScript build with `@types/node@24`.
- Playwright browser install and WebKit/Firefox availability on this Windows machine.
- `react-leaflet@5` + React 19 StrictMode behaviour for map re-initialisation; test on Day 3.
- Recharts 3.11.3 + `react-is@19.3.1` rendering and accessibility of the chosen chart patterns on Day 3–4.

## 6. Sources

- npm registry metadata queried 25 Dec 2026 via `npm view <pkg> version engines peerDependencies peerDependenciesMeta`.
- React Router v8 upgrade/installation docs via Context7 (`/remix-run/react-router`, retrieved 25 Dec 2026).
- Tailwind CSS v4 Vite installation and `@theme` docs via Context7 (`/tailwindlabs/tailwindcss.com`, 25 Dec 2026).
- vite-plugin-pwa 2.0.0 `injectManifest`, `devOptions`, `virtual:pwa-register` docs via Context7 (`/vite-pwa/vite-plugin-pwa`, 25 Dec 2026).
- TypeScript 6.0 release notes: https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html (checked 25 Dec 2026 via Keenable).
- Open-Meteo/route/provider docs do not affect this compatibility matrix.
