/**
 * PlantCare Online Application Entry Point, Router, Location Onboarding & Real-Time Sync
 */

import 'leaflet/dist/leaflet.css';
import './styles/main.css';
import './styles/components.css';
import './styles/responsive.css';

import { destroyCommunityMap, renderCommunityView } from './modules/community.js';
import { destroyDashboardCharts, renderDashboard } from './modules/dashboard.js';
import { renderGrowthDiaryView } from './modules/growth.js';
import { destroyInsightsCharts, renderInsightsView } from './modules/insights.js';
import { openLocationSetupModal } from './modules/locationModal.js';
import { openPlantFormModal, openTaskFormModal } from './modules/modals.js';
import { openShareQrModal } from './modules/shareModal.js';
import { renderPlantsView } from './modules/plants.js';
import { renderRecommendationsView } from './modules/recommendations.js';
import { renderRemindersView } from './modules/reminders.js';
import { renderRewardsView } from './modules/rewards.js';
import { renderCalendarView } from './modules/scheduler.js';
import { renderSettingsView } from './modules/settings.js';
import { store } from './services/store.js';
import { isCloudConfigured } from './services/supabaseClient.js';
import { formatLongHeaderDate } from './utils/dateUtils.js';
import { initBotanicalParticles } from './utils/botanicalParticles.js';
import { t, translateElementTree } from './utils/i18n.js';
import { closeModal, mountIcons, showToast } from './utils/ui.js';

const ROUTE_TITLES = {
  dashboard: 'Dashboard',
  plants: 'My Plants',
  community: 'Field & Community Hub',
  calendar: 'Care Calendar',
  reminders: 'Reminders',
  growth: 'Growth Diary',
  recommendations: 'Agri & Care Guide',
  rewards: 'Rewards & Streaks',
  insights: 'Impact & Insights',
  settings: 'Settings'
};

function navigate(route) {
  const target = ROUTE_TITLES[route] ? route : 'dashboard';
  store.activeRoute = target;
  if (target !== 'plants') {
    store.selectedPlantId = null;
  }
  if (window.location.hash !== `#${target}`) {
    history.replaceState(null, '', `#${target}`);
  }
  closeMobileSidebar();
  renderCurrentView();
}

function closeMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  sidebar?.classList.remove('is-open');
  if (backdrop) backdrop.hidden = true;
}

function openMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  sidebar?.classList.add('is-open');
  if (backdrop) backdrop.hidden = false;
}

function syncChrome() {
  const state = store.getState();
  const metrics = store.getMetrics();
  const route = store.activeRoute;
  const activeRole = state.settings.role || 'citizen';
  const activeLang = state.settings.language || 'en';

  document.body.classList.toggle('theme-soft-sage', state.settings.theme === 'soft-sage');
  if (typeof initBotanicalParticles === 'function' && window.__plantcareParticlesReady) {
    initBotanicalParticles({ enabled: state.settings.particlesEnabled !== false });
  }

  const titleEl = document.getElementById('topbar-title');
  const dateEl = document.getElementById('topbar-date');
  const routeKey = `nav_${route}`;
  if (titleEl) {
    const localized = t(routeKey, activeLang);
    titleEl.textContent = localized && localized !== routeKey ? localized : ROUTE_TITLES[route] || 'Dashboard';
  }
  if (dateEl) dateEl.textContent = formatLongHeaderDate();

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.classList.toggle('is-active', el.getAttribute('data-nav') === route);
  });

  document.querySelectorAll('[data-role-switch]').forEach((el) => {
    el.classList.toggle('is-active', el.getAttribute('data-role-switch') === activeRole);
  });

  document.querySelectorAll('[data-lang-switch]').forEach((el) => {
    el.classList.toggle('is-active', el.getAttribute('data-lang-switch') === activeLang);
  });

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) {
      el.textContent = t(key, activeLang);
    }
  });

  const plantsBadge = document.getElementById('nav-badge-plants');
  if (plantsBadge) {
    plantsBadge.textContent = String(metrics.totalPlants);
    plantsBadge.hidden = metrics.totalPlants === 0;
  }

  const commBadge = document.getElementById('nav-badge-community');
  if (commBadge) {
    commBadge.textContent = String(metrics.pendingReportsCount);
    commBadge.hidden = metrics.pendingReportsCount === 0;
  }

  const urgentCount = metrics.overdueCount + metrics.dueTodayCount;
  const remBadge = document.getElementById('nav-badge-reminders');
  const topRemBadge = document.getElementById('topbar-reminder-badge');
  if (remBadge) {
    remBadge.textContent = String(urgentCount);
    remBadge.hidden = urgentCount === 0;
  }
  if (topRemBadge) {
    topRemBadge.textContent = String(urgentCount);
    topRemBadge.hidden = urgentCount === 0;
  }

  const syncTitle = document.getElementById('sidebar-sync-title');
  const syncDot = document.getElementById('sidebar-sync-dot');
  if (syncTitle) {
    if (!store.isOnline) {
      syncTitle.textContent = 'Offline — Reconnect';
    } else if (isCloudConfigured()) {
      syncTitle.textContent = 'Online · Supabase Live';
    } else {
      syncTitle.textContent = 'Online · Open APIs';
    }
  }
  if (syncDot) {
    syncDot.style.background = store.isOnline ? 'var(--sage-dark)' : 'var(--danger)';
  }

  const demoStatus = document.getElementById('sidebar-demo-status');
  if (demoStatus) {
    const locLabel = state.settings?.weatherLocation?.district || state.settings?.weatherLocation?.name;
    demoStatus.textContent = locLabel ? locLabel.slice(0, 26) : 'Location pending';
  }

  const offlineBanner = document.getElementById('offline-guard-banner');
  if (offlineBanner) {
    offlineBanner.hidden = store.isOnline;
  }

  translateElementTree(document.body, activeLang);
}

function renderCurrentView() {
  const container = document.getElementById('main-content');
  if (!container) return;

  destroyDashboardCharts();
  destroyInsightsCharts();
  destroyCommunityMap();
  syncChrome();

  const ctx = { navigate };
  switch (store.activeRoute) {
    case 'plants':
      renderPlantsView(container, ctx);
      break;
    case 'community':
      renderCommunityView(container, ctx);
      break;
    case 'calendar':
      renderCalendarView(container, ctx);
      break;
    case 'reminders':
      renderRemindersView(container, ctx);
      break;
    case 'growth':
      renderGrowthDiaryView(container, ctx);
      break;
    case 'recommendations':
      renderRecommendationsView(container, ctx);
      break;
    case 'rewards':
      renderRewardsView(container, ctx);
      break;
    case 'insights':
      renderInsightsView(container, ctx);
      break;
    case 'settings':
      renderSettingsView(container, ctx);
      break;
    case 'dashboard':
    default:
      renderDashboard(container, ctx);
      break;
  }

  translateElementTree(container, store.getState().settings?.language || 'en');
}

function clearLegacyOfflineWorkers() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      for (const reg of regs) {
        reg.unregister();
      }
    });
  }
}

function initApp() {
  mountIcons(document);
  clearLegacyOfflineWorkers();

  if (store.recoveredFromCorruption) {
    showToast('Corrupted local storage data was safely reset to a clean state.', 'error');
  }

  const hashRoute = window.location.hash.replace(/^#/, '');
  if (ROUTE_TITLES[hashRoute]) {
    store.activeRoute = hashRoute;
  }

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(el.getAttribute('data-nav'));
    });
  });

  document.querySelectorAll('[data-role-switch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextRole = btn.getAttribute('data-role-switch');
      store.setRole(nextRole);
      const label =
        nextRole === 'officer' ? 'Agricultural Officer' : nextRole === 'farmer' ? 'Farmer' : 'Citizen';
      showToast(`Switched to ${label} workspace.`, 'info');
    });
  });

  document.querySelectorAll('[data-lang-switch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.getAttribute('data-lang-switch');
      store.setLanguage(nextLang);
      showToast(`Language switched to ${nextLang.toUpperCase()}.`, 'info');
    });
  });

  document.getElementById('mobile-menu-btn')?.addEventListener('click', openMobileSidebar);
  document.getElementById('sidebar-close-btn')?.addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

  document.getElementById('topbar-qr-btn')?.addEventListener('click', () => openShareQrModal());
  document.getElementById('topbar-location-btn')?.addEventListener('click', () => openLocationSetupModal());
  document.getElementById('topbar-add-plant-btn')?.addEventListener('click', () => openPlantFormModal());
  document.getElementById('topbar-schedule-btn')?.addEventListener('click', () => openTaskFormModal());
  document.getElementById('topbar-reminder-btn')?.addEventListener('click', () => navigate('reminders'));

  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('modal-backdrop')?.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  window.addEventListener('online', () => {
    store.setOnlineStatus(true);
    store.refreshWeather(true);
    showToast('Back online — syncing live weather & map data.', 'success');
  });
  window.addEventListener('offline', () => {
    store.setOnlineStatus(false);
    showToast('Internet connection lost. PlantCare requires online connectivity.', 'error');
  });

  window.addEventListener('hashchange', () => {
    const next = window.location.hash.replace(/^#/, '');
    if (ROUTE_TITLES[next] && next !== store.activeRoute) {
      store.activeRoute = next;
      renderCurrentView();
    }
  });

  store.subscribe(() => {
    renderCurrentView();
  });

  store.initRealtimeSync();
  window.__plantcareParticlesReady = true;
  initBotanicalParticles({ enabled: store.getState().settings?.particlesEnabled !== false });
  renderCurrentView();
  store.refreshWeather(false);
  store.triggerStartupNotificationCheck();

  if (typeof MutationObserver !== 'undefined') {
    let translating = false;
    const obs = new MutationObserver((mutations) => {
      if (translating) return;
      const lang = store.getState().settings?.language || 'en';
      if (lang === 'en') return;
      translating = true;
      try {
        for (const m of mutations) {
          if (m.target && m.target.nodeType === 1) {
            translateElementTree(m.target, lang);
          }
        }
      } finally {
        translating = false;
      }
    });
    const mainEl = document.getElementById('main-content');
    const modalEl = document.getElementById('modal-body');
    if (mainEl) obs.observe(mainEl, { childList: true, subtree: true });
    if (modalEl) obs.observe(modalEl, { childList: true, subtree: true });
  }

  if (store.needsLocationSetup()) {
    openLocationSetupModal({ required: true });
  }
}

document.addEventListener('DOMContentLoaded', initApp);
