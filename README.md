# PlantCare — Smart Plant Care Management System

**Tagline:** *Grow Better, Care Smarter.*

PlantCare is a modern, responsive, browser-based Plant Care Management System designed for home gardeners and indoor plant enthusiasts. It enables users to organise their plant collection, build recurring care schedules, prioritise reminders, maintain a photographic growth diary, consult rule-based botanical care guidance, and track care consistency through streaks and rewards — without requiring IoT hardware or cloud accounts.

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

- **3-Role Community Workspace (`Citizen` · `Farmer` · `Agricultural Officer`):** Switch roles seamlessly to manage home gardens, agricultural crop plots, public Adopt-a-Tree saplings, and official ward advisories.
- **Zero-Hardware Real-Time Smart Irrigation (`ET₀` + Rain-Guard):** Uses Open-Meteo's keyless forecast API (`et0_fao_evapotranspiration`, rain probability, and modeled topsoil moisture) to hold outdoor/crop watering before rain and log litres of water saved.
- **Field & Community Hub:** Farmers register crop plots and submit geo-tagged pest/stress reports; Agricultural Officers verify outbreaks in real time and broadcast official advisories; Citizens log public tree watering for civic points.
- **Crop NPK Calculator & IPM Symptom Triage:** Area-based fertiliser calculator (acres/hectares/sq.ft adjusted by Soil Health Card N/P/K/pH ratings) plus rule-based IPM first-aid & officer escalation checklist.
- **Installable PWA + Real-Time Sync:** Installable on Android and Windows Chrome/Edge (`manifest.webmanifest` + `sw.js`), with offline-first `LocalStorage` + `IndexedDB`, cross-tab `BroadcastChannel`, and optional free-tier **Supabase Realtime** cloud sync ([docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)).
- **Core Plant Care Suite:** Dynamic Dashboard, My Plants CRUD with IndexedDB photos, Monthly/Weekly Care Calendar, Priority-Based Reminder Engine, Chronological Growth Diary with Before/After comparison, Rewards & Streaks, and Printable Care & Impact Insights.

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

### 1. Dashboard & Weekly Progress
![PlantCare Dashboard](docs/screenshots/dashboard.png)

### 2. My Plants Inventory
![PlantCare My Plants](docs/screenshots/plants.png)

### 3. Farmer Plots & Zero-Hardware Smart Irrigation (`ET₀`)
![PlantCare Farmer Plots](docs/screenshots/community-plots.png)

### 4. Agricultural Officer Verification Queue & Advisories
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
