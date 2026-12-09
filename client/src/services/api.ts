import { del, get, update } from 'idb-keyval';
import {
  WaterSource,
  CitizenReport,
  IncidentCluster,
  FieldWorker,
  FTKTestData,
  AuthUser,
  LoginResponse,
  WorkerRecommendation,
  EquipmentResource,
  OperationalEscalation,
  AnalyticsData,
} from '../types';

export type { AnalyticsData };

const API_BASE = '/api';

// Local storage keys
const OFFLINE_QUEUE_KEY = 'jalsentry_offline_reports_queue';
const AUTH_TOKEN_KEY = 'jalsentry_auth_token';
const AUTH_USER_KEY = 'jalsentry_auth_user';

export function getAuthToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthSession(token: string, user: AuthUser): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAuthSession(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

function getHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extraHeaders,
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// Offline report queue, stored in IndexedDB so photo evidence is not limited by the ~5 MB localStorage cap.
const IDB_QUEUE_KEY = 'offline_reports_queue';
let legacyMigration: Promise<void> | null = null;

function migrateLegacyQueue(): Promise<void> {
  legacyMigration ??= (async () => {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return;
    try {
      const legacy = JSON.parse(raw);
      if (Array.isArray(legacy) && legacy.length > 0) {
        await update<any[]>(IDB_QUEUE_KEY, (queue = []) => [...queue, ...legacy]);
      }
    } finally {
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
    }
  })();
  return legacyMigration;
}

export async function getOfflineQueue(): Promise<any[]> {
  await migrateLegacyQueue();
  return (await get<any[]>(IDB_QUEUE_KEY)) ?? [];
}

export async function saveToOfflineQueue(report: any): Promise<void> {
  await migrateLegacyQueue();
  await update<any[]>(IDB_QUEUE_KEY, (queue = []) => [...queue, { ...report, queuedAt: new Date().toISOString() }]);
}

export async function clearOfflineQueue(): Promise<void> {
  await del(IDB_QUEUE_KEY);
}

export const api = {
  // ── Authentication ──────────────────────────────────────────────────────────
  async login(username: string, password: string): Promise<LoginResponse> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Invalid credentials');
    }
    setAuthSession(json.token, json.user);
    return json;
  },

  async getMe(): Promise<AuthUser | null> {
    const token = getAuthToken();
    if (!token) return null;
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: getHeaders(),
      });
      if (!res.ok) {
        clearAuthSession();
        return null;
      }
      const json = await res.json();
      if (json.user) {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(json.user));
      }
      return json.user;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: getHeaders(),
      });
    } finally {
      clearAuthSession();
    }
  },

  // ── Water Sources ───────────────────────────────────────────────────────────
  async getSources(params?: {
    status?: string;
    type?: string;
    panchayat?: string;
    district?: string;
    state?: string;
    verificationStatus?: string;
    bbox?: string;
  }): Promise<WaterSource[]> {
    const cleanParams: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== 'all') {
          cleanParams[k] = String(v);
        }
      });
    }
    const query = new URLSearchParams(cleanParams).toString();
    const res = await fetch(`${API_BASE}/sources${query ? `?${query}` : ''}`);
    const json = await res.json();
    return json.data;
  },

  async getSourceById(id: string): Promise<WaterSource> {
    const res = await fetch(`${API_BASE}/sources/${id}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Water source not found');
    return json.data;
  },

  async createSource(data: Partial<WaterSource>): Promise<WaterSource> {
    const res = await fetch(`${API_BASE}/sources`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to create water source');
    return json.data;
  },

  // ── Citizen Reports ─────────────────────────────────────────────────────────
  async getReports(params?: {
    sourceId?: string;
    status?: string;
    severity?: string;
    panchayat?: string;
    startDate?: string;
    endDate?: string;
    unverifiedOnly?: boolean;
  }): Promise<CitizenReport[]> {
    const cleanParams: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== 'all') {
          cleanParams[k] = String(v);
        }
      });
    }
    const query = new URLSearchParams(cleanParams).toString();
    const res = await fetch(`${API_BASE}/reports${query ? `?${query}` : ''}`, { headers: getHeaders() });
    const json = await res.json();
    return json.data;
  },

  async getReportById(id: string): Promise<CitizenReport & { cluster?: IncidentCluster; source?: WaterSource }> {
    const res = await fetch(`${API_BASE}/reports/${encodeURIComponent(id)}`, { headers: getHeaders() });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Report not found');
    return json.data;
  },

  async submitReport(
    reportData: any,
    isOffline: boolean = false
  ): Promise<{ report?: CitizenReport; cluster?: IncidentCluster; isOfflineQueued?: boolean }> {
    if (isOffline) {
      await saveToOfflineQueue(reportData);
      return { isOfflineQueued: true };
    }

    const res = await fetch(`${API_BASE}/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reportData),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to submit report');
    return json.data;
  },

  async syncOfflineQueue(): Promise<{ count: number; data: any[] }> {
    const queue = await getOfflineQueue();
    if (queue.length === 0) return { count: 0, data: [] };

    const res = await fetch(`${API_BASE}/reports/sync-offline`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reports: queue }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Offline sync failed');
    await clearOfflineQueue();
    return json;
  },

  // ── Incident Clusters & Work Orders ─────────────────────────────────────────
  async getClusters(params?: {
    status?: string;
    riskLevel?: string;
    sourceType?: string;
    panchayat?: string;
    radiusMeters?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<IncidentCluster[]> {
    const cleanParams: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== 'all') {
          cleanParams[k] = String(v);
        }
      });
    }
    const query = new URLSearchParams(cleanParams).toString();
    const res = await fetch(`${API_BASE}/clusters${query ? `?${query}` : ''}`);
    const json = await res.json();
    return json.data;
  },

  async getClusterById(
    id: string
  ): Promise<IncidentCluster & { reports: CitizenReport[]; source?: WaterSource }> {
    const res = await fetch(`${API_BASE}/clusters/${id}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Cluster not found');
    return json.data;
  },

  async assignCluster(clusterId: string, workerId: string): Promise<IncidentCluster> {
    const res = await fetch(`${API_BASE}/clusters/${clusterId}/assign`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ workerId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || json.error || 'Failed to assign worker');
    return json.data;
  },

  async acknowledgeCluster(clusterId: string, workerId: string): Promise<IncidentCluster> {
    const res = await fetch(`${API_BASE}/clusters/${clusterId}/acknowledge`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ workerId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || json.error || 'Failed to acknowledge work order');
    return json.data;
  },

  async startClusterProgress(clusterId: string, workerId: string): Promise<IncidentCluster> {
    const res = await fetch(`${API_BASE}/clusters/${clusterId}/start-progress`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ workerId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || json.error || 'Failed to start progress');
    return json.data;
  },

  async submitFieldResolution(
    clusterId: string,
    data: {
      workerId: string;
      workerName: string;
      initialFTK: Partial<FTKTestData>;
      actionTaken: string;
      remedyType: string;
      repairProofPhotoUrl?: string;
      postRepairFTK?: Partial<FTKTestData>;
      notes: string;
    }
  ): Promise<IncidentCluster> {
    const res = await fetch(`${API_BASE}/clusters/${clusterId}/resolve`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || json.error || 'Failed to submit field resolution');
    return json.data;
  },

  async verifyAndCloseCluster(clusterId: string, approvedBy?: string): Promise<IncidentCluster> {
    const res = await fetch(`${API_BASE}/clusters/${clusterId}/verify-close`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ approvedBy }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || json.error || 'Failed to verify and close incident');
    return json.data;
  },

  // ── Authoritative Field Personnel CRUD ──────────────────────────────────────
  async getWorkers(): Promise<FieldWorker[]> {
    const res = await fetch(`${API_BASE}/workers`);
    const json = await res.json();
    return json.data;
  },

  async getWorkerById(id: string): Promise<FieldWorker> {
    const res = await fetch(`${API_BASE}/workers/${id}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Worker not found');
    return json.data;
  },

  async createWorker(data: Partial<FieldWorker>): Promise<FieldWorker> {
    const res = await fetch(`${API_BASE}/workers`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create worker');
    return json.data;
  },

  async updateWorker(id: string, updates: Partial<FieldWorker>): Promise<FieldWorker> {
    const res = await fetch(`${API_BASE}/workers/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update worker profile');
    return json.data;
  },

  async deleteWorker(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/workers/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete worker');
  },

  // ── Operational Intelligence & Resources ────────────────────────────────────
  async getWorkerRecommendations(clusterId: string): Promise<WorkerRecommendation[]> {
    const res = await fetch(`${API_BASE}/intelligence/recommend-worker/${clusterId}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to compute recommendations');
    return json.recommendations;
  },

  async getResources(): Promise<EquipmentResource[]> {
    const res = await fetch(`${API_BASE}/intelligence/resources`);
    const json = await res.json();
    return json.data || [];
  },

  async getEscalations(): Promise<OperationalEscalation[]> {
    const res = await fetch(`${API_BASE}/intelligence/escalations`);
    const json = await res.json();
    return json.data || [];
  },

  // ── Authority Analytics & Demo Tools ────────────────────────────────────────
  async getAnalytics(): Promise<AnalyticsData> {
    const res = await fetch(`${API_BASE}/authority/analytics`);
    const json = await res.json();
    return json.data;
  },

  async resetDemoData(): Promise<void> {
    await fetch(`${API_BASE}/authority/reset-demo`, {
      method: 'POST',
      headers: getHeaders(),
    });
  },
};
