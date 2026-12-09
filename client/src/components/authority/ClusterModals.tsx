import React from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import type { IncidentCluster } from '../../types';
import { formatDateTime } from '../../lib/format';
import { humanize, riskLabel, riskVariant } from '../../lib/status';
import { Badge, Button, InsetPanel, Modal } from '../ui';

interface InspectModalProps {
  cluster: IncidentCluster | null;
  onClose: () => void;
  onDispatch: (cluster: IncidentCluster) => void;
}

export const InspectModal: React.FC<InspectModalProps> = ({ cluster, onClose, onDispatch }) => (
  <Modal
    open={!!cluster}
    onClose={onClose}
    size="lg"
    eyebrow={
      cluster && (
        <>
          <span className="font-mono text-xs font-semibold text-primary">{cluster.id}</span>
          <Badge variant={riskVariant(cluster.riskLevel)}>
            {riskLabel(cluster.riskLevel)} · {cluster.riskScore}/100
          </Badge>
          <Badge>{humanize(cluster.status)}</Badge>
        </>
      )
    }
    title={cluster?.sourceName ?? ''}
    footer={
      cluster && (
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {!cluster.assignedWorkerId && cluster.status !== 'verified_closed' && (
            <Button variant="primary" onClick={() => onDispatch(cluster)}>
              Dispatch personnel
            </Button>
          )}
        </>
      )
    }
  >
    {cluster && (
      <div className="flex flex-col gap-5">
        {cluster.severityFactors && (
          <InsetPanel>
            <p className="text-sm font-semibold text-fg">Why this score</p>
            <p className="mt-1 text-sm text-muted">{cluster.severityFactors.explanation}</p>
          </InsetPanel>
        )}
        <section>
          <h3 className="text-sm font-semibold text-fg">Audit trail ({cluster.auditTrail.length} steps)</h3>
          <ol className="mt-3 flex flex-col divide-y divide-border border-y border-border">
            {cluster.auditTrail.map((step) => (
              <li key={`${step.step}-${step.timestamp}`} className="py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="text-sm font-semibold text-fg">
                    {step.step}. {step.title}
                  </span>
                  <span className="font-mono text-xs text-muted">{formatDateTime(step.timestamp)}</span>
                </div>
                <p className="mt-1 text-sm text-fg">{step.detail}</p>
                <p className="mt-1 text-xs text-muted">By {step.actor}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    )}
  </Modal>
);

interface ReviewModalProps {
  cluster: IncidentCluster | null;
  isClosing: boolean;
  onClose: () => void;
  onApprove: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({ cluster, isClosing, onClose, onApprove }) => (
  <Modal
    open={!!cluster?.resolution}
    onClose={onClose}
    size="lg"
    eyebrow={
      <Badge variant="success" icon={ShieldCheck}>
        Potability verified
      </Badge>
    }
    title="Review and sign off"
    description={cluster?.resolution && `Verified by ${cluster.resolution.verifiedByWorkerName}`}
    footer={
      <>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" icon={CheckCircle2} disabled={isClosing} onClick={onApprove}>
          {isClosing ? 'Certifying…' : 'Approve closure'}
        </Button>
      </>
    }
  >
    {cluster?.resolution && (
      <dl className="flex flex-col gap-4 text-sm">
        <div>
          <dt className="text-xs font-medium text-muted">Incident</dt>
          <dd className="mt-1 text-fg">
            <span className="font-mono">{cluster.id}</span> · {cluster.sourceName}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted">Remedy applied</dt>
          <dd className="mt-1 text-fg">{humanize(cluster.resolution.remedyType)}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted">Field notes</dt>
          <dd className="mt-1 text-fg">{cluster.resolution.notes}</dd>
        </div>
      </dl>
    )}
  </Modal>
);
