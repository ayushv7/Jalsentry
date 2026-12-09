import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Languages, LogIn, LogOut, MoreVertical, RefreshCw, RotateCcw, Wifi, WifiOff } from 'lucide-react';
import type { AuthUser } from '../types';
import { cn, focusRing } from '../lib/cn';
import { useT } from '../i18n';
import { useTheme } from '../lib/theme';
import { THEME_ICONS } from './themeIcons';

interface HeaderMenuProps {
  isOffline: boolean;
  isSimulatingOffline: boolean;
  onToggleSimulateOffline: () => void;
  offlineQueueCount: number;
  onSyncOffline: () => void;
  isSyncing: boolean;
  onResetDemo: () => void;
  currentUser: AuthUser | null;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const itemClass = cn(
  'flex h-11 w-full items-center gap-3 whitespace-nowrap rounded-md px-3 text-left text-sm text-fg hover:bg-surface-muted',
  focusRing,
  'focus-visible:ring-offset-0'
);

export const HeaderMenu: React.FC<HeaderMenuProps> = ({
  isOffline,
  isSimulatingOffline,
  onToggleSimulateOffline,
  offlineQueueCount,
  onSyncOffline,
  isSyncing,
  onResetDemo,
  currentUser,
  onOpenLogin,
  onLogout,
}) => {
  const { t, lang, toggleLang } = useT();
  const { preference, cyclePreference } = useTheme();
  const ThemeIcon = THEME_ICONS[preference];
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={t('header.menu')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-fg',
          focusRing
        )}
      >
        <MoreVertical className="h-5 w-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-2 shadow-overlay"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-3 pb-3 pt-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-fg">{currentUser ? currentUser.name : t('header.guest')}</p>
              {currentUser && <p className="truncate text-xs text-muted">{t(`role.${currentUser.role}`)}</p>}
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium',
                isOffline ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'
              )}
            >
              {isOffline ? <WifiOff className="h-3 w-3" aria-hidden="true" /> : <Wifi className="h-3 w-3" aria-hidden="true" />}
              {isOffline ? t('header.offline') : t('header.online')}
            </span>
          </div>
          <div className="py-1">
            <button role="menuitemcheckbox" aria-checked={isSimulatingOffline} className={itemClass} onClick={run(onToggleSimulateOffline)}>
              <WifiOff className="h-4 w-4 text-muted" aria-hidden="true" />
              <span className="flex-1">{t('header.simulateOffline')}</span>
              {isSimulatingOffline && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
            </button>
            {offlineQueueCount > 0 && (
              <button role="menuitem" className={itemClass} disabled={isSyncing} onClick={run(onSyncOffline)}>
                <RefreshCw className="h-4 w-4 text-muted" aria-hidden="true" />
                <span>{t('header.syncQueue', { count: offlineQueueCount })}</span>
              </button>
            )}
            <button role="menuitem" className={itemClass} onClick={run(toggleLang)}>
              <Languages className="h-4 w-4 text-muted" aria-hidden="true" />
              <span lang={lang === 'en' ? 'hi' : 'en'}>{lang === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>
            <button role="menuitem" className={itemClass} onClick={cyclePreference}>
              <ThemeIcon className="h-4 w-4 text-muted" aria-hidden="true" />
              <span>{t('header.theme', { mode: t(`theme.${preference}`) })}</span>
            </button>
            <a role="menuitem" href="/api/docs" target="_blank" rel="noreferrer" className={itemClass} onClick={() => setOpen(false)}>
              <BookOpen className="h-4 w-4 text-muted" aria-hidden="true" />
              <span>{t('header.apiDocs')}</span>
            </a>
            <button role="menuitem" className={itemClass} onClick={run(onResetDemo)}>
              <RotateCcw className="h-4 w-4 text-muted" aria-hidden="true" />
              <span>{t('header.resetDemo')}</span>
            </button>
          </div>
          <div className="border-t border-border pt-1">
            {currentUser ? (
              <button role="menuitem" className={itemClass} onClick={run(onLogout)}>
                <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                <span>{t('header.signOut')}</span>
              </button>
            ) : (
              <button role="menuitem" className={itemClass} onClick={run(onOpenLogin)}>
                <LogIn className="h-4 w-4 text-muted" aria-hidden="true" />
                <span>{t('header.signIn')}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
