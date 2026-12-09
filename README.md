# PlantCare — Smart Plant Care Management System

**Tagline:** *Grow Better, Care Smarter.*

- **Live Public Web App:** https://varti-a1acc.web.app/
- **Sitemap & Robots (Search Indexing Ready):** `https://varti-a1acc.web.app/sitemap.xml` · `https://varti-a1acc.web.app/robots.txt`

### Quick Access via QR Code

Scan to launch **PlantCare** directly on mobile or laptop:

<img src="docs/plantcare-qr-code.png" alt="PlantCare Live App QR Code" width="200" />

![PlantCare Share & QR Modal](docs/screenshots/share-qr.png)

PlantCare is a modern, responsive, browser-based Plant Care Management System designed for home gardeners, farmers, and agricultural officers. It enables users to organise plants and crop plots, receive live Open-Meteo safe-spraying & irrigation guidance, plot 5 km verified pest outbreak zones, dictate field notes across 16 Indian languages with live bracketed English translations, track plant growth through photo diaries, and monitor community saplings without requiring IoT hardware.

---

## Problem Statement

Home gardeners and beginner plant caretakers frequently struggle to keep track of different watering, fertilising, pruning, and sunlight routines across multiple indoor and outdoor plants. Existing solutions are often either generic to-do lists lacking plant-specific scheduling logic or expensive IoT-sensor ecosystems that create a cost and setup barrier for everyday users.

## Project Objectives

1. Provide a clean, accessible, zero-hardware web application for multi-plant management.
2. Implement accurate local-date recurring care scheduling across month boundaries and leap years.
3. Build a priority-based reminder engine that highlights overdue and due-today tasks without auto-completing missed work.
4. Store plant and growth-diary photographs locally using browser **IndexedDB** while keeping lightweight structured records in **LocalStorage**.
5. Offer a transparent, rule-based plant care recommendation engine for common home plants.
6. Encourage consistent care habits through duplicate-proof reward points, streaks, and data-driven Chart.js analytics.

## Proposed Solution

PlantCare combines a modular ES6+ frontend with dual browser persistence (`LocalStorage` + `IndexedDB`), Chart.js visualisations, and a decoupled business-logic engine. Every calculation — task priority, recurring next-due date, streak counts, and dashboard statistics — is computed dynamically from stored user records.

## Main Features

- **Online-First & Live Location Onboarding:** Prompts for user GPS (reverse-geocoded via OpenStreetMap Nominatim to Village/District/Pin Code) or city/town search on launch, with a live online/offline connection guard.
- **3-Role Community Workspace (`Citizen` · `Farmer` · `Agricultural Officer`):** Switch roles seamlessly to manage home gardens, agricultural plots, civic Adopt-a-Tree saplings, and official ward advisories.
- **Observed Weather & 24-Hour Safe-Spraying Timeline:** Uses Open-Meteo's keyless API (`past_days=7` + hourly forecast) to display **actual observed 7-day rainfall (mm)**, **FAO-56 `ET₀`**, **Sunrise/Sunset/UV**, a live physics check for **Safe Spraying Windows** (`wind < 15 km/h`, dry, `< 34°C`), and a **24-hour visual safe-spray strip**.
- **5 km Outbreak Risk Radius & Geo-Map (`Leaflet` + Overpass):** Interactive OpenStreetMap plotting user location, Citizen Adopted Trees (with **90-Day Survival Audits**), Farmer Pest Reports, automatic **red 5 km quarantine risk rings (`L.circle`) & proximity alerts** on verified outbreaks, and real nearby **Plant Nurseries, Farm Shops & Agri Offices** queried live via OpenStreetMap Overpass + Nominatim.
- **Regional Voice Reporting & EN/HI/KN Language Switching:** Switch UI & speech recognition between **English (`EN`)**, **Hindi (`हिं`)**, and **Kannada (`ಕ`)**, and dictate field reports or growth diary notes hands-free using the Web Speech API (`SpeechRecognition`).
- **Crop Rotation & Soil Recovery Advisor + Measured Ledger:** Evaluates current vs previous season crop family (`Solanaceae`, `Brassicaceae`, etc.) to warn against same-family pest carryover and suggest nitrogen-fixing legume rotations, paired with measured irrigation logs (`L/min × min`), Crop Profit/Loss ledger (`₹` & `kg`), and Mandi prices.
- **Officer Bio-Control Queue & Searchable Field Solutions Archive:** Agricultural Officers verify geo-tagged reports, attach safe IPM bio-control guidance, promote verified fixes directly into Regional Advisories, and search the **Verified Field Solutions Archive**.
- **Supabase Cloud Auth, Storage & Realtime Sync:** Supports real photo uploads (`plantcare-media` bucket), email/password sign-in, and Postgres Realtime sync across Citizen, Farmer, and Officer devices ([docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)).
- **Core Plant Care Suite:** Dynamic Dashboard, My Plants CRUD with IndexedDB photos, Monthly/Weekly Care Calendar, Priority-Based Reminder Engine, Chronological Growth Diary with Before/After comparison, Rule-Based Care & Crop NPK/IPM Guide, Rewards & Streaks, and Printable Impact Insights.

## Technology Stack

- **Frontend:** HTML5, CSS3, JavaScript (ES6+ modules)
- **Build & Dev Server:** Vite 6
- **Visualisations:** Chart.js 4
- **Iconography:** Lucide (`lucide`)
- **Storage:** Web `localStorage` + `IndexedDB`
- **Browser APIs:** Date API, Web Notifications API, FileReader / Canvas API
- **Testing:** Vitest + JSDOM

## Architecture Overview

```mermaid
flowchart TD
    UI[Modular Views: Dashboard, Plants, Calendar, Reminders, Growth, Recommendations, Rewards, Insights, Settings]
    Store[Central Reactive Store: src/services/store.js]
    Engine[Pure Business Logic Engine: src/services/engine.js]
    Data[Rule-Based Knowledge Base: src/data/plantDatabase.js]
    DateUtils[Local Calendar Utils: src/utils/dateUtils.js]
    LS[(LocalStorage: Metadata, Tasks, Rewards, Settings)]
    IDB[(IndexedDB: Plant & Growth Photos)]
    Notif[Web Notifications Service]

    UI --> Store
    Store --> Engine
    Store --> LS
    Store --> IDB
    Store --> Notif
    Engine --> DateUtils
    UI --> Data
```

For full architectural details, see [docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md).

## Folder Structure

```text
PLANTCARE-SMART-PLANT-CARE-MANAGEMENT-SYSTEM/
├── index.html
├── package.json
├── vite.config.js
├── .gitignore
├── public/
│   ├── icons/
│   └── images/
├── src/
│   ├── main.js
│   ├── styles/
│   │   ├── main.css
│   │   ├── components.css
│   │   └── responsive.css
│   ├── modules/
│   │   ├── dashboard.js
│   │   ├── plants.js
│   │   ├── scheduler.js
│   │   ├── reminders.js
│   │   ├── growth.js
│   │   ├── recommendations.js
│   │   ├── rewards.js
│   │   ├── insights.js
│   │   ├── settings.js
│   │   └── modals.js
│   ├── services/
│   │   ├── store.js
│   │   ├── engine.js
│   │   ├── storage.js
│   │   ├── database.js
│   │   └── notification.js
│   ├── data/
│   │   └── plantDatabase.js
│   └── utils/
│       ├── dateUtils.js
│       ├── helpers.js
│       └── ui.js
├── tests/
│   ├── dateUtils.test.js
│   ├── domIntegration.test.js
│   ├── engine.test.js
│   └── storageAndRecommendations.test.js
└── docs/
    ├── PROJECT_OVERVIEW.md
    ├── SYSTEM_ARCHITECTURE.md
    ├── FEATURES.md
    ├── TECHNOLOGY_STACK.md
    ├── INSTALLATION_GUIDE.md
    ├── TESTING_REPORT.md
    ├── FUTURE_SCOPE.md
    └── screenshots/
```

## Installation & Running the Application

```bash
# 1. Clone the repository
git clone https://github.com/pavanchakravarti23/PLANTCARE-SMART-PLANT-CARE-MANAGEMENT-SYSTEM.git
cd PLANTCARE-SMART-PLANT-CARE-MANAGEMENT-SYSTEM

# 2. Install dependencies
npm install

# 3. Start the Vite development server
npm run dev

# 4. Run automated unit & integration tests
npm test

# 5. Build for production
npm run build
```

See [docs/INSTALLATION_GUIDE.md](docs/INSTALLATION_GUIDE.md) for detailed instructions.

## Screenshots

All screenshots below were captured from the live production bundle (`vite preview`) running in headless Chrome.

### 1. Live Location Onboarding & Online Dashboard
![PlantCare Location Onboarding](docs/screenshots/location-onboarding.png)
![PlantCare Dashboard](docs/screenshots/dashboard.png)

### 2. My Plants Inventory
![PlantCare My Plants](docs/screenshots/plants.png)

### 3. Live Geo-Map & Real Nearby Nurseries / Agri Services
![PlantCare Live Geo-Map](docs/screenshots/community-map.png)

### 4. Farmer Plots, Crop Rotation Advisor, Measured Water Log & Mandi Rates
![PlantCare Farmer Plots](docs/screenshots/community-plots.png)
![PlantCare Crop Ledger & Mandi](docs/screenshots/community-ledger.png)
![PlantCare Adopted Trees & Survival Audit](docs/screenshots/community-trees.png)

### 5. Agricultural Officer Verification Queue & Advisories
![PlantCare Officer Hub](docs/screenshots/community-officer.png)

### 5. Care Calendar & Daily Schedule
![PlantCare Care Calendar](docs/screenshots/calendar.png)

### 6. Priority-Based Reminder Centre
![PlantCare Reminders](docs/screenshots/reminders.png)

### 7. Growth Diary & Before-and-After Comparison
![PlantCare Growth Diary](docs/screenshots/growth-diary.png)

### 8. Rule-Based Plant Guide & Crop NPK Calculator
![PlantCare Recommendations](docs/screenshots/recommendations.png)
![PlantCare Crop NPK Calculator](docs/screenshots/agri-npk.png)

### 9. Rewards & Care Streaks
![PlantCare Rewards](docs/screenshots/rewards.png)

### 10. Impact, Insights & Printable Report
![PlantCare Care Insights](docs/screenshots/insights.png)

### 11. Settings, PWA Install & Supabase Cloud Sync
![PlantCare Settings](docs/screenshots/settings.png)

### 12. Mobile Responsive View (`390×844`)
<img src="docs/screenshots/mobile-dashboard.png" alt="PlantCare Mobile Dashboard" width="320" />

## Limitations

- **Rule-Based Recommendations:** The care recommendation module uses a structured static knowledge base rather than a trained AI/ML model and provides general starting guidance only.
- **No IoT Hardware / Sensors:** PlantCare v1 does not connect to soil moisture, light, or temperature sensors.
- **No Automated Disease Diagnosis:** PlantCare does not inspect photos to diagnose pests or plant diseases.
- **Local Browser Storage Only:** Data is persisted in the user's current browser (`localStorage` and `IndexedDB`) and is not automatically synchronised across devices or cloud accounts.
- **Browser Notification Scope:** Web Notifications require explicit user permission and only fire while the PlantCare web page is open in the browser (no background push server is used).

## Future Enhancements

See [docs/FUTURE_SCOPE.md](docs/FUTURE_SCOPE.md) for planned extensions including optional cloud sync, PWA offline caching with push notifications, seasonal weather adjustments, and optional sensor integrations.

## Project Documentation

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [System Architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Features Specification](docs/FEATURES.md)
- [Technology Stack](docs/TECHNOLOGY_STACK.md)
- [Installation Guide](docs/INSTALLATION_GUIDE.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [Supabase Cloud Sync & PWA Setup](docs/SUPABASE_SETUP.md)
- [Future Scope](docs/FUTURE_SCOPE.md)

## License

MIT License — see [LICENSE](LICENSE).
