import React, { useState, useEffect } from 'react';
import { WaterSource, SourceType, VulnerableTag } from '../types';
import { api } from '../services/api';
import {
  X,
  Plus,
  QrCode,
  Download,
  Printer,
  Droplet,
  CheckCircle2,
  Building2,
  MapPin,
} from 'lucide-react';
import QRCode from 'qrcode';

interface SourceRegistryModalProps {
  sources: WaterSource[];
  isOpen: boolean;
  onClose: () => void;
  onSourceAdded: (source: WaterSource) => void;
}

export const SourceRegistryModal: React.FC<SourceRegistryModalProps> = ({
  sources,
  isOpen,
  onClose,
  onSourceAdded,
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'qr_view'>('list');
  const [selectedSourceForQR, setSelectedSourceForQR] = useState<WaterSource | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // New source form state
  const [newId, setNewId] = useState<string>('JS-DEL-0992');
  const [newName, setNewName] = useState<string>('');
  const [newType, setNewType] = useState<SourceType>('handpump');
  const [newLat, setNewLat] = useState<number>(28.62);
  const [newLng, setNewLng] = useState<number>(77.21);
  const [newAddress, setNewAddress] = useState<string>('Near Anganwadi, Ward 4');
  const [newPanchayat, setNewPanchayat] = useState<string>('Alipur Rural');
  const [newDistrict, setNewDistrict] = useState<string>('North Delhi');
  const [newState, setNewState] = useState<string>('Delhi');
  const [newVuln, setNewVuln] = useState<VulnerableTag>('anganwadi');
  const [newPopulation, setNewPopulation] = useState<number>(600);
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Generate QR Code data URL when selected
  useEffect(() => {
    if (selectedSourceForQR) {
      QRCode.toDataURL(
        selectedSourceForQR.qrPayload || `https://jalsentry.gov.in/source/${selectedSourceForQR.id}`,
        {
          width: 280,
          margin: 2,
          color: {
            dark: '#0369a1',
            light: '#ffffff',
          },
        }
      ).then((url) => setQrDataUrl(url));
    }
  }, [selectedSourceForQR]);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newId) return;

    setIsCreating(true);
    try {
      const created = await api.createSource({
        id: newId.trim().toUpperCase(),
        name: newName,
        type: newType,
        status: 'safe',
        location: {
          latitude: newLat,
          longitude: newLng,
          address: newAddress,
          gramPanchayat: newPanchayat,
          ward: 'Ward 04',
          block: 'Central Block',
          district: newDistrict,
          state: newState,
        },
        vulnerableFacility: newVuln,
        installedYear: 2024,
        populationServed: newPopulation,
      });

      onSourceAdded(created);
      setSelectedSourceForQR(created);
      setActiveTab('qr_view');
    } catch (err: any) {
      alert(`Error creating source: ${err.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  const handlePrintPlacard = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#12161f] border border-[#1e2430] rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#1e2430]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-sky-950/60 border border-sky-800/60 text-sky-400">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Water Source QR Tag Registry</h3>
              <p className="text-xs text-slate-400">
                Official Jal Jeevan Mission QR coding, physical asset registry, and printable placards
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-[#0d1017] p-1 rounded-lg border border-[#1e2430]">
              <button
                onClick={() => setActiveTab('list')}
                className={`px-3 py-1 rounded text-xs font-semibold ${
                  activeTab === 'list' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Inventory ({sources.length})
              </button>
              <button
                onClick={() => setActiveTab('create')}
                className={`px-3 py-1 rounded text-xs font-semibold ${
                  activeTab === 'create' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                + Register New
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-[#1e2430] rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* TAB 1: LIST / INVENTORY */}
          {activeTab === 'list' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-[#0d1017] text-slate-400 uppercase font-mono text-[10px] border-b border-[#1e2430]">
                    <tr>
                      <th className="py-2.5 px-3">QR Source ID</th>
                      <th className="py-2.5 px-3">Asset Name & Type</th>
                      <th className="py-2.5 px-3">Gram Panchayat / District</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Vulnerable Center</th>
                      <th className="py-2.5 px-3 text-right">Official QR Tag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e2430] font-sans">
                    {sources.map((s) => (
                      <tr key={s.id} className="hover:bg-[#151a24]">
                        <td className="py-3 px-3 font-mono font-bold text-sky-400">{s.id}</td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-white">{s.name}</p>
                          <p className="text-[11px] text-slate-400 capitalize">{s.type.replace('_', ' ')}</p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-slate-200">{s.location.gramPanchayat}</p>
                          <p className="text-[11px] text-slate-400">
                            {s.location.district}, {s.location.state}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                              s.status === 'safe'
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : s.status === 'contaminated'
                                ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                : 'bg-amber-950 text-amber-300 border border-amber-800'
                            }`}
                          >
                            {s.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[11px] text-slate-300 capitalize">
                            {s.vulnerableFacility === 'none' ? '—' : `⚠️ ${s.vulnerableFacility.replace('_', ' ')}`}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedSourceForQR(s);
                              setActiveTab('qr_view');
                            }}
                            className="px-2.5 py-1 bg-[#0d1017] border border-[#1e2430] hover:border-sky-500 text-sky-300 rounded-md text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>View Placard</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: REGISTER NEW SOURCE */}
          {activeTab === 'create' && (
            <form onSubmit={handleCreate} className="max-w-2xl mx-auto space-y-4">
              <h4 className="font-bold text-white text-base">Commission New Water Asset</h4>
              <p className="text-xs text-slate-400">
                Registering a new source automatically generates a geotagged QR tag for field affixation.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Source ID (e.g. JS-DEL-0992)
                  </label>
                  <input
                    type="text"
                    required
                    value={newId}
                    onChange={(e) => setNewId(e.target.value)}
                    className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Asset Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Chaupal Handpump #7"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Source Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white capitalize focus:border-sky-500 focus:outline-none"
                  >
                    <option value="handpump">Handpump</option>
                    <option value="public_tap">Public Standpost (Tap)</option>
                    <option value="borewell">Borewell</option>
                    <option value="overhead_tank">Overhead Reservoir Tank</option>
                    <option value="community_well">Community Open Well</option>
                    <option value="school_tap">School / Health Center Tap</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Vulnerable Institution Vicinity
                  </label>
                  <select
                    value={newVuln}
                    onChange={(e) => setNewVuln(e.target.value as any)}
                    className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white capitalize focus:border-sky-500 focus:outline-none"
                  >
                    <option value="none">None (Standard Community)</option>
                    <option value="school">Primary / Secondary School</option>
                    <option value="anganwadi">Anganwadi Child Care Center</option>
                    <option value="primary_health_center">Primary Health Center (PHC)</option>
                    <option value="residential_cluster">Dense Residential Settlement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Gram Panchayat</label>
                  <input
                    type="text"
                    value={newPanchayat}
                    onChange={(e) => setNewPanchayat(e.target.value)}
                    className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">District & State</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newDistrict}
                      onChange={(e) => setNewDistrict(e.target.value)}
                      className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      placeholder="District"
                    />
                    <input
                      type="text"
                      value={newState}
                      onChange={(e) => setNewState(e.target.value)}
                      className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      placeholder="State"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    GPS Coordinates (Latitude, Longitude)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.0001"
                      value={newLat}
                      onChange={(e) => setNewLat(parseFloat(e.target.value) || 0)}
                      className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      step="0.0001"
                      value={newLng}
                      onChange={(e) => setNewLng(parseFloat(e.target.value) || 0)}
                      className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Population Served (Estimate)
                  </label>
                  <input
                    type="number"
                    value={newPopulation}
                    onChange={(e) => setNewPopulation(parseInt(e.target.value) || 0)}
                    className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white font-mono focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Address / Landmark</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full bg-[#0d1017] border border-[#1e2430] rounded-lg px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold transition-colors uppercase tracking-wider"
              >
                {isCreating ? 'Registering...' : 'Register Asset & Generate Printable QR Placard'}
              </button>
            </form>
          )}

          {/* TAB 3: PRINTABLE OFFICIAL PLACARD */}
          {activeTab === 'qr_view' && selectedSourceForQR && (
            <div className="max-w-md mx-auto space-y-4">
              {/* Branded Water Department Physical Tag */}
              <div
                id="printable-qr-card"
                className="bg-white text-slate-900 rounded-lg p-6 border-2 border-sky-600 text-center"
              >
                {/* Government Header */}
                <div className="border-b-2 border-sky-600 pb-3 mb-4">
                  <div className="flex items-center justify-center gap-2">
                    <Droplet className="w-5 h-5 text-sky-600 fill-sky-600" />
                    <span className="font-bold text-base tracking-wider uppercase text-sky-900">
                      JalSentry • JJM
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                    Gram Panchayat Drinking Water Quality Monitor
                  </p>
                </div>

                {/* Source Name & ID */}
                <div className="bg-sky-50 rounded-lg p-3 mb-4 border border-sky-200">
                  <div className="text-[11px] font-mono font-bold text-sky-800 uppercase">
                    Asset ID: {selectedSourceForQR.id}
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 mt-0.5 leading-tight">
                    {selectedSourceForQR.name}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    {selectedSourceForQR.location.gramPanchayat}, {selectedSourceForQR.location.district}
                  </p>
                </div>

                {/* QR Code */}
                {qrDataUrl && (
                  <div className="p-3 bg-white border border-slate-300 rounded-lg inline-block mb-4">
                    <img src={qrDataUrl} alt="Water Source QR Tag" className="w-48 h-48 mx-auto" />
                  </div>
                )}

                {/* Citizen Instructions */}
                <div className="text-xs text-slate-700 space-y-1 border-t border-slate-200 pt-3">
                  <p className="font-bold text-sky-900">
                    Scan with smartphone camera to report dirty water or breakdown.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    24x7 Gram Panchayat Jal Sahayak Helpline: <strong>1800-180-2026</strong>
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handlePrintPlacard}
                  className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Placard</span>
                </button>
                <a
                  href={qrDataUrl}
                  download={`JalSentry_QR_${selectedSourceForQR.id}.png`}
                  className="px-4 py-2.5 bg-[#0d1017] border border-[#1e2430] hover:border-[#2e3748] text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PNG</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

