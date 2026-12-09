import React from 'react';
import { BookOpen, Droplets, Languages, LogIn, LogOut, RefreshCw, RotateCcw, ShieldAlert, Smartphone, Wifi, WifiOff, Wrench } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { THEME_ICONS } from './themeIcons';
import type { AuthUser } from '../types';
import { cn, focusRing } from '../lib/cn';
import { useT } from '../i18n';
import { Button, IconButton, SegmentedControl } from './ui';
import { HeaderMenu } from './HeaderMenu';

export type ActivePersona = 'citizen' | 'field_worker' | 'authority';

interface HeaderProps {
  activePersona: ActivePersona;
  onSelectPersona: (persona: ActivePersona) => void;
  isOffline: boolean;
  isSimulatingOffline: boolean;
  onToggleSimulateOffline: () => void;
  offlineQueueCount: number;
  onSyncOffline: () => void;
  onResetDemo: () => void;
  isSyncing: boolean;
  currentUser: AuthUser | null;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = (props) => {
  const {
    activePersona,
    onSelectPersona,
    isOffline,
    isSimulatingOffline,
    onToggleSimulateOffline,
    offlineQueueCount,
    onSyncOffline,
    onResetDemo,
    isSyncing,
    currentUser,
    onOpenLogin,
    onLogout,
  } = props;
  const { t, lang, toggleLang } = useT();
  const { preference, cyclePreference } = useTheme();

  const responsiveLabel = (short: string, long: string) => (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{long}</span>
    </>
  );

  const personaOptions = [
    { value: 'citizen' as const, label: responsiveLabel(t('persona.citizenShort'), t('persona.citizen')), icon: Smartphone },
    { value: 'field_worker' as const, label: responsiveLabel(t('persona.fieldShort'), t('persona.field')), icon: Wrench },
    { value: 'authority' as const, label: responsiveLabel(t('persona.authorityShort'), t('persona.authority')), icon: ShieldAlert },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectPersona('citizen')}
            aria-label={t('header.home')}
            className={cn('flex shrink-0 items-center gap-2 rounded-lg', focusRing)}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-subtle text-primary">
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base font-bold text-fg">
              Jal<span className="text-primary">Sentry</span>
            </span>
            <span lang="hi" className="hidden text-xs font-medium text-muted xl:inline">
              जल प्रहरी
            </span>
          </button>

          <SegmentedControl
            className="hidden md:block"
            label={t('persona.switcher')}
            options={personaOptions}
            value={activePersona}
            onChange={onSelectPersona}
          />

          <div className="flex items-center gap-2">
            <span
              className={cn(
                'hidden items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium lg:inline-flex',
                isOffline ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success'
              )}
            >
              {isOffline ? <WifiOff className="h-3 w-3" aria-hidden="true" /> : <Wifi className="h-3 w-3" aria-hidden="true" />}
              {isOffline ? t('header.offline') : t('header.online')}
            </span>

            <div className="hidden items-center gap-1 xl:flex">
              <Button
                size="sm"
                variant={isSimulatingOffline ? 'primary' : 'ghost'}
                icon={WifiOff}
                aria-pressed={isSimulatingOffline}
                onClick={onToggleSimulateOffline}
              >
                {t('header.simulateOffline')}
              </Button>
              {offlineQueueCount > 0 && !isOffline && (
                <Button size="sm" variant="primary" icon={RefreshCw} disabled={isSyncing} onClick={onSyncOffline}>
                  {t('header.syncQueue', { count: offlineQueueCount })}
                </Button>
              )}
              <a
                href="/api/docs"
                target="_blank"
                rel="noreferrer"
                aria-label={t('header.apiDocs')}
                title={t('header.apiDocs')}
                className={cn('inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-fg', focusRing)}
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </a>
              <IconButton icon={RotateCcw} label={t('header.resetDemo')} size="sm" onClick={onResetDemo} />
              <IconButton icon={Languages} label={lang === 'en' ? 'हिन्दी' : 'English'} size="sm" onClick={toggleLang} />
              <IconButton
                icon={THEME_ICONS[preference]}
                label={t('header.theme', { mode: t(`theme.${preference}`) })}
                size="sm"
                onClick={cyclePreference}
              />
              {currentUser ? (
                <div className="ml-2 flex items-center gap-2 border-l border-border pl-3">
                  <div className="min-w-0 text-right">
                    <p className="max-w-[10rem] truncate text-sm font-semibold text-fg">{currentUser.name}</p>
                    <p className="text-xs text-muted">{t(`role.${currentUser.role}`)}</p>
                  </div>
                  <IconButton icon={LogOut} label={t('header.signOut')} size="sm" onClick={onLogout} />
                </div>
              ) : (
                <Button size="sm" variant="primary" icon={LogIn} className="ml-2" onClick={onOpenLogin}>
                  {t('header.signIn')}
                </Button>
              )}
            </div>

            <div className="xl:hidden">
              <HeaderMenu
                isOffline={isOffline}
                isSimulatingOffline={isSimulatingOffline}
                onToggleSimulateOffline={onToggleSimulateOffline}
                offlineQueueCount={isOffline ? 0 : offlineQueueCount}
                onSyncOffline={onSyncOffline}
                isSyncing={isSyncing}
                onResetDemo={onResetDemo}
                currentUser={currentUser}
                onOpenLogin={onOpenLogin}
                onLogout={onLogout}
              />
            </div>
          </div>
        </div>

        <div className="pb-3 md:hidden">
          <SegmentedControl
            fullWidth
            size="lg"
            label={t('persona.switcher')}
            options={personaOptions}
            value={activePersona}
            onChange={onSelectPersona}
          />
        </div>
      </div>
    </header>
  );
};
