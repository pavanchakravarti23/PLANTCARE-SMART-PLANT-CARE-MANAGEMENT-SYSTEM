# Testing & Verification Report — PlantCare Online

## 1. Automated Unit & DOM Integration Test Summary

All automated unit and DOM integration tests were executed using **Vitest (`vitest run`)** with **JSDOM** after the final code edit.

| Test File | Tests Passed | Scope Verified |
| :--- | :---: | :--- |
| `tests/dateUtils.test.js` | 5 / 5 | Leap-year validation, invalid date rejection, month-end clamping (`Jan 31 -> Feb 29/28`), local calendar day diffs, recurring next-due date anchoring, 42-day month grids |
| `tests/engine.test.js` | 6 / 6 | Plant CRUD & safe cascade deletion (including IndexedDB image IDs), priority sorting (`High` Overdue > `Medium` Today > `Normal` Upcoming), no auto-completion of overdue tasks, duplicate completion prevention, duplicate reward prevention, +20 daily sweep bonus, pause/snooze/skip rules, real 7-day streak & badge unlocking |
| `tests/storageAndRecommendations.test.js` | 5 / 5 | `localStorage` persistence & reload, graceful recovery from corrupted JSON, import schema validation, image format/size validation (JPG/PNG/WEBP ≤ 5 MB), rule-based recommendations across 10+ plants and category fallbacks |
| `tests/agriAndCommunity.test.js` | 10 / 10 | Observed 7-day rain & forecast irrigation holds, live & 24h hourly safe-spraying timeline, Haversine `5 km` outbreak proximity alerts, hyperlocal area+pincode geocoding (`channasandra cross 560098`), OSRM in-map routing, 16-language Indian voice dictation (`interimResults`, `continuous`) with `(English: ...)` bracketed translation, real `.jpg` demo plant/tree photos + `.svg` state migration, crop rotation rules, 30/60/90-day survival audits, Soil Health Card NPK & pH calculator, IPM triage, measured irrigation logs, crop financial ledger, Mandi rates, EN/HI/KN i18n, and v1/v2 backup backward compatibility |
| `tests/domIntegration.test.js` | 6 / 6 | Fresh-install empty state rendering, sample dataset load with verified real `.jpg` plant photographs, all 10 UI views & tabs, 24h safe-spray strip, `5 km` outbreak alert banner, full Hindi/Kannada translation across pages & dropdowns, crop rotation callout, 90-day survival audit UI, searchable verified field solutions archive, Promote to Advisory button, embedded in-map directions panel (zero Google Maps redirects), interactive botanical & Earth particle lifecycle + click burst, scannable QR code data URL generation, and JSON export/import round-trip |
| **Total** | **32 / 32** | **5 / 5 test files passing** |

## 2. Production Build Verification

Executed `npm.cmd run build` (`vite build`) after the final code edit:

- **Status:** Passed (exit code `0`)
- **Modules Transformed:** 1,685 modules
- **Output Bundle:**
  - `dist/index.html` (`12.11 kB`)
  - `dist/assets/index-Cm3zmdvO.css` (`40.74 kB`)
  - `dist/assets/index-C3gK1RNB.js` (`1,021.89 kB`)

## 3. Live Public Deployment & Chrome Verification

- **Live Hosting URL:** `https://varti-a1acc.web.app/` (Firebase Hosting static CDN serving `dist/`)
- **Live Endpoint Checks:** `/` (`200 OK`), `/robots.txt` (`200 OK`), `/sitemap.xml` (`200 OK`)
- **Live Chrome Verification (`https://varti-a1acc.web.app/`):** Verified zero page errors, demo data load, interactive particles, real `.jpg` photos, and **Share Live App & QR Code** modal rendering a live QR image for `https://varti-a1acc.web.app/`.

## 3. Live Online Headless Chrome Verification

Executed end-to-end Playwright verification against the production bundle served via `vite preview` in headless Google Chrome (`1440×900` desktop and `390×844` mobile) with live Open-Meteo and OpenStreetMap connectivity:

- **Mandatory Location Onboarding:** Verified `#loc-query-input` modal appears on fresh launch, resolves real Open-Meteo city coordinates (`Bengaluru`), and locks live weather telemetry.
- **Observed Weather & Safe Spraying:** Verified live `20.5°C · 9.4 km/h` wind, `0.5 mm` observed 7-day rainfall, `4.95 mm` `ET₀`, UV index, sunrise/sunset, and `Safe Spraying Window Now` badge.
- **Leaflet Geo-Map & Nearby Services:** Verified interactive OpenStreetMap rendering with geo-tagged pins and live nearby `Plant Nursery (11.35 km)` discovery with Directions link. *(Note: public Overpass API returned a transient `502` on the primary endpoint, which automatically fell back cleanly to OpenStreetMap Nominatim without crashing or looping.)*
- **Page Errors:** `0` uncaught page errors.
- **Mobile Responsiveness (`390×844`):** Verified `mobileOverflow: false` (zero horizontal overflow).
- **Screenshots Captured:** Saved 16 verified screenshots under `docs/screenshots/` and embedded them in `README.md`.
