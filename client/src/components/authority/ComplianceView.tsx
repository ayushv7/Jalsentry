import React from 'react';
import type { WaterSource } from '../../types';
import { humanize, sourceStatusVariant } from '../../lib/status';
import { Badge, Card, CardHeader } from '../ui';

export const tableHead = 'whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-muted';
export const tableCell = 'whitespace-nowrap px-4 py-3';

export const ComplianceView: React.FC<{ sources: WaterSource[] }> = ({ sources }) => (
  <Card padded={false}>
    <div className="p-4 sm:p-5">
      <CardHeader
        as="h2"
        size="section"
        title="Jal Jeevan Mission compliance"
        description="Latest field test results per water source, checked against BIS 10500:2012 limits."
      />
    </div>
    <div className="relative overflow-x-auto border-t border-border">
      <table className="w-full text-sm text-fg">
        <thead className="bg-page">
          <tr>
            <th className={tableHead}>Water source</th>
            <th className={tableHead}>Gram Panchayat</th>
            <th className={tableHead}>Last tested</th>
            <th className={tableHead}>pH (6.5–8.5)</th>
            <th className={tableHead}>Residual Cl (&gt;0.2)</th>
            <th className={tableHead}>Coliform</th>
            <th className={tableHead}>Potability</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sources.map((s) => {
            const coliformPositive = s.lastFTKResult?.coliform === 'Positive';
            return (
              <tr key={s.id} className="hover:bg-page">
                <td className={`${tableCell} font-semibold`}>{s.name}</td>
                <td className={`${tableCell} text-muted`}>{s.location.gramPanchayat}</td>
                <td className={`${tableCell} font-mono text-muted`}>{s.lastTestedDate || '—'}</td>
                <td className={`${tableCell} font-mono`}>{s.lastFTKResult?.ph ?? '—'}</td>
                <td className={`${tableCell} font-mono`}>
                  {s.lastFTKResult ? `${s.lastFTKResult.residualChlorine} mg/L` : '—'}
                </td>
                <td className={tableCell}>
                  {s.lastFTKResult ? (
                    <Badge variant={coliformPositive ? 'danger' : 'success'}>{s.lastFTKResult.coliform}</Badge>
                  ) : (
                    '—'
                  )}
                </td>
                <td className={tableCell}>
                  <Badge variant={sourceStatusVariant(s.status)}>{humanize(s.status)}</Badge>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </Card>
);
