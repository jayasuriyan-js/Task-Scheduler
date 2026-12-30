import React, { useMemo } from 'react';
import { X, RotateCcw, Terminal, Server, Clock, Hash } from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { LogLevelLabel, PriorityBadge, StatusPill } from './StatusBadges';
import { formatDateTime, formatDuration, formatShortTime } from '../utils/format';

export const ExecutionDrawer: React.FC = () => {
  const {
    db,
    selectedExecutionId,
    setSelectedExecutionId,
    canManageJobs,
    runJobNow,
    setLogFilterExecutionId,
    setRoute,
  } = useScheduler();

  const execution = useMemo(
    () => db.job_executions.find((e) => e.id === selectedExecutionId) ?? null,
    [db.job_executions, selectedExecutionId]
  );

  const job = useMemo(
    () => (execution ? db.jobs.find((j) => j.id === execution.job_id) ?? null : null),
    [db.jobs, execution]
  );

  const logs = useMemo(
    () =>
      execution
        ? db.job_logs
            .filter((l) => l.execution_id === execution.id)
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
        : [],
    [db.job_logs, execution]
  );

  if (!execution) return null;

  const handleRetry = () => {
    if (!job) return;
    const nextExec = runJobNow(job.id, 'SUCCESS');
    if (nextExec) {
      setSelectedExecutionId(nextExec.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={() => setSelectedExecutionId(null)}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Execution #${execution.id} details`}
        className="relative z-10 w-full max-w-xl h-full glass-modal flex flex-col animate-slide-in-right"
      >
        <div className="px-6 py-4 border-b border-slate-200/70 dark:border-white/10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-mono">
                Execution #{execution.id}
              </h2>
              <StatusPill status={execution.status} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
              {job?.name ?? `Job #${execution.job_id}`}
              {job && <span className="ml-2 font-mono">{job.cron_expression}</span>}
            </p>
          </div>
          <button
            onClick={() => setSelectedExecutionId(null)}
            aria-label="Close drawer"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Metadata grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl p-3.5 bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/8">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Server className="w-3.5 h-3.5" />
                Executor Node
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                {execution.executor}
              </div>
            </div>

            <div className="rounded-xl p-3.5 bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/8">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Hash className="w-3.5 h-3.5" />
                Exit Code
              </div>
              <div
                className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                  execution.exit_code === 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : execution.exit_code === 1
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {execution.exit_code === null ? 'Pending' : execution.exit_code}
              </div>
            </div>

            <div className="rounded-xl p-3.5 bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/8">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                Duration
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                {execution.duration !== null
                  ? `${formatDuration(execution.duration)} (${execution.duration} ms)`
                  : 'Running…'}
              </div>
            </div>

            <div className="rounded-xl p-3.5 bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/8">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Priority
              </div>
              <div className="mt-1.5">
                {job ? <PriorityBadge priority={job.priority} /> : <span className="text-xs">—</span>}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs border-t border-slate-200/70 dark:border-white/8 pt-4">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">Started at</span>
              <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                {formatDateTime(execution.started_at)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">Completed at</span>
              <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                {execution.completed_at ? formatDateTime(execution.completed_at) : 'In progress'}
              </span>
            </div>
          </div>

          {/* Embedded terminal log output */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Structured logs ({logs.length})
              </h3>
              <button
                onClick={() => {
                  setLogFilterExecutionId(execution.id);
                  setSelectedExecutionId(null);
                  setRoute('logs');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                Open in Log Viewer
              </button>
            </div>

            <div className="rounded-xl bg-[#0a101d] border border-slate-800 p-4 font-mono text-xs leading-relaxed space-y-2 max-h-80 overflow-y-auto">
              {logs.length === 0 ? (
                <p className="text-slate-500">No log lines recorded for this execution.</p>
              ) : (
                logs.map((line) => (
                  <div key={line.id} className="flex items-start gap-2.5">
                    <span className="text-slate-500 shrink-0 tabular-nums">
                      {formatShortTime(line.timestamp)}
                    </span>
                    <LogLevelLabel level={line.log_level} />
                    <span className="text-slate-400 shrink-0">[{line.source}]</span>
                    <span className="text-slate-200 break-words">{line.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-3">
          <button
            onClick={() => setSelectedExecutionId(null)}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
          >
            Close
          </button>

          {canManageJobs && job && (execution.status === 'FAILED' || execution.status === 'SUCCESS') && (
            <button
              onClick={handleRetry}
              disabled={job.status === 'RUNNING'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {execution.status === 'FAILED' ? 'Retry Failed Job' : 'Run Again'}
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};
