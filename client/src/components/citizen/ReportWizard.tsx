import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import type { CitizenReport, IncidentCluster, WaterSource } from '../../types';
import { api } from '../../services/api';
import { useT } from '../../i18n';
import { Button, Card } from '../ui';
import { useToast } from '../Toast';
import { QrScannerModal } from './QrScannerModal';
import { StepEvidence } from './StepEvidence';
import { StepIssues } from './StepIssues';
import { StepSource } from './StepSource';
import { Stepper } from './Stepper';
import type { ReportDraft } from './useReportDraft';

export type SubmitResult = { report?: CitizenReport; cluster?: IncidentCluster; isOfflineQueued?: boolean };

interface ReportWizardProps {
  draft: ReportDraft;
  sources: WaterSource[];
  isOffline: boolean;
  onReportSubmitted: (result: SubmitResult) => void;
  onTrack: (reportId: string) => void;
}

export const ReportWizard: React.FC<ReportWizardProps> = ({ draft, sources, isOffline, onReportSubmitted, onTrack }) => {
  const { t } = useT();
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.issues.length === 0) return;
    setIsSubmitting(true);
    try {
      const submitted = await api.submitReport(
        {
          sourceId: draft.sourceId ? draft.sourceId.trim().toUpperCase() : undefined,
          reporterName: draft.reporterName || 'Concerned Citizen',
          reporterPhone: draft.reporterPhone || undefined,
          issues: draft.issues,
          severity: draft.severity,
          description: draft.description || 'Citizen reported water quality irregularity.',
          photoUrl: draft.photoUrl,
          location: { latitude: draft.lat, longitude: draft.lng, address: draft.address, accuracyMeters: 8 },
        },
        isOffline
      );
      if (submitted.report) {
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.65 }, disableForReducedMotion: true });
        toast.success(t('citizen.toast.filed', { id: submitted.report.id }), t('citizen.toast.filedTitle'));
      } else if (submitted.isOfflineQueued) {
        toast.info(t('citizen.toast.queued'), t('citizen.toast.queuedTitle'));
      }
      setResult(submitted);
      onReportSubmitted(submitted);
    } catch (err: any) {
      toast.error(err.message || t('citizen.toast.failed'), t('citizen.toast.failedTitle'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (result) {
    const queued = !!result.isOfflineQueued;
    return (
      <Card className="flex flex-col items-center gap-4 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success-subtle text-success" aria-hidden="true">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <h2 className="text-2xl font-semibold text-fg">{queued ? t('citizen.done.queuedTitle') : t('citizen.done.title')}</h2>
        <p className="max-w-lg text-base text-muted">{queued ? t('citizen.done.queuedBody') : t('citizen.done.body')}</p>
        {!queued && result.report && (
          <dl className="grid w-full max-w-md grid-cols-2 gap-4 border-y border-border py-4 text-left">
            <div>
              <dt className="text-sm text-muted">{t('citizen.done.ticket')}</dt>
              <dd className="font-mono font-semibold text-primary">{result.report.id}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('citizen.done.cluster')}</dt>
              <dd className="font-mono font-semibold text-fg">{result.cluster?.id}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('citizen.done.risk')}</dt>
              <dd className="font-mono font-semibold text-fg">{result.cluster?.riskScore}/100</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('citizen.done.sla')}</dt>
              <dd className="font-mono font-semibold text-fg">{t('citizen.done.hours', { hours: result.cluster?.slaHours })}</dd>
            </div>
          </dl>
        )}
        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
          <Button
            size="lg"
            onClick={() => {
              setResult(null);
              draft.resetAfterSubmit();
            }}
          >
            {t('citizen.done.another')}
          </Button>
          {!queued && result.report && (
            <Button size="lg" variant="primary" iconRight={ChevronRight} onClick={() => onTrack(result.report!.id)}>
              {t('citizen.done.track')}
            </Button>
          )}
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Stepper
        label={t('citizen.steps.label')}
        steps={[t('citizen.steps.source'), t('citizen.steps.issue'), t('citizen.steps.evidence')]}
        current={draft.step}
        onSelect={(n) => draft.setStep(n as 1 | 2 | 3)}
      />
      <Card>
        {draft.step === 1 && <StepSource draft={draft} sources={sources} onOpenScanner={() => setScannerOpen(true)} />}
        {draft.step === 2 && <StepIssues draft={draft} />}
        {draft.step === 3 && <StepEvidence draft={draft} isOffline={isOffline} isSubmitting={isSubmitting} />}
      </Card>
      <QrScannerModal
        open={scannerOpen}
        sources={sources}
        onClose={() => setScannerOpen(false)}
        onScan={(s) => {
          draft.selectSource(s);
          setScannerOpen(false);
        }}
      />
    </form>
  );
};
