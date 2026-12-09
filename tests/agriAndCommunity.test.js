import { describe, expect, it } from 'vitest';
import { calculateNpkDosage, evaluateSymptomTriage } from '../src/data/agriKnowledgeBase.js';
import {
  addAdoptedTreeInState,
  addCommunityReportInState,
  addCropLedgerEntryInState,
  addFieldPlotInState,
  addIrrigationLogInState,
  addMandiPriceInState,
  addOfficerAdvisoryInState,
  computeCropFinancials,
  logTreeWateringInState,
  recordWaterSavedInState,
  updateCommunityReportStatusInState
} from '../src/services/engine.js';
import { haversineKm } from '../src/services/nearbyServices.js';
import { createEmptyState, validateAndNormalizeState } from '../src/services/storage.js';
import { computeSafeSprayWindow, computeSmartIrrigationAdvice } from '../src/services/weather.js';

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
});
