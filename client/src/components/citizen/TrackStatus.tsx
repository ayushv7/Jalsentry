import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Search } from 'lucide-react';
import type { CitizenReport, IncidentCluster, WaterSource } from '../../types';
import { api } from '../../services/api';
import { useT, type MessageKey } from '../../i18n';
import { cn, focusRing } from '../../lib/cn';
import { formatDateTime } from '../../lib/format';
import { clusterStatusVariant } from '../../lib/status';
import { Badge, Button, Callout, Card, CardHeader, Input } from '../ui';

type TrackedReport = CitizenReport & { cluster?: IncidentCluster; source?: WaterSource };

const DEMO_TICKETS = ['REP-2026-101', 'REP-2026-201', 'REP-2026-301'];

export const TrackStatus: React.FC<{ initialId: string }> = ({ initialId }) => {
  const { t } = useT();
  const [query, setQuery] = useState(initialId);
  const [report, setReport] = useState<TrackedReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const search = async (id: string) => {
    if (!id.trim()) return;
    setIsSearching(true);
    setError(null);
    try {
      setReport(await api.getReportById(id.trim()));
    } catch (err: any) {
      setReport(null);
      setError(err.message || t('citizen.track.notFound'));
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    search(initialId);
  }, [initialId]);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader title={t('citizen.track.title')} description={t('citizen.track.description')} size="section" />
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            search(query);
          }}
        >
          <Input
            fieldSize="lg"
            mono
            aria-label={t('citizen.track.inputLabel')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="REP-2026-101"
          />
          <Button type="submit" size="lg" variant="primary" icon={Search} disabled={isSearching}>
            {isSearching ? t('citizen.track.searching') : t('citizen.track.submit')}
          </Button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>{t('citizen.track.demo')}</span>
          {DEMO_TICKETS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setQuery(id);
                search(id);
              }}
              className={cn('min-h-11 rounded-md px-2 font-mono text-sm font-semibold text-primary hover:underline', focusRing)}
            >
              {id}
            </button>
          ))}
        </div>
      </Card>

      {error && (
        <Callout tone="danger" icon={AlertCircle}>
          {error}
        </Callout>
      )}

      {report && <TrackResult report={report} />}
    </div>
  );
};

const TrackResult: React.FC<{ report: TrackedReport }> = ({ report }) => {
  const { t } = useT();
  const resolution = report.cluster?.resolution;
  const closed = report.status === 'verified_closed';
  const repairedOrClosed = report.status === 'repaired' || closed;

  const steps: { title: MessageKey; desc: string; done: boolean }[] = [
    {
      title: 'citizen.track.s1',
      desc: t('citizen.track.s1d', { issues: report.issues.map((i) => t(`issue.${i}.title`)).join(', ') }),
      done: true,
    },
    {
      title: 'citizen.track.s2',
      desc: t('citizen.track.s2d', { source: report.sourceId || '—', distance: report.matchedDistanceMeters ?? 12 }),
      done: true,
    },
    { title: 'citizen.track.s3', desc: report.photoUrl ? t('citizen.track.s3d') : t('citizen.track.s3dGps'), done: true },
    {
      title: 'citizen.track.s4',
      desc: t('citizen.track.s4d', { count: report.cluster?.reportsCount ?? 1 }),
      done: !!report.clusterId,
    },
    {
      title: 'citizen.track.s5',
      desc: t('citizen.track.s5d', { score: report.cluster?.riskScore ?? '—', hours: report.cluster?.slaHours ?? '—' }),
      done: !!report.clusterId,
    },
    {
      title: 'citizen.track.s6',
      desc: report.assignedWorkerName ? t('citizen.track.s6d', { name: report.assignedWorkerName }) : t('citizen.track.s6dWait'),
      done: ['assigned', 'investigating', 'repaired', 'verified_closed'].includes(report.status),
    },
    {
      title: 'citizen.track.s7',
      desc: resolution
        ? t('citizen.track.s7d', {
            ph: resolution.initialFTK.ph,
            turbidity: resolution.initialFTK.turbidity,
            coliform: resolution.initialFTK.coliformH2S,
          })
        : t('citizen.track.s7dWait'),
      done: repairedOrClosed,
    },
    {
      title: 'citizen.track.s8',
      desc: resolution
        ? t('citizen.track.s8d', { chlorine: resolution.postRepairFTK?.residualChlorine ?? '—' })
        : t('citizen.track.s8dWait'),
      done: repairedOrClosed,
    },
    { title: 'citizen.track.s9', desc: closed ? t('citizen.track.s9d') : t('citizen.track.s9dWait'), done: closed },
  ];

  return (
    <Card className="animate-fade-in">
      <CardHeader
        size="section"
        eyebrow={
          <>
            <span className="font-mono text-sm font-semibold text-primary">{report.id}</span>
            {report.cluster && <Badge variant={clusterStatusVariant(report.cluster.status)}>{t(`status.${report.cluster.status}`)}</Badge>}
          </>
        }
        title={report.source?.name || report.sourceId || '—'}
        description={t('citizen.track.reported', { date: formatDateTime(report.reportedAt), name: report.reporterName })}
      />
      <h3 className="mt-5 border-t border-border pt-5 text-base font-semibold text-fg">{t('citizen.track.journey')}</h3>
      <ol className="mt-4">
        {steps.map((step, idx) => (
          <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
            {idx < steps.length - 1 && (
              <span aria-hidden="true" className={cn('absolute left-4 top-8 h-full w-0.5 -translate-x-1/2', step.done ? 'bg-success' : 'bg-border')} />
            )}
            <span
              className={cn(
                'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                step.done ? 'bg-success text-on-accent' : 'border-2 border-border-strong bg-surface text-muted'
              )}
              aria-hidden="true"
            >
              {step.done ? <Check className="h-4 w-4" /> : idx + 1}
            </span>
            <div className="min-w-0 pt-1">
              <p className={cn('font-semibold', step.done ? 'text-fg' : 'text-muted')}>
                {t(step.title)}
                <span className="sr-only"> — {step.done ? t('citizen.track.done') : t('citizen.track.pending')}</span>
              </p>
              <p className="mt-1 text-sm text-muted">{step.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
};
