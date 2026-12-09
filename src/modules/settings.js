/**
 * Module 9: Settings, Live Location, Supabase Auth & Cloud Sync, Agmarknet Key & Backup
 */

import { NotificationService } from '../services/notification.js';
import { store } from '../services/store.js';
import {
  RealtimeSyncService,
  getSavedSupabaseConfig,
  isCloudConfigured,
  saveSupabaseConfig
} from '../services/supabaseClient.js';
import { getTodayLocal } from '../utils/dateUtils.js';
import { downloadJsonFile, escapeHtml } from '../utils/helpers.js';
import { SUPPORTED_LANGUAGES } from '../utils/i18n.js';
import { confirmDialog, iconSpan, mountIcons, showToast } from '../utils/ui.js';
import { openLocationSetupModal } from './locationModal.js';
import { openShareQrModal } from './shareModal.js';

export function renderSettingsView(container) {
  const state = store.getState();
  const { settings, meta } = state;
  const notifSupported = NotificationService.isSupported();
  const notifPermission = NotificationService.getPermission();
  const sbConfig = getSavedSupabaseConfig();
  const cloudReady = isCloudConfigured();
  const cloudUser = store.cloudUser;

  container.innerHTML = `
    <div class="notice-banner" style="margin-bottom:20px;">
      ${iconSpan('wifi')}
      <div>
        <strong>Online Real-Time Architecture:</strong> PlantCare connects online to Open-Meteo (live observed rain, wind, ET₀),
        OpenStreetMap & Overpass (live maps, nearby nurseries & agri offices), and Supabase Realtime & Auth when configured below.
      </div>
    </div>

    <div class="grid-2" style="margin-bottom:20px;">
      <section class="card">
        <h3 class="section-title" style="margin-bottom:14px;">Profile, Role & Live Location</h3>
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
              <label class="form-label" for="set-language">Display & Voice Language</label>
              <select class="form-control" id="set-language" name="language">
                ${SUPPORTED_LANGUAGES.map(
                  (l) => `<option value="${escapeHtml(l.code)}" ${
                    (settings.language || 'en') === l.code ? 'selected' : ''
                  }>${escapeHtml(l.label)}</option>`
                ).join('')}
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

            <div class="form-group">
              <label class="form-label" for="set-particles-enabled">Interactive Botanical Ambience</label>
              <select class="form-control" id="set-particles-enabled" name="particlesEnabled">
                <option value="true" ${settings.particlesEnabled !== false ? 'selected' : ''}>Subtle Floating Leaves & Flowers (On)</option>
                <option value="false" ${settings.particlesEnabled === false ? 'selected' : ''}>Minimal Static Surface (Off)</option>
              </select>
            </div>

            <div class="form-group full-width">
              <label class="form-label">Active Confirmed Location</label>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:9px 12px; border:1px solid var(--border); border-radius:var(--radius-sm); background:var(--bg-subtle);">
                <span>${escapeHtml(settings.weatherLocation?.name || 'Not set')}</span>
                <button class="btn btn-secondary btn-sm" type="button" id="set-open-location">
                  ${iconSpan('map-pin')} Change Location
                </button>
              </div>
            </div>

            <div class="form-group full-width">
              <label class="form-label">Public Share Link &amp; Scannable QR Code</label>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:9px 12px; border:1px solid var(--border); border-radius:var(--radius-sm); background:var(--bg-subtle);">
                <span class="muted-text" style="font-size:0.84rem;">Open interactive QR code, copy share link, or download QR PNG for demos.</span>
                <button class="btn btn-secondary btn-sm" type="button" id="set-open-share-qr">
                  ${iconSpan('qr-code')} Show QR Code
                </button>
              </div>
            </div>

            <div class="form-group full-width">
              <label class="form-label" for="set-datagov-key">Optional India Agmarknet API Key (data.gov.in)</label>
              <input class="form-control" id="set-datagov-key" name="dataGovApiKey" type="password"
                placeholder="Optional free key from data.gov.in for live Mandi rates..."
                value="${escapeHtml(settings.dataGovApiKey || '')}" />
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
        <h3 class="section-title" style="margin-bottom:14px;">Supabase Cloud Realtime & Account</h3>
        <div style="display:flex; flex-direction:column; gap:14px;">
          <form id="supabase-config-form" style="padding:12px; background:var(--bg-subtle); border-radius:var(--radius-sm);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <strong>Supabase Project Connection</strong>
              <span class="badge ${cloudReady ? 'badge-completed' : 'badge-neutral'}">
                ${cloudReady ? 'Cloud Connected' : 'Local / Cross-Tab Sync'}
              </span>
            </div>
            <p class="muted-text" style="margin:0 0 10px; font-size:0.8rem;">
              Run <code>supabase/schema.sql</code> in Supabase SQL Editor and paste your Project URL + Anon Key for live cross-device Farmer ↔ Officer sync & cloud photo storage.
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
                  ? `<button class="btn btn-secondary btn-sm" type="button" id="sb-sync-now">Sync Cloud Now</button>`
                  : ''
              }
            </div>
          </form>

          <div style="padding:12px; background:var(--bg-sage-soft); border-radius:var(--radius-sm);">
            <strong>Supabase User Authentication</strong>
            ${
              cloudUser
                ? `<p class="muted-text" style="margin:4px 0 10px;">Signed in as <strong>${escapeHtml(
                    cloudUser.email
                  )}</strong></p>
                  <button class="btn btn-secondary btn-sm" type="button" id="sb-signout-btn">Sign Out</button>`
                : `<p class="muted-text" style="margin:4px 0 10px; font-size:0.8rem;">
                    ${
                      cloudReady
                        ? 'Sign in or create an account to tag reports and advisories to your verified email.'
                        : 'Configure Supabase credentials above first to enable cloud sign-in.'
                    }
                  </p>
                  <div class="form-grid">
                    <div class="form-group">
                      <input class="form-control" id="sb-auth-email" type="email" placeholder="Email address" />
                    </div>
                    <div class="form-group">
                      <input class="form-control" id="sb-auth-pass" type="password" placeholder="Password (6+ chars)" />
                    </div>
                  </div>
                  <div style="display:flex; gap:8px; margin-top:8px;">
                    <button class="btn btn-primary btn-sm" type="button" id="sb-signin-btn" ${
                      cloudReady ? '' : 'disabled'
                    }>Sign In</button>
                    <button class="btn btn-secondary btn-sm" type="button" id="sb-signup-btn" ${
                      cloudReady ? '' : 'disabled'
                    }>Create Account</button>
                  </div>`
            }
          </div>
        </div>
      </section>
    </div>

    <section class="card">
      <h3 class="section-title" style="margin-bottom:14px;">Data Backup, Demo & Reset</h3>
      <div class="grid-2">
        <div style="padding:12px; background:var(--bg-subtle); border-radius:var(--radius-sm);">
          <strong>Export Application Data (JSON)</strong>
          <p class="muted-text" style="margin:4px 0 10px;">
            Downloads plants, plots, irrigation logs, crop ledger, adopted trees, reports, advisories, and photos.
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
                ? 'Sample garden, plots, irrigation logs, ledger, trees, and advisories are loaded.'
                : 'Load sample plants, farmer plots, crop ledger, civic trees, and officer advisories.'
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

  container.querySelector('#set-open-location')?.addEventListener('click', () => openLocationSetupModal());
  container.querySelector('#set-open-share-qr')?.addEventListener('click', () => openShareQrModal());

  const form = container.querySelector('#settings-form');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const displayName = form.displayName.value.trim() || 'Gardener';
    const role = form.role.value;
    const theme = form.theme.value;
    const language = form.language?.value || 'en';
    const dateFormat = form.dateFormat.value;
    const timeFormat = form.timeFormat.value;
    const dataGovApiKey = form.dataGovApiKey.value.trim();
    const particlesEnabled = form.particlesEnabled?.value !== 'false';
    let notificationsEnabled = form.notificationsEnabled.value === 'true';

    if (notificationsEnabled && NotificationService.isSupported() && NotificationService.getPermission() === 'default') {
      const perm = await NotificationService.requestPermission();
      notificationsEnabled = perm.granted;
    }

    store.updateSettings({
      displayName,
      role,
      theme,
      language,
      particlesEnabled,
      dataGovApiKey,
      notificationsEnabled,
      preferences: { dateFormat, timeFormat }
    });

    document.body.classList.toggle('theme-soft-sage', theme === 'soft-sage');
    showToast('Preferences saved.', 'success');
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
    showToast(ok ? 'Synced community data from Supabase!' : 'Sync failed — check schema/keys.', ok ? 'success' : 'error');
  });

  container.querySelector('#sb-signin-btn')?.addEventListener('click', async () => {
    const email = container.querySelector('#sb-auth-email')?.value.trim();
    const pass = container.querySelector('#sb-auth-pass')?.value;
    try {
      const user = await RealtimeSyncService.signIn(email, pass);
      store.cloudUser = user;
      showToast(`Signed in as ${user.email}`, 'success');
      renderSettingsView(container);
    } catch (err) {
      showToast(err?.message || 'Sign in failed.', 'error');
    }
  });

  container.querySelector('#sb-signup-btn')?.addEventListener('click', async () => {
    const email = container.querySelector('#sb-auth-email')?.value.trim();
    const pass = container.querySelector('#sb-auth-pass')?.value;
    try {
      const user = await RealtimeSyncService.signUp(email, pass, {
        displayName: state.settings.displayName,
        role: state.settings.role
      });
      store.cloudUser = user;
      showToast('Account created! Check email if confirmation is enabled.', 'success');
      renderSettingsView(container);
    } catch (err) {
      showToast(err?.message || 'Sign up failed.', 'error');
    }
  });

  container.querySelector('#sb-signout-btn')?.addEventListener('click', async () => {
    await RealtimeSyncService.signOut();
    store.cloudUser = null;
    showToast('Signed out of Supabase.', 'info');
    renderSettingsView(container);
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
}
