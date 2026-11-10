import {
  WaterSource,
  CitizenReport,
  IncidentCluster,
  FieldWorker,
  AnalyticsData,
  FTKTestData,
} from '../types';

const API_BASE = '/api';

// Offline Queue in LocalStorage
const OFFLINE_QUEUE_KEY = 'jalsentry_offline_reports_queue';

export function getOfflineQueue(): any[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveToOfflineQueue(report: any): void {
  const queue = getOfflineQueue();
  queue.push({
    ...report,
    queuedAt: new Date().toISOString(),
  });
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
}

export function clearOfflineQueue(): void {
  localStorage.removeItem(OFFLINE_QUEUE_KEY);
}

export const api = {
  // Sources
  async getSources(params?: { status?: string; type?: string; panchayat?: string }): Promise<WaterSource[]> {
    const query = new URLSearchParams(params as Record<string, string>).toString();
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to create water source');
    return json.data;
  },

  // Citizen Reports
  async getReports(): Promise<CitizenReport[]> {
    const res = await fetch(`${API_BASE}/reports`);
    const json = await res.json();
    return json.data;
  },

  async getReportById(id: string): Promise<CitizenReport & { cluster?: IncidentCluster; source?: WaterSource }> {
    const res = await fetch(`${API_BASE}/reports/${id}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Report not found');
    return json.data;
  },

  async submitReport(
    reportData: any,
    isOffline: boolean = false
  ): Promise<{ report?: CitizenReport; cluster?: IncidentCluster; isOfflineQueued?: boolean }> {
    if (isOffline) {
      saveToOfflineQueue(reportData);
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
    const queue = getOfflineQueue();
    if (queue.length === 0) return { count: 0, data: [] };

    const res = await fetch(`${API_BASE}/reports/sync-offline`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reports: queue }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Offline sync failed');
    clearOfflineQueue();
    return json;
  },

  // Clusters
  async getClusters(): Promise<IncidentCluster[]> {
    const res = await fetch(`${API_BASE}/clusters`);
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workerId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to assign worker');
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to submit field resolution');
    return json.data;
  },

  async verifyAndCloseCluster(clusterId: string, approvedBy?: string): Promise<IncidentCluster> {
    const res = await fetch(`${API_BASE}/clusters/${clusterId}/verify-close`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvedBy }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to verify and close incident');
    return json.data;
  },

  // Workers
  async getWorkers(): Promise<FieldWorker[]> {
    const res = await fetch(`${API_BASE}/workers`);
    const json = await res.json();
    return json.data;
  },

  // Authority Analytics & Demo Tools
  async getAnalytics(): Promise<AnalyticsData> {
    const res = await fetch(`${API_BASE}/authority/analytics`);
    const json = await res.json();
    return json.data;
  },

  async resetDemoData(): Promise<void> {
    await fetch(`${API_BASE}/authority/reset-demo`, { method: 'POST' });
  },
};

