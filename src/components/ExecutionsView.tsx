import React, { useMemo, useState } from 'react';
import { Search, RotateCcw, Terminal, ChevronRight } from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { ExecutionStatus } from '../types/schema';
import { StatusPill } from './StatusBadges';
import { formatDateTime, formatDuration } from '../utils/format';

export const ExecutionsView: React.FC = () => {
  const {
    db,
    canManageJobs,
    setSelectedExecutionId,
    setLogFilterExecutionId,
    setRoute,
    runJobNow,
  } = useScheduler();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ExecutionStatus>('ALL');

  const jobMap = useMemo(() => new Map(db.jobs.map((j) => [j.id, j])), [db.jobs]);

  const sortedExecutions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...db.job_executions]
      .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
      .filter((ex) => {
        if (statusFilter !== 'ALL' && ex.status !== statusFilter) return false;
        if (q) {
          const jobName = jobMap.get(ex.job_id)?.name.toLowerCase() ?? '';
          const match =
            String(ex.id).includes(q) ||
            jobName.includes(q) ||
            ex.executor.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      });
  }, [db.job_executions, search, statusFilter, jobMap]);

  const counts = useMemo(() => {
    const running = db.job_executions.filter((e) => e.status === 'RUNNING').length;
    const success = db.job_executions.filter((e) => e.status === 'SUCCESS').length;
    const failed = db.job_executions.filter((e) => e.status === 'FAILED').length;
    return { running, success, failed };
  }, [db.job_executions]);

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Execution History
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            {db.job_executions.length} runs · {counts.success} succeeded · {counts.failed} failed
            {counts.running > 0 ? ` · ${counts.running} running` : ''}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/6 shrink-0 self-start">
          {(['ALL', 'RUNNING', 'SUCCESS', 'FAILED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {st === 'ALL' ? 'All' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by execution ID, job name, or executor node (e.g. WORKER-1)..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-sm bg-white/80 dark:bg-slate-900/60 border border-slate-300/70 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-white/10">
                <th className="py-3 pl-5 pr-3">Exec ID</th>
                <th className="py-3 px-3">Job Name</th>
                <th className="py-3 px-3">Started At</th>
                <th className="py-3 px-3">Completed At</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-center">Exit</th>
                <th className="py-3 px-3 text-right">Duration</th>
                <th className="py-3 px-3">Executor</th>
                <th className="py-3 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/6">
              {sortedExecutions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 px-5 text-center text-sm text-slate-500 dark:text-slate-400">
                    No executions match your current filter.
                  </td>
                </tr>
              ) : (
                sortedExecutions.map((ex) => {
                  const job = jobMap.get(ex.job_id);
                  return (
                    <tr
                      key={ex.id}
                      onClick={() => setSelectedExecutionId(ex.id)}
                      className="hover:bg-slate-100/60 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-5 pr-3 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums whitespace-nowrap">
                        #{ex.id}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-slate-900 dark:text-white whitespace-nowrap max-w-[210px] truncate">
                        {job?.name ?? `Job #${ex.job_id}`}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatDateTime(ex.started_at)}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {ex.completed_at ? formatDateTime(ex.completed_at) : '—'}
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusPill status={ex.status} />
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono text-xs tabular-nums">
                        {ex.exit_code === null ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <span
                            className={
                              ex.exit_code === 0
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-rose-600 dark:text-rose-400 font-semibold'
                            }
                          >
                            {ex.exit_code}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                        {ex.duration !== null ? `${ex.duration.toLocaleString()} ms` : 'Running…'}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {ex.executor}
                      </td>
                      <td
                        className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          {canManageJobs && ex.status === 'FAILED' && job && (
                            <button
                              onClick={() => runJobNow(job.id, 'SUCCESS')}
                              title="Retry failed job"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/12 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-[11px] font-semibold cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Retry
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setLogFilterExecutionId(ex.id);
                              setRoute('logs');
                            }}
                            title="Inspect logs"
                            aria-label={`Inspect logs for execution ${ex.id}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Terminal className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setSelectedExecutionId(ex.id)}
                            aria-label={`Open details for execution ${ex.id}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subtle summary note */}
      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
        Mean completed duration:{' '}
        {formatDuration(
          (() => {
            const done = sortedExecutions.filter((e) => e.duration !== null).map((e) => e.duration!);
            return done.length ? Math.round(done.reduce((a, b) => a + b, 0) / done.length) : null;
          })()
        )}
      </p>
    </div>
  );
};
