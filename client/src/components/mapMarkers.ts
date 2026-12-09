import L from 'leaflet';
import type { CitizenReport, EquipmentResource, FieldWorker, IncidentCluster, WaterSource } from '../types';
import { humanize, riskColorVar, riskLabel, sourceStatusColorVar } from '../lib/status';

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const DROP_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>';
const USER_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
const WRENCH_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';

function pin(size: number, color: string, content: string, shape: 'round' | 'square', selected: boolean): L.DivIcon {
  const radius = shape === 'round' ? '9999px' : '6px';
  const ring = selected ? 'box-shadow:0 0 0 3px var(--color-primary);' : '';
  return L.divIcon({
    html: `<div class="map-pin" style="width:${size}px;height:${size}px;border-radius:${radius};background:${color};${ring}">${content}</div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function badge(text: string, color: string): string {
  return `<span style="color:${color}" class="whitespace-nowrap text-xs font-semibold">${esc(text)}</span>`;
}

function header(id: string, right: string): string {
  return `<div class="mb-1 flex items-center justify-between gap-3"><span class="font-mono text-xs font-semibold text-primary">${esc(id)}</span>${right}</div>`;
}

function popupButton(action: string, idAttr: string, id: string, label: string): string {
  return `<button type="button" data-action="${action}" ${idAttr}="${esc(id)}" class="mt-3 inline-flex h-8 w-full items-center justify-center rounded-lg bg-primary px-3 text-xs font-semibold text-on-accent hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">${esc(label)}</button>`;
}

export function clusterMarker(cluster: IncidentCluster, selected: boolean): { icon: L.DivIcon; popup: string; color: string } {
  const closed = cluster.status === 'verified_closed';
  const color = closed ? 'var(--color-success)' : riskColorVar(cluster.riskLevel);
  const content = `<span class="font-mono text-xs font-semibold">${cluster.reportsCount}</span>`;
  const popup = `<div class="w-56 text-fg">
    ${header(cluster.id, badge(`${riskLabel(cluster.riskLevel)} · ${cluster.riskScore}`, color))}
    <p class="text-sm font-semibold">${esc(cluster.sourceName)}</p>
    <dl class="mt-2 border-t border-border pt-2 text-xs text-muted">
      <div>Assigned: <span class="text-fg">${esc(cluster.assignedWorkerName || 'Unassigned')}</span></div>
      <div>Status: <span class="text-fg">${esc(humanize(cluster.status))}</span></div>
      <div>Target SLA: <span class="text-fg">${cluster.slaHours} h</span></div>
    </dl>
    ${popupButton('inspect-cluster', 'data-cluster-id', cluster.id, 'Inspect incident')}
  </div>`;
  return { icon: pin(28, color, content, 'round', selected), popup, color };
}

export function sourceMarker(source: WaterSource, selected: boolean): { icon: L.DivIcon; popup: string } {
  const color = sourceStatusColorVar(source.status);
  const ftk = source.lastFTKResult;
  const ftkSummary = ftk
    ? `pH ${ftk.ph} · ${ftk.turbidity} NTU · Cl ${ftk.residualChlorine} mg/L`
    : 'Pending lab test';
  const popup = `<div class="w-56 text-fg">
    ${header(source.id, badge(humanize(source.status), color))}
    <p class="text-sm font-semibold">${esc(source.name)}</p>
    <p class="mt-1 text-xs text-muted">${esc(source.location.address)}</p>
    <dl class="mt-2 border-t border-border pt-2 text-xs text-muted">
      <div>${esc(humanize(source.type))} · serves ${source.populationServed.toLocaleString()}</div>
      <div class="font-mono">${esc(ftkSummary)}</div>
      <div class="font-mono">${source.location.latitude.toFixed(4)}°N, ${source.location.longitude.toFixed(4)}°E</div>
    </dl>
    ${popupButton('inspect-source', 'data-source-id', source.id, 'View source record')}
  </div>`;
  return { icon: pin(24, color, DROP_SVG, 'round', selected), popup };
}

export function reportMarker(report: CitizenReport, selected: boolean): { icon: L.DivIcon; popup: string } {
  let color = 'var(--color-text-muted)';
  let statusText = 'Unverified';
  if (report.status === 'verified_closed' || report.status === 'repaired') {
    color = 'var(--color-success)';
    statusText = 'Resolved';
  } else if (report.status === 'investigating') {
    color = 'var(--color-primary)';
    statusText = 'Inspection in progress';
  } else if (report.status === 'assigned' || report.status === 'prioritized') {
    color = 'var(--color-warning)';
    statusText = 'Awaiting inspection';
  }
  const popup = `<div class="w-52 text-fg">
    ${header(report.id, badge(statusText, color))}
    <p class="text-sm font-semibold">${esc(report.description)}</p>
    <dl class="mt-2 border-t border-border pt-2 text-xs text-muted">
      <div>Reporter: <span class="text-fg">${esc(report.reporterName)}</span></div>
      <div>Source: <span class="font-mono text-fg">${esc(report.sourceId || 'Unregistered point')}</span></div>
      <div>${new Date(report.reportedAt).toLocaleDateString()}</div>
      ${report.isPotentialDuplicate ? '<div class="font-semibold text-warning">Possible duplicate</div>' : ''}
    </dl>
  </div>`;
  return { icon: pin(16, color, '', 'round', selected), popup };
}

export function workerMarker(worker: FieldWorker, selected: boolean): { icon: L.DivIcon; popup: string } {
  const available = worker.activeTasksCount === 0;
  const color = available ? 'var(--color-primary)' : 'var(--color-warning)';
  const popup = `<div class="w-52 text-fg">
    ${header(worker.id, badge(humanize(worker.status), color))}
    <p class="text-sm font-semibold">${esc(worker.name)}</p>
    <p class="text-xs text-muted">${esc(worker.role)}</p>
    <dl class="mt-2 border-t border-border pt-2 text-xs text-muted">
      <div>Phone: <span class="font-mono text-fg">${esc(worker.phone)}</span></div>
      <div>Active tasks: <span class="text-fg">${worker.activeTasksCount}</span> (${worker.resolvedTasksCount} done)</div>
      <div>Base: ${esc(worker.panchayat)}</div>
    </dl>
  </div>`;
  return { icon: pin(24, color, USER_SVG, 'square', selected), popup };
}

export function resourceMarker(resource: EquipmentResource): { icon: L.DivIcon; popup: string } {
  const available = resource.status === 'available';
  const color = available ? 'var(--color-success)' : 'var(--color-text-muted)';
  const popup = `<div class="w-52 text-fg">
    ${header(resource.id, badge(humanize(resource.status), color))}
    <p class="text-sm font-semibold">${esc(resource.name)}</p>
    <p class="mt-1 text-xs text-muted">Depot: ${esc(resource.location.depotName)}</p>
  </div>`;
  return { icon: pin(20, color, WRENCH_SVG, 'square', false), popup };
}
