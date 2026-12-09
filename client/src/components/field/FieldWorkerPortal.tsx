import React, { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import type { AuthUser, FieldWorker, IncidentCluster, WaterSource } from '../../types';
import { useT } from '../../i18n';
import { Card, EmptyState, Field, Select } from '../ui';
import { useFieldResolution } from './useFieldResolution';
import { WorkOrderDetail } from './WorkOrderDetail';
import { WorkOrderList } from './WorkOrderList';

interface FieldWorkerPortalProps {
  clusters: IncidentCluster[];
  workers: FieldWorker[];
  sources: WaterSource[];
  currentUser: AuthUser | null;
  onIncidentUpdated: () => void;
}

export const FieldWorkerPortal: React.FC<FieldWorkerPortalProps> = ({ clusters, workers, sources, currentUser, onIncidentUpdated }) => {
  const { t } = useT();
  const isAdmin = currentUser?.role === 'admin';
  const [adminWorkerId, setAdminWorkerId] = useState<string>(workers[1]?.id ?? workers[0]?.id ?? '');
  const workerId = isAdmin ? adminWorkerId : currentUser?.workerId ?? '';
  const worker = workers.find((w) => w.id === workerId);

  const ownTasks = clusters.filter((c) => c.assignedWorkerId === workerId);
  const tasks = isAdmin && ownTasks.length === 0 ? clusters : ownTasks;

  const [selectedId, setSelectedId] = useState<string | undefined>();
  const activeCluster = tasks.find((c) => c.id === selectedId) ?? tasks[0];
  const form = useFieldResolution(onIncidentUpdated);

  const selectTask = (id: string) => {
    setSelectedId(id);
    form.setSubmitted(false);
  };

  if (!worker) {
    return (
      <Card>
        <EmptyState icon={ClipboardList} title={t('field.noProfileTitle')} description={t('field.noProfileDescription')} />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-sm font-semibold text-primary" aria-hidden="true">
            {worker.name
              .split(' ')
              .map((n) => n[0])
              .join('')}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-fg">{worker.name}</h1>
            <p className="mt-1 truncate text-sm text-muted">
              <span className="font-mono">{worker.id}</span> · {worker.role} · {worker.panchayat}
            </p>
          </div>
        </div>
        {isAdmin && (
          <Field label={t('field.technician')} className="sm:w-64">
            <Select
              value={adminWorkerId}
              onChange={(e) => {
                setAdminWorkerId(e.target.value);
                setSelectedId(undefined);
                form.setSubmitted(false);
              }}
            >
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.id})
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="flex flex-col gap-3 lg:sticky lg:top-20 lg:col-span-4" aria-labelledby="work-orders-heading">
          <div className="flex items-baseline justify-between gap-2 px-1">
            <h2 id="work-orders-heading" className="text-base font-semibold text-fg">
              {t('field.list.title')}
            </h2>
            <span className="text-xs text-muted">{t('field.list.count', { count: tasks.length })}</span>
          </div>
          <WorkOrderList tasks={tasks} selectedId={activeCluster?.id} currentWorkerId={worker.id} onSelect={selectTask} />
        </section>

        <div className="min-w-0 lg:col-span-8">
          {activeCluster ? (
            <WorkOrderDetail
              key={activeCluster.id}
              cluster={activeCluster}
              source={sources.find((s) => s.id === activeCluster.sourceId)}
              worker={worker}
              form={form}
            />
          ) : (
            <Card>
              <EmptyState icon={ClipboardList} title={t('field.list.emptyTitle')} description={t('field.selectPrompt')} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
