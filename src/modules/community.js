/**
 * Module 10: Field & Community Hub (100% Online, Location-Aware, Real-Data Workflows)
 * Tabs:
 *  1. Live Map & Nearby Services (Leaflet + OpenStreetMap + Overpass API real POIs)
 *  2. Farmer Plots & Actual Pump/Drip Irrigation Logger
 *  3. Crop Expense/Yield Ledger & Verified Mandi Rates
 *  4. Citizen Adopt-a-Tree (Geo-tagged + Cloud Photo Upload)
 *  5. Farmer <-> Agricultural Officer Reports & Advisories
 */

import L from 'leaflet';
import {
  AGRI_CROPS,
  CROP_STAGES,
  IRRIGATION_METHODS,
  SOIL_TYPES,
  SYMPTOM_CATALOG,
  recommendNextRotationCrop
} from '../data/agriKnowledgeBase.js';
import { computeCropFinancials, computeTreeSurvivalStats } from '../services/engine.js';
import { fetchInMapDirections, haversineKm } from '../services/nearbyServices.js';
import { store } from '../services/store.js';
import { computeSmartIrrigationAdvice } from '../services/weather.js';
import { formatDisplayDate, getTodayLocal } from '../utils/dateUtils.js';
import { escapeHtml, validateImageFile } from '../utils/helpers.js';
import { renderSpeechLangOptionsHtml, startVoiceDictation, t, translateElementTree } from '../utils/i18n.js';
import { closeModal, iconSpan, mountIcons, openModal, showToast } from '../utils/ui.js';
import { openLocationSetupModal } from './locationModal.js';

const communityUiState = {
  tab: null, // 'map' | 'plots' | 'ledger' | 'trees' | 'reports'
  reportSearch: '',
  reportFilter: 'all' // 'all' | 'verified'
};

let activeLeafletMap = null;
let activeRouteLayer = null;

export function destroyCommunityMap() {
  if (activeRouteLayer) {
    activeRouteLayer.remove();
    activeRouteLayer = null;
  }
  if (activeLeafletMap) {
    activeLeafletMap.remove();
    activeLeafletMap = null;
  }
}

async function plotInMapRoute(container, state, target) {
  const loc = state.settings?.weatherLocation || { latitude: 12.9716, longitude: 77.5946, name: 'Your Location' };
  const panel = container.querySelector('#inmap-directions-panel');
  if (!panel) return;

  panel.hidden = false;
  panel.innerHTML = `<span class="muted-text">Calculating in-map route to <strong>${escapeHtml(
    target.name
  )}</strong>...</span>`;

  const route = await fetchInMapDirections(loc.latitude, loc.longitude, target.latitude, target.longitude);

  if (activeLeafletMap && typeof L !== 'undefined') {
    if (activeRouteLayer) {
      activeRouteLayer.remove();
      activeRouteLayer = null;
    }
    const line = L.polyline(route.coordinates, {
      color: '#244C3A',
      weight: 5,
      opacity: 0.92,
      dashArray: route.mode === 'direct' ? '7 6' : null
    });
    const destMarker = L.circleMarker([target.latitude, target.longitude], {
      radius: 10,
      color: '#0F766E',
      fillColor: '#14B8A6',
      fillOpacity: 0.95
    }).bindPopup(`<strong>Destination: ${escapeHtml(target.name)}</strong><br/>${route.distanceKm} km (~${route.durationMin} min)`);

    activeRouteLayer = L.layerGroup([line, destMarker]).addTo(activeLeafletMap);
    try {
      activeLeafletMap.fitBounds(line.getBounds(), { padding: [36, 36] });
      destMarker.openPopup();
    } catch {
      // ignore in headless test DOM
    }
  }

  panel.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
      <div>
        <strong>In-Map Route: ${escapeHtml(target.name)}</strong>
        <div class="muted-text" style="font-size:0.78rem;">
          ${route.distanceKm} km · ~${route.durationMin} min (${
            route.mode === 'osrm' ? 'Road Route via OSM/OSRM' : 'Direct Line Route'
          })
        </div>
      </div>
      <button class="btn btn-ghost btn-sm" type="button" id="clear-inmap-route">Clear Route</button>
    </div>
    <ol class="directions-steps">
      ${route.steps.map((s) => `<li class="directions-step-item">${escapeHtml(s)}</li>`).join('')}
    </ol>
  `;

  panel.querySelector('#clear-inmap-route')?.addEventListener('click', () => {
    if (activeRouteLayer) {
      activeRouteLayer.remove();
      activeRouteLayer = null;
    }
    panel.hidden = true;
    panel.innerHTML = '';
  });

  translateElementTree(panel, state.settings?.language || 'en');
}

export function renderCommunityView(container) {
  destroyCommunityMap();

  const state = store.getState();
  const role = state.settings.role || 'citizen';
  const weather = store.getWeather();
  const dateFormat = state.settings.preferences.dateFormat;

  const activeTab =
    communityUiState.tab ||
    (role === 'officer' ? 'reports' : role === 'farmer' ? 'plots' : 'map');

  const pendingReports = (state.communityReports || []).filter((r) => r.status === 'pending').length;

  container.innerHTML = `
    <div class="toolbar">
      <div class="segmented-control" role="tablist" aria-label="Community & Field sections" style="flex-wrap:wrap;">
        <button class="segmented-btn ${activeTab === 'map' ? 'is-active' : ''}" type="button" data-comm-tab="map">
          ${iconSpan('map')} Live Map & Services
        </button>
        <button class="segmented-btn ${activeTab === 'plots' ? 'is-active' : ''}" type="button" data-comm-tab="plots">
          ${iconSpan('tractor')} Plots & Water Log (${(state.fieldPlots || []).length})
        </button>
        <button class="segmented-btn ${activeTab === 'ledger' ? 'is-active' : ''}" type="button" data-comm-tab="ledger">
          ${iconSpan('calculator')} Crop Ledger & Mandi
        </button>
        <button class="segmented-btn ${activeTab === 'trees' ? 'is-active' : ''}" type="button" data-comm-tab="trees">
          ${iconSpan('trees')} Adopt-a-Tree (${(state.adoptedTrees || []).length})
        </button>
        <button class="segmented-btn ${activeTab === 'reports' ? 'is-active' : ''}" type="button" data-comm-tab="reports">
          ${iconSpan('shield-alert')} Reports & Advisories ${
            pendingReports > 0 ? `(${pendingReports})` : ''
          }
        </button>
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        ${
          activeTab === 'map'
            ? `<button class="btn btn-secondary btn-sm" type="button" id="comm-change-loc">
                ${iconSpan('map-pin')} Change Location
              </button>
              <button class="btn btn-primary btn-sm" type="button" id="comm-scan-services">
                ${iconSpan('refresh-cw')} Scan Nearby Services
              </button>`
            : activeTab === 'plots'
              ? `<button class="btn btn-secondary btn-sm" type="button" id="comm-log-irrigation">
                  ${iconSpan('droplets')} Log Actual Watering
                </button>
                <button class="btn btn-primary btn-sm" type="button" id="comm-add-plot-btn">
                  ${iconSpan('plus')} Add Field Plot
                </button>`
              : activeTab === 'ledger'
                ? `<button class="btn btn-secondary btn-sm" type="button" id="comm-add-mandi-btn">
                    ${iconSpan('plus')} Post Mandi Rate
                  </button>
                  <button class="btn btn-primary btn-sm" type="button" id="comm-add-ledger-btn">
                    ${iconSpan('plus')} Log Expense / Sale
                  </button>`
                : activeTab === 'trees'
                  ? `<button class="btn btn-primary btn-sm" type="button" id="comm-add-tree-btn">
                      ${iconSpan('plus')} Adopt Tree
                    </button>`
                  : `<button class="btn btn-secondary btn-sm" type="button" id="comm-submit-report-btn">
                      ${iconSpan('send')} Report Field Issue
                    </button>
                    ${
                      role === 'officer'
                        ? `<button class="btn btn-primary btn-sm" type="button" id="comm-publish-adv-btn">
                            ${iconSpan('bell-ring')} Publish Official Advisory
                          </button>`
                        : ''
                    }`
        }
      </div>
    </div>

    ${
      activeTab === 'map'
        ? renderMapAndServicesHtml(state)
        : activeTab === 'plots'
          ? renderFarmerPlotsHtml(state, weather, dateFormat)
          : activeTab === 'ledger'
            ? renderLedgerAndMandiHtml(state, dateFormat)
            : activeTab === 'trees'
              ? renderAdoptedTreesHtml(state, dateFormat)
              : renderReportsAndAdvisoriesHtml(state, role, dateFormat)
    }
  `;

  mountIcons(container);

  container.querySelectorAll('[data-comm-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      communityUiState.tab = btn.getAttribute('data-comm-tab');
      renderCommunityView(container);
    });
  });

  if (activeTab === 'map') {
    mountLeafletMap(container, state);
    if (
      store.nearbyServices.length === 0 &&
      !store.nearbyLoading &&
      !store.nearbyAttempted &&
      store.isOnline
    ) {
      store.refreshNearbyServices();
    }
    container.querySelector('#comm-change-loc')?.addEventListener('click', () => openLocationSetupModal());
    container.querySelector('#comm-scan-services')?.addEventListener('click', async () => {
      await store.refreshNearbyServices();
      showToast('Updated nearby nurseries & agri offices from OpenStreetMap.', 'success');
    });
    container.querySelectorAll('[data-inmap-dir-lat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lat = Number(btn.getAttribute('data-inmap-dir-lat'));
        const lon = Number(btn.getAttribute('data-inmap-dir-lon'));
        const name = btn.getAttribute('data-inmap-dir-name') || 'Destination';
        plotInMapRoute(container, state, { latitude: lat, longitude: lon, name });
      });
    });
  }

  container.querySelector('#comm-add-plot-btn')?.addEventListener('click', openAddPlotModal);
  container.querySelector('#comm-log-irrigation')?.addEventListener('click', openIrrigationLogModal);
  container.querySelector('#comm-add-ledger-btn')?.addEventListener('click', openLedgerEntryModal);
  container.querySelector('#comm-add-mandi-btn')?.addEventListener('click', openMandiRateModal);
  container.querySelector('#comm-fetch-gov-mandi')?.addEventListener('click', async () => {
    try {
      const records = await store.fetchAgmarknetMandiPrices();
      showToast(`Loaded ${records.length} Agmarknet mandi records.`, 'success');
    } catch (err) {
      showToast(err?.message || 'Configure your free data.gov.in API key in Settings.', 'error');
    }
  });

  container.querySelector('#comm-add-tree-btn')?.addEventListener('click', openAddTreeModal);
  container.querySelector('#comm-submit-report-btn')?.addEventListener('click', openSubmitReportModal);
  container.querySelector('#comm-publish-adv-btn')?.addEventListener('click', openPublishAdvisoryModal);

  container.querySelectorAll('[data-plot-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteFieldPlot(btn.getAttribute('data-plot-delete'));
      showToast('Field plot removed.', 'info');
    });
  });

  container.querySelectorAll('[data-tree-water]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = store.logTreeWatering(btn.getAttribute('data-tree-water'));
      showToast(
        res.pointsAwarded > 0
          ? `Civic sapling watering logged (+${res.pointsAwarded} pts)!`
          : 'Sapling watering updated for today.',
        'success'
      );
    });
  });

  container.querySelectorAll('[data-tree-audit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openTreeAuditModal(btn.getAttribute('data-tree-audit'));
    });
  });

  const bindReportCardEvents = (scope) => {
    scope.querySelectorAll('[data-officer-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const reportId = btn.getAttribute('data-report-id');
        const status = btn.getAttribute('data-officer-action');
        const noteInput = scope.querySelector(`[data-officer-note="${reportId}"]`);
        const bioInput = scope.querySelector(`[data-officer-biocontrol="${reportId}"]`);
        const notes = noteInput ? noteInput.value.trim() : '';
        const bioControlAdvice = bioInput ? bioInput.value.trim() : '';
        await store.updateCommunityReportStatus(reportId, status, notes, bioControlAdvice);
        showToast(`Report marked as ${status}.`, 'success');
      });
    });

    scope.querySelectorAll('[data-promote-advisory]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const reportId = btn.getAttribute('data-promote-advisory');
        const rep = (store.getState().communityReports || []).find((r) => r.id === reportId);
        if (!rep) return;
        const bioInput = scope.querySelector(`[data-officer-biocontrol="${reportId}"]`);
        const noteInput = scope.querySelector(`[data-officer-note="${reportId}"]`);
        const bioAdvice = (bioInput?.value || rep.bioControlAdvice || '').trim();
        const notes = (noteInput?.value || rep.officerNotes || '').trim();
        const actionText = bioAdvice || notes || rep.description;
        await store.addOfficerAdvisory({
          title: `${rep.cropOrPlant} Bio-Control Alert — ${rep.locationWard}`,
          targetZone: rep.locationWard,
          targetCrop: rep.cropOrPlant,
          severity: rep.severity === 'high' ? 'alert' : 'watch',
          recommendedAction: actionText
        });
        showToast('Verified solution promoted to Official Regional Advisory!', 'success');
      });
    });
  };

  bindReportCardEvents(container);

  const reportSearchEl = container.querySelector('#report-archive-search');
  const reportFilterEl = container.querySelector('#report-archive-filter');
  const updateFilteredReports = () => {
    const listWrap = container.querySelector('#community-reports-list');
    if (!listWrap) return;
    const latestState = store.getState();
    listWrap.innerHTML = renderReportCardsHtml(
      latestState.communityReports || [],
      latestState.settings.role || 'citizen',
      latestState.settings.preferences.dateFormat,
      communityUiState.reportSearch,
      communityUiState.reportFilter
    );
    mountIcons(listWrap);
    bindReportCardEvents(listWrap);
  };

  reportSearchEl?.addEventListener('input', (e) => {
    communityUiState.reportSearch = e.target.value;
    updateFilteredReports();
  });
  reportFilterEl?.addEventListener('change', (e) => {
    communityUiState.reportFilter = e.target.value;
    updateFilteredReports();
  });
}

function renderMapAndServicesHtml(state) {
  const loc = state.settings?.weatherLocation || { name: 'Bengaluru', latitude: 12.9716, longitude: 77.5946 };
  const services = store.nearbyServices || [];
  const loading = store.nearbyLoading;
  const nearbyOutbreaks = store.getNearbyVerifiedOutbreaks(5);

  return `
    ${
      nearbyOutbreaks.length > 0
        ? `
          <div class="notice-banner is-danger" style="margin-bottom:14px;">
            ${iconSpan('alert-triangle')}
            <div>
              <strong>5 km Outbreak Risk Zone Alert:</strong>
              ${nearbyOutbreaks.length} verified outbreak(s) within 5 km — closest is
              <strong>${escapeHtml(nearbyOutbreaks[0].cropOrPlant)}</strong> at
              <strong>${nearbyOutbreaks[0].distanceKm} km</strong> (${escapeHtml(nearbyOutbreaks[0].locationWard)}).
              Red risk circle plotted on the map below.
            </div>
          </div>
        `
        : ''
    }
    <div class="notice-banner" style="margin-bottom:16px;">
      ${iconSpan('compass')}
      <div>
        <strong>Live Geo-Map (${escapeHtml(loc.name)}):</strong> Interactive OpenStreetMap showing real geo-tagged
        Farmer Pest Reports (with 5 km verified outbreak quarantine rings), Citizen Adopted Trees, and nearby physical Nurseries / Agri Offices via Overpass API.
      </div>
    </div>

    <div class="grid-2" style="align-items:start;">
      <section class="card" style="padding:12px;">
        <div id="community-leaflet-map" style="height:420px; width:100%; border-radius:10px; background:var(--bg-subtle);"></div>
        <div style="display:flex; gap:12px; flex-wrap:wrap; margin-top:10px; font-size:0.78rem; color:var(--muted);">
          <span><strong>Blue:</strong> Your Location</span>
          <span><strong>Red 5 km Circle:</strong> Verified Outbreak Risk Zone</span>
          <span><strong>Green:</strong> Adopted Trees</span>
          <span><strong>Teal:</strong> Nearby Nurseries & Agri Offices</span>
        </div>
        <div id="inmap-directions-panel" class="directions-panel" hidden></div>
      </section>

      <section class="card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Real Nearby Nurseries & Agri Services (${services.length})</h3>
            <p class="muted-text" style="margin:2px 0 0;">Within 15 km via OpenStreetMap Overpass API</p>
          </div>
        </div>
        ${
          loading
            ? `<p class="muted-text">Querying live OpenStreetMap Overpass POIs near ${escapeHtml(loc.name)}...</p>`
            : store.nearbyError
              ? `<p class="form-error">${escapeHtml(store.nearbyError)}</p>`
              : services.length === 0
                ? `<p class="muted-text">No tagged agricultural POIs returned yet in OpenStreetMap for this 15 km radius. Click "Scan Nearby Services" to retry.</p>`
                : `<div class="task-list" style="max-height:380px; overflow-y:auto;">
                    ${services
                      .map(
                        (s) => `
                        <div class="task-row">
                          <div class="task-row-main">
                            <div class="task-row-title">
                              <span>${escapeHtml(s.name)}</span>
                              <span class="badge badge-upcoming">${s.distanceKm} km</span>
                            </div>
                            <div class="task-row-sub">
                              <span>${escapeHtml(s.category)}</span>
                              <span>${escapeHtml(s.address)}</span>
                            </div>
                          </div>
                          <button
                            class="btn btn-secondary btn-sm"
                            type="button"
                            data-inmap-dir-lat="${s.latitude}"
                            data-inmap-dir-lon="${s.longitude}"
                            data-inmap-dir-name="${escapeHtml(s.name)}"
                          >
                            ${iconSpan('compass')} Directions
                          </button>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
        }
      </section>
    </div>
  `;
}

function mountLeafletMap(container, state) {
  const mapEl = container.querySelector('#community-leaflet-map');
  if (!mapEl) return;

  // Guard for JSDOM test environments without full SVG layout
  if (typeof L === 'undefined' || mapEl.clientWidth === 0 && typeof window.matchMedia !== 'function') {
    return;
  }

  try {
    const loc = state.settings?.weatherLocation || { latitude: 12.9716, longitude: 77.5946, name: 'Current Location' };
    activeLeafletMap = L.map(mapEl).setView([loc.latitude, loc.longitude], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(activeLeafletMap);

    // User location marker
    L.circleMarker([loc.latitude, loc.longitude], {
      radius: 9,
      color: '#1D4ED8',
      fillColor: '#3B82F6',
      fillOpacity: 0.9
    })
      .addTo(activeLeafletMap)
      .bindPopup(`<strong>Your Location</strong><br/>${escapeHtml(loc.name)}`);

    // Adopted trees
    for (const tree of state.adoptedTrees || []) {
      if (typeof tree.latitude === 'number' && typeof tree.longitude === 'number') {
        L.circleMarker([tree.latitude, tree.longitude], {
          radius: 7,
          color: '#1B4332',
          fillColor: '#2D6A4F',
          fillOpacity: 0.85
        })
          .addTo(activeLeafletMap)
          .bindPopup(
            `<strong>Tree: ${escapeHtml(tree.nickname)}</strong><br/>${escapeHtml(tree.species)}<br/>Status: ${escapeHtml(
              tree.healthStatus
            )}<br/><button type="button" class="btn btn-secondary btn-sm" style="margin-top:6px;" data-popup-route-lat="${tree.latitude}" data-popup-route-lon="${tree.longitude}" data-popup-route-name="${escapeHtml(
              tree.nickname
            )}">Route on Map</button>`
          );
      }
    }

    // Community pest reports & 5 km outbreak quarantine rings for verified outbreaks
    for (const rep of state.communityReports || []) {
      if (typeof rep.latitude === 'number' && typeof rep.longitude === 'number') {
        const isVerified = rep.status === 'verified';
        const isHigh = rep.severity === 'high' || isVerified;
        if (isVerified) {
          L.circle([rep.latitude, rep.longitude], {
            radius: 5000,
            color: '#9B2C2C',
            weight: 1.5,
            fillColor: '#E53E3E',
            fillOpacity: 0.12
          })
            .addTo(activeLeafletMap)
            .bindPopup(
              `<strong>5 km Verified Outbreak Risk Zone</strong><br/>${escapeHtml(rep.cropOrPlant)} (${escapeHtml(
                rep.locationWard
              )})`
            );
        }
        L.circleMarker([rep.latitude, rep.longitude], {
          radius: 8,
          color: isHigh ? '#9B2C2C' : '#B7791F',
          fillColor: isHigh ? '#E53E3E' : '#ECC94B',
          fillOpacity: 0.9
        })
          .addTo(activeLeafletMap)
          .bindPopup(
            `<strong>Report: ${escapeHtml(rep.cropOrPlant)}</strong><br/>Status: ${escapeHtml(
              rep.status
            )} · ${escapeHtml(rep.locationWard)}<br/>${escapeHtml(
              rep.description.slice(0, 120)
            )}<br/><button type="button" class="btn btn-secondary btn-sm" style="margin-top:6px;" data-popup-route-lat="${rep.latitude}" data-popup-route-lon="${rep.longitude}" data-popup-route-name="${escapeHtml(
              `${rep.cropOrPlant} (${rep.locationWard})`
            )}">Route on Map</button>`
          );
      }
    }

    activeLeafletMap.on('popupopen', (evt) => {
      const popupEl = evt.popup?.getElement?.();
      const routeBtn = popupEl?.querySelector('[data-popup-route-lat]');
      routeBtn?.addEventListener('click', () => {
        const lat = Number(routeBtn.getAttribute('data-popup-route-lat'));
        const lon = Number(routeBtn.getAttribute('data-popup-route-lon'));
        const name = routeBtn.getAttribute('data-popup-route-name') || 'Destination';
        plotInMapRoute(container, state, { latitude: lat, longitude: lon, name });
      });
    });

    // Nearby Overpass agri POIs
    for (const svc of store.nearbyServices || []) {
      L.circleMarker([svc.latitude, svc.longitude], {
        radius: 6,
        color: '#0F766E',
        fillColor: '#14B8A6',
        fillOpacity: 0.85
      })
        .addTo(activeLeafletMap)
        .bindPopup(
          `<strong>${escapeHtml(svc.name)}</strong><br/>${escapeHtml(svc.category)} (${svc.distanceKm} km)`
        );
    }
  } catch {
    // Ignore map error in headless JSDOM
  }
}

function renderFarmerPlotsHtml(state, weather, dateFormat) {
  const plots = state.fieldPlots || [];
  const logs = state.irrigationLogs || [];
  const past7Rain = weather?.past7DaysRainMm ?? 0;

  return `
    <div class="notice-banner" style="margin-bottom:18px;">
      ${iconSpan('cloud-rain')}
      <div>
        <strong>Real Weather & Measured Irrigation:</strong> Observed rainfall in the last 7 days is
        <strong>${past7Rain} mm</strong>. Log actual drip/pump runtimes below to measure exact Litres applied per plot (no guessed moisture).
      </div>
    </div>

    ${
      plots.length === 0
        ? `
          <div class="empty-state">
            <div class="empty-state-icon">${iconSpan('tractor')}</div>
            <h3>No Agricultural Plots Added Yet</h3>
            <p>Register a crop plot to track real irrigation volumes alongside live Open-Meteo ET₀ and observed rainfall.</p>
          </div>
        `
        : `<div class="grid-2" style="margin-bottom:20px;">
            ${plots
              .map((plot) => {
                const crop = AGRI_CROPS.find((c) => c.id === plot.cropId) || AGRI_CROPS[0];
                const kc = crop.kcByStage[plot.stage] || 1.0;
                const advice = computeSmartIrrigationAdvice(weather, {
                  isOutdoor: true,
                  cropKc: kc,
                  areaSqM: 200
                });
                const rotation = recommendNextRotationCrop(plot.cropId, plot.previousCropId);
                return `
                  <article class="card">
                    <div class="section-header" style="margin-bottom:10px;">
                      <div>
                        <h3 class="section-title">${escapeHtml(plot.name)}</h3>
                        <span class="muted-text">${escapeHtml(plot.cropName)} (${escapeHtml(
                          rotation.currentFamily
                        )}) · ${escapeHtml(plot.areaValue)} ${escapeHtml(plot.areaUnit)} · ${escapeHtml(
                          plot.ward
                        )}</span>
                      </div>
                      <span class="badge ${
                        advice.tone === 'success'
                          ? 'badge-completed'
                          : advice.tone === 'warning'
                            ? 'badge-due-today'
                            : 'badge-upcoming'
                      }">${escapeHtml(advice.badge)}</span>
                    </div>

                    <div class="meta-list" style="margin-top:0; margin-bottom:12px;">
                      <div class="meta-item">
                        <span class="meta-item-label">Growth Stage (Kc ${kc})</span>
                        <span class="meta-item-value">${escapeHtml(plot.stage)}</span>
                      </div>
                      <div class="meta-item">
                        <span class="meta-item-label">Soil & Irrigation</span>
                        <span class="meta-item-value">${escapeHtml(plot.soilType)} · ${escapeHtml(
                          plot.irrigationMethod
                        )}</span>
                      </div>
                      <div class="meta-item">
                        <span class="meta-item-label">Sowing Date</span>
                        <span class="meta-item-value">${escapeHtml(formatDisplayDate(plot.sowingDate, dateFormat))}</span>
                      </div>
                      <div class="meta-item">
                        <span class="meta-item-label">Crop ET₀ Target</span>
                        <span class="meta-item-value">${
                          advice.etCropMm !== null ? `${advice.etCropMm} mm/day` : 'Online needed'
                        }</span>
                      </div>
                    </div>

                    <p class="muted-text" style="margin:0 0 8px;">${escapeHtml(advice.reason)}</p>
                    <div class="rotation-callout ${rotation.hasRiskFlag ? 'is-warning' : ''}">
                      <div style="display:flex; justify-content:space-between; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
                        <strong>${iconSpan('refresh-cw')} Crop Rotation Advisor</strong>
                        <span class="badge ${rotation.hasRiskFlag ? 'badge-due-today' : 'badge-completed'}">
                          Next: ${escapeHtml((rotation.recommendedNext || []).join(' / '))}
                        </span>
                      </div>
                      ${
                        rotation.previousCrop
                          ? `<div class="muted-text" style="font-size:0.76rem;">Previous season: ${escapeHtml(
                              rotation.previousCrop
                            )}</div>`
                          : ''
                      }
                      ${
                        rotation.sameFamilyWarning
                          ? `<div style="font-size:0.8rem; color:#8A4B00; font-weight:600; margin-top:2px;">${escapeHtml(
                              rotation.sameFamilyWarning
                            )}</div>`
                          : ''
                      }
                      <div style="margin-top:2px;">${escapeHtml(rotation.advice)}</div>
                    </div>
                    <div style="display:flex; justify-content:flex-end; margin-top:10px;">
                      <button class="icon-btn" type="button" title="Delete plot" data-plot-delete="${escapeHtml(
                        plot.id
                      )}">${iconSpan('trash-2')}</button>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>`
    }

    <section class="card">
      <div class="section-header">
        <h3 class="section-title">Actual Measured Irrigation Logs (${logs.length})</h3>
      </div>
      ${
        logs.length === 0
          ? `<p class="muted-text">No pump/drip irrigation logs yet. Click "Log Actual Watering" to record exact flow rate and minutes.</p>`
          : `<div class="task-list">
              ${logs
                .map(
                  (l) => `
                  <div class="task-row">
                    <div class="task-row-main">
                      <div class="task-row-title">
                        <span>${escapeHtml(l.targetName)}</span>
                        <span class="badge badge-upcoming">${l.litresApplied.toLocaleString()} L applied</span>
                      </div>
                      <div class="task-row-sub">
                        <span>${escapeHtml(formatDisplayDate(l.date, dateFormat))}</span>
                        <span>${l.flowRateLpm} L/min × ${l.durationMinutes} min</span>
                        <span>Source: ${escapeHtml(l.source)}</span>
                      </div>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>`
      }
    </section>
  `;
}

function renderLedgerAndMandiHtml(state, dateFormat) {
  const fin = computeCropFinancials(state);
  const ledger = state.cropLedger || [];
  const mandi = state.mandiPrices || [];

  return `
    <section class="kpi-grid">
      <div class="kpi-card">
        <div>
          <span class="kpi-label">Total Logged Expenses</span>
          <div class="kpi-value">₹${fin.totalExpensesInr.toLocaleString()}</div>
          <div class="kpi-meta">Real input costs recorded</div>
        </div>
        <div class="kpi-icon is-warning">${iconSpan('calculator')}</div>
      </div>
      <div class="kpi-card">
        <div>
          <span class="kpi-label">Harvest Revenue</span>
          <div class="kpi-value">₹${fin.totalRevenueInr.toLocaleString()}</div>
          <div class="kpi-meta">${fin.totalHarvestKg.toLocaleString()} kg harvested</div>
        </div>
        <div class="kpi-icon is-success">${iconSpan('sprout')}</div>
      </div>
      <div class="kpi-card">
        <div>
          <span class="kpi-label">Net Balance</span>
          <div class="kpi-value" style="color:${
            fin.netProfitInr >= 0 ? 'var(--success)' : 'var(--danger)'
          };">₹${fin.netProfitInr.toLocaleString()}</div>
          <div class="kpi-meta">Actual sales minus expenses</div>
        </div>
        <div class="kpi-icon">${iconSpan('bar-chart-3')}</div>
      </div>
      <div class="kpi-card">
        <div>
          <span class="kpi-label">Actual Cost / kg</span>
          <div class="kpi-value">${fin.actualCostPerKg !== null ? `₹${fin.actualCostPerKg}` : '—'}</div>
          <div class="kpi-meta">Zero predicted margins</div>
        </div>
        <div class="kpi-icon">${iconSpan('check-circle-2')}</div>
      </div>
    </section>

    <div class="grid-2">
      <section class="card">
        <div class="section-header">
          <h3 class="section-title">Crop Expense & Harvest Ledger (${ledger.length})</h3>
        </div>
        ${
          ledger.length === 0
            ? `<p class="muted-text">No financial entries yet. Log seed/fertiliser costs and actual harvest sales.</p>`
            : `<div class="task-list">
                ${ledger
                  .map(
                    (item) => `
                    <div class="task-row">
                      <div class="task-row-main">
                        <div class="task-row-title">
                          <span>${escapeHtml(item.cropName)} — ${escapeHtml(item.category)}</span>
                          <span class="badge ${item.type === 'harvest' ? 'badge-completed' : 'badge-due-today'}">
                            ${item.type === 'harvest' ? '+' : '-'}₹${Number(item.amountInr).toLocaleString()}
                          </span>
                        </div>
                        <div class="task-row-sub">
                          <span>${escapeHtml(formatDisplayDate(item.date, dateFormat))}</span>
                          ${item.quantityKg > 0 ? `<span>${item.quantityKg} kg</span>` : ''}
                          ${item.notes ? `<span>${escapeHtml(item.notes)}</span>` : ''}
                        </div>
                      </div>
                    </div>
                  `
                  )
                  .join('')}
              </div>`
        }
      </section>

      <section class="card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Verified Local Mandi Rates (${mandi.length})</h3>
            <p class="muted-text" style="margin:2px 0 0;">₹ per Quintal (100 kg)</p>
          </div>
          <button class="btn btn-secondary btn-sm" type="button" id="comm-fetch-gov-mandi">
            ${iconSpan('refresh-cw')} Sync Agmarknet
          </button>
        </div>
        ${
          mandi.length === 0
            ? `<p class="muted-text">No mandi rates logged yet.</p>`
            : `<div class="task-list">
                ${mandi
                  .map(
                    (m) => `
                    <div class="task-row">
                      <div class="task-row-main">
                        <div class="task-row-title">
                          <span>${escapeHtml(m.crop)} · ${escapeHtml(m.mandiName)}</span>
                          <span class="badge badge-upcoming">Modal ₹${Number(m.modalPrice).toLocaleString()}/qtl</span>
                        </div>
                        <div class="task-row-sub">
                          <span>Min ₹${m.minPrice} · Max ₹${m.maxPrice}</span>
                          <span>${escapeHtml(formatDisplayDate(m.date, dateFormat))}</span>
                          <span>${escapeHtml(m.verifiedBy || m.source || 'Officer')}</span>
                        </div>
                      </div>
                    </div>
                  `
                  )
                  .join('')}
              </div>`
        }
      </section>
    </div>
  `;
}

function renderAdoptedTreesHtml(state, dateFormat) {
  const trees = state.adoptedTrees || [];
  if (trees.length === 0) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${iconSpan('trees')}</div>
        <h3>Adopt a Community Sapling</h3>
        <p>Track street, park, or school saplings with GPS pin + real photograph, log watering & 90-day survival audits, and earn civic stewardship points.</p>
      </div>
    `;
  }

  const survival = computeTreeSurvivalStats(state);

  return `
    <section class="kpi-grid" style="margin-bottom:16px;" aria-label="Civic Sapling Survival Metrics">
      <div class="kpi-card">
        <div>
          <span class="kpi-label">Civic Survival Rate</span>
          <div class="kpi-value">${survival.survivalRatePct}%</div>
          <div class="kpi-meta">${survival.survivingCount} of ${survival.totalTrees} saplings thriving</div>
        </div>
        <div class="kpi-icon is-success">${iconSpan('shield-check')}</div>
      </div>
      <div class="kpi-card">
        <div>
          <span class="kpi-label">30-Day+ Audited</span>
          <div class="kpi-value">${survival.verified30Plus}</div>
          <div class="kpi-meta">${survival.verified90Count} reached 90-day maturity</div>
        </div>
        <div class="kpi-icon">${iconSpan('trees')}</div>
      </div>
    </section>

    <div class="plant-grid">
      ${trees
        .map((tree) => {
          const checkInsCount = (tree.checkIns || []).length;
          const stageLabel = tree.survivalStage || 'Planted (Day 1)';
          const is90 = stageLabel.includes('90');
          return `
          <article class="plant-card">
            <div class="plant-card-media">
              <img src="${escapeHtml(tree.photoUrl || tree.fallbackImage || './images/neem-tree.jpg')}" alt="${escapeHtml(
                tree.species
              )}" />
              <span class="plant-card-location">${iconSpan('map-pin')} ${escapeHtml(tree.wardLocation)}</span>
            </div>
            <div class="plant-card-body">
              <div>
                <h3 class="plant-card-title">${escapeHtml(tree.nickname)}</h3>
                <div class="plant-card-meta">
                  <span class="badge ${
                    tree.healthStatus === 'Thriving' ? 'badge-completed' : 'badge-due-today'
                  }">${escapeHtml(tree.healthStatus)}</span>
                  <span class="badge ${is90 ? 'badge-completed' : 'badge-upcoming'}">${escapeHtml(stageLabel)}</span>
                  <span>${escapeHtml(tree.species)}</span>
                </div>
              </div>
              <p class="muted-text" style="margin:0; font-size:0.84rem;">${escapeHtml(tree.notes)}</p>
              <div class="plant-card-next">
                <span class="muted-text">Last watered · ${checkInsCount} audit${checkInsCount === 1 ? '' : 's'}</span>
                <strong>${escapeHtml(formatDisplayDate(tree.lastWateredDate, dateFormat))}</strong>
              </div>
            </div>
            <div class="plant-card-footer" style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" type="button" data-tree-water="${escapeHtml(tree.id)}">
                ${iconSpan('droplets')} Water (+10)
              </button>
              <button class="btn btn-secondary btn-sm" type="button" data-tree-audit="${escapeHtml(tree.id)}">
                ${iconSpan('shield-check')} Survival Audit (+15)
              </button>
            </div>
          </article>
        `;
        })
        .join('')}
    </div>
  `;
}

function renderReportCardsHtml(reports, role, dateFormat, query = '', filterStatus = 'all') {
  const q = String(query || '').trim().toLowerCase();
  const filtered = reports.filter((rep) => {
    if (filterStatus === 'verified' && rep.status !== 'verified') return false;
    if (!q) return true;
    const hay = `${rep.cropOrPlant} ${rep.locationWard} ${rep.description} ${rep.officerNotes || ''} ${
      rep.bioControlAdvice || ''
    }`.toLowerCase();
    return hay.includes(q);
  });

  if (filtered.length === 0) {
    return `<p class="muted-text">No matching field reports or verified solutions found.</p>`;
  }

  return filtered
    .map(
      (rep) => `
      <article class="task-row is-${
        rep.status === 'pending' ? 'due-today' : rep.status === 'verified' ? 'overdue' : 'upcoming'
      }" style="flex-direction:column; align-items:stretch;">
        <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <strong>${escapeHtml(rep.cropOrPlant)} — ${escapeHtml(rep.locationWard)}</strong>
          <div style="display:flex; gap:6px;">
            <span class="badge ${
              rep.severity === 'high'
                ? 'badge-overdue'
                : rep.severity === 'medium'
                  ? 'badge-due-today'
                  : 'badge-neutral'
            }">${escapeHtml(rep.severity)} severity</span>
            <span class="badge ${
              rep.status === 'verified'
                ? 'badge-completed'
                : rep.status === 'pending'
                  ? 'badge-due-today'
                  : 'badge-neutral'
            }">${escapeHtml(rep.status)}</span>
          </div>
        </div>
        <div class="muted-text" style="font-size:0.78rem;">
          Reported by ${escapeHtml(rep.reporterName)} (${escapeHtml(rep.reporterRole)}) · ${escapeHtml(
            formatDisplayDate(String(rep.createdAt).slice(0, 10), dateFormat)
          )}
        </div>
        <p style="margin:4px 0 0; font-size:0.86rem;">${escapeHtml(rep.description)}</p>
        ${
          rep.photoUrl
            ? `<img src="${escapeHtml(
                rep.photoUrl
              )}" alt="Field evidence" style="max-height:160px; object-fit:cover; border-radius:8px; margin-top:6px;" />`
            : ''
        }
        ${
          rep.officerNotes
            ? `<div style="padding:8px 10px; background:var(--bg-sage-soft); border-radius:6px; font-size:0.82rem; margin-top:6px;">
                <strong>Officer Note:</strong> ${escapeHtml(rep.officerNotes)}
              </div>`
            : ''
        }
        ${
          rep.bioControlAdvice
            ? `<div style="padding:8px 10px; background:#EDF6EF; border:1px solid #C7E0CC; border-radius:6px; font-size:0.82rem; margin-top:6px;">
                <strong>Verified Bio-Control Solution:</strong> ${escapeHtml(rep.bioControlAdvice)}
              </div>`
            : ''
        }
        ${
          role === 'officer'
            ? `
              <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
                <input class="form-control" type="text" placeholder="Officer verification note..."
                  data-officer-note="${escapeHtml(rep.id)}" value="${escapeHtml(rep.officerNotes)}"
                  style="padding:6px 10px; font-size:0.82rem;" />
                <input class="form-control" type="text" placeholder="Bio-Control / Safe Remedy (e.g., Neem oil 3ml/L, Sticky traps)..."
                  data-officer-biocontrol="${escapeHtml(rep.id)}" value="${escapeHtml(rep.bioControlAdvice || '')}"
                  style="padding:6px 10px; font-size:0.82rem;" />
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn btn-primary btn-sm" type="button"
                    data-report-id="${escapeHtml(rep.id)}" data-officer-action="verified">Verify</button>
                  <button class="btn btn-secondary btn-sm" type="button"
                    data-report-id="${escapeHtml(rep.id)}" data-officer-action="resolved">Resolve</button>
                  <button class="btn btn-ghost btn-sm" type="button"
                    data-report-id="${escapeHtml(rep.id)}" data-officer-action="dismissed">Dismiss</button>
                  <button class="btn btn-secondary btn-sm" type="button"
                    data-promote-advisory="${escapeHtml(rep.id)}">${iconSpan('bell-ring')} Promote to Advisory</button>
                </div>
              </div>
            `
            : ''
        }
      </article>
    `
    )
    .join('');
}

function renderReportsAndAdvisoriesHtml(state, role, dateFormat) {
  const reports = state.communityReports || [];
  const advisories = state.officerAdvisories || [];

  return `
    <div class="grid-2">
      <section class="card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Official Agricultural Officer Advisories (${advisories.length})</h3>
            <p class="muted-text" style="margin:2px 0 0;">Live ward & crop broadcasts for farmers and citizens.</p>
          </div>
        </div>
        ${
          advisories.length === 0
            ? `<p class="muted-text">No official advisories issued yet.</p>`
            : `<div class="task-list">
                ${advisories
                  .map(
                    (adv) => `
                    <article class="advisory-card is-${escapeHtml(adv.severity)}">
                      <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
                        <strong>${escapeHtml(adv.title)}</strong>
                        <span class="badge ${
                          adv.severity === 'alert'
                            ? 'badge-overdue'
                            : adv.severity === 'watch'
                              ? 'badge-due-today'
                              : 'badge-upcoming'
                        }">${escapeHtml(adv.severity.toUpperCase())}</span>
                      </div>
                      <div class="muted-text" style="font-size:0.78rem; margin-bottom:6px;">
                        Zone: <strong>${escapeHtml(adv.targetZone)}</strong> · Crop: <strong>${escapeHtml(
                          adv.targetCrop
                        )}</strong> · ${escapeHtml(formatDisplayDate(String(adv.createdAt).slice(0, 10), dateFormat))}
                      </div>
                      <p style="margin:0 0 6px; font-size:0.86rem;">${escapeHtml(adv.recommendedAction)}</p>
                      <div class="muted-text" style="font-size:0.76rem;">Issued by ${escapeHtml(adv.officerName)}</div>
                    </article>
                  `
                  )
                  .join('')}
              </div>`
        }
      </section>

      <section class="card">
        <div class="section-header">
          <div>
            <h3 class="section-title">Community Field Issue Reports & Solutions Archive (${reports.length})</h3>
            <p class="muted-text" style="margin:2px 0 0;">
              ${
                role === 'officer'
                  ? 'Officer Verification Queue: inspect photo evidence, add bio-control advice & promote advisories.'
                  : 'Geo-tagged farmer pest/disease reports and verified field solutions.'
              }
            </p>
          </div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
          <input
            class="form-control"
            id="report-archive-search"
            type="search"
            placeholder="Search verified crop solutions, pests, bio-control..."
            value="${escapeHtml(communityUiState.reportSearch)}"
            style="flex:1; min-width:180px; padding:7px 10px; font-size:0.84rem;"
          />
          <select class="form-control" id="report-archive-filter" style="width:auto; padding:7px 10px; font-size:0.84rem;">
            <option value="all" ${communityUiState.reportFilter === 'all' ? 'selected' : ''}>All Reports</option>
            <option value="verified" ${communityUiState.reportFilter === 'verified' ? 'selected' : ''}>Verified Solutions</option>
          </select>
        </div>
        <div class="task-list" id="community-reports-list">
          ${renderReportCardsHtml(reports, role, dateFormat, communityUiState.reportSearch, communityUiState.reportFilter)}
        </div>
      </section>
    </div>
  `;
}

function openAddPlotModal() {
  const today = getTodayLocal();
  const loc = store.getState().settings?.weatherLocation;
  openModal(
    'Add Agricultural Field Plot',
    `
      <form id="plot-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="plot-name">Plot Name *</label>
            <input class="form-control" id="plot-name" name="name" required placeholder="e.g., South Drip Block" />
          </div>
          <div class="form-group">
            <label class="form-label" for="plot-crop">Current Crop *</label>
            <select class="form-control" id="plot-crop" name="cropId">
              ${AGRI_CROPS.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="plot-prev-crop">Previous Season Crop (for rotation check)</label>
            <select class="form-control" id="plot-prev-crop" name="previousCropId">
              <option value="">First season / Fallow / Unknown</option>
              ${AGRI_CROPS.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="plot-area">Plot Area *</label>
            <input class="form-control" id="plot-area" name="areaValue" type="number" step="0.1" min="0.1" value="1.0" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="plot-unit">Unit</label>
            <select class="form-control" id="plot-unit" name="areaUnit">
              <option value="acre">Acres</option>
              <option value="hectare">Hectares</option>
              <option value="sqft">Sq. ft</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="plot-stage">Growth Stage</label>
            <select class="form-control" id="plot-stage" name="stage">
              ${CROP_STAGES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="plot-soil">Soil Type</label>
            <select class="form-control" id="plot-soil" name="soilType">
              ${SOIL_TYPES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="plot-irr">Irrigation Method</label>
            <select class="form-control" id="plot-irr" name="irrigationMethod">
              ${IRRIGATION_METHODS.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="plot-ward">Village / Ward</label>
            <input class="form-control" id="plot-ward" name="ward" value="${escapeHtml(
              loc?.district || loc?.name || 'Local Ward'
            )}" />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="plot-sowing">Sowing / Transplanting Date</label>
            <input class="form-control" id="plot-sowing" name="sowingDate" type="date" value="${escapeHtml(today)}" />
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="plot-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Save Field Plot</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      bodyEl.querySelector('#plot-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#plot-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        const crop = AGRI_CROPS.find((c) => c.id === form.cropId.value) || AGRI_CROPS[0];
        store.addFieldPlot({
          name: form.name.value,
          cropId: crop.id,
          cropName: crop.name,
          previousCropId: form.previousCropId.value || '',
          areaValue: Number(form.areaValue.value),
          areaUnit: form.areaUnit.value,
          stage: form.stage.value,
          soilType: form.soilType.value,
          irrigationMethod: form.irrigationMethod.value,
          ward: form.ward.value,
          sowingDate: form.sowingDate.value
        });
        showToast('Field plot added.', 'success');
        closeModal();
      });
    }
  );
}

function openIrrigationLogModal() {
  const plots = store.getState().fieldPlots || [];
  const today = getTodayLocal();
  openModal(
    'Log Actual Measured Irrigation',
    `
      <form id="irr-form">
        <div class="form-grid">
          <div class="form-group full-width">
            <label class="form-label" for="irr-target">Plot / Garden Zone *</label>
            <input class="form-control" id="irr-target" name="targetName" required
              value="${escapeHtml(plots[0] ? `${plots[0].name} (${plots[0].cropName})` : 'Main Garden Bed')}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="irr-flow">Pump / Drip Flow Rate (L/min) *</label>
            <input class="form-control" id="irr-flow" name="flowRateLpm" type="number" step="0.5" min="0.5" value="15" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="irr-dur">Run Duration (minutes) *</label>
            <input class="form-control" id="irr-dur" name="durationMinutes" type="number" min="1" value="30" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="irr-source">Water Source</label>
            <select class="form-control" id="irr-source" name="source">
              <option value="Borewell Drip">Borewell Drip</option>
              <option value="Rainwater Tank">Rainwater Harvesting Tank</option>
              <option value="Canal / Tank">Canal / Village Tank</option>
              <option value="Manual Hose / Can">Manual Hose / Watering Can</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="irr-date">Date</label>
            <input class="form-control" id="irr-date" name="date" type="date" value="${escapeHtml(today)}" />
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="irr-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Save Irrigation Log</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      bodyEl.querySelector('#irr-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#irr-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        const entry = store.addIrrigationLog({
          targetName: form.targetName.value,
          flowRateLpm: Number(form.flowRateLpm.value),
          durationMinutes: Number(form.durationMinutes.value),
          source: form.source.value,
          date: form.date.value
        });
        showToast(`Logged ${entry.litresApplied.toLocaleString()} L applied!`, 'success');
        closeModal();
      });
    }
  );
}

function openLedgerEntryModal() {
  const today = getTodayLocal();
  openModal(
    'Log Crop Expense or Harvest Sale',
    `
      <form id="led-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="led-type">Entry Type *</label>
            <select class="form-control" id="led-type" name="type">
              <option value="expense">Input Expense (₹ Out)</option>
              <option value="harvest">Harvest Sale (₹ In)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="led-crop">Crop / Plot *</label>
            <input class="form-control" id="led-crop" name="cropName" required placeholder="e.g., Tomato (East Block)" />
          </div>
          <div class="form-group">
            <label class="form-label" for="led-cat">Category *</label>
            <input class="form-control" id="led-cat" name="category" required placeholder="e.g., Seeds, Fertiliser, Harvest Sale" />
          </div>
          <div class="form-group">
            <label class="form-label" for="led-amt">Amount (₹) *</label>
            <input class="form-control" id="led-amt" name="amountInr" type="number" min="0" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="led-qty">Harvest Weight (kg, if sale)</label>
            <input class="form-control" id="led-qty" name="quantityKg" type="number" min="0" value="0" />
          </div>
          <div class="form-group">
            <label class="form-label" for="led-date">Date</label>
            <input class="form-control" id="led-date" name="date" type="date" value="${escapeHtml(today)}" />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="led-notes">Notes</label>
            <input class="form-control" id="led-notes" name="notes" placeholder="Bill ref, buyer name, input brand..." />
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="led-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Save Entry</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      bodyEl.querySelector('#led-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#led-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        store.addCropLedgerEntry({
          type: form.type.value,
          cropName: form.cropName.value,
          category: form.category.value,
          amountInr: Number(form.amountInr.value),
          quantityKg: Number(form.quantityKg.value) || 0,
          date: form.date.value,
          notes: form.notes.value
        });
        showToast('Crop ledger entry saved.', 'success');
        closeModal();
      });
    }
  );
}

function openMandiRateModal() {
  const today = getTodayLocal();
  openModal(
    'Post Verified Mandi Price (₹ / Quintal)',
    `
      <form id="mandi-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="m-name">Mandi / Market Name *</label>
            <input class="form-control" id="m-name" name="mandiName" required placeholder="e.g., APMC Main Yard" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-crop">Crop *</label>
            <input class="form-control" id="m-crop" name="crop" required placeholder="e.g., Tomato, Onion, Wheat" />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-min">Min ₹/qtl</label>
            <input class="form-control" id="m-min" name="minPrice" type="number" min="0" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-modal">Modal ₹/qtl *</label>
            <input class="form-control" id="m-modal" name="modalPrice" type="number" min="0" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-max">Max ₹/qtl</label>
            <input class="form-control" id="m-max" name="maxPrice" type="number" min="0" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="m-date">Market Date</label>
            <input class="form-control" id="m-date" name="date" type="date" value="${escapeHtml(today)}" />
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="m-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Publish Mandi Rate</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      bodyEl.querySelector('#m-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#mandi-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        await store.addMandiPrice({
          mandiName: form.mandiName.value,
          crop: form.crop.value,
          minPrice: Number(form.minPrice.value),
          modalPrice: Number(form.modalPrice.value),
          maxPrice: Number(form.maxPrice.value),
          date: form.date.value
        });
        showToast('Mandi rate published!', 'success');
        closeModal();
      });
    }
  );
}

function openAddTreeModal() {
  const today = getTodayLocal();
  const loc = store.getState().settings?.weatherLocation;
  openModal(
    'Adopt a Community Tree (Geo-Tagged)',
    `
      <form id="tree-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="tree-species">Tree Species *</label>
            <input class="form-control" id="tree-species" name="species" required placeholder="e.g., Neem, Banyan, Pongamia" />
          </div>
          <div class="form-group">
            <label class="form-label" for="tree-nick">Sapling Label / Nickname</label>
            <input class="form-control" id="tree-nick" name="nickname" placeholder="e.g., Park Gate Sapling #3" />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="tree-ward">Street / Park / Ward Location *</label>
            <input class="form-control" id="tree-ward" name="wardLocation" required value="${escapeHtml(
              loc?.name || 'Community Park'
            )}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="tree-date">Planted Date</label>
            <input class="form-control" id="tree-date" name="plantedDate" type="date" value="${escapeHtml(today)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="tree-health">Current Condition</label>
            <select class="form-control" id="tree-health" name="healthStatus">
              <option value="Thriving">Thriving</option>
              <option value="Needs Water">Needs Water</option>
              <option value="Attention Needed">Attention Needed</option>
            </select>
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="tree-photo">Sapling Photo (optional cloud upload if Supabase connected)</label>
            <input class="form-control" id="tree-photo" type="file" accept="image/jpeg,image/png,image/webp" />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="tree-notes">Notes</label>
            <textarea class="form-control" id="tree-notes" name="notes" placeholder="Tree guard status, soil basin, watering notes..."></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="tree-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Register & Pin on Map</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      bodyEl.querySelector('#tree-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#tree-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const file = bodyEl.querySelector('#tree-photo')?.files?.[0] || null;
        if (file && !validateImageFile(file).valid) {
          showToast(validateImageFile(file).error, 'error');
          return;
        }
        await store.addAdoptedTree(
          {
            species: form.species.value,
            nickname: form.nickname.value || form.species.value,
            wardLocation: form.wardLocation.value,
            plantedDate: form.plantedDate.value,
            lastWateredDate: form.plantedDate.value,
            healthStatus: form.healthStatus.value,
            notes: form.notes.value
          },
          file
        );
        showToast('Community sapling registered & pinned on live map!', 'success');
        closeModal();
      });
    }
  );
}

function openTreeAuditModal(treeId) {
  const state = store.getState();
  const tree = (state.adoptedTrees || []).find((tr) => tr.id === treeId);
  if (!tree) return;
  const loc = state.settings?.weatherLocation;
  const distanceMeters =
    loc && typeof tree.latitude === 'number' && typeof tree.longitude === 'number'
      ? Math.round(haversineKm(loc.latitude, loc.longitude, tree.latitude, tree.longitude) * 1000)
      : null;

  openModal(
    `90-Day Survival Audit: ${escapeHtml(tree.nickname)}`,
    `
      <form id="tree-audit-form">
        <div class="notice-banner" style="margin-bottom:14px;">
          ${iconSpan('shield-check')}
          <div>
            Current Stage: <strong>${escapeHtml(tree.survivalStage || 'Planted (Day 1)')}</strong> ·
            Planted on ${escapeHtml(tree.plantedDate || getTodayLocal())}
            ${
              distanceMeters !== null
                ? `<br/>GPS proximity check: <strong>${distanceMeters} m</strong> from recorded tree pin.`
                : ''
            }
          </div>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="audit-health">Sapling Health Status *</label>
            <select class="form-control" id="audit-health" name="healthStatus">
              <option value="Thriving" selected>Thriving (New shoots / healthy leaves)</option>
              <option value="Needs Care">Needs Care (Wilting / dry soil)</option>
              <option value="At Risk">At Risk (Pest / animal damage)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="audit-photo">Verification Photo (optional)</label>
            <input class="form-control" id="audit-photo" type="file" accept="image/jpeg,image/png,image/webp" />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="audit-note">Audit Observation *</label>
            <textarea class="form-control" id="audit-note" name="note" required
              placeholder="e.g., Sapling height ~95cm, mulching intact, thriving after monsoon rains."></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="audit-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Submit Survival Check-In (+15 pts)</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      bodyEl.querySelector('#audit-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#tree-audit-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const file = bodyEl.querySelector('#audit-photo')?.files?.[0] || null;
        if (file && !validateImageFile(file).valid) {
          showToast(validateImageFile(file).error, 'error');
          return;
        }
        const res = await store.logTreeSurvivalCheckIn(
          treeId,
          {
            healthStatus: form.healthStatus.value,
            note: form.note.value,
            distanceMeters
          },
          file
        );
        showToast(
          `Survival audit recorded (${res.milestone})!${
            res.pointsAwarded ? ` +${res.pointsAwarded} civic points earned.` : ''
          }`,
          'success'
        );
        closeModal();
      });
    }
  );
}

function openSubmitReportModal() {
  const state = store.getState();
  const loc = state.settings?.weatherLocation;
  const lang = state.settings?.language || 'en';
  openModal(
    'Submit Geo-Tagged Field Issue to Officer',
    `
      <form id="report-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="rep-crop">Crop or Plant *</label>
            <input class="form-control" id="rep-crop" name="cropOrPlant" required placeholder="e.g., Tomato, Mustard, Rose" />
          </div>
          <div class="form-group">
            <label class="form-label" for="rep-ward">Village / Ward *</label>
            <input class="form-control" id="rep-ward" name="locationWard" required value="${escapeHtml(
              loc?.district || loc?.name || 'Local Ward'
            )}" />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="rep-severity">Observed Severity</label>
            <select class="form-control" id="rep-severity" name="severity">
              <option value="low">Low (Isolated plants)</option>
              <option value="medium" selected>Medium (Spreading patch)</option>
              <option value="high">High (Rapid field spread)</option>
            </select>
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="rep-photo">Field Photo Evidence (optional cloud upload)</label>
            <input class="form-control" id="rep-photo" type="file" accept="image/jpeg,image/png,image/webp" />
          </div>
          <div class="form-group full-width">
            <label class="form-label">Observed Symptoms</label>
            <div class="checklist-grid">
              ${SYMPTOM_CATALOG.map(
                (s) => `
                  <label class="checklist-option">
                    <input type="checkbox" name="symptoms" value="${escapeHtml(s.id)}" />
                    <span>${escapeHtml(s.label)}</span>
                  </label>
                `
              ).join('')}
            </div>
          </div>
          <div class="form-group full-width">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
              <label class="form-label" for="rep-desc" style="margin:0;">Field Observation Notes *</label>
              <div class="voice-controls-row">
                <select class="form-control voice-lang-select" id="rep-voice-lang" aria-label="Voice dictation language">
                  ${renderSpeechLangOptionsHtml(lang)}
                </select>
                <button class="btn btn-secondary btn-sm voice-btn" type="button" id="rep-voice-btn">
                  ${iconSpan('mic')} ${escapeHtml(t('btn_speak', lang))}
                </button>
              </div>
            </div>
            <textarea class="form-control" id="rep-desc" name="description" required
              placeholder="Speak in any Indian language or type notes (auto-translates to English in brackets below)..."></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="rep-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Send Geo-Tagged Report</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      const voiceBtn = bodyEl.querySelector('#rep-voice-btn');
      const voiceLangEl = bodyEl.querySelector('#rep-voice-lang');
      const descEl = bodyEl.querySelector('#rep-desc');
      let activeSession = null;

      voiceBtn?.addEventListener('click', () => {
        if (activeSession) {
          activeSession.stop();
          activeSession = null;
          return;
        }
        const selectedSpeechLang = voiceLangEl?.value || lang;
        activeSession = startVoiceDictation(descEl, selectedSpeechLang, {
          onStart: () => {
            voiceBtn.classList.add('is-listening');
            voiceBtn.innerHTML = `${iconSpan('mic')} Stop Speaking`;
            mountIcons(voiceBtn);
            showToast('Listening in real time... tap again to stop.', 'info');
          },
          onEnd: () => {
            activeSession = null;
            voiceBtn.classList.remove('is-listening');
            voiceBtn.innerHTML = `${iconSpan('mic')} ${escapeHtml(t('btn_speak', lang))}`;
            mountIcons(voiceBtn);
          },
          onError: (msg) => {
            activeSession = null;
            voiceBtn.classList.remove('is-listening');
            voiceBtn.innerHTML = `${iconSpan('mic')} ${escapeHtml(t('btn_speak', lang))}`;
            mountIcons(voiceBtn);
            showToast(msg, 'error');
          }
        });
      });

      bodyEl.querySelector('#rep-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#report-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const file = bodyEl.querySelector('#rep-photo')?.files?.[0] || null;
        if (file && !validateImageFile(file).valid) {
          showToast(validateImageFile(file).error, 'error');
          return;
        }
        const symptoms = Array.from(form.querySelectorAll('input[name="symptoms"]:checked')).map(
          (cb) => cb.value
        );
        await store.addCommunityReport(
          {
            cropOrPlant: form.cropOrPlant.value,
            locationWard: form.locationWard.value,
            severity: form.severity.value,
            symptoms,
            description: form.description.value
          },
          file
        );
        showToast('Geo-tagged report sent to Agricultural Officer queue!', 'success');
        closeModal();
      });
    }
  );
}

function openPublishAdvisoryModal() {
  openModal(
    'Publish Official Officer Advisory',
    `
      <form id="adv-form">
        <div class="form-grid">
          <div class="form-group full-width">
            <label class="form-label" for="adv-title">Advisory Headline *</label>
            <input class="form-control" id="adv-title" name="title" required placeholder="e.g., Aphid Monitoring Alert — Ward 4" />
          </div>
          <div class="form-group">
            <label class="form-label" for="adv-zone">Target Zone / Ward</label>
            <input class="form-control" id="adv-zone" name="targetZone" value="Ward 4 & Adjacent Clusters" />
          </div>
          <div class="form-group">
            <label class="form-label" for="adv-crop">Target Crop / Plants</label>
            <input class="form-control" id="adv-crop" name="targetCrop" value="Mustard & Crucifers" />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="adv-sev">Severity Level</label>
            <select class="form-control" id="adv-sev" name="severity">
              <option value="info">Info (General guidance)</option>
              <option value="watch">Watch (Preventive monitoring)</option>
              <option value="alert" selected>Alert (Urgent action recommended)</option>
            </select>
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="adv-action">Recommended Field Action *</label>
            <textarea class="form-control" id="adv-action" name="recommendedAction" required
              placeholder="Clear, safe IPM and irrigation steps for farmers and citizens..."></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="adv-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Broadcast Advisory</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      bodyEl.querySelector('#adv-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#adv-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        await store.addOfficerAdvisory({
          title: form.title.value,
          targetZone: form.targetZone.value,
          targetCrop: form.targetCrop.value,
          severity: form.severity.value,
          recommendedAction: form.recommendedAction.value
        });
        showToast('Official advisory published in real time!', 'success');
        closeModal();
      });
    }
  );
}
