/**
 * Real-Time Online Sync & Cloud Adapter (Supabase + Cross-Tab BroadcastChannel).
 *
 * - When VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY (or user-saved credentials in Settings)
 *   are configured, enables live Supabase Auth, Postgres cloud persistence, Storage photo uploads,
 *   and Postgres Realtime subscriptions across devices (Citizen <-> Farmer <-> Officer).
 * - When unconfigured or offline, operates seamlessly with LocalStorage/IndexedDB +
 *   BroadcastChannel so multi-role workflows sync live across open tabs without errors.
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_CONFIG_KEY = 'plantcare_supabase_config_v1';
const REALTIME_CHANNEL_NAME = 'plantcare_community_realtime_v1';

let supabaseInstance = null;
let broadcastChannel = null;
let activeRealtimeChannel = null;

export function getSavedSupabaseConfig() {
  const envUrl = import.meta?.env?.VITE_SUPABASE_URL || '';
  const envKey = import.meta?.env?.VITE_SUPABASE_ANON_KEY || '';
  try {
    const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.url && parsed?.anonKey) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim(), source: 'settings' };
      }
    }
  } catch {
    // ignore
  }
  if (envUrl && envKey) {
    return { url: envUrl.trim(), anonKey: envKey.trim(), source: 'env' };
  }
  return { url: '', anonKey: '', source: 'none' };
}

export function saveSupabaseConfig(url, anonKey) {
  const cleanUrl = String(url || '').trim();
  const cleanKey = String(anonKey || '').trim();
  if (!cleanUrl || !cleanKey) {
    localStorage.removeItem(SUPABASE_CONFIG_KEY);
    supabaseInstance = null;
    return { configured: false };
  }
  localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
  supabaseInstance = null;
  return { configured: true };
}

export function getSupabaseClient() {
  if (supabaseInstance) return supabaseInstance;
  const cfg = getSavedSupabaseConfig();
  if (!cfg.url || !cfg.anonKey) return null;
  try {
    supabaseInstance = createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    return supabaseInstance;
  } catch {
    return null;
  }
}

export function isCloudConfigured() {
  const cfg = getSavedSupabaseConfig();
  return Boolean(cfg.url && cfg.anonKey);
}

export const RealtimeSyncService = {
  /**
   * Subscribes to live community updates via BroadcastChannel (same-browser tabs)
   * AND Supabase Postgres Realtime (cross-device online sync when configured).
   */
  subscribe({ onCommunityEvent }) {
    if (typeof BroadcastChannel !== 'undefined' && !broadcastChannel) {
      broadcastChannel = new BroadcastChannel(REALTIME_CHANNEL_NAME);
      broadcastChannel.onmessage = (event) => {
        if (event?.data && typeof onCommunityEvent === 'function') {
          onCommunityEvent(event.data);
        }
      };
    }

    const client = getSupabaseClient();
    if (client && !activeRealtimeChannel) {
      activeRealtimeChannel = client
        .channel('plantcare-community-live')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'community_reports' },
          (payload) => onCommunityEvent({ source: 'supabase', table: 'community_reports', payload })
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'officer_advisories' },
          (payload) => onCommunityEvent({ source: 'supabase', table: 'officer_advisories', payload })
        )
        .subscribe();
    }
  },

  broadcastLocal(eventPayload) {
    try {
      broadcastChannel?.postMessage({ source: 'local-tab', ...eventPayload });
    } catch {
      // Ignore BroadcastChannel errors
    }
  },

  async getSessionUser() {
    const client = getSupabaseClient();
    if (!client) return null;
    try {
      const { data } = await client.auth.getUser();
      return data?.user || null;
    } catch {
      return null;
    }
  },

  async signIn(email, password) {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase URL & Anon Key are not configured yet.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.user;
  },

  async signUp(email, password, { displayName = 'Gardener', role = 'citizen' } = {}) {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase URL & Anon Key are not configured yet.');
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName, role } }
    });
    if (error) throw error;
    return data.user;
  },

  async signOut() {
    const client = getSupabaseClient();
    if (!client) return;
    await client.auth.signOut();
  },

  async pushReportToCloud(report) {
    const client = getSupabaseClient();
    if (!client) return { synced: false, mode: 'local' };
    try {
      const { error } = await client.from('community_reports').upsert({
        id: report.id,
        reporter_name: report.reporterName,
        reporter_role: report.reporterRole,
        location_ward: report.locationWard,
        crop_or_plant: report.cropOrPlant,
        severity: report.severity,
        symptoms: report.symptoms,
        description: report.description,
        status: report.status,
        officer_notes: report.officerNotes || null,
        created_at: report.createdAt
      });
      if (error) return { synced: false, error: error.message };
      return { synced: true, mode: 'supabase' };
    } catch (err) {
      return { synced: false, error: err?.message };
    }
  },

  async pushAdvisoryToCloud(advisory) {
    const client = getSupabaseClient();
    if (!client) return { synced: false, mode: 'local' };
    try {
      const { error } = await client.from('officer_advisories').upsert({
        id: advisory.id,
        officer_name: advisory.officerName,
        title: advisory.title,
        target_zone: advisory.targetZone,
        target_crop: advisory.targetCrop,
        severity: advisory.severity,
        recommended_action: advisory.recommendedAction,
        created_at: advisory.createdAt
      });
      if (error) return { synced: false, error: error.message };
      return { synced: true, mode: 'supabase' };
    } catch (err) {
      return { synced: false, error: err?.message };
    }
  },

  async fetchCommunityFromCloud() {
    const client = getSupabaseClient();
    if (!client) return null;
    try {
      const [repRes, advRes] = await Promise.all([
        client.from('community_reports').select('*').order('created_at', { ascending: false }).limit(50),
        client.from('officer_advisories').select('*').order('created_at', { ascending: false }).limit(50)
      ]);
      if (repRes.error || advRes.error) return null;
      return {
        reports: (repRes.data || []).map((r) => ({
          id: r.id,
          reporterName: r.reporter_name,
          reporterRole: r.reporter_role,
          locationWard: r.location_ward,
          cropOrPlant: r.crop_or_plant,
          severity: r.severity,
          symptoms: r.symptoms || [],
          description: r.description,
          status: r.status,
          officerNotes: r.officer_notes || '',
          createdAt: r.created_at
        })),
        advisories: (advRes.data || []).map((a) => ({
          id: a.id,
          officerName: a.officer_name,
          title: a.title,
          targetZone: a.target_zone,
          targetCrop: a.target_crop,
          severity: a.severity,
          recommendedAction: a.recommended_action,
          createdAt: a.created_at
        }))
      };
    } catch {
      return null;
    }
  }
};
