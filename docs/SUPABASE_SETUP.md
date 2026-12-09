# Supabase Real-Time Cloud Sync, Auth & Agmarknet Setup Guide

PlantCare Online works immediately with live **Open-Meteo** weather/observed rainfall, **OpenStreetMap + Leaflet + Overpass/Nominatim** nearby agricultural service discovery, and cross-tab `BroadcastChannel` sync. To enable **real-time multi-device sync, user accounts, and cloud photo uploads** between Farmers, Citizens, and Agricultural Officers on separate phones and laptops, connect a free **Supabase** project:

## 1. Create a Free Supabase Project

1. Visit https://supabase.com/dashboard and create a free project.
2. Open **SQL Editor** in the left sidebar.
3. Copy and run the contents of [supabase/schema.sql](../supabase/schema.sql).
   This creates `community_reports`, `officer_advisories`, `adopted_trees`, `mandi_prices`, Row-Level Security policies, Realtime replication, and the public `plantcare-media` storage bucket.

## 2. Connect PlantCare to Supabase

1. In Supabase, open **Project Settings → API** and copy your **Project URL** and **anon public key**.
2. Open PlantCare → **Settings → Supabase Cloud Realtime & Account**, paste both values, and click **Save Cloud Credentials** (or define `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in a `.env` file).
3. Sign up or sign in under **Supabase User Authentication** and click **Sync Cloud Now**.

## 3. Optional Live Agmarknet Mandi Prices (India `data.gov.in`)

1. Register for a free API key at https://data.gov.in.
2. Paste your key into **Settings → Optional India Agmarknet API Key**.
3. Open **Field & Community Hub → Crop Ledger & Mandi → Sync Agmarknet** to fetch official government mandi price records filtered to your confirmed district/state.
