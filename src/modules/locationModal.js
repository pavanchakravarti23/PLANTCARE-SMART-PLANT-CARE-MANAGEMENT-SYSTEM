/**
 * Live Location Onboarding & Switcher Modal.
 * Uses Browser GPS + OpenStreetMap Nominatim Reverse Geocoding
 * and Open-Meteo Village/City Search.
 */

import { reverseGeocodeLocation } from '../services/nearbyServices.js';
import { store } from '../services/store.js';
import { searchWeatherLocation } from '../services/weather.js';
import { escapeHtml } from '../utils/helpers.js';
import { closeModal, iconSpan, mountIcons, openModal, showToast } from '../utils/ui.js';

export function openLocationSetupModal({ required = false } = {}) {
  const currentLoc = store.getState().settings?.weatherLocation;

  openModal(
    required ? 'Set Your Live Location to Continue' : 'Change Live Location',
    `
      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="notice-banner">
          ${iconSpan('map-pin')}
          <div>
            <strong>Hyperlocal Online Data:</strong> PlantCare uses your location for real-time Open-Meteo
            observed rainfall, live spraying wind checks, nearby agricultural offices & nurseries, and community map pins.
          </div>
        </div>

        <div style="padding:12px; background:var(--bg-sage-soft); border-radius:var(--radius-sm); display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <div>
            <strong>Detect Current GPS Location</strong>
            <div class="muted-text" style="font-size:0.8rem;">Uses browser GPS + OpenStreetMap to detect Village, District & Pin Code.</div>
          </div>
          <button class="btn btn-primary btn-sm" type="button" id="loc-gps-btn">
            ${iconSpan('compass')} Use My GPS
          </button>
        </div>

        <form id="loc-search-form">
          <label class="form-label" for="loc-query-input">Or Search Area, Cross, Landmark, Pincode, or City</label>
          <div style="display:flex; gap:8px; margin-top:6px;">
            <input class="form-control" id="loc-query-input" type="text" required
              placeholder="e.g., Channasandra Cross 560098, Koramangala, Kolar..."
              value="${escapeHtml(currentLoc?.name || '')}" />
            <button class="btn btn-secondary" type="submit" id="loc-search-btn">Search</button>
          </div>
        </form>

        <div id="loc-results-box" class="task-list"></div>
        <p class="form-error" id="loc-error" hidden></p>

        <div class="form-actions" style="margin-top:4px;">
          ${
            required
              ? `<button class="btn btn-ghost btn-sm" type="button" id="loc-use-default">Continue with ${escapeHtml(
                  currentLoc?.name || 'Bengaluru'
                )}</button>`
              : `<button class="btn btn-secondary" type="button" id="loc-cancel-btn">Cancel</button>`
          }
        </div>
      </div>
    `,
    (bodyEl) => {
      mountIcons(bodyEl);
      const errEl = bodyEl.querySelector('#loc-error');
      const resultsBox = bodyEl.querySelector('#loc-results-box');
      const gpsBtn = bodyEl.querySelector('#loc-gps-btn');

      bodyEl.querySelector('#loc-cancel-btn')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#loc-use-default')?.addEventListener('click', async () => {
        if (currentLoc) {
          closeModal();
          await store.confirmUserLocation(currentLoc);
          showToast(`Location set to ${currentLoc.name}.`, 'success');
        }
      });

      gpsBtn?.addEventListener('click', () => {
        errEl.hidden = true;
        if (!navigator.geolocation) {
          errEl.textContent = 'Geolocation is not supported by this browser.';
          errEl.hidden = false;
          return;
        }
        gpsBtn.disabled = true;
        gpsBtn.textContent = 'Detecting...';
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              const resolved = await reverseGeocodeLocation(pos.coords.latitude, pos.coords.longitude);
              closeModal();
              await store.confirmUserLocation(resolved);
              showToast(`Location locked: ${resolved.name}`, 'success');
            } catch {
              const fallbackLoc = {
                name: `GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude
              };
              closeModal();
              await store.confirmUserLocation(fallbackLoc);
              showToast(`GPS coordinates locked (${fallbackLoc.name}).`, 'success');
            }
          },
          () => {
            gpsBtn.disabled = false;
            gpsBtn.textContent = 'Use My GPS';
            errEl.textContent = 'Location permission denied. Please search your city or village below.';
            errEl.hidden = false;
          },
          { timeout: 10000, enableHighAccuracy: true }
        );
      });

      bodyEl.querySelector('#loc-search-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        errEl.hidden = true;
        const query = bodyEl.querySelector('#loc-query-input')?.value.trim();
        if (!query) return;
        resultsBox.innerHTML = '<span class="muted-text">Searching hyperlocal OpenStreetMap & geo coordinates...</span>';
        try {
          const matches = await searchWeatherLocation(query);
          if (matches.length === 0) {
            resultsBox.innerHTML = '<span class="muted-text">No matching locations found. Try adding your city or 6-digit pincode.</span>';
            return;
          }
          resultsBox.innerHTML = matches
            .map(
              (m, idx) => `
              <button type="button" class="task-row" style="text-align:left; width:100%;" data-pick-city="${idx}">
                <div class="task-row-main">
                  <div class="task-row-title">${escapeHtml(m.name)}</div>
                  <div class="task-row-sub">${
                    m.displayName && m.displayName !== m.name
                      ? `${escapeHtml(m.displayName.slice(0, 80))} · `
                      : ''
                  }Lat ${m.latitude.toFixed(5)}, Lon ${m.longitude.toFixed(5)}</div>
                </div>
                <span class="badge badge-upcoming">Select</span>
              </button>
            `
            )
            .join('');

          resultsBox.querySelectorAll('[data-pick-city]').forEach((btn) => {
            btn.addEventListener('click', async () => {
              const picked = matches[Number(btn.getAttribute('data-pick-city'))];
              closeModal();
              await store.confirmUserLocation(picked);
              showToast(`Location set to ${picked.name}`, 'success');
            });
          });
        } catch {
          resultsBox.innerHTML = '';
          errEl.textContent = 'Online geocoding service unreachable. Check your internet connection.';
          errEl.hidden = false;
        }
      });
    }
  );
}
