import React from 'react';
import { Clock, Inbox, MapPin } from 'lucide-react';
import type { IncidentCluster } from '../../types';
import { useT } from '../../i18n';
import { cn, focusRing } from '../../lib/cn';
import { formatDuration, slaRemaining } from '../../lib/format';
import { clusterStatusVariant, riskVariant } from '../../lib/status';
import { Badge, EmptyState } from '../ui';

interface WorkOrderListProps {
  tasks: IncidentCluster[];
  selectedId?: string;
  currentWorkerId: string;
  onSelect: (id: string) => void;
}

const SlaLabel: React.FC<{ cluster: IncidentCluster; lang: 'en' | 'hi' }> = ({ cluster, lang }) => {
  const { t } = useT();
  const active = cluster.status !== 'verified_closed' && cluster.status !== 'repaired';
  const sla = slaRemaining(cluster.slaDeadline);
  const text = !active
    ? t('field.list.sla', { hours: cluster.slaHours })
    : sla.overdue
    ? t('field.list.overdue', { time: formatDuration(sla.hours, lang) })
    : t('field.list.slaIn', { time: formatDuration(sla.hours, lang) });
  return (
    <span className={cn('flex items-center gap-2 text-xs', active && sla.overdue ? 'font-semibold text-danger' : 'text-muted')}>
      <Clock className="h-3 w-3" aria-hidden="true" />
      {text}
    </span>
  );
};

export const WorkOrderList: React.FC<WorkOrderListProps> = ({ tasks, selectedId, currentWorkerId, onSelect }) => {
  const { t, lang } = useT();

  if (tasks.length === 0) {
    return <EmptyState icon={Inbox} title={t('field.list.emptyTitle')} description={t('field.list.emptyDescription')} />;
  }

  return (
    <ul className="flex flex-col gap-3 p-1 lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto">
      {tasks.map((cluster) => {
        const selected = cluster.id === selectedId;
        return (
          <li key={cluster.id}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(cluster.id)}
              className={cn(
                'w-full rounded-xl bg-surface p-4 text-left transition-colors',
                focusRing,
                selected ? 'border-2 border-primary' : 'border border-border hover:bg-page'
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">{cluster.id}</span>
                  {cluster.assignedWorkerId === currentWorkerId && <Badge variant="primary">{t('field.list.yours')}</Badge>}
                </span>
                <Badge variant={riskVariant(cluster.riskLevel)}>
                  {t(`risk.${cluster.riskLevel}`)} · {cluster.riskScore}
                </Badge>
              </span>
              <span className="mt-2 block truncate text-sm font-semibold text-fg">{cluster.sourceName}</span>
              <span className="mt-1 flex items-center gap-2 text-xs text-muted">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                {t('field.list.complaints', { count: cluster.reportsCount })}
              </span>
              <span className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                <SlaLabel cluster={cluster} lang={lang} />
                <Badge variant={clusterStatusVariant(cluster.status)}>{t(`status.${cluster.status}`)}</Badge>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
};
