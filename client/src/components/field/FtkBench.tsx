import React from 'react';
import { AlertOctagon, ChevronRight } from 'lucide-react';
import { useT, type MessageKey } from '../../i18n';
import { Badge, Button, Callout, Field, Input, InsetPanel, Select } from '../ui';
import { chlorineColor, coliformColor, evaluateFtk, phColor, type ColiformResult, type FtkReadings } from './fieldLogic';
import type { FieldResolution } from './useFieldResolution';

const Vial: React.FC<{ label: string; value: string; color: string; fill: string; valueClass?: string }> = ({
  label,
  value,
  color,
  fill,
  valueClass,
}) => (
  <div className="flex flex-col items-center gap-2">
    <div className="test-tube" aria-hidden="true">
      <div className="test-tube-fluid" style={{ height: fill, backgroundColor: color }} />
    </div>
    <span className="text-xs font-medium text-muted">{label}</span>
    <span className={`font-mono text-sm font-semibold ${valueClass ?? 'text-fg'}`}>{value}</span>
  </div>
);

const NUMERIC_FIELDS: { key: keyof Omit<FtkReadings, 'coliform'>; label: MessageKey; step: string }[] = [
  { key: 'ph', label: 'field.ftk.ph', step: '0.1' },
  { key: 'turbidity', label: 'field.ftk.turbidity', step: '0.1' },
  { key: 'chlorine', label: 'field.ftk.chlorine', step: '0.05' },
  { key: 'tds', label: 'field.ftk.tds', step: '1' },
  { key: 'nitrate', label: 'field.ftk.nitrate', step: '1' },
  { key: 'fluoride', label: 'field.ftk.fluoride', step: '0.1' },
];

export const FtkBench: React.FC<{ form: FieldResolution; onNext: () => void }> = ({ form, onNext }) => {
  const { t } = useT();
  const { readings, setReading } = form;
  const { violations, verdict } = evaluateFtk(readings);
  const verdictVariant = verdict === 'POTABLE_SAFE' ? 'success' : verdict === 'REQUIRES_TREATMENT' ? 'warning' : 'danger';
  const coliformPositive = readings.coliform === 'Positive';

  return (
    <div className="flex flex-col gap-5">
      <InsetPanel className="flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-4">
          <Vial label={t('field.ftk.phVial')} value={String(readings.ph)} color={phColor(readings.ph)} fill="75%" />
          <Vial
            label={t('field.ftk.chlorineVial')}
            value={`${readings.chlorine} mg/L`}
            color={chlorineColor(readings.chlorine)}
            fill={readings.chlorine > 0 ? '70%' : '15%'}
          />
          <Vial
            label={t('field.ftk.coliformVial')}
            value={coliformPositive ? t('field.ftk.positive') : t('field.ftk.negative')}
            color={coliformColor(readings.coliform)}
            fill="80%"
            valueClass={coliformPositive ? 'text-danger' : 'text-success'}
          />
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {NUMERIC_FIELDS.map((f) => (
            <Field key={f.key} label={t(f.label)}>
              <Input
                type="number"
                mono
                inputMode="decimal"
                step={f.step}
                min="0"
                value={readings[f.key]}
                onChange={(e) => setReading(f.key, parseFloat(e.target.value) || 0)}
              />
            </Field>
          ))}
          <Field label={t('field.ftk.coliform')}>
            <Select value={readings.coliform} onChange={(e) => setReading('coliform', e.target.value as ColiformResult)}>
              <option value="Positive">{t('field.ftk.positive')}</option>
              <option value="Negative">{t('field.ftk.negative')}</option>
            </Select>
          </Field>
          <div className="min-w-0">
            <p className="mb-1 text-xs font-medium text-muted">{t('field.ftk.verdict')}</p>
            <div className="flex h-9 items-center">
              <Badge variant={verdictVariant}>{t(`field.verdict.${verdict}`)}</Badge>
            </div>
          </div>
        </div>
      </InsetPanel>

      {violations.length > 0 && (
        <div className="border-t border-border pt-5">
          <Callout tone="danger" icon={AlertOctagon} title={t('field.ftk.flagsTitle')}>
            <ul className="list-disc pl-4">
              {violations.map((v) => (
                <li key={v.key}>{t(v.key, v.vars)}</li>
              ))}
            </ul>
          </Callout>
        </div>
      )}

      <div className="flex justify-end border-t border-border pt-5">
        <Button variant="primary" iconRight={ChevronRight} onClick={onNext} className="w-full sm:w-auto">
          {t('field.ftk.next')}
        </Button>
      </div>
    </div>
  );
};
