/**
 * Module 9: Settings, Weather Location, PWA App Install, Supabase Cloud Sync & Backup
 */

import { NotificationService } from '../services/notification.js';
import { store } from '../services/store.js';
import {
  RealtimeSyncService,
  getSavedSupabaseConfig,
  isCloudConfigured,
  saveSupabaseConfig
} from '../services/supabaseClient.js';
import { searchWeatherLocation } from '../services/weather.js';
import { getTodayLocal } from '../utils/dateUtils.js';
import { downloadJsonFile, escapeHtml } from '../utils/helpers.js';
import { confirmDialog, iconSpan, mountIcons, showToast } from '../utils/ui.js';

export function renderSettingsView(container) {
  const state = store.getState();
  const { settings, meta } = state;
  const notifSupported = NotificationService.isSupported();
  const notifPermission = NotificationService.getPermission();
  const sbConfig = getSavedSupabaseConfig();
  const cloudReady = isCloudConfigured();

  container.innerHTML = `
    <div class="notice-banner" style="margin-bottom:20px;">
      ${iconSpan('shield-check')}
      <div>
        <strong>Storage & Real-Time Sync Architecture:</strong> Personal plants, schedules, and growth photos persist locally
        in browser LocalStorage & IndexedDB for offline-first speed. Live weather uses Open-Meteo (zero API keys), and
        community Farmer ↔ Officer sync runs via cross-tab BroadcastChannel or live Supabase Realtime when connected below.
      </div>
    </div>

    <div class="grid-2" style="margin-bottom:20px;">
      <section class="card">
        <h3 class="section-title" style="margin-bottom:14px;">Profile, Role & Weather Location</h3>
        <form id="settings-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="set-display-name">Display Name</label>
              <input class="form-control" id="set-display-name" name="displayName" type="text" maxlength="60"
                value="${escapeHtml(settings.displayName)}" required />
            </div>

            <div class="form-group">
              <label class="form-label" for="set-role">Workspace Role</label>
              <select class="form-control" id="set-role" name="role">
                <option value="citizen" ${settings.role === 'citizen' ? 'selected' : ''}>Citizen / Home Gardener</option>
                <option value="farmer" ${settings.role === 'farmer' ? 'selected' : ''}>Farmer</option>
                <option value="officer" ${settings.role === 'officer' ? 'selected' : ''}>Agricultural Officer</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="set-theme">Theme Surface</label>
              <select class="form-control" id="set-theme" name="theme">
                <option value="light" ${settings.theme === 'light' ? 'selected' : ''}>Botanical Cream (Default)</option>
                <option value="soft-sage" ${settings.theme === 'soft-sage' ? 'selected' : ''}>Soft Sage Wash</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="set-date-format">Date Format</label>
              <select class="form-control" id="set-date-format" name="dateFormat">
                <option value="DD MMM YYYY" ${
                  settings.preferences.dateFormat === 'DD MMM YYYY' ? 'selected' : ''
                }>25 Nov 2026</option>
                <option value="YYYY-MM-DD" ${
                  settings.preferences.dateFormat === 'YYYY-MM-DD' ? 'selected' : ''
                }>2026-11-25</option>
                <option value="MM/DD/YYYY" ${
                  settings.preferences.dateFormat === 'MM/DD/YYYY' ? 'selected' : ''
                }>11/25/2026</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="set-time-format">Time Format</label>
              <select class="form-control" id="set-time-format" name="timeFormat">
                <option value="12h" ${settings.preferences.timeFormat === '12h' ? 'selected' : ''}>12-hour (8:00 AM)</option>
                <option value="24h" ${settings.preferences.timeFormat === '24h' ? 'selected' : ''}>24-hour (08:00)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="set-notif-enabled">Browser Notifications</label>
              <select class="form-control" id="set-notif-enabled" name="notificationsEnabled">
                <option value="false" ${!settings.notificationsEnabled ? 'selected' : ''}>In-app reminders only</option>
                <option value="true" ${settings.notificationsEnabled ? 'selected' : ''}>Browser + In-app alerts</option>
              </select>
              <span class="form-hint">Permission status: <strong>${escapeHtml(notifPermission)}</strong></span>
            </div>

            <div class="form-group full-width">
              <label class="form-label" for="set-weather-city">Weather & ET₀ Forecast City / Village</label>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <input class="form-control" id="set-weather-city" type="text" style="flex:1; min-width:180px;"
                  value="${escapeHtml(settings.weatherLocation?.name || 'Bengaluru, Karnataka, India')}"
                  placeholder="Enter city or town name..." />
                <button class="btn btn-secondary btn-sm" type="button" id="set-weather-search">Lookup</button>
                <button class="btn btn-secondary btn-sm" type="button" id="set-weather-gps">Use GPS</button>
              </div>
              <div id="set-weather-results" style="margin-top:6px;"></div>
            </div>
          </div>

          <div class="form-actions">
            ${
              notifSupported
                ? `<button class="btn btn-secondary" type="button" id="set-test-notif">
                    ${iconSpan('bell')} Test Notification
                  </button>`
                : ''
            }
            <button class="btn btn-primary" type="submit">Save Preferences</button>
          </div>
        </form>
      </section>

      <section class="card">
        <h3 class="section-title" style="margin-bottom:14px;">Install App (PWA) & Supabase Cloud Sync</h3>
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div style="padding:12px; background:var(--bg-sage-soft); border-radius:var(--radius-sm);">
            <strong>${iconSpan('smartphone')} Install PlantCare on Mobile or Laptop</strong>
            <p class="muted-text" style="margin:4px 0 10px;">
              PlantCare is a Progressive Web App (PWA). Install it from Chrome/Edge onto Windows Desktop or Android Home Screen for standalone app window + offline shell support.
            </p>
            <button class="btn btn-primary btn-sm" type="button" id="set-pwa-install">
              ${iconSpan('smartphone')} ${store.deferredInstallPrompt ? 'Install PlantCare App Now' : 'How to Install App'}
            </button>
          </div>

          <form id="supabase-config-form" style="padding:12px; background:var(--bg-subtle); border-radius:var(--radius-sm);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <strong>Supabase Real-Time Cloud Sync (Free Tier)</strong>
              <span class="badge ${cloudReady ? 'badge-completed' : 'badge-neutral'}">
                ${cloudReady ? 'Configured' : 'Local / Tab Sync'}
              </span>
            </div>
            <p class="muted-text" style="margin:0 0 10px; font-size:0.8rem;">
              Run <code>supabase/schema.sql</code> in your Supabase SQL Editor and paste your Project URL + Anon Key below for live multi-device Farmer ↔ Officer sync.
            </p>
            <div class="form-grid">
              <div class="form-group full-width">
                <label class="form-label" for="sb-url">Supabase Project URL</label>
                <input class="form-control" id="sb-url" type="url" placeholder="https://xyzcompany.supabase.co"
                  value="${escapeHtml(sbConfig.url)}" />
              </div>
              <div class="form-group full-width">
                <label class="form-label" for="sb-key">Supabase Anon Public Key</label>
                <input class="form-control" id="sb-key" type="password" placeholder="eyJhbGciOi..."
                  value="${escapeHtml(sbConfig.anonKey)}" />
              </div>
            </div>
            <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
              <button class="btn btn-secondary btn-sm" type="submit">Save Cloud Credentials</button>
              ${
                cloudReady
                  ? `<button class="btn btn-secondary btn-sm" type="button" id="sb-sync-now">Sync Now</button>`
                  : ''
              }
            </div>
          </form>
        </div>
      </section>
    </div>

    <section class="card">
      <h3 class="section-title" style="margin-bottom:14px;">Data Backup, Demo & Reset</h3>
      <div class="grid-2">
        <div style="padding:12px; background:var(--bg-subtle); border-radius:var(--radius-sm);">
          <strong>Export Application Data (JSON)</strong>
          <p class="muted-text" style="margin:4px 0 10px;">
            Downloads plants, plots, adopted trees, reports, advisories, tasks, rewards, and photos.
          </p>
          <button class="btn btn-secondary btn-sm" type="button" id="set-export-btn">
            ${iconSpan('download')} Export JSON Backup
          </button>
        </div>

        <div style="padding:12px; background:var(--bg-subtle); border-radius:var(--radius-sm);">
          <strong>Import Backup Data (JSON)</strong>
          <p class="muted-text" style="margin:4px 0 10px;">
            Validates backup schema before replacing current browser data.
          </p>
          <input type="file" id="set-import-file" accept="application/json,.json" hidden />
          <button class="btn btn-secondary btn-sm" type="button" id="set-import-btn">
            ${iconSpan('upload')} Import JSON Backup
          </button>
        </div>

        <div style="padding:12px; background:var(--bg-subtle); border-radius:var(--radius-sm);">
          <strong>Sample Demonstration Data</strong>
          <p class="muted-text" style="margin:4px 0 10px;">
            ${
              meta?.demoLoaded
                ? 'Sample garden, plots, civic saplings, and advisories are currently loaded.'
                : 'Load 5 sample plants, 2 farmer plots, 2 civic trees, and officer advisories.'
            }
          </p>
          <button class="btn btn-secondary btn-sm" type="button" id="set-load-demo">
            ${iconSpan('sparkles')} ${meta?.demoLoaded ? 'Reset Demo Data' : 'Load Demo Data'}
          </button>
        </div>

        <div style="padding:12px; background:var(--danger-bg); border:1px solid #EBC3BB; border-radius:var(--radius-sm);">
          <strong style="color:var(--danger);">Danger Zone — Reset Application Data</strong>
          <p class="muted-text" style="margin:4px 0 10px;">
            Permanently deletes all local plants, plots, schedules, photos, and rewards on this browser.
          </p>
          <button class="btn btn-danger btn-sm" type="button" id="set-reset-all">
            ${iconSpan('rotate-ccw')} Reset All Data
          </button>
        </div>
      </div>
    </section>
  `;

  mountIcons(container);

  const form = container.querySelector('#settings-form');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const displayName = form.displayName.value.trim() || 'Gardener';
    const role = form.role.value;
    const theme = form.theme.value;
    const dateFormat = form.dateFormat.value;
    const timeFormat = form.timeFormat.value;
    let notificationsEnabled = form.notificationsEnabled.value === 'true';

    if (notificationsEnabled && NotificationService.isSupported() && NotificationService.getPermission() === 'default') {
      const perm = await NotificationService.requestPermission();
      notificationsEnabled = perm.granted;
    }

    store.updateSettings({
      displayName,
      role,
      theme,
      notificationsEnabled,
      preferences: { dateFormat, timeFormat }
    });

    document.body.classList.toggle('theme-soft-sage', theme === 'soft-sage');
    showToast('Preferences saved.', 'success');
  });

  container.querySelector('#set-weather-search')?.addEventListener('click', async () => {
    const query = container.querySelector('#set-weather-city')?.value;
    const resultsBox = container.querySelector('#set-weather-results');
    if (!query || !resultsBox) return;
    resultsBox.innerHTML = '<span class="muted-text">Searching Open-Meteo locations...</span>';
    try {
      const matches = await searchWeatherLocation(query);
      if (matches.length === 0) {
        resultsBox.innerHTML = '<span class="muted-text">No matching towns/cities found.</span>';
        return;
      }
      resultsBox.innerHTML = matches
        .map(
          (m, idx) =>
            `<button type="button" class="btn btn-ghost btn-sm" data-pick-loc="${idx}">${escapeHtml(m.name)}</button>`
        )
        .join(' ');
      resultsBox.querySelectorAll('[data-pick-loc]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const picked = matches[Number(btn.getAttribute('data-pick-loc'))];
          store.updateSettings({ weatherLocation: picked });
          await store.refreshWeather(true);
          showToast(`Weather location set to ${picked.name}.`, 'success');
        });
      });
    } catch {
      resultsBox.innerHTML = '<span class="form-error">Unable to reach Open-Meteo geocoding right now.</span>';
    }
  });

  container.querySelector('#set-weather-gps')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation is unavailable.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        store.updateSettings({
          weatherLocation: {
            name: `GPS (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude
          }
        });
        await store.refreshWeather(true);
        showToast('Live weather synced to GPS coordinates.', 'success');
      },
      () => showToast('Location permission denied.', 'error')
    );
  });

  container.querySelector('#set-pwa-install')?.addEventListener('click', async () => {
    if (store.deferredInstallPrompt) {
      store.deferredInstallPrompt.prompt();
      const choice = await store.deferredInstallPrompt.userChoice;
      store.deferredInstallPrompt = null;
      if (choice?.outcome === 'accepted') showToast('PlantCare installed!', 'success');
      return;
    }
    showToast(
      'In Chrome/Edge, click the "Install PlantCare" icon in the address bar (or Menu -> Install App).',
      'info'
    );
  });

  container.querySelector('#supabase-config-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = container.querySelector('#sb-url').value;
    const key = container.querySelector('#sb-key').value;
    const res = saveSupabaseConfig(url, key);
    if (res.configured) {
      store.initRealtimeSync();
      await store.syncCommunityFromCloud();
      showToast('Supabase cloud sync connected!', 'success');
    } else {
      showToast('Cleared Supabase credentials; using local sync.', 'info');
    }
    renderSettingsView(container);
  });

  container.querySelector('#sb-sync-now')?.addEventListener('click', async () => {
    const ok = await store.syncCommunityFromCloud();
    showToast(ok ? 'Synced community reports & advisories from Supabase!' : 'Sync unavailable — check schema/keys.', ok ? 'success' : 'error');
  });

  container.querySelector('#set-test-notif')?.addEventListener('click', async () => {
    const perm = await NotificationService.requestPermission();
    if (!perm.granted) {
      showToast('Notification permission denied or dismissed.', 'error');
      return;
    }
    NotificationService.notify(
      'PlantCare Test Alert',
      'Browser notifications are working while PlantCare is open.',
      null,
      true
    );
    showToast('Sent test browser notification.', 'success');
  });

  container.querySelector('#set-export-btn')?.addEventListener('click', async () => {
    try {
      const bundle = await store.exportBundle();
      downloadJsonFile(`plantcare-backup-${getTodayLocal()}.json`, bundle);
      showToast('Backup JSON exported.', 'success');
    } catch {
      showToast('Failed to export data.', 'error');
    }
  });

  const importInput = container.querySelector('#set-import-file');
  container.querySelector('#set-import-btn')?.addEventListener('click', () => importInput?.click());
  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const countPlants = parsed?.data?.plants?.length ?? parsed?.plants?.length ?? 0;

      const confirmed = await confirmDialog({
        title: 'Import Backup Data?',
        message: `Validated JSON backup (${countPlants} plants). Importing will replace your current browser data.`,
        confirmLabel: 'Import & Replace'
      });

      if (confirmed) {
        await store.importBundle(parsed);
        showToast('Backup imported successfully!', 'success');
      }
    } catch (err) {
      showToast(err?.message || 'Invalid JSON backup file.', 'error');
    } finally {
      importInput.value = '';
    }
  });

  container.querySelector('#set-load-demo')?.addEventListener('click', async () => {
    const hasExisting = state.plants.length > 0;
    if (hasExisting) {
      const ok = await confirmDialog({
        title: meta?.demoLoaded ? 'Reset Demo Data?' : 'Replace Current Data with Demo Data?',
        message:
          'Loading demo data replaces current plants, plots, and tasks with the sample dataset. Export a backup first if you want to keep current data.',
        confirmLabel: meta?.demoLoaded ? 'Reset Demo Data' : 'Load Demo Data'
      });
      if (!ok) return;
    }
    await store.resetDemoData();
    showToast('Sample garden & community data loaded.', 'success');
  });

  container.querySelector('#set-reset-all')?.addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Reset All Application Data?',
      message:
        'This action cannot be undone. All plants, plots, trees, tasks, growth photos, and reward points will be permanently erased from this browser.',
      confirmLabel: 'Erase Everything',
      danger: true
    });
    if (ok) {
      await store.resetAllData();
      document.body.classList.remove('theme-soft-sage');
      showToast('All local PlantCare data cleared.', 'info');
    }
  });

  // Unused import guard
  void RealtimeSyncService;
}
