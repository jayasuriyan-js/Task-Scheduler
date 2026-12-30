import React from 'react';
import {
  CheckCircle2,
  XCircle,
  PauseCircle,
  PlayCircle,
  Loader2,
  Shield,
  Wrench,
  Eye,
} from 'lucide-react';
import {
  ExecutionStatus,
  JobPriority,
  JobStatus,
  LogLevel,
  NotificationStatus,
  ScheduledJobStatus,
  UserRole,
} from '../types/schema';

export const PriorityBadge: React.FC<{ priority: JobPriority }> = ({ priority }) => {
  const styles: Record<JobPriority, string> = {
    HIGH: 'bg-rose-500/12 text-rose-700 border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/25',
    MEDIUM:
      'bg-amber-500/12 text-amber-700 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25',
    LOW: 'bg-sky-500/12 text-sky-700 border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/25',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 ${styles[priority]}`}
    >
      {priority}
    </span>
  );
};

export const StatusPill: React.FC<{ status: JobStatus | ExecutionStatus }> = ({ status }) => {
  if (status === 'RUNNING') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 bg-indigo-500/12 text-indigo-700 border-indigo-500/30 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-400/30">
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-status-ring absolute inline-flex h-full w-full rounded-full bg-indigo-500 dark:bg-indigo-400" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600 dark:bg-indigo-400" />
        </span>
        <Loader2 className="w-3 h-3 animate-spin" />
        RUNNING
      </span>
    );
  }

  if (status === 'SUCCESS') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25">
        <CheckCircle2 className="w-3 h-3" />
        SUCCESS
      </span>
    );
  }

  if (status === 'FAILED') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 bg-rose-500/12 text-rose-700 border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/25">
        <XCircle className="w-3 h-3" />
        FAILED
      </span>
    );
  }

  if (status === 'PAUSED') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 bg-slate-500/12 text-slate-600 border-slate-500/25 dark:bg-slate-400/15 dark:text-slate-300 dark:border-slate-400/25">
        <PauseCircle className="w-3 h-3" />
        PAUSED
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25">
      <PlayCircle className="w-3 h-3" />
      ACTIVE
    </span>
  );
};

export const RoleBadge: React.FC<{ role: UserRole }> = ({ role }) => {
  const map: Record<UserRole, { cls: string; icon: React.ReactNode }> = {
    ADMIN: {
      cls: 'bg-indigo-500/12 text-indigo-700 border-indigo-500/25 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-400/25',
      icon: <Shield className="w-3 h-3" />,
    },
    OPERATOR: {
      cls: 'bg-amber-500/12 text-amber-700 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25',
      icon: <Wrench className="w-3 h-3" />,
    },
    VIEWER: {
      cls: 'bg-slate-500/12 text-slate-700 border-slate-500/25 dark:bg-slate-400/15 dark:text-slate-300 dark:border-slate-400/25',
      icon: <Eye className="w-3 h-3" />,
    },
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 ${map[role].cls}`}
    >
      {map[role].icon}
      {role}
    </span>
  );
};

export const LogLevelLabel: React.FC<{ level: LogLevel }> = ({ level }) => {
  const cls: Record<LogLevel, string> = {
    INFO: 'text-sky-600 dark:text-sky-400',
    WARN: 'text-amber-600 dark:text-amber-400',
    ERROR: 'text-rose-600 dark:text-rose-400',
    DEBUG: 'text-slate-500 dark:text-slate-400',
  };
  return (
    <span className={`font-mono text-[11px] font-semibold w-12 inline-block shrink-0 ${cls[level]}`}>
      {level}
    </span>
  );
};

export const QueueStatusText: React.FC<{ status: ScheduledJobStatus }> = ({ status }) => {
  const cls: Record<ScheduledJobStatus, string> = {
    QUEUED: 'text-indigo-600 dark:text-indigo-300',
    PENDING: 'text-slate-600 dark:text-slate-300',
    DISPATCHED: 'text-emerald-600 dark:text-emerald-300',
    CANCELLED: 'text-slate-400 dark:text-slate-500 line-through',
  };
  return <span className={`text-xs font-medium ${cls[status]}`}>{status}</span>;
};

export const NotificationStatusText: React.FC<{ status: NotificationStatus }> = ({ status }) => {
  const cls: Record<NotificationStatus, string> = {
    SENT: 'text-emerald-600 dark:text-emerald-400',
    READ: 'text-slate-500 dark:text-slate-400',
    UNREAD: 'text-indigo-600 dark:text-indigo-300 font-semibold',
    FAILED: 'text-rose-600 dark:text-rose-400 font-semibold',
  };
  return <span className={`text-xs ${cls[status]}`}>{status}</span>;
};
