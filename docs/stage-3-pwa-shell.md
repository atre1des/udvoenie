# Stage 3 PWA shell review and draft PR

## Draft PR title

Add the Russian-first PWA shell and Settings

## Draft PR description

Add hash navigation for Сегодня, Дневник, Калькулятор, and Настройки, with native links, browser history, selected-state semantics and focus on a new route's heading. Settings offers system/light/dark appearance, the existing currency controls, local JSON export, and local deletion. The original root and index entry points remain available.

Use warm semantic color tokens, Cyrillic-capable system fonts, shared control and status styles, and Russian interface copy with locale-aware amounts. The shell reports no-network, empty journal, storage failure, and local data actions. The icon artwork is the existing coin mark. The manifest identifies the large icon as maskable and the document declares an Apple touch icon.

Limit service-worker storage to six exact anonymous static requests. Reject a private/no-store response, redirects, and content outside the expected asset types during installation. Fetch account/API URLs normally. The offline navigation fallback is the static root for the root and index page only, including their fragment routes. There is no runtime caching of network responses. Future authenticated endpoints must keep using paths outside the shell allowlist, and the root shell must stay public and static for anonymous precaching.

The game uses the existing `udvoenie:v1` local-storage key and record format. Theme is saved separately under `udvoenie:theme`. The data is readable only on the same origin and browser profile and is accessible to people with that profile or scripts on the same origin. Local deletion clears the app copy, while an exported JSON file remains wherever the user saved it. These prototype records should not be treated as account-scoped storage.

Review base is `feat/architecture-ci` at `7ac4f2e138c42bc0ded9bd839b9c1d287d288e87`. Public `main` remains at `1f528a55fcf05e71f88ebba9f75bfb4857cc5050`. The Stage 3 changes were replayed on the actual Stage 1 foundation, preserving the original checkpoint `f7bffae`. The only replay conflict was in the service worker. The Stage 3 worker already carries the Vite cache fallback, so the original Stage 3 worker was retained byte-for-byte. Stage 2 has a separate branch and checkout.

## Verification

| Check | Result and evidence |
|---|---|
| Local syntax and cache policy | **Passed.** `node --check public/app.js`, `node --check public/sw.js`, `node --test tests/service-worker.test.cjs`. Four cache tests. |
| Stage 1 build, types and API tests | **Passed on the combined branch.** Ran `npm ci`, `npm run typecheck`, `npm test` (2 tests), and `npm run build`. GitHub Actions has yet to run. |
| Route and active state | **Passed.** Used all four destinations in Chromium, including keyboard activation, current-link state, heading focus, browser Back, fragment reload and offline navigation. |
| Persistence and compatibility | **Passed.** Exercised day advancement, answer and draft reload, storage-error recovery, journal, calculator decimal and large amounts, export and confirmed deletion. Loaded a preexisting-format 29-day fixture, preserved its draft and completed day 30 with all three checkpoints. |
| Themes and layout | **Passed in Chromium.** Verified contrast of semantic pairs, 44 px visible controls, reduced-motion styles, accessible labels, focus outlines, skip link, 320 px layout, a 350 px-high simulated keyboard viewport, and longer navigation text. |
| Screen-reader speech and physical keyboard | **Unverified.** Checked the Chromium accessibility tree in both themes. No screen reader was available, and viewport resizing does not exercise a physical phone's keyboard. Physical install remains Stage 7. |
| Offline/privacy | **Passed.** Activated service worker online, inspected cache names, paths, and text sentinels, reloaded an offline fragment, verified the uncached API went offline normally, reconnected and opened Settings. Cache entries were only `/`, `/app.js`, `/style.css`, `/manifest.webmanifest`, `/icon.png`, and `/icon-192.png`. |
| Screenshots | **Passed.** Chromium 156.0.8078.79 against the combined Vite build at 390×844 and 1440×1000, DPR 1, full page, Today on an empty profile, OS light and dark. Evidence files `narrow-light.png`, `narrow-dark.png`, `wide-light.png`, and `wide-dark.png` are in `/workspace/work/udvoenie-stage3-review/`. |

The browser test is `node tests/pwa-shell.browser.cjs` with Playwright installed. A standalone server can be started with `npm start -- --port 4326`. Set `PWA_URL` to test the Vite preview instead. Set `PWA_SCREENSHOTS` to an absolute directory to save screenshots. Optional overrides `PLAYWRIGHT_MODULE` and `PWA_CHROMIUM` point to an existing Playwright module and Chromium executable.

## Rollback

Revert the Stage 3 review commits together, newest first, to restore the Stage 1 foundation. There are no database migrations. The prior version reads the same game storage key and ignores the extra theme key. A live rollback, if ever needed, should restore a matched HTML, script, CSS and worker release so returning clients refresh the shell as a unit.
