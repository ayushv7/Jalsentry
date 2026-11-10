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
  Activity,
  Globe2,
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
    <header className="sticky top-0 z-40 bg-[#050b16]/90 backdrop-blur-xl border-b border-cyan-900/30">
      {/* Top Telemetry Micro-Bar */}
      <div className="bg-[#030712] border-b border-slate-900/80 px-4 py-1 text-[10px] font-mono text-slate-400 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
            SIH 2026 • PS 54
          </span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline text-slate-400">
            TEAM 54: <strong className="text-slate-300">Ayush • Hitesh Yadav • Abhiram</strong>
          </span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="hidden md:inline text-emerald-400/90 font-mono">
            SCALE: 264,211 GRAM PANCHAYATS
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-400">
            <Activity className="w-3 h-3 text-cyan-400" />
            <span className="text-cyan-300 font-bold">IST {timeStr || '01:00:00'}</span>
          </div>
          <span className="text-slate-600">•</span>
          <button
            onClick={onToggleLanguage}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-300 hover:text-white transition-colors"
          >
            <Languages className="w-2.5 h-2.5" />
            <span>{language === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo & Platform Identity */}
          <div className="flex items-center gap-3">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-teal-400 rounded-2xl blur-sm opacity-50 group-hover:opacity-80 transition duration-300"></div>
              <div className="relative h-11 w-11 rounded-xl bg-gradient-to-br from-[#0c1e38] to-[#061224] border border-cyan-500/40 flex items-center justify-center shadow-lg">
                <Droplets className="w-6 h-6 text-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <h1 className="font-display font-extrabold text-xl tracking-tight text-white">
                  Jal<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-300">Sentry</span>
                </h1>
                <span className="text-[11px] font-sans font-bold text-cyan-400/80 tracking-normal hidden xs:inline">
                  जल प्रहरी
                </span>
              </div>
              <p className="hidden md:block text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                Water Quality Telemetry & Verified Resolution Trail
              </p>
            </div>
          </div>

          {/* Persona Switcher Tabs */}
          <div className="flex items-center p-1 bg-[#060d1b] rounded-2xl border border-cyan-950/60 shadow-inner">
            <button
              onClick={() => onSelectPersona('citizen')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-heading font-bold transition-all ${
                activePersona === 'citizen'
                  ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-lg shadow-cyan-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Citizen PWA</span>
              <span className="sm:hidden">Citizen</span>
            </button>

            <button
              onClick={() => onSelectPersona('field_worker')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-heading font-bold transition-all ${
                activePersona === 'field_worker'
                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-lg shadow-amber-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Field FTK Portal</span>
              <span className="sm:hidden">Worker</span>
            </button>

            <button
              onClick={() => onSelectPersona('authority')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-heading font-bold transition-all ${
                activePersona === 'authority'
                  ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Operations Wall</span>
              <span className="sm:hidden">Authority</span>
            </button>
          </div>

          {/* Actions & Offline Mode Simulator */}
          <div className="flex items-center gap-2">
            {/* Offline Toggle Simulation */}
            <button
              onClick={onToggleOffline}
              title={isOffline ? 'Click to restore online network connectivity' : 'Click to simulate low-connectivity rural offline mode'}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-medium border transition-all ${
                isOffline
                  ? 'bg-amber-950/80 border-amber-500 text-amber-300 ring-2 ring-amber-500/30 animate-pulse'
                  : 'bg-[#081222] border-cyan-900/40 text-emerald-400 hover:border-cyan-700'
              }`}
            >
              {isOffline ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden lg:inline">Offline Mode</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden lg:inline">Live PostGIS</span>
                </>
              )}
            </button>

            {/* Offline Sync Badge */}
            {offlineQueueCount > 0 && !isOffline && (
              <button
                onClick={onSyncOffline}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-heading font-bold bg-gradient-to-r from-cyan-600 to-teal-500 text-white shadow-lg shadow-cyan-500/25 animate-bounce"
              >
                <span>Sync ({offlineQueueCount})</span>
              </button>
            )}

            {/* Swagger Docs */}
            <a
              href="http://localhost:5000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono text-cyan-300 bg-[#081222] border border-cyan-900/40 hover:border-cyan-500/50 hover:text-white transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
              <span>Swagger</span>
            </a>

            {/* Reset Demo State */}
            <button
              onClick={onResetDemo}
              title="Reset platform demo data to pristine SIH state"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-400 bg-[#081222] border border-slate-800 hover:text-rose-400 hover:border-rose-900 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline font-mono">Reset</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
