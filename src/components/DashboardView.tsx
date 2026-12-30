import React, { useMemo } from 'react';
import {
  Play,
  ArrowRight,
  CalendarClock,
  Activity,
  CheckCircle2,
  XCircle,
  Timer,
  Plus,
  Layers,
} from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { ExecutionStatusDonut, SevenDayTrendChart } from './Charts';
import { PriorityBadge, QueueStatusText, StatusPill } from './StatusBadges';
import { formatDateTime, formatDuration, formatRelativeTime } from '../utils/format';

export const DashboardView: React.FC = () => {
  const {
    db,
    currentUser,
    canManageJobs,
    canManageAdmin,
    setRoute,
    openCreateJobModal,
    setSelectedExecutionId,
    runJobNow,
  } = useScheduler();

  const metrics = useMemo(() => {
    const totalJobs = db.jobs.length;
    const activeJobs = db.jobs.filter((j) => j.status === 'ACTIVE' || j.status === 'RUNNING' || j.status === 'SUCCESS').length;
    const completed = db.job_executions.filter((e) => e.status !== 'RUNNING');
    const successCount = completed.filter((e) => e.status === 'SUCCESS').length;
    const failedCount = completed.filter((e) => e.status === 'FAILED').length;
    const successRate = completed.length > 0 ? (successCount / completed.length) * 100 : 100;
    const durations = completed.map((e) => e.duration ?? 0).filter((d) => d > 0);
    const avgDuration =
      durations.length > 0
        ? Math.round(durations.reduce((acc, v) => acc + v, 0) / durations.length)
        : 0;
    return {
      totalJobs,
      activeJobs,
      failedCount,
      successRate,
      avgDuration,
    };
  }, [db.jobs, db.job_executions]);

  const recentExecutions = useMemo(
    () =>
      [...db.job_executions]
        .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
        .slice(0, 6),
    [db.job_executions]
  );

  const upcomingQueue = useMemo(
    () =>
      [...db.scheduled_jobs]
        .filter((s) => s.status !== 'CANCELLED')
        .sort((a, b) => new Date(a.scheduled_time).getTime() - new Date(b.scheduled_time).getTime())
        .slice(0, 5),
    [db.scheduled_jobs]
  );

  const jobMap = useMemo(() => new Map(db.jobs.map((j) => [j.id, j])), [db.jobs]);

  const roleSummary =
    currentUser?.role === 'ADMIN'
      ? 'Administrator overview — full control over schedules, workers, users, and system settings.'
      : currentUser?.role === 'OPERATOR'
        ? 'Operations workspace — create, run, pause, and troubleshoot recurring jobs and templates.'
        : 'Read-only monitoring view — inspect job health, execution histories, and live log streams.';

  const kpis = [
    {
      label: 'Total Jobs',
      value: String(metrics.totalJobs),
      sub: `${db.job_dependencies.length} chained dependencies`,
      icon: CalendarClock,
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/12',
    },
    {
      label: 'Active Jobs',
      value: String(metrics.activeJobs),
      sub: `${db.jobs.filter((j) => j.status === 'PAUSED').length} paused`,
      icon: Activity,
      accent: 'text-sky-600 dark:text-sky-400 bg-sky-500/12',
    },
    {
      label: 'Success Rate',
      value: `${metrics.successRate.toFixed(1)}%`,
      sub: `${db.job_executions.length} total runs`,
      icon: CheckCircle2,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12',
    },
    {
      label: 'Failed Runs',
      value: String(metrics.failedCount),
      sub: metrics.failedCount > 0 ? 'Inspect logs or retry' : 'All runs healthy',
      icon: XCircle,
      accent: 'text-rose-600 dark:text-rose-400 bg-rose-500/12',
    },
    {
      label: 'Avg Duration',
      value: formatDuration(metrics.avgDuration),
      sub: `${metrics.avgDuration.toLocaleString()} ms mean`,
      icon: Timer,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/12',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {currentUser?.name.split(' ')[0]}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{roleSummary}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {canManageJobs && (
            <>
              <button
                onClick={() => setRoute('templates')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-subtle text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                Templates
              </button>
              <button
                onClick={() => openCreateJobModal(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Schedule Job
              </button>
            </>
          )}
          {canManageAdmin && (
            <button
              onClick={() => setRoute('admin')}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-subtle text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              Admin Console
            </button>
          )}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${kpi.accent}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                  {kpi.value}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {kpi.sub}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 glass-panel rounded-2xl p-5">
          <SevenDayTrendChart executions={db.job_executions} />
        </div>
        <div className="lg:col-span-4 glass-panel rounded-2xl p-5">
          <ExecutionStatusDonut executions={db.job_executions} />
        </div>
      </div>

      {/* Bottom split: Recent Executions + Upcoming Scheduled Queue */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Recent Executions */}
        <div className="lg:col-span-8 glass-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent executions
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any row to inspect run metadata and logs
              </p>
            </div>
            <button
              onClick={() => setRoute('executions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/60 dark:border-white/8">
                  <th className="py-2.5 pl-5 pr-3">ID</th>
                  <th className="py-2.5 px-3">Job</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Executor</th>
                  <th className="py-2.5 px-3 text-right">Duration</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Started</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/50 dark:divide-white/6">
                {recentExecutions.map((ex) => {
                  const job = jobMap.get(ex.job_id);
                  return (
                    <tr
                      key={ex.id}
                      onClick={() => setSelectedExecutionId(ex.id)}
                      className="hover:bg-slate-100/60 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-5 pr-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        #{ex.id}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900 dark:text-white whitespace-nowrap max-w-[200px] truncate">
                        {job?.name ?? `Job #${ex.job_id}`}
                      </td>
                      <td className="py-3 px-3">
                        <StatusPill status={ex.status} />
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {ex.executor}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-700 dark:text-slate-200 tabular-nums whitespace-nowrap">
                        {ex.status === 'RUNNING' ? 'In progress' : formatDuration(ex.duration)}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatRelativeTime(ex.started_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Queue */}
        <div className="lg:col-span-4 glass-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Upcoming queue
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Next scheduled dispatches
              </p>
            </div>
            <button
              onClick={() => setRoute('jobs')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Manage
            </button>
          </div>
          <div className="divide-y divide-slate-200/50 dark:divide-white/6 flex-1">
            {upcomingQueue.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No pending scheduled jobs in queue.
              </div>
            ) : (
              upcomingQueue.map((item) => {
                const job = jobMap.get(item.job_id);
                return (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-slate-100/50 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {job?.name ?? `Job #${item.job_id}`}
                        </p>
                        {job && <PriorityBadge priority={job.priority} />}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <QueueStatusText status={item.status} />
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTime(item.scheduled_time)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="hidden sm:inline">{formatDateTime(item.scheduled_time)}</span>
                      </div>
                    </div>
                    {canManageJobs && job && (
                      <button
                        onClick={() => runJobNow(job.id)}
                        disabled={job.status === 'RUNNING'}
                        title="Run now"
                        aria-label={`Run ${job.name} now`}
                        className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/12 disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
