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
  LogOut,
  LogIn,
} from 'lucide-react';
import { AuthUser } from '../types';

export type ActivePersona = 'citizen' | 'field_worker' | 'authority' | 'login';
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
  currentUser: AuthUser | null;
  onOpenLogin: () => void;
  onLogout: () => void;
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
  currentUser,
  onOpenLogin,
  onLogout,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E6E8ED]">
      {/* Top Symmetrical Micro-Bar */}
      <div className="bg-[#F8F9FB] border-b border-[#E6E8ED]/60 px-4 h-7 flex items-center text-[11px] text-[#687080]">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3157D5]"></span>
            <span className="font-semibold text-[#17191F]">Smart India Hackathon 2026 • PS 54</span>
            <span className="text-[#D1D5DB] hidden sm:inline">•</span>
            <span className="text-[#687080] hidden sm:inline">Team 54: Ayush · Hitesh · Abhiram</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[#8C93A0] font-mono hidden md:inline text-[10px]">
              Coverage: 264,211 Gram Panchayats
            </span>
            <button
              onClick={onToggleLanguage}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-[#687080] hover:text-[#17191F] transition-colors"
            >
              <Languages className="w-3 h-3 text-[#3157D5]" />
              <span>{language === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Flat Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-4">
          {/* Logo & Platform Name */}
          <div
            onClick={() => onSelectPersona('citizen')}
            className="flex items-center gap-2 cursor-pointer select-none"
          >
            <div className="w-7 h-7 rounded-lg bg-[#3157D5]/10 flex items-center justify-center text-[#3157D5]">
              <Droplets className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-base tracking-tight text-[#17191F]">
                Jal<span className="text-[#3157D5]">Sentry</span>
              </span>
              <span className="text-[11px] text-[#8C93A0] font-medium hidden sm:inline">
                जल प्रहरी
              </span>
            </div>
          </div>

          {/* Symmetrical Persona Switcher Tabs - Height 36px (h-9) */}
          <div className="flex items-center p-0.5 bg-[#F1F3F7] rounded-xl h-9">
            <button
              onClick={() => onSelectPersona('citizen')}
              className={`flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium transition-all ${
                activePersona === 'citizen'
                  ? 'bg-white text-[#17191F] font-semibold shadow-xs'
                  : 'text-[#687080] hover:text-[#17191F]'
              }`}
            >
              <Smartphone className={`w-3.5 h-3.5 ${activePersona === 'citizen' ? 'text-[#3157D5]' : 'text-[#8C93A0]'}`} />
              <span className="hidden sm:inline">Citizen PWA</span>
              <span className="sm:hidden">Citizen</span>
            </button>

            <button
              onClick={() => onSelectPersona('field_worker')}
              className={`flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium transition-all ${
                activePersona === 'field_worker'
                  ? 'bg-white text-[#17191F] font-semibold shadow-xs'
                  : 'text-[#687080] hover:text-[#17191F]'
              }`}
            >
              <Wrench className={`w-3.5 h-3.5 ${activePersona === 'field_worker' ? 'text-[#3157D5]' : 'text-[#8C93A0]'}`} />
              <span className="hidden sm:inline">Field Inspector</span>
              <span className="sm:hidden">Inspector</span>
            </button>

            <button
              onClick={() => onSelectPersona('authority')}
              className={`flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium transition-all ${
                activePersona === 'authority'
                  ? 'bg-white text-[#17191F] font-semibold shadow-xs'
                  : 'text-[#687080] hover:text-[#17191F]'
              }`}
            >
              <ShieldAlert className={`w-3.5 h-3.5 ${activePersona === 'authority' ? 'text-[#3157D5]' : 'text-[#8C93A0]'}`} />
              <span className="hidden sm:inline">Command Center</span>
              <span className="sm:hidden">Command</span>
            </button>
          </div>

          {/* Actions & Session Controls */}
          <div className="flex items-center gap-2">
            {/* Offline Simulation Toggle */}
            <button
              onClick={onToggleOffline}
              title={isOffline ? 'Offline mode active (cached locally)' : 'Simulate rural offline mode'}
              className={`flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-xs font-mono transition-all ${
                isOffline
                  ? 'bg-[#FEF7EC] text-[#B7791F]'
                  : 'bg-[#F1F3F7] text-[#16845B] hover:bg-[#EBF7F2]'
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
                className="flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-semibold bg-[#3157D5] text-white hover:bg-[#2545B0] transition-colors"
              >
                <span>Sync ({offlineQueueCount})</span>
              </button>
            )}

            <a
              href="http://localhost:5000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="hidden lg:flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-mono text-[#687080] bg-[#F1F3F7] hover:text-[#17191F] transition-colors"
            >
              <BookOpen className="w-3 h-3 text-[#3157D5]" />
              <span>API</span>
            </a>

            <button
              onClick={onResetDemo}
              title="Reset demo data to initial parameters"
              className="p-1.5 h-8 w-8 rounded-lg flex items-center justify-center text-[#8C93A0] hover:text-[#C53B42] hover:bg-[#FDE8E9] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Auth Session Button / Badge */}
            {currentUser ? (
              <div className="flex items-center gap-1.5 pl-1 border-l border-[#E6E8ED]/80">
                <div
                  title={`Logged in as ${currentUser.name} (${currentUser.role})`}
                  className="hidden md:flex items-center gap-2 px-2.5 h-8 rounded-lg bg-[#F8F9FB] border border-[#E6E8ED] text-xs"
                >
                  <span className="w-2 h-2 rounded-full bg-[#16845B]"></span>
                  <span className="font-semibold text-[#17191F] text-xs">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] font-mono text-[#8C93A0] uppercase">
                    {currentUser.role.replace('_', ' ')}
                  </span>
                </div>

                <button
                  onClick={onLogout}
                  title="Sign Out"
                  className="p-1.5 h-8 w-8 rounded-lg flex items-center justify-center text-[#8C93A0] hover:text-[#C53B42] hover:bg-[#FDE8E9] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenLogin}
                className="flex items-center gap-1.5 px-3 h-8 rounded-lg bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold transition-all shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
