import React, { useEffect, useState } from 'react';
import { WaterSource, CitizenReport } from '../types';
import { api } from '../services/api';
import QRCode from 'qrcode';
import {
  X,
  MapPin,
  QrCode,
  CheckCircle,
  AlertTriangle,
  AlertOctagon,
  Clock,
  Shield,
  Download,
  Copy,
  Check,
  UserCheck,
  FileText,
  Activity,
  Layers,
  Phone,
  Wrench,
  Building2,
  Calendar,
} from 'lucide-react';
import { useToast } from './Toast';

interface SourceDetailModalProps {
  sourceId: string | null;
  onClose: () => void;
  onSelectCluster?: (clusterId: string) => void;
}

export const SourceDetailModal: React.FC<SourceDetailModalProps> = ({
  sourceId,
  onClose,
  onSelectCluster,
}) => {
  const toast = useToast();
  const [source, setSource] = useState<WaterSource | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'ftk' | 'complaints' | 'history'>('overview');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Fetch full details of the water source
  useEffect(() => {
    if (!sourceId) return;

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    api
      .getSourceById(sourceId)
      .then((data) => {
        if (!isMounted) return;
        setSource(data);
        setIsLoading(false);

        // Generate QR code
        const qrPayload = data.qrPayload || `https://jalsentry.gov.in/source/${data.id}`;
        QRCode.toDataURL(qrPayload, {
          width: 240,
          margin: 1,
          color: { dark: '#17191F', light: '#ffffff' },
        })
          .then((url) => {
            if (isMounted) setQrDataUrl(url);
          })
          .catch((err) => console.error('QR generation failed:', err));
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Failed to load water source details');
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sourceId]);

  if (!sourceId) return null;

  const handleCopyQR = () => {
    if (!source) return;
    const url = source.qrPayload || `https://jalsentry.gov.in/source/${source.id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    toast.info('Source QR URL copied to clipboard');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadQR = () => {
    if (!qrDataUrl || !source) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `JalSentry-QR-${source.id}.png`;
    a.click();
    toast.success('QR Code placard downloaded');
  };

  const statusConfig = {
    safe: { label: 'Safe & Potable', bg: 'bg-[#EBF7F2]', text: 'text-[#16845B]', icon: CheckCircle },
    under_inspection: { label: 'Under Inspection', bg: 'bg-[#FEF7EC]', text: 'text-[#B7791F]', icon: Clock },
    contaminated: { label: 'Contaminated', bg: 'bg-[#FDE8E9]', text: 'text-[#C53B42]', icon: AlertOctagon },
    maintenance: { label: 'Maintenance / Servicing', bg: 'bg-[#F1F3F7]', text: 'text-[#687080]', icon: Wrench },
    decommissioned: { label: 'Decommissioned', bg: 'bg-[#F1F3F7]', text: 'text-[#8C93A0]', icon: X },
  };

  const currentStatus = source ? statusConfig[source.status] || statusConfig.safe : statusConfig.safe;
  const StatusIcon = currentStatus.icon;

  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl shadow-xl flex flex-col overflow-hidden text-[#17191F] border border-[#E6E8ED]/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6E8ED]/70 bg-white">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${currentStatus.bg} ${currentStatus.text}`}>
              <StatusIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#3157D5]">{source?.id || sourceId}</span>
                {source && (
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${currentStatus.bg} ${currentStatus.text}`}>
                    {currentStatus.label}
                  </span>
                )}
                {source?.vulnerableFacility && source.vulnerableFacility !== 'none' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FEF7EC] text-[#B7791F] capitalize">
                    {source.vulnerableFacility.replace('_', ' ')}
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-[#17191F] mt-0.5">
                {source ? source.name : 'Loading Source Record...'}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-[#687080] hover:text-[#17191F] hover:bg-[#F1F3F7] rounded-lg transition-colors"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        {isLoading ? (
          <div className="p-12 text-center text-xs text-[#687080] flex flex-col items-center justify-center gap-2">
            <div className="w-6 h-6 border-2 border-[#3157D5] border-t-transparent rounded-full animate-spin" />
            <span>Fetching authoritative water source registry record...</span>
          </div>
        ) : error || !source ? (
          <div className="p-8 text-center text-xs text-[#C53B42]">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-80" />
            <p className="font-semibold">{error || 'Water source record not found'}</p>
            <button onClick={onClose} className="mt-3 btn-secondary h-8 px-3 text-xs">
              Close
            </button>
          </div>
        ) : (
          <>
            {/* Modal Navigation Tabs */}
            <div className="flex items-center gap-1 px-6 border-b border-[#E6E8ED]/70 bg-[#F8F9FB] text-xs">
              <button
                onClick={() => setActiveTab('overview')}
                className={`py-2.5 px-3 border-b-2 font-medium transition-all ${
                  activeTab === 'overview'
                    ? 'border-[#3157D5] text-[#3157D5] font-semibold'
                    : 'border-transparent text-[#687080] hover:text-[#17191F]'
                }`}
              >
                Overview & Authority
              </button>
              <button
                onClick={() => setActiveTab('ftk')}
                className={`py-2.5 px-3 border-b-2 font-medium transition-all ${
                  activeTab === 'ftk'
                    ? 'border-[#3157D5] text-[#3157D5] font-semibold'
                    : 'border-transparent text-[#687080] hover:text-[#17191F]'
                }`}
              >
                FTK Test & Potability
              </button>
              <button
                onClick={() => setActiveTab('complaints')}
                className={`py-2.5 px-3 border-b-2 font-medium transition-all ${
                  activeTab === 'complaints'
                    ? 'border-[#3157D5] text-[#3157D5] font-semibold'
                    : 'border-transparent text-[#687080] hover:text-[#17191F]'
                }`}
              >
                Citizen Complaints ({source.relatedReports?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`py-2.5 px-3 border-b-2 font-medium transition-all ${
                  activeTab === 'history'
                    ? 'border-[#3157D5] text-[#3157D5] font-semibold'
                    : 'border-transparent text-[#687080] hover:text-[#17191F]'
                }`}
              >
                Inspections & Remedies ({source.inspectionHistory?.length || 0})
              </button>
            </div>

            {/* Scrollable Tab Content */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1 max-h-[calc(90vh-140px)]">
              {/* TAB 1: OVERVIEW & LOCATION & RESPONSIBLE AUTHORITY */}
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  {/* Asset Identity Card & QR Placard */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    <div className="md:col-span-8 surface-panel p-4 rounded-xl space-y-3">
                      <h4 className="text-xs font-bold text-[#17191F] uppercase tracking-wider flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#3157D5]" />
                        <span>Asset Specification & Physical Registry</span>
                      </h4>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-[10px] text-[#687080] uppercase block">Source Type</span>
                          <span className="font-semibold capitalize text-[#17191F]">{source.type.replace('_', ' ')}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#687080] uppercase block">Installed Year</span>
                          <span className="font-semibold text-[#17191F]">{source.installedYear || '2022'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#687080] uppercase block">Borewell Depth</span>
                          <span className="font-semibold text-[#17191F]">{source.depthMeters ? `${source.depthMeters} meters` : 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#687080] uppercase block">Population Served</span>
                          <span className="font-semibold text-[#17191F]">{source.populationServed.toLocaleString()} Beneficiaries</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#687080] uppercase block">Cumulative Incidents</span>
                          <span className="font-semibold text-[#17191F]">{source.totalIncidentsCount} tracked</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#687080] uppercase block">Last Inspection</span>
                          <span className="font-semibold text-[#17191F]">{source.lastTestedDate || 'Pending initial test'}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#E6E8ED]/60">
                        <span className="text-[10px] text-[#687080] uppercase block">Landmark Address</span>
                        <p className="text-xs text-[#17191F] font-medium mt-0.5">{source.location.address}</p>
                      </div>
                    </div>

                    {/* QR Code Placard */}
                    <div className="md:col-span-4 surface-panel p-4 rounded-xl flex flex-col items-center text-center space-y-2.5">
                      <span className="text-[10px] font-bold text-[#687080] uppercase tracking-wider">
                        Official Placard QR
                      </span>
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={`QR for ${source.id}`}
                          className="w-32 h-32 rounded-lg border border-[#E6E8ED] bg-white p-1 shadow-2xs"
                        />
                      ) : (
                        <div className="w-32 h-32 bg-[#F1F3F7] rounded-lg animate-pulse" />
                      )}
                      <div className="flex items-center gap-1.5 w-full pt-1">
                        <button
                          onClick={handleCopyQR}
                          className="flex-1 btn-secondary h-7 px-2 text-[10px] flex items-center justify-center gap-1"
                        >
                          {copiedLink ? <Check className="w-3 h-3 text-[#16845B]" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          onClick={handleDownloadQR}
                          className="flex-1 btn-secondary h-7 px-2 text-[10px] flex items-center justify-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>Save PNG</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Geographic Coordinates & Administrative Hierarchy */}
                  <div className="surface-panel p-4 rounded-xl space-y-3">
                    <h4 className="text-xs font-bold text-[#17191F] uppercase tracking-wider flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#3157D5]" />
                      <span>Geographic Coordinates & Administrative Jurisdiction</span>
                    </h4>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-[10px] text-[#687080] uppercase block">Gram Panchayat</span>
                        <span className="font-semibold text-[#17191F]">{source.location.gramPanchayat}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#687080] uppercase block">Ward / Mohalla</span>
                        <span className="font-semibold text-[#17191F]">{source.location.ward || 'Ward 01'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#687080] uppercase block">Block / Tehsil</span>
                        <span className="font-semibold text-[#17191F]">{source.location.block || 'Sanganer'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#687080] uppercase block">District & State</span>
                        <span className="font-semibold text-[#17191F]">{source.location.district}, {source.location.state}</span>
                      </div>
                    </div>

                    <div className="bg-white p-2.5 rounded-lg border border-[#E6E8ED]/70 flex items-center justify-between text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-sans font-bold text-[#687080] uppercase">WGS84 Coordinates:</span>
                        <span className="text-[#3157D5] font-bold">
                          {source.location.latitude.toFixed(5)}°N, {source.location.longitude.toFixed(5)}°E
                        </span>
                      </div>
                      <span className="text-[10px] font-sans text-[#16845B] font-semibold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Verified PostGIS Point
                      </span>
                    </div>
                  </div>

                  {/* Responsible Authority Mapping */}
                  <div className="surface-panel p-4 rounded-xl space-y-3">
                    <h4 className="text-xs font-bold text-[#17191F] uppercase tracking-wider flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#3157D5]" />
                      <span>Assigned Responsible Authority & Oversight</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="bg-white p-3 rounded-lg border border-[#E6E8ED]/70">
                        <span className="text-[10px] text-[#687080] uppercase font-bold block mb-1">
                          Level 1: Village VWSC
                        </span>
                        <p className="font-semibold text-[#17191F]">
                          {source.responsibleAuthority?.panchayatPaniSamiti || `${source.location.gramPanchayat} Pani Samiti`}
                        </p>
                        <p className="text-[11px] text-[#687080] mt-0.5">
                          {source.responsibleAuthority?.vwscSecretary || 'VWSC Member Secretary'}
                        </p>
                      </div>

                      <div className="bg-white p-3 rounded-lg border border-[#E6E8ED]/70">
                        <span className="text-[10px] text-[#687080] uppercase font-bold block mb-1">
                          Level 2: Block Engineering
                        </span>
                        <p className="font-semibold text-[#17191F]">
                          {source.responsibleAuthority?.blockEngineer || `AE, PHED ${source.location.block}`}
                        </p>
                        <p className="text-[11px] text-[#687080] mt-0.5">Operation & Chemical Dosing</p>
                      </div>

                      <div className="bg-white p-3 rounded-lg border border-[#E6E8ED]/70">
                        <span className="text-[10px] text-[#687080] uppercase font-bold block mb-1">
                          Level 3: District Mission (DWSM)
                        </span>
                        <p className="font-semibold text-[#17191F]">
                          {source.responsibleAuthority?.districtMission || `EE, DWSM ${source.location.district}`}
                        </p>
                        <p className="text-[11px] text-[#687080] mt-0.5">
                          Helpline: {source.responsibleAuthority?.contactPhone || '+91 141 222 3456'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: FTK TEST & WATER QUALITY */}
              {activeTab === 'ftk' && (
                <div className="space-y-5">
                  <div className="surface-panel p-4 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#17191F] uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-[#3157D5]" />
                        <span>Latest Certified FTK Laboratory Results</span>
                      </h4>
                      <span className="text-xs font-mono text-[#687080]">
                        Tested: {source.lastTestedDate || 'Recent'}
                      </span>
                    </div>

                    {source.lastFTKResult ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="bg-white p-3 rounded-lg border border-[#E6E8ED]/70">
                          <span className="text-[10px] text-[#687080] uppercase block">pH (BIS: 6.5 - 8.5)</span>
                          <span
                            className={`text-lg font-bold font-mono ${
                              source.lastFTKResult.ph < 6.5 || source.lastFTKResult.ph > 8.5
                                ? 'text-[#C53B42]'
                                : 'text-[#16845B]'
                            }`}
                          >
                            {source.lastFTKResult.ph}
                          </span>
                        </div>

                        <div className="bg-white p-3 rounded-lg border border-[#E6E8ED]/70">
                          <span className="text-[10px] text-[#687080] uppercase block">Turbidity (&lt; 5 NTU)</span>
                          <span
                            className={`text-lg font-bold font-mono ${
                              source.lastFTKResult.turbidity > 5.0 ? 'text-[#C53B42]' : 'text-[#16845B]'
                            }`}
                          >
                            {source.lastFTKResult.turbidity} NTU
                          </span>
                        </div>

                        <div className="bg-white p-3 rounded-lg border border-[#E6E8ED]/70">
                          <span className="text-[10px] text-[#687080] uppercase block">Free Residual Chlorine</span>
                          <span
                            className={`text-lg font-bold font-mono ${
                              source.lastFTKResult.residualChlorine < 0.2 ? 'text-[#B7791F]' : 'text-[#16845B]'
                            }`}
                          >
                            {source.lastFTKResult.residualChlorine} mg/L
                          </span>
                        </div>

                        <div className="bg-white p-3 rounded-lg border border-[#E6E8ED]/70">
                          <span className="text-[10px] text-[#687080] uppercase block">Coliform / H2S</span>
                          <span
                            className={`text-lg font-bold font-mono uppercase ${
                              source.lastFTKResult.coliform === 'Positive' ? 'text-[#C53B42]' : 'text-[#16845B]'
                            }`}
                          >
                            {source.lastFTKResult.coliform}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#687080] p-4 text-center">
                        No chemical FTK test records available for this asset.
                      </p>
                    )}

                    {/* Overall Compliance Verdict */}
                    <div
                      className={`p-3.5 rounded-xl flex items-center justify-between text-xs font-semibold ${
                        source.lastFTKResult?.compliance === 'SAFE'
                          ? 'bg-[#EBF7F2] text-[#16845B]'
                          : source.lastFTKResult?.compliance === 'ALERT'
                          ? 'bg-[#FEF7EC] text-[#B7791F]'
                          : 'bg-[#FDE8E9] text-[#C53B42]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <StatusIcon className="w-4 h-4" />
                        <span>
                          Bureau of Indian Standards (BIS 10500:2012) Status: {source.lastFTKResult?.compliance || 'UNVERIFIED'}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] uppercase">
                        {source.status === 'safe' ? 'Compliant for Drinking' : 'Action Required'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CITIZEN COMPLAINTS */}
              {activeTab === 'complaints' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#687080]">
                    <span>Complaints Geographically Mapped to this Water Asset</span>
                    <span className="font-mono">{source.relatedReports?.length || 0} reports</span>
                  </div>

                  {!source.relatedReports || source.relatedReports.length === 0 ? (
                    <div className="surface-panel p-8 rounded-xl text-center text-xs text-[#687080]">
                      No citizen-reported complaints currently logged for this water source.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {source.relatedReports.map((report) => (
                        <div
                          key={report.id}
                          className="surface-panel p-3.5 rounded-xl text-xs space-y-1.5 hover:bg-[#F8F9FB] transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-[#3157D5]">{report.id}</span>
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                  report.severity === 'critical'
                                    ? 'bg-[#FDE8E9] text-[#C53B42]'
                                    : report.severity === 'high'
                                    ? 'bg-[#FEF7EC] text-[#B7791F]'
                                    : 'bg-[#F1F3F7] text-[#687080]'
                                }`}
                              >
                                {report.severity}
                              </span>
                              {report.isPotentialDuplicate && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#F1F3F7] text-[#8C93A0]">
                                  Corroborating duplicate
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-[#8C93A0] font-mono">
                              {new Date(report.reportedAt).toLocaleDateString()}
                            </span>
                          </div>

                          <p className="text-xs text-[#17191F] font-medium">{report.description}</p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E6E8ED]/50 text-[10px] text-[#687080]">
                            <div className="flex items-center gap-1">
                              <span>Issues:</span>
                              {report.issues.map((iss) => (
                                <span key={iss} className="px-1.5 py-0.2 rounded bg-white border border-[#E6E8ED] capitalize">
                                  {iss.replace('_', ' ')}
                                </span>
                              ))}
                            </div>
                            <div>
                              Reported by: <strong className="text-[#17191F]">{report.reporterName}</strong>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: INSPECTION RECORDS & RESOLUTIONS */}
              {activeTab === 'history' && (
                <div className="space-y-4">
                  {/* Active & Past Clusters */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#17191F] uppercase tracking-wider block">
                      Incident Clusters & Operational History
                    </span>

                    {!source.recentClusters || source.recentClusters.length === 0 ? (
                      <div className="surface-panel p-6 rounded-xl text-center text-xs text-[#687080]">
                        No active or past incident clusters recorded for this asset.
                      </div>
                    ) : (
                      source.recentClusters.map((cluster) => (
                        <div
                          key={cluster.id}
                          className="surface-panel p-3.5 rounded-xl text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-[#3157D5]">{cluster.id}</span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EBF7F2] text-[#16845B] capitalize">
                                {cluster.status.replace('_', ' ')}
                              </span>
                            </div>
                            <span className="text-[10px] text-[#8C93A0] font-mono">
                              Risk Score: {cluster.riskScore}/100 ({cluster.riskLevel})
                            </span>
                          </div>

                          <div className="text-[11px] text-[#687080] space-y-0.5">
                            <div>Assigned Field Inspector: <strong className="text-[#17191F]">{cluster.assignedWorkerName || 'Roving Squad'}</strong></div>
                            <div>Target SLA: <strong className="text-[#17191F]">{cluster.slaHours} hours</strong></div>
                          </div>

                          {cluster.resolution && (
                            <div className="bg-white p-3 rounded-lg border border-[#E6E8ED]/70 space-y-1 mt-2 text-xs">
                              <span className="text-[10px] font-bold text-[#16845B] uppercase block">
                                Field Remediation Certified
                              </span>
                              <p className="font-medium text-[#17191F]">Action: {cluster.resolution.actionTaken}</p>
                              <p className="text-[11px] text-[#687080]">Remedy: {cluster.resolution.remedyType.replace('_', ' ')}</p>
                              {cluster.resolution.postRepairFTK && (
                                <div className="mt-1.5 pt-1.5 border-t border-[#E6E8ED]/50 flex items-center gap-3 text-[10px] font-mono">
                                  <span>Post-Repair pH: <strong>{cluster.resolution.postRepairFTK.ph}</strong></span>
                                  <span>Turbidity: <strong>{cluster.resolution.postRepairFTK.turbidity} NTU</strong></span>
                                  <span className="text-[#16845B] font-bold">Safe for Drinking</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Bottom Footer */}
            <div className="px-6 py-3.5 border-t border-[#E6E8ED]/70 bg-[#F8F9FB] flex items-center justify-between text-xs">
              <span className="text-[#8C93A0] font-mono text-[11px]">
                JalSentry WQIS • Registered Point: {source.id}
              </span>
              <button onClick={onClose} className="btn-secondary h-8 px-4 text-xs font-semibold">
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
