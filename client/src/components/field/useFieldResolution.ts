import { useState } from 'react';
import confetti from 'canvas-confetti';
import type { FieldWorker, IncidentCluster } from '../../types';
import { api } from '../../services/api';
import { useT } from '../../i18n';
import { useToast } from '../Toast';
import type { ColiformResult, FtkReadings, RemedyType } from './fieldLogic';

export function useFieldResolution(onIncidentUpdated: () => void) {
  const { t } = useT();
  const toast = useToast();

  const [readings, setReadings] = useState<FtkReadings>({
    ph: 8.8,
    turbidity: 6.5,
    tds: 450,
    chlorine: 0,
    coliform: 'Positive',
    nitrate: 24,
    fluoride: 0.8,
  });
  const [remedyType, setRemedyType] = useState<RemedyType>('shock_chlorination');
  const [actionNotes, setActionNotes] = useState(
    'Administered 2.5 kg bleaching powder shock chlorination dose and clamped damaged PVC intake section.'
  );
  const [post, setPost] = useState<{ ph: number; turbidity: number; chlorine: number; coliform: ColiformResult }>({
    ph: 7.4,
    turbidity: 1.1,
    chlorine: 0.5,
    coliform: 'Negative',
  });
  const [tankLiters, setTankLiters] = useState(10000);
  const [busy, setBusy] = useState<'ack' | 'start' | 'submit' | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const setReading = <K extends keyof FtkReadings>(key: K, value: FtkReadings[K]) =>
    setReadings((prev) => ({ ...prev, [key]: value }));
  const setPostReading = <K extends keyof typeof post>(key: K, value: (typeof post)[K]) =>
    setPost((prev) => ({ ...prev, [key]: value }));

  const acknowledge = async (cluster: IncidentCluster, worker: FieldWorker) => {
    setBusy('ack');
    try {
      await api.acknowledgeCluster(cluster.id, worker.id);
      toast.success(t('field.toast.acknowledged', { id: cluster.id }), t('field.toast.acknowledgedTitle'));
      onIncidentUpdated();
    } catch (err: any) {
      toast.error(err.message || t('field.toast.failed'), t('field.toast.failedTitle'));
    } finally {
      setBusy(null);
    }
  };

  const startProgress = async (cluster: IncidentCluster, worker: FieldWorker) => {
    setBusy('start');
    try {
      await api.startClusterProgress(cluster.id, worker.id);
      toast.info(t('field.toast.arrived', { source: cluster.sourceName }), t('field.toast.arrivedTitle'));
      onIncidentUpdated();
    } catch (err: any) {
      toast.error(err.message || t('field.toast.failed'), t('field.toast.failedTitle'));
    } finally {
      setBusy(null);
    }
  };

  const submit = async (cluster: IncidentCluster, worker: FieldWorker) => {
    setBusy('submit');
    try {
      await api.submitFieldResolution(cluster.id, {
        workerId: worker.id,
        workerName: worker.name,
        initialFTK: {
          ph: readings.ph,
          turbidity: readings.turbidity,
          tds: readings.tds,
          residualChlorine: readings.chlorine,
          coliformH2S: readings.coliform,
          nitrate: readings.nitrate,
          fluoride: readings.fluoride,
        },
        actionTaken: actionNotes,
        remedyType,
        repairProofPhotoUrl: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=600&auto=format&fit=crop',
        postRepairFTK: {
          ph: post.ph,
          turbidity: post.turbidity,
          tds: 380,
          residualChlorine: post.chlorine,
          coliformH2S: post.coliform,
          nitrate: 20,
          fluoride: 0.8,
        },
        notes: `Field verification logged by ${worker.name} (${worker.id}). Post-repair chlorine: ${post.chlorine} mg/L. Ready for certified closure.`,
      });
      confetti({ particleCount: 70, spread: 80, origin: { y: 0.55 }, disableForReducedMotion: true });
      toast.success(t('field.toast.submitted'), t('field.toast.submittedTitle'));
      setSubmitted(true);
      onIncidentUpdated();
    } catch (err: any) {
      toast.error(err.message || t('field.toast.failed'), t('field.toast.failedTitle'));
    } finally {
      setBusy(null);
    }
  };

  return {
    readings,
    setReading,
    remedyType,
    setRemedyType,
    actionNotes,
    setActionNotes,
    post,
    setPostReading,
    tankLiters,
    setTankLiters,
    busy,
    submitted,
    setSubmitted,
    acknowledge,
    startProgress,
    submit,
  };
}

export type FieldResolution = ReturnType<typeof useFieldResolution>;
