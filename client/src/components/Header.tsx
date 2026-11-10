import React, { useState, useEffect } from 'react';
import {
  Droplets,
  Smartphone,
  Wrench,
  ShieldAlert,
  Wifi,
  WifiOff,
  RotateCcw,
  BookOpen,
  Languages,
} from 'lucide-react';

export type ActivePersona = 'citizen' | 'field_worker' | 'authority';
export type Language = 'en' | 'hi';

interface HeaderProps {
  activePersona: ActivePersona;
  onSelectPersona: (persona: ActivePersona) => void;
  isOffline: boolean;
  onToggleOffline: () => void;
  offlineQueueCount: number;
  onSyncOffline: () => void;
  onResetDemo: () => void;
  isSyncing: boolean;
  language: Language;
  onToggleLanguage: () => void;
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
  language,
  onToggleLanguage,
}) => {
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-[#090d16]/95 backdrop-blur-md border-b border-slate-800">
      {/* Top Telemetry Micro-Bar */}
      <div className="border-b border-slate-850 px-4 py-1 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 text-sky-400 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
            SIH 2026 • PS 54
          </span>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span className="text-slate-400 hidden sm:inline">
            Team 54: <span className="text-slate-300">Ayush • Hitesh Yadav • Abhiram</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-slate-400 font-mono hidden md:inline">
            IST <strong className="text-slate-200">{timeStr || '01:00:00'}</strong>
          </span>
          <button
            onClick={onToggleLanguage}
            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-sky-300 hover:text-white transition-colors"
          >
            <Languages className="w-3 h-3" />
            <span>{language === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-3">
          {/* Logo & Identity */}
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-sky-600/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Droplets className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display font-extrabold text-lg tracking-tight text-white">
                  Jal<span className="text-sky-400">Sentry</span>
                </span>
                <span className="text-[11px] font-sans text-slate-400 hidden sm:inline">
                  जल प्रहरी
                </span>
              </div>
            </div>
          </div>

          {/* Persona Switcher */}
          <div className="flex items-center p-1 bg-slate-900 rounded-xl border border-slate-800">
            <button
              onClick={() => onSelectPersona('citizen')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activePersona === 'citizen'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Citizen PWA</span>
              <span className="sm:hidden">Citizen</span>
            </button>

            <button
              onClick={() => onSelectPersona('field_worker')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activePersona === 'field_worker'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Field Inspector</span>
              <span className="sm:hidden">Worker</span>
            </button>

            <button
              onClick={() => onSelectPersona('authority')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activePersona === 'authority'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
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
              title={isOffline ? 'Click to restore online network connectivity' : 'Click to simulate low-connectivity rural offline mode'}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono font-medium border transition-all ${
                isOffline
                  ? 'bg-amber-950/80 border-amber-500 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-emerald-400 hover:border-slate-700'
              }`}
            >
              {isOffline ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden md:inline">Offline</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden md:inline">Online</span>
                </>
              )}
            </button>

            {/* Offline Sync Badge */}
            {offlineQueueCount > 0 && !isOffline && (
              <button
                onClick={onSyncOffline}
                disabled={isSyncing}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white hover:bg-sky-500"
              >
                <span>Sync ({offlineQueueCount})</span>
              </button>
            )}

            {/* Swagger Docs */}
            <a
              href="http://localhost:5000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono text-slate-300 bg-slate-900 border border-slate-800 hover:text-white"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>API Docs</span>
            </a>

            {/* Reset Demo State */}
            <button
              onClick={onResetDemo}
              title="Reset platform demo data"
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-slate-400 bg-slate-900 border border-slate-800 hover:text-rose-400"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Reset</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
