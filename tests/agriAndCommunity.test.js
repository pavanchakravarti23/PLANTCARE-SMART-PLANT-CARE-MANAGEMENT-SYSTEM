import { describe, expect, it, vi } from 'vitest';
import {
  calculateNpkDosage,
  evaluateSymptomTriage,
  recommendNextRotationCrop
} from '../src/data/agriKnowledgeBase.js';
import {
  addAdoptedTreeInState,
  addCommunityReportInState,
  addCropLedgerEntryInState,
  addFieldPlotInState,
  addIrrigationLogInState,
  addMandiPriceInState,
  addOfficerAdvisoryInState,
  checkOutbreakProximity,
  computeCropFinancials,
  computeTreeSurvivalStats,
  logTreeSurvivalCheckInInState,
  logTreeWateringInState,
  recordWaterSavedInState,
  updateCommunityReportStatusInState
} from '../src/services/engine.js';
import { fetchInMapDirections, haversineKm } from '../src/services/nearbyServices.js';
import { createDemoState, createEmptyState, validateAndNormalizeState } from '../src/services/storage.js';
import {
  computeHourlySprayTimeline,
  computeSafeSprayWindow,
  computeSmartIrrigationAdvice,
  searchWeatherLocation
} from '../src/services/weather.js';
import {
  INDIAN_SPEECH_LANGUAGES,
  SUPPORTED_LANGUAGES,
  startVoiceDictation,
  t,
  translateIndianTextToEnglish,
  translatePhrase
} from '../src/utils/i18n.js';

describe('Real-Time Online Weather, Safe Spray, Irrigation Ledger, Crop Financials, Haversine & 3-Role Workflows', () => {
  it('computes Rain-Guard hold and observed 7-day rain hold accurately', () => {
    const rainyWeather = {
      past7DaysRainMm: 10,
      current: { precipitationMm: 0 },
      daily: [{ precipProbPct: 80, precipMm: 12, et0Mm: 4.0, tempMaxC: 27 }]
    };
    const advice = computeSmartIrrigationAdvice(rainyWeather, { isOutdoor: true, cropKc: 1.0, areaSqM: 100 });
    expect(advice.action).toBe('HOLD_RAIN');
    expect(advice.waterSavedLitres).toBe(400);

    const observedRainWeather = {
      past7DaysRainMm: 45,
      current: { precipitationMm: 0 },
      daily: [{ precipProbPct: 10, precipMm: 0, et0Mm: 3.5, tempMaxC: 26 }]
    };
    const obsAdvice = computeSmartIrrigationAdvice(observedRainWeather, { isOutdoor: true, areaSqM: 10 });
    expect(obsAdvice.action).toBe('HOLD_OBSERVED_RAIN');
  });

  it('computes live safe-spraying window physics from wind, rain, and temperature', () => {
    expect(
      computeSafeSprayWindow({
        current: { windKmh: 7, precipitationMm: 0, next3hRainProbPct: 10, temperatureC: 25 }
      }).status
    ).toBe('SAFE_TO_SPRAY');

    expect(
      computeSafeSprayWindow({
        current: { windKmh: 18, precipitationMm: 0, next3hRainProbPct: 5, temperatureC: 26 }
      }).status
    ).toBe('HOLD_WIND');

    expect(
      computeSafeSprayWindow({
        current: { windKmh: 5, precipitationMm: 0, next3hRainProbPct: 60, temperatureC: 24 }
      }).status
    ).toBe('HOLD_RAIN');

    expect(
      computeSafeSprayWindow({
        current: { windKmh: 5, precipitationMm: 0, next3hRainProbPct: 0, temperatureC: 35 }
      }).status
    ).toBe('HOLD_HEAT');
  });

  it('computes heatwave boost, offline fallback, and accurate Haversine distance', () => {
    const hotWeather = {
      past7DaysRainMm: 0,
      current: { precipitationMm: 0 },
      daily: [{ precipProbPct: 5, precipMm: 0, et0Mm: 6.0, tempMaxC: 39 }]
    };
    const hotAdvice = computeSmartIrrigationAdvice(hotWeather, { isOutdoor: true, cropKc: 1.1, areaSqM: 10 });
    expect(hotAdvice.action).toBe('HEAT_BOOST');
    expect(hotAdvice.estimatedWaterLitres).toBeGreaterThan(60);

    expect(computeSmartIrrigationAdvice(null, { areaSqM: 10 }).action).toBe('STANDARD');
    expect(haversineKm(12.9716, 77.5946, 12.9716, 77.5946)).toBe(0);
    expect(haversineKm(12.9716, 77.5946, 13.0827, 80.2707)).toBeGreaterThan(280);
  });

  it('calculates area-based NPK dosage adjusted for Soil Health Card ratings and pH', () => {
    const res = calculateNpkDosage({
      cropId: 'wheat',
      areaValue: 2,
      areaUnit: 'acre',
      soilN: 'low',
      soilP: 'medium',
      soilK: 'high',
      soilPh: 5.2
    });
    expect(res.nKg).toBe(125);
    expect(res.pKg).toBe(48);
    expect(res.kKg).toBe(24);
    expect(res.phNote).toContain('acidic');
  });

  it('evaluates IPM symptom triage and flags severe symptoms for officer review', () => {
    const res = evaluateSymptomTriage({
      cropId: 'mustard',
      stage: 'Flowering',
      symptomIds: ['curling_sticky_insects']
    });
    expect(res.shouldEscalate).toBe(true);
    expect(res.matched).toHaveLength(1);
    expect(res.matched[0].ipmSteps.length).toBeGreaterThan(0);
  });

  it('logs measured irrigation, real crop expenses/harvest profit, and verified mandi prices', () => {
    let state = createEmptyState();
    const irr = addIrrigationLogInState(state, {
      targetName: 'East Drip Block',
      flowRateLpm: 20,
      durationMinutes: 45,
      source: 'Borewell Drip'
    });
    state = irr.state;
    expect(irr.entry.litresApplied).toBe(900);

    state = addCropLedgerEntryInState(state, {
      cropName: 'Tomato',
      type: 'expense',
      category: 'Seeds',
      amountInr: 2000
    }).state;
    state = addCropLedgerEntryInState(state, {
      cropName: 'Tomato',
      type: 'harvest',
      category: 'Mandi Sale',
      quantityKg: 250,
      amountInr: 6500
    }).state;

    const fin = computeCropFinancials(state);
    expect(fin.totalExpensesInr).toBe(2000);
    expect(fin.totalRevenueInr).toBe(6500);
    expect(fin.netProfitInr).toBe(4500);
    expect(fin.actualCostPerKg).toBe(8);

    state = addMandiPriceInState(state, {
      mandiName: 'APMC Yard',
      crop: 'Tomato',
      minPrice: 1800,
      modalPrice: 2200,
      maxPrice: 2500
    }).state;
    expect(state.mandiPrices).toHaveLength(1);
  });

  it('supports Farmer plot, Citizen tree watering (deduped rewards), Officer verification & v1 backup compatibility', () => {
    let state = createEmptyState();
    state = addFieldPlotInState(state, { name: 'Plot A', cropId: 'tomato', cropName: 'Tomato', areaValue: 1.5 }).state;
    expect(state.fieldPlots).toHaveLength(1);

    const treeAdded = addAdoptedTreeInState(state, {
      species: 'Neem',
      nickname: 'Park Neem',
      latitude: 12.98,
      longitude: 77.6
    });
    state = treeAdded.state;
    const watered1 = logTreeWateringInState(state, treeAdded.tree.id, '2026-12-09');
    expect(watered1.pointsAwarded).toBe(10);
    const watered2 = logTreeWateringInState(watered1.state, treeAdded.tree.id, '2026-12-09');
    expect(watered2.pointsAwarded).toBe(0);

    const rep = addCommunityReportInState(watered2.state, {
      cropOrPlant: 'Mustard',
      locationWard: 'Ward 4',
      severity: 'high',
      description: 'Aphids on upper stems'
    });
    state = updateCommunityReportStatusInState(rep.state, rep.report.id, 'verified', 'Confirmed aphids').state;
    expect(state.communityReports[0].status).toBe('verified');

    state = addOfficerAdvisoryInState(state, {
      title: 'Ward 4 Aphid Advisory',
      targetZone: 'Ward 4',
      targetCrop: 'Mustard',
      severity: 'alert',
      recommendedAction: 'Install yellow sticky traps and apply neem emulsion.'
    }).state;
    expect(state.officerAdvisories).toHaveLength(1);

    state = recordWaterSavedInState(state, 150).state;
    expect(state.impact.waterSavedLitres).toBe(150);

    const v1Backup = {
      schemaVersion: 1,
      plants: [{ id: 'p1', name: 'Tulsi' }],
      tasks: [{ id: 't1', plantId: 'p1', dueDate: '2026-12-09' }]
    };
    const res = validateAndNormalizeState(v1Backup);
    expect(res.valid).toBe(true);
    expect(res.data.irrigationLogs).toEqual([]);
    expect(res.data.cropLedger).toEqual([]);
    expect(res.data.mandiPrices).toEqual([]);
  });

  it('computes 24h hourly spray timeline, 5km outbreak proximity, crop rotation & 90-day tree survival audit', () => {
    // 1. Hourly Safe-Spraying Timeline
    const timeline = computeHourlySprayTimeline([
      { timeIso: '2026-12-09T07:00', tempC: 24, windKmh: 6, rainProbPct: 5 },
      { timeIso: '2026-12-09T11:00', tempC: 28, windKmh: 19, rainProbPct: 10 },
      { timeIso: '2026-12-09T14:00', tempC: 36, windKmh: 7, rainProbPct: 0 },
      { timeIso: '2026-12-09T18:00', tempC: 25, windKmh: 8, rainProbPct: 70 }
    ]);
    expect(timeline.map((s) => s.status)).toEqual(['SAFE', 'HOLD_WIND', 'HOLD_HEAT', 'HOLD_RAIN']);

    // 2. Crop Rotation & Soil Recovery Advisor
    const badRot = recommendNextRotationCrop('tomato', 'potato');
    expect(badRot.sameFamilyWarning).toContain('Solanaceae');
    expect(badRot.hasRiskFlag).toBe(true);
    expect(badRot.recommendedNext).toContain('Chickpea (Chana)');

    const goodRot = recommendNextRotationCrop('wheat', 'chickpea');
    expect(goodRot.hasRiskFlag).toBe(false);

    // 3. 5 km Outbreak Proximity Alert & Bio-Control Advice
    let state = createEmptyState();
    const nearRep = addCommunityReportInState(state, {
      cropOrPlant: 'Tomato',
      locationWard: 'Ward 2',
      latitude: 12.985,
      longitude: 77.6,
      severity: 'high',
      description: 'Early blight spots'
    });
    const farRep = addCommunityReportInState(nearRep.state, {
      cropOrPlant: 'Wheat',
      locationWard: 'Ward 99',
      latitude: 13.15,
      longitude: 77.75,
      severity: 'medium',
      description: 'Rust spots'
    });
    state = updateCommunityReportStatusInState(
      farRep.state,
      nearRep.report.id,
      'verified',
      'Confirmed Early Blight',
      'Spray copper oxychloride or neem emulsion below 15 km/h wind.'
    ).state;
    state = updateCommunityReportStatusInState(state, farRep.report.id, 'verified', 'Confirmed').state;

    const alerts5km = checkOutbreakProximity(state, 12.9716, 77.5946, 5);
    expect(alerts5km).toHaveLength(1);
    expect(alerts5km[0].id).toBe(nearRep.report.id);
    expect(alerts5km[0].bioControlAdvice).toContain('neem');

    // 4. 90-Day Adopt-a-Tree Survival Audit & Civic Stats
    const planted = addAdoptedTreeInState(state, {
      species: 'Pongamia',
      nickname: 'Lakefront Pongamia',
      plantedDate: '2026-09-01',
      latitude: 12.972,
      longitude: 77.595
    });
    const audit1 = logTreeSurvivalCheckInInState(planted.state, planted.tree.id, {
      dateStr: '2026-12-09',
      healthStatus: 'Thriving',
      note: '110cm tall with dense canopy',
      distanceMeters: 25
    });
    expect(audit1.milestone).toBe('90-Day Verified');
    expect(audit1.pointsAwarded).toBe(15);

    const auditDup = logTreeSurvivalCheckInInState(audit1.state, planted.tree.id, {
      dateStr: '2026-12-10',
      healthStatus: 'Thriving',
      note: 'Duplicate milestone check'
    });
    expect(auditDup.pointsAwarded).toBe(0);

    const stats = computeTreeSurvivalStats(auditDup.state);
    expect(stats.totalTrees).toBe(1);
    expect(stats.verified90Count).toBe(1);
    expect(stats.survivalRatePct).toBe(100);

    // 5. Multilingual EN/HI/KN helper & selective English preservation
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual(['en', 'hi', 'kn']);
    expect(t('nav_dashboard', 'hi')).not.toBe('Dashboard');
    expect(t('nav_dashboard', 'kn')).not.toBe('Dashboard');
    expect(translatePhrase('Indoor plants', 'hi')).toBe('इनडोर पौधे');
    expect(translatePhrase('Indoor plants', 'kn')).toBe('ಒಳಾಂಗಣ ಸಸಿಗಳು');
    expect(translatePhrase('Ocimum tenuiflorum', 'kn')).toBe('Ocimum tenuiflorum');
    expect(translatePhrase('560098', 'hi')).toBe('560098');
  });

  it('resolves hyperlocal area+pincode searches like "channasandra cross 560098" and computes OSRM in-map routes', async () => {
    const origFetch = global.fetch;
    global.fetch = vi.fn(async (url) => {
      const sUrl = String(url);
      if (sUrl.includes('nominatim.openstreetmap.org') && sUrl.includes('channasandra%20560098')) {
        return {
          ok: true,
          json: async () => [
            {
              name: 'Channasandra',
              display_name: 'Channasandra, Rajarajeshwari Nagar, Bengaluru, Karnataka, 560098, India',
              lat: '12.9052',
              lon: '77.5238',
              address: {
                suburb: 'Channasandra',
                city: 'Bengaluru',
                state: 'Karnataka',
                postcode: '560098',
                country: 'India'
              }
            }
          ]
        };
      }
      if (sUrl.includes('router.project-osrm.org')) {
        return {
          ok: true,
          json: async () => ({
            routes: [
              {
                distance: 2450,
                duration: 360,
                geometry: {
                  coordinates: [
                    [77.5238, 12.9052],
                    [77.5301, 12.912],
                    [77.5365, 12.9188]
                  ]
                },
                legs: [
                  {
                    steps: [
                      { distance: 800, name: 'Dr. Vishnuvardhan Road', maneuver: { type: 'depart', modifier: 'east' } },
                      { distance: 1650, name: 'Uttarahalli Main Road', maneuver: { type: 'turn', modifier: 'left' } },
                      { distance: 0, name: '', maneuver: { type: 'arrive' } }
                    ]
                  }
                ]
              }
            ]
          })
        };
      }
      return { ok: true, json: async () => [] };
    });

    try {
      const results = await searchWeatherLocation('channasandra cross 560098');
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toContain('Channasandra');
      expect(results[0].postcode).toBe('560098');
      expect(results[0].latitude).toBeCloseTo(12.9052, 3);

      const route = await fetchInMapDirections(12.9052, 77.5238, 12.9188, 77.5365);
      expect(route.mode).toBe('osrm');
      expect(route.distanceKm).toBe(2.45);
      expect(route.durationMin).toBe(6);
      expect(route.coordinates[0]).toEqual([12.9052, 77.5238]);
      expect(route.steps[1]).toContain('Turn left onto Uttarahalli Main Road');
    } finally {
      global.fetch = origFetch;
    }
  });

  it('supports 16 Indian speech languages with real-time live typing + bracketed English translation and real JPG demo plant photos', async () => {
    expect(INDIAN_SPEECH_LANGUAGES.length).toBeGreaterThanOrEqual(15);
    const codes = INDIAN_SPEECH_LANGUAGES.map((l) => l.code);
    expect(codes).toEqual(expect.arrayContaining(['hi-IN', 'kn-IN', 'te-IN', 'ta-IN', 'ml-IN', 'mr-IN', 'bn-IN', 'gu-IN']));

    const demo = createDemoState();
    expect(demo.plants.every((p) => p.fallbackImage.endsWith('.jpg'))).toBe(true);
    expect(demo.adoptedTrees.every((tr) => tr.fallbackImage.endsWith('.jpg'))).toBe(true);

    const legacyNorm = validateAndNormalizeState({
      schemaVersion: 2,
      plants: [{ id: 'p1', name: 'Tulsi', fallbackImage: './images/tulsi.svg' }],
      tasks: []
    });
    expect(legacyNorm.data.plants[0].fallbackImage).toBe('./images/tulsi.jpg');

    const origFetch = global.fetch;
    const origSpeech = window.SpeechRecognition;
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => [[['Yellow spots on tomato leaves', 'टमाटर के पत्तों पर पीले धब्बे हैं']]]
    }));

    let mockRecInstance = null;
    window.SpeechRecognition = class {
      constructor() {
        mockRecInstance = this;
      }
      start() {
        this.onstart?.();
      }
      stop() {
        this.onend?.();
      }
    };

    try {
      const textarea = document.createElement('textarea');
      const ctrl = startVoiceDictation(textarea, 'hi-IN');
      expect(ctrl.recognition.interimResults).toBe(true);
      expect(ctrl.recognition.continuous).toBe(true);

      mockRecInstance.onresult({
        results: [{ 0: { transcript: 'टमाटर के पत्तों पर पीले धब्बे हैं' }, isFinal: true }]
      });
      await new Promise((r) => setTimeout(r, 30));

      expect(textarea.value).toContain('टमाटर के पत्तों पर पीले धब्बे हैं');
      expect(textarea.value).toContain('(English: Yellow spots on tomato leaves)');

      const directTrans = await translateIndianTextToEnglish('ಎಲೆಗಳ ಮೇಲೆ ಹಳದಿ ಚುಕ್ಕೆಗಳಿವೆ', 'kn-IN');
      expect(directTrans).toBe('Yellow spots on tomato leaves');
    } finally {
      global.fetch = origFetch;
      window.SpeechRecognition = origSpeech;
    }
  });
});
