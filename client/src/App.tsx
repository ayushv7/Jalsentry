import React, { useState, useEffect } from 'react';
import {
  WaterSource,
  IncidentCluster,
  FieldWorker,
  AnalyticsData,
  CitizenReport,
} from './types';
import {
  api,
  getOfflineQueue,
  clearOfflineQueue,
} from './services/api';
import { Header, ActivePersona, Language } from './components/Header';
import { CitizenPortal } from './components/CitizenPortal';
import { FieldWorkerPortal } from './components/FieldWorkerPortal';
import { AuthorityDashboard } from './components/AuthorityDashboard';
import { WifiOff, RefreshCw } from 'lucide-react';

export function App() {
  const [activePersona, setActivePersona] = useState<ActivePersona>('authority');
  const [language, setLanguage] = useState<Language>('en');
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Platform Data
  const [sources, setSources] = useState<WaterSource[]>([]);
  const [clusters, setClusters] = useState<IncidentCluster[]>([]);
  const [workers, setWorkers] = useState<FieldWorker[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadData = async () => {
    try {
      const [srcs, clusts, wrks, anlys] = await Promise.all([
        api.getSources(),
        api.getClusters(),
        api.getWorkers(),
        api.getAnalytics(),
      ]);
      setSources(srcs);
      setClusters(clusts);
      setWorkers(wrks);
      setAnalytics(anlys);
      setOfflineQueueCount(getOfflineQueue().length);
    } catch (err) {
      console.error('Failed to load JalSentry platform data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleOffline = () => {
    setIsOffline((prev) => !prev);
  };

  const handleToggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'hi' : 'en'));
  };

  const handleSyncOffline = async () => {
    setIsSyncing(true);
    try {
      const res = await api.syncOfflineQueue();
      setOfflineQueueCount(0);
      await loadData();
      alert(`Synchronized ${res.count} offline incident report(s) successfully!`);
    } catch (err: any) {
      alert(`Offline sync failed: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResetDemo = async () => {
    if (window.confirm('Reset all JalSentry water points, reports, and FTK test logs to clean initial demo state?')) {
      await api.resetDemoData();
      clearOfflineQueue();
      setOfflineQueueCount(0);
      await loadData();
    }
  };

  const handleReportSubmitted = async (result: {
    report?: CitizenReport;
    cluster?: IncidentCluster;
    isOfflineQueued?: boolean;
  }) => {
    setOfflineQueueCount(getOfflineQueue().length);
    if (!result.isOfflineQueued) {
      await loadData();
    }
  };

  return (
    <div className="min-h-screen bg-[#040810] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* Header */}
      <Header
        activePersona={activePersona}
        onSelectPersona={setActivePersona}
        isOffline={isOffline}
        onToggleOffline={handleToggleOffline}
        offlineQueueCount={offlineQueueCount}
        onSyncOffline={handleSyncOffline}
        onResetDemo={handleResetDemo}
        isSyncing={isSyncing}
        language={language}
        onToggleLanguage={handleToggleLanguage}
      />

      {/* Offline Mode Banner */}
      {isOffline && (
        <div className="bg-amber-950/80 border-b border-amber-800 text-amber-300 py-2 px-4 text-center text-xs font-mono font-medium flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>
            <strong>Simulated Offline Mode Active:</strong> Reports are cached in local SQLite/IndexedDB queue and will be transmitted when connectivity resumes.
          </span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {loading ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
            <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
            <p className="text-xs text-slate-400 font-mono">Initializing Hydrological Telemetry Grid...</p>
          </div>
        ) : (
          <>
            {activePersona === 'citizen' && (
              <CitizenPortal
                sources={sources}
                clusters={clusters}
                onReportSubmitted={handleReportSubmitted}
                isOffline={isOffline}
                language={language}
              />
            )}

            {activePersona === 'field_worker' && (
              <FieldWorkerPortal
                clusters={clusters}
                workers={workers}
                sources={sources}
                onIncidentUpdated={loadData}
                isOffline={isOffline}
              />
            )}

            {activePersona === 'authority' && (
              <AuthorityDashboard
                sources={sources}
                clusters={clusters}
                workers={workers}
                analytics={analytics}
                onRefreshData={loadData}
                onSourceAdded={(newSrc) => {
                  setSources((prev) => [newSrc, ...prev]);
                  loadData();
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Hackathon Footer */}
      <footer className="border-t border-cyan-950/60 bg-[#030712]/90 py-6 text-xs text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <p className="text-slate-200 font-heading font-bold text-sm">
              JalSentry (जल प्रहरी) • Community Water Quality Telemetry Platform
            </p>
            <p className="text-slate-500 text-[11px] mt-0.5">
              SIH 2026 • PS 54 • Team 54: <strong>Ayush</strong> | <strong>Hitesh Yadav</strong> | <strong>Abhiram</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_#06b6d4]"></span>
              PostGIS ST_DWithin
            </span>
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#10b981]"></span>
              BIS 10500 : 2012
            </span>
            <span className="flex items-center gap-1.5 text-amber-400 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_#f59e0b]"></span>
              Offline-First SQLite Cache
            </span>
            <span className="text-slate-500">SDG 6 • SDG 3 • SDG 11</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
