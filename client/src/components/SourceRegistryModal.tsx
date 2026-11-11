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
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white border border-[#E6E8ED] rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-[#17191F]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#E6E8ED] bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#F1F3F7] border border-[#E6E8ED] text-[#3157D5] flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#17191F]">Water Source QR Tag Registry</h3>
              <p className="text-xs text-[#687080]">
                Official Jal Jeevan Mission QR coding, physical asset registry, and printable placards
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-[#F1F3F7] p-0.5 rounded-lg border border-[#E6E8ED]">
              <button
                onClick={() => setActiveTab('list')}
                className={`px-3 py-1 rounded text-xs transition-all ${
                  activeTab === 'list'
                    ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                    : 'text-[#687080] hover:text-[#17191F]'
                }`}
              >
                Inventory ({sources.length})
              </button>
              <button
                onClick={() => setActiveTab('create')}
                className={`px-3 py-1 rounded text-xs transition-all ${
                  activeTab === 'create'
                    ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                    : 'text-[#687080] hover:text-[#17191F]'
                }`}
              >
                + Register New
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-[#687080] hover:text-[#17191F] hover:bg-[#F1F3F7] rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-white">
          {/* TAB 1: LIST / INVENTORY */}
          {activeTab === 'list' && (
            <div className="space-y-4">
              <div className="overflow-x-auto border border-[#E6E8ED] rounded-lg">
                <table className="w-full text-left text-xs text-[#17191F]">
                  <thead className="bg-[#F8F9FB] text-[#687080] uppercase font-mono text-[10px] border-b border-[#E6E8ED]">
                    <tr>
                      <th className="py-2.5 px-3">QR Source ID</th>
                      <th className="py-2.5 px-3">Asset Name & Type</th>
                      <th className="py-2.5 px-3">Gram Panchayat / District</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Vulnerable Center</th>
                      <th className="py-2.5 px-3 text-right">Official QR Tag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E8ED] font-sans">
                    {sources.map((s) => (
                      <tr key={s.id} className="hover:bg-[#F9FAFB] transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-[#3157D5]">{s.id}</td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#17191F]">{s.name}</p>
                          <p className="text-[11px] text-[#687080] capitalize">{s.type.replace('_', ' ')}</p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-[#17191F]">{s.location.gramPanchayat}</p>
                          <p className="text-[11px] text-[#687080]">
                            {s.location.district}, {s.location.state}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-md font-semibold uppercase border ${
                              s.status === 'safe'
                                ? 'bg-[#EBF7F2] text-[#16845B] border-[#C6E7D8]'
                                : s.status === 'contaminated'
                                ? 'bg-[#FDE8E9] text-[#C53B42] border-[#F5C2C4]'
                                : 'bg-[#FEF7EC] text-[#B7791F] border-[#F7E0B8]'
                            }`}
                          >
                            {s.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[11px] text-[#687080] capitalize">
                            {s.vulnerableFacility === 'none' ? '—' : `⚠️ ${s.vulnerableFacility.replace('_', ' ')}`}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedSourceForQR(s);
                              setActiveTab('qr_view');
                            }}
                            className="px-2.5 py-1 bg-white border border-[#E6E8ED] hover:border-[#CCD0D8] text-[#17191F] hover:bg-[#F9FAFB] rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                          >
                            <QrCode className="w-3.5 h-3.5 text-[#3157D5]" />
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
              <div>
                <h4 className="font-bold text-[#17191F] text-base">Commission New Water Asset</h4>
                <p className="text-xs text-[#687080]">
                  Registering a new source automatically generates a geotagged QR tag for field affixation.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#687080] mb-1">
                    Source ID (e.g. JS-DEL-0992)
                  </label>
                  <input
                    type="text"
                    required
                    value={newId}
                    onChange={(e) => setNewId(e.target.value)}
                    className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#687080] mb-1">Asset Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Chaupal Handpump #7"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#687080] mb-1">Source Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] capitalize focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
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
                  <label className="block text-xs font-medium text-[#687080] mb-1">
                    Vulnerable Institution Vicinity
                  </label>
                  <select
                    value={newVuln}
                    onChange={(e) => setNewVuln(e.target.value as any)}
                    className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] capitalize focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                  >
                    <option value="none">None (Standard Community)</option>
                    <option value="school">Primary / Secondary School</option>
                    <option value="anganwadi">Anganwadi Child Care Center</option>
                    <option value="primary_health_center">Primary Health Center (PHC)</option>
                    <option value="residential_cluster">Dense Residential Settlement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#687080] mb-1">Gram Panchayat</label>
                  <input
                    type="text"
                    value={newPanchayat}
                    onChange={(e) => setNewPanchayat(e.target.value)}
                    className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#687080] mb-1">District & State</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newDistrict}
                      onChange={(e) => setNewDistrict(e.target.value)}
                      className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                      placeholder="District"
                    />
                    <input
                      type="text"
                      value={newState}
                      onChange={(e) => setNewState(e.target.value)}
                      className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                      placeholder="State"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#687080] mb-1">
                    GPS Coordinates (Latitude, Longitude)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.0001"
                      value={newLat}
                      onChange={(e) => setNewLat(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                    />
                    <input
                      type="number"
                      step="0.0001"
                      value={newLng}
                      onChange={(e) => setNewLng(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#687080] mb-1">
                    Population Served (Estimate)
                  </label>
                  <input
                    type="number"
                    value={newPopulation}
                    onChange={(e) => setNewPopulation(parseInt(e.target.value) || 0)}
                    className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#687080] mb-1">Address / Landmark</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] focus:border-[#3157D5] focus:outline-none focus:ring-1 focus:ring-[#3157D5]"
                />
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full py-2.5 bg-[#3157D5] hover:bg-[#2545B0] text-white rounded-lg text-xs font-semibold transition-colors uppercase tracking-wider"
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
                className="bg-white text-[#17191F] rounded-xl p-6 border-2 border-[#3157D5] text-center shadow-sm"
              >
                {/* Government Header */}
                <div className="border-b-2 border-[#3157D5] pb-3 mb-4">
                  <div className="flex items-center justify-center gap-2">
                    <Droplet className="w-5 h-5 text-[#3157D5] fill-[#3157D5]" />
                    <span className="font-bold text-base tracking-wider uppercase text-[#17191F]">
                      JalSentry • JJM
                    </span>
                  </div>
                  <p className="text-[10px] text-[#687080] font-bold uppercase tracking-wider mt-0.5">
                    Gram Panchayat Drinking Water Quality Monitor
                  </p>
                </div>

                {/* Source Name & ID */}
                <div className="bg-[#F8F9FB] rounded-lg p-3 mb-4 border border-[#E6E8ED]">
                  <div className="text-[11px] font-mono font-bold text-[#3157D5] uppercase">
                    Asset ID: {selectedSourceForQR.id}
                  </div>
                  <h4 className="font-bold text-sm text-[#17191F] mt-0.5 leading-tight">
                    {selectedSourceForQR.name}
                  </h4>
                  <p className="text-xs text-[#687080] mt-1">
                    {selectedSourceForQR.location.gramPanchayat}, {selectedSourceForQR.location.district}
                  </p>
                </div>

                {/* QR Code */}
                {qrDataUrl && (
                  <div className="p-3 bg-white border border-[#E6E8ED] rounded-lg inline-block mb-4">
                    <img src={qrDataUrl} alt="Water Source QR Tag" className="w-48 h-48 mx-auto" />
                  </div>
                )}

                {/* Citizen Instructions */}
                <div className="text-xs text-[#687080] space-y-1 border-t border-[#E6E8ED] pt-3">
                  <p className="font-bold text-[#17191F]">
                    Scan with smartphone camera to report dirty water or breakdown.
                  </p>
                  <p className="text-[11px] text-[#687080]">
                    24x7 Gram Panchayat Jal Sahayak Helpline: <strong className="text-[#17191F]">1800-180-2026</strong>
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handlePrintPlacard}
                  className="flex-1 py-2.5 bg-[#3157D5] hover:bg-[#2545B0] text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Placard</span>
                </button>
                <a
                  href={qrDataUrl}
                  download={`JalSentry_QR_${selectedSourceForQR.id}.png`}
                  className="px-4 py-2.5 bg-white border border-[#E6E8ED] hover:border-[#CCD0D8] text-[#17191F] rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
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

