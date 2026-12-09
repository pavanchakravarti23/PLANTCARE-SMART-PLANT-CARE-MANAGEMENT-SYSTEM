/**
 * Central Reactive Store for PlantCare Online.
 * Coordinates live Open-Meteo telemetry, OpenStreetMap Nearby Agri Services,
 * Supabase Auth/Storage/Realtime, LocalStorage, and IndexedDB.
 */

import { MediaDatabase } from './database.js';
import {
  addAdoptedTreeInState,
  addCommunityReportInState,
  addCropLedgerEntryInState,
  addFieldPlotInState,
  addGrowthEntryInState,
  addIrrigationLogInState,
  addMandiPriceInState,
  addOfficerAdvisoryInState,
  addPlantInState,
  addTaskInState,
  checkOutbreakProximity,
  completeTaskInState,
  computeMetrics,
  deleteFieldPlotInState,
  deleteGrowthEntryInState,
  deletePlantInState,
  deleteTaskInState,
  logTreeSurvivalCheckInInState,
  logTreeWateringInState,
  recordWaterSavedInState,
  skipTaskInState,
  snoozeTaskInState,
  togglePauseTaskInState,
  updateCommunityReportStatusInState,
  updatePlantInState,
  updateTaskInState
} from './engine.js';
import { fetchMandiPricesFromGovApi, fetchNearbyAgriServices } from './nearbyServices.js';
import { NotificationService } from './notification.js';
import {
  createDemoState,
  createEmptyState,
  StorageService,
  validateAndNormalizeState
} from './storage.js';
import { RealtimeSyncService } from './supabaseClient.js';
import { fetchLiveWeather, loadCachedWeather } from './weather.js';
import { getTodayLocal } from '../utils/dateUtils.js';

class PlantCareStore {
  constructor() {
    const loaded = StorageService.loadState();
    this.state = loaded.state;
    this.recoveredFromCorruption = loaded.recoveredFromCorruption;
    this.listeners = new Set();
    this.activeRoute = 'dashboard';
    this.selectedPlantId = null;
    this.weather = loadCachedWeather();
    this.weatherLoading = false;
    this.weatherError = null;
    this.nearbyServices = [];
    this.nearbyLoading = false;
    this.nearbyError = null;
    this.nearbyAttempted = false;
    this.cloudUser = null;
    this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  commit(nextState) {
    this.state = nextState;
    const saved = StorageService.saveState(nextState);
    this.notify();
    return saved;
  }

  getState() {
    return this.state;
  }

  getMetrics(todayStr = getTodayLocal()) {
    return computeMetrics(this.state, todayStr);
  }

  getWeather() {
    return this.weather;
  }

  setOnlineStatus(online) {
    this.isOnline = Boolean(online);
    this.notify();
  }

  needsLocationSetup() {
    return !this.state.settings?.locationConfirmed;
  }

  async confirmUserLocation(loc) {
    const nextLoc = {
      name: loc.name || 'Current Location',
      district: loc.district || '',
      state: loc.state || '',
      postcode: loc.postcode || '',
      latitude: Number(loc.latitude),
      longitude: Number(loc.longitude)
    };
    this.nearbyAttempted = false;
    this.nearbyServices = [];
    this.updateSettings({
      locationConfirmed: true,
      weatherLocation: nextLoc
    });
    await Promise.all([this.refreshWeather(true), this.refreshNearbyServices()]);
  }

  async refreshWeather(forceRefresh = false) {
    const loc = this.state.settings?.weatherLocation || {
      name: 'Bengaluru, Karnataka, India',
      latitude: 12.9716,
      longitude: 77.5946
    };
    this.weatherLoading = true;
    this.weatherError = null;
    this.notify();

    try {
      this.weather = await fetchLiveWeather({
        latitude: loc.latitude,
        longitude: loc.longitude,
        locationName: loc.name,
        forceRefresh
      });
    } catch (err) {
      this.weatherError = err?.message || 'Unable to fetch live weather.';
    } finally {
      this.weatherLoading = false;
      this.notify();
    }
    return this.weather;
  }

  async refreshNearbyServices(radiusMeters = 15000) {
    const loc = this.state.settings?.weatherLocation;
    if (!loc) return [];
    this.nearbyAttempted = true;
    this.nearbyLoading = true;
    this.nearbyError = null;
    this.notify();

    try {
      this.nearbyServices = await fetchNearbyAgriServices(loc.latitude, loc.longitude, radiusMeters);
    } catch (err) {
      this.nearbyError = err?.message || 'Unable to query nearby services from OpenStreetMap.';
    } finally {
      this.nearbyLoading = false;
      this.notify();
    }
    return this.nearbyServices;
  }

  initRealtimeSync() {
    RealtimeSyncService.subscribe({
      onCommunityEvent: async (evt) => {
        if (evt?.source === 'local-tab') {
          const reloaded = StorageService.loadState();
          this.state = reloaded.state;
          this.notify();
          return;
        }
        await this.syncCommunityFromCloud();
      }
    });

    RealtimeSyncService.getSessionUser().then((user) => {
      if (user) {
        this.cloudUser = user;
        this.notify();
      }
    });
  }

  async syncCommunityFromCloud() {
    const cloud = await RealtimeSyncService.fetchCommunityFromCloud();
    if (!cloud) return false;
    this.commit({
      ...this.state,
      communityReports: cloud.reports?.length ? cloud.reports : this.state.communityReports,
      officerAdvisories: cloud.advisories?.length ? cloud.advisories : this.state.officerAdvisories,
      adoptedTrees: cloud.adoptedTrees?.length ? cloud.adoptedTrees : this.state.adoptedTrees,
      mandiPrices: cloud.mandiPrices?.length ? cloud.mandiPrices : this.state.mandiPrices
    });
    return true;
  }

  async resolveImageSrc(imageId, fallbackImage = './images/default-plant.svg') {
    if (imageId) {
      const storedUrl = await MediaDatabase.getImageUrl(imageId);
      if (storedUrl) return storedUrl;
    }
    return fallbackImage || './images/default-plant.svg';
  }

  setRole(role) {
    if (!['citizen', 'farmer', 'officer'].includes(role)) return;
    this.updateSettings({ role });
  }

  setLanguage(language) {
    if (!['en', 'hi', 'kn'].includes(language)) return;
    this.updateSettings({ language });
  }

  getNearbyVerifiedOutbreaks(radiusKm = 5) {
    const loc = this.state.settings?.weatherLocation;
    if (!loc) return [];
    return checkOutbreakProximity(this.state, loc.latitude, loc.longitude, radiusKm);
  }

  addPlant(plantInput) {
    const { state: next, plant } = addPlantInState(this.state, plantInput);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return plant;
  }

  async updatePlant(plantId, updates) {
    const { state: next, plant, removedImageId } = updatePlantInState(this.state, plantId, updates);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    if (removedImageId) {
      await MediaDatabase.deleteImage(removedImageId);
    }
    return plant;
  }

  async deletePlant(plantId) {
    const { state: next, deleted, imageIdsToDelete } = deletePlantInState(this.state, plantId);
    if (!deleted) return false;
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    await MediaDatabase.deleteImages(imageIdsToDelete);
    if (this.selectedPlantId === plantId) {
      this.selectedPlantId = null;
    }
    return true;
  }

  addTask(taskInput) {
    const { state: next, task } = addTaskInState(this.state, taskInput);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return task;
  }

  updateTask(taskId, updates) {
    const { state: next, task } = updateTaskInState(this.state, taskId, updates);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return task;
  }

  deleteTask(taskId) {
    const { state: next } = deleteTaskInState(this.state, taskId);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
  }

  togglePauseTask(taskId) {
    const { state: next, task } = togglePauseTaskInState(this.state, taskId);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return task;
  }

  completeTask(taskId, now = new Date()) {
    const result = completeTaskInState(this.state, taskId, now);
    if (!result.changed) return result;
    const saveRes = this.commit(result.state);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return result;
  }

  snoozeTask(taskId, days = 1, waterSavedLitres = 0) {
    let { state: next, task } = snoozeTaskInState(this.state, taskId, days, getTodayLocal());
    if (waterSavedLitres > 0) {
      next = recordWaterSavedInState(next, waterSavedLitres).state;
    }
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return task;
  }

  skipTask(taskId, waterSavedLitres = 0) {
    const result = skipTaskInState(this.state, taskId, getTodayLocal());
    const nextState =
      waterSavedLitres > 0 ? recordWaterSavedInState(result.state, waterSavedLitres).state : result.state;
    const saveRes = this.commit(nextState);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return result;
  }

  addGrowthEntry(entryInput) {
    const { state: next, entry } = addGrowthEntryInState(this.state, entryInput);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return entry;
  }

  async deleteGrowthEntry(entryId) {
    const { state: next, removedImageId } = deleteGrowthEntryInState(this.state, entryId);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    if (removedImageId) {
      await MediaDatabase.deleteImage(removedImageId);
    }
  }

  addFieldPlot(plotInput) {
    const { state: next, plot } = addFieldPlotInState(this.state, plotInput);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return plot;
  }

  deleteFieldPlot(plotId) {
    const { state: next } = deleteFieldPlotInState(this.state, plotId);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
  }

  async addAdoptedTree(treeInput, photoFile = null) {
    let photoUrl = treeInput.photoUrl || null;
    if (photoFile) {
      photoUrl = await RealtimeSyncService.uploadPhotoToCloud(photoFile, 'trees');
    }
    const loc = this.state.settings?.weatherLocation;
    const { state: next, tree } = addAdoptedTreeInState(this.state, {
      ...treeInput,
      latitude: treeInput.latitude ?? loc?.latitude ?? null,
      longitude: treeInput.longitude ?? loc?.longitude ?? null,
      photoUrl
    });
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    RealtimeSyncService.broadcastLocal({ type: 'tree-added', tree });
    await RealtimeSyncService.pushAdoptedTreeToCloud(tree);
    return tree;
  }

  logTreeWatering(treeId) {
    const { state: next, pointsAwarded } = logTreeWateringInState(this.state, treeId, getTodayLocal());
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return { pointsAwarded };
  }

  async logTreeSurvivalCheckIn(treeId, payload = {}, photoFile = null) {
    let photoUrl = payload.photoUrl || null;
    if (photoFile) {
      photoUrl = await RealtimeSyncService.uploadPhotoToCloud(photoFile, 'trees');
    }
    const result = logTreeSurvivalCheckInInState(this.state, treeId, {
      ...payload,
      dateStr: payload.dateStr || getTodayLocal(),
      photoUrl
    });
    const saveRes = this.commit(result.state);
    if (!saveRes.ok) throw new Error(saveRes.error);
    const updatedTree = result.state.adoptedTrees.find((t) => t.id === treeId);
    if (updatedTree) await RealtimeSyncService.pushAdoptedTreeToCloud(updatedTree);
    return result;
  }

  async addCommunityReport(reportInput, photoFile = null) {
    let photoUrl = reportInput.photoUrl || null;
    if (photoFile) {
      photoUrl = await RealtimeSyncService.uploadPhotoToCloud(photoFile, 'reports');
    }
    const loc = this.state.settings?.weatherLocation;
    const { state: next, report } = addCommunityReportInState(this.state, {
      ...reportInput,
      latitude: reportInput.latitude ?? loc?.latitude ?? null,
      longitude: reportInput.longitude ?? loc?.longitude ?? null,
      photoUrl
    });
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    RealtimeSyncService.broadcastLocal({ type: 'report-added', report });
    await RealtimeSyncService.pushReportToCloud(report);
    return report;
  }

  async updateCommunityReportStatus(reportId, status, officerNotes = '', bioControlAdvice = '') {
    const { state: next } = updateCommunityReportStatusInState(
      this.state,
      reportId,
      status,
      officerNotes,
      bioControlAdvice
    );
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    const updated = next.communityReports.find((r) => r.id === reportId);
    RealtimeSyncService.broadcastLocal({ type: 'report-updated', report: updated });
    if (updated) await RealtimeSyncService.pushReportToCloud(updated);
  }

  async addOfficerAdvisory(advisoryInput) {
    const { state: next, advisory } = addOfficerAdvisoryInState(this.state, advisoryInput);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    RealtimeSyncService.broadcastLocal({ type: 'advisory-added', advisory });
    await RealtimeSyncService.pushAdvisoryToCloud(advisory);
    return advisory;
  }

  addIrrigationLog(input) {
    const { state: next, entry } = addIrrigationLogInState(this.state, input);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return entry;
  }

  addCropLedgerEntry(input) {
    const { state: next, entry } = addCropLedgerEntryInState(this.state, input);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return entry;
  }

  async addMandiPrice(input) {
    const { state: next, entry } = addMandiPriceInState(this.state, input);
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
    RealtimeSyncService.broadcastLocal({ type: 'mandi-added', entry });
    await RealtimeSyncService.pushMandiPriceToCloud(entry);
    return entry;
  }

  async fetchAgmarknetMandiPrices(commodity = '') {
    const apiKey = this.state.settings?.dataGovApiKey;
    const loc = this.state.settings?.weatherLocation;
    const records = await fetchMandiPricesFromGovApi({
      apiKey,
      state: loc?.state || '',
      district: loc?.district || '',
      commodity
    });
    if (records.length > 0) {
      this.commit({
        ...this.state,
        mandiPrices: [...records, ...(this.state.mandiPrices || [])].slice(0, 40)
      });
    }
    return records;
  }

  recordWaterSaved(litres) {
    const { state: next } = recordWaterSavedInState(this.state, litres);
    this.commit(next);
  }

  updateSettings(partialSettings) {
    const current = this.state.settings;
    const nextSettings = {
      ...current,
      ...partialSettings,
      weatherLocation: partialSettings.weatherLocation
        ? { ...current.weatherLocation, ...partialSettings.weatherLocation }
        : current.weatherLocation,
      preferences: {
        ...current.preferences,
        ...(partialSettings.preferences || {})
      }
    };
    const saveRes = this.commit({
      ...this.state,
      settings: nextSettings
    });
    if (!saveRes.ok) throw new Error(saveRes.error);
    return nextSettings;
  }

  async loadDemoData() {
    const loc = this.state.settings?.weatherLocation;
    const demo = createDemoState(
      getTodayLocal(),
      loc?.latitude ?? 12.9716,
      loc?.longitude ?? 77.5946
    );
    const next = {
      ...demo,
      settings: {
        ...this.state.settings,
        locationConfirmed: true
      }
    };
    const saveRes = this.commit(next);
    if (!saveRes.ok) throw new Error(saveRes.error);
  }

  async resetDemoData() {
    await MediaDatabase.clearAllImages();
    await this.loadDemoData();
  }

  async resetAllData() {
    await MediaDatabase.clearAllImages();
    const empty = createEmptyState();
    const saveRes = this.commit(empty);
    if (!saveRes.ok) throw new Error(saveRes.error);
  }

  async exportBundle() {
    const images = await MediaDatabase.exportAllImages();
    return {
      app: 'PlantCare',
      exportedAt: new Date().toISOString(),
      data: this.state,
      images
    };
  }

  async importBundle(rawPayload) {
    const dataCandidate = rawPayload?.data && rawPayload?.app === 'PlantCare' ? rawPayload.data : rawPayload;
    const validation = validateAndNormalizeState(dataCandidate);
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }

    await MediaDatabase.clearAllImages();
    if (rawPayload?.images && typeof rawPayload.images === 'object') {
      await MediaDatabase.importAllImages(rawPayload.images);
    }

    const saveRes = this.commit(validation.data);
    if (!saveRes.ok) throw new Error(saveRes.error);
    return validation.data;
  }

  triggerStartupNotificationCheck() {
    const metrics = this.getMetrics();
    NotificationService.notifyDueSummary(
      metrics.overdueCount,
      metrics.dueTodayCount,
      this.state.settings.notificationsEnabled
    );
  }
}

export const store = new PlantCareStore();
