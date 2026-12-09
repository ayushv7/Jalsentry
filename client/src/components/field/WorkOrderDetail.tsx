import React, { useState } from 'react';
import { CheckCircle2, MapPin, Navigation, PackageCheck } from 'lucide-react';
import type { FieldWorker, IncidentCluster, WaterSource } from '../../types';
import { useT } from '../../i18n';
import { clusterStatusVariant, humanize, riskVariant } from '../../lib/status';
import { Badge, Button, Callout, Card, CardHeader, Divider, EmptyState, SegmentedControl } from '../ui';
import { FtkBench } from './FtkBench';
import { RemediationStep } from './RemediationStep';
import type { FieldResolution } from './useFieldResolution';

interface WorkOrderDetailProps {
  cluster: IncidentCluster;
  source?: WaterSource;
  worker: FieldWorker;
  form: FieldResolution;
}

export const WorkOrderDetail: React.FC<WorkOrderDetailProps> = ({ cluster, source, worker, form }) => {
  const { t } = useT();
  const [step, setStep] = useState<'ftk' | 'remedy'>('ftk');

  return (
    <Card>
      <CardHeader
        as="h2"
        size="section"
        eyebrow={
          <span className="font-mono text-xs text-muted">
            <span className="font-semibold text-primary">{cluster.id}</span> · {cluster.sourceId}
          </span>
        }
        title={cluster.sourceName}
        description={
          <span className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            {source?.location.address || t('field.detail.noAddress')}
          </span>
        }
        actions={
          <>
            <Badge variant={clusterStatusVariant(cluster.status)}>{t(`status.${cluster.status}`)}</Badge>
            <Badge variant={riskVariant(cluster.riskLevel)}>{t('field.detail.risk', { score: cluster.riskScore })}</Badge>
          </>
        }
      />

      {cluster.status === 'assigned' && (
        <Callout
          className="mt-5"
          icon={PackageCheck}
          title={t('field.next.assignedTitle')}
          action={
            <Button variant="primary" disabled={form.busy === 'ack'} onClick={() => form.acknowledge(cluster, worker)} className="w-full sm:w-auto">
              {form.busy === 'ack' ? t('field.next.acknowledging') : t('field.next.acknowledge')}
            </Button>
          }
        >
          {t('field.next.assignedBody')}
        </Callout>
      )}
      {cluster.status === 'acknowledged' && (
        <Callout
          className="mt-5"
          icon={Navigation}
          title={t('field.next.transitTitle')}
          action={
            <Button variant="primary" disabled={form.busy === 'start'} onClick={() => form.startProgress(cluster, worker)} className="w-full sm:w-auto">
              {form.busy === 'start' ? t('field.next.arriving') : t('field.next.arrive')}
            </Button>
          }
        >
          {t('field.next.transitBody')}
        </Callout>
      )}
      {cluster.status === 'repaired' && (
        <Callout className="mt-5" tone="success" icon={CheckCircle2} title={t('field.next.repairedTitle')}>
          {t('field.next.repairedBody')}
        </Callout>
      )}

      <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-xs font-medium text-muted">{t('field.detail.issue')}</dt>
          <dd className="mt-1 text-sm font-medium text-fg">
            {cluster.issuesSummary.length ? cluster.issuesSummary.map((i) => t(`issue.${i}.title`)).join(', ') : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted">{t('field.detail.sourceType')}</dt>
          <dd className="mt-1 text-sm font-medium text-fg">{source ? humanize(source.type) : '—'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted">{t('field.detail.population')}</dt>
          <dd className="mt-1 font-mono text-sm font-medium text-fg">{source?.populationServed ?? '—'}</dd>
        </div>
      </dl>

      <Divider />

      {form.submitted ? (
        <EmptyState
          icon={CheckCircle2}
          title={t('field.done.title')}
          description={t('field.done.description')}
          action={<Button onClick={() => form.setSubmitted(false)}>{t('field.done.edit')}</Button>}
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            form.submit(cluster, worker);
          }}
          className="flex flex-col gap-5"
        >
          <SegmentedControl
            fullWidth
            label={t('field.steps.label')}
            value={step}
            onChange={setStep}
            options={[
              { value: 'ftk', label: t('field.steps.ftk') },
              { value: 'remedy', label: t('field.steps.remedy') },
            ]}
          />
          {step === 'ftk' ? <FtkBench form={form} onNext={() => setStep('remedy')} /> : <RemediationStep form={form} onBack={() => setStep('ftk')} />}
        </form>
      )}
    </Card>
  );
};
