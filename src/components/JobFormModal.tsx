import React, { useEffect, useMemo, useState } from 'react';
import { X, Calendar, GitBranch, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { JobPriority } from '../types/schema';
import {
  CRON_PRESETS,
  describeCron,
  getNextCronRuns,
  validateCronExpression,
} from '../utils/cron';

export const JobFormModal: React.FC = () => {
  const {
    db,
    jobModalOpen,
    editingJob,
    prefillTemplateData,
    closeJobModal,
    createJob,
    updateJob,
    getJobDependencies,
  } = useScheduler();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<JobPriority>('MEDIUM');
  const [cronExpression, setCronExpression] = useState('0 2 * * *');
  const [dependencyJobId, setDependencyJobId] = useState<string>('');
  const [dependencyRequired, setDependencyRequired] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobModalOpen) return;
    setError(null);
    if (editingJob) {
      setName(editingJob.name);
      setDescription(editingJob.description);
      setPriority(editingJob.priority);
      setCronExpression(editingJob.cron_expression);
      const existingDep = getJobDependencies(editingJob.id)[0];
      setDependencyJobId(existingDep ? String(existingDep.depends_on_job_id) : '');
      setDependencyRequired(existingDep ? existingDep.is_required : true);
    } else if (prefillTemplateData) {
      setName(prefillTemplateData.name);
      setDescription(prefillTemplateData.description);
      setPriority(prefillTemplateData.priority);
      setCronExpression(prefillTemplateData.cron_expression);
      setDependencyJobId('');
      setDependencyRequired(true);
    } else {
      setName('');
      setDescription('');
      setPriority('MEDIUM');
      setCronExpression('0 2 * * *');
      setDependencyJobId('');
      setDependencyRequired(true);
    }
  }, [jobModalOpen, editingJob, prefillTemplateData, getJobDependencies]);

  const cronParts = useMemo(() => {
    const split = cronExpression.trim().split(/\s+/);
    return {
      minute: split[0] ?? '*',
      hour: split[1] ?? '*',
      day: split[2] ?? '*',
      month: split[3] ?? '*',
      weekday: split[4] ?? '*',
    };
  }, [cronExpression]);

  const updateCronPart = (
    part: 'minute' | 'hour' | 'day' | 'month' | 'weekday',
    value: string
  ) => {
    const clean = value.trim() || '*';
    const next = { ...cronParts, [part]: clean };
    setCronExpression(`${next.minute} ${next.hour} ${next.day} ${next.month} ${next.weekday}`);
  };

  const validation = useMemo(() => validateCronExpression(cronExpression), [cronExpression]);
  const readable = useMemo(() => describeCron(cronExpression), [cronExpression]);
  const nextRuns = useMemo(
    () => (validation.valid ? getNextCronRuns(cronExpression, 3) : []),
    [validation.valid, cronExpression]
  );

  const availableDeps = useMemo(
    () => db.jobs.filter((j) => j.id !== editingJob?.id),
    [db.jobs, editingJob?.id]
  );

  if (!jobModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a job name.');
      return;
    }
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid cron expression.');
      return;
    }

    const payload = {
      name,
      description,
      priority,
      cron_expression: cronExpression.trim(),
      dependency_job_id: dependencyJobId ? Number(dependencyJobId) : null,
      dependency_required: dependencyRequired,
    };

    if (editingJob) {
      updateJob(editingJob.id, payload);
    } else {
      createJob(payload);
    }
    closeJobModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div
        onClick={closeJobModal}
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-modal-title"
        className="relative z-10 w-full max-w-2xl glass-modal rounded-2xl overflow-hidden animate-fade-up my-auto max-h-[90vh] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between shrink-0">
          <div>
            <h2 id="job-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
              {editingJob
                ? `Edit Job #${editingJob.id}`
                : prefillTemplateData
                  ? 'Create Job from Template'
                  : 'Create Scheduled Job'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure schedule, priority, and upstream dependencies
            </p>
          </div>
          <button
            onClick={closeJobModal}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Job name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nightly Database Backup"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as JobPriority)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe what this job executes and any side effects..."
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none"
            />
          </div>

          {/* Interactive Visual Cron Expression Builder */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Visual Cron Schedule Builder
                </span>
              </div>
              <input
                type="text"
                value={cronExpression}
                onChange={(e) => setCronExpression(e.target.value)}
                aria-label="Raw cron expression"
                className="font-mono text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300/80 dark:border-white/15 text-indigo-700 dark:text-indigo-300 w-40 text-center focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            {/* Quick presets */}
            <div className="flex flex-wrap gap-1.5">
              {CRON_PRESETS.map((preset) => {
                const active = cronExpression.trim() === preset.expression;
                return (
                  <button
                    key={preset.expression}
                    type="button"
                    onClick={() => setCronExpression(preset.expression)}
                    title={preset.description}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white/80 dark:bg-white/6 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/10 hover:border-indigo-400/50'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Individual cron field inputs */}
            <div className="grid grid-cols-5 gap-2">
              {(
                [
                  { key: 'minute', label: 'Minute', hint: '0–59' },
                  { key: 'hour', label: 'Hour', hint: '0–23' },
                  { key: 'day', label: 'Day', hint: '1–31' },
                  { key: 'month', label: 'Month', hint: '1–12' },
                  { key: 'weekday', label: 'Weekday', hint: '0–6' },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={cronParts[field.key]}
                    onChange={(e) => updateCronPart(field.key, e.target.value)}
                    placeholder="*"
                    className="w-full px-2 py-1.5 rounded-lg font-mono text-xs text-center bg-white dark:bg-slate-900 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                  <span className="block text-[9px] text-slate-400 text-center mt-0.5 tabular-nums">
                    {field.hint}
                  </span>
                </div>
              ))}
            </div>

            {/* Human-readable preview + Next runs */}
            <div className="pt-2 border-t border-slate-200/70 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {validation.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                )}
                <span
                  className={
                    validation.valid
                      ? 'font-medium text-slate-800 dark:text-slate-100'
                      : 'font-medium text-rose-600 dark:text-rose-400'
                  }
                >
                  {validation.valid ? readable : validation.error}
                </span>
              </div>
              {nextRuns.length > 0 && (
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  Next: {nextRuns[0].toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>
              )}
            </div>
            {nextRuns.length > 1 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span>Upcoming runs:</span>
                {nextRuns.map((dt, i) => (
                  <span key={i}>
                    {dt.toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Dependencies */}
          <div className="grid sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                <GitBranch className="w-3.5 h-3.5 text-slate-500" />
                Upstream dependency (optional)
              </label>
              <select
                value={dependencyJobId}
                onChange={(e) => setDependencyJobId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                <option value="">No dependency</option>
                {availableDeps.map((j) => (
                  <option key={j.id} value={j.id}>
                    #{j.id} — {j.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={dependencyRequired}
                disabled={!dependencyJobId}
                onChange={(e) => setDependencyRequired(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Required gate</span>
            </label>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeJobModal}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
            >
              {editingJob ? 'Save Changes' : 'Create Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
