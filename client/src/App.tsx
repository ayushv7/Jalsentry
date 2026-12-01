import React, { useState, useEffect } from 'react';
import {
  WaterSource,
  IncidentCluster,
  FieldWorker,
  AnalyticsData,
  CitizenReport,
  AuthUser,
} from './types';
import {
  api,
  getOfflineQueue,
  clearOfflineQueue,
  getStoredUser,
} from './services/api';
import { Header, ActivePersona, Language } from './components/Header';
import { CitizenPortal } from './components/CitizenPortal';
import { FieldWorkerPortal } from './components/FieldWorkerPortal';
import { AuthorityDashboard } from './components/AuthorityDashboard';
import { LoginPage } from './components/LoginPage';
import { WifiOff, RefreshCw, ShieldAlert, Lock } from 'lucide-react';
import { useToast } from './components/Toast';

export function App() {
  const toast = useToast();
  const [activePersona, setActivePersona] = useState<ActivePersona>('authority');
  const [language, setLanguage] = useState<Language>('en');
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(getStoredUser());
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);

  // Platform Data
  const [sources, setSources] = useState<WaterSource[]>([]);
  const [clusters, setClusters] = useState<IncidentCluster[]>([]);
  const [workers, setWorkers] = useState<FieldWorker[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Verify and refresh user session on mount
  useEffect(() => {
    const checkSession = async () => {
      const user = await api.getMe();
      if (user) {
        setCurrentUser(user);
      } else {
        // If no active session, seed demo session as Admin for effortless SIH review, or leave as stored
        if (!getStoredUser()) {
          try {
            const res = await api.login('admin@jalsentry.gov.in', 'admin123');
            setCurrentUser(res.user);
          } catch {
            // offline or cold start
          }
        }
      }
    };
    checkSession();
  }, []);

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
      toast.success(`Synchronized ${res.count} offline incident report(s) successfully!`, 'Offline Sync Complete');
    } catch (err: any) {
      toast.error(err.message || 'Offline sync failed', 'Sync Error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResetDemo = async () => {
    const shouldReset = await toast.confirm({
      title: 'Reset Demo Environment?',
      message: 'This will restore all JalSentry water assets, citizen reports, FTK chemical test logs, and audit trails to the clean initial demo state.',
      confirmLabel: 'Reset All Data',
      cancelLabel: 'Keep Current Data',
      isDestructive: true,
    });

    if (shouldReset) {
      await api.resetDemoData();
      clearOfflineQueue();
      setOfflineQueueCount(0);
      await loadData();
      toast.info('Platform state restored to clean initial SIH demo parameters.', 'Demo Reset');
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

  // Auth Handlers
  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    setIsLoginModalOpen(false);
    toast.success(`Signed in as ${user.name} (${user.role.replace('_', ' ')})`, 'Welcome to JalSentry');
    
    // Redirect based on role
    if (user.role === 'admin') {
      setActivePersona('authority');
    } else if (user.role === 'field_inspector' || user.role === 'field_worker') {
      setActivePersona('field_worker');
    } else {
      setActivePersona('citizen');
    }
  };

  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
    toast.info('Signed out. Restricted views locked.', 'Session Ended');
    setActivePersona('citizen');
  };

  const handlePersonaSelect = (persona: ActivePersona) => {
    if (persona === 'login') {
      setIsLoginModalOpen(true);
      return;
    }

    // Role-based protection check
    if (persona === 'authority' && currentUser?.role !== 'admin') {
      toast.warning('District Authority Command Center requires Administrator authentication.', 'Access Restricted');
      setIsLoginModalOpen(true);
      return;
    }

    if (
      persona === 'field_worker' &&
      currentUser?.role !== 'field_worker' &&
      currentUser?.role !== 'field_inspector' &&
      currentUser?.role !== 'admin'
    ) {
      toast.warning('Field Inspector FTK Lab requires authorized credentials.', 'Access Restricted');
      setIsLoginModalOpen(true);
      return;
    }

    setActivePersona(persona);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#17191F] flex flex-col font-sans selection:bg-[#3157D5] selection:text-white">
      {/* Header */}
      <Header
        activePersona={activePersona}
        onSelectPersona={handlePersonaSelect}
        isOffline={isOffline}
        onToggleOffline={handleToggleOffline}
        offlineQueueCount={offlineQueueCount}
        onSyncOffline={handleSyncOffline}
        onResetDemo={handleResetDemo}
        isSyncing={isSyncing}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        currentUser={currentUser}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onLogout={handleLogout}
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
                currentUserWorkerId={currentUser?.workerId}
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

      {/* Dedicated Login View / Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="w-full max-w-lg my-8">
            <LoginPage
              onLoginSuccess={handleLoginSuccess}
              onContinueAsCitizen={() => {
                setIsLoginModalOpen(false);
                setActivePersona('citizen');
              }}
            />
          </div>
        </div>
      )}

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
