import React, { useMemo, useState } from 'react';
import { Search, Copy, Check, X, Terminal } from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { LogLevel, LogSource } from '../types/schema';
import { LogLevelLabel } from './StatusBadges';
import { formatShortTime } from '../utils/format';

export const LogsView: React.FC = () => {
  const { db, logFilterExecutionId, setLogFilterExecutionId, runningJobIds } = useScheduler();

  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'ALL' | LogLevel>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | LogSource>('ALL');
  const [copied, setCopied] = useState(false);

  const executionOptions = useMemo(
    () =>
      [...db.job_executions]
        .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
        .map((ex) => {
          const job = db.jobs.find((j) => j.id === ex.job_id);
          return { id: ex.id, label: `#${ex.id} — ${job?.name ?? `Job #${ex.job_id}`}` };
        }),
    [db.job_executions, db.jobs]
  );

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...db.job_logs]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .filter((log) => {
        if (logFilterExecutionId !== null && log.execution_id !== logFilterExecutionId) return false;
        if (levelFilter !== 'ALL' && log.log_level !== levelFilter) return false;
        if (sourceFilter !== 'ALL' && log.source !== sourceFilter) return false;
        if (
          q &&
          !log.message.toLowerCase().includes(q) &&
          !log.source.toLowerCase().includes(q) &&
          !String(log.execution_id).includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [db.job_logs, logFilterExecutionId, levelFilter, sourceFilter, search]);

  const handleCopy = async () => {
    const text = filteredLogs
      .map(
        (l) =>
          `${l.timestamp} [${l.log_level}] [exec:${l.execution_id}] [${l.source}] ${l.message}`
      )
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Structured Job Logs
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            Showing {filteredLogs.length} of {db.job_logs.length} log entries
            {runningJobIds.length > 0 && (
              <span className="ml-2 text-indigo-600 dark:text-indigo-400 font-medium">
                · Live stream active ({runningJobIds.length} running)
              </span>
            )}
          </p>
        </div>

        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-subtle text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer self-start sm:self-auto"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy visible logs'}
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search log messages, sources, or execution ID..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-sm bg-white/80 dark:bg-slate-900/60 border border-slate-300/70 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Level segmented buttons */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/6">
            {(['ALL', 'INFO', 'WARN', 'ERROR', 'DEBUG'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  levelFilter === lvl
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'ALL' | LogSource)}
            aria-label="Filter by source"
            className="px-3 py-2 rounded-xl text-xs font-medium bg-white/80 dark:bg-slate-900/60 border border-slate-300/70 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="ALL">All sources</option>
            <option value="SCHEDULER">SCHEDULER</option>
            <option value="WORKER-1">WORKER-1</option>
            <option value="WORKER-2">WORKER-2</option>
            <option value="SYSTEM">SYSTEM</option>
          </select>

          <select
            value={logFilterExecutionId === null ? '' : String(logFilterExecutionId)}
            onChange={(e) => setLogFilterExecutionId(e.target.value ? Number(e.target.value) : null)}
            aria-label="Filter by execution"
            className="px-3 py-2 rounded-xl text-xs font-medium bg-white/80 dark:bg-slate-900/60 border border-slate-300/70 dark:border-white/10 text-slate-800 dark:text-slate-200 max-w-[220px] focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="">All executions</option>
            {executionOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          {logFilterExecutionId !== null && (
            <button
              onClick={() => setLogFilterExecutionId(null)}
              title="Clear execution filter"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Terminal Viewer */}
      <div className="rounded-2xl overflow-hidden border border-slate-300/80 dark:border-white/12 bg-[#0b1120] shadow-lg">
        <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span className="inline-flex items-center gap-2 font-mono">
            <Terminal className="w-3.5 h-3.5 text-sky-400" />
            chronos-stream
            {logFilterExecutionId !== null && (
              <span className="text-indigo-300">exec #{logFilterExecutionId}</span>
            )}
          </span>
          <span className="font-mono text-[11px] tabular-nums">{filteredLogs.length} lines</span>
        </div>

        <div className="p-4 font-mono text-xs leading-6 max-h-[560px] overflow-auto space-y-1">
          {filteredLogs.length === 0 ? (
            <p className="py-12 text-center text-slate-500">
              No log lines match the selected filters.
            </p>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap sm:flex-nowrap items-baseline gap-x-3 gap-y-0.5 px-2.5 py-1 rounded-md hover:bg-white/[0.04] transition-colors"
              >
                <span className="text-slate-500 tabular-nums shrink-0">
                  {formatShortTime(log.timestamp)}
                </span>
                <LogLevelLabel level={log.log_level} />
                <span className="text-indigo-400/90 tabular-nums shrink-0 w-16">
                  #{log.execution_id}
                </span>
                <span className="text-slate-400 shrink-0 w-24">[{log.source}]</span>
                <span
                  className={
                    log.log_level === 'ERROR'
                      ? 'text-rose-200 break-words min-w-0 flex-1'
                      : log.log_level === 'WARN'
                        ? 'text-amber-100 break-words min-w-0 flex-1'
                        : log.log_level === 'DEBUG'
                          ? 'text-slate-400 break-words min-w-0 flex-1'
                          : 'text-slate-100 break-words min-w-0 flex-1'
                  }
                >
                  {log.message}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
