/**
 * Module 10: Field & Community Hub (3-Role Real-Time Collaboration)
 * - Farmer Plots & Weather-Adjusted ET0 Smart Irrigation (zero-hardware)
 * - Citizen Adopt-a-Tree / Green Corridor Tracker
 * - Farmer <-> Agricultural Officer Pest Reports & Official Advisory Broadcasts
 */

import {
  AGRI_CROPS,
  CROP_STAGES,
  IRRIGATION_METHODS,
  SOIL_TYPES,
  SYMPTOM_CATALOG
} from '../data/agriKnowledgeBase.js';
import { store } from '../services/store.js';
import { computeSmartIrrigationAdvice } from '../services/weather.js';
import { formatDisplayDate, getTodayLocal } from '../utils/dateUtils.js';
import { escapeHtml } from '../utils/helpers.js';
import { closeModal, iconSpan, mountIcons, openModal, showToast } from '../utils/ui.js';

const communityUiState = {
  tab: null // auto-selected by role if null: 'plots' | 'trees' | 'reports'
};

export function renderCommunityView(container) {
  const state = store.getState();
  const role = state.settings.role || 'citizen';
  const weather = store.getWeather();
  const dateFormat = state.settings.preferences.dateFormat;

  const activeTab =
    communityUiState.tab ||
    (role === 'farmer' ? 'plots' : role === 'officer' ? 'reports' : 'trees');

  const pendingReports = (state.communityReports || []).filter((r) => r.status === 'pending').length;

  container.innerHTML = `
    <div class="toolbar">
      <div class="segmented-control" role="tablist" aria-label="Community & Field sections">
        <button class="segmented-btn ${activeTab === 'plots' ? 'is-active' : ''}" type="button" data-comm-tab="plots">
          ${iconSpan('tractor')} Farmer Plots (${(state.fieldPlots || []).length})
        </button>
        <button class="segmented-btn ${activeTab === 'trees' ? 'is-active' : ''}" type="button" data-comm-tab="trees">
          ${iconSpan('trees')} Adopt-a-Tree (${(state.adoptedTrees || []).length})
        </button>
        <button class="segmented-btn ${activeTab === 'reports' ? 'is-active' : ''}" type="button" data-comm-tab="reports">
          ${iconSpan('shield-alert')} Reports & Officer Advisories ${
            pendingReports > 0 ? `(${pendingReports} pending)` : ''
          }
        </button>
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        ${
          activeTab === 'plots'
            ? `<button class="btn btn-primary btn-sm" type="button" id="comm-add-plot-btn">
                ${iconSpan('plus')} Add Field Plot
              </button>`
            : activeTab === 'trees'
              ? `<button class="btn btn-primary btn-sm" type="button" id="comm-add-tree-btn">
                  ${iconSpan('plus')} Register Adopted Tree
                </button>`
              : `
                <button class="btn btn-secondary btn-sm" type="button" id="comm-submit-report-btn">
                  ${iconSpan('send')} Report Field Issue
                </button>
                ${
                  role === 'officer'
                    ? `<button class="btn btn-primary btn-sm" type="button" id="comm-publish-adv-btn">
                        ${iconSpan('bell-ring')} Publish Official Advisory
                      </button>`
                    : ''
                }
              `
        }
      </div>
    </div>

    ${
      activeTab === 'plots'
        ? renderFarmerPlotsHtml(state, weather, dateFormat)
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

  container.querySelector('#comm-add-plot-btn')?.addEventListener('click', openAddPlotModal);
  container.querySelector('#comm-add-tree-btn')?.addEventListener('click', openAddTreeModal);
  container.querySelector('#comm-submit-report-btn')?.addEventListener('click', openSubmitReportModal);
  container.querySelector('#comm-publish-adv-btn')?.addEventListener('click', openPublishAdvisoryModal);

  container.querySelectorAll('[data-plot-save-water]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const litres = Number(btn.getAttribute('data-plot-save-water')) || 25;
      store.recordWaterSaved(litres);
      showToast(`Logged ${litres} L saved via Rain-Guard irrigation hold!`, 'success');
    });
  });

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

  container.querySelectorAll('[data-officer-action]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const reportId = btn.getAttribute('data-report-id');
      const status = btn.getAttribute('data-officer-action');
      const noteInput = container.querySelector(`[data-officer-note="${reportId}"]`);
      const notes = noteInput ? noteInput.value.trim() : '';
      await store.updateCommunityReportStatus(reportId, status, notes);
      showToast(`Report marked as ${status}.`, 'success');
    });
  });
}

function renderFarmerPlotsHtml(state, weather, dateFormat) {
  const plots = state.fieldPlots || [];
  if (plots.length === 0) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${iconSpan('tractor')}</div>
        <h3>No Agricultural Plots Added Yet</h3>
        <p>Register a crop plot to receive zero-hardware FAO-56 evapotranspiration (ET₀) and rainfall-adjusted irrigation guidance.</p>
      </div>
    `;
  }

  return `
    <div class="notice-banner" style="margin-bottom:18px;">
      ${iconSpan('cloud-rain')}
      <div>
        <strong>Software-Only Smart Irrigation (No Hardware Sensors):</strong> Combines live Open-Meteo
        reference evapotranspiration (ET₀), rainfall probability, and crop growth-stage Kc coefficients to advise when to hold or irrigate.
      </div>
    </div>
    <div class="grid-2">
      ${plots
        .map((plot) => {
          const crop = AGRI_CROPS.find((c) => c.id === plot.cropId) || AGRI_CROPS[0];
          const kc = crop.kcByStage[plot.stage] || 1.0;
          const areaSqM =
            plot.areaUnit === 'hectare'
              ? plot.areaValue * 10000
              : plot.areaUnit === 'acre'
                ? plot.areaValue * 4046.86
                : plot.areaValue * 0.0929;
          // Display practical per-100m² or plot advisory
          const advice = computeSmartIrrigationAdvice(weather, {
            isOutdoor: true,
            cropKc: kc,
            areaSqM: Math.min(Math.round(areaSqM), 500)
          });

          return `
            <article class="card">
              <div class="section-header" style="margin-bottom:10px;">
                <div>
                  <h3 class="section-title">${escapeHtml(plot.name)}</h3>
                  <span class="muted-text">${escapeHtml(plot.cropName)} · ${escapeHtml(plot.areaValue)} ${escapeHtml(
                    plot.areaUnit
                  )} · ${escapeHtml(plot.ward)}</span>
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
                  <span class="meta-item-label">Crop ET Target</span>
                  <span class="meta-item-value">${
                    advice.etCropMm !== null ? `${advice.etCropMm} mm/day` : 'Standard'
                  }</span>
                </div>
              </div>

              <p class="muted-text" style="margin:0 0 12px;">${escapeHtml(advice.reason)}</p>
              ${plot.notes ? `<p class="muted-text" style="margin:0 0 12px;">Note: ${escapeHtml(plot.notes)}</p>` : ''}

              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                ${
                  advice.waterSavedLitres > 0
                    ? `<button class="btn btn-primary btn-sm" type="button" data-plot-save-water="${
                        advice.waterSavedLitres
                      }">
                        ${iconSpan('droplets')} Follow Rain-Guard (+${advice.waterSavedLitres} L saved)
                      </button>`
                    : `<span class="badge badge-neutral">Active care window</span>`
                }
                <button class="icon-btn" type="button" title="Delete plot" data-plot-delete="${escapeHtml(plot.id)}">
                  ${iconSpan('trash-2')}
                </button>
              </div>
            </article>
          `;
        })
        .join('')}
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
        <p>Track street, park, or school saplings in your neighbourhood, log survival check-ins, and earn civic stewardship points.</p>
      </div>
    `;
  }

  return `
    <div class="plant-grid">
      ${trees
        .map(
          (tree) => `
          <article class="plant-card">
            <div class="plant-card-media">
              <img src="${escapeHtml(tree.fallbackImage || './images/tulsi.svg')}" alt="${escapeHtml(tree.species)}" />
              <span class="plant-card-location">${iconSpan('map-pin')} ${escapeHtml(tree.wardLocation)}</span>
            </div>
            <div class="plant-card-body">
              <div>
                <h3 class="plant-card-title">${escapeHtml(tree.nickname)}</h3>
                <div class="plant-card-meta">
                  <span class="badge ${
                    tree.healthStatus === 'Thriving' ? 'badge-completed' : 'badge-due-today'
                  }">${escapeHtml(tree.healthStatus)}</span>
                  <span>${escapeHtml(tree.species)}</span>
                </div>
              </div>
              <p class="muted-text" style="margin:0; font-size:0.84rem;">${escapeHtml(tree.notes)}</p>
              <div class="plant-card-next">
                <span class="muted-text">Last watered</span>
                <strong>${escapeHtml(formatDisplayDate(tree.lastWateredDate, dateFormat))}</strong>
              </div>
            </div>
            <div class="plant-card-footer">
              <button class="btn btn-primary btn-sm" type="button" data-tree-water="${escapeHtml(tree.id)}">
                ${iconSpan('droplets')} Log Watering (+10 pts)
              </button>
            </div>
          </article>
        `
        )
        .join('')}
    </div>
  `;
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
            <h3 class="section-title">Community Field Issue Reports (${reports.length})</h3>
            <p class="muted-text" style="margin:2px 0 0;">
              ${
                role === 'officer'
                  ? 'Officer Verification Queue: inspect field reports and update verification status.'
                  : 'Farmers & citizens report pest or disease symptoms for officer verification.'
              }
            </p>
          </div>
        </div>
        ${
          reports.length === 0
            ? `<p class="muted-text">No field reports submitted yet.</p>`
            : `<div class="task-list">
                ${reports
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
                        rep.officerNotes
                          ? `<div style="padding:8px 10px; background:var(--bg-sage-soft); border-radius:6px; font-size:0.82rem;">
                              <strong>Officer Note:</strong> ${escapeHtml(rep.officerNotes)}
                            </div>`
                          : ''
                      }
                      ${
                        role === 'officer'
                          ? `
                            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">
                              <input class="form-control" type="text" placeholder="Officer verification note..."
                                data-officer-note="${escapeHtml(rep.id)}" value="${escapeHtml(rep.officerNotes)}"
                                style="flex:1; min-width:160px; padding:6px 10px; font-size:0.82rem;" />
                              <button class="btn btn-primary btn-sm" type="button"
                                data-report-id="${escapeHtml(rep.id)}" data-officer-action="verified">Verify</button>
                              <button class="btn btn-secondary btn-sm" type="button"
                                data-report-id="${escapeHtml(rep.id)}" data-officer-action="resolved">Resolve</button>
                              <button class="btn btn-ghost btn-sm" type="button"
                                data-report-id="${escapeHtml(rep.id)}" data-officer-action="dismissed">Dismiss</button>
                            </div>
                          `
                          : ''
                      }
                    </article>
                  `
                  )
                  .join('')}
              </div>`
        }
      </section>
    </div>
  `;
}

function openAddPlotModal() {
  const today = getTodayLocal();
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
            <label class="form-label" for="plot-crop">Crop *</label>
            <select class="form-control" id="plot-crop" name="cropId">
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
            <label class="form-label" for="plot-ward">Village / Ward Cluster</label>
            <input class="form-control" id="plot-ward" name="ward" value="Ward 4 · Local Cluster" />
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

function openAddTreeModal() {
  const today = getTodayLocal();
  openModal(
    'Adopt a Community Tree',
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
            <input class="form-control" id="tree-ward" name="wardLocation" required placeholder="e.g., Ward 4 Main Park" />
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
            <label class="form-label" for="tree-notes">Notes</label>
            <textarea class="form-control" id="tree-notes" name="notes" placeholder="Tree guard status, soil basin, watering notes..."></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="tree-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Register Sapling</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      bodyEl.querySelector('#tree-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#tree-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        store.addAdoptedTree({
          species: form.species.value,
          nickname: form.nickname.value || form.species.value,
          wardLocation: form.wardLocation.value,
          plantedDate: form.plantedDate.value,
          lastWateredDate: form.plantedDate.value,
          healthStatus: form.healthStatus.value,
          notes: form.notes.value
        });
        showToast('Community sapling registered!', 'success');
        closeModal();
      });
    }
  );
}

function openSubmitReportModal() {
  openModal(
    'Submit Field Issue to Agricultural Officer',
    `
      <form id="report-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="rep-crop">Crop or Plant *</label>
            <input class="form-control" id="rep-crop" name="cropOrPlant" required placeholder="e.g., Tomato, Mustard, Rose" />
          </div>
          <div class="form-group">
            <label class="form-label" for="rep-ward">Village / Ward *</label>
            <input class="form-control" id="rep-ward" name="locationWard" required value="Ward 4 · Local Cluster" />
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
            <label class="form-label" for="rep-desc">Field Observation Notes *</label>
            <textarea class="form-control" id="rep-desc" name="description" required
              placeholder="Describe affected leaves/stems, when it started, and irrigation history..."></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-secondary" type="button" id="rep-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit">Send Report</button>
        </div>
      </form>
    `,
    (bodyEl) => {
      bodyEl.querySelector('#rep-cancel')?.addEventListener('click', closeModal);
      bodyEl.querySelector('#report-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const symptoms = Array.from(form.querySelectorAll('input[name="symptoms"]:checked')).map(
          (cb) => cb.value
        );
        await store.addCommunityReport({
          cropOrPlant: form.cropOrPlant.value,
          locationWard: form.locationWard.value,
          severity: form.severity.value,
          symptoms,
          description: form.description.value
        });
        showToast('Report sent to Agricultural Officer queue!', 'success');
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
