import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderCommunityView } from '../src/modules/community.js';
import { renderDashboard } from '../src/modules/dashboard.js';
import { renderGrowthDiaryView } from '../src/modules/growth.js';
import { renderInsightsView } from '../src/modules/insights.js';
import { renderPlantsView } from '../src/modules/plants.js';
import { renderRecommendationsView } from '../src/modules/recommendations.js';
import { renderRemindersView } from '../src/modules/reminders.js';
import { renderRewardsView } from '../src/modules/rewards.js';
import { renderCalendarView } from '../src/modules/scheduler.js';
import { renderSettingsView } from '../src/modules/settings.js';
import { store } from '../src/services/store.js';
import { createAmbientParticle, drawParticleShape, initBotanicalParticles } from '../src/utils/botanicalParticles.js';
import { translateElementTree } from '../src/utils/i18n.js';
import { generateQrDataUrl, getActiveShareUrl } from '../src/utils/qr.js';

function loadAppShellDom() {
  const htmlPath = path.resolve(process.cwd(), 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  document.documentElement.innerHTML = html;
}

describe('DOM Integration — All 9 Modules & User Flows', () => {
  beforeEach(async () => {
    localStorage.clear();
    loadAppShellDom();
    await store.resetAllData();
  });

  it('renders empty state on fresh installation and loads demo data cleanly', async () => {
    const main = document.getElementById('main-content');
    const navigate = () => {};

    renderDashboard(main, { navigate });
    expect(main.textContent).toContain('Start Your Smart Plant Care Routine');

    await store.loadDemoData();
    renderDashboard(main, { navigate });
    expect(main.textContent).toContain('Total Plants');
    expect(main.textContent).toContain('5');
    expect(main.textContent).toContain('Weekly Care Progress');
  });

  it('renders all 9 modules with demo data without runtime errors and reflects live updates', async () => {
    await store.loadDemoData();
    const main = document.getElementById('main-content');
    const navigate = () => {};

    // Plants view + search filter
    renderPlantsView(main, { navigate });
    expect(main.textContent).toContain('Tulsi');
    expect(main.textContent).toContain('Snake Plant');

    // Care Calendar (Monthly & Weekly)
    renderCalendarView(main, { navigate });
    expect(main.textContent).toContain('Daily Task List');
    main.querySelector('[data-cal-mode="week"]')?.click();
    expect(main.querySelector('.week-grid')).not.toBeNull();

    // Reminders + task completion updates rewards
    renderRemindersView(main, { navigate });
    expect(main.textContent).toContain('Priority Reminder Engine');
    const beforePoints = store.getMetrics().rewardsSummary.totalPoints;
    const completeBtn = main.querySelector('[data-rem-complete]');
    expect(completeBtn).not.toBeNull();
    completeBtn.click();
    const afterPoints = store.getMetrics().rewardsSummary.totalPoints;
    expect(afterPoints).toBeGreaterThan(beforePoints);

    // Growth Diary + Before/After comparison
    renderGrowthDiaryView(main, { navigate });
    expect(main.textContent).toContain('Before & After Comparison');
    expect(main.querySelectorAll('.compare-card')).toHaveLength(2);

    // Recommendations (Home Plants + NPK Calculator + IPM Symptom Triage)
    renderRecommendationsView(main, { navigate });
    expect(main.textContent).toContain('Rule-Based General Guidance');
    expect(main.textContent).toContain('Ocimum tenuiflorum');
    main.querySelector('[data-rec-tab="npk"]')?.click();
    expect(main.textContent).toContain('Calculated Dosage');
    main.querySelector('[data-rec-tab="triage"]')?.click();
    expect(main.textContent).toContain('IPM First-Aid');

    // Field & Community Hub (Map, Farmer Plots & Water Log, Crop Ledger & Mandi, Trees, Officer Reports)
    store.setRole('officer');
    renderCommunityView(main, { navigate });
    expect(main.textContent).toContain('Official Agricultural Officer Advisories');
    main.querySelector('[data-comm-tab="map"]')?.click();
    expect(main.textContent).toContain('Real Nearby Nurseries & Agri Services');
    main.querySelector('[data-comm-tab="plots"]')?.click();
    expect(main.textContent).toContain('East Drip Block A');
    expect(main.textContent).toContain('Actual Measured Irrigation Logs');
    main.querySelector('[data-comm-tab="ledger"]')?.click();
    expect(main.textContent).toContain('Crop Expense & Harvest Ledger');
    expect(main.textContent).toContain('Verified Local Mandi Rates');
    main.querySelector('[data-comm-tab="trees"]')?.click();
    expect(main.textContent).toContain('Ward 4 Park Sapling');

    // Rewards
    renderRewardsView(main, { navigate });
    expect(main.textContent).toContain('Achievement Badges');
    expect(main.textContent).toContain('7-Day Care Streak');

    // Insights
    renderInsightsView(main, { navigate });
    expect(main.textContent).toContain('Weekly Completion Rate');
    expect(main.textContent).toContain('Plant-Wise Summary');

    // Settings + JSON export bundle
    renderSettingsView(main, { navigate });
    expect(main.textContent).toContain('Online Real-Time Architecture');
    const bundle = await store.exportBundle();
    expect(bundle.app).toBe('PlantCare');
    expect(bundle.data.plants).toHaveLength(5);

    // Import bundle back into clean store
    await store.resetAllData();
    expect(store.getState().plants).toHaveLength(0);
    await store.importBundle(bundle);
    expect(store.getState().plants).toHaveLength(5);
  });

  it('renders 5km outbreak alert, 24h spray strip, crop rotation warning, survival audit, and language switch', async () => {
    await store.loadDemoData();
    const main = document.getElementById('main-content');
    const navigate = () => {};

    // Seed weather with 24h hourlySprayTimeline & nearby verified outbreak
    store.weather = {
      locationName: 'Bengaluru, Karnataka',
      current: { temperatureC: 24, windKmh: 8, precipitationMm: 0, next3hRainProbPct: 10 },
      past7DaysRainMm: 2,
      daily: [{ precipProbPct: 10, precipMm: 0, et0Mm: 4.1, tempMaxC: 28, sunrise: '06:28', sunset: '17:58', uvMax: 7 }],
      hourlySprayTimeline: [
        { hourIso: '2026-12-09T07:00', timeLabel: '07:00', tempC: 22, windKmh: 6, rainProbPct: 5, status: 'SAFE', tone: 'safe', shortLabel: 'Safe' },
        { hourIso: '2026-12-09T12:00', timeLabel: '12:00', tempC: 35, windKmh: 9, rainProbPct: 5, status: 'HOLD_HEAT', tone: 'warning', shortLabel: 'Heat' }
      ]
    };

    const rep = await store.addCommunityReport({
      cropOrPlant: 'Tomato',
      locationWard: 'Indiranagar Cluster',
      severity: 'high',
      description: 'Confirmed late blight within 2km'
    });
    await store.updateCommunityReportStatus(
      rep.id,
      'verified',
      'Verified by AO',
      'Remove infected leaves & spray copper bio-fungicide.'
    );

    renderDashboard(main, { navigate });
    expect(main.textContent).toContain('24-Hour Safe-Spraying Forecast Strip');
    expect(main.textContent).toContain('5 km Outbreak Risk Zone Alert');

    // Language switch to Hindi
    store.setLanguage('hi');
    renderDashboard(main, { navigate });
    expect(main.textContent).toContain('कुल पौधे');
    store.setLanguage('en');

    // Crop Rotation Advisor in Plots tab
    store.setRole('officer');
    renderCommunityView(main, { navigate });
    main.querySelector('[data-comm-tab="plots"]')?.click();
    expect(main.textContent).toContain('Crop Rotation Advisor');

    // Survival Audit in Adopt-a-Tree tab
    main.querySelector('[data-comm-tab="trees"]')?.click();
    expect(main.textContent).toContain('Civic Survival Rate');
    expect(main.textContent).toContain('Survival Audit');

    // Archive Search & Promote to Advisory in Reports tab
    main.querySelector('[data-comm-tab="reports"]')?.click();
    expect(main.querySelector('#report-archive-search')).not.toBeNull();
    expect(main.querySelector('[data-promote-advisory]')).not.toBeNull();
  });

  it('plots in-map directions without external Google Maps redirect and translates full DOM cleanly', async () => {
    await store.loadDemoData();
    const main = document.getElementById('main-content');
    const navigate = () => {};

    // Seed nearby service & inspect map tab
    store.nearbyLoading = false;
    store.nearbyError = null;
    store.nearbyServices = [
      {
        id: 'svc-1',
        name: 'Lalbagh Nursery & Seeds',
        category: 'Plant Nursery / Garden Centre',
        address: 'Channasandra Main, 560098',
        latitude: 12.915,
        longitude: 77.535,
        distanceKm: 1.8
      }
    ];
    store.nearbyAttempted = true;

    store.setRole('citizen');
    renderCommunityView(main, { navigate });
    main.querySelector('[data-comm-tab="map"]')?.click();
    expect(main.querySelectorAll('a[href*="google.com/maps"]')).toHaveLength(0);
    const dirBtn = main.querySelector('[data-inmap-dir-lat]');
    expect(dirBtn).not.toBeNull();
    dirBtn.click();
    // Allow async OSRM/fallback resolution microtask
    await new Promise((r) => setTimeout(r, 30));
    const panel = main.querySelector('#inmap-directions-panel');
    expect(panel.hidden).toBe(false);
    expect(panel.textContent).toContain('Lalbagh Nursery & Seeds');

    // Full DOM translation across My Plants (including dropdown options + scientific preservation)
    renderPlantsView(main, { navigate });
    translateElementTree(main, 'kn');
    expect(main.textContent).toContain('ಎಲ್ಲಾ ವರ್ಗಗಳು');
    expect(main.textContent).toContain('ಒಳಾಂಗಣ ಸಸಿಗಳು');
    translateElementTree(main, 'en');
    expect(main.textContent).toContain('All Categories');
    expect(main.textContent).toContain('Indoor plants');

    // Verify demo plant images use real .jpg photos rather than cartoon .svg files
    const imgs = Array.from(main.querySelectorAll('.plant-card-media img'));
    expect(imgs.length).toBeGreaterThanOrEqual(5);
    expect(imgs.every((img) => img.getAttribute('src')?.endsWith('.jpg'))).toBe(true);
  });

  it('mounts restrained botanical & Mother Earth particles with mouse/click interaction and Settings toggle', () => {
    const sample = createAmbientParticle(1280, 800, true);
    expect(['leaf', 'blossom', 'sprout', 'earth']).toContain(sample.type);

    const mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      ellipse: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      clearRect: vi.fn(),
      setTransform: vi.fn()
    };

    const canvas = document.createElement('canvas');
    canvas.id = 'botanical-particles-canvas';
    canvas.getContext = () => mockCtx;
    document.body.appendChild(canvas);

    for (const type of ['leaf', 'blossom', 'sprout', 'earth']) {
      drawParticleShape(mockCtx, { ...sample, type });
    }
    expect(mockCtx.save).toHaveBeenCalled();

    const ctrl = initBotanicalParticles({ enabled: true });
    expect(ctrl.getStats().ambientCount).toBe(17);
    ctrl.triggerClickAt(320, 240);
    expect(ctrl.getStats().burstCount).toBe(4);
    expect(ctrl.getStats().rippleCount).toBe(1);

    ctrl.setEnabled(false);
    expect(ctrl.getStats().enabled).toBe(false);
    ctrl.destroy();
  });

  it('generates real scannable QR data URLs for public deployment links', async () => {
    expect(getActiveShareUrl()).toContain('https://');
    const dataUrl = await generateQrDataUrl('https://varti-a1acc.web.app', 240);
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(dataUrl.length).toBeGreaterThan(200);
  });
});
