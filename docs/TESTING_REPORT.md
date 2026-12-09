# Testing & Verification Report — PlantCare Online

## 1. Automated Unit & DOM Integration Test Summary

All automated unit and DOM integration tests were executed using **Vitest (`vitest run`)** with **JSDOM** after the final code edit.

| Test File | Tests Passed | Scope Verified |
| :--- | :---: | :--- |
| `tests/dateUtils.test.js` | 5 / 5 | Leap-year validation, invalid date rejection, month-end clamping (`Jan 31 -> Feb 29/28`), local calendar day diffs, recurring next-due date anchoring, 42-day month grids |
| `tests/engine.test.js` | 6 / 6 | Plant CRUD & safe cascade deletion (including IndexedDB image IDs), priority sorting (`High` Overdue > `Medium` Today > `Normal` Upcoming), no auto-completion of overdue tasks, duplicate completion prevention, duplicate reward prevention, +20 daily sweep bonus, pause/snooze/skip rules, real 7-day streak & badge unlocking |
| `tests/storageAndRecommendations.test.js` | 5 / 5 | `localStorage` persistence & reload, graceful recovery from corrupted JSON, import schema validation, image format/size validation (JPG/PNG/WEBP ≤ 5 MB), rule-based recommendations across 10+ plants and category fallbacks |
| `tests/agriAndCommunity.test.js` | 7 / 7 | Observed 7-day rain & forecast irrigation holds, live safe-spraying window physics (`wind`, `rain`, `heat`), Haversine distance math, Soil Health Card NPK & pH calculator, IPM symptom triage, measured irrigation logs (`L/min × min`), crop financial ledger (`₹` & `kg` → net profit & cost/kg), verified Mandi rates, and v1/v2 backup backward compatibility |
| `tests/domIntegration.test.js` | 2 / 2 | Fresh-install empty state rendering, sample dataset load, rendering all 10 UI views & tabs (Live Map & Nearby Services, Plots & Water Log, Crop Ledger & Mandi, Trees, Officer Reports, NPK/IPM) without runtime errors, live task completion updating reward points in DOM, JSON export/import round-trip |
| **Total** | **25 / 25** | **5 / 5 test files passing** |

## 2. Production Build Verification

Executed `npm.cmd run build` (`vite build`) after the final code edit:

- **Status:** Passed (exit code `0`)
- **Modules Transformed:** 1,632 modules
- **Output Bundle:**
  - `dist/index.html` (`9.08 kB`)
  - `dist/assets/index-hl67Y2MO.css` (`38.47 kB`)
  - `dist/assets/index-OJ4tr0nT.js` (`892.30 kB`)

## 3. Live Online Headless Chrome Verification

Executed end-to-end Playwright verification against the production bundle served via `vite preview` in headless Google Chrome (`1440×900` desktop and `390×844` mobile) with live Open-Meteo and OpenStreetMap connectivity:

- **Mandatory Location Onboarding:** Verified `#loc-query-input` modal appears on fresh launch, resolves real Open-Meteo city coordinates (`Bengaluru`), and locks live weather telemetry.
- **Observed Weather & Safe Spraying:** Verified live `20.5°C · 9.4 km/h` wind, `0.5 mm` observed 7-day rainfall, `4.95 mm` `ET₀`, UV index, sunrise/sunset, and `Safe Spraying Window Now` badge.
- **Leaflet Geo-Map & Nearby Services:** Verified interactive OpenStreetMap rendering with geo-tagged pins and live nearby `Plant Nursery (11.35 km)` discovery with Directions link. *(Note: public Overpass API returned a transient `502` on the primary endpoint, which automatically fell back cleanly to OpenStreetMap Nominatim without crashing or looping.)*
- **Page Errors:** `0` uncaught page errors.
- **Mobile Responsiveness (`390×844`):** Verified `mobileOverflow: false` (zero horizontal overflow).
- **Screenshots Captured:** Saved 16 verified screenshots under `docs/screenshots/` and embedded them in `README.md`.
