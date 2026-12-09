/**
 * Module 6: Rule-Based Care Recommendations, Crop NPK Calculator & IPM Symptom Triage
 */

import {
  AGRI_CROPS,
  CROP_STAGES,
  SYMPTOM_CATALOG,
  calculateNpkDosage,
  evaluateSymptomTriage
} from '../data/agriKnowledgeBase.js';
import {
  CARE_DISCLAIMER,
  PLANT_CARE_PROFILES,
  PLANT_CATEGORIES,
  recommendCareForPlant
} from '../data/plantDatabase.js';
import { store } from '../services/store.js';
import { escapeHtml } from '../utils/helpers.js';
import { iconSpan, mountIcons, showToast } from '../utils/ui.js';
import { openTaskFormModal } from './modals.js';

const recUiState = {
  tab: 'plants', // 'plants' | 'npk' | 'triage'
  queryName: 'Tulsi',
  category: 'Herbs',
  selectedUserPlantId: '',
  npk: { cropId: 'tomato', areaValue: 1, areaUnit: 'acre', soilN: 'medium', soilP: 'medium', soilK: 'medium', soilPh: 6.5 },
  triage: { cropId: 'tomato', stage: 'Flowering', symptomIds: ['brown_spots_rings'] }
};

export function renderRecommendationsView(container, { navigate } = {}) {
  const state = store.getState();

  container.innerHTML = `
    <div class="toolbar">
      <div class="segmented-control" role="tablist" aria-label="Guidance tools">
        <button class="segmented-btn ${recUiState.tab === 'plants' ? 'is-active' : ''}" type="button" data-rec-tab="plants">
          ${iconSpan('sprout')} Home Plants Guide
        </button>
        <button class="segmented-btn ${recUiState.tab === 'npk' ? 'is-active' : ''}" type="button" data-rec-tab="npk">
          ${iconSpan('calculator')} Crop NPK Calculator
        </button>
        <button class="segmented-btn ${recUiState.tab === 'triage' ? 'is-active' : ''}" type="button" data-rec-tab="triage">
          ${iconSpan('shield-alert')} IPM Symptom Triage
        </button>
      </div>
    </div>

    ${
      recUiState.tab === 'plants'
        ? renderHomePlantGuideHtml(state)
        : recUiState.tab === 'npk'
          ? renderNpkCalculatorHtml()
          : renderSymptomTriageHtml()
    }
  `;

  mountIcons(container);

  container.querySelectorAll('[data-rec-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      recUiState.tab = btn.getAttribute('data-rec-tab');
      renderRecommendationsView(container, { navigate });
    });
  });

  if (recUiState.tab === 'plants') {
    bindHomePlantEvents(container, state);
  } else if (recUiState.tab === 'npk') {
    bindNpkEvents(container, navigate);
  } else {
    bindTriageEvents(container, navigate);
  }
}

function renderHomePlantGuideHtml(state) {
  const { matched, profile } = recommendCareForPlant(recUiState.queryName, recUiState.category);
  return `
    <div class="notice-banner is-warning" style="margin-bottom:18px;">
      ${iconSpan('info')}
      <div>
        <strong>Rule-Based General Guidance (Non-AI):</strong> ${escapeHtml(CARE_DISCLAIMER)}
      </div>
    </div>

    <div class="card" style="margin-bottom:20px;">
      <div class="section-header">
        <div>
          <h3 class="section-title">Look Up Plant Care Guidance</h3>
          <p class="muted-text" style="margin:2px 0 0;">
            Select one of your registered plants or search a plant species / category below.
          </p>
        </div>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label class="form-label" for="rec-user-plant">Match From My Plants</label>
          <select class="form-control" id="rec-user-plant">
            <option value="">-- Choose from your collection --</option>
            ${state.plants
              .map(
                (p) =>
                  `<option value="${escapeHtml(p.id)}" ${
                    p.id === recUiState.selectedUserPlantId ? 'selected' : ''
                  }>${escapeHtml(p.name)} (${escapeHtml(p.category)})</option>`
              )
              .join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="rec-profile-preset">Built-in Knowledge Base (10 Plants)</label>
          <select class="form-control" id="rec-profile-preset">
            ${PLANT_CARE_PROFILES.map(
              (p) =>
                `<option value="${escapeHtml(p.name)}" ${
                  p.id === profile.id ? 'selected' : ''
                }>${escapeHtml(p.name)} — ${escapeHtml(p.category)}</option>`
            ).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="rec-query-name">Plant Name / Type</label>
          <input class="form-control" id="rec-query-name" type="text"
            placeholder="e.g., Tulsi, Rose, Aloe Vera, Peace Lily..."
            value="${escapeHtml(recUiState.queryName)}" />
        </div>

        <div class="form-group">
          <label class="form-label" for="rec-category">Fallback Category</label>
          <select class="form-control" id="rec-category">
            ${PLANT_CATEGORIES.map(
              (cat) =>
                `<option value="${escapeHtml(cat)}" ${
                  cat === recUiState.category ? 'selected' : ''
                }>${escapeHtml(cat)}</option>`
            ).join('')}
          </select>
        </div>
      </div>
    </div>

    <section class="card" style="margin-bottom:20px;">
      <div class="detail-hero" style="margin-bottom:0;">
        <img class="detail-photo" src="${escapeHtml(profile.imageUrl)}" alt="${escapeHtml(profile.name)}" />
        <div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <h2 style="font-size:1.45rem;">${escapeHtml(profile.name)}</h2>
            <span class="badge ${matched ? 'badge-completed' : 'badge-upcoming'}">
              ${matched ? 'Exact Species Match' : 'Category General Guidance'}
            </span>
          </div>
          <p class="muted-text" style="margin:4px 0 12px;">${escapeHtml(profile.scientificName)}</p>

          <div class="meta-list" style="margin-bottom:16px;">
            <div class="meta-item">
              <span class="meta-item-label">Starting Watering Interval</span>
              <span class="meta-item-value">Every ${escapeHtml(profile.wateringIntervalDays)} days (general)</span>
            </div>
            <div class="meta-item">
              <span class="meta-item-label">Sunlight Preference</span>
              <span class="meta-item-value">${escapeHtml(profile.sunlightPreference)}</span>
            </div>
            <div class="meta-item">
              <span class="meta-item-label">Starting Fertilising Cadence</span>
              <span class="meta-item-value">Every ${escapeHtml(profile.fertilisingIntervalDays)} days</span>
            </div>
            <div class="meta-item">
              <span class="meta-item-label">Recommended Soil</span>
              <span class="meta-item-value">${escapeHtml(profile.soilGuidance)}</span>
            </div>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            ${
              state.plants.length > 0
                ? `<button class="btn btn-primary" type="button" id="rec-apply-schedule">
                    ${iconSpan('calendar-plus')} Customise & Schedule Watering
                  </button>`
                : ''
            }
            <button class="btn btn-secondary" type="button" id="rec-add-plant-preset">
              ${iconSpan('plus')} Add ${escapeHtml(profile.name)} to My Plants
            </button>
          </div>
        </div>
      </div>
    </section>

    <div class="grid-2">
      <section class="card">
        <h3 class="section-title" style="margin-bottom:12px;">Care Guidance Breakdown</h3>
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div>
            <strong>${iconSpan('droplets')} General Watering Guidance</strong>
            <p class="muted-text" style="margin:4px 0 0;">${escapeHtml(profile.wateringGuidance)}</p>
          </div>
          <div>
            <strong>${iconSpan('sun')} Sunlight Guidance</strong>
            <p class="muted-text" style="margin:4px 0 0;">${escapeHtml(profile.sunlightGuidance)}</p>
          </div>
          <div>
            <strong>${iconSpan('sprout')} Fertilising Guidance</strong>
            <p class="muted-text" style="margin:4px 0 0;">${escapeHtml(profile.fertilisingGuidance)}</p>
          </div>
        </div>
      </section>

      <section class="card">
        <h3 class="section-title" style="margin-bottom:12px;">Suggested Starting Care Activities</h3>
        <div class="task-list" style="margin-bottom:16px;">
          ${profile.suggestedActivities
            .map(
              (act) => `
              <div class="task-row">
                <div class="task-row-main">
                  <div class="task-row-title">${escapeHtml(act.activityType)}</div>
                  <div class="task-row-sub">${escapeHtml(act.notes)}</div>
                </div>
                ${
                  state.plants.length > 0
                    ? `<button class="btn btn-secondary btn-sm" type="button"
                        data-rec-act="${escapeHtml(act.activityType)}"
                        data-rec-repeat="${escapeHtml(act.repeatInterval)}"
                        data-rec-days="${escapeHtml(act.customIntervalDays || 1)}"
                        data-rec-notes="${escapeHtml(act.notes)}">
                        Customise
                      </button>`
                    : ''
                }
              </div>
            `
            )
            .join('')}
        </div>
        <h4 style="font-size:0.92rem; margin-bottom:8px;">Practical Care Tips</h4>
        <ul style="margin:0; padding-left:18px; color:var(--muted); font-size:0.86rem;">
          ${profile.careTips.map((tip) => `<li style="margin-bottom:4px;">${escapeHtml(tip)}</li>`).join('')}
        </ul>
      </section>
    </div>
  `;
}

function renderNpkCalculatorHtml() {
  const res = calculateNpkDosage(recUiState.npk);
  const { npk } = recUiState;

  return `
    <div class="notice-banner is-warning" style="margin-bottom:18px;">
      ${iconSpan('info')}
      <div><strong>Soil & Nutrient Baseline:</strong> ${escapeHtml(res.disclaimer)}</div>
    </div>

    <div class="grid-2">
      <section class="card">
        <h3 class="section-title" style="margin-bottom:14px;">Plot & Soil Health Card Inputs</h3>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="npk-crop">Crop</label>
            <select class="form-control" id="npk-crop">
              ${AGRI_CROPS.map(
                (c) => `<option value="${escapeHtml(c.id)}" ${c.id === npk.cropId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="npk-ph">Soil pH</label>
            <input class="form-control" id="npk-ph" type="number" step="0.1" min="4" max="9.5" value="${escapeHtml(npk.soilPh)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="npk-area">Plot Area</label>
            <input class="form-control" id="npk-area" type="number" step="0.1" min="0.1" value="${escapeHtml(npk.areaValue)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="npk-unit">Area Unit</label>
            <select class="form-control" id="npk-unit">
              <option value="acre" ${npk.areaUnit === 'acre' ? 'selected' : ''}>Acres</option>
              <option value="hectare" ${npk.areaUnit === 'hectare' ? 'selected' : ''}>Hectares</option>
              <option value="sqft" ${npk.areaUnit === 'sqft' ? 'selected' : ''}>Sq. ft</option>
            </select>
          </div>
          ${['N', 'P', 'K']
            .map((el) => {
              const key = `soil${el}`;
              return `
                <div class="form-group">
                  <label class="form-label" for="npk-${el}">Soil ${el} Rating</label>
                  <select class="form-control" id="npk-${el}">
                    <option value="low" ${npk[key] === 'low' ? 'selected' : ''}>Low (+25%)</option>
                    <option value="medium" ${npk[key] === 'medium' ? 'selected' : ''}>Medium (Standard)</option>
                    <option value="high" ${npk[key] === 'high' ? 'selected' : ''}>High (-25%)</option>
                  </select>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3 class="section-title">Calculated Dosage for ${escapeHtml(res.cropName)}</h3>
          <span class="badge badge-upcoming">${res.acres} acres</span>
        </div>

        <div class="meta-list" style="margin-top:0; margin-bottom:14px;">
          <div class="meta-item">
            <span class="meta-item-label">Nitrogen (N)</span>
            <span class="meta-item-value">${res.nKg} kg</span>
          </div>
          <div class="meta-item">
            <span class="meta-item-label">Phosphorus (P₂O₅)</span>
            <span class="meta-item-value">${res.pKg} kg</span>
          </div>
          <div class="meta-item">
            <span class="meta-item-label">Potassium (K₂O)</span>
            <span class="meta-item-value">${res.kKg} kg</span>
          </div>
          <div class="meta-item">
            <span class="meta-item-label">Organic Compost / FYM</span>
            <span class="meta-item-value">${res.compostKg.toLocaleString()} kg</span>
          </div>
        </div>

        <p class="muted-text" style="margin:0 0 12px;">${escapeHtml(res.phNote)}</p>
        <h4 style="font-size:0.9rem; margin-bottom:8px;">Recommended Split Application</h4>
        <ul style="margin:0; padding-left:18px; font-size:0.86rem; color:var(--charcoal);">
          ${res.splitSchedule.map((step) => `<li style="margin-bottom:6px;">${escapeHtml(step)}</li>`).join('')}
        </ul>
      </section>
    </div>
  `;
}

function renderSymptomTriageHtml() {
  const result = evaluateSymptomTriage(recUiState.triage);
  const { triage } = recUiState;

  return `
    <div class="notice-banner is-warning" style="margin-bottom:18px;">
      ${iconSpan('info')}
      <div><strong>IPM Rule-Based Triage:</strong> ${escapeHtml(result.disclaimer)}</div>
    </div>

    <div class="grid-2">
      <section class="card">
        <h3 class="section-title" style="margin-bottom:14px;">Select Crop, Stage & Observed Symptoms</h3>
        <div class="form-grid" style="margin-bottom:14px;">
          <div class="form-group">
            <label class="form-label" for="tri-crop">Crop</label>
            <select class="form-control" id="tri-crop">
              ${AGRI_CROPS.map(
                (c) => `<option value="${escapeHtml(c.id)}" ${c.id === triage.cropId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tri-stage">Growth Stage</label>
            <select class="form-control" id="tri-stage">
              ${CROP_STAGES.map(
                (s) => `<option value="${escapeHtml(s)}" ${s === triage.stage ? 'selected' : ''}>${escapeHtml(s)}</option>`
              ).join('')}
            </select>
          </div>
        </div>

        <div class="checklist-grid">
          ${SYMPTOM_CATALOG.map(
            (s) => `
              <label class="checklist-option">
                <input type="checkbox" data-tri-sym="${escapeHtml(s.id)}" ${
                  triage.symptomIds.includes(s.id) ? 'checked' : ''
                } />
                <span>${escapeHtml(s.label)}</span>
              </label>
            `
          ).join('')}
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3 class="section-title">IPM First-Aid & Escalation</h3>
          <span class="badge ${result.shouldEscalate ? 'badge-overdue' : 'badge-completed'}">
            ${escapeHtml(result.urgency)}
          </span>
        </div>

        ${
          result.matched.length === 0
            ? `<p class="muted-text">Select one or more observed symptoms on the left to review safe IPM guidance.</p>`
            : `<div class="task-list" style="margin-bottom:16px;">
                ${result.matched
                  .map(
                    (item) => `
                    <div class="advisory-card ${item.escalate ? 'is-watch' : ''}">
                      <strong>${escapeHtml(item.likelyCauses.join(' / '))}</strong>
                      <ul style="margin:8px 0 0; padding-left:18px; font-size:0.85rem;">
                        ${item.ipmSteps.map((st) => `<li style="margin-bottom:4px;">${escapeHtml(st)}</li>`).join('')}
                      </ul>
                    </div>
                  `
                  )
                  .join('')}
              </div>`
        }

        <button class="btn btn-primary btn-sm" type="button" id="tri-escalate-btn">
          ${iconSpan('send')} Escalate to Agricultural Officer Hub
        </button>
      </section>
    </div>
  `;
}

function bindHomePlantEvents(container, state) {
  const { profile } = recommendCareForPlant(recUiState.queryName, recUiState.category);
  container.querySelector('#rec-user-plant')?.addEventListener('change', (e) => {
    const id = e.target.value;
    recUiState.selectedUserPlantId = id;
    const plant = state.plants.find((p) => p.id === id);
    if (plant) {
      recUiState.queryName = plant.name;
      recUiState.category = plant.category;
      renderRecommendationsView(container);
    }
  });

  container.querySelector('#rec-profile-preset')?.addEventListener('change', (e) => {
    recUiState.queryName = e.target.value;
    const found = PLANT_CARE_PROFILES.find((p) => p.name === e.target.value);
    if (found) recUiState.category = found.category;
    recUiState.selectedUserPlantId = '';
    renderRecommendationsView(container);
  });

  container.querySelector('#rec-query-name')?.addEventListener('input', (e) => {
    recUiState.queryName = e.target.value;
    renderRecommendationsView(container);
    const input = container.querySelector('#rec-query-name');
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  });

  container.querySelector('#rec-category')?.addEventListener('change', (e) => {
    recUiState.category = e.target.value;
    renderRecommendationsView(container);
  });

  container.querySelector('#rec-apply-schedule')?.addEventListener('click', () => {
    openTaskFormModal({
      presetPlantId: recUiState.selectedUserPlantId || state.plants[0]?.id,
      presetActivity: 'Watering',
      presetRepeat: 'custom',
      presetCustomDays: profile.wateringIntervalDays,
      presetNotes: profile.wateringGuidance
    });
  });

  container.querySelector('#rec-add-plant-preset')?.addEventListener('click', () => {
    store.addPlant({
      name: profile.name,
      type: profile.scientificName,
      category: profile.category,
      location: profile.defaultLocation,
      sunlightPreference: profile.sunlightPreference,
      wateringInterval: profile.wateringIntervalDays,
      fertilisingInterval: profile.fertilisingIntervalDays,
      fallbackImage: profile.imageUrl,
      notes: profile.careTips[0] || ''
    });
    showToast(`Added ${profile.name} using recommended starting intervals.`, 'success');
  });

  container.querySelectorAll('[data-rec-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openTaskFormModal({
        presetPlantId: recUiState.selectedUserPlantId || state.plants[0]?.id,
        presetActivity: btn.getAttribute('data-rec-act'),
        presetRepeat: btn.getAttribute('data-rec-repeat'),
        presetCustomDays: Number(btn.getAttribute('data-rec-days')) || 1,
        presetNotes: btn.getAttribute('data-rec-notes')
      });
    });
  });
}

function bindNpkEvents(container, navigate) {
  const rerender = () => renderRecommendationsView(container, { navigate });
  container.querySelector('#npk-crop')?.addEventListener('change', (e) => {
    recUiState.npk.cropId = e.target.value;
    rerender();
  });
  container.querySelector('#npk-area')?.addEventListener('change', (e) => {
    recUiState.npk.areaValue = Number(e.target.value) || 1;
    rerender();
  });
  container.querySelector('#npk-unit')?.addEventListener('change', (e) => {
    recUiState.npk.areaUnit = e.target.value;
    rerender();
  });
  container.querySelector('#npk-ph')?.addEventListener('change', (e) => {
    recUiState.npk.soilPh = Number(e.target.value) || 6.5;
    rerender();
  });
  ['N', 'P', 'K'].forEach((el) => {
    container.querySelector(`#npk-${el}`)?.addEventListener('change', (e) => {
      recUiState.npk[`soil${el}`] = e.target.value;
      rerender();
    });
  });
}

function bindTriageEvents(container, navigate) {
  const rerender = () => renderRecommendationsView(container, { navigate });
  container.querySelector('#tri-crop')?.addEventListener('change', (e) => {
    recUiState.triage.cropId = e.target.value;
    rerender();
  });
  container.querySelector('#tri-stage')?.addEventListener('change', (e) => {
    recUiState.triage.stage = e.target.value;
    rerender();
  });
  container.querySelectorAll('[data-tri-sym]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.getAttribute('data-tri-sym');
      const set = new Set(recUiState.triage.symptomIds);
      if (cb.checked) set.add(id);
      else set.delete(id);
      recUiState.triage.symptomIds = Array.from(set);
      rerender();
    });
  });
  container.querySelector('#tri-escalate-btn')?.addEventListener('click', () => {
    if (typeof navigate === 'function') navigate('community');
  });
}
