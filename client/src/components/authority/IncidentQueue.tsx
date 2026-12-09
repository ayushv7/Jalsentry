import React from 'react';
import { AlertTriangle, ClipboardList } from 'lucide-react';
import type { IncidentCluster } from '../../types';
import { cn, focusRing } from '../../lib/cn';
import { formatDuration, slaRemaining } from '../../lib/format';
import { humanize, riskLabel, riskVariant } from '../../lib/status';
import { Badge, Button, EmptyState } from '../ui';

interface IncidentQueueProps {
  clusters: IncidentCluster[];
  selectedClusterId?: string;
  onSelect: (cluster: IncidentCluster) => void;
  onInspect: (cluster: IncidentCluster) => void;
  onDispatch: (cluster: IncidentCluster) => void;
  onCertify: (cluster: IncidentCluster) => void;
}

export const IncidentQueue: React.FC<IncidentQueueProps> = ({
  clusters,
  selectedClusterId,
  onSelect,
  onInspect,
  onDispatch,
  onCertify,
}) => {
  if (clusters.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No incidents match these filters"
        description="Clear a filter or widen the date range to see more incidents."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {clusters.map((cluster) => {
        const selected = selectedClusterId === cluster.id;
        const closed = cluster.status === 'verified_closed';
        const slaActive = !closed && cluster.status !== 'repaired';
        const sla = slaRemaining(cluster.slaDeadline);
        return (
          <li
            key={cluster.id}
            className={cn(
              'relative rounded-xl bg-surface p-4 transition-colors',
              selected ? 'border-2 border-primary' : 'border border-border hover:bg-page'
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(cluster)}
              aria-pressed={selected}
              aria-label={`Show ${cluster.id} on the map`}
              className={cn('absolute inset-0 rounded-xl', focusRing)}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-primary">{cluster.id}</span>
              <Badge variant={riskVariant(cluster.riskLevel)}>
                {riskLabel(cluster.riskLevel)} · {cluster.riskScore}
              </Badge>
            </div>
            <h3 className="mt-1 truncate text-sm font-semibold text-fg">{cluster.sourceName}</h3>
            <p className="mt-1 text-xs text-muted">
              {cluster.reportsCount} complaints · {humanize(cluster.status)} ·{' '}
              {slaActive ? (
                <span className={sla.overdue ? 'font-semibold text-danger' : undefined}>
                  {sla.overdue ? `${formatDuration(sla.hours)} overdue` : `SLA in ${formatDuration(sla.hours)}`}
                </span>
              ) : (
                `SLA target ${cluster.slaHours} h`
              )}
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {cluster.issuesSummary.slice(0, 3).map((issue) => (
                <Badge key={issue}>{humanize(issue)}</Badge>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
              <span className="min-w-0 truncate text-xs">
                {cluster.assignedWorkerName ? (
                  <span className="font-medium text-fg">{cluster.assignedWorkerName}</span>
                ) : (
                  <Badge variant="warning" icon={AlertTriangle}>
                    Unassigned
                  </Badge>
                )}
              </span>
              <div className="relative z-10 flex items-center gap-1">
                <Button size="sm" variant="ghost" onClick={() => onInspect(cluster)}>
                  Inspect
                </Button>
                {!cluster.assignedWorkerId && !closed && (
                  <Button size="sm" variant="primary" onClick={() => onDispatch(cluster)}>
                    Dispatch
                  </Button>
                )}
                {cluster.status === 'repaired' && (
                  <Button size="sm" variant="primary" onClick={() => onCertify(cluster)}>
                    Certify
                  </Button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
};
