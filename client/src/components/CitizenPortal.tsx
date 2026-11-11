import React, { useState } from 'react';
import {
  WaterSource,
  CitizenReport,
  IssueCategory,
  IncidentCluster,
} from '../types';
import { api } from '../services/api';
import {
  QrCode,
  MapPin,
  CheckCircle2,
  Upload,
  Search,
  Navigation,
  Send,
  CheckCircle,
  ChevronRight,
  Mic,
  MicOff,
  Scan,
  Sparkles,
  Camera,
  AlertOctagon,
  Volume2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Language } from './Header';

interface CitizenPortalProps {
  sources: WaterSource[];
  clusters: IncidentCluster[];
  onReportSubmitted: (result: { report?: CitizenReport; cluster?: IncidentCluster; isOfflineQueued?: boolean }) => void;
  isOffline: boolean;
  language?: Language;
}

const PRESET_EVIDENCE_PHOTOS = [
  {
    label: 'Brown Turbid Water',
    sub: 'Muddy rust discharge',
    url: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop',
  },
  {
    label: 'Broken Pipe & Sewage Inflow',
    sub: 'Cross-contamination near open drain',
    url: 'https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?w=600&auto=format&fit=crop',
  },
  {
    label: 'Sediment in Glass',
    sub: 'Yellow suspended particulate',
    url: 'https://images.unsplash.com/photo-1617155093730-a8bf47be792d?w=600&auto=format&fit=crop',
  },
];

export const CitizenPortal: React.FC<CitizenPortalProps> = ({
  sources,
  clusters,
  onReportSubmitted,
  isOffline,
  language = 'en',
}) => {
  const [activeTab, setActiveTab] = useState<'report' | 'track' | 'sources'>('report');

  // Form State
  const [sourceId, setSourceId] = useState<string>('JS-RAJ-1084');
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterPhone, setReporterPhone] = useState<string>('');
  const [selectedIssues, setSelectedIssues] = useState<IssueCategory[]>(['discoloration_turbid']);
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('high');
  const [description, setDescription] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState<string>(PRESET_EVIDENCE_PHOTOS[0].url);
  const [customPhotoSelected, setCustomPhotoSelected] = useState<boolean>(false);
  const [lat, setLat] = useState<number>(26.9124);
  const [lng, setLng] = useState<number>(75.7873);
  const [address, setAddress] = useState<string>('Central Village Chaupal, Bagru');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<any | null>(null);
  const [reportStep, setReportStep] = useState<1 | 2 | 3>(1);

  // Camera QR Scanner Modal State
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState<boolean>(false);

  // Audio Voice Memo State (Rural Inclusion)
  const [isRecordingVoice, setIsRecordingVoice] = useState<boolean>(false);
  const [hasVoiceMemo, setHasVoiceMemo] = useState<boolean>(false);

  // Tracking State
  const [trackQuery, setTrackQuery] = useState<string>('REP-2026-101');
  const [trackedReport, setTrackedReport] = useState<any | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [isSearchingTrack, setIsSearchingTrack] = useState<boolean>(false);

  // Source Search State
  const [sourceSearch, setSourceSearch] = useState<string>('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');

  const selectedSource = sources.find((s) => s.id.toUpperCase() === sourceId.toUpperCase());

  const toggleIssue = (issue: IssueCategory) => {
    if (selectedIssues.includes(issue)) {
      if (selectedIssues.length > 1) {
        setSelectedIssues(selectedIssues.filter((i) => i !== issue));
      }
    } else {
      setSelectedIssues([...selectedIssues, issue]);
    }
  };

  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(pos.coords.latitude);
          setLng(pos.coords.longitude);
          setAddress(`GPS Lat: ${pos.coords.latitude.toFixed(4)}, Lng: ${pos.coords.longitude.toFixed(4)}`);
        },
        () => {
          setLat(26.9124);
          setLng(75.7873);
          setAddress('Central Village Chaupal, Bagru Rural');
        }
      );
    }
  };

  const handleSelectSource = (s: WaterSource) => {
    setSourceId(s.id);
    setLat(s.location.latitude);
    setLng(s.location.longitude);
    setAddress(s.location.address);
  };

  const handleToggleVoiceRecord = () => {
    if (isRecordingVoice) {
      setIsRecordingVoice(false);
      setHasVoiceMemo(true);
      if (!description) {
        setDescription(
          language === 'hi'
            ? 'वॉइस नोट रिकॉर्ड किया गया: पानी में तीव्र दुर्गन्ध आ रही है तथा नलों में पीला पानी आ रहा है।'
            : 'Voice memo attached: Severe foul odour and turbid water observed from public tap.'
        );
      }
    } else {
      setIsRecordingVoice(true);
      setTimeout(() => {
        setIsRecordingVoice(false);
        setHasVoiceMemo(true);
      }, 3500);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIssues.length === 0) return;

    setIsSubmitting(true);
    try {
      const payload = {
        sourceId: sourceId ? sourceId.trim().toUpperCase() : undefined,
        reporterName: reporterName || 'Concerned Citizen',
        reporterPhone: reporterPhone || undefined,
        issues: selectedIssues,
        severity,
        description: description || 'Citizen reported water quality irregularity.',
        photoUrl,
        location: {
          latitude: lat,
          longitude: lng,
          address,
          accuracyMeters: 8,
        },
      };

      const result = await api.submitReport(payload, isOffline);

      if (!isOffline && result.report) {
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.65 },
            colors: ['#06b6d4', '#14b8a6', '#0284c7', '#f97316'],
          });
        } catch {}
      }

      setSubmissionSuccess(result);
      onReportSubmitted(result);
    } catch (err: any) {
      alert(`Submission error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrackSearch = async (queryId: string) => {
    if (!queryId) return;
    setIsSearchingTrack(true);
    setTrackingError(null);
    try {
      const data = await api.getReportById(queryId.trim());
      setTrackedReport(data);
    } catch (err: any) {
      setTrackingError(err.message || 'Report not found');
      setTrackedReport(null);
    } finally {
      setIsSearchingTrack(false);
    }
  };

  const filteredSources = sources.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(sourceSearch.toLowerCase()) ||
      s.id.toLowerCase().includes(sourceSearch.toLowerCase()) ||
      s.location.gramPanchayat.toLowerCase().includes(sourceSearch.toLowerCase());
    const matchesFilter =
      sourceFilter === 'all' ||
      (sourceFilter === 'safe' && s.status === 'safe') ||
      (sourceFilter === 'alert' && (s.status === 'under_inspection' || s.status === 'contaminated'));
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Top Header & Sub-Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E8ED] pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-[#17191F] tracking-tight font-sans">
              {language === 'hi' ? 'नागरिक जल सुरक्षा पोर्टल' : 'Citizen Water Quality Portal'}
            </h2>
            {isOffline && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FEF7EC] text-[#B7791F] border border-[#F7E0B8]">
                OFFLINE
              </span>
            )}
          </div>
          <p className="text-xs text-[#687080] mt-0.5">
            {language === 'hi'
              ? 'ग्राम पंचायत के पानी में खराबी, गंध या बीमारी की त्वरित रिपोर्ट दर्ज करें व समाधान ट्रैक करें।'
              : 'Direct citizen-to-authority reporting with GPS, QR tagging, and photographic evidence.'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-[#F1F3F7] p-1 rounded-lg border border-[#E6E8ED]">
          <button
            onClick={() => {
              setActiveTab('report');
              setSubmissionSuccess(null);
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'report'
                ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                : 'text-[#687080] hover:text-[#17191F]'
            }`}
          >
            {language === 'hi' ? 'रिपोर्ट दर्ज करें' : 'Report Issue'}
          </button>
          <button
            onClick={() => {
              setActiveTab('track');
              if (!trackedReport) handleTrackSearch('REP-2026-101');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'track'
                ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                : 'text-[#687080] hover:text-[#17191F]'
            }`}
          >
            {language === 'hi' ? 'ट्रैकिंग (9 चरण)' : 'Track Status'}
          </button>
          <button
            onClick={() => setActiveTab('sources')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === 'sources'
                ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                : 'text-[#687080] hover:text-[#17191F]'
            }`}
          >
            {language === 'hi' ? 'जल स्रोत' : `Water Points (${sources.length})`}
          </button>
        </div>
      </div>

      {/* TAB 1: REPORT ANOMALY */}
      {activeTab === 'report' && (
        <>
          {submissionSuccess ? (
            /* Confirmation Card */
            <div className="bg-white border border-[#E6E8ED] rounded-xl p-6 sm:p-8 text-center shadow-sm">
              <div className="w-12 h-12 rounded-full bg-[#EBF7F2] border border-[#C6E7D8] text-[#16845B] flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#17191F]">
                {submissionSuccess.isOfflineQueued
                  ? (language === 'hi' ? 'ऑफलाइन कतार में सुरक्षित' : 'Cached in Local Offline Queue')
                  : (language === 'hi' ? 'शिकायत सफलतापूर्वक दर्ज व क्लस्टर हुई!' : 'Report Ingested & Clustered')}
              </h3>
              <p className="text-[#687080] text-xs max-w-lg mx-auto mt-2 leading-relaxed">
                {submissionSuccess.isOfflineQueued
                  ? (language === 'hi'
                      ? 'आपकी रिपोर्ट ऑफलाइन डिवाइस मेमोरी (IndexedDB) में सुरक्षित हो गई है। इंटरनेट मिलते ही जिला जल बोर्ड को स्वतः प्रेषित हो जाएगी।'
                      : 'Stored securely in local offline cache. Automatically synchronizes when network connectivity resumes.')
                  : `Assigned Ticket ID ${submissionSuccess.report?.id}. Clustered with ${submissionSuccess.cluster?.sourceId} via PostGIS ST_DWithin.`}
              </p>

              {!submissionSuccess.isOfflineQueued && submissionSuccess.report && (
                <div className="mt-5 max-w-md mx-auto bg-[#F8F9FB] border border-[#E6E8ED] rounded-lg p-4 text-left font-mono text-xs space-y-2">
                  <div className="flex justify-between border-b border-[#E6E8ED] pb-2">
                    <span className="text-[#687080]">TICKET REF</span>
                    <span className="font-bold text-[#3157D5]">{submissionSuccess.report.id}</span>
                  </div>
                  <div className="flex justify-between border-b border-[#E6E8ED] pb-2">
                    <span className="text-[#687080]">POSTGIS CLUSTER</span>
                    <span className="font-bold text-[#B7791F]">
                      {submissionSuccess.cluster?.id} ({submissionSuccess.cluster?.reportsCount} reports)
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-[#E6E8ED] pb-2">
                    <span className="text-[#687080]">PRIORITY RISK SCORE</span>
                    <span className="font-bold text-[#C53B42]">
                      {submissionSuccess.cluster?.riskScore} / 100 ({submissionSuccess.cluster?.riskLevel})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#687080]">TARGET SLA</span>
                    <span className="text-[#16845B] font-bold">
                      {submissionSuccess.cluster?.slaHours} Hours Maximum
                    </span>
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => {
                    setSubmissionSuccess(null);
                    setDescription('');
                    setHasVoiceMemo(false);
                  }}
                  className="px-4 py-2 bg-white hover:bg-[#F9FAFB] text-[#17191F] rounded-lg text-xs font-semibold transition-colors border border-[#E6E8ED]"
                >
                  {language === 'hi' ? 'अन्य शिकायत दर्ज करें' : 'File Another Report'}
                </button>
                {!submissionSuccess.isOfflineQueued && (
                  <button
                    onClick={() => {
                      setActiveTab('track');
                      handleTrackSearch(submissionSuccess.report?.id);
                    }}
                    className="px-4 py-2 bg-[#3157D5] hover:bg-[#2545B0] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <span>{language === 'hi' ? '9-चरण समाधान देखें' : 'Inspect 9-Step Journey'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Reporting Form - Stepped Wizard (No overwhelming vertical scroll) */
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Stepper Progress Bar */}
              <div className="flex items-center justify-between bg-white border border-[#E6E8ED] rounded-xl p-2 text-xs shadow-sm">
                <button
                  type="button"
                  onClick={() => setReportStep(1)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                    reportStep === 1
                      ? 'bg-[#F1F3F7] text-[#17191F] font-semibold border border-[#E6E8ED]'
                      : 'text-[#687080] hover:text-[#17191F]'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono ${
                    reportStep === 1 ? 'bg-[#3157D5] text-white' : 'bg-[#E6E8ED] text-[#687080]'
                  }`}>1</span>
                  <span>{language === 'hi' ? 'जल स्रोत' : '1. Water Point'}</span>
                </button>

                <span className="text-[#CCD0D8]">→</span>

                <button
                  type="button"
                  onClick={() => setReportStep(2)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                    reportStep === 2
                      ? 'bg-[#F1F3F7] text-[#17191F] font-semibold border border-[#E6E8ED]'
                      : 'text-[#687080] hover:text-[#17191F]'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono ${
                    reportStep === 2 ? 'bg-[#3157D5] text-white' : 'bg-[#E6E8ED] text-[#687080]'
                  }`}>2</span>
                  <span>{language === 'hi' ? 'समस्या का प्रकार' : '2. Anomaly Type'}</span>
                </button>

                <span className="text-[#CCD0D8]">→</span>

                <button
                  type="button"
                  onClick={() => setReportStep(3)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                    reportStep === 3
                      ? 'bg-[#F1F3F7] text-[#17191F] font-semibold border border-[#E6E8ED]'
                      : 'text-[#687080] hover:text-[#17191F]'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono ${
                    reportStep === 3 ? 'bg-[#3157D5] text-white' : 'bg-[#E6E8ED] text-[#687080]'
                  }`}>3</span>
                  <span>{language === 'hi' ? 'साक्ष्य व जमा करें' : '3. Evidence & Submit'}</span>
                </button>
              </div>

              {/* Step 1: Identify Water Source */}
              {reportStep === 1 && (
                <div className="bg-white border border-[#E6E8ED] rounded-xl p-5 space-y-4 shadow-sm animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-[#17191F] text-sm">
                        {language === 'hi' ? 'जल स्रोत की पहचान (QR एवं GPS)' : 'Identify Water Source (QR & GPS)'}
                      </h3>
                      <p className="text-xs text-[#687080] mt-0.5">
                        {language === 'hi'
                          ? 'नल या हैंडपंप का चयन करें, QR कोड स्कैन करें या GPS लोकेशन उपयोग करें।'
                          : 'Select an asset, scan the placard QR code, or use device GPS coordinates.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsCameraScannerOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E6E8ED] text-[#17191F] hover:bg-[#F9FAFB] hover:border-[#CCD0D8] text-xs font-medium transition-colors"
                    >
                      <Scan className="w-3.5 h-3.5 text-[#3157D5]" />
                      <span>{language === 'hi' ? 'कैमरा स्कैनर' : 'Scan Live QR'}</span>
                    </button>
                  </div>

                  {/* Known Water Source Quick Selector */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#17191F]">
                      {language === 'hi' ? 'त्वरित चयन (प्रमुख जल स्रोत):' : 'Select Registered Source Point:'}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {sources.slice(0, 3).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectSource(s)}
                          className={`p-3 rounded-lg border text-left transition-all ${
                            sourceId.toUpperCase() === s.id.toUpperCase()
                              ? 'bg-[#F4F6FC] border-[#3157D5] ring-1 ring-[#3157D5]'
                              : 'bg-white border-[#E6E8ED] hover:bg-[#F9FAFB] hover:border-[#CCD0D8]'
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span className="font-bold text-[#3157D5]">{s.id}</span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded uppercase font-semibold bg-[#F1F3F7] text-[#687080] border border-[#E6E8ED]">
                              {s.type.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#17191F] truncate mt-1">{s.name}</p>
                          <p className="text-[11px] text-[#687080] truncate">{s.location.gramPanchayat}</p>
                        </button>
                      ))}
                    </div>

                    {/* Manual ID & GPS coordinate readouts */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <div>
                        <label className="block text-[11px] font-mono text-[#687080] mb-1">
                          QR SOURCE CODE
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={sourceId}
                            onChange={(e) => setSourceId(e.target.value)}
                            placeholder="e.g. JS-RAJ-1084"
                            className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono focus:outline-none focus:border-[#3157D5] focus:ring-1 focus:ring-[#3157D5]"
                          />
                          <QrCode className="w-4 h-4 text-[#3157D5] absolute right-3 top-2.5 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono text-[#687080] mb-1">
                          GPS LOCATION
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            readOnly
                            value={`${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`}
                            className="w-full bg-[#F8F9FB] border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono"
                          />
                          <button
                            type="button"
                            onClick={handleUseCurrentLocation}
                            title="Get real-time device GPS"
                            className="px-2.5 py-2 bg-white border border-[#E6E8ED] text-[#17191F] hover:bg-[#F9FAFB] hover:border-[#CCD0D8] rounded-lg text-xs font-mono font-medium flex items-center gap-1 shrink-0 transition-colors"
                          >
                            <Navigation className="w-3.5 h-3.5 text-[#3157D5]" />
                            <span>GPS</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {selectedSource && (
                      <div className="bg-[#F8F9FB] border border-[#E6E8ED] rounded-lg p-2.5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-[#3157D5] shrink-0" />
                          <div>
                            <p className="text-[#17191F] font-semibold">{selectedSource.name}</p>
                            <p className="text-[#687080] text-[11px]">{selectedSource.location.address}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white border border-[#E6E8ED] text-[#687080]">
                          {selectedSource.vulnerableFacility !== 'none'
                            ? `Near ${selectedSource.vulnerableFacility}`
                            : 'Public Source'}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-2 border-t border-[#E6E8ED]">
                    <button
                      type="button"
                      onClick={() => setReportStep(2)}
                      className="px-4 py-2 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
                    >
                      <span>{language === 'hi' ? 'आगे: समस्या चुनें' : 'Next: Select Issue'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Select Water Problems */}
              {reportStep === 2 && (
                <div className="bg-white border border-[#E6E8ED] rounded-xl p-5 space-y-4 shadow-sm animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-[#17191F] text-sm">
                        {language === 'hi' ? 'समस्या का प्रकार चुनें' : 'Water Quality Anomaly Observed'}
                      </h3>
                      <p className="text-xs text-[#687080] mt-0.5">
                        {language === 'hi'
                          ? 'लागू होने वाले सभी विकल्प चुनें।'
                          : 'Select one or more categories that match the contamination.'}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-[#687080] uppercase bg-[#F8F9FB] px-2 py-0.5 rounded border border-[#E6E8ED]">
                      Step 2 of 3
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      {
                        id: 'discoloration_turbid' as IssueCategory,
                        title: language === 'hi' ? 'मटमैला / लाल-पीला पानी' : 'Discoloration / Turbidity',
                        desc: language === 'hi' ? 'जंग जैसा लाल या मिट्टी मिला गंदा पानी' : 'Muddy, reddish rust, or turbid particles',
                        icon: '🟤',
                      },
                      {
                        id: 'foul_odour' as IssueCategory,
                        title: language === 'hi' ? 'सड़े अंडे / नाले जैसी दुर्गन्ध' : 'Foul / Sewage Odour',
                        desc: language === 'hi' ? 'तीव्र गंध, सीवर या रासायनिक बदबू' : 'Rotten egg, sewage, or chemical septic odour',
                        icon: '🦨',
                      },
                      {
                        id: 'chemical_taste' as IssueCategory,
                        title: language === 'hi' ? 'खारा / कड़वा / धातु का स्वाद' : 'Chemical / Saline Taste',
                        desc: language === 'hi' ? 'अत्यधिक खारा या कड़वा स्वाद' : 'Metallic, highly brackish, or bitter taste',
                        icon: '🧂',
                      },
                      {
                        id: 'pipe_leakage_sewage' as IssueCategory,
                        title: language === 'hi' ? 'पाइपलाइन लीकेज व नाले का पानी' : 'Pipeline Leakage / Sewage Mixing',
                        desc: language === 'hi' ? 'खुले नाले के पास पाइप फूटा होना' : 'Cross-contamination near open gutter or drain',
                        icon: '🚰',
                      },
                      {
                        id: 'health_symptoms' as IssueCategory,
                        title: language === 'hi' ? 'उल्टी-दस्त व बीमारी के लक्षण' : 'Health Symptoms / Illness (Urgent)',
                        desc: language === 'hi' ? 'मुहल्ले में डायरिया व पेट दर्द की शिकायत' : 'Diarrhea, cramps, or acute gastro in family',
                        icon: '⚠️',
                        urgent: true,
                      },
                      {
                        id: 'pump_breakdown' as IssueCategory,
                        title: language === 'hi' ? 'हैंडपंप / नल यांत्रिक खराबी' : 'Pump Mechanical Breakdown',
                        desc: language === 'hi' ? 'पानी न निकलना या हैंडल टूटा होना' : 'No discharge, corroded riser pipe, broken head',
                        icon: '⚙️',
                      },
                    ].map((issue) => {
                      const isChecked = selectedIssues.includes(issue.id);
                      return (
                        <button
                          key={issue.id}
                          type="button"
                          onClick={() => toggleIssue(issue.id)}
                          className={`p-3 rounded-lg border text-left flex items-start gap-2.5 transition-all ${
                            isChecked
                              ? issue.urgent
                                ? 'bg-[#FDE8E9] border-[#C53B42] text-[#C53B42] ring-1 ring-[#C53B42]'
                                : 'bg-[#F4F6FC] border-[#3157D5] text-[#17191F] ring-1 ring-[#3157D5]'
                              : 'bg-white border-[#E6E8ED] hover:bg-[#F9FAFB] hover:border-[#CCD0D8]'
                          }`}
                        >
                          <span className="text-lg shrink-0 mt-0.5">{issue.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h4
                                className={`text-xs font-semibold ${
                                  isChecked ? (issue.urgent ? 'text-[#C53B42]' : 'text-[#3157D5]') : 'text-[#17191F]'
                                }`}
                              >
                                {issue.title}
                              </h4>
                              {issue.urgent && (
                                <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#FDE8E9] text-[#C53B42] border border-[#F5C2C4]">
                                  SLA 18H
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#687080] mt-0.5 leading-snug">{issue.desc}</p>
                          </div>
                          <div
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                              isChecked
                                ? issue.urgent
                                  ? 'bg-[#C53B42] border-[#C53B42] text-white'
                                  : 'bg-[#3157D5] border-[#3157D5] text-white'
                                : 'border-[#CCD0D8] bg-white'
                            }`}
                          >
                            {isChecked && <CheckCircle className="w-3 h-3" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Urgency Level Chips */}
                  <div className="pt-2 border-t border-[#E6E8ED]">
                    <label className="block text-xs font-semibold text-[#17191F] mb-2">
                      {language === 'hi' ? 'प्राथमिकता स्तर (गंभीरता):' : 'Severity & Priority Level:'}
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { id: 'low', label: 'Low', color: 'text-[#687080]' },
                        { id: 'medium', label: 'Medium', color: 'text-[#B7791F]' },
                        { id: 'high', label: 'High', color: 'text-[#C53B42]' },
                        { id: 'critical', label: 'Critical', color: 'text-[#C53B42]' },
                      ].map((lvl) => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => setSeverity(lvl.id as any)}
                          className={`py-1.5 rounded-lg text-xs font-mono font-semibold uppercase tracking-wider border transition-all ${
                            severity === lvl.id
                              ? 'bg-[#3157D5] border-[#3157D5] text-white'
                              : `bg-white border-[#E6E8ED] ${lvl.color} hover:bg-[#F9FAFB] hover:border-[#CCD0D8]`
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#E6E8ED]">
                    <button
                      type="button"
                      onClick={() => setReportStep(1)}
                      className="px-4 py-2 bg-white border border-[#E6E8ED] hover:bg-[#F9FAFB] hover:border-[#CCD0D8] text-[#17191F] text-xs font-semibold rounded-lg transition-colors"
                    >
                      <span>← {language === 'hi' ? 'पीछे' : 'Back'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportStep(3)}
                      className="px-4 py-2 bg-[#3157D5] hover:bg-[#2545B0] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
                    >
                      <span>{language === 'hi' ? 'आगे: साक्ष्य जोड़ें' : 'Next: Evidence & Submit'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Photographic Evidence & Voice Note */}
              {reportStep === 3 && (
                <div className="bg-white border border-[#E6E8ED] rounded-xl p-5 space-y-4 shadow-sm animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-[#17191F] text-sm">
                        {language === 'hi' ? 'फोटो साक्ष्य एवं वॉइस नोट' : 'Evidence Photo & Voice Note'}
                      </h3>
                      <p className="text-xs text-[#687080] mt-0.5">
                        {language === 'hi'
                          ? 'फोटो या वॉइस नोट संलग्न करें ताकि जल बोर्ड त्वरित कार्रवाई कर सके।'
                          : 'Attach photo proof or record a voice memo for automated triage.'}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-[#687080] uppercase bg-[#F8F9FB] px-2 py-0.5 rounded border border-[#E6E8ED]">
                      Step 3 of 3
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {/* Photo Presets */}
                    <div>
                      <label className="block text-xs font-semibold text-[#17191F] mb-2">
                        {language === 'hi' ? 'पानी की तस्वीर चुनें या अपलोड करें:' : 'Field Photographic Evidence:'}
                      </label>
                      <div className="grid grid-cols-3 gap-2 mb-2.5">
                        {PRESET_EVIDENCE_PHOTOS.map((p, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setPhotoUrl(p.url);
                              setCustomPhotoSelected(false);
                            }}
                            className={`relative rounded-lg overflow-hidden border transition-all aspect-video group ${
                              photoUrl === p.url && !customPhotoSelected
                                ? 'border-[#3157D5] ring-2 ring-[#3157D5]'
                                : 'border-[#E6E8ED] hover:border-[#CCD0D8]'
                            }`}
                          >
                            <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-1.5">
                              <span className="text-[10px] font-semibold text-white leading-tight truncate">
                                {p.label}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        value={photoUrl}
                        onChange={(e) => {
                          setPhotoUrl(e.target.value);
                          setCustomPhotoSelected(true);
                        }}
                        placeholder="Image URL or Base64 Photo"
                        className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono focus:outline-none focus:border-[#3157D5] focus:ring-1 focus:ring-[#3157D5]"
                      />
                    </div>

                    {/* Rural Accessibility: Voice Memo */}
                    <div className="bg-[#F8F9FB] border border-[#E6E8ED] rounded-lg p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                            isRecordingVoice
                              ? 'bg-[#C53B42] text-white'
                              : hasVoiceMemo
                              ? 'bg-[#EBF7F2] border border-[#C6E7D8] text-[#16845B]'
                              : 'bg-white border border-[#E6E8ED] text-[#3157D5]'
                          }`}
                        >
                          {isRecordingVoice ? (
                            <Mic className="w-4 h-4" />
                          ) : hasVoiceMemo ? (
                            <Volume2 className="w-4 h-4" />
                          ) : (
                            <Mic className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-[#17191F]">
                            {isRecordingVoice
                              ? (language === 'hi' ? 'रिकॉर्डिंग चालू है... बोलें' : 'Recording voice note... Speak')
                              : hasVoiceMemo
                              ? (language === 'hi' ? 'वॉइस नोट रिकॉर्ड हो गया (0:04s)' : 'Voice Note Attached (0:04s)')
                              : (language === 'hi' ? 'बोलकर शिकायत दर्ज करें (वॉइस नोट)' : 'Record Voice Complaint')}
                          </h4>
                          <p className="text-[11px] text-[#687080]">
                            {language === 'hi'
                              ? 'ग्रामीण नागरिकों हेतु सुगम वॉइस इनपुट'
                              : 'Audio complaint accessibility for rural citizens'}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleToggleVoiceRecord}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                          isRecordingVoice
                            ? 'bg-[#C53B42] text-white'
                            : hasVoiceMemo
                            ? 'bg-[#EBF7F2] text-[#16845B] border border-[#C6E7D8]'
                            : 'bg-white text-[#17191F] hover:bg-[#F9FAFB] border border-[#E6E8ED]'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>{isRecordingVoice ? 'Stop' : hasVoiceMemo ? 'Re-record' : 'Tap to Record'}</span>
                      </button>
                    </div>

                    {/* Text Observations */}
                    <div>
                      <label className="block text-xs font-semibold text-[#17191F] mb-1">
                        {language === 'hi' ? 'विवरण / टिप्पणी:' : 'Description & Remarks:'}
                      </label>
                      <textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={
                          language === 'hi'
                            ? 'समस्या के बारे में लिखें (जैसे नलों में बदबू आ रही है, बच्चे बीमार हो रहे हैं)...'
                            : 'Describe observations (e.g. leaking joint near open drain, water smells rotten)...'
                        }
                        className="w-full bg-white border border-[#E6E8ED] rounded-lg p-2.5 text-xs text-[#17191F] placeholder-[#8C93A0] focus:outline-none focus:border-[#3157D5] focus:ring-1 focus:ring-[#3157D5]"
                      />
                    </div>

                    {/* Reporter Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-[#E6E8ED]">
                      <div>
                        <label className="block text-xs font-medium text-[#687080] mb-1">
                          {language === 'hi' ? 'आपका नाम (वैकल्पिक)' : 'Your Name (Optional)'}
                        </label>
                        <input
                          type="text"
                          value={reporterName}
                          onChange={(e) => setReporterName(e.target.value)}
                          placeholder="e.g. Ramesh Chandra"
                          className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] focus:outline-none focus:border-[#3157D5] focus:ring-1 focus:ring-[#3157D5]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#687080] mb-1">
                          {language === 'hi' ? 'मोबाइल नंबर (SMS सूचना हेतु)' : 'Mobile Phone (For Updates)'}
                        </label>
                        <input
                          type="text"
                          value={reporterPhone}
                          onChange={(e) => setReporterPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full bg-white border border-[#E6E8ED] rounded-lg px-3 py-2 text-xs text-[#17191F] font-mono focus:outline-none focus:border-[#3157D5] focus:ring-1 focus:ring-[#3157D5]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions & Submit Button */}
                  <div className="flex items-center gap-2 pt-2 border-t border-[#E6E8ED]">
                    <button
                      type="button"
                      onClick={() => setReportStep(2)}
                      className="px-4 py-2.5 bg-white border border-[#E6E8ED] hover:bg-[#F9FAFB] hover:border-[#CCD0D8] text-[#17191F] text-xs font-semibold rounded-lg transition-colors"
                    >
                      <span>← {language === 'hi' ? 'पीछे' : 'Back'}</span>
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-2.5 px-5 rounded-lg bg-[#3157D5] hover:bg-[#2545B0] text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <span>Processing PostGIS ST_DWithin Clustering...</span>
                      ) : isOffline ? (
                        <>
                          <Upload className="w-4 h-4 text-white" />
                          <span>Store In Offline SQLite Queue</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 text-white" />
                          <span>
                            {language === 'hi'
                              ? 'सत्यापित शिकायत दर्ज करें'
                              : 'Submit Verified Water Quality Report'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </>
      )}

      {/* TAB 2: TRACK STATUS / 9-STEP WORKFLOW */}
      {activeTab === 'track' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E6E8ED] rounded-xl p-5 shadow-sm">
            <h3 className="font-bold text-[#17191F] text-base mb-1">
              {language === 'hi' ? 'शिकायत समाधान ट्रैकिंग' : 'Track Water Quality Complaint'}
            </h3>
            <p className="text-xs text-[#687080] mb-3">
              {language === 'hi'
                ? 'प्रथम नागरिक रिपोर्ट से अंतिम सत्यापित समाधान (BIS 10500) तक की 9-चरणीय पारदर्शी यात्रा।'
                : 'Follow the 9-step accountable resolution trail from initial citizen report to final certified closure.'}
            </p>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="e.g. REP-2026-101"
                  className="w-full bg-white border border-[#E6E8ED] rounded-lg pl-3 pr-8 py-2 text-xs text-[#17191F] font-mono focus:outline-none focus:border-[#3157D5] focus:ring-1 focus:ring-[#3157D5]"
                />
                <Search className="w-4 h-4 text-[#8C93A0] absolute right-3 top-2.5" />
              </div>
              <button
                onClick={() => handleTrackSearch(trackQuery)}
                disabled={isSearchingTrack}
                className="px-4 py-2 bg-[#3157D5] hover:bg-[#2545B0] text-white rounded-lg text-xs font-semibold transition-colors"
              >
                {isSearchingTrack ? 'Searching...' : 'Track Ticket'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs text-[#687080] font-mono text-[11px]">
              <span>Demo Tickets:</span>
              {['REP-2026-101', 'REP-2026-201', 'REP-2026-301'].map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    setTrackQuery(id);
                    handleTrackSearch(id);
                  }}
                  className="text-[#3157D5] hover:underline font-semibold"
                >
                  {id}
                </button>
              ))}
            </div>
          </div>

          {trackingError && (
            <div className="p-3 bg-[#FDE8E9] border border-[#F5C2C4] rounded-lg text-xs text-[#C53B42]">
              {trackingError}
            </div>
          )}

          {trackedReport && (
            <div className="bg-white border border-[#E6E8ED] rounded-xl p-5 space-y-5 shadow-sm animate-fade-in">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E8ED] pb-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-base text-[#3157D5]">{trackedReport.id}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase font-bold border ${
                        trackedReport.status === 'verified_closed'
                          ? 'bg-[#EBF7F2] text-[#16845B] border-[#C6E7D8]'
                          : 'bg-[#FEF7EC] text-[#B7791F] border-[#F7E0B8]'
                      }`}
                    >
                      {trackedReport.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#17191F] mt-1">
                    {trackedReport.source?.name || 'Water Source ' + trackedReport.sourceId}
                  </h4>
                  <p className="text-xs text-[#687080] mt-0.5">
                    Reported on {new Date(trackedReport.reportedAt).toLocaleString()} by {trackedReport.reporterName}
                  </p>
                </div>

                {trackedReport.cluster && (
                  <div className="bg-[#F8F9FB] border border-[#E6E8ED] rounded-lg p-2.5 text-right">
                    <div className="text-[10px] font-mono text-[#687080]">PostGIS Cluster</div>
                    <div className="font-mono font-bold text-xs text-[#B7791F]">{trackedReport.cluster.id}</div>
                    <div className="text-[11px] text-[#C53B42] font-semibold font-mono mt-0.5">
                      Risk Index: {trackedReport.cluster.riskScore} / 100
                    </div>
                  </div>
                )}
              </div>

              {/* 9-Step Accountable Resolution Journey */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#687080] mb-3.5">
                  9-Step Accountable Resolution Journey (SIH 2026 Core Workflow)
                </h4>

                <div className="relative pl-5 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E6E8ED]">
                  {[
                    {
                      step: 1,
                      title: '1. REPORT: Issue Observed by Citizen',
                      desc: `Problems: ${trackedReport.issues.map((i: string) => i.replace('_', ' ')).join(', ')}`,
                      done: true,
                      badge: 'Geotagged & Stamped',
                    },
                    {
                      step: 2,
                      title: '2. IDENTIFY: GPS & QR Source Registry',
                      desc: `Associated with ${trackedReport.sourceId || 'Water Point'} at ${trackedReport.matchedDistanceMeters || 12}m distance`,
                      done: true,
                      badge: 'PostGIS Matched',
                    },
                    {
                      step: 3,
                      title: '3. EVIDENCE: Photographic Verification',
                      desc: trackedReport.photoUrl ? 'Verified evidence photograph recorded.' : 'GPS geotag confirmed.',
                      done: true,
                      badge: 'Recorded',
                    },
                    {
                      step: 4,
                      title: '4. GROUP: Spatial ST_DWithin Clustering',
                      desc: `Clustered with ${trackedReport.cluster?.reportsCount || 1} complaints within 150m radius`,
                      done: !!trackedReport.clusterId,
                      badge: `${trackedReport.cluster?.reportsCount || 1} Reports`,
                    },
                    {
                      step: 5,
                      title: '5. PRIORITIZE: Multi-Factor Risk Scoring',
                      desc: `Evaluated score: ${trackedReport.cluster?.riskScore || 75}/100. SLA Target: ${trackedReport.cluster?.slaHours || 24} Hours.`,
                      done: !!trackedReport.clusterId,
                      badge: `${trackedReport.cluster?.riskLevel || 'HIGH'} PRIORITY`,
                    },
                    {
                      step: 6,
                      title: '6. ACTION: Field Worker Dispatched',
                      desc: trackedReport.assignedWorkerName
                        ? `Dispatched to ${trackedReport.assignedWorkerName} (Jal Sahayak)`
                        : 'Awaiting field inspector assignment',
                      done: ['assigned', 'investigating', 'repaired', 'verified_closed'].includes(trackedReport.status),
                      badge: trackedReport.assignedWorkerName ? 'Dispatched' : 'Pending',
                    },
                    {
                      step: 7,
                      title: '7. VERIFY: Field FTK Chemistry Testing',
                      desc: trackedReport.cluster?.resolution
                        ? `Initial FTK: pH ${trackedReport.cluster.resolution.initialFTK.ph}, Turbidity ${trackedReport.cluster.resolution.initialFTK.turbidity} NTU, Coliform: ${trackedReport.cluster.resolution.initialFTK.coliformH2S}`
                        : 'Inspector conducting field chemical reagent testing',
                      done: ['repaired', 'verified_closed'].includes(trackedReport.status),
                      badge: trackedReport.cluster?.resolution ? 'BIS 10500 Tested' : 'In Field',
                    },
                    {
                      step: 8,
                      title: '8. CLOSURE: Remediation & Post-Repair Re-Test',
                      desc: trackedReport.cluster?.resolution
                        ? `Remedy: ${trackedReport.cluster.resolution.remedyType.replace('_', ' ')}. Post-repair chlorine: ${trackedReport.cluster.resolution.postRepairFTK?.residualChlorine || 0.4} mg/L (Safe).`
                        : 'Pending chemical dosing & pipe maintenance',
                      done: ['repaired', 'verified_closed'].includes(trackedReport.status),
                      badge: trackedReport.cluster?.resolution ? 'Potable Safe' : 'Pending',
                    },
                    {
                      step: 9,
                      title: '9. INFORM: Verified Closure & Feedback Loop',
                      desc:
                        trackedReport.status === 'verified_closed'
                          ? 'District Water Quality Officer verified closure. Automated SMS sent to citizen.'
                          : 'Awaiting authority administrative sign-off',
                      done: trackedReport.status === 'verified_closed',
                      badge: trackedReport.status === 'verified_closed' ? 'Certified Closed' : 'Pending Sign-Off',
                    },
                  ].map((item) => (
                    <div key={item.step} className="relative flex items-start gap-3">
                      <div
                        className={`absolute -left-5 top-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-mono font-bold ring-2 ring-white ${
                          item.done
                            ? 'bg-[#16845B] text-white font-bold'
                            : 'bg-[#F1F3F7] border border-[#E6E8ED] text-[#687080]'
                        }`}
                      >
                        {item.done ? '✓' : item.step}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center justify-between text-xs font-sans">
                          <span className={`font-semibold ${item.done ? 'text-[#17191F]' : 'text-[#8C93A0]'}`}>
                            {item.title}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#F8F9FB] text-[#687080] border border-[#E6E8ED]">
                            {item.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#687080] mt-0.5">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: WATER SOURCES DIRECTORY */}
      {activeTab === 'sources' && (
        <div className="space-y-3">
          <div className="bg-white border border-[#E6E8ED] rounded-xl p-3 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={sourceSearch}
                onChange={(e) => setSourceSearch(e.target.value)}
                placeholder="Search by ID, name, or Gram Panchayat..."
                className="w-full bg-white border border-[#E6E8ED] rounded-lg pl-3 pr-8 py-1.5 text-xs text-[#17191F] placeholder-[#8C93A0] focus:outline-none focus:border-[#3157D5] focus:ring-1 focus:ring-[#3157D5]"
              />
              <Search className="w-3.5 h-3.5 text-[#8C93A0] absolute right-3 top-2" />
            </div>

            <div className="flex items-center gap-1 bg-[#F1F3F7] p-1 rounded-lg border border-[#E6E8ED]">
              <button
                onClick={() => setSourceFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${
                  sourceFilter === 'all'
                    ? 'bg-white text-[#17191F] font-semibold shadow-sm border border-[#E6E8ED]'
                    : 'text-[#687080] hover:text-[#17191F]'
                }`}
              >
                All ({sources.length})
              </button>
              <button
                onClick={() => setSourceFilter('safe')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${
                  sourceFilter === 'safe'
                    ? 'bg-white text-[#16845B] font-semibold shadow-sm border border-[#E6E8ED]'
                    : 'text-[#687080] hover:text-[#17191F]'
                }`}
              >
                Safe
              </button>
              <button
                onClick={() => setSourceFilter('alert')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${
                  sourceFilter === 'alert'
                    ? 'bg-white text-[#B7791F] font-semibold shadow-sm border border-[#E6E8ED]'
                    : 'text-[#687080] hover:text-[#17191F]'
                }`}
              >
                Alerts
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredSources.map((source) => (
              <div
                key={source.id}
                className="bg-white border border-[#E6E8ED] hover:border-[#CCD0D8] rounded-xl p-3.5 transition-all shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#3157D5]">{source.id}</span>
                    <h4 className="font-bold text-xs text-[#17191F] mt-0.5">{source.name}</h4>
                    <p className="text-[11px] text-[#687080]">{source.location.address}</p>
                  </div>
                  <span
                    className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                      source.status === 'safe'
                        ? 'bg-[#EBF7F2] text-[#16845B] border-[#C6E7D8]'
                        : source.status === 'contaminated'
                        ? 'bg-[#FDE8E9] text-[#C53B42] border-[#F5C2C4]'
                        : 'bg-[#FEF7EC] text-[#B7791F] border-[#F7E0B8]'
                    }`}
                  >
                    {source.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-2.5 pt-2 border-t border-[#E6E8ED] grid grid-cols-3 gap-2 text-center text-xs font-mono">
                  <div className="bg-[#F8F9FB] p-1.5 rounded border border-[#E6E8ED]">
                    <span className="text-[10px] text-[#687080] block">pH Value</span>
                    <span className="font-bold text-[#17191F]">{source.lastFTKResult?.ph || '7.2'}</span>
                  </div>
                  <div className="bg-[#F8F9FB] p-1.5 rounded border border-[#E6E8ED]">
                    <span className="text-[10px] text-[#687080] block">Turbidity</span>
                    <span className="font-bold text-[#17191F]">{source.lastFTKResult?.turbidity || '1.0'} NTU</span>
                  </div>
                  <div className="bg-[#F8F9FB] p-1.5 rounded border border-[#E6E8ED]">
                    <span className="text-[10px] text-[#687080] block">Chlorine</span>
                    <span className="font-bold text-[#17191F]">{source.lastFTKResult?.residualChlorine || '0.4'} mg/L</span>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <span className="text-[#687080] text-[11px]">
                    Pop: <strong className="text-[#17191F]">{source.populationServed} citizens</strong>
                  </span>
                  <button
                    onClick={() => {
                      setSourceId(source.id);
                      setLat(source.location.latitude);
                      setLng(source.location.longitude);
                      setAddress(source.location.address);
                      setActiveTab('report');
                    }}
                    className="text-[#3157D5] hover:text-[#2545B0] font-semibold text-xs flex items-center gap-1 transition-colors"
                  >
                    <span>Report This Point</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CAMERA QR SCANNER MODAL */}
      {isCameraScannerOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white border border-[#E6E8ED] rounded-xl shadow-xl w-full max-w-sm p-5 text-[#17191F]">
            <div className="flex items-center justify-between mb-3 border-b border-[#E6E8ED] pb-2.5">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#3157D5]" />
                <h3 className="font-bold text-[#17191F] text-sm">
                  Live Water Source QR Camera HUD
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCameraScannerOpen(false)}
                className="text-[#687080] hover:text-[#17191F] text-xs px-1.5 py-0.5 rounded hover:bg-[#F1F3F7] transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Flat Viewfinder */}
            <div className="relative aspect-square w-full rounded-lg bg-[#F8F9FB] border border-[#E6E8ED] flex items-center justify-center">
              <div className="w-36 h-36 border border-dashed border-[#3157D5]/60 rounded flex items-center justify-center">
                <QrCode className="w-16 h-16 text-[#3157D5]/40" />
              </div>
              <div className="absolute bottom-2 text-center w-full">
                <span className="text-[10px] font-mono text-[#687080]">
                  ALIGN QR CODE WITHIN FRAME
                </span>
              </div>
            </div>

            {/* Quick Test QR Taps */}
            <div className="mt-3 space-y-1.5">
              <span className="text-[11px] text-[#687080] block font-mono">
                Tap to simulate camera scan:
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {sources.slice(0, 4).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      handleSelectSource(s);
                      setIsCameraScannerOpen(false);
                    }}
                    className="p-2 rounded bg-white border border-[#E6E8ED] hover:border-[#3157D5] hover:bg-[#F4F6FC] text-left text-xs transition-all"
                  >
                    <span className="font-mono font-bold text-[#3157D5] block text-[11px]">{s.id}</span>
                    <span className="text-[#687080] truncate block text-[10px]">{s.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
