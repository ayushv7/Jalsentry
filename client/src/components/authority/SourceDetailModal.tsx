import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { AlertTriangle } from 'lucide-react';
import type { WaterSource } from '../../types';
import { api } from '../../services/api';
import { humanize, sourceStatusVariant } from '../../lib/status';
import { Badge, Button, EmptyState, Modal, SegmentedControl } from '../ui';
import { useToast } from '../Toast';
import { ComplaintsTab, FtkTab, HistoryTab, OverviewTab } from './SourceDetailTabs';

type Tab = 'overview' | 'ftk' | 'complaints' | 'history';

interface SourceDetailModalProps {
  sourceId: string | null;
  onClose: () => void;
}

export const SourceDetailModal: React.FC<SourceDetailModalProps> = ({ sourceId, onClose }) => {
  const toast = useToast();
  const [source, setSource] = useState<WaterSource | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!sourceId) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    setSource(null);
    setQrDataUrl('');
    setActiveTab('overview');
    api
      .getSourceById(sourceId)
      .then((data) => {
        if (!active) return;
        setSource(data);
        return QRCode.toDataURL(data.qrPayload || `https://jalsentry.gov.in/source/${data.id}`, { width: 240, margin: 1 }).then(
          (url) => active && setQrDataUrl(url)
        );
      })
      .catch((err) => active && setError(err.message || 'Failed to load water source'))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [sourceId]);

  const handleCopy = () => {
    if (!source) return;
    navigator.clipboard.writeText(source.qrPayload || `https://jalsentry.gov.in/source/${source.id}`);
    setCopied(true);
    toast.info('Source QR link copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!qrDataUrl || !source) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `JalSentry-QR-${source.id}.png`;
    a.click();
    toast.success('QR code placard downloaded');
  };

  return (
    <Modal
      open={!!sourceId}
      onClose={onClose}
      size="xl"
      eyebrow={
        <>
          <span className="font-mono text-xs font-semibold text-primary">{source?.id || sourceId}</span>
          {source && <Badge variant={sourceStatusVariant(source.status)}>{humanize(source.status)}</Badge>}
          {source && source.vulnerableFacility !== 'none' && <Badge variant="warning">Near {humanize(source.vulnerableFacility).toLowerCase()}</Badge>}
        </>
      }
      title={source ? source.name : 'Loading source record…'}
      toolbar={
        source && (
          <SegmentedControl
            label="Source record sections"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: 'overview', label: 'Overview' },
              { value: 'ftk', label: 'Water quality' },
              { value: 'complaints', label: 'Complaints', count: source.relatedReports?.length || 0 },
              { value: 'history', label: 'Inspections', count: source.inspectionHistory?.length || 0 },
            ]}
          />
        )
      }
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {isLoading ? (
        <p className="py-12 text-center text-sm text-muted">Loading water source record…</p>
      ) : error || !source ? (
        <EmptyState icon={AlertTriangle} title="Could not load this source" description={error || 'Water source not found.'} />
      ) : activeTab === 'overview' ? (
        <OverviewTab source={source} qrDataUrl={qrDataUrl} copied={copied} onCopy={handleCopy} onDownload={handleDownload} />
      ) : activeTab === 'ftk' ? (
        <FtkTab source={source} />
      ) : activeTab === 'complaints' ? (
        <ComplaintsTab source={source} />
      ) : (
        <HistoryTab source={source} />
      )}
    </Modal>
  );
};
