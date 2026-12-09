import React, { Suspense, lazy, useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import type { AnalyticsData, AuthUser, FieldWorker, IncidentCluster, WaterSource } from './types';
import { api, clearOfflineQueue, getOfflineQueue, getStoredUser } from './services/api';
import { useT } from './i18n';
import { cn } from './lib/cn';
import { Header, type ActivePersona } from './components/Header';
import { CitizenPortal } from './components/citizen/CitizenPortal';
import { LoginPage } from './components/LoginPage';
import { useToast } from './components/Toast';

const FieldWorkerPortal = lazy(() => import('./components/field/FieldWorkerPortal').then((m) => ({ default: m.FieldWorkerPortal })));
const AuthorityDashboard = lazy(() =>
  import('./components/authority/AuthorityDashboard').then((m) => ({ default: m.AuthorityDashboard }))
);

const POLL_INTERVAL_MS = 15000;

const personaForRole = (user: AuthUser | null): ActivePersona => {
  if (user?.role === 'admin') return 'authority';
  if (user?.role === 'field_inspector' || user?.role === 'field_worker') return 'field_worker';
  return 'citizen';
};

const PageLoader: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3" role="status">
    <RefreshCw className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
    <p className="text-sm text-muted">{label}</p>
  </div>
);

export function App() {
  const toast = useToast();
  const { t, lang } = useT();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(getStoredUser());
  const [activePersona, setActivePersona] = useState<ActivePersona>(() => personaForRole(getStoredUser()));
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isSimulatingOffline, setIsSimulatingOffline] = useState(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const [sources, setSources] = useState<WaterSource[]>([]);
  const [clusters, setClusters] = useState<IncidentCluster[]>([]);
  const [workers, setWorkers] = useState<FieldWorker[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const [isNetworkOnline, setIsNetworkOnline] = useState(() => navigator.onLine);
  const isOffline = !isNetworkOnline || isSimulatingOffline;

  useEffect(() => {
    const goOnline = () => setIsNetworkOnline(true);
    const goOffline = () => setIsNetworkOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const refreshQueueCount = async () => {
    const queue = await getOfflineQueue();
    setOfflineQueueCount(queue.length);
    return queue.length;
  };

  useEffect(() => {
    api.getMe().then((user) => {
      setCurrentUser(user);
      if (!user) setActivePersona('citizen');
    });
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
    } catch (err) {
      console.error('Failed to load JalSentry data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (interval === undefined) interval = setInterval(loadData, POLL_INTERVAL_MS);
    };
    const stop = () => {
      clearInterval(interval);
      interval = undefined;
    };
    const handleVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        loadData();
        start();
      }
    };
    const handleFocus = () => {
      if (!document.hidden) loadData();
    };
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);


  const handleSyncOffline = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      const res = await api.syncOfflineQueue();
      setOfflineQueueCount(0);
      await loadData();
      toast.success(t('app.syncDone', { count: res.count }), t('app.syncDoneTitle'));
    } catch (err: any) {
      toast.error(err.message || t('app.syncFailed'), t('app.syncFailedTitle'));
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (isOffline) return;
    refreshQueueCount().then((count) => {
      if (count > 0) handleSyncOffline();
    });
  }, [isOffline]);

  const handleResetDemo = async () => {
    const confirmed = await toast.confirm({
      title: t('app.resetTitle'),
      message: t('app.resetMessage'),
      confirmLabel: t('app.resetConfirm'),
      cancelLabel: t('common.cancel'),
      isDestructive: true,
    });
    if (!confirmed) return;
    await api.resetDemoData();
    await clearOfflineQueue();
    setOfflineQueueCount(0);
    await loadData();
    toast.info(t('app.resetDone'), t('app.resetDoneTitle'));
  };

  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    setIsLoginOpen(false);
    setActivePersona(personaForRole(user));
    toast.success(t('app.signedIn', { name: user.name, role: t(`role.${user.role}`) }), t('app.signedInTitle'));
  };

  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
    setActivePersona('citizen');
    toast.info(t('app.signedOut'), t('app.signedOutTitle'));
  };

  const handlePersonaSelect = (persona: ActivePersona) => {
    if (persona === 'authority' && currentUser?.role !== 'admin') {
      toast.warning(t('app.needAdmin'), t('app.restricted'));
      setIsLoginOpen(true);
      return;
    }
    if (persona === 'field_worker' && !['admin', 'field_worker', 'field_inspector'].includes(currentUser?.role ?? '')) {
      toast.warning(t('app.needField'), t('app.restricted'));
      setIsLoginOpen(true);
      return;
    }
    setActivePersona(persona);
  };

  return (
    <div className={cn('flex min-h-screen flex-col bg-page font-sans text-fg', lang === 'hi' && 'leading-relaxed')}>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-accent focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:px-4 focus:py-2"
      >
        {t('app.skipToContent')}
      </a>
      <Header
        activePersona={activePersona}
        onSelectPersona={handlePersonaSelect}
        isOffline={isOffline}
        isSimulatingOffline={isSimulatingOffline}
        onToggleSimulateOffline={() => setIsSimulatingOffline((v) => !v)}
        offlineQueueCount={offlineQueueCount}
        onSyncOffline={handleSyncOffline}
        onResetDemo={handleResetDemo}
        isSyncing={isSyncing}
        currentUser={currentUser}
        onOpenLogin={() => setIsLoginOpen(true)}
        onLogout={handleLogout}
      />

      {isOffline && (
        <div role="status" className="border-b border-border bg-warning-subtle px-4 py-2 text-center text-sm text-warning">
          <WifiOff className="mr-2 inline h-4 w-4 align-text-bottom" aria-hidden="true" />
          {t('app.offlineBanner')}
        </div>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          'mx-auto w-full flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8',
          activePersona === 'citizen' ? 'max-w-3xl' : 'max-w-7xl'
        )}
      >
        <Suspense fallback={<PageLoader label={t('app.loading')} />}>
          {loading ? (
            <PageLoader label={t('app.loading')} />
          ) : activePersona === 'citizen' ? (
            <CitizenPortal
              sources={sources}
              isOffline={isOffline}
              onReportSubmitted={async (result) => {
                await refreshQueueCount();
                if (!result.isOfflineQueued) await loadData();
              }}
            />
          ) : activePersona === 'field_worker' ? (
            <FieldWorkerPortal clusters={clusters} workers={workers} sources={sources} currentUser={currentUser} onIncidentUpdated={loadData} />
          ) : (
            <AuthorityDashboard
              sources={sources}
              clusters={clusters}
              workers={workers}
              analytics={analytics}
              onRefreshData={loadData}
              onSourceAdded={(src) => {
                setSources((prev) => [src, ...prev]);
                loadData();
              }}
            />
          )}
        </Suspense>
      </main>

      <LoginPage
        open={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        onContinueAsCitizen={() => {
          setIsLoginOpen(false);
          setActivePersona('citizen');
        }}
      />

      <footer className="mt-auto border-t border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-xs text-muted sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <p>
            <span className="font-semibold text-fg">JalSentry</span> <span lang="hi">(जल प्रहरी)</span> · Community water quality incident platform
          </p>
          <p>Smart India Hackathon 2026 · PS 54 · Team 54: Ayush, Hitesh Yadav, Abhiram</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
