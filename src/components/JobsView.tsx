import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Play,
  Pause,
  Pencil,
  Trash2,
  GitBranch,
  Terminal,
  Eye,
} from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { JobPriority, JobStatus } from '../types/schema';
import { PriorityBadge, StatusPill } from './StatusBadges';
import { describeCron, getNextCronRuns } from '../utils/cron';

export const JobsView: React.FC = () => {
  const {
    db,
    canManageJobs,
    openCreateJobModal,
    openEditJobModal,
    deleteJob,
    togglePauseJob,
    runJobNow,
    setRoute,
    setLogFilterExecutionId,
  } = useScheduler();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | JobStatus>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | JobPriority>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const jobMap = useMemo(() => new Map(db.jobs.map((j) => [j.id, j])), [db.jobs]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.jobs.filter((job) => {
      if (statusFilter !== 'ALL' && job.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && job.priority !== priorityFilter) return false;
      if (
        q &&
        !job.name.toLowerCase().includes(q) &&
        !job.description.toLowerCase().includes(q) &&
        !job.cron_expression.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db.jobs, search, statusFilter, priorityFilter]);

  const handleRunAndInspect = (jobId: number) => {
    runJobNow(jobId);
  };

  const viewLatestLogs = (jobId: number) => {
    const latest = [...db.job_executions]
      .filter((e) => e.job_id === jobId)
      .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())[0];
    setLogFilterExecutionId(latest ? latest.id : null);
    setRoute('logs');
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Scheduled Jobs
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {db.jobs.length} configured jobs · {db.job_dependencies.length} chained dependencies
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!canManageJobs && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Eye className="w-3.5 h-3.5" />
              Read-only viewer access
            </span>
          )}
          {canManageJobs && (
            <button
              onClick={() => openCreateJobModal(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Job
            </button>
          )}
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by job name, description, or cron expression..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-sm bg-white/80 dark:bg-slate-900/60 border border-slate-300/70 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | JobStatus)}
            aria-label="Filter by status"
            className="px-3 py-2 rounded-xl text-xs font-medium bg-white/80 dark:bg-slate-900/60 border border-slate-300/70 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="RUNNING">Running</option>
            <option value="SUCCESS">Success</option>
            <option value="FAILED">Failed</option>
            <option value="PAUSED">Paused</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | JobPriority)}
            aria-label="Filter by priority"
            className="px-3 py-2 rounded-xl text-xs font-medium bg-white/80 dark:bg-slate-900/60 border border-slate-300/70 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="ALL">All priorities</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-white/10">
                <th className="py-3 pl-5 pr-3">Job</th>
                <th className="py-3 px-3">Schedule</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Dependencies</th>
                <th className="py-3 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/6">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-5 text-center">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      No matching jobs found
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Adjust your search or filters{canManageJobs ? ', or create a new scheduled job.' : '.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => {
                  const deps = db.job_dependencies.filter((d) => d.job_id === job.id);
                  const nextRun = job.status !== 'PAUSED' ? getNextCronRuns(job.cron_expression, 1)[0] : null;
                  const confirmingDelete = confirmDeleteId === job.id;

                  return (
                    <tr
                      key={job.id}
                      className="hover:bg-slate-100/60 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-4 pl-5 pr-3 max-w-[280px]">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">
                          {job.name}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                          {job.description}
                        </p>
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-medium text-indigo-700 dark:text-indigo-300">
                          {job.cron_expression}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {describeCron(job.cron_expression)}
                          {nextRun && (
                            <span className="tabular-nums">
                              {' · Next '}
                              {nextRun.toLocaleTimeString(undefined, {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-3">
                        <PriorityBadge priority={job.priority} />
                      </td>

                      <td className="py-4 px-3">
                        <StatusPill status={job.status} />
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap">
                        {deps.length === 0 ? (
                          <span className="text-xs text-slate-400 dark:text-slate-500">None</span>
                        ) : (
                          <div className="space-y-1">
                            {deps.map((dep) => {
                              const parent = jobMap.get(dep.depends_on_job_id);
                              return (
                                <div
                                  key={dep.id}
                                  className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300"
                                >
                                  <GitBranch className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span className="truncate max-w-[160px]">
                                    {parent?.name ?? `Job #${dep.depends_on_job_id}`}
                                  </span>
                                  {dep.is_required && (
                                    <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                                      required
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>

                      <td className="py-4 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {confirmingDelete ? (
                            <>
                              <button
                                onClick={() => {
                                  deleteJob(job.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 rounded-lg text-xs text-slate-500 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              {canManageJobs && (
                                <button
                                  onClick={() => handleRunAndInspect(job.id)}
                                  disabled={job.status === 'RUNNING'}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600/12 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500 text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer"
                                >
                                  <Play className="w-3 h-3" />
                                  Run
                                </button>
                              )}

                              <button
                                onClick={() => viewLatestLogs(job.id)}
                                title="View logs"
                                aria-label={`View logs for ${job.name}`}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
                              >
                                <Terminal className="w-4 h-4" />
                              </button>

                              {canManageJobs && (
                                <>
                                  <button
                                    onClick={() => togglePauseJob(job.id)}
                                    disabled={job.status === 'RUNNING'}
                                    title={job.status === 'PAUSED' ? 'Resume job' : 'Pause job'}
                                    aria-label={
                                      job.status === 'PAUSED'
                                        ? `Resume ${job.name}`
                                        : `Pause ${job.name}`
                                    }
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 hover:bg-amber-500/10 transition-colors disabled:opacity-40 cursor-pointer"
                                  >
                                    {job.status === 'PAUSED' ? (
                                      <Play className="w-4 h-4" />
                                    ) : (
                                      <Pause className="w-4 h-4" />
                                    )}
                                  </button>

                                  <button
                                    onClick={() => openEditJobModal(job)}
                                    title="Edit job"
                                    aria-label={`Edit ${job.name}`}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>

                                  <button
                                    onClick={() => setConfirmDeleteId(job.id)}
                                    title="Delete job"
                                    aria-label={`Delete ${job.name}`}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </>
                          )}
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
    </div>
  );
};
