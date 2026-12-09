/**
 * Rule-Based Agronomic Knowledge Base for Farmers & Agricultural Officers.
 * Non-AI deterministic calculators for:
 *  1. Crop Evapotranspiration Coefficient (Kc) & Water Planning
 *  2. Plot-Area & Soil-Health-Card NPK Fertiliser Dosage Guidance
 *  3. Interactive Symptom Triage & Integrated Pest Management (IPM) First-Aid
 */

export const CROP_STAGES = ['Seedling', 'Vegetative', 'Flowering', 'Fruiting / Grain Fill', 'Harvest Ready'];

export const IRRIGATION_METHODS = ['Drip irrigation', 'Sprinkler', 'Flood / Furrow', 'Rain-fed / Manual'];

export const SOIL_TYPES = ['Loamy', 'Clayey', 'Sandy', 'Red / Laterite', 'Black Cotton (Vertisol)'];

export const AGRI_CROPS = [
  {
    id: 'tomato',
    name: 'Tomato',
    family: 'Solanaceae',
    nutrientRole: 'heavy_feeder',
    season: 'Rabi / Kharif / Summer',
    kcByStage: { Seedling: 0.6, Vegetative: 0.85, Flowering: 1.15, 'Fruiting / Grain Fill': 1.05, 'Harvest Ready': 0.8 },
    npkPerAcreKg: { N: 45, P: 25, K: 25 },
    idealPh: [6.0, 7.0],
    compostTonsPerAcre: 6,
    notes: 'Stake indeterminate varieties early; avoid overhead evening irrigation to curb early blight.'
  },
  {
    id: 'rice',
    name: 'Rice (Paddy)',
    family: 'Poaceae',
    nutrientRole: 'heavy_feeder',
    season: 'Kharif / Rabi',
    kcByStage: { Seedling: 1.05, Vegetative: 1.1, Flowering: 1.2, 'Fruiting / Grain Fill': 1.15, 'Harvest Ready': 0.85 },
    npkPerAcreKg: { N: 48, P: 24, K: 20 },
    idealPh: [5.5, 6.8],
    compostTonsPerAcre: 4,
    notes: 'Alternate Wetting and Drying (AWD) reduces water use without harming tillering.'
  },
  {
    id: 'wheat',
    name: 'Wheat',
    family: 'Poaceae',
    nutrientRole: 'heavy_feeder',
    season: 'Rabi',
    kcByStage: { Seedling: 0.55, Vegetative: 0.9, Flowering: 1.15, 'Fruiting / Grain Fill': 1.0, 'Harvest Ready': 0.45 },
    npkPerAcreKg: { N: 50, P: 24, K: 16 },
    idealPh: [6.0, 7.5],
    compostTonsPerAcre: 4,
    notes: 'Crown Root Initiation (~21 days after sowing) is the most critical irrigation stage.'
  },
  {
    id: 'mustard',
    name: 'Mustard',
    family: 'Brassicaceae',
    nutrientRole: 'medium_feeder',
    season: 'Rabi',
    kcByStage: { Seedling: 0.5, Vegetative: 0.8, Flowering: 1.05, 'Fruiting / Grain Fill': 0.95, 'Harvest Ready': 0.5 },
    npkPerAcreKg: { N: 32, P: 16, K: 12 },
    idealPh: [6.0, 7.5],
    compostTonsPerAcre: 3,
    notes: 'Monitor stem tips closely for mustard aphids during cool, cloudy February/March mornings.'
  },
  {
    id: 'maize',
    name: 'Maize',
    family: 'Poaceae',
    nutrientRole: 'heavy_feeder',
    season: 'Kharif / Spring',
    kcByStage: { Seedling: 0.55, Vegetative: 0.85, Flowering: 1.2, 'Fruiting / Grain Fill': 1.05, 'Harvest Ready': 0.6 },
    npkPerAcreKg: { N: 48, P: 24, K: 16 },
    idealPh: [5.8, 7.2],
    compostTonsPerAcre: 5,
    notes: 'Ensure good field drainage during seedling stage; check whorl leaves for fall armyworm.'
  },
  {
    id: 'potato',
    name: 'Potato',
    family: 'Solanaceae',
    nutrientRole: 'heavy_feeder',
    season: 'Rabi',
    kcByStage: { Seedling: 0.5, Vegetative: 0.85, Flowering: 1.15, 'Fruiting / Grain Fill': 1.05, 'Harvest Ready': 0.75 },
    npkPerAcreKg: { N: 60, P: 32, K: 40 },
    idealPh: [5.5, 6.5],
    compostTonsPerAcre: 8,
    notes: 'Hill soil around stems at 30 days to shield developing tubers from sunlight.'
  },
  {
    id: 'cotton',
    name: 'Cotton',
    family: 'Malvaceae',
    nutrientRole: 'heavy_feeder',
    season: 'Kharif',
    kcByStage: { Seedling: 0.45, Vegetative: 0.8, Flowering: 1.15, 'Fruiting / Grain Fill': 1.0, 'Harvest Ready': 0.6 },
    npkPerAcreKg: { N: 40, P: 20, K: 20 },
    idealPh: [6.0, 8.0],
    compostTonsPerAcre: 5,
    notes: 'Use yellow sticky traps early to monitor whitefly and thrips pressure.'
  },
  {
    id: 'chickpea',
    name: 'Chickpea (Chana)',
    family: 'Fabaceae',
    nutrientRole: 'nitrogen_fixer',
    season: 'Rabi',
    kcByStage: { Seedling: 0.45, Vegetative: 0.75, Flowering: 1.0, 'Fruiting / Grain Fill': 0.9, 'Harvest Ready': 0.4 },
    npkPerAcreKg: { N: 10, P: 20, K: 10 },
    idealPh: [6.0, 7.5],
    compostTonsPerAcre: 3,
    notes: 'Legume crop fixes atmospheric nitrogen; avoid excess nitrogen that causes excessive foliage.'
  },
  {
    id: 'groundnut',
    name: 'Groundnut',
    family: 'Fabaceae',
    nutrientRole: 'nitrogen_fixer',
    season: 'Kharif / Summer',
    kcByStage: { Seedling: 0.5, Vegetative: 0.8, Flowering: 1.05, 'Fruiting / Grain Fill': 0.95, 'Harvest Ready': 0.55 },
    npkPerAcreKg: { N: 10, P: 20, K: 18 },
    idealPh: [6.0, 7.0],
    compostTonsPerAcre: 4,
    notes: 'Gypsum application at pegging stage strengthens pod filling.'
  },
  {
    id: 'banana',
    name: 'Banana',
    family: 'Musaceae',
    nutrientRole: 'heavy_feeder',
    season: 'Perennial',
    kcByStage: { Seedling: 0.65, Vegetative: 0.95, Flowering: 1.15, 'Fruiting / Grain Fill': 1.2, 'Harvest Ready': 1.0 },
    npkPerAcreKg: { N: 80, P: 25, K: 100 },
    idealPh: [6.0, 7.5],
    compostTonsPerAcre: 10,
    notes: 'High potassium feeder; mulch base thickly to conserve root-zone moisture.'
  }
];

export const SYMPTOM_CATALOG = [
  {
    id: 'yellow_lower_leaves',
    label: 'Older / lower leaves turning uniformly yellow',
    likelyCauses: ['Nitrogen deficiency', 'Overwatering / poor root aeration'],
    ipmSteps: [
      'Check topsoil drainage before adding fertiliser — waterlogged roots cannot absorb nitrogen.',
      'If soil drains freely, apply split nitrogen top-dressing or compost tea according to plot dosage.'
    ],
    escalate: false
  },
  {
    id: 'brown_spots_rings',
    label: 'Dark brown/black concentric spots or blight patches on leaves',
    likelyCauses: ['Fungal leaf spot / Early blight risk'],
    ipmSteps: [
      'Remove and dispose of heavily spotted lower leaves away from the field (do not compost).',
      'Switch from evening sprinkler/overhead watering to morning root-zone irrigation.',
      'Consider preventive neem oil or Trichoderma bio-fungicide per local agri extension guidance.'
    ],
    escalate: true
  },
  {
    id: 'curling_sticky_insects',
    label: 'Upward/downward leaf curling with sticky residue or tiny insects underneath',
    likelyCauses: ['Sucking pests (Aphids, Whiteflies, or Thrips)'],
    ipmSteps: [
      'Inspect leaf undersides closely; install yellow sticky traps (6–8 per acre) for monitoring.',
      'Spray mild neem-soap emulsion (3 ml/L) in early morning or late evening on affected undersides.',
      'Conserve natural predators like ladybird beetles before resorting to chemical sprays.'
    ],
    escalate: true
  },
  {
    id: 'sudden_daytime_wilting',
    label: 'Plants wilting during daytime even when soil is moist',
    likelyCauses: ['Vascular wilt (bacterial/fungal) or root knot / stem borer'],
    ipmSteps: [
      'Inspect stem collar and roots of one wilted plant for browning or root galls.',
      'Isolate irrigation runoff from healthy beds and avoid working wet soil.',
      'Submit a geo-tagged report to your Agricultural Officer for rapid block verification.'
    ],
    escalate: true
  },
  {
    id: 'white_powdery_coating',
    label: 'White flour-like powdery patches on upper leaf surfaces',
    likelyCauses: ['Powdery mildew'],
    ipmSteps: [
      'Improve canopy spacing and airflow; prune overcrowded side shoots.',
      'Apply wettable sulphur or potassium bicarbonate spray early in the morning as advised locally.'
    ],
    escalate: false
  },
  {
    id: 'chewed_holes_frass',
    label: 'Ragged leaf holes, chewed whorls, or caterpillar droppings (frass)',
    likelyCauses: ['Chewing caterpillars / Fall armyworm / Borers'],
    ipmSteps: [
      'Hand-pick visible egg masses and larvae in small plots; install pheromone traps (4–5 per acre).',
      'Apply Bacillus thuringiensis (Bt) or neem seed kernel extract during early instar stages.'
    ],
    escalate: true
  }
];

/**
 * Computes area-based NPK & organic compost recommendations adjusted by
 * optional Soil Health Card ratings ('low' | 'medium' | 'high').
 */
export function calculateNpkDosage({
  cropId = 'tomato',
  areaValue = 1,
  areaUnit = 'acre',
  soilN = 'medium',
  soilP = 'medium',
  soilK = 'medium',
  soilPh = 6.5
}) {
  const crop = AGRI_CROPS.find((c) => c.id === cropId) || AGRI_CROPS[0];
  const numericArea = Math.max(0.01, Number(areaValue) || 1);
  const acres =
    areaUnit === 'hectare'
      ? numericArea * 2.47105
      : areaUnit === 'sqft'
        ? numericArea / 43560
        : numericArea;

  const factorMap = { low: 1.25, medium: 1.0, high: 0.75 };
  const nKg = Number((crop.npkPerAcreKg.N * acres * (factorMap[soilN] || 1)).toFixed(1));
  const pKg = Number((crop.npkPerAcreKg.P * acres * (factorMap[soilP] || 1)).toFixed(1));
  const kKg = Number((crop.npkPerAcreKg.K * acres * (factorMap[soilK] || 1)).toFixed(1));
  const compostKg = Math.round(crop.compostTonsPerAcre * 1000 * acres);

  const phNum = Number(soilPh);
  let phNote = 'Soil pH is within the optimal nutrient-availability range.';
  if (Number.isFinite(phNum)) {
    if (phNum < crop.idealPh[0]) {
      phNote = `Soil pH (${phNum}) is acidic for ${crop.name} (ideal ${crop.idealPh[0]}–${crop.idealPh[1]}). Consult an Agricultural Officer on agricultural lime.`;
    } else if (phNum > crop.idealPh[1]) {
      phNote = `Soil pH (${phNum}) is alkaline for ${crop.name} (ideal ${crop.idealPh[0]}–${crop.idealPh[1]}). Organic compost and gypsum (if sodic) can help buffer pH.`;
    }
  }

  return {
    cropName: crop.name,
    acres: Number(acres.toFixed(3)),
    nKg,
    pKg,
    kKg,
    compostKg,
    splitSchedule: [
      `Basal (at sowing/transplanting): 50% N (${(nKg * 0.5).toFixed(1)} kg) + 100% P (${pKg} kg) + 50% K (${(kKg * 0.5).toFixed(1)} kg)`,
      `Vegetative top-dress (25–30 days): 25% N (${(nKg * 0.25).toFixed(1)} kg)`,
      `Flowering / fruit set (45–55 days): 25% N (${(nKg * 0.25).toFixed(1)} kg) + 50% K (${(kKg * 0.5).toFixed(1)} kg)`
    ],
    phNote,
    disclaimer:
      'General agronomic baseline only. Adjust using a certified lab Soil Health Card and local Agricultural Officer advice.'
  };
}

/**
 * Evaluates selected field symptoms into structured IPM steps and escalation flag.
 */
export function evaluateSymptomTriage({ cropId = 'tomato', symptomIds = [], stage = 'Vegetative' }) {
  const crop = AGRI_CROPS.find((c) => c.id === cropId) || AGRI_CROPS[0];
  const matched = SYMPTOM_CATALOG.filter((s) => symptomIds.includes(s.id));
  const shouldEscalate = matched.some((m) => m.escalate);

  return {
    cropName: crop.name,
    stage,
    matched,
    shouldEscalate,
    urgency: shouldEscalate ? 'Officer Review Recommended' : 'Routine Field Care',
    disclaimer:
      'Rule-based IPM triage only (not an automated disease diagnosis). Escalate spreading or severe symptoms to your local Agricultural Officer.'
  };
}

/**
 * Rule-Based Crop Rotation & Soil Recovery Advisor.
 * Evaluates current vs previous crop family & nutrient role to prevent soil exhaustion
 * and family-specific pest/disease carryover.
 */
export function recommendNextRotationCrop(currentCropId, previousCropId = '') {
  const current = AGRI_CROPS.find((c) => c.id === currentCropId) || AGRI_CROPS[0];
  const prev = previousCropId ? AGRI_CROPS.find((c) => c.id === previousCropId) : null;

  const sameFamilyWarning =
    prev && prev.family === current.family
      ? `Caution: ${current.name} and previous ${prev.name} belong to the same botanical family (${current.family}), increasing soil-borne disease and pest carryover risk.`
      : null;

  const consecutiveHeavyFeeder =
    prev && prev.nutrientRole === 'heavy_feeder' && current.nutrientRole === 'heavy_feeder'
      ? `Soil Recovery Note: Two consecutive heavy-feeding crops (${prev.name} → ${current.name}) deplete topsoil nitrogen.`
      : null;

  const recommendedNext =
    current.nutrientRole === 'nitrogen_fixer'
      ? ['Maize', 'Tomato', 'Wheat']
      : ['Chickpea (Chana)', 'Groundnut'];

  return {
    currentCrop: current.name,
    currentFamily: current.family,
    previousCrop: prev?.name || null,
    sameFamilyWarning,
    consecutiveHeavyFeeder,
    hasRiskFlag: Boolean(sameFamilyWarning || consecutiveHeavyFeeder),
    recommendedNext,
    advice:
      current.nutrientRole === 'nitrogen_fixer'
        ? `${current.name} (${current.family}) fixes atmospheric nitrogen—follow next season with a nutrient-demanding cereal or vegetable (${recommendedNext.join(', ')}).`
        : `After harvesting ${current.name}, rotate to a nitrogen-fixing legume (${recommendedNext.join(' or ')}) to rebuild soil organic nitrogen and break pest cycles.`
  };
}
