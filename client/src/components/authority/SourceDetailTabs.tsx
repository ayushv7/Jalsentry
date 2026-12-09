import React from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { WaterSource } from '../../types';
import { humanize, clusterStatusVariant } from '../../lib/status';
import { Badge, Button, Callout, EmptyState, InsetPanel } from '../ui';

const Meta: React.FC<{ label: string; children: React.ReactNode; mono?: boolean }> = ({ label, children, mono }) => (
  <div className="min-w-0">
    <dt className="text-xs font-medium text-muted">{label}</dt>
    <dd className={`mt-1 text-sm text-fg ${mono ? 'font-mono' : ''}`}>{children}</dd>
  </div>
);

interface OverviewProps {
  source: WaterSource;
  qrDataUrl: string;
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
}

export const OverviewTab: React.FC<OverviewProps> = ({ source, qrDataUrl, copied, onCopy, onDownload }) => (
  <div className="flex flex-col gap-5">
    <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
      <dl className="grid grid-cols-2 gap-4 md:col-span-8">
        <Meta label="Source type">{humanize(source.type)}</Meta>
        <Meta label="Installed">{source.installedYear || '—'}</Meta>
        <Meta label="Depth">{source.depthMeters ? `${source.depthMeters} m` : '—'}</Meta>
        <Meta label="Population served">{source.populationServed.toLocaleString()}</Meta>
        <Meta label="Incidents tracked">{source.totalIncidentsCount}</Meta>
        <Meta label="Last inspection">{source.lastTestedDate || 'Not tested yet'}</Meta>
        <div className="col-span-2">
          <Meta label="Address">{source.location.address}</Meta>
        </div>
      </dl>
      <InsetPanel className="flex flex-col items-center gap-3 text-center md:col-span-4">
        <p className="text-xs font-medium text-muted">Placard QR code</p>
        {qrDataUrl ? (
          <img src={qrDataUrl} alt={`QR code for ${source.id}`} className="h-32 w-32 rounded-lg border border-border bg-surface p-1" />
        ) : (
          <div className="h-32 w-32 animate-pulse rounded-lg bg-surface" />
        )}
        <div className="flex w-full gap-2">
          <Button size="sm" className="flex-1" icon={copied ? Check : Copy} onClick={onCopy}>
            {copied ? 'Copied' : 'Copy link'}
          </Button>
          <Button size="sm" className="flex-1" icon={Download} onClick={onDownload}>
            PNG
          </Button>
        </div>
      </InsetPanel>
    </div>

    <section className="border-t border-border pt-5">
      <h3 className="text-sm font-semibold text-fg">Location and jurisdiction</h3>
      <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Meta label="Gram Panchayat">{source.location.gramPanchayat}</Meta>
        <Meta label="Ward">{source.location.ward || '—'}</Meta>
        <Meta label="Block">{source.location.block || '—'}</Meta>
        <Meta label="District, state">
          {source.location.district}, {source.location.state}
        </Meta>
        <div className="col-span-2 sm:col-span-4">
          <Meta label="Coordinates (WGS84)" mono>
            {source.location.latitude.toFixed(5)}°N, {source.location.longitude.toFixed(5)}°E
          </Meta>
        </div>
      </dl>
    </section>

    <section className="border-t border-border pt-5">
      <h3 className="text-sm font-semibold text-fg">Responsible authority</h3>
      <dl className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Meta label="Village water committee">
          {source.responsibleAuthority?.panchayatPaniSamiti || `${source.location.gramPanchayat} Pani Samiti`}
          <span className="block text-xs text-muted">{source.responsibleAuthority?.vwscSecretary || 'VWSC member secretary'}</span>
        </Meta>
        <Meta label="Block engineering">
          {source.responsibleAuthority?.blockEngineer || `AE, PHED ${source.location.block ?? ''}`}
          <span className="block text-xs text-muted">Operation and dosing</span>
        </Meta>
        <Meta label="District mission">
          {source.responsibleAuthority?.districtMission || `EE, DWSM ${source.location.district}`}
          <span className="block font-mono text-xs text-muted">{source.responsibleAuthority?.contactPhone || '+91 141 222 3456'}</span>
        </Meta>
      </dl>
    </section>
  </div>
);

export const FtkTab: React.FC<{ source: WaterSource }> = ({ source }) => {
  const ftk = source.lastFTKResult;
  if (!ftk) {
    return <EmptyState title="No field test on record" description="This source has not been tested with a field test kit yet." />;
  }
  const readings = [
    { label: 'pH (6.5–8.5)', value: ftk.ph, bad: ftk.ph < 6.5 || ftk.ph > 8.5 },
    { label: 'Turbidity (<5 NTU)', value: `${ftk.turbidity} NTU`, bad: ftk.turbidity > 5 },
    { label: 'Residual chlorine', value: `${ftk.residualChlorine} mg/L`, bad: ftk.residualChlorine < 0.2 },
    { label: 'Coliform / H₂S', value: ftk.coliform, bad: ftk.coliform === 'Positive' },
  ];
  const tone = ftk.compliance === 'SAFE' ? 'success' : ftk.compliance === 'ALERT' ? 'warning' : 'danger';
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted">Tested {source.lastTestedDate || 'recently'}</p>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {readings.map((r) => (
          <div key={r.label}>
            <dt className="text-xs font-medium text-muted">{r.label}</dt>
            <dd className={`mt-1 font-mono text-lg font-semibold ${r.bad ? 'text-danger' : 'text-success'}`}>
              {r.value}
              <span className="sr-only">{r.bad ? ' (outside limit)' : ' (within limit)'}</span>
            </dd>
          </div>
        ))}
      </dl>
      <Callout tone={tone} title={`BIS 10500:2012 status: ${ftk.compliance || 'Unverified'}`}>
        {source.status === 'safe' ? 'Compliant for drinking.' : 'Action required before the source is used for drinking.'}
      </Callout>
    </div>
  );
};

export const ComplaintsTab: React.FC<{ source: WaterSource }> = ({ source }) => {
  const reports = source.relatedReports ?? [];
  if (reports.length === 0) {
    return <EmptyState title="No complaints" description="No citizen complaints are logged for this water source." />;
  }
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {reports.map((report) => (
        <li key={report.id} className="py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-primary">{report.id}</span>
              <Badge variant={report.severity === 'critical' ? 'danger' : report.severity === 'high' ? 'warning' : 'neutral'}>
                {humanize(report.severity)}
              </Badge>
              {report.isPotentialDuplicate && <Badge>Possible duplicate</Badge>}
            </div>
            <span className="font-mono text-xs text-muted">{new Date(report.reportedAt).toLocaleDateString()}</span>
          </div>
          <p className="mt-2 text-sm text-fg">{report.description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1">
            {report.issues.map((issue) => (
              <Badge key={issue}>{humanize(issue)}</Badge>
            ))}
            <span className="ml-auto text-xs text-muted">By {report.reporterName}</span>
          </div>
        </li>
      ))}
    </ul>
  );
};

export const HistoryTab: React.FC<{ source: WaterSource }> = ({ source }) => {
  const clusters = source.recentClusters ?? [];
  if (clusters.length === 0) {
    return <EmptyState title="No incident history" description="No incident clusters have been recorded for this source." />;
  }
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {clusters.map((cluster) => (
        <li key={cluster.id} className="py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-primary">{cluster.id}</span>
              <Badge variant={clusterStatusVariant(cluster.status)}>{humanize(cluster.status)}</Badge>
            </div>
            <span className="text-xs text-muted">
              Risk {cluster.riskScore}/100 ({cluster.riskLevel.toLowerCase()})
            </span>
          </div>
          <p className="mt-2 text-sm text-muted">
            Inspector <span className="text-fg">{cluster.assignedWorkerName || 'Not assigned'}</span> · SLA {cluster.slaHours} h
          </p>
          {cluster.resolution && (
            <div className="mt-3 border-l-2 border-success pl-3 text-sm">
              <p className="font-semibold text-success">Remediation certified</p>
              <p className="mt-1 text-fg">{cluster.resolution.actionTaken}</p>
              {cluster.resolution.postRepairFTK && (
                <p className="mt-1 font-mono text-xs text-muted">
                  Post-repair pH {cluster.resolution.postRepairFTK.ph} · {cluster.resolution.postRepairFTK.turbidity} NTU
                </p>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
};
