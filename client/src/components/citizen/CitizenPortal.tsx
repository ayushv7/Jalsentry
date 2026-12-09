import React, { useState } from 'react';
import { WifiOff } from 'lucide-react';
import type { WaterSource } from '../../types';
import { useT } from '../../i18n';
import { Badge, SegmentedControl } from '../ui';
import { ReportWizard, type SubmitResult } from './ReportWizard';
import { SourceDirectory } from './SourceDirectory';
import { TrackStatus } from './TrackStatus';
import { useReportDraft } from './useReportDraft';

type Tab = 'report' | 'track' | 'sources';

interface CitizenPortalProps {
  sources: WaterSource[];
  isOffline: boolean;
  onReportSubmitted: (result: SubmitResult) => void;
}

export const CitizenPortal: React.FC<CitizenPortalProps> = ({ sources, isOffline, onReportSubmitted }) => {
  const { t } = useT();
  const [tab, setTab] = useState<Tab>('report');
  const [trackId, setTrackId] = useState('REP-2026-101');
  const draft = useReportDraft();

  return (
    <div className="flex flex-col gap-6 text-base">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold text-fg">{t('citizen.title')}</h1>
          {isOffline && (
            <Badge variant="warning" icon={WifiOff}>
              {t('header.offline')}
            </Badge>
          )}
        </div>
        <p className="mt-1 text-base text-muted">{t('citizen.subtitle')}</p>
      </div>

      <SegmentedControl
        fullWidth
        size="lg"
        label={t('citizen.tabs.label')}
        value={tab}
        onChange={setTab}
        options={[
          { value: 'report', label: t('citizen.tabs.report') },
          { value: 'track', label: t('citizen.tabs.track') },
          { value: 'sources', label: t('citizen.tabs.sources') },
        ]}
      />

      {tab === 'report' && (
        <ReportWizard
          draft={draft}
          sources={sources}
          isOffline={isOffline}
          onReportSubmitted={onReportSubmitted}
          onTrack={(id) => {
            setTrackId(id);
            setTab('track');
          }}
        />
      )}
      {tab === 'track' && <TrackStatus initialId={trackId} />}
      {tab === 'sources' && (
        <SourceDirectory
          sources={sources}
          onReport={(s) => {
            draft.selectSource(s);
            draft.setStep(1);
            setTab('report');
          }}
        />
      )}
    </div>
  );
};
