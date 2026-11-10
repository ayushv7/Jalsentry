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
  Camera,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Search,
  Navigation,
  Clock,
  Send,
  Droplet,
  CheckCircle,
  XCircle,
  Layers,
  ChevronRight,
  Info,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface CitizenPortalProps {
  sources: WaterSource[];
  clusters: IncidentCluster[];
  onReportSubmitted: (result: { report?: CitizenReport; cluster?: IncidentCluster; isOfflineQueued?: boolean }) => void;
  isOffline: boolean;
}

const PRESET_EVIDENCE_PHOTOS = [
  {
    label: 'Brown Turbid Water',
    url: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop',
  },
  {
    label: 'Broken Pipe / Sewage Pool',
    url: 'https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?w=600&auto=format&fit=crop',
  },
  {
    label: 'Sediment in Glass',
    url: 'https://images.unsplash.com/photo-1617155093730-a8bf47be792d?w=600&auto=format&fit=crop',
  },
];

export const CitizenPortal: React.FC<CitizenPortalProps> = ({
  sources,
  clusters,
  onReportSubmitted,
  isOffline,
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

  // Tracking State
  const [trackQuery, setTrackQuery] = useState<string>('REP-2026-101');
  const [trackedReport, setTrackedReport] = useState<any | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [isSearchingTrack, setIsSearchingTrack] = useState<boolean>(false);

  // Source Search State
  const [sourceSearch, setSourceSearch] = useState<string>('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');

  // Match Source helper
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
          // Fallback to Jaipur Bagru coordinates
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
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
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

  // Filter sources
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
      {/* Navigation Sub-Tabs */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Citizen Water Portal</span>
            {isOffline && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-950 text-amber-400 border border-amber-800">
                Offline Mode Active
              </span>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Report drinking water contamination with GPS, QR ID, and photo evidence.
          </p>
        </div>

        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => {
              setActiveTab('report');
              setSubmissionSuccess(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'report' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Report Issue
          </button>
          <button
            onClick={() => {
              setActiveTab('track');
              if (!trackedReport) handleTrackSearch('REP-2026-101');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'track' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Track Status
          </button>
          <button
            onClick={() => setActiveTab('sources')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'sources' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Water Points ({sources.length})
          </button>
        </div>
      </div>

      {/* TAB 1: REPORT ISSUE */}
      {activeTab === 'report' && (
        <>
          {submissionSuccess ? (
            /* Successful Submission Confirmation */
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 text-center animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-950 border border-emerald-600/40 text-emerald-400 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-white">
                {submissionSuccess.isOfflineQueued
                  ? 'Report Queued in Local Offline Cache'
                  : 'Incident Registered & Clustered!'}
              </h3>
              <p className="text-slate-300 text-sm max-w-lg mx-auto mt-2">
                {submissionSuccess.isOfflineQueued
                  ? 'Your report has been saved to your offline device queue (SQLite / IndexedDB). It will be automatically synchronized with the district water authority once network connectivity is re-established.'
                  : `Your water quality incident has been registered under ticket ${submissionSuccess.report?.id}. Our PostGIS spatial engine clustered this report with local water source ${submissionSuccess.cluster?.sourceId}.`}
              </p>

              {!submissionSuccess.isOfflineQueued && submissionSuccess.report && (
                <div className="mt-6 max-w-md mx-auto bg-slate-950 border border-slate-800 rounded-xl p-4 text-left">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-2">
                    <span className="text-xs text-slate-400">Report Reference</span>
                    <span className="text-xs font-mono font-bold text-sky-400">{submissionSuccess.report.id}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-2">
                    <span className="text-xs text-slate-400">Linked Incident Cluster</span>
                    <span className="text-xs font-mono font-bold text-amber-400">
                      {submissionSuccess.cluster?.id} ({submissionSuccess.cluster?.reportsCount} reports)
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-2">
                    <span className="text-xs text-slate-400">Calculated Risk Score</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-700">
                      {submissionSuccess.cluster?.riskScore} / 100 ({submissionSuccess.cluster?.riskLevel})
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-400">SLA Response Window</span>
                    <span className="text-xs text-slate-200 font-semibold">
                      Within {submissionSuccess.cluster?.slaHours} Hours
                    </span>
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => {
                    setSubmissionSuccess(null);
                    setDescription('');
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  File Another Report
                </button>
                {!submissionSuccess.isOfflineQueued && (
                  <button
                    onClick={() => {
                      setActiveTab('track');
                      handleTrackSearch(submissionSuccess.report?.id);
                    }}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <span>Track 9-Step Timeline</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Reporting Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Step 1: Water Source Identification (QR & GPS) */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-sky-950 border border-sky-800 text-sky-400 flex items-center justify-center font-bold text-xs">
                      1
                    </div>
                    <h3 className="font-bold text-white text-base">Identify Water Source</h3>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">GPS & QR Tagging</span>
                </div>

                <div className="space-y-4">
                  {/* Quick Preset Selector for SIH Demonstration */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2">
                      Scan QR Code or Select Known Gram Panchayat Water Point:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {sources.slice(0, 3).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectSource(s)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            sourceId.toUpperCase() === s.id.toUpperCase()
                              ? 'bg-sky-950/60 border-sky-500 ring-1 ring-sky-500/30'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="font-mono text-sky-400">{s.id}</span>
                            <span
                              className={`text-[9px] px-1.5 py-0.2 rounded uppercase ${
                                s.status === 'safe'
                                  ? 'bg-emerald-950 text-emerald-400'
                                  : 'bg-amber-950 text-amber-400'
                              }`}
                            >
                              {s.type.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-200 font-semibold truncate mt-1">{s.name}</p>
                          <p className="text-[11px] text-slate-400 truncate">{s.location.gramPanchayat}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Manual / QR Code Input */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">
                        Water Source QR Identifier (Optional)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={sourceId}
                          onChange={(e) => setSourceId(e.target.value)}
                          placeholder="e.g. JS-RAJ-1084"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
                        />
                        <QrCode className="w-4 h-4 text-sky-400 absolute right-3 top-3 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">
                        GPS Location (Lat, Long)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          readOnly
                          value={`${lat.toFixed(4)}, ${lng.toFixed(4)}`}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-300 font-mono"
                        />
                        <button
                          type="button"
                          onClick={handleUseCurrentLocation}
                          title="Acquire device GPS coordinates"
                          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium flex items-center gap-1 shrink-0"
                        >
                          <Navigation className="w-3.5 h-3.5 text-sky-400" />
                          <span className="hidden sm:inline">GPS</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {selectedSource && (
                    <div className="bg-sky-950/30 border border-sky-800/60 rounded-xl p-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
                        <div>
                          <p className="text-sky-200 font-semibold">{selectedSource.name}</p>
                          <p className="text-slate-400 text-[11px]">{selectedSource.location.address}</p>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-sky-900/60 text-sky-300">
                        {selectedSource.vulnerableFacility !== 'none'
                          ? `⚠️ Near ${selectedSource.vulnerableFacility}`
                          : 'Community Tap'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Water Quality Issues Observed */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-sky-950 border border-sky-800 text-sky-400 flex items-center justify-center font-bold text-xs">
                      2
                    </div>
                    <h3 className="font-bold text-white text-base">Select Water Problems Observed</h3>
                  </div>
                  <span className="text-xs text-slate-400">Multi-select</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      id: 'discoloration_turbid' as IssueCategory,
                      title: 'Discoloration / Turbidity',
                      desc: 'Muddy, yellow, brownish, or red-rust water',
                      icon: '🟤',
                    },
                    {
                      id: 'foul_odour' as IssueCategory,
                      title: 'Foul / Sewage Odour',
                      desc: 'Rotten eggs, sewage, chemical or stagnant smell',
                      icon: '🦨',
                    },
                    {
                      id: 'chemical_taste' as IssueCategory,
                      title: 'Chemical / Saline Taste',
                      desc: 'Metallic, bitter, highly saline or medicinal taste',
                      icon: '🧂',
                    },
                    {
                      id: 'pipe_leakage_sewage' as IssueCategory,
                      title: 'Pipeline Leakage / Sewage Mixing',
                      desc: 'Damaged main pipe adjacent to drainage canal',
                      icon: '🚰',
                    },
                    {
                      id: 'health_symptoms' as IssueCategory,
                      title: 'Health Symptoms / Illness',
                      desc: 'Diarrhea, vomiting, cramps in family or neighbors',
                      icon: '⚠️',
                    },
                    {
                      id: 'pump_breakdown' as IssueCategory,
                      title: 'Pump Mechanical Failure',
                      desc: 'No discharge, rusted pump head, mechanical fault',
                      icon: '⚙️',
                    },
                  ].map((issue) => {
                    const isChecked = selectedIssues.includes(issue.id);
                    return (
                      <button
                        key={issue.id}
                        type="button"
                        onClick={() => toggleIssue(issue.id)}
                        className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                          isChecked
                            ? 'bg-sky-950/70 border-sky-500 shadow-sm'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-lg">{issue.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-xs font-bold leading-tight ${
                              isChecked ? 'text-sky-300' : 'text-slate-200'
                            }`}
                          >
                            {issue.title}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{issue.desc}</p>
                        </div>
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                            isChecked ? 'bg-sky-600 border-sky-500 text-white' : 'border-slate-700 bg-slate-900'
                          }`}
                        >
                          {isChecked && <CheckCircle className="w-3 h-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Urgency Level */}
                <div className="mt-4 pt-4 border-t border-slate-800">
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    Severity Level (Subjective Assessment):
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
                        className={`py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all ${
                          severity === lvl.id
                            ? 'bg-slate-800 border-sky-500 text-white ring-1 ring-sky-500/40'
                            : `bg-slate-950 border-slate-800 ${lvl.color} ${lvl.bg}`
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step 3: Photographic Evidence & Description */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-sky-950 border border-sky-800 text-sky-400 flex items-center justify-center font-bold text-xs">
                      3
                    </div>
                    <h3 className="font-bold text-white text-base">Evidence & Additional Notes</h3>
                  </div>
                  <span className="text-xs text-slate-400">Photo & Details</span>
                </div>

                <div className="space-y-4">
                  {/* Photo Evidence Picker */}
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">
                      Upload Incident Photo or Select Realistic Sample:
                    </label>
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      {PRESET_EVIDENCE_PHOTOS.map((p, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setPhotoUrl(p.url);
                            setCustomPhotoSelected(false);
                          }}
                          className={`relative rounded-xl overflow-hidden border transition-all aspect-video group ${
                            photoUrl === p.url && !customPhotoSelected
                              ? 'border-sky-500 ring-2 ring-sky-500/40'
                              : 'border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent flex items-end p-1.5">
                            <span className="text-[10px] font-medium text-white truncate">{p.label}</span>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={photoUrl}
                        onChange={(e) => {
                          setPhotoUrl(e.target.value);
                          setCustomPhotoSelected(true);
                        }}
                        placeholder="Image URL or Base64 Photo"
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono"
                      />
                    </div>
                  </div>

                  {/* Incident Description */}
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Observations / Remarks
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe what you observed (e.g., pipeline broken near open drain, water smells rotten, children feeling unwell)..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  {/* Reporter Contact */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">
                        Your Name (Optional / Anonymous)
                      </label>
                      <input
                        type="text"
                        value={reporterName}
                        onChange={(e) => setReporterName(e.target.value)}
                        placeholder="e.g. Ramesh Chandra"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1">
                        Mobile Phone (For Resolution SMS Updates)
                      </label>
                      <input
                        type="text"
                        value={reporterPhone}
                        onChange={(e) => setReporterPhone(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white font-extrabold text-sm shadow-lg shadow-sky-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Registering Incident with PostGIS Geo-Clustering...</span>
                ) : isOffline ? (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Save to Offline SQLite Queue</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Verified Incident Report</span>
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
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
            <h3 className="font-bold text-white text-base mb-1">Track Water Quality Complaint</h3>
            <p className="text-xs text-slate-400 mb-4">
              Enter your ticket ID to inspect the 9-step accountable resolution trail from initial citizen report to certified closure.
            </p>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="e.g. REP-2026-101"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3 pr-9 py-2.5 text-sm text-slate-100 font-mono focus:outline-none focus:border-sky-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" />
              </div>
              <button
                onClick={() => handleTrackSearch(trackQuery)}
                disabled={isSearchingTrack}
                className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition-colors"
              >
                {isSearchingTrack ? 'Searching...' : 'Track Ticket'}
              </button>
            </div>

            {/* Quick Demo ID pills */}
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-slate-400">
              <span>Try Demo IDs:</span>
              {['REP-2026-101', 'REP-2026-201', 'REP-2026-301'].map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    setTrackQuery(id);
                    handleTrackSearch(id);
                  }}
                  className="font-mono text-sky-400 hover:text-sky-300 underline"
                >
                  {id}
                </button>
              ))}
            </div>
          </div>

          {trackingError && (
            <div className="p-4 bg-rose-950/40 border border-rose-800 rounded-xl text-xs text-rose-300">
              {trackingError}
            </div>
          )}

          {trackedReport && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 animate-fade-in">
              {/* Ticket Summary Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-lg text-sky-400">{trackedReport.id}</span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase ${
                        trackedReport.status === 'verified_closed'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : trackedReport.status === 'repaired'
                          ? 'bg-cyan-950 text-cyan-400 border border-cyan-800'
                          : 'bg-amber-950 text-amber-400 border border-amber-800'
                      }`}
                    >
                      {trackedReport.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 font-semibold mt-1">
                    {trackedReport.source?.name || 'Water Source ' + trackedReport.sourceId}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Reported by {trackedReport.reporterName} on{' '}
                    {new Date(trackedReport.reportedAt).toLocaleString()}
                  </p>
                </div>

                {trackedReport.cluster && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-right">
                    <div className="text-[11px] text-slate-400">PostGIS Incident Cluster</div>
                    <div className="font-mono font-bold text-sm text-amber-400">{trackedReport.cluster.id}</div>
                    <div className="text-xs text-rose-400 font-semibold mt-0.5">
                      Risk Score: {trackedReport.cluster.riskScore} / 100 ({trackedReport.cluster.riskLevel})
                    </div>
                  </div>
                )}
              </div>

              {/* 9-Step Accountable Resolution Journey from Presentation */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
                  Accountable 9-Step Resolution Journey
                </h4>

                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                  {[
                    {
                      step: 1,
                      title: '1. REPORT: Issue Observed',
                      desc: `Issues: ${trackedReport.issues.map((i: string) => i.replace('_', ' ')).join(', ')}`,
                      done: true,
                      date: new Date(trackedReport.reportedAt).toLocaleTimeString(),
                    },
                    {
                      step: 2,
                      title: '2. IDENTIFY: GPS & Water Source Registry',
                      desc: `Matched to ${trackedReport.sourceId || 'Local Point'} (${trackedReport.matchedDistanceMeters || 12}m distance)`,
                      done: true,
                      date: '+5s',
                    },
                    {
                      step: 3,
                      title: '3. EVIDENCE: Photo & Timestamp Geotag',
                      desc: trackedReport.photoUrl ? 'Verified evidence photograph recorded.' : 'GPS geotag confirmed.',
                      done: true,
                      date: '+10s',
                    },
                    {
                      step: 4,
                      title: '4. GROUP: Spatial ST_DWithin Clustering',
                      desc: `Clustered with ${trackedReport.cluster?.reportsCount || 1} complaints within geographic radius`,
                      done: !!trackedReport.clusterId,
                      date: '+1m',
                    },
                    {
                      step: 5,
                      title: '5. PRIORITIZE: Multi-factor Risk Scoring',
                      desc: `Risk score evaluated at ${trackedReport.cluster?.riskScore || 75}/100. SLA: ${trackedReport.cluster?.slaHours || 24}h target.`,
                      done: !!trackedReport.clusterId,
                      date: '+2m',
                    },
                    {
                      step: 6,
                      title: '6. ACTION: Field Worker Dispatched',
                      desc: trackedReport.assignedWorkerName
                        ? `Assigned to ${trackedReport.assignedWorkerName} (Field Inspector)`
                        : 'Awaiting technician assignment',
                      done: ['assigned', 'investigating', 'repaired', 'verified_closed'].includes(trackedReport.status),
                      date: trackedReport.assignedWorkerName ? 'Dispatched' : 'Pending',
                    },
                    {
                      step: 7,
                      title: '7. VERIFY: Field Inspection & FTK Testing',
                      desc: trackedReport.cluster?.resolution
                        ? `FTK Verdict: ${trackedReport.cluster.resolution.initialFTK.overallVerdict} (pH: ${trackedReport.cluster.resolution.initialFTK.ph}, Cl: ${trackedReport.cluster.resolution.initialFTK.residualChlorine} mg/L)`
                        : 'Inspector testing water parameters using BIS 10500 Field Kit',
                      done: ['repaired', 'verified_closed'].includes(trackedReport.status),
                      date: trackedReport.cluster?.resolution ? 'Tested' : 'In Field',
                    },
                    {
                      step: 8,
                      title: '8. CLOSURE: Remediation & Post-Repair FTK',
                      desc: trackedReport.cluster?.resolution
                        ? `Remedy Applied: ${trackedReport.cluster.resolution.remedyType.replace('_', ' ')}. ${trackedReport.cluster.resolution.actionTaken}`
                        : 'Pending corrective chemical/pipe maintenance',
                      done: ['repaired', 'verified_closed'].includes(trackedReport.status),
                      date: trackedReport.cluster?.resolution ? 'Repaired' : 'Pending',
                    },
                    {
                      step: 9,
                      title: '9. INFORM: Verified Closure & Feedback',
                      desc:
                        trackedReport.status === 'verified_closed'
                          ? 'District Water Quality Officer certified closure. Citizen resolution SMS broadcasted.'
                          : 'Awaiting final administrative sign-off',
                      done: trackedReport.status === 'verified_closed',
                      date: trackedReport.status === 'verified_closed' ? 'Completed' : 'Pending Sign-off',
                    },
                  ].map((item) => (
                    <div key={item.step} className="relative flex items-start gap-3">
                      <div
                        className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-4 ring-slate-900 ${
                          item.done
                            ? 'bg-emerald-500 text-slate-950 font-extrabold'
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                        }`}
                      >
                        {item.done ? '✓' : item.step}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-bold ${item.done ? 'text-white' : 'text-slate-500'}`}>
                            {item.title}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">{item.date}</span>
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
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
            <div className="relative flex-1">
              <input
                type="text"
                value={sourceSearch}
                onChange={(e) => setSourceSearch(e.target.value)}
                placeholder="Search by ID, name, or Gram Panchayat..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3 pr-8 py-2 text-xs text-slate-200 placeholder-slate-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setSourceFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  sourceFilter === 'all' ? 'bg-sky-600 text-white' : 'text-slate-400'
                }`}
              >
                All ({sources.length})
              </button>
              <button
                onClick={() => setSourceFilter('safe')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  sourceFilter === 'safe' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                }`}
              >
                Safe
              </button>
              <button
                onClick={() => setSourceFilter('alert')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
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
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 hover:border-slate-700 transition-all shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-sky-400">{source.id}</span>
                    <h4 className="font-bold text-sm text-white mt-0.5">{source.name}</h4>
                    <p className="text-xs text-slate-400">{source.location.address}</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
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

                <div className="mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/50">
                    <span className="text-[10px] text-slate-400 block">pH Level</span>
                    <span className="font-bold text-slate-200">{source.lastFTKResult?.ph || '7.2'}</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/50">
                    <span className="text-[10px] text-slate-400 block">Turbidity</span>
                    <span className="font-bold text-slate-200">
                      {source.lastFTKResult?.turbidity || '1.0'} NTU
                    </span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-xl border border-slate-800/50">
                    <span className="text-[10px] text-slate-400 block">Chlorine</span>
                    <span className="font-bold text-slate-200">
                      {source.lastFTKResult?.residualChlorine || '0.4'} mg/L
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    Serves: <strong>{source.populationServed} citizens</strong>
                  </span>
                  <button
                    onClick={() => {
                      setSourceId(source.id);
                      setLat(source.location.latitude);
                      setLng(source.location.longitude);
                      setAddress(source.location.address);
                      setActiveTab('report');
                    }}
                    className="text-sky-400 hover:text-sky-300 font-bold flex items-center gap-1"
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
    </div>
  );
};
