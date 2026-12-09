import React, { useState } from 'react';
import { ChevronLeft, Mic, Send, Upload, Volume2 } from 'lucide-react';
import { useT } from '../../i18n';
import { cn, focusRing } from '../../lib/cn';
import { Button, CardHeader, Field, Input, Textarea } from '../ui';
import { PRESET_PHOTOS, type ReportDraft } from './useReportDraft';

interface StepEvidenceProps {
  draft: ReportDraft;
  isOffline: boolean;
  isSubmitting: boolean;
}

export const StepEvidence: React.FC<StepEvidenceProps> = ({ draft, isOffline, isSubmitting }) => {
  const { t } = useT();
  const [isRecording, setIsRecording] = useState(false);

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      draft.setHasVoiceMemo(true);
      if (!draft.description) draft.setDescription(t('citizen.evidence.voiceTranscript'));
      return;
    }
    setIsRecording(true);
    setTimeout(() => {
      setIsRecording(false);
      draft.setHasVoiceMemo(true);
    }, 3500);
  };

  const voiceTitle = isRecording
    ? t('citizen.evidence.recording')
    : draft.hasVoiceMemo
    ? t('citizen.evidence.voiceAttached')
    : t('citizen.evidence.voiceTitle');

  return (
    <div className="flex flex-col gap-5">
      <CardHeader title={t('citizen.evidence.title')} description={t('citizen.evidence.description')} size="section" />

      <fieldset>
        <legend className="text-sm font-medium text-muted">{t('citizen.evidence.photo')}</legend>
        <div className="mt-2 grid grid-cols-3 gap-3">
          {PRESET_PHOTOS.map((p) => {
            const selected = draft.photoUrl === p.url;
            return (
              <button
                key={p.url}
                type="button"
                aria-pressed={selected}
                aria-label={t(p.key)}
                onClick={() => draft.setPhotoUrl(p.url)}
                className={cn(
                  'relative aspect-video overflow-hidden rounded-lg',
                  focusRing,
                  selected ? 'ring-2 ring-primary ring-offset-2' : 'opacity-90 hover:opacity-100'
                )}
              >
                <img src={p.url} alt="" className="h-full w-full object-cover" />
              </button>
            );
          })}
        </div>
        <Field label={t('citizen.evidence.photoUrl')} className="mt-3">
          <Input fieldSize="lg" mono value={draft.photoUrl} onChange={(e) => draft.setPhotoUrl(e.target.value)} />
        </Field>
      </fieldset>

      <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
              isRecording ? 'animate-pulse bg-danger text-on-accent' : draft.hasVoiceMemo ? 'bg-success-subtle text-success' : 'bg-primary-subtle text-primary'
            )}
            aria-hidden="true"
          >
            {draft.hasVoiceMemo && !isRecording ? <Volume2 className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </span>
          <div>
            <p className="font-semibold text-fg" aria-live="polite">
              {voiceTitle}
            </p>
            <p className="text-sm text-muted">{t('citizen.evidence.voiceHint')}</p>
          </div>
        </div>
        <Button size="lg" variant={isRecording ? 'danger' : 'secondary'} icon={Mic} onClick={toggleRecording} className="w-full sm:w-auto">
          {isRecording ? t('citizen.evidence.stop') : draft.hasVoiceMemo ? t('citizen.evidence.rerecord') : t('citizen.evidence.record')}
        </Button>
      </div>

      <Field label={t('citizen.evidence.details')} className="border-t border-border pt-5">
        <Textarea
          fieldSize="lg"
          rows={3}
          value={draft.description}
          onChange={(e) => draft.setDescription(e.target.value)}
          placeholder={t('citizen.evidence.detailsPlaceholder')}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t('citizen.evidence.name')}>
          <Input fieldSize="lg" autoComplete="name" value={draft.reporterName} onChange={(e) => draft.setReporterName(e.target.value)} />
        </Field>
        <Field label={t('citizen.evidence.phone')} hint={t('citizen.evidence.phoneHint')}>
          <Input
            fieldSize="lg"
            type="tel"
            mono
            autoComplete="tel"
            value={draft.reporterPhone}
            onChange={(e) => draft.setReporterPhone(e.target.value)}
            placeholder="+91 98765 43210"
          />
        </Field>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-between">
        <Button size="lg" variant="ghost" icon={ChevronLeft} onClick={() => draft.setStep(2)}>
          {t('citizen.back')}
        </Button>
        <Button type="submit" size="lg" variant="primary" icon={isOffline ? Upload : Send} disabled={isSubmitting}>
          {isSubmitting ? t('citizen.submitting') : isOffline ? t('citizen.saveOffline') : t('citizen.submit')}
        </Button>
      </div>
    </div>
  );
};
