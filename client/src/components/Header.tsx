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
  return (
    <header className="sticky top-0 z-40 bg-[#0d1017] border-b border-[#1e2430]">
      {/* Top Symmetrical Micro-Bar */}
      <div className="border-b border-[#181d27] px-4 py-1.5 text-[11px] font-mono text-slate-400">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-sky-400 font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
              Smart India Hackathon 2026 • PS 54
            </span>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <span className="text-slate-400 hidden sm:inline">
              Team 54: Ayush • Hitesh Yadav • Abhiram
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-400 font-mono hidden md:inline text-[11px]">
              Coverage: 264,211 Gram Panchayats
            </span>
            <button
              onClick={onToggleLanguage}
              className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#12161f] border border-[#1e2430] text-slate-300 hover:text-white hover:border-[#2e3748] transition-colors text-[11px]"
            >
              <Languages className="w-3 h-3 text-sky-400" />
              <span>{language === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Flat Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-4">
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#141b26] border border-[#1e293b] flex items-center justify-center text-sky-400">
              <Droplets className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-extrabold text-base tracking-tight text-white font-sans">
                Jal<span className="text-sky-400">Sentry</span>
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                जल प्रहरी
              </span>
            </div>
          </div>

          {/* Symmetrical Persona Switcher Tabs */}
          <div className="flex items-center p-1 bg-[#12161f] rounded-lg border border-[#1e2430]">
            <button
              onClick={() => onSelectPersona('citizen')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activePersona === 'citizen'
                  ? 'bg-sky-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Citizen PWA</span>
              <span className="sm:hidden">Citizen</span>
            </button>

            <button
              onClick={() => onSelectPersona('field_worker')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activePersona === 'field_worker'
                  ? 'bg-amber-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Field Inspector</span>
              <span className="sm:hidden">Worker</span>
            </button>

            <button
              onClick={() => onSelectPersona('authority')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activePersona === 'authority'
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Command Center</span>
              <span className="sm:hidden">Authority</span>
            </button>
          </div>

          {/* Actions & Utilities */}
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleOffline}
              title={isOffline ? 'Click to restore online network connectivity' : 'Click to simulate low-connectivity rural offline mode'}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
                isOffline
                  ? 'bg-amber-950/80 border-amber-600 text-amber-300'
                  : 'bg-[#12161f] border-[#1e2430] text-emerald-400 hover:border-[#2e3748]'
              }`}
            >
              {isOffline ? (
                <>
                  <WifiOff className="w-3 h-3 text-amber-400" />
                  <span className="hidden md:inline">Offline</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span className="hidden md:inline">Online</span>
                </>
              )}
            </button>

            {offlineQueueCount > 0 && !isOffline && (
              <button
                onClick={onSyncOffline}
                disabled={isSyncing}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-600 text-white hover:bg-sky-500"
              >
                <span>Sync ({offlineQueueCount})</span>
              </button>
            )}

            <a
              href="http://localhost:5000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono text-slate-300 bg-[#12161f] border border-[#1e2430] hover:border-[#2e3748] hover:text-white"
            >
              <BookOpen className="w-3 h-3 text-sky-400" />
              <span>API</span>
            </a>

            <button
              onClick={onResetDemo}
              title="Reset demo data"
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-slate-400 bg-[#12161f] border border-[#1e2430] hover:text-rose-400 hover:border-rose-900 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
