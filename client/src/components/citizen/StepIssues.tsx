import React from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useT } from '../../i18n';
import { cn, focusRing } from '../../lib/cn';
import { Badge, Button, CardHeader } from '../ui';
import { ISSUES, type ReportDraft, type Severity } from './useReportDraft';

const SEVERITIES: Severity[] = ['low', 'medium', 'high', 'critical'];

export const StepIssues: React.FC<{ draft: ReportDraft }> = ({ draft }) => {
  const { t } = useT();

  return (
    <div className="flex flex-col gap-5">
      <CardHeader title={t('citizen.issues.title')} description={t('citizen.issues.description')} size="section" />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ISSUES.map((issue) => {
          const checked = draft.issues.includes(issue.id);
          return (
            <button
              key={issue.id}
              type="button"
              aria-pressed={checked}
              onClick={() => draft.toggleIssue(issue.id)}
              className={cn(
                'flex items-start gap-3 rounded-lg p-4 text-left transition-colors',
                focusRing,
                checked
                  ? issue.urgent
                    ? 'border-2 border-danger bg-danger-subtle'
                    : 'border-2 border-primary bg-primary-subtle'
                  : 'border border-border-strong hover:bg-surface-muted'
              )}
            >
              <span className="text-xl leading-none" aria-hidden="true">
                {issue.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-fg">{t(`issue.${issue.id}.title`)}</span>
                  {issue.urgent && <Badge variant="danger">{t('citizen.issues.urgent')}</Badge>}
                </span>
                <span className="mt-1 block text-sm text-muted">{t(`issue.${issue.id}.desc`)}</span>
              </span>
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                  checked ? (issue.urgent ? 'bg-danger text-on-accent' : 'bg-primary text-on-accent') : 'border-2 border-border-strong'
                )}
                aria-hidden="true"
              >
                {checked && <Check className="h-3 w-3" />}
              </span>
            </button>
          );
        })}
      </div>

      <fieldset className="border-t border-border pt-5">
        <legend className="sr-only">{t('citizen.issues.severity')}</legend>
        <p className="mb-2 text-sm font-medium text-muted" aria-hidden="true">
          {t('citizen.issues.severity')}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SEVERITIES.map((s) => {
            const selected = draft.severity === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={selected}
                onClick={() => draft.setSeverity(s)}
                className={cn(
                  'h-11 whitespace-nowrap rounded-lg px-3 text-base font-medium transition-colors',
                  focusRing,
                  selected ? 'bg-primary text-on-accent' : 'border border-border-strong text-fg hover:bg-surface-muted'
                )}
              >
                {t(`severity.${s}`)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-between">
        <Button size="lg" variant="ghost" icon={ChevronLeft} onClick={() => draft.setStep(1)}>
          {t('citizen.back')}
        </Button>
        <Button size="lg" variant="primary" iconRight={ChevronRight} onClick={() => draft.setStep(3)}>
          {t('citizen.next')}
        </Button>
      </div>
    </div>
  );
};
