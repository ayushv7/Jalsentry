import React from 'react';
import { Check, Edit2, UserPlus } from 'lucide-react';
import type { EquipmentResource, FieldWorker } from '../../types';
import { humanize } from '../../lib/status';
import { Badge, Button, Card, CardHeader, IconButton } from '../ui';

interface PersonnelViewProps {
  workers: FieldWorker[];
  resources: EquipmentResource[];
  onAddWorker: () => void;
  onEditWorker: (worker: FieldWorker) => void;
}

export const PersonnelView: React.FC<PersonnelViewProps> = ({ workers, resources, onAddWorker, onEditWorker }) => (
  <div className="flex flex-col gap-6">
    <CardHeader
      as="h2"
      size="section"
      title={`Personnel roster (${workers.length})`}
      description="Certifications, active work orders and contact details for every field technician."
      actions={
        <Button variant="primary" icon={UserPlus} onClick={onAddWorker}>
          Register personnel
        </Button>
      }
    />

    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {workers.map((w) => {
        const available = w.activeTasksCount === 0;
        return (
          <Card key={w.id} as="article">
            <CardHeader
              eyebrow={
                <>
                  <span className="font-mono text-xs font-semibold text-primary">{w.id}</span>
                  <Badge variant={available ? 'success' : 'warning'}>{humanize(w.status || (available ? 'available' : 'busy'))}</Badge>
                </>
              }
              title={w.name}
              description={w.role}
              actions={<IconButton icon={Edit2} label={`Edit ${w.name}`} size="sm" onClick={() => onEditWorker(w)} />}
            />
            <div className="mt-3 flex flex-wrap gap-1">
              {(w.skills || ['ftk_testing']).map((skill) => (
                <Badge key={skill} icon={Check}>
                  {humanize(skill)}
                </Badge>
              ))}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm">
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted">Panchayat</dt>
                <dd className="truncate text-fg">{w.panchayat}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted">Contact</dt>
                <dd className="truncate font-mono text-fg">{w.phone}</dd>
              </div>
            </dl>
          </Card>
        );
      })}
    </div>

    <div className="border-t border-border pt-6">
      <CardHeader as="h2" size="section" title={`Equipment depots (${resources.length})`} />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {resources.map((res) => (
          <Card key={res.id} as="article">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-primary">{res.id}</span>
              <Badge variant={res.status === 'available' ? 'success' : 'warning'}>{humanize(res.status)}</Badge>
            </div>
            <p className="mt-2 text-sm font-semibold text-fg">{res.name}</p>
            <p className="mt-1 text-xs text-muted">Depot: {res.location.depotName}</p>
            {res.allocatedToClusterId && (
              <p className="mt-1 text-xs text-warning">
                Allocated to <span className="font-mono">{res.allocatedToClusterId}</span>
              </p>
            )}
          </Card>
        ))}
      </div>
    </div>
  </div>
);
