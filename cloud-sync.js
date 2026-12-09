// Optional External Cloud Sync Connector for Multi-Device Classroom Synchronization
// Supports user-configured Firebase Realtime/Firestore REST or Supabase REST endpoints.
// Never embeds credentials or hardcodes secret keys; keeps local mode + JSON backup working offline.

export function getCloudStatus(cloudConfig) {
  if (!cloudConfig || !cloudConfig.enabled) {
    return { active: false, provider: 'local', labelAr: 'تخزين محلي على الجهاز + نسخ JSON', labelEn: 'Local Storage + JSON Sync' };
  }
  if (cloudConfig.provider === 'firebase' && cloudConfig.projectId) {
    return { active: true, provider: 'firebase', labelAr: `سحابة Firebase (${cloudConfig.projectId})`, labelEn: `Firebase Cloud (${cloudConfig.projectId})` };
  }
  if (cloudConfig.provider === 'supabase' && cloudConfig.url && cloudConfig.anonKey) {
    return { active: true, provider: 'supabase', labelAr: 'سحابة Supabase متصلة', labelEn: 'Supabase Cloud Connected' };
  }
  return { active: false, provider: 'local', labelAr: 'إعدادات السحابة غير مكتملة', labelEn: 'Incomplete Cloud Config' };
}

export async function pushClassroomToCloud(payload, cloudConfig) {
  const status = getCloudStatus(cloudConfig);
  if (!status.active) return { ok: false, reason: 'not-configured' };

  const roomCode = (cloudConfig.roomId || 'physics-grade10-default').replace(/[^a-zA-Z0-9_-]/g, '');

  if (status.provider === 'firebase') {
    const baseUrl = (cloudConfig.databaseURL || `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cloudConfig.projectId)}/databases/(default)/documents/classrooms/${encodeURIComponent(roomCode)}`).trim();
    if (cloudConfig.databaseURL) {
      const url = `${cloudConfig.databaseURL.replace(/\/$/, '')}/classrooms/${encodeURIComponent(roomCode)}.json`;
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updatedAt: Date.now(), payload })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { ok: true };
    }
    const apiKeyParam = cloudConfig.apiKey ? `?key=${encodeURIComponent(cloudConfig.apiKey)}` : '';
    const res = await fetch(baseUrl + apiKeyParam, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          updatedAt: { integerValue: String(Date.now()) },
          json: { stringValue: JSON.stringify(payload) }
        }
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { ok: true };
  }

  if (status.provider === 'supabase') {
    const endpoint = `${cloudConfig.url.replace(/\/$/, '')}/rest/v1/classrooms`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cloudConfig.anonKey,
        Authorization: `Bearer ${cloudConfig.anonKey}`,
        Prefer: 'resolution=merge-duplicates'
      },
      body: JSON.stringify({ id: roomCode, payload, updated_at: new Date().toISOString() })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { ok: true };
  }

  return { ok: false, reason: 'unknown-provider' };
}

export async function pullClassroomFromCloud(cloudConfig) {
  const status = getCloudStatus(cloudConfig);
  if (!status.active) return null;

  const roomCode = (cloudConfig.roomId || 'physics-grade10-default').replace(/[^a-zA-Z0-9_-]/g, '');

  if (status.provider === 'firebase') {
    if (cloudConfig.databaseURL) {
      const url = `${cloudConfig.databaseURL.replace(/\/$/, '')}/classrooms/${encodeURIComponent(roomCode)}.json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const doc = await res.json();
      return doc?.payload || null;
    }
    const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cloudConfig.projectId)}/databases/(default)/documents/classrooms/${encodeURIComponent(roomCode)}`;
    const apiKeyParam = cloudConfig.apiKey ? `?key=${encodeURIComponent(cloudConfig.apiKey)}` : '';
    const res = await fetch(baseUrl + apiKeyParam);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const doc = await res.json();
    const raw = doc?.fields?.json?.stringValue;
    return raw ? JSON.parse(raw) : null;
  }

  if (status.provider === 'supabase') {
    const endpoint = `${cloudConfig.url.replace(/\/$/, '')}/rest/v1/classrooms?id=eq.${encodeURIComponent(roomCode)}&select=payload`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: cloudConfig.anonKey,
        Authorization: `Bearer ${cloudConfig.anonKey}`
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    return rows?.[0]?.payload || null;
  }

  return null;
}

export const CLOUD_RULES_SNIPPETS = {
  firestoreRules: `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /classrooms/{roomId} {
      allow read, write: if request.resource.data.keys().hasOnly(['updatedAt', 'json'])
        && request.resource.data.json is string
        && request.resource.data.json.size() < 900000;
    }
  }
}`,
  supabaseSql: `create table if not exists public.classrooms (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.classrooms enable row level security;
create policy "Classroom Room Access" on public.classrooms
  for all using (true) with check (true);`
};
