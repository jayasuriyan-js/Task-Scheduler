import React, { useMemo, useState } from 'react';
import { Mail, MessageSquare, Webhook, Bell, CheckCheck, RefreshCw, Trash2, X } from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { NotificationType } from '../types/schema';
import { NotificationStatusText } from './StatusBadges';
import { formatDateTime, formatRelativeTime } from '../utils/format';

const ChannelIcon: React.FC<{ type: NotificationType }> = ({ type }) => {
  if (type === 'EMAIL') return <Mail className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
  if (type === 'SLACK') return <MessageSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
  if (type === 'WEBHOOK') return <Webhook className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
  return <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
};

const NotificationsListContent: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    db,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    resendNotification,
  } = useScheduler();

  const [channelFilter, setChannelFilter] = useState<'ALL' | NotificationType>('ALL');

  const jobMap = useMemo(() => new Map(db.jobs.map((j) => [j.id, j])), [db.jobs]);

  const items = useMemo(
    () =>
      [...db.notifications]
        .sort((a, b) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime())
        .filter((n) => channelFilter === 'ALL' || n.type === channelFilter),
    [db.notifications, channelFilter]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/6">
          {(['ALL', 'EMAIL', 'SLACK', 'WEBHOOK', 'IN_APP'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setChannelFilter(type)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                channelFilter === type
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {type === 'ALL' ? 'All' : type}
            </button>
          ))}
        </div>

        <button
          onClick={markAllNotificationsRead}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          Mark all read
        </button>
      </div>

      <div className={`${compact ? '' : 'glass-panel rounded-2xl overflow-hidden'} divide-y divide-slate-200/60 dark:divide-white/8`}>
        {items.length === 0 ? (
          <div className="py-10 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
            No notifications recorded for this channel.
          </div>
        ) : (
          items.map((notif) => {
            const job = jobMap.get(notif.job_id);
            const isUnread = notif.status === 'UNREAD';
            return (
              <div
                key={notif.id}
                className={`px-4 py-4 flex items-start gap-3 transition-colors ${
                  isUnread
                    ? 'bg-indigo-500/[0.05] dark:bg-indigo-500/[0.08]'
                    : 'hover:bg-slate-100/50 dark:hover:bg-white/[0.02]'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <ChannelIcon type={notif.type} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {job?.name ?? `Job #${notif.job_id}`}
                    </p>
                    <NotificationStatusText status={notif.status} />
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {notif.summary ?? `Alert dispatched to ${notif.recipient} via ${notif.type}.`}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      {notif.type} · {notif.recipient} · {formatRelativeTime(notif.sent_at)}
                      {!compact && <span className="hidden md:inline"> ({formatDateTime(notif.sent_at)})</span>}
                    </span>

                    <div className="inline-flex items-center gap-2">
                      {notif.status === 'FAILED' && (
                        <button
                          onClick={() => resendNotification(notif.id)}
                          className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold hover:underline cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Retry
                        </button>
                      )}
                      {notif.status === 'UNREAD' && (
                        <button
                          onClick={() => markNotificationRead(notif.id)}
                          className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                      <button
                        onClick={() => deleteNotification(notif.id)}
                        aria-label="Delete notification"
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const NotificationsView: React.FC = () => {
  const { db } = useScheduler();
  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Notifications Center
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
          {db.notifications.length} total alerts generated across Email, Slack, Webhook, and In-App channels.
        </p>
      </div>
      <NotificationsListContent />
    </div>
  );
};

export const NotificationsDrawer: React.FC = () => {
  const { notificationsDrawerOpen, setNotificationsDrawerOpen, unreadNotificationsCount } =
    useScheduler();

  if (!notificationsDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={() => setNotificationsDrawerOpen(false)}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Notifications drawer"
        className="relative z-10 w-full max-w-lg h-full glass-modal flex flex-col animate-slide-in-right"
      >
        <div className="px-6 py-4 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Notifications Center
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {unreadNotificationsCount} unread or failed deliveries
            </p>
          </div>
          <button
            onClick={() => setNotificationsDrawerOpen(false)}
            aria-label="Close notifications drawer"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <NotificationsListContent compact />
        </div>
      </aside>
    </div>
  );
};
