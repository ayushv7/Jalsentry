import React from 'react';
import { ChevronLeft, FileCheck2 } from 'lucide-react';
import { useT } from '../../i18n';
import { cn, focusRing } from '../../lib/cn';
import { Button, Field, Input, Select, Textarea } from '../ui';
import { bleachGramsFor, REMEDY_OPTIONS, type ColiformResult } from './fieldLogic';
import type { FieldResolution } from './useFieldResolution';

interface RemediationStepProps {
  form: FieldResolution;
  onBack: () => void;
}

export const RemediationStep: React.FC<RemediationStepProps> = ({ form, onBack }) => {
  const { t } = useT();

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="text-sm font-semibold text-fg">{t('field.remedy.title')}</legend>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {REMEDY_OPTIONS.map((opt) => {
            const selected = form.remedyType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => form.setRemedyType(opt.id)}
                className={cn(
                  'flex h-11 items-center whitespace-nowrap rounded-lg px-3 text-left text-sm font-medium transition-colors',
                  focusRing,
                  selected ? 'border-2 border-primary bg-primary-subtle text-primary' : 'border border-border-strong text-fg hover:bg-surface-muted'
                )}
              >
                {t(opt.key)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <Field label={t('field.remedy.notes')}>
        <Textarea rows={3} value={form.actionNotes} onChange={(e) => form.setActionNotes(e.target.value)} />
      </Field>

      <section className="border-t border-border pt-5">
        <h4 className="text-sm font-semibold text-fg">{t('field.dosing.title')}</h4>
        <p className="mt-1 text-sm text-muted">{t('field.dosing.description')}</p>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t('field.dosing.capacity')}>
            <Input
              type="number"
              mono
              step="1000"
              min="0"
              value={form.tankLiters}
              onChange={(e) => form.setTankLiters(parseInt(e.target.value) || 0)}
            />
          </Field>
          <div>
            <p className="mb-1 text-xs font-medium text-muted">{t('field.dosing.result')}</p>
            <p className="flex h-9 items-center font-mono text-lg font-semibold text-primary">
              {t('field.dosing.grams', { grams: bleachGramsFor(form.tankLiters) })}
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-border pt-5">
        <h4 className="text-sm font-semibold text-fg">{t('field.retest.title')}</h4>
        <p className="mt-1 text-sm text-muted">{t('field.retest.description')}</p>
        <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Field label={t('field.retest.ph')}>
            <Input type="number" mono step="0.1" value={form.post.ph} onChange={(e) => form.setPostReading('ph', parseFloat(e.target.value) || 0)} />
          </Field>
          <Field label={t('field.retest.turbidity')}>
            <Input
              type="number"
              mono
              step="0.1"
              value={form.post.turbidity}
              onChange={(e) => form.setPostReading('turbidity', parseFloat(e.target.value) || 0)}
            />
          </Field>
          <Field label={t('field.retest.chlorine')}>
            <Input
              type="number"
              mono
              step="0.05"
              value={form.post.chlorine}
              onChange={(e) => form.setPostReading('chlorine', parseFloat(e.target.value) || 0)}
            />
          </Field>
          <Field label={t('field.retest.coliform')}>
            <Select value={form.post.coliform} onChange={(e) => form.setPostReading('coliform', e.target.value as ColiformResult)}>
              <option value="Negative">{t('field.ftk.negative')}</option>
              <option value="Positive">{t('field.ftk.positive')}</option>
            </Select>
          </Field>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-between">
        <Button variant="ghost" icon={ChevronLeft} onClick={onBack}>
          {t('field.remedy.back')}
        </Button>
        <Button type="submit" variant="primary" icon={FileCheck2} disabled={form.busy === 'submit'}>
          {form.busy === 'submit' ? t('field.remedy.submitting') : t('field.remedy.submit')}
        </Button>
      </div>
    </div>
  );
};
