import { useState } from 'react';
import type { IssueCategory, WaterSource } from '../../types';

export const ISSUES: { id: IssueCategory; icon: string; urgent?: boolean }[] = [
  { id: 'discoloration_turbid', icon: '🟤' },
  { id: 'foul_odour', icon: '🦨' },
  { id: 'chemical_taste', icon: '🧂' },
  { id: 'pipe_leakage_sewage', icon: '🚰' },
  { id: 'health_symptoms', icon: '⚠️', urgent: true },
  { id: 'pump_breakdown', icon: '⚙️' },
];

export const PRESET_PHOTOS = [
  { key: 'citizen.photo.turbid', url: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop' },
  { key: 'citizen.photo.sewage', url: 'https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?w=600&auto=format&fit=crop' },
  { key: 'citizen.photo.sediment', url: 'https://images.unsplash.com/photo-1617155093730-a8bf47be792d?w=600&auto=format&fit=crop' },
] as const;

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export function useReportDraft() {
  const [sourceId, setSourceId] = useState('JS-RAJ-1084');
  const [lat, setLat] = useState(26.9124);
  const [lng, setLng] = useState(75.7873);
  const [address, setAddress] = useState('Central Village Chaupal, Bagru');
  const [issues, setIssues] = useState<IssueCategory[]>(['discoloration_turbid']);
  const [severity, setSeverity] = useState<Severity>('high');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>(PRESET_PHOTOS[0].url);
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [hasVoiceMemo, setHasVoiceMemo] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const selectSource = (s: WaterSource) => {
    setSourceId(s.id);
    setLat(s.location.latitude);
    setLng(s.location.longitude);
    setAddress(s.location.address);
  };

  const toggleIssue = (issue: IssueCategory) => {
    setIssues((prev) => {
      if (!prev.includes(issue)) return [...prev, issue];
      return prev.length > 1 ? prev.filter((i) => i !== issue) : prev;
    });
  };

  const setLocation = (latitude: number, longitude: number, addr: string) => {
    setLat(latitude);
    setLng(longitude);
    setAddress(addr);
  };

  const resetAfterSubmit = () => {
    setDescription('');
    setHasVoiceMemo(false);
    setStep(1);
  };

  return {
    sourceId,
    setSourceId,
    lat,
    lng,
    address,
    setLocation,
    issues,
    toggleIssue,
    severity,
    setSeverity,
    description,
    setDescription,
    photoUrl,
    setPhotoUrl,
    reporterName,
    setReporterName,
    reporterPhone,
    setReporterPhone,
    hasVoiceMemo,
    setHasVoiceMemo,
    step,
    setStep,
    selectSource,
    resetAfterSubmit,
  };
}

export type ReportDraft = ReturnType<typeof useReportDraft>;
