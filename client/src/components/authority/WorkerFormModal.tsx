import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { FieldWorker, WorkerSkill } from '../../types';
import { api } from '../../services/api';
import { cn, focusRing } from '../../lib/cn';
import { Button, Field, Input, Modal } from '../ui';
import { useToast } from '../Toast';

const ALL_SKILLS: { id: WorkerSkill; label: string }[] = [
  { id: 'ftk_testing', label: 'BIS 10500 field testing' },
  { id: 'chlorination', label: 'Shock chlorination' },
  { id: 'pipeline_repair', label: 'Pipe joint repair' },
  { id: 'pump_replacement', label: 'Pump replacement' },
  { id: 'electrical_pumps', label: 'Electrical booster motors' },
];

interface WorkerFormModalProps {
  mode: 'create' | 'edit' | null;
  worker?: FieldWorker | null;
  onClose: () => void;
  onSaved: () => void;
}

export const WorkerFormModal: React.FC<WorkerFormModalProps> = ({ mode, worker, onClose, onSaved }) => {
  const toast = useToast();
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [panchayat, setPanchayat] = useState('');
  const [skills, setSkills] = useState<WorkerSkill[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (mode === 'edit' && worker) {
      setName(worker.name);
      setRole(worker.role);
      setPhone(worker.phone);
      setPanchayat(worker.panchayat);
      setSkills(worker.skills || ['ftk_testing']);
    } else if (mode === 'create') {
      setName('');
      setRole('Jal Sahayak (Field Technician)');
      setPhone('+91 9');
      setPanchayat('Bagru Rural');
      setSkills(['ftk_testing', 'chlorination']);
    }
  }, [mode, worker]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setIsSaving(true);
    const payload = { name: name.trim(), role: role.trim(), phone: phone.trim(), panchayat: panchayat.trim(), skills };
    try {
      if (mode === 'edit' && worker) {
        const updated = await api.updateWorker(worker.id, { ...payload, status: worker.status || 'available' });
        toast.success(`Record updated for ${updated.name} (${updated.id}).`, 'Personnel record saved');
      } else {
        const created = await api.createWorker(payload);
        toast.success(`${created.name} registered as ${created.id}.`, 'Personnel registered');
      }
      onSaved();
    } catch (err: any) {
      toast.error(err.message || 'Could not save personnel record', 'Save failed');
    } finally {
      setIsSaving(false);
    }
  };

  const isEdit = mode === 'edit';

  return (
    <Modal
      open={mode !== null}
      onClose={onClose}
      title={isEdit ? 'Edit personnel record' : 'Register field personnel'}
      description={isEdit && worker ? <span className="font-mono">{worker.id}</span> : 'Add a new Jal Sahayak or certified water chemist.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="worker-form" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saving…' : isEdit ? 'Save changes' : 'Register personnel'}
          </Button>
        </>
      }
    >
      <form id="worker-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Full name">
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Deepak Choudhary" />
        </Field>
        <Field label="Role">
          <Input required value={role} onChange={(e) => setRole(e.target.value)} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Mobile number">
            <Input required mono value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label="Base panchayat">
            <Input required value={panchayat} onChange={(e) => setPanchayat(e.target.value)} />
          </Field>
        </div>
        {isEdit && (
          <fieldset>
            <legend className="mb-1 text-xs font-medium text-muted">Skills</legend>
            <div className="flex flex-col gap-1">
              {ALL_SKILLS.map((skill) => {
                const checked = skills.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => setSkills(checked ? skills.filter((s) => s !== skill.id) : [...skills, skill.id])}
                    className={cn(
                      'flex h-9 items-center justify-between rounded-lg px-3 text-left text-sm transition-colors',
                      focusRing,
                      checked ? 'bg-primary-subtle font-semibold text-primary' : 'bg-surface-muted text-muted hover:text-fg'
                    )}
                  >
                    <span>{skill.label}</span>
                    {checked && <Check className="h-4 w-4" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
      </form>
    </Modal>
  );
};
