import React, { useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import type { WaterSource } from '../../types';
import { useT } from '../../i18n';
import { sourceStatusVariant } from '../../lib/status';
import { Badge, Button, Card, EmptyState, Input, SegmentedControl } from '../ui';

type Filter = 'all' | 'safe' | 'alert';

interface SourceDirectoryProps {
  sources: WaterSource[];
  onReport: (source: WaterSource) => void;
}

export const SourceDirectory: React.FC<SourceDirectoryProps> = ({ sources, onReport }) => {
  const { t } = useT();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const q = query.toLowerCase();

  const visible = sources.filter((s) => {
    const matches =
      s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.location.gramPanchayat.toLowerCase().includes(q);
    const inFilter =
      filter === 'all' ||
      (filter === 'safe' && s.status === 'safe') ||
      (filter === 'alert' && (s.status === 'under_inspection' || s.status === 'contaminated'));
    return matches && inFilter;
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input
            fieldSize="lg"
            type="search"
            aria-label={t('citizen.sources.search')}
            placeholder={t('citizen.sources.search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-12"
          />
        </div>
        <SegmentedControl
          size="lg"
          label={t('citizen.sources.filter')}
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t('citizen.sources.all'), count: sources.length },
            { value: 'safe', label: t('citizen.sources.safe') },
            { value: 'alert', label: t('citizen.sources.alerts') },
          ]}
        />
      </div>

      {visible.length === 0 ? (
        <Card>
          <EmptyState icon={Search} title={t('citizen.sources.emptyTitle')} description={t('citizen.sources.emptyDescription')} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((source) => (
            <Card key={source.id} as="article" className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-mono text-xs font-semibold text-primary">{source.id}</span>
                  <h3 className="mt-1 text-base font-semibold text-fg">{source.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{source.location.address}</p>
                </div>
                <Badge variant={sourceStatusVariant(source.status)}>{t(`sourceStatus.${source.status}`)}</Badge>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">
                <div>
                  <dt className="text-xs font-medium text-muted">pH</dt>
                  <dd className="font-mono text-base font-semibold text-fg">{source.lastFTKResult?.ph ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted">{t('citizen.sources.turbidity')}</dt>
                  <dd className="font-mono text-base font-semibold text-fg">
                    {source.lastFTKResult ? `${source.lastFTKResult.turbidity} NTU` : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted">{t('citizen.sources.chlorine')}</dt>
                  <dd className="font-mono text-base font-semibold text-fg">
                    {source.lastFTKResult ? `${source.lastFTKResult.residualChlorine} mg/L` : '—'}
                  </dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm text-muted">{t('citizen.sources.serves', { count: source.populationServed })}</span>
                <Button size="lg" iconRight={ChevronRight} onClick={() => onReport(source)}>
                  {t('citizen.sources.report')}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
