import React from 'react';
import { ChevronRight, MapPin, Navigation, Scan } from 'lucide-react';
import type { WaterSource } from '../../types';
import { useT } from '../../i18n';
import { cn, focusRing } from '../../lib/cn';
import { humanize } from '../../lib/status';
import { Button, CardHeader, Field, Input } from '../ui';
import type { ReportDraft } from './useReportDraft';

interface StepSourceProps {
  draft: ReportDraft;
  sources: WaterSource[];
  onOpenScanner: () => void;
}

export const StepSource: React.FC<StepSourceProps> = ({ draft, sources, onOpenScanner }) => {
  const { t } = useT();
  const selected = sources.find((s) => s.id.toUpperCase() === draft.sourceId.toUpperCase());

  const useGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        draft.setLocation(
          pos.coords.latitude,
          pos.coords.longitude,
          `GPS ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
        ),
      () => draft.setLocation(26.9124, 75.7873, 'Central Village Chaupal, Bagru Rural')
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <CardHeader
        title={t('citizen.source.title')}
        description={t('citizen.source.description')}
        size="section"
        actions={
          <Button size="lg" icon={Scan} onClick={onOpenScanner}>
            {t('citizen.source.scan')}
          </Button>
        }
      />

      <fieldset>
        <legend className="text-sm font-medium text-muted">{t('citizen.source.pick')}</legend>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {sources.slice(0, 3).map((s) => {
            const isSelected = draft.sourceId.toUpperCase() === s.id.toUpperCase();
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => draft.selectSource(s)}
                className={cn(
                  'flex min-h-11 flex-col rounded-lg p-3 text-left transition-colors',
                  focusRing,
                  isSelected ? 'border-2 border-primary bg-primary-subtle' : 'border border-border-strong hover:bg-surface-muted'
                )}
              >
                <span className="font-mono text-xs font-semibold text-primary">{s.id}</span>
                <span className="mt-1 line-clamp-2 text-base font-semibold text-fg">{s.name}</span>
                <span className="mt-1 line-clamp-2 text-sm text-muted">
                  {humanize(s.type)} · {s.location.gramPanchayat}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t('citizen.source.code')}>
          <Input fieldSize="lg" mono value={draft.sourceId} onChange={(e) => draft.setSourceId(e.target.value)} placeholder="JS-RAJ-1084" />
        </Field>
        <Field label={t('citizen.source.gps')}>
          <div className="flex gap-2">
            <Input fieldSize="lg" mono readOnly value={`${draft.lat.toFixed(4)}°N, ${draft.lng.toFixed(4)}°E`} />
            <Button size="lg" icon={Navigation} onClick={useGps} aria-label={t('citizen.source.useGps')}>
              GPS
            </Button>
          </div>
        </Field>
      </div>

      {selected && (
        <div className="flex items-start gap-3 border-t border-border pt-5">
          <MapPin className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold text-fg">{selected.name}</p>
            <p className="text-sm text-muted">{selected.location.address}</p>
            {selected.vulnerableFacility !== 'none' && (
              <p className="mt-1 text-sm text-warning">{t('citizen.source.near', { place: humanize(selected.vulnerableFacility).toLowerCase() })}</p>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end border-t border-border pt-5">
        <Button variant="primary" size="lg" iconRight={ChevronRight} onClick={() => draft.setStep(2)} className="w-full sm:w-auto">
          {t('citizen.next')}
        </Button>
      </div>
    </div>
  );
};
