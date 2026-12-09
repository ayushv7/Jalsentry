import React, { useState } from 'react';
import { QrCode, Search } from 'lucide-react';
import type { WaterSource } from '../../types';
import { humanize, sourceStatusVariant } from '../../lib/status';
import { Badge, Button, Card, EmptyState, Input } from '../ui';
import { tableCell, tableHead } from './ComplianceView';

interface AssetsViewProps {
  sources: WaterSource[];
  onRegister: () => void;
  onOpenSource: (sourceId: string) => void;
}

export const AssetsView: React.FC<AssetsViewProps> = ({ sources, onRegister, onOpenSource }) => {
  const [query, setQuery] = useState('');
  const q = query.toLowerCase();
  const visible = sources.filter((s) => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search water points"
            placeholder="Search water points"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <Button variant="primary" icon={QrCode} onClick={onRegister}>
          Register new asset
        </Button>
      </div>

      <Card padded={false} className="relative overflow-x-auto">
        {visible.length === 0 ? (
          <EmptyState icon={Search} title="No water points found" description="Try a different name or source ID." />
        ) : (
          <table className="w-full text-sm text-fg">
            <thead className="bg-page">
              <tr>
                <th className={tableHead}>Asset ID</th>
                <th className={tableHead}>Name</th>
                <th className={tableHead}>Gram Panchayat</th>
                <th className={tableHead}>Population</th>
                <th className={tableHead}>Vulnerability</th>
                <th className={tableHead}>Status</th>
                <th className={`${tableHead} text-right`}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((s) => (
                <tr key={s.id} className="hover:bg-page">
                  <td className={`${tableCell} font-mono font-semibold text-primary`}>{s.id}</td>
                  <td className={`${tableCell} font-semibold`}>{s.name}</td>
                  <td className={`${tableCell} text-muted`}>{s.location.gramPanchayat}</td>
                  <td className={`${tableCell} font-mono`}>{s.populationServed.toLocaleString()}</td>
                  <td className={`${tableCell} text-muted`}>
                    {s.vulnerableFacility === 'none' ? '—' : humanize(s.vulnerableFacility)}
                  </td>
                  <td className={tableCell}>
                    <Badge variant={sourceStatusVariant(s.status)}>{humanize(s.status)}</Badge>
                  </td>
                  <td className={`${tableCell} text-right`}>
                    <Button size="sm" variant="secondary" onClick={() => onOpenSource(s.id)}>
                      View record
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
};
