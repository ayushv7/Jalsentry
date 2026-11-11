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
    <div className="min-h-screen bg-[#F8F9FB] text-[#17191F] flex flex-col font-sans selection:bg-[#3157D5] selection:text-white">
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
        <div className="bg-[#FEF7EC] border-b border-[#F7E0B8] text-[#B7791F] py-2 px-4 text-center text-xs font-mono font-medium flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4 text-[#B7791F]" />
          <span>
            <strong>Simulated Offline Mode Active:</strong> Reports are cached in local SQLite/IndexedDB queue and will be transmitted when connectivity resumes.
          </span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {loading ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
            <RefreshCw className="w-6 h-6 text-[#3157D5] animate-spin" />
            <p className="text-xs text-[#687080] font-mono">Initializing Telemetry Grid...</p>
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

      {/* Professional Footer */}
      <footer className="border-t border-[#E6E8ED] bg-white py-5 text-xs text-[#687080]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <p className="text-[#17191F] font-semibold text-xs">
              JalSentry (जल प्रहरी) • Community Water Quality Incident Platform
            </p>
            <p className="text-[#687080] text-[11px] mt-0.5">
              Smart India Hackathon 2026 • PS 54 • Team 54: Ayush · Hitesh Yadav · Abhiram
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#687080]">
            <span className="flex items-center gap-1.5 font-medium text-[#17191F]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3157D5]"></span>
              PostGIS ST_DWithin
            </span>
            <span className="flex items-center gap-1.5 font-medium text-[#16845B]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16845B]"></span>
              BIS 10500 : 2012
            </span>
            <span className="flex items-center gap-1.5 font-medium text-[#B7791F]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B7791F]"></span>
              Offline Cache
            </span>
            <span className="text-[#9AA0AC]">SDG 6 • SDG 3</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
