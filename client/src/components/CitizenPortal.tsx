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
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Top Header & Sub-Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cyan-900/30 pb-5 mb-8">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
              {language === 'hi' ? 'नागरिक जल सुरक्षा टर्मिनल' : 'Citizen Early-Warning Terminal'}
            </h2>
            {isOffline && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-600/50">
                OFFLINE QUEUE
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {language === 'hi'
              ? 'ग्राम पंचायत के पानी में खराबी, गंध या बीमारी की त्वरित रिपोर्ट दर्ज करें व लाइव निवारण देखें।'
              : 'Direct citizen-to-authority reporting with GPS, QR tagging, and photographic evidence.'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-[#07101e] p-1 rounded-2xl border border-cyan-950/80 shadow-inner">
          <button
            onClick={() => {
              setActiveTab('report');
              setSubmissionSuccess(null);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-heading font-bold transition-all ${
              activeTab === 'report'
                ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {language === 'hi' ? 'शिकायत दर्ज करें' : 'Report Anomaly'}
          </button>
          <button
            onClick={() => {
              setActiveTab('track');
              if (!trackedReport) handleTrackSearch('REP-2026-101');
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-heading font-bold transition-all ${
              activeTab === 'track'
                ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {language === 'hi' ? 'ट्रैकिंग (9 चरण)' : 'Track 9-Steps'}
          </button>
          <button
            onClick={() => setActiveTab('sources')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-heading font-bold transition-all ${
              activeTab === 'sources'
                ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {language === 'hi' ? 'जल स्रोत' : `Water Registry (${sources.length})`}
          </button>
        </div>
      </div>

      {/* TAB 1: REPORT ANOMALY */}
      {activeTab === 'report' && (
        <>
          {submissionSuccess ? (
            /* Confirmation Card */
            <div className="telemetry-panel rounded-3xl p-6 sm:p-10 text-center animate-fade-in border border-cyan-500/30">
              <div className="w-16 h-16 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-400 flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-2xl font-heading font-extrabold text-white">
                {submissionSuccess.isOfflineQueued
                  ? (language === 'hi' ? 'ऑफलाइन कतार में सुरक्षित' : 'Cached in Local Offline Queue')
                  : (language === 'hi' ? 'शिकायत सफलतापूर्वक दर्ज व क्लस्टर हुई!' : 'Report Ingested & Clustered!')}
              </h3>
              <p className="text-slate-300 text-sm max-w-lg mx-auto mt-2 leading-relaxed">
                {submissionSuccess.isOfflineQueued
                  ? (language === 'hi'
                      ? 'आपकी रिपोर्ट ऑफलाइन डिवाइस मेमोरी (IndexedDB) में सुरक्षित हो गई है। इंटरनेट मिलते ही जिला जल बोर्ड को स्वतः प्रेषित हो जाएगी।'
                      : 'Stored securely in local offline cache. Automatically synchronizes when network connectivity resumes.')
                  : `Assigned Ticket ID ${submissionSuccess.report?.id}. Clustered with ${submissionSuccess.cluster?.sourceId} via PostGIS ST_DWithin.`}
              </p>

              {!submissionSuccess.isOfflineQueued && submissionSuccess.report && (
                <div className="mt-6 max-w-md mx-auto bg-[#050b16] border border-cyan-900/40 rounded-2xl p-4 text-left font-mono text-xs space-y-2">
                  <div className="flex justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400">TICKET REF</span>
                    <span className="font-bold text-cyan-400">{submissionSuccess.report.id}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400">POSTGIS CLUSTER</span>
                    <span className="font-bold text-amber-400">
                      {submissionSuccess.cluster?.id} ({submissionSuccess.cluster?.reportsCount} reports)
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400">PRIORITY RISK SCORE</span>
                    <span className="font-bold text-rose-400">
                      {submissionSuccess.cluster?.riskScore} / 100 ({submissionSuccess.cluster?.riskLevel})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">TARGET SLA</span>
                    <span className="text-emerald-400 font-bold">
                      {submissionSuccess.cluster?.slaHours} Hours Maximum
                    </span>
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => {
                    setSubmissionSuccess(null);
                    setDescription('');
                    setHasVoiceMemo(false);
                  }}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-heading font-semibold transition-colors border border-slate-700"
                >
                  {language === 'hi' ? 'अन्य शिकायत दर्ज करें' : 'File Another Report'}
                </button>
                {!submissionSuccess.isOfflineQueued && (
                  <button
                    onClick={() => {
                      setActiveTab('track');
                      handleTrackSearch(submissionSuccess.report?.id);
                    }}
                    className="btn-hydraulic px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-500 text-white rounded-xl text-xs font-heading font-bold flex items-center gap-2"
                  >
                    <span>{language === 'hi' ? '9-चरण समाधान देखें' : 'Inspect 9-Step Journey'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Reporting Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Step 1: Identify Water Source */}
              <div className="telemetry-panel rounded-3xl p-5 sm:p-6 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-cyan-950 border border-cyan-500/40 text-cyan-400 flex items-center justify-center font-mono font-bold text-xs">
                      01
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-white text-base">
                        {language === 'hi' ? 'जल स्रोत की पहचान (QR एवं GPS)' : 'Identify Water Source (QR & GPS)'}
                      </h3>
                      <p className="text-[11px] text-slate-400 font-mono">
                        Gram Panchayat Asset Tagging & Spatial Coordinates
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsCameraScannerOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-950/80 border border-cyan-500 text-cyan-300 hover:bg-cyan-900 text-xs font-heading font-bold shadow-sm"
                  >
                    <Scan className="w-3.5 h-3.5" />
                    <span>{language === 'hi' ? 'कैमरा स्कैनर खोलें' : 'Scan Live QR'}</span>
                  </button>
                </div>

                {/* Known Water Source Quick Selector */}
                <div className="space-y-3">
                  <label className="block text-xs font-heading font-semibold text-slate-300">
                    {language === 'hi' ? 'त्वरित चयन (परीक्षण हेतु प्रमुख जल स्रोत):' : 'Select Registered Source or Tap on Placard:'}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {sources.slice(0, 3).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSource(s)}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          sourceId.toUpperCase() === s.id.toUpperCase()
                            ? 'bg-[#0c2438] border-cyan-400 ring-1 ring-cyan-400 shadow-md shadow-cyan-900/30'
                            : 'bg-[#060c18] border-cyan-950 hover:border-cyan-800'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="font-bold text-cyan-400">{s.id}</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded uppercase font-bold bg-slate-900 text-slate-300 border border-slate-800">
                            {s.type.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs font-heading font-bold text-slate-100 truncate mt-1">{s.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">{s.location.gramPanchayat}</p>
                      </button>
                    ))}
                  </div>

                  {/* Manual ID & GPS coordinate readouts */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-[11px] font-mono text-slate-400 mb-1">
                        QR SOURCE CODE (e.g. JS-RAJ-1084)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={sourceId}
                          onChange={(e) => setSourceId(e.target.value)}
                          placeholder="JS-RAJ-1084"
                          className="w-full bg-[#050b16] border border-cyan-950 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
                        />
                        <QrCode className="w-4 h-4 text-cyan-400 absolute right-3 top-2.5 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-slate-400 mb-1">
                        GPS LOCATION TELEMETRY
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          readOnly
                          value={`${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`}
                          className="w-full bg-[#050b16] border border-cyan-950 rounded-xl px-3 py-2 text-xs text-slate-300 font-mono"
                        />
                        <button
                          type="button"
                          onClick={handleUseCurrentLocation}
                          title="Get real-time device GPS"
                          className="px-3 py-2 bg-cyan-950 border border-cyan-800 text-cyan-300 hover:bg-cyan-900 rounded-xl text-xs font-mono font-medium flex items-center gap-1 shrink-0"
                        >
                          <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                          <span>GPS</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {selectedSource && (
                    <div className="bg-[#051120] border border-cyan-900/50 rounded-xl p-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                        <div>
                          <p className="text-cyan-200 font-bold">{selectedSource.name}</p>
                          <p className="text-slate-400 text-[11px]">{selectedSource.location.address}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                        {selectedSource.vulnerableFacility !== 'none'
                          ? `⚠️ Near ${selectedSource.vulnerableFacility}`
                          : 'Standard Village Point'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Select Water Problems */}
              <div className="telemetry-panel rounded-3xl p-5 sm:p-6 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-cyan-950 border border-cyan-500/40 text-cyan-400 flex items-center justify-center font-mono font-bold text-xs">
                      02
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-white text-base">
                        {language === 'hi' ? 'समस्या का प्रकार चुनें' : 'Water Quality Anomaly Observed'}
                      </h3>
                      <p className="text-[11px] text-slate-400 font-mono">
                        Sensory Observations & Clinical Symptoms
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-400 uppercase bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800">
                    Multi-Factor Input
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                        className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                          isChecked
                            ? issue.urgent
                              ? 'bg-rose-950/60 border-rose-500 ring-1 ring-rose-500 shadow-lg shadow-rose-950/50'
                              : 'bg-[#092238] border-cyan-400 ring-1 ring-cyan-400 shadow-md shadow-cyan-950/50'
                            : 'bg-[#060c18] border-cyan-950/80 hover:border-cyan-800'
                        }`}
                      >
                        <span className="text-xl shrink-0 mt-0.5">{issue.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4
                              className={`text-xs font-heading font-bold ${
                                isChecked ? (issue.urgent ? 'text-rose-300' : 'text-cyan-300') : 'text-slate-200'
                              }`}
                            >
                              {issue.title}
                            </h4>
                            {issue.urgent && (
                              <span className="animate-pulse text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-900 text-rose-200">
                                SLA 18H
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{issue.desc}</p>
                        </div>
                        <div
                          className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                            isChecked
                              ? issue.urgent
                                ? 'bg-rose-600 border-rose-400 text-white'
                                : 'bg-cyan-600 border-cyan-400 text-white'
                              : 'border-slate-800 bg-slate-900'
                          }`}
                        >
                          {isChecked && <CheckCircle className="w-3 h-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Urgency Level Chips */}
                <div className="mt-4 pt-4 border-t border-cyan-900/30">
                  <label className="block text-xs font-heading font-semibold text-slate-300 mb-2">
                    {language === 'hi' ? 'प्राथमिकता स्तर (गंभीरता):' : 'Severity & Priority Level:'}
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'low', label: 'Low', color: 'text-slate-300', bg: 'hover:border-slate-600' },
                      { id: 'medium', label: 'Medium', color: 'text-amber-400', bg: 'hover:border-amber-700' },
                      { id: 'high', label: 'High', color: 'text-orange-400', bg: 'hover:border-orange-700' },
                      { id: 'critical', label: 'Critical', color: 'text-rose-400', bg: 'hover:border-rose-700' },
                    ].map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setSeverity(lvl.id as any)}
                        className={`py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider border transition-all ${
                          severity === lvl.id
                            ? 'bg-slate-800 border-cyan-400 text-white shadow-md shadow-cyan-950/40 ring-1 ring-cyan-400'
                            : `bg-[#060c18] border-cyan-950/80 ${lvl.color} ${lvl.bg}`
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step 3: Photographic Evidence & Voice Note */}
              <div className="telemetry-panel rounded-3xl p-5 sm:p-6 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-cyan-950 border border-cyan-500/40 text-cyan-400 flex items-center justify-center font-mono font-bold text-xs">
                      03
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-white text-base">
                        {language === 'hi' ? 'फोटो साक्ष्य एवं वॉइस नोट' : 'Evidence Photo & Voice Memo'}
                      </h3>
                      <p className="text-[11px] text-slate-400 font-mono">
                        Geotagged Photo & Rural Voice Accessibility
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-400">Time & Geo Verification</span>
                </div>

                <div className="space-y-4">
                  {/* Photo Presets */}
                  <div>
                    <label className="block text-xs font-heading font-semibold text-slate-300 mb-2">
                      {language === 'hi' ? 'पानी की तस्वीर चुनें या अपलोड करें:' : 'Field Photographic Evidence:'}
                    </label>
                    <div className="grid grid-cols-3 gap-2.5 mb-3">
                      {PRESET_EVIDENCE_PHOTOS.map((p, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setPhotoUrl(p.url);
                            setCustomPhotoSelected(false);
                          }}
                          className={`relative rounded-2xl overflow-hidden border transition-all aspect-video group ${
                            photoUrl === p.url && !customPhotoSelected
                              ? 'border-cyan-400 ring-2 ring-cyan-400/40'
                              : 'border-cyan-950 hover:border-cyan-800'
                          }`}
                        >
                          <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent flex flex-col justify-end p-2">
                            <span className="text-[11px] font-heading font-bold text-white leading-tight">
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
                      className="w-full bg-[#050b16] border border-cyan-950 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono"
                    />
                  </div>

                  {/* Rural Accessibility: Voice Memo */}
                  <div className="bg-[#051120] border border-cyan-900/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                          isRecordingVoice
                            ? 'bg-rose-600 text-white animate-pulse'
                            : hasVoiceMemo
                            ? 'bg-emerald-950 border border-emerald-500 text-emerald-400'
                            : 'bg-cyan-950 border border-cyan-800 text-cyan-400'
                        }`}
                      >
                        {isRecordingVoice ? (
                          <Mic className="w-5 h-5 animate-bounce" />
                        ) : hasVoiceMemo ? (
                          <Volume2 className="w-5 h-5" />
                        ) : (
                          <Mic className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <h4 className="text-xs font-heading font-bold text-white">
                          {isRecordingVoice
                            ? (language === 'hi' ? 'रिकॉर्डिंग चालू है... बोलें' : 'Recording voice memo... Speak')
                            : hasVoiceMemo
                            ? (language === 'hi' ? 'वॉइस नोट रिकॉर्ड हो गया (0:04s)' : 'Voice Memo Attached (0:04s)')
                            : (language === 'hi' ? 'बोलकर शिकायत दर्ज करें (वॉइस नोट)' : 'Record Voice Complaint (Rural Dialect)')}
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          {language === 'hi'
                            ? 'ग्रामीण नागरिकों हेतु सुगम वॉइस इनपुट'
                            : 'Audio accessibility for rural citizens'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleVoiceRecord}
                      className={`px-4 py-2 rounded-xl text-xs font-heading font-bold flex items-center gap-1.5 transition-all ${
                        isRecordingVoice
                          ? 'bg-rose-600 text-white'
                          : hasVoiceMemo
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-600'
                          : 'bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800'
                      }`}
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>{isRecordingVoice ? 'Stop' : hasVoiceMemo ? 'Re-record' : 'Tap to Record'}</span>
                    </button>
                  </div>

                  {/* Text Observations */}
                  <div>
                    <label className="block text-xs font-heading font-semibold text-slate-300 mb-1">
                      {language === 'hi' ? 'अतिरिक्त विवरण / टिप्पणी:' : 'Description & Remarks:'}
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
                      className="w-full bg-[#050b16] border border-cyan-950 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  {/* Reporter Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-cyan-900/30">
                    <div>
                      <label className="block text-xs font-heading font-medium text-slate-400 mb-1">
                        {language === 'hi' ? 'आपका नाम (वैकल्पिक)' : 'Your Name (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={reporterName}
                        onChange={(e) => setReporterName(e.target.value)}
                        placeholder="e.g. Ramesh Chandra"
                        className="w-full bg-[#050b16] border border-cyan-950 rounded-xl px-3 py-2 text-xs text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-heading font-medium text-slate-400 mb-1">
                        {language === 'hi' ? 'मोबाइल नंबर (SMS समाधान सूचना हेतु)' : 'Mobile Phone (For Resolution SMS)'}
                      </label>
                      <input
                        type="text"
                        value={reporterPhone}
                        onChange={(e) => setReporterPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full bg-[#050b16] border border-cyan-950 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Hydraulic Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-hydraulic w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-cyan-600 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-heading font-extrabold text-sm shadow-xl flex items-center justify-center gap-2.5 transition-all disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Executing PostGIS ST_DWithin Geospatial Clustering...</span>
                ) : isOffline ? (
                  <>
                    <Upload className="w-5 h-5 text-slate-950" />
                    <span>Store In Offline SQLite Queue</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5 text-slate-950" />
                    <span>
                      {language === 'hi'
                        ? 'सत्यापित शिकायत दर्ज करें (ST_DWithin क्लस्टरिंग)'
                        : 'Submit Verified Water Quality Incident'}
                    </span>
                  </>
                )}
              </button>
            </form>
          )}
        </>
      )}

      {/* TAB 2: TRACK STATUS / 9-STEP WORKFLOW */}
      {activeTab === 'track' && (
        <div className="space-y-6">
          <div className="telemetry-panel rounded-3xl p-6 shadow-xl">
            <h3 className="font-heading font-extrabold text-white text-lg mb-1">
              {language === 'hi' ? 'शिकायत समाधान ट्रैकिंग' : 'Track Water Quality Complaint'}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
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
                  className="w-full bg-[#050b16] border border-cyan-950 rounded-xl pl-3 pr-9 py-2.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                />
                <Search className="w-4 h-4 text-cyan-400 absolute right-3 top-3" />
              </div>
              <button
                onClick={() => handleTrackSearch(trackQuery)}
                disabled={isSearchingTrack}
                className="btn-hydraulic px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-heading font-bold"
              >
                {isSearchingTrack ? 'Searching...' : 'Track Ticket'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-slate-400 font-mono">
              <span>Demo Tickets:</span>
              {['REP-2026-101', 'REP-2026-201', 'REP-2026-301'].map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    setTrackQuery(id);
                    handleTrackSearch(id);
                  }}
                  className="text-cyan-400 hover:text-cyan-300 underline"
                >
                  {id}
                </button>
              ))}
            </div>
          </div>

          {trackingError && (
            <div className="p-4 bg-rose-950/40 border border-rose-800 rounded-2xl text-xs text-rose-300">
              {trackingError}
            </div>
          )}

          {trackedReport && (
            <div className="telemetry-panel rounded-3xl p-6 shadow-2xl space-y-6 animate-fade-in border border-cyan-500/20">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cyan-900/40 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-lg text-cyan-400">{trackedReport.id}</span>
                    <span
                      className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold uppercase ${
                        trackedReport.status === 'verified_closed'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-amber-950 text-amber-400 border border-amber-800'
                      }`}
                    >
                      {trackedReport.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h4 className="text-base font-heading font-bold text-white mt-1">
                    {trackedReport.source?.name || 'Water Source ' + trackedReport.sourceId}
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Reported on {new Date(trackedReport.reportedAt).toLocaleString()} by {trackedReport.reporterName}
                  </p>
                </div>

                {trackedReport.cluster && (
                  <div className="bg-[#050b16] border border-cyan-900/50 rounded-2xl p-3 text-right">
                    <div className="text-[10px] font-mono text-slate-400">PostGIS ST_DWithin Cluster</div>
                    <div className="font-mono font-bold text-sm text-amber-400">{trackedReport.cluster.id}</div>
                    <div className="text-xs text-rose-400 font-bold font-mono mt-0.5">
                      Risk Index: {trackedReport.cluster.riskScore} / 100
                    </div>
                  </div>
                )}
              </div>

              {/* 9-Step Accountable Resolution Journey */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-400 mb-4 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span>9-Step Accountable Resolution Journey (SIH 2026 Core Workflow)</span>
                </h4>

                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-cyan-950">
                  {[
                    {
                      step: 1,
                      title: '1. REPORT: Issue Observed by Citizen',
                      desc: `Problems: ${trackedReport.issues.map((i: string) => i.replace('_', ' ')).join(', ')}`,
                      done: true,
                      badge: 'Geotagged & Photo Stamped',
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
                      badge: 'SHA-256 Stamped',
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
                        ? `Dispatched to ${trackedReport.assignedWorkerName} (Certified Jal Sahayak)`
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
                        ? `Remedy: ${trackedReport.cluster.resolution.remedyType.replace('_', ' ')}. Post-repair chlorine brought to ${trackedReport.cluster.resolution.postRepairFTK?.residualChlorine || 0.4} mg/L (Safe).`
                        : 'Pending chemical dosing & pipe maintenance',
                      done: ['repaired', 'verified_closed'].includes(trackedReport.status),
                      badge: trackedReport.cluster?.resolution ? 'Potable Safe' : 'Pending',
                    },
                    {
                      step: 9,
                      title: '9. INFORM: Verified Closure & Feedback Loop',
                      desc:
                        trackedReport.status === 'verified_closed'
                          ? 'District Water Quality Officer verified closure. Automated SMS broadcast to reported citizens.'
                          : 'Awaiting authority administrative sign-off',
                      done: trackedReport.status === 'verified_closed',
                      badge: trackedReport.status === 'verified_closed' ? 'Certified Closed' : 'Pending Sign-Off',
                    },
                  ].map((item) => (
                    <div key={item.step} className="relative flex items-start gap-3">
                      <div
                        className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ring-4 ring-[#050b16] ${
                          item.done
                            ? 'bg-cyan-400 text-black font-extrabold shadow-[0_0_8px_rgba(6,182,212,0.6)]'
                            : 'bg-slate-900 text-slate-500 border border-slate-800'
                        }`}
                      >
                        {item.done ? '✓' : item.step}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center justify-between text-xs font-heading">
                          <span className={`font-bold ${item.done ? 'text-white' : 'text-slate-500'}`}>
                            {item.title}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#061224] text-cyan-300 border border-cyan-900/60">
                            {item.badge}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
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
        <div className="space-y-4">
          <div className="telemetry-panel rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
            <div className="relative flex-1">
              <input
                type="text"
                value={sourceSearch}
                onChange={(e) => setSourceSearch(e.target.value)}
                placeholder="Search by ID, name, or Gram Panchayat..."
                className="w-full bg-[#050b16] border border-cyan-950 rounded-xl pl-3 pr-8 py-2 text-xs text-slate-200 placeholder-slate-500"
              />
              <Search className="w-3.5 h-3.5 text-cyan-400 absolute right-3 top-2.5" />
            </div>

            <div className="flex items-center gap-1.5 bg-[#050b16] p-1 rounded-xl border border-cyan-950">
              <button
                onClick={() => setSourceFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-heading font-semibold ${
                  sourceFilter === 'all' ? 'bg-cyan-600 text-white' : 'text-slate-400'
                }`}
              >
                All ({sources.length})
              </button>
              <button
                onClick={() => setSourceFilter('safe')}
                className={`px-3 py-1 rounded-lg text-xs font-heading font-semibold ${
                  sourceFilter === 'safe' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                }`}
              >
                Safe
              </button>
              <button
                onClick={() => setSourceFilter('alert')}
                className={`px-3 py-1 rounded-lg text-xs font-heading font-semibold ${
                  sourceFilter === 'alert' ? 'bg-amber-600 text-white' : 'text-slate-400'
                }`}
              >
                Alerts
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredSources.map((source) => (
              <div
                key={source.id}
                className="telemetry-panel telemetry-panel-hover rounded-2xl p-4 transition-all shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-cyan-400">{source.id}</span>
                    <h4 className="font-heading font-bold text-sm text-white mt-0.5">{source.name}</h4>
                    <p className="text-xs text-slate-400">{source.location.address}</p>
                  </div>
                  <span
                    className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${
                      source.status === 'safe'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : source.status === 'contaminated'
                        ? 'bg-rose-950 text-rose-300 border border-rose-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {source.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-3 pt-3 border-t border-cyan-900/40 grid grid-cols-3 gap-2 text-center text-xs font-mono">
                  <div className="bg-[#050b16] p-2 rounded-xl border border-cyan-950">
                    <span className="text-[10px] text-slate-500 block">pH Value</span>
                    <span className="font-bold text-cyan-300">{source.lastFTKResult?.ph || '7.2'}</span>
                  </div>
                  <div className="bg-[#050b16] p-2 rounded-xl border border-cyan-950">
                    <span className="text-[10px] text-slate-500 block">Turbidity</span>
                    <span className="font-bold text-cyan-300">{source.lastFTKResult?.turbidity || '1.0'} NTU</span>
                  </div>
                  <div className="bg-[#050b16] p-2 rounded-xl border border-cyan-950">
                    <span className="text-[10px] text-slate-500 block">Chlorine</span>
                    <span className="font-bold text-cyan-300">{source.lastFTKResult?.residualChlorine || '0.4'} mg/L</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    Serves: <strong className="text-white">{source.populationServed} citizens</strong>
                  </span>
                  <button
                    onClick={() => {
                      setSourceId(source.id);
                      setLat(source.location.latitude);
                      setLng(source.location.longitude);
                      setAddress(source.location.address);
                      setActiveTab('report');
                    }}
                    className="text-cyan-400 hover:text-cyan-300 font-heading font-bold flex items-center gap-1"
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

      {/* CAMERA QR SCANNER HUD MODAL */}
      {isCameraScannerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="telemetry-panel rounded-3xl w-full max-w-md p-6 border border-cyan-500/50 shadow-2xl relative overflow-hidden">
            {/* Viewfinder Scanlines & Radar Sweep */}
            <div className="flex items-center justify-between mb-4 border-b border-cyan-900/50 pb-3">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-cyan-400 animate-pulse" />
                <h3 className="font-heading font-bold text-white text-base">
                  Live Water Source QR Camera HUD
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCameraScannerOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Simulated Live Viewfinder */}
            <div className="relative aspect-square w-full rounded-2xl bg-black border-2 border-cyan-500/60 overflow-hidden flex items-center justify-center">
              {/* Scanline Effect */}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/20 to-transparent h-16 w-full animate-pulse-slow"></div>

              {/* Viewfinder Target Reticle */}
              <div className="relative w-48 h-48 border-2 border-dashed border-cyan-400/70 rounded-2xl flex items-center justify-center">
                <span className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-400"></span>
                <span className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-400"></span>
                <span className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-400"></span>
                <span className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-400"></span>
                <QrCode className="w-24 h-24 text-cyan-400/40 animate-pulse" />
              </div>

              <div className="absolute bottom-3 text-center w-full">
                <span className="text-[10px] font-mono text-cyan-300 bg-black/70 px-3 py-1 rounded-full border border-cyan-800">
                  ALIGN QR CODE WITHIN HUD FRAME
                </span>
              </div>
            </div>

            {/* Quick Test QR Taps */}
            <div className="mt-4 space-y-2">
              <span className="text-[11px] font-mono text-slate-400 block">
                Tap to Simulate Live Optical Camera Scan:
              </span>
              <div className="grid grid-cols-2 gap-2">
                {sources.slice(0, 4).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      handleSelectSource(s);
                      setIsCameraScannerOpen(false);
                    }}
                    className="p-2 rounded-xl bg-[#061224] border border-cyan-900/60 hover:border-cyan-400 text-left text-xs transition-all"
                  >
                    <span className="font-mono font-bold text-cyan-400 block">{s.id}</span>
                    <span className="text-slate-300 truncate block text-[11px]">{s.name}</span>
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
