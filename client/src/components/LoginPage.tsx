import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { api } from '../services/api';
import type { AuthUser, UserRole } from '../types';
import { useT } from '../i18n';
import { cn, focusRing } from '../lib/cn';
import { Button, Callout, Field, IconButton, Input, Modal } from './ui';

interface LoginPageProps {
  open: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AuthUser) => void;
  onContinueAsCitizen: () => void;
}

const DEMO_ACCOUNTS: { role: UserRole; username: string; password: string }[] = [
  { role: 'admin', username: 'admin@jalsentry.gov.in', password: 'admin123' },
  { role: 'field_inspector', username: 'inspector@jalsentry.gov.in', password: 'inspector123' },
  { role: 'field_worker', username: 'worker@jalsentry.gov.in', password: 'worker123' },
  { role: 'citizen', username: 'citizen@jalsentry.gov.in', password: 'citizen123' },
];

export const LoginPage: React.FC<LoginPageProps> = ({ open, onClose, onLoginSuccess, onContinueAsCitizen }) => {
  const { t } = useT();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage(t('login.missing'));
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await api.login(username.trim(), password);
      setPassword('');
      onLoginSuccess(response.user);
    } catch (err: any) {
      setErrorMessage(err.message || t('login.failed'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={t('login.title')}
      description={t('login.description')}
      closeLabel={t('common.close')}
      footer={
        <>
          <Button variant="ghost" size="lg" onClick={onContinueAsCitizen}>
            {t('login.continueCitizen')}
          </Button>
          <Button type="submit" form="login-form" variant="primary" size="lg" iconRight={ArrowRight} disabled={isLoading}>
            {isLoading ? t('login.signingIn') : t('login.submit')}
          </Button>
        </>
      }
    >
      <form id="login-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        {errorMessage && (
          <Callout tone="danger" icon={AlertCircle}>
            {errorMessage}
          </Callout>
        )}
        <Field label={t('login.username')}>
          <Input
            fieldSize="lg"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="name@jalsentry.gov.in"
          />
        </Field>
        <Field label={t('login.password')}>
          <div className="relative">
            <Input
              fieldSize="lg"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-12"
            />
            <IconButton
              icon={showPassword ? EyeOff : Eye}
              label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
              size="md"
              className="absolute right-1 top-1"
              onClick={() => setShowPassword((v) => !v)}
            />
          </div>
        </Field>
      </form>

      <div className="mt-5 border-t border-border pt-5">
        <p className="text-xs font-medium text-muted">{t('login.demoAccounts')}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((account) => {
            const selected = username === account.username;
            return (
              <button
                key={account.role}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setUsername(account.username);
                  setPassword(account.password);
                  setErrorMessage(null);
                }}
                className={cn(
                  'flex h-11 items-center justify-center whitespace-nowrap rounded-lg border px-3 text-sm font-medium transition-colors',
                  focusRing,
                  selected ? 'border-primary bg-primary-subtle text-primary' : 'border-border-strong text-fg hover:bg-surface-muted'
                )}
              >
                {t(`role.${account.role}`)}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};
