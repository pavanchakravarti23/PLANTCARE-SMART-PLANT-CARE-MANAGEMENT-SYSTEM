import { addDaysLocal, getTodayLocal, isValidLocalDate } from '../utils/dateUtils.js';

export const STORAGE_KEY = 'plantcare_app_data_v1';
export const SCHEMA_VERSION = 3;

export function getDefaultSettings() {
  return {
    displayName: 'Gardener',
    role: 'citizen', // 'citizen' | 'farmer' | 'officer'
    language: 'en', // 'en' | 'hi' | 'kn'
    particlesEnabled: true,
    notificationsEnabled: false,
    theme: 'light',
    locationConfirmed: false,
    dataGovApiKey: '',
    weatherLocation: {
      name: 'Bengaluru, Karnataka, India',
      district: 'Bengaluru Urban',
      state: 'Karnataka',
      postcode: '',
      latitude: 12.9716,
      longitude: 77.5946
    },
    preferences: {
      dateFormat: 'DD MMM YYYY',
      timeFormat: '12h'
    }
  };
}

export function createEmptyState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    plants: [],
    tasks: [],
    growthEntries: [],
    rewards: [],
    fieldPlots: [],
    adoptedTrees: [],
    communityReports: [],
    officerAdvisories: [],
    irrigationLogs: [],
    cropLedger: [],
    mandiPrices: [],
    impact: {
      waterSavedLitres: 0
    },
    settings: getDefaultSettings(),
    meta: {
      demoLoaded: false,
      lastUpdatedAt: new Date().toISOString()
    }
  };
}

/**
 * Generates deterministic multi-role demo data anchored to local dates
 * and coordinates near the user's selected location so the Leaflet map pins render immediately.
 */
export function createDemoState(todayStr = getTodayLocal(), centerLat = 12.9716, centerLon = 77.5946) {
  const yesterday = addDaysLocal(todayStr, -1);
  const twoDaysAgo = addDaysLocal(todayStr, -2);
  const threeDaysAgo = addDaysLocal(todayStr, -3);
  const fiveDaysAgo = addDaysLocal(todayStr, -5);
  const tomorrow = addDaysLocal(todayStr, 1);
  const inThreeDays = addDaysLocal(todayStr, 3);
  const inFiveDays = addDaysLocal(todayStr, 5);

  const plants = [
    {
      id: 'demo-plant-tulsi',
      name: 'Tulsi',
      type: 'Holy Basil',
      category: 'Herbs',
      imageId: null,
      fallbackImage: './images/tulsi.jpg',
      dateAdded: addDaysLocal(todayStr, -30),
      location: 'Balcony',
      sunlightPreference: 'Full sun (6+ hrs)',
      wateringInterval: 2,
      fertilisingInterval: 21,
      notes: 'Morning sun balcony pot. Pinching flower spikes every two weeks.'
    },
    {
      id: 'demo-plant-rose',
      name: 'Rose',
      type: 'Hybrid Tea Rose',
      category: 'Flowering plants',
      imageId: null,
      fallbackImage: './images/rose.jpg',
      dateAdded: addDaysLocal(todayStr, -45),
      location: 'Garden',
      sunlightPreference: 'Full sun (6+ hrs)',
      wateringInterval: 2,
      fertilisingInterval: 14,
      notes: 'Red garden rose near east fence; feed every 2 weeks during bloom.'
    },
    {
      id: 'demo-plant-aloe',
      name: 'Aloe Vera',
      type: 'Aloe barbadensis',
      category: 'Succulents',
      imageId: null,
      fallbackImage: './images/aloe-vera.jpg',
      dateAdded: addDaysLocal(todayStr, -60),
      location: 'Bedroom',
      sunlightPreference: 'Bright indirect light',
      wateringInterval: 14,
      fertilisingInterval: 30,
      notes: 'Terracotta pot on bright windowsill. Wait until soil dries completely.'
    },
    {
      id: 'demo-plant-money',
      name: 'Money Plant',
      type: 'Golden Pothos',
      category: 'Indoor plants',
      imageId: null,
      fallbackImage: './images/money-plant.jpg',
      dateAdded: addDaysLocal(todayStr, -25),
      location: 'Living room',
      sunlightPreference: 'Bright indirect light',
      wateringInterval: 7,
      fertilisingInterval: 30,
      notes: 'Trailing shelf plant; wipe dust off leaves every two weeks.'
    },
    {
      id: 'demo-plant-snake',
      name: 'Snake Plant',
      type: 'Dracaena trifasciata',
      category: 'Indoor plants',
      imageId: null,
      fallbackImage: './images/snake-plant.jpg',
      dateAdded: addDaysLocal(todayStr, -40),
      location: 'Bedroom',
      sunlightPreference: 'Low to medium light',
      wateringInterval: 14,
      fertilisingInterval: 30,
      notes: 'Low-maintenance corner purifier; avoid overwatering.'
    }
  ];

  const tasks = [
    {
      id: 'demo-task-overdue-1',
      plantId: 'demo-plant-rose',
      activityType: 'Watering',
      title: 'Deep water Rose at base',
      dueDate: yesterday,
      dueTime: '07:30',
      repeatInterval: 'every_2_days',
      customIntervalDays: 2,
      status: 'pending',
      paused: false,
      notes: 'Water soil slowly without wetting leaves.',
      completedAt: null,
      nextDueDate: null
    },
    {
      id: 'demo-task-overdue-2',
      plantId: 'demo-plant-tulsi',
      activityType: 'Fertilising',
      title: 'Feed Tulsi organic compost tea',
      dueDate: twoDaysAgo,
      dueTime: '08:30',
      repeatInterval: 'custom',
      customIntervalDays: 21,
      status: 'pending',
      paused: false,
      notes: 'Diluted liquid feed after light watering.',
      completedAt: null,
      nextDueDate: null
    },
    {
      id: 'demo-task-today-1',
      plantId: 'demo-plant-tulsi',
      activityType: 'Watering',
      title: 'Water Tulsi',
      dueDate: todayStr,
      dueTime: '08:00',
      repeatInterval: 'every_2_days',
      customIntervalDays: 2,
      status: 'pending',
      paused: false,
      notes: 'Check top inch of soil before watering.',
      completedAt: null,
      nextDueDate: null
    },
    {
      id: 'demo-task-today-2',
      plantId: 'demo-plant-money',
      activityType: 'General maintenance',
      title: 'Wipe Money Plant leaves',
      dueDate: todayStr,
      dueTime: '17:30',
      repeatInterval: 'biweekly',
      customIntervalDays: 14,
      status: 'pending',
      paused: false,
      notes: 'Remove dust gently with a damp soft cloth.',
      completedAt: null,
      nextDueDate: null
    },
    {
      id: 'demo-task-upcoming-1',
      plantId: 'demo-plant-aloe',
      activityType: 'Watering',
      title: 'Check & water Aloe Vera',
      dueDate: tomorrow,
      dueTime: '09:00',
      repeatInterval: 'biweekly',
      customIntervalDays: 14,
      status: 'pending',
      paused: false,
      notes: 'Confirm potting mix is dry all the way down.',
      completedAt: null,
      nextDueDate: null
    },
    {
      id: 'demo-task-upcoming-2',
      plantId: 'demo-plant-snake',
      activityType: 'Sunlight check',
      title: 'Rotate Snake Plant pot',
      dueDate: inThreeDays,
      dueTime: '10:00',
      repeatInterval: 'weekly',
      customIntervalDays: 7,
      status: 'pending',
      paused: false,
      notes: 'Quarter-turn rotation for upright leaf growth.',
      completedAt: null,
      nextDueDate: null
    },
    {
      id: 'demo-task-upcoming-3',
      plantId: 'demo-plant-rose',
      activityType: 'Pruning',
      title: 'Deadhead faded Rose blooms',
      dueDate: inFiveDays,
      dueTime: '07:45',
      repeatInterval: 'weekly',
      customIntervalDays: 7,
      status: 'pending',
      paused: false,
      notes: 'Cut above outward-facing 5-leaflet node.',
      completedAt: null,
      nextDueDate: null
    },
    {
      id: 'demo-task-completed-1',
      plantId: 'demo-plant-tulsi',
      activityType: 'Watering',
      title: 'Morning watering for Tulsi',
      dueDate: twoDaysAgo,
      dueTime: '08:00',
      repeatInterval: 'every_2_days',
      customIntervalDays: 2,
      status: 'completed',
      paused: false,
      notes: 'Soil moisture checked and watered evenly.',
      completedAt: `${twoDaysAgo}T08:15:00`,
      nextDueDate: todayStr
    },
    {
      id: 'demo-task-completed-2',
      plantId: 'demo-plant-money',
      activityType: 'Watering',
      title: 'Weekly watering for Money Plant',
      dueDate: threeDaysAgo,
      dueTime: '09:00',
      repeatInterval: 'weekly',
      customIntervalDays: 7,
      status: 'completed',
      paused: false,
      notes: 'Drained excess water from saucer.',
      completedAt: `${threeDaysAgo}T09:10:00`,
      nextDueDate: addDaysLocal(threeDaysAgo, 7)
    },
    {
      id: 'demo-task-completed-3',
      plantId: 'demo-plant-aloe',
      activityType: 'Sunlight check',
      title: 'Rotate Aloe Vera on sill',
      dueDate: fiveDaysAgo,
      dueTime: '10:00',
      repeatInterval: 'weekly',
      customIntervalDays: 7,
      status: 'completed',
      paused: false,
      notes: 'Healthy firm leaves with no sunburn.',
      completedAt: `${fiveDaysAgo}T10:05:00`,
      nextDueDate: addDaysLocal(fiveDaysAgo, 7)
    }
  ];

  const growthEntries = [
    {
      id: 'demo-growth-1',
      plantId: 'demo-plant-tulsi',
      imageId: null,
      fallbackImage: './images/tulsi.jpg',
      observationDate: addDaysLocal(todayStr, -21),
      description: 'Repotted young Tulsi seedling into a 10-inch terracotta pot with compost-rich mix.'
    },
    {
      id: 'demo-growth-2',
      plantId: 'demo-plant-tulsi',
      imageId: null,
      fallbackImage: './images/tulsi.jpg',
      observationDate: addDaysLocal(todayStr, -7),
      description: 'New lateral shoots emerged after pinching initial flower buds. Foliage looks dense and aromatic.'
    },
    {
      id: 'demo-growth-3',
      plantId: 'demo-plant-rose',
      imageId: null,
      fallbackImage: './images/rose.jpg',
      observationDate: addDaysLocal(todayStr, -14),
      description: 'Two healthy flower buds spotted on the main stem after organic feeding.'
    }
  ];

  const rewards = [
    {
      id: 'demo-reward-1',
      taskId: 'demo-task-completed-3',
      points: 10,
      awardedAt: `${fiveDaysAgo}T10:05:00`,
      reason: 'Completed: Rotate Aloe Vera on sill'
    },
    {
      id: 'demo-reward-2',
      taskId: 'demo-task-completed-2',
      points: 10,
      awardedAt: `${threeDaysAgo}T09:10:00`,
      reason: 'Completed: Weekly watering for Money Plant'
    },
    {
      id: 'demo-reward-3',
      taskId: 'demo-task-completed-1',
      points: 10,
      awardedAt: `${twoDaysAgo}T08:15:00`,
      reason: 'Completed: Morning watering for Tulsi'
    }
  ];

  const fieldPlots = [
    {
      id: 'demo-plot-1',
      name: 'East Drip Block A',
      cropId: 'tomato',
      cropName: 'Tomato',
      previousCropId: 'potato',
      areaValue: 1.5,
      areaUnit: 'acre',
      soilType: 'Red / Laterite',
      irrigationMethod: 'Drip irrigation',
      stage: 'Flowering',
      sowingDate: addDaysLocal(todayStr, -38),
      ward: 'Ward 4 · Cluster A',
      notes: 'Mulched raised beds; monitoring lower leaves after light showers.'
    },
    {
      id: 'demo-plot-2',
      name: 'North Terrace Plot',
      cropId: 'mustard',
      cropName: 'Mustard',
      previousCropId: 'chickpea',
      areaValue: 2.0,
      areaUnit: 'acre',
      soilType: 'Loamy',
      irrigationMethod: 'Sprinkler',
      stage: 'Vegetative',
      sowingDate: addDaysLocal(todayStr, -24),
      ward: 'Ward 4 · Cluster A',
      notes: 'Yellow sticky traps installed at field perimeter.'
    }
  ];

  const adoptedTrees = [
    {
      id: 'demo-tree-1',
      species: 'Neem (Azadirachta indica)',
      nickname: 'Ward 4 Park Sapling #12',
      wardLocation: 'Ward 4 Community Park Gate',
      latitude: Number((centerLat + 0.011).toFixed(5)),
      longitude: Number((centerLon + 0.009).toFixed(5)),
      plantedDate: addDaysLocal(todayStr, -42),
      lastWateredDate: twoDaysAgo,
      healthStatus: 'Thriving',
      survivalStage: '30-Day Verified',
      checkIns: [
        {
          date: addDaysLocal(todayStr, -10),
          daysSincePlanted: 32,
          healthStatus: 'Thriving',
          distanceMeters: 42,
          note: 'New flush of leaves; tree guard intact.'
        }
      ],
      caregiverName: 'Gardener',
      notes: 'Tree guard secured; new canopy leaves sprouting cleanly.',
      imageId: null,
      photoUrl: null,
      fallbackImage: './images/neem-tree.jpg'
    },
    {
      id: 'demo-tree-2',
      species: 'Pongamia (Honge)',
      nickname: 'School Avenue Shade Sapling',
      wardLocation: 'Govt School Road, Ward 2',
      latitude: Number((centerLat - 0.008).toFixed(5)),
      longitude: Number((centerLon + 0.014).toFixed(5)),
      plantedDate: addDaysLocal(todayStr, -18),
      lastWateredDate: yesterday,
      healthStatus: 'Needs Water',
      survivalStage: 'Planted',
      checkIns: [],
      caregiverName: 'Gardener',
      notes: 'Needs 10 L deep basin soak twice weekly during dry spells.',
      imageId: null,
      photoUrl: null,
      fallbackImage: './images/pongamia-tree.jpg'
    }
  ];

  const communityReports = [
    {
      id: 'demo-report-1',
      reporterName: 'Ramesh Gowda',
      reporterRole: 'farmer',
      locationWard: 'Ward 4 · North Ridge',
      latitude: Number((centerLat + 0.016).toFixed(5)),
      longitude: Number((centerLon - 0.012).toFixed(5)),
      cropOrPlant: 'Mustard',
      severity: 'medium',
      symptoms: ['curling_sticky_insects'],
      description: 'Clusters of small green aphids observed on 15% of tender mustard shoot tips along north hedge.',
      photoUrl: null,
      status: 'pending',
      officerNotes: '',
      bioControlAdvice: '',
      createdAt: `${yesterday}T09:40:00`
    },
    {
      id: 'demo-report-2',
      reporterName: 'Lakshmi Devi',
      reporterRole: 'farmer',
      locationWard: 'Ward 2 · Lake Belt',
      latitude: Number((centerLat - 0.014).toFixed(5)),
      longitude: Number((centerLon - 0.009).toFixed(5)),
      cropOrPlant: 'Tomato',
      severity: 'high',
      symptoms: ['brown_spots_rings'],
      description: 'Concentric brown spots spreading on lower tomato foliage following humid morning fog.',
      photoUrl: null,
      status: 'verified',
      officerNotes: 'Verified early blight symptoms. Issued Ward 2 morning-irrigation & leaf-pruning advisory.',
      bioControlAdvice: 'Remove lower spotted leaves, spray Trichoderma viride (5 g/L) or neem oil (3 ml/L) during calm morning window.',
      createdAt: `${threeDaysAgo}T11:15:00`
    }
  ];

  const officerAdvisories = [
    {
      id: 'demo-advisory-1',
      officerName: 'Dr. Kavitha Rao (Agri Extension Officer)',
      title: 'Early Blight Watch — Tomato & Potato Plots',
      targetZone: 'Ward 2 & Ward 4',
      targetCrop: 'Tomato',
      severity: 'alert',
      recommendedAction:
        'Switch to early-morning root irrigation, prune heavily spotted lower leaves away from beds, and avoid evening overhead sprinklers.',
      createdAt: `${twoDaysAgo}T14:30:00`
    },
    {
      id: 'demo-advisory-2',
      officerName: 'Dr. Kavitha Rao (Agri Extension Officer)',
      title: 'Civic Sapling Summer Mulching Drive',
      targetZone: 'All City Wards',
      targetCrop: 'Public Saplings',
      severity: 'info',
      recommendedAction:
        'Apply 3 inches of dry leaf mulch around adopted avenue saplings to prevent topsoil moisture loss.',
      createdAt: `${fiveDaysAgo}T10:00:00`
    }
  ];

  const irrigationLogs = [
    {
      id: 'demo-irr-1',
      targetName: 'East Drip Block A (Tomato)',
      date: yesterday,
      flowRateLpm: 18,
      durationMinutes: 40,
      litresApplied: 720,
      source: 'Borewell Drip'
    }
  ];

  const cropLedger = [
    {
      id: 'demo-led-1',
      cropName: 'Tomato (East Drip Block A)',
      type: 'expense',
      category: 'Seeds & Nursery Trays',
      date: addDaysLocal(todayStr, -38),
      quantityKg: 0,
      amountInr: 3200,
      notes: 'Hybrid seedlings + cocopeat nursery trays'
    },
    {
      id: 'demo-led-2',
      cropName: 'Tomato (East Drip Block A)',
      type: 'expense',
      category: 'Compost & Bio-Inputs',
      date: addDaysLocal(todayStr, -20),
      quantityKg: 0,
      amountInr: 2400,
      notes: 'FYM compost + neem cake basal application'
    },
    {
      id: 'demo-led-3',
      cropName: 'Tomato (East Drip Block A)',
      type: 'harvest',
      category: 'First Picking Sale',
      date: yesterday,
      quantityKg: 420,
      amountInr: 9240,
      notes: 'Sold 420 kg Grade-A at local APMC mandi @ Rs 22/kg'
    }
  ];

  const mandiPrices = [
    {
      id: 'demo-mandi-1',
      mandiName: 'APMC Main Yard',
      crop: 'Tomato',
      minPrice: 1800,
      modalPrice: 2200,
      maxPrice: 2500,
      date: todayStr,
      verifiedBy: 'Dr. Kavitha Rao (Agri Officer)'
    },
    {
      id: 'demo-mandi-2',
      mandiName: 'Taluk Agri Market',
      crop: 'Mustard',
      minPrice: 5200,
      modalPrice: 5450,
      maxPrice: 5680,
      date: todayStr,
      verifiedBy: 'Dr. Kavitha Rao (Agri Officer)'
    }
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    plants,
    tasks,
    growthEntries,
    rewards,
    fieldPlots,
    adoptedTrees,
    communityReports,
    officerAdvisories,
    irrigationLogs,
    cropLedger,
    mandiPrices,
    impact: {
      waterSavedLitres: 480
    },
    settings: {
      ...getDefaultSettings(),
      locationConfirmed: true,
      weatherLocation: {
        name: 'Bengaluru, Karnataka, India',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        postcode: '',
        latitude: centerLat,
        longitude: centerLon
      }
    },
    meta: {
      demoLoaded: true,
      lastUpdatedAt: new Date().toISOString()
    }
  };
}

/**
 * Validates and normalizes parsed JSON state, preserving backward compatibility with v1 & v2 backups.
 */
export function validateAndNormalizeState(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, data: createEmptyState(), errors: ['Root payload must be a JSON object.'] };
  }

  const base = createEmptyState();

  if (!Array.isArray(raw.plants)) errors.push('Missing or invalid "plants" array.');
  if (!Array.isArray(raw.tasks)) errors.push('Missing or invalid "tasks" array.');
  if (raw.growthEntries !== undefined && !Array.isArray(raw.growthEntries)) {
    errors.push('Invalid "growthEntries" array.');
  }
  if (raw.rewards !== undefined && !Array.isArray(raw.rewards)) {
    errors.push('Invalid "rewards" array.');
  }

  if (errors.length > 0) {
    return { valid: false, data: base, errors };
  }

  const plants = raw.plants
    .filter((p) => p && typeof p === 'object' && typeof p.id === 'string' && typeof p.name === 'string')
    .map((p) => ({
      id: p.id.trim(),
      name: p.name.trim().slice(0, 120),
      type: typeof p.type === 'string' ? p.type.trim().slice(0, 120) : '',
      category: typeof p.category === 'string' ? p.category : 'Indoor plants',
      imageId: typeof p.imageId === 'string' ? p.imageId : null,
      fallbackImage:
        typeof p.fallbackImage === 'string'
          ? p.fallbackImage.replace(/\.svg$/i, '.jpg')
          : './images/default-plant.jpg',
      dateAdded: isValidLocalDate(p.dateAdded) ? p.dateAdded : getTodayLocal(),
      location: typeof p.location === 'string' ? p.location : 'Balcony',
      sunlightPreference: typeof p.sunlightPreference === 'string' ? p.sunlightPreference : 'Bright indirect light',
      wateringInterval: Math.max(1, Math.min(365, Number(p.wateringInterval) || 3)),
      fertilisingInterval: Math.max(1, Math.min(365, Number(p.fertilisingInterval) || 30)),
      notes: typeof p.notes === 'string' ? p.notes.slice(0, 1000) : ''
    }));

  const validPlantIds = new Set(plants.map((p) => p.id));

  const tasks = raw.tasks
    .filter(
      (t) =>
        t &&
        typeof t === 'object' &&
        typeof t.id === 'string' &&
        typeof t.plantId === 'string' &&
        validPlantIds.has(t.plantId) &&
        isValidLocalDate(t.dueDate)
    )
    .map((t) => ({
      id: t.id.trim(),
      plantId: t.plantId,
      activityType: typeof t.activityType === 'string' ? t.activityType : 'Watering',
      title: typeof t.title === 'string' && t.title.trim() ? t.title.trim().slice(0, 140) : t.activityType || 'Care task',
      dueDate: t.dueDate,
      dueTime: typeof t.dueTime === 'string' && /^\d{2}:\d{2}$/.test(t.dueTime) ? t.dueTime : '08:00',
      repeatInterval: typeof t.repeatInterval === 'string' ? t.repeatInterval : 'none',
      customIntervalDays: Math.max(1, Math.min(365, Number(t.customIntervalDays) || 1)),
      status: ['pending', 'completed', 'skipped'].includes(t.status) ? t.status : 'pending',
      paused: Boolean(t.paused),
      notes: typeof t.notes === 'string' ? t.notes.slice(0, 1000) : '',
      completedAt: typeof t.completedAt === 'string' ? t.completedAt : null,
      nextDueDate: isValidLocalDate(t.nextDueDate) ? t.nextDueDate : null
    }));

  const growthEntries = (raw.growthEntries || [])
    .filter(
      (g) =>
        g &&
        typeof g === 'object' &&
        typeof g.id === 'string' &&
        typeof g.plantId === 'string' &&
        validPlantIds.has(g.plantId)
    )
    .map((g) => ({
      id: g.id.trim(),
      plantId: g.plantId,
      imageId: typeof g.imageId === 'string' ? g.imageId : null,
      fallbackImage:
        typeof g.fallbackImage === 'string'
          ? g.fallbackImage.replace(/\.svg$/i, '.jpg')
          : './images/default-plant.jpg',
      observationDate: isValidLocalDate(g.observationDate) ? g.observationDate : getTodayLocal(),
      description: typeof g.description === 'string' ? g.description.slice(0, 1500) : ''
    }));

  const rewards = (raw.rewards || [])
    .filter((r) => r && typeof r === 'object' && typeof r.id === 'string' && typeof r.taskId === 'string')
    .map((r) => ({
      id: r.id.trim(),
      taskId: r.taskId,
      points: Math.max(0, Number(r.points) || 0),
      awardedAt: typeof r.awardedAt === 'string' ? r.awardedAt : new Date().toISOString(),
      reason: typeof r.reason === 'string' ? r.reason.slice(0, 200) : 'Care reward'
    }));

  const fieldPlots = Array.isArray(raw.fieldPlots)
    ? raw.fieldPlots
        .filter((fp) => fp && typeof fp === 'object' && typeof fp.id === 'string' && typeof fp.name === 'string')
        .map((fp) => ({
          id: fp.id.trim(),
          name: fp.name.trim().slice(0, 120),
          cropId: typeof fp.cropId === 'string' ? fp.cropId : 'tomato',
          cropName: typeof fp.cropName === 'string' ? fp.cropName : 'Tomato',
          previousCropId: typeof fp.previousCropId === 'string' ? fp.previousCropId : '',
          areaValue: Math.max(0.01, Number(fp.areaValue) || 1),
          areaUnit: ['acre', 'hectare', 'sqft'].includes(fp.areaUnit) ? fp.areaUnit : 'acre',
          soilType: typeof fp.soilType === 'string' ? fp.soilType : 'Loamy',
          irrigationMethod: typeof fp.irrigationMethod === 'string' ? fp.irrigationMethod : 'Drip irrigation',
          stage: typeof fp.stage === 'string' ? fp.stage : 'Vegetative',
          sowingDate: isValidLocalDate(fp.sowingDate) ? fp.sowingDate : getTodayLocal(),
          ward: typeof fp.ward === 'string' ? fp.ward.slice(0, 120) : 'Local Ward',
          notes: typeof fp.notes === 'string' ? fp.notes.slice(0, 1000) : ''
        }))
    : [];

  const adoptedTrees = Array.isArray(raw.adoptedTrees)
    ? raw.adoptedTrees
        .filter((tr) => tr && typeof tr === 'object' && typeof tr.id === 'string' && typeof tr.species === 'string')
        .map((tr) => ({
          id: tr.id.trim(),
          species: tr.species.trim().slice(0, 120),
          nickname: typeof tr.nickname === 'string' ? tr.nickname.slice(0, 120) : tr.species,
          wardLocation: typeof tr.wardLocation === 'string' ? tr.wardLocation.slice(0, 140) : 'Public Park',
          latitude: typeof tr.latitude === 'number' ? tr.latitude : null,
          longitude: typeof tr.longitude === 'number' ? tr.longitude : null,
          plantedDate: isValidLocalDate(tr.plantedDate) ? tr.plantedDate : getTodayLocal(),
          lastWateredDate: isValidLocalDate(tr.lastWateredDate) ? tr.lastWateredDate : getTodayLocal(),
          healthStatus: ['Thriving', 'Needs Water', 'Attention Needed'].includes(tr.healthStatus)
            ? tr.healthStatus
            : 'Thriving',
          survivalStage: typeof tr.survivalStage === 'string' ? tr.survivalStage : 'Planted',
          checkIns: Array.isArray(tr.checkIns) ? tr.checkIns : [],
          caregiverName: typeof tr.caregiverName === 'string' ? tr.caregiverName.slice(0, 80) : 'Citizen',
          notes: typeof tr.notes === 'string' ? tr.notes.slice(0, 800) : '',
          imageId: typeof tr.imageId === 'string' ? tr.imageId : null,
          photoUrl: typeof tr.photoUrl === 'string' ? tr.photoUrl : null,
          fallbackImage:
            typeof tr.fallbackImage === 'string'
              ? tr.fallbackImage.replace(/\.svg$/i, '.jpg')
              : './images/neem-tree.jpg'
        }))
    : [];

  const communityReports = Array.isArray(raw.communityReports)
    ? raw.communityReports
        .filter((r) => r && typeof r === 'object' && typeof r.id === 'string')
        .map((r) => ({
          id: r.id.trim(),
          reporterName: typeof r.reporterName === 'string' ? r.reporterName.slice(0, 80) : 'Farmer',
          reporterRole: typeof r.reporterRole === 'string' ? r.reporterRole : 'farmer',
          locationWard: typeof r.locationWard === 'string' ? r.locationWard.slice(0, 120) : 'Ward 1',
          latitude: typeof r.latitude === 'number' ? r.latitude : null,
          longitude: typeof r.longitude === 'number' ? r.longitude : null,
          cropOrPlant: typeof r.cropOrPlant === 'string' ? r.cropOrPlant.slice(0, 100) : 'Crop',
          severity: ['low', 'medium', 'high'].includes(r.severity) ? r.severity : 'medium',
          symptoms: Array.isArray(r.symptoms) ? r.symptoms : [],
          description: typeof r.description === 'string' ? r.description.slice(0, 1000) : '',
          photoUrl: typeof r.photoUrl === 'string' ? r.photoUrl : null,
          status: ['pending', 'verified', 'resolved', 'dismissed'].includes(r.status) ? r.status : 'pending',
          officerNotes: typeof r.officerNotes === 'string' ? r.officerNotes.slice(0, 600) : '',
          bioControlAdvice: typeof r.bioControlAdvice === 'string' ? r.bioControlAdvice.slice(0, 600) : '',
          createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString()
        }))
    : [];

  const officerAdvisories = Array.isArray(raw.officerAdvisories)
    ? raw.officerAdvisories
        .filter((a) => a && typeof a === 'object' && typeof a.id === 'string' && typeof a.title === 'string')
        .map((a) => ({
          id: a.id.trim(),
          officerName: typeof a.officerName === 'string' ? a.officerName.slice(0, 100) : 'Agricultural Officer',
          title: a.title.trim().slice(0, 140),
          targetZone: typeof a.targetZone === 'string' ? a.targetZone.slice(0, 100) : 'All Wards',
          targetCrop: typeof a.targetCrop === 'string' ? a.targetCrop.slice(0, 100) : 'General',
          severity: ['info', 'watch', 'alert'].includes(a.severity) ? a.severity : 'info',
          recommendedAction: typeof a.recommendedAction === 'string' ? a.recommendedAction.slice(0, 1000) : '',
          createdAt: typeof a.createdAt === 'string' ? a.createdAt : new Date().toISOString()
        }))
    : [];

  const irrigationLogs = Array.isArray(raw.irrigationLogs) ? raw.irrigationLogs : [];
  const cropLedger = Array.isArray(raw.cropLedger) ? raw.cropLedger : [];
  const mandiPrices = Array.isArray(raw.mandiPrices) ? raw.mandiPrices : [];

  const defaultSettings = getDefaultSettings();
  const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const settings = {
    displayName:
      typeof rawSettings.displayName === 'string' && rawSettings.displayName.trim()
        ? rawSettings.displayName.trim().slice(0, 60)
        : defaultSettings.displayName,
    role: ['citizen', 'farmer', 'officer'].includes(rawSettings.role) ? rawSettings.role : defaultSettings.role,
    language: ['en', 'hi', 'kn'].includes(rawSettings.language) ? rawSettings.language : defaultSettings.language,
    particlesEnabled: rawSettings.particlesEnabled !== false,
    notificationsEnabled: Boolean(rawSettings.notificationsEnabled),
    theme: rawSettings.theme === 'soft-sage' ? 'soft-sage' : 'light',
    locationConfirmed: Boolean(rawSettings.locationConfirmed),
    dataGovApiKey: typeof rawSettings.dataGovApiKey === 'string' ? rawSettings.dataGovApiKey : '',
    weatherLocation:
      rawSettings.weatherLocation &&
      typeof rawSettings.weatherLocation.latitude === 'number' &&
      typeof rawSettings.weatherLocation.longitude === 'number'
        ? {
            name: String(rawSettings.weatherLocation.name || defaultSettings.weatherLocation.name),
            district: String(rawSettings.weatherLocation.district || ''),
            state: String(rawSettings.weatherLocation.state || ''),
            postcode: String(rawSettings.weatherLocation.postcode || ''),
            latitude: rawSettings.weatherLocation.latitude,
            longitude: rawSettings.weatherLocation.longitude
          }
        : defaultSettings.weatherLocation,
    preferences: {
      dateFormat: ['DD MMM YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY'].includes(rawSettings.preferences?.dateFormat)
        ? rawSettings.preferences.dateFormat
        : defaultSettings.preferences.dateFormat,
      timeFormat: ['12h', '24h'].includes(rawSettings.preferences?.timeFormat)
        ? rawSettings.preferences.timeFormat
        : defaultSettings.preferences.timeFormat
    }
  };

  return {
    valid: true,
    data: {
      schemaVersion: SCHEMA_VERSION,
      plants,
      tasks,
      growthEntries,
      rewards,
      fieldPlots,
      adoptedTrees,
      communityReports,
      officerAdvisories,
      irrigationLogs,
      cropLedger,
      mandiPrices,
      impact: {
        waterSavedLitres: Math.max(0, Number(raw.impact?.waterSavedLitres) || 0)
      },
      settings,
      meta: {
        demoLoaded: Boolean(raw.meta?.demoLoaded),
        lastUpdatedAt: new Date().toISOString()
      }
    },
    errors: []
  };
}

export const StorageService = {
  loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { state: createEmptyState(), recoveredFromCorruption: false };
      }
      const parsed = JSON.parse(raw);
      const result = validateAndNormalizeState(parsed);
      if (!result.valid) {
        return { state: createEmptyState(), recoveredFromCorruption: true };
      }
      return { state: result.data, recoveredFromCorruption: false };
    } catch {
      return { state: createEmptyState(), recoveredFromCorruption: true };
    }
  },

  saveState(state) {
    try {
      const toSave = {
        ...state,
        schemaVersion: SCHEMA_VERSION,
        meta: {
          ...(state.meta || {}),
          lastUpdatedAt: new Date().toISOString()
        }
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error?.message || 'Unable to save to browser LocalStorage.'
      };
    }
  },

  clearState() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error?.message || 'Failed to clear LocalStorage.' };
    }
  }
};
