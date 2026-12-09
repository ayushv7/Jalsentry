import React from 'react';
import { QrCode } from 'lucide-react';
import type { WaterSource } from '../../types';
import { useT } from '../../i18n';
import { cn, focusRing } from '../../lib/cn';
import { Button, Modal } from '../ui';

interface QrScannerModalProps {
  open: boolean;
  sources: WaterSource[];
  onClose: () => void;
  onScan: (source: WaterSource) => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({ open, sources, onClose, onScan }) => {
  const { t } = useT();
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t('citizen.scanner.title')}
      closeLabel={t('common.close')}
      footer={
        <Button size="lg" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      }
    >
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-lg bg-surface-muted">
        <div className="flex h-40 w-40 items-center justify-center rounded-lg border-2 border-dashed border-primary">
          <QrCode className="h-16 w-16 text-primary" aria-hidden="true" />
        </div>
        <p className="text-sm text-muted">{t('citizen.scanner.align')}</p>
      </div>
      <p className="mt-4 text-sm font-medium text-muted">{t('citizen.scanner.simulate')}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {sources.slice(0, 4).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onScan(s)}
            className={cn('min-h-11 rounded-lg border border-border-strong p-3 text-left hover:bg-surface-muted', focusRing)}
          >
            <span className="block font-mono text-xs font-semibold text-primary">{s.id}</span>
            <span className="mt-1 line-clamp-2 block text-sm text-fg">{s.name}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
};
