# Supabase Real-Time Cloud Sync & PWA Setup Guide

PlantCare 2.0 works out of the box with local browser persistence (`LocalStorage` + `IndexedDB`), live **Open-Meteo** weather/evapotranspiration (`ET₀`), and cross-tab `BroadcastChannel` sync. To enable **real-time multi-device sync** between Farmers, Citizens, and Agricultural Officers on separate phones and laptops, connect a free **Supabase** project:

## 1. Create a Free Supabase Project

1. Visit https://supabase.com/dashboard and create a free project.
2. Open **SQL Editor** in the left sidebar.
3. Copy and run the contents of [supabase/schema.sql](../supabase/schema.sql).
   This creates `public.community_reports`, `public.officer_advisories`, Row-Level Security policies, and enables `supabase_realtime`.

## 2. Connect PlantCare to Supabase

1. In Supabase, open **Project Settings → API** and copy your **Project URL** and **anon public key**.
2. Open PlantCare → **Settings → Supabase Real-Time Cloud Sync**, paste both values, and click **Save Cloud Credentials** (or define `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in a `.env` file).
3. Click **Sync Now** — Farmer field issue reports and Agricultural Officer advisories will now sync in real time across devices.

## 3. Installing PlantCare as an App (Mobile & Laptop)

- **Android (Chrome):** Open the deployed PlantCare URL → tap the **Install App** button (or Chrome Menu → *Install app*) to add it to your Android home screen in standalone mode.
- **Windows / Laptop (Chrome or Edge):** Click **Install App** in the top bar (or the install icon in the browser address bar) to run PlantCare as a standalone desktop window with offline shell caching via `public/sw.js`.
- **Optional Native `.apk` / `.exe` Packaging:** Because PlantCare builds to a standard static `dist/` bundle via Vite, you can wrap `dist/` with **Capacitor** (`npx cap add android`) for a signed Android `.apk` or **Electron** (`electron-builder`) for a Windows `.exe` installer without rewriting application code.
