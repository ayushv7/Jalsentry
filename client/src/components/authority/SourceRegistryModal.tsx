import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Droplet, Printer, QrCode } from 'lucide-react';
import type { SourceType, VulnerableTag, WaterSource } from '../../types';
import { api } from '../../services/api';
import { humanize, sourceStatusVariant } from '../../lib/status';
import { Badge, Button, Field, Input, Modal, SegmentedControl, Select } from '../ui';
import { useToast } from '../Toast';
import { tableCell, tableHead } from './ComplianceView';

type Tab = 'list' | 'create' | 'qr_view';

interface SourceRegistryModalProps {
  sources: WaterSource[];
  isOpen: boolean;
  onClose: () => void;
  onSourceAdded: (source: WaterSource) => void;
}

export const SourceRegistryModal: React.FC<SourceRegistryModalProps> = ({ sources, isOpen, onClose, onSourceAdded }) => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<Tab>('list');
  const [qrSource, setQrSource] = useState<WaterSource | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [form, setForm] = useState({
    id: 'JS-DEL-0992',
    name: '',
    type: 'handpump' as SourceType,
    lat: 28.62,
    lng: 77.21,
    address: 'Near Anganwadi, Ward 4',
    panchayat: 'Alipur Rural',
    district: 'North Delhi',
    state: 'Delhi',
    vulnerable: 'anganwadi' as VulnerableTag,
    population: 600,
  });
  const [isCreating, setIsCreating] = useState(false);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    if (!qrSource) return;
    QRCode.toDataURL(qrSource.qrPayload || `https://jalsentry.gov.in/source/${qrSource.id}`, { width: 280, margin: 2 }).then(setQrDataUrl);
  }, [qrSource]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.id) return;
    setIsCreating(true);
    try {
      const created = await api.createSource({
        id: form.id.trim().toUpperCase(),
        name: form.name,
        type: form.type,
        status: 'safe',
        location: {
          latitude: form.lat,
          longitude: form.lng,
          address: form.address,
          gramPanchayat: form.panchayat,
          ward: 'Ward 04',
          block: 'Central Block',
          district: form.district,
          state: form.state,
        },
        vulnerableFacility: form.vulnerable,
        installedYear: 2024,
        populationServed: form.population,
      });
      onSourceAdded(created);
      setQrSource(created);
      setActiveTab('qr_view');
      toast.success(`${created.id} (${created.name}) added to the source registry.`, 'Water source registered');
    } catch (err: any) {
      toast.error(err.message || 'Failed to register source', 'Registration failed');
    } finally {
      setIsCreating(false);
    }
  };

  const footer =
    activeTab === 'create' ? (
      <>
        <Button variant="secondary" onClick={() => setActiveTab('list')}>
          Cancel
        </Button>
        <Button type="submit" form="register-source-form" variant="primary" disabled={isCreating}>
          {isCreating ? 'Registering…' : 'Register and create QR'}
        </Button>
      </>
    ) : activeTab === 'qr_view' && qrSource ? (
      <>
        <a
          href={qrDataUrl}
          download={`JalSentry_QR_${qrSource.id}.png`}
          className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-border-strong bg-surface px-4 text-sm font-semibold text-fg hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download PNG
        </a>
        <Button variant="primary" icon={Printer} onClick={() => window.print()}>
          Print placard
        </Button>
      </>
    ) : (
      <Button variant="secondary" onClick={onClose}>
        Close
      </Button>
    );

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="2xl"
      title="Water source QR registry"
      description="Register water points and print QR placards for field installation."
      toolbar={
        <SegmentedControl
          label="Registry sections"
          value={activeTab === 'qr_view' ? 'list' : activeTab}
          onChange={setActiveTab}
          options={[
            { value: 'list', label: 'Inventory', count: sources.length },
            { value: 'create', label: 'Register new' },
          ]}
        />
      }
      footer={footer}
    >
      {activeTab === 'list' && (
        <div className="relative -mx-5 overflow-x-auto">
          <table className="w-full text-sm text-fg">
            <thead className="bg-page">
              <tr>
                <th className={tableHead}>Source ID</th>
                <th className={tableHead}>Name and type</th>
                <th className={tableHead}>Panchayat / district</th>
                <th className={tableHead}>Status</th>
                <th className={`${tableHead} text-right`}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sources.map((s) => (
                <tr key={s.id}>
                  <td className={`${tableCell} font-mono font-semibold text-primary`}>{s.id}</td>
                  <td className={tableCell}>
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-xs text-muted">{humanize(s.type)}</p>
                  </td>
                  <td className={tableCell}>
                    <p>{s.location.gramPanchayat}</p>
                    <p className="text-xs text-muted">
                      {s.location.district}, {s.location.state}
                    </p>
                  </td>
                  <td className={tableCell}>
                    <Badge variant={sourceStatusVariant(s.status)}>{humanize(s.status)}</Badge>
                  </td>
                  <td className={`${tableCell} text-right`}>
                    <Button
                      size="sm"
                      icon={QrCode}
                      onClick={() => {
                        setQrSource(s);
                        setActiveTab('qr_view');
                      }}
                    >
                      Placard
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'create' && (
        <form id="register-source-form" onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Source ID" hint="Format: JS-STATE-0000">
            <Input required mono value={form.id} onChange={(e) => set('id', e.target.value)} />
          </Field>
          <Field label="Name">
            <Input required placeholder="e.g. Chaupal handpump 7" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="Source type">
            <Select value={form.type} onChange={(e) => set('type', e.target.value as SourceType)}>
              <option value="handpump">Handpump</option>
              <option value="public_tap">Public standpost</option>
              <option value="borewell">Borewell</option>
              <option value="overhead_tank">Overhead tank</option>
              <option value="community_well">Community well</option>
              <option value="school_tap">School or health centre tap</option>
            </Select>
          </Field>
          <Field label="Nearby vulnerable facility">
            <Select value={form.vulnerable} onChange={(e) => set('vulnerable', e.target.value as VulnerableTag)}>
              <option value="none">None</option>
              <option value="school">School</option>
              <option value="anganwadi">Anganwadi</option>
              <option value="primary_health_center">Primary health centre</option>
              <option value="residential_cluster">Dense residential area</option>
            </Select>
          </Field>
          <Field label="Gram Panchayat">
            <Input value={form.panchayat} onChange={(e) => set('panchayat', e.target.value)} />
          </Field>
          <Field label="Population served">
            <Input type="number" mono value={form.population} onChange={(e) => set('population', parseInt(e.target.value) || 0)} />
          </Field>
          <Field label="District">
            <Input value={form.district} onChange={(e) => set('district', e.target.value)} />
          </Field>
          <Field label="State">
            <Input value={form.state} onChange={(e) => set('state', e.target.value)} />
          </Field>
          <Field label="Latitude">
            <Input type="number" step="0.0001" mono value={form.lat} onChange={(e) => set('lat', parseFloat(e.target.value) || 0)} />
          </Field>
          <Field label="Longitude">
            <Input type="number" step="0.0001" mono value={form.lng} onChange={(e) => set('lng', parseFloat(e.target.value) || 0)} />
          </Field>
          <Field label="Address or landmark" className="sm:col-span-2">
            <Input value={form.address} onChange={(e) => set('address', e.target.value)} />
          </Field>
        </form>
      )}

      {activeTab === 'qr_view' && qrSource && (
        <div id="printable-qr-card" className="mx-auto max-w-sm rounded-xl border border-border p-6 text-center">
          <div className="flex items-center justify-center gap-2">
            <Droplet className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="text-base font-bold text-fg">JalSentry · JJM</span>
          </div>
          <p className="mt-1 text-xs text-muted">Gram Panchayat drinking water quality monitor</p>
          <div className="mt-5 border-t border-border pt-5">
            <p className="font-mono text-xs font-semibold text-primary">{qrSource.id}</p>
            <h3 className="mt-1 text-base font-semibold text-fg">{qrSource.name}</h3>
            <p className="mt-1 text-sm text-muted">
              {qrSource.location.gramPanchayat}, {qrSource.location.district}
            </p>
          </div>
          {qrDataUrl && <img src={qrDataUrl} alt={`QR code for ${qrSource.id}`} className="mx-auto mt-4 h-48 w-48" />}
          <div className="mt-4 border-t border-border pt-4 text-sm">
            <p className="font-semibold text-fg">Scan with your phone camera to report dirty water or a breakdown.</p>
            <p className="mt-1 text-xs text-muted">
              Jal Sahayak helpline: <span className="font-mono text-fg">1800-180-2026</span>
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
};
