import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { FieldWorker, IncidentCluster, WorkerRecommendation } from '../../types';
import { api } from '../../services/api';
import { cn, focusRing } from '../../lib/cn';
import { Badge, Button, Modal } from '../ui';
import { useToast } from '../Toast';

interface DispatchModalProps {
  cluster: IncidentCluster | null;
  workers: FieldWorker[];
  onClose: () => void;
  onAssigned: (clusterId: string) => void;
}

const optionClass = (selected: boolean) =>
  cn(
    'w-full rounded-lg p-4 text-left transition-colors',
    focusRing,
    selected ? 'border-2 border-primary bg-primary-subtle' : 'border border-border hover:bg-page'
  );

export const DispatchModal: React.FC<DispatchModalProps> = ({ cluster, workers, onClose, onAssigned }) => {
  const toast = useToast();
  const [recommendations, setRecommendations] = useState<WorkerRecommendation[]>([]);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    if (!cluster) return;
    let active = true;
    setIsLoading(true);
    setRecommendations([]);
    setSelectedWorkerId(workers[0]?.id ?? '');
    api
      .getWorkerRecommendations(cluster.id)
      .then((recs) => {
        if (!active) return;
        setRecommendations(recs);
        if (recs.length > 0) setSelectedWorkerId(recs[0].workerId);
      })
      .catch(() => undefined)
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [cluster, workers]);

  const handleAssign = async () => {
    if (!cluster || !selectedWorkerId) return;
    setIsAssigning(true);
    try {
      const updated = await api.assignCluster(cluster.id, selectedWorkerId);
      toast.success(`Dispatched ${updated.assignedWorkerName} to incident ${cluster.id}.`, 'Technician assigned');
      onAssigned(cluster.id);
    } catch (err: any) {
      toast.error(err.message || 'Worker assignment failed', 'Assignment error');
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <Modal
      open={!!cluster}
      onClose={onClose}
      title="Dispatch field personnel"
      description={
        cluster && (
          <>
            <span className="font-mono">{cluster.id}</span> at {cluster.sourceName}
          </>
        )
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={isAssigning || !selectedWorkerId} onClick={handleAssign}>
            {isAssigning ? 'Dispatching…' : 'Confirm dispatch'}
          </Button>
        </>
      }
    >
      {isLoading ? (
        <p className="py-6 text-center text-sm text-muted">Ranking technicians by distance, skills and workload…</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {recommendations.length > 0
            ? recommendations.map((rec, idx) => {
                const selected = selectedWorkerId === rec.workerId;
                return (
                  <li key={rec.workerId}>
                    <button type="button" aria-pressed={selected} onClick={() => setSelectedWorkerId(rec.workerId)} className={optionClass(selected)}>
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-fg">{rec.workerName}</span>
                          {idx === 0 && <Badge variant="success">Top match</Badge>}
                        </span>
                        <span className="font-mono text-sm font-semibold text-primary">{rec.matchScore}%</span>
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {rec.distanceKm} km away · {rec.workload} active tasks
                      </span>
                      <span className="mt-2 flex flex-col gap-1 text-xs text-muted">
                        {rec.reasons.slice(0, 2).map((reason) => (
                          <span key={reason} className="flex items-start gap-2">
                            <Check className="h-3 w-3 shrink-0 translate-y-0.5 text-success" aria-hidden="true" />
                            {reason}
                          </span>
                        ))}
                      </span>
                    </button>
                  </li>
                );
              })
            : workers.map((w) => {
                const selected = selectedWorkerId === w.id;
                return (
                  <li key={w.id}>
                    <button type="button" aria-pressed={selected} onClick={() => setSelectedWorkerId(w.id)} className={optionClass(selected)}>
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-fg">{w.name}</span>
                        <span className="text-xs text-muted">{w.activeTasksCount} active</span>
                      </span>
                      <span className="mt-1 block text-xs text-muted">{w.role}</span>
                    </button>
                  </li>
                );
              })}
        </ul>
      )}
    </Modal>
  );
};
