import { describe, expect, it } from 'vitest';
import { calculateNpkDosage, evaluateSymptomTriage } from '../src/data/agriKnowledgeBase.js';
import {
  addAdoptedTreeInState,
  addCommunityReportInState,
  addFieldPlotInState,
  addOfficerAdvisoryInState,
  logTreeWateringInState,
  recordWaterSavedInState,
  updateCommunityReportStatusInState
} from '../src/services/engine.js';
import { createEmptyState, validateAndNormalizeState } from '../src/services/storage.js';
import { computeSmartIrrigationAdvice } from '../src/services/weather.js';

describe('Zero-Hardware Smart Irrigation, NPK Calculator, IPM Triage & 3-Role Workflows', () => {
  it('computes Rain-Guard hold and water savings when rainfall probability is high', () => {
    const rainyWeather = {
      current: { precipitationMm: 0, modeledSoilMoisturePct: 24 },
      daily: [{ precipProbPct: 80, precipMm: 12, et0Mm: 4.0, tempMaxC: 27 }]
    };
    const advice = computeSmartIrrigationAdvice(rainyWeather, { isOutdoor: true, cropKc: 1.0, areaSqM: 100 });
    expect(advice.action).toBe('HOLD_RAIN');
    expect(advice.waterSavedLitres).toBe(400);
  });

  it('computes heatwave boost and offline fallback accurately', () => {
    const hotWeather = {
      current: { precipitationMm: 0, modeledSoilMoisturePct: 14 },
      daily: [{ precipProbPct: 5, precipMm: 0, et0Mm: 6.0, tempMaxC: 39 }]
    };
    const hotAdvice = computeSmartIrrigationAdvice(hotWeather, { isOutdoor: true, cropKc: 1.1, areaSqM: 10 });
    expect(hotAdvice.action).toBe('HEAT_BOOST');
    expect(hotAdvice.estimatedWaterLitres).toBeGreaterThan(60);

    const offline = computeSmartIrrigationAdvice(null, { areaSqM: 10 });
    expect(offline.action).toBe('STANDARD');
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
    expect(res.nKg).toBe(125); // 50 * 2 * 1.25
    expect(res.pKg).toBe(48); // 24 * 2 * 1.0
    expect(res.kKg).toBe(24); // 16 * 2 * 0.75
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

  it('supports Farmer plot, Citizen tree watering (deduped rewards), Officer report verification & advisories', () => {
    let state = createEmptyState();
    state = addFieldPlotInState(state, { name: 'Plot A', cropId: 'tomato', cropName: 'Tomato', areaValue: 1.5 }).state;
    expect(state.fieldPlots).toHaveLength(1);

    const treeAdded = addAdoptedTreeInState(state, { species: 'Neem', nickname: 'Park Neem' });
    state = treeAdded.state;
    const watered1 = logTreeWateringInState(state, treeAdded.tree.id, '2026-12-09');
    expect(watered1.pointsAwarded).toBe(10);
    const watered2 = logTreeWateringInState(watered1.state, treeAdded.tree.id, '2026-12-09');
    expect(watered2.pointsAwarded).toBe(0); // duplicate guard same day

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
  });

  it('keeps backward compatibility with v1 JSON backups lacking v2 arrays', () => {
    const v1Backup = {
      schemaVersion: 1,
      plants: [{ id: 'p1', name: 'Tulsi' }],
      tasks: [{ id: 't1', plantId: 'p1', dueDate: '2026-12-09' }]
    };
    const res = validateAndNormalizeState(v1Backup);
    expect(res.valid).toBe(true);
    expect(res.data.fieldPlots).toEqual([]);
    expect(res.data.adoptedTrees).toEqual([]);
    expect(res.data.communityReports).toEqual([]);
    expect(res.data.officerAdvisories).toEqual([]);
  });
});
