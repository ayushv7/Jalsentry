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
    <header className="sticky top-0 z-40 bg-white border-b border-[#E6E8ED]">
      {/* Top Symmetrical Micro-Bar */}
      <div className="bg-[#F8F9FB] border-b border-[#E6E8ED] px-4 py-1 text-[11px] text-[#687080]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-[#17191F] font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3157D5]"></span>
              Smart India Hackathon 2026 • PS 54
            </span>
            <span className="text-[#E6E8ED] hidden sm:inline">|</span>
            <span className="text-[#687080] hidden sm:inline">
              Team 54: Ayush • Hitesh Yadav • Abhiram
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[#687080] font-mono hidden md:inline text-[11px]">
              Coverage: 264,211 Gram Panchayats
            </span>
            <button
              onClick={onToggleLanguage}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#E6E8ED] text-[#687080] hover:text-[#17191F] hover:border-[#CCD0D8] transition-colors text-[11px]"
            >
              <Languages className="w-3 h-3 text-[#3157D5]" />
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
            <div className="w-8 h-8 rounded-lg bg-[#F1F3F7] border border-[#E6E8ED] flex items-center justify-center text-[#3157D5]">
              <Droplets className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-extrabold text-base tracking-tight text-[#17191F] font-sans">
                Jal<span className="text-[#3157D5]">Sentry</span>
              </span>
              <span className="text-[11px] text-[#687080] font-medium hidden sm:inline">
                जल प्रहरी
              </span>
            </div>
          </div>

          {/* Symmetrical Persona Switcher Tabs */}
          <div className="flex items-center p-1 bg-[#F1F3F7] rounded-lg border border-[#E6E8ED]">
            <button
              onClick={() => onSelectPersona('citizen')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-all ${
                activePersona === 'citizen'
                  ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                  : 'text-[#687080] hover:text-[#17191F] border border-transparent'
              }`}
            >
              <Smartphone className={`w-3.5 h-3.5 ${activePersona === 'citizen' ? 'text-[#3157D5]' : 'text-[#687080]'}`} />
              <span className="hidden sm:inline">Citizen PWA</span>
              <span className="sm:hidden">Citizen</span>
            </button>

            <button
              onClick={() => onSelectPersona('field_worker')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-all ${
                activePersona === 'field_worker'
                  ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                  : 'text-[#687080] hover:text-[#17191F] border border-transparent'
              }`}
            >
              <Wrench className={`w-3.5 h-3.5 ${activePersona === 'field_worker' ? 'text-[#3157D5]' : 'text-[#687080]'}`} />
              <span className="hidden sm:inline">Field Inspector</span>
              <span className="sm:hidden">Worker</span>
            </button>

            <button
              onClick={() => onSelectPersona('authority')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition-all ${
                activePersona === 'authority'
                  ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                  : 'text-[#687080] hover:text-[#17191F] border border-transparent'
              }`}
            >
              <ShieldAlert className={`w-3.5 h-3.5 ${activePersona === 'authority' ? 'text-[#3157D5]' : 'text-[#687080]'}`} />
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
                  ? 'bg-[#FEF7EC] border-[#F7E0B8] text-[#B7791F]'
                  : 'bg-white border-[#E6E8ED] text-[#16845B] hover:border-[#CCD0D8]'
              }`}
            >
              {isOffline ? (
                <>
                  <WifiOff className="w-3 h-3 text-[#B7791F]" />
                  <span className="hidden md:inline">Offline</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3 h-3 text-[#16845B]" />
                  <span className="hidden md:inline">Online</span>
                </>
              )}
            </button>

            {offlineQueueCount > 0 && !isOffline && (
              <button
                onClick={onSyncOffline}
                disabled={isSyncing}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#3157D5] text-white hover:bg-[#2545B0] transition-colors"
              >
                <span>Sync ({offlineQueueCount})</span>
              </button>
            )}

            <a
              href="http://localhost:5000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono text-[#687080] bg-white border border-[#E6E8ED] hover:border-[#CCD0D8] hover:text-[#17191F] transition-colors"
            >
              <BookOpen className="w-3 h-3 text-[#3157D5]" />
              <span>API</span>
            </a>

            <button
              onClick={onResetDemo}
              title="Reset demo data"
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-[#687080] bg-white border border-[#E6E8ED] hover:text-[#C53B42] hover:border-[#F5C2C4] transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
