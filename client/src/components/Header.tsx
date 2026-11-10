import React from 'react';
import {
  Droplets,
  Smartphone,
  Wrench,
  ShieldAlert,
  Wifi,
  WifiOff,
  RotateCcw,
  BookOpen,
} from 'lucide-react';

export type ActivePersona = 'citizen' | 'field_worker' | 'authority';

interface HeaderProps {
  activePersona: ActivePersona;
  onSelectPersona: (persona: ActivePersona) => void;
  isOffline: boolean;
  onToggleOffline: () => void;
  offlineQueueCount: number;
  onSyncOffline: () => void;
  onResetDemo: () => void;
  isSyncing: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activePersona,
  onSelectPersona,
  isOffline,
  onToggleOffline,
  offlineQueueCount,
  onSyncOffline,
  onResetDemo,
  isSyncing,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Branding */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-sky-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-sky-500/20 ring-1 ring-sky-400/30">
              <Droplets className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-white font-sans">
                  Jal<span className="text-sky-400">Sentry</span>
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-950 text-sky-400 border border-sky-800">
                  SIH 2026 • PS 54
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-slate-400 tracking-wide">
                Community Water Quality Incident Reporting & Response Platform
              </p>
            </div>
          </div>

          {/* Persona Switcher Tabs */}
          <div className="flex items-center p-1 bg-slate-950 rounded-xl border border-slate-800">
            <button
              onClick={() => onSelectPersona('citizen')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activePersona === 'citizen'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Citizen PWA</span>
              <span className="sm:hidden">Citizen</span>
            </button>

            <button
              onClick={() => onSelectPersona('field_worker')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activePersona === 'field_worker'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Field Inspector</span>
              <span className="sm:hidden">Worker</span>
            </button>

            <button
              onClick={() => onSelectPersona('authority')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activePersona === 'authority'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Command Center</span>
              <span className="sm:hidden">Authority</span>
            </button>
          </div>

          {/* Actions & Offline Mode Simulator */}
          <div className="flex items-center gap-2">
            {/* Offline Toggle Simulation */}
            <button
              onClick={onToggleOffline}
              title={isOffline ? 'Click to restore online connectivity' : 'Click to simulate offline / remote village network drop'}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                isOffline
                  ? 'bg-amber-950/70 border-amber-600 text-amber-300 ring-1 ring-amber-500/50'
                  : 'bg-slate-950 border-slate-800 text-emerald-400 hover:border-slate-700'
              }`}
            >
              {isOffline ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 animate-pulse text-amber-400" />
                  <span className="hidden md:inline font-mono">Simulated Offline</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden md:inline font-mono">Live Sync</span>
                </>
              )}
            </button>

            {/* Sync Button if queue > 0 */}
            {offlineQueueCount > 0 && !isOffline && (
              <button
                onClick={onSyncOffline}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white hover:bg-sky-500 transition-colors shadow-md shadow-sky-600/20 animate-bounce"
              >
                <span>Sync ({offlineQueueCount})</span>
              </button>
            )}

            {/* API Swagger Docs */}
            <a
              href="http://localhost:5000/api/docs"
              target="_blank"
              rel="noreferrer"
              title="Open OpenAPI 3.0 / Swagger Interactive Docs"
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:text-white"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>Swagger</span>
            </a>

            {/* Reset Demo Data */}
            <button
              onClick={onResetDemo}
              title="Reset all incidents, test logs, and sources to initial hackathon demo state"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 bg-slate-950 border border-slate-800 hover:text-rose-400 hover:border-rose-900 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Reset Demo</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
