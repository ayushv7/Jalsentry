import type { BadgeVariant } from '../components/ui/Badge';
import type { ClusterStatus, IncidentCluster, SourceStatus } from '../types';

export type RiskLevel = IncidentCluster['riskLevel'];

const riskVariantMap: Record<RiskLevel, BadgeVariant> = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

export function riskVariant(level: RiskLevel): BadgeVariant {
  return riskVariantMap[level] ?? 'neutral';
}

export function riskColorVar(level: RiskLevel): string {
  return `var(--color-risk-${level.toLowerCase()})`;
}

export function riskLabel(level: RiskLevel): string {
  return level.charAt(0) + level.slice(1).toLowerCase();
}

export function humanize(value: string): string {
  const text = value.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const sourceVariantMap: Record<SourceStatus, BadgeVariant> = {
  safe: 'success',
  under_inspection: 'warning',
  contaminated: 'danger',
  maintenance: 'neutral',
  decommissioned: 'neutral',
};

export function sourceStatusVariant(status: SourceStatus): BadgeVariant {
  return sourceVariantMap[status] ?? 'neutral';
}

export function sourceStatusColorVar(status: SourceStatus): string {
  if (status === 'safe') return 'var(--color-success)';
  if (status === 'contaminated') return 'var(--color-danger)';
  if (status === 'under_inspection') return 'var(--color-warning)';
  return 'var(--color-text-muted)';
}

const clusterVariantMap: Record<ClusterStatus, BadgeVariant> = {
  active: 'warning',
  pending: 'warning',
  assigned: 'warning',
  acknowledged: 'primary',
  in_progress: 'primary',
  repaired: 'primary',
  verified_closed: 'success',
  cancelled: 'neutral',
};

export function clusterStatusVariant(status: ClusterStatus): BadgeVariant {
  return clusterVariantMap[status] ?? 'neutral';
}
