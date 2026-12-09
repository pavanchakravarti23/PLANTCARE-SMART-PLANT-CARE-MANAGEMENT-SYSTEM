/**
 * Real-Time Online Sync, Supabase Auth, Cloud Storage & BroadcastChannel Adapter.
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_CONFIG_KEY = 'plantcare_supabase_config_v1';
const REALTIME_CHANNEL_NAME = 'plantcare_community_realtime_v1';
const MEDIA_BUCKET = 'plantcare-media';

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
    activeRealtimeChannel = null;
    return { configured: false };
  }
  localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
  supabaseInstance = null;
  activeRealtimeChannel = null;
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
        .on('postgres_changes', { event: '*', schema: 'public', table: 'community_reports' }, (payload) =>
          onCommunityEvent({ source: 'supabase', table: 'community_reports', payload })
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'officer_advisories' }, (payload) =>
          onCommunityEvent({ source: 'supabase', table: 'officer_advisories', payload })
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'adopted_trees' }, (payload) =>
          onCommunityEvent({ source: 'supabase', table: 'adopted_trees', payload })
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'mandi_prices' }, (payload) =>
          onCommunityEvent({ source: 'supabase', table: 'mandi_prices', payload })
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
    if (!client) throw new Error('Configure Supabase URL & Anon Key in Settings first.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.user;
  },

  async signUp(email, password, { displayName = 'Gardener', role = 'citizen' } = {}) {
    const client = getSupabaseClient();
    if (!client) throw new Error('Configure Supabase URL & Anon Key in Settings first.');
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

  async uploadPhotoToCloud(file, folder = 'reports') {
    const client = getSupabaseClient();
    if (!client || !file) return null;
    try {
      const ext = (file.name?.split('.').pop() || 'jpg').toLowerCase();
      const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await client.storage.from(MEDIA_BUCKET).upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });
      if (error) return null;
      const { data } = client.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);
      return data?.publicUrl || null;
    } catch {
      return null;
    }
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
        latitude: report.latitude ?? null,
        longitude: report.longitude ?? null,
        crop_or_plant: report.cropOrPlant,
        severity: report.severity,
        symptoms: report.symptoms,
        description: report.description,
        photo_url: report.photoUrl || null,
        status: report.status,
        officer_notes: report.officerNotes || null,
        bio_control_advice: report.bioControlAdvice || null,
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

  async pushAdoptedTreeToCloud(tree) {
    const client = getSupabaseClient();
    if (!client) return { synced: false, mode: 'local' };
    try {
      const { error } = await client.from('adopted_trees').upsert({
        id: tree.id,
        species: tree.species,
        nickname: tree.nickname,
        ward_location: tree.wardLocation,
        latitude: tree.latitude ?? null,
        longitude: tree.longitude ?? null,
        planted_date: tree.plantedDate,
        last_watered_date: tree.lastWateredDate,
        health_status: tree.healthStatus,
        survival_stage: tree.survivalStage || 'Planted (Day 1)',
        check_ins: Array.isArray(tree.checkIns) ? tree.checkIns : [],
        caregiver_name: tree.caregiverName,
        notes: tree.notes || '',
        photo_url: tree.photoUrl || null
      });
      if (error) return { synced: false, error: error.message };
      return { synced: true, mode: 'supabase' };
    } catch (err) {
      return { synced: false, error: err?.message };
    }
  },

  async pushMandiPriceToCloud(entry) {
    const client = getSupabaseClient();
    if (!client) return { synced: false, mode: 'local' };
    try {
      const { error } = await client.from('mandi_prices').upsert({
        id: entry.id,
        mandi_name: entry.mandiName,
        crop: entry.crop,
        min_price: entry.minPrice,
        modal_price: entry.modalPrice,
        max_price: entry.maxPrice,
        price_date: entry.date,
        verified_by: entry.verifiedBy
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
      const [repRes, advRes, treeRes, mandiRes] = await Promise.all([
        client.from('community_reports').select('*').order('created_at', { ascending: false }).limit(50),
        client.from('officer_advisories').select('*').order('created_at', { ascending: false }).limit(50),
        client.from('adopted_trees').select('*').order('created_at', { ascending: false }).limit(50),
        client.from('mandi_prices').select('*').order('created_at', { ascending: false }).limit(50)
      ]);
      if (repRes.error || advRes.error) return null;
      return {
        reports: (repRes.data || []).map((r) => ({
          id: r.id,
          reporterName: r.reporter_name,
          reporterRole: r.reporter_role,
          locationWard: r.location_ward,
          latitude: r.latitude,
          longitude: r.longitude,
          cropOrPlant: r.crop_or_plant,
          severity: r.severity,
          symptoms: r.symptoms || [],
          description: r.description,
          photoUrl: r.photo_url || null,
          status: r.status,
          officerNotes: r.officer_notes || '',
          bioControlAdvice: r.bio_control_advice || '',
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
        })),
        adoptedTrees: (treeRes.data || []).map((tr) => ({
          id: tr.id,
          species: tr.species,
          nickname: tr.nickname,
          wardLocation: tr.ward_location,
          latitude: tr.latitude,
          longitude: tr.longitude,
          plantedDate: tr.planted_date,
          lastWateredDate: tr.last_watered_date,
          healthStatus: tr.health_status,
          survivalStage: tr.survival_stage || 'Planted (Day 1)',
          checkIns: Array.isArray(tr.check_ins) ? tr.check_ins : [],
          caregiverName: tr.caregiver_name,
          notes: tr.notes || '',
          photoUrl: tr.photo_url || null,
          fallbackImage: './images/neem-tree.jpg'
        })),
        mandiPrices: (mandiRes.data || []).map((m) => ({
          id: m.id,
          mandiName: m.mandi_name,
          crop: m.crop,
          minPrice: Number(m.min_price) || 0,
          modalPrice: Number(m.modal_price) || 0,
          maxPrice: Number(m.max_price) || 0,
          date: m.price_date,
          verifiedBy: m.verified_by
        }))
      };
    } catch {
      return null;
    }
  }
};
