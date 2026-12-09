/**
 * PlantCare 2.0 Application Entry Point, Router, PWA Installer & Real-Time Sync
 */

import './styles/main.css';
import './styles/components.css';
import './styles/responsive.css';

import { renderCommunityView } from './modules/community.js';
import { destroyDashboardCharts, renderDashboard } from './modules/dashboard.js';
import { renderGrowthDiaryView } from './modules/growth.js';
import { destroyInsightsCharts, renderInsightsView } from './modules/insights.js';
import { openPlantFormModal, openTaskFormModal } from './modules/modals.js';
import { renderPlantsView } from './modules/plants.js';
import { renderRecommendationsView } from './modules/recommendations.js';
import { renderRemindersView } from './modules/reminders.js';
import { renderRewardsView } from './modules/rewards.js';
import { renderCalendarView } from './modules/scheduler.js';
import { renderSettingsView } from './modules/settings.js';
import { store } from './services/store.js';
import { isCloudConfigured } from './services/supabaseClient.js';
import { formatLongHeaderDate } from './utils/dateUtils.js';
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

  document.body.classList.toggle('theme-soft-sage', state.settings.theme === 'soft-sage');

  const titleEl = document.getElementById('topbar-title');
  const dateEl = document.getElementById('topbar-date');
  if (titleEl) titleEl.textContent = ROUTE_TITLES[route] || 'Dashboard';
  if (dateEl) dateEl.textContent = formatLongHeaderDate();

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.classList.toggle('is-active', el.getAttribute('data-nav') === route);
  });

  document.querySelectorAll('[data-role-switch]').forEach((el) => {
    el.classList.toggle('is-active', el.getAttribute('data-role-switch') === activeRole);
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
  if (syncTitle) {
    syncTitle.textContent = isCloudConfigured() ? 'Supabase Live Sync' : 'Offline-First Sync';
  }

  const demoStatus = document.getElementById('sidebar-demo-status');
  if (demoStatus) {
    demoStatus.textContent = state.meta?.demoLoaded ? 'Demo dataset active' : 'Private to this device';
  }

  const installBtn = document.getElementById('topbar-install-btn');
  if (installBtn) {
    installBtn.hidden = !store.deferredInstallPrompt;
  }
}

function renderCurrentView() {
  const container = document.getElementById('main-content');
  if (!container) return;

  destroyDashboardCharts();
  destroyInsightsCharts();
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
}

function registerServiceWorkerAndInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    store.deferredInstallPrompt = e;
    syncChrome();
  });

  window.addEventListener('appinstalled', () => {
    store.deferredInstallPrompt = null;
    syncChrome();
    showToast('PlantCare app installed successfully!', 'success');
  });

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore SW registration failure on unsupported origins
    });
  }
}

function initApp() {
  mountIcons(document);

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

  document.getElementById('mobile-menu-btn')?.addEventListener('click', openMobileSidebar);
  document.getElementById('sidebar-close-btn')?.addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

  document.getElementById('topbar-install-btn')?.addEventListener('click', async () => {
    if (!store.deferredInstallPrompt) return;
    store.deferredInstallPrompt.prompt();
    await store.deferredInstallPrompt.userChoice;
    store.deferredInstallPrompt = null;
    syncChrome();
  });

  document.getElementById('topbar-add-plant-btn')?.addEventListener('click', () => openPlantFormModal());
  document.getElementById('topbar-schedule-btn')?.addEventListener('click', () => openTaskFormModal());
  document.getElementById('topbar-reminder-btn')?.addEventListener('click', () => navigate('reminders'));

  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('modal-backdrop')?.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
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

  registerServiceWorkerAndInstallPrompt();
  store.initRealtimeSync();
  renderCurrentView();
  store.refreshWeather(false);
  store.triggerStartupNotificationCheck();
}

document.addEventListener('DOMContentLoaded', initApp);
