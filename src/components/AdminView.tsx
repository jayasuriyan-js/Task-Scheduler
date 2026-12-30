import React, { useState } from 'react';
import { Users, Settings, UserPlus, Trash2, RotateCcw, Save } from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { UserRole } from '../types/schema';
import { RoleBadge } from './StatusBadges';
import { UserAvatar } from './UserAvatar';
import { formatDateTime } from '../utils/format';

export const AdminView: React.FC = () => {
  const {
    db,
    currentUser,
    addUser,
    updateUserRole,
    deleteUser,
    updateSettings,
    resetDemoData,
  } = useScheduler();

  const [tab, setTab] = useState<'users' | 'settings'>('users');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('OPERATOR');
  const [userError, setUserError] = useState<string | null>(null);

  const [pollInterval, setPollInterval] = useState(db.settings.poll_interval_seconds);
  const [threadPool, setThreadPool] = useState(db.settings.thread_pool_size);
  const [retryCount, setRetryCount] = useState(db.settings.default_retry_count);
  const [retentionDays, setRetentionDays] = useState(db.settings.log_retention_days);
  const [timezone, setTimezone] = useState(db.settings.timezone);
  const [alertFailure, setAlertFailure] = useState(db.settings.alert_on_failure);
  const [alertRecovery, setAlertRecovery] = useState(db.settings.alert_on_recovery);

  const [confirmReset, setConfirmReset] = useState(false);

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserError(null);
    const res = addUser(newName, newEmail, newRole);
    if (!res.ok) {
      setUserError(res.error ?? 'Could not add user.');
      return;
    }
    setNewName('');
    setNewEmail('');
    setNewRole('OPERATOR');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      poll_interval_seconds: Math.max(5, Number(pollInterval) || 15),
      thread_pool_size: Math.max(1, Math.min(64, Number(threadPool) || 8)),
      default_retry_count: Math.max(0, Math.min(10, Number(retryCount) || 2)),
      log_retention_days: Math.max(7, Math.min(365, Number(retentionDays) || 30)),
      timezone,
      alert_on_failure: alertFailure,
      alert_on_recovery: alertRecovery,
    });
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Administration
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Manage workspace user roles and core scheduler engine configuration.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/6 self-start">
          <button
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'users'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Users ({db.users.length})
          </button>
          <button
            onClick={() => setTab('settings')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'settings'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Scheduler Settings
          </button>
        </div>
      </div>

      {tab === 'users' ? (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Users table */}
          <div className="lg:col-span-8 glass-panel rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200/70 dark:border-white/10">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Workspace Accounts
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Change role assignments between ADMIN, OPERATOR, and VIEWER
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/60 dark:border-white/8">
                    <th className="py-3 pl-5 pr-3">User</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Created</th>
                    <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/6">
                  {db.users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <tr key={u.id} className="hover:bg-slate-100/50 dark:hover:bg-white/[0.03]">
                        <td className="py-3.5 pl-5 pr-3">
                          <div className="flex items-center gap-3">
                            <UserAvatar name={u.name} src={u.avatar_url} size="md" />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                                <span className="truncate">{u.name}</span>
                                {isSelf && (
                                  <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
                                    (you)
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                                {u.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2">
                            <select
                              value={u.role}
                              onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                              aria-label={`Change role for ${u.name}`}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/80 dark:bg-slate-900/70 border border-slate-300/70 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                            >
                              <option value="ADMIN">ADMIN</option>
                              <option value="OPERATOR">OPERATOR</option>
                              <option value="VIEWER">VIEWER</option>
                            </select>
                            <span className="hidden sm:inline-flex">
                              <RoleBadge role={u.role} />
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                          {formatDateTime(u.created_at)}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right">
                          <button
                            disabled={isSelf}
                            onClick={() => {
                              const res = deleteUser(u.id);
                              if (!res.ok) setUserError(res.error ?? null);
                            }}
                            title={isSelf ? 'Cannot delete current user' : 'Remove user'}
                            aria-label={`Remove ${u.name}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-35 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add User form */}
          <div className="lg:col-span-4 glass-panel rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <UserPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Add User
              </h3>
            </div>
            <form onSubmit={handleAddUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Samira Patel"
                  className="w-full px-3 py-2 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="samira@scheduler.com"
                  className="w-full px-3 py-2 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Assigned role
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option value="ADMIN">ADMIN</option>
                  <option value="OPERATOR">OPERATOR</option>
                  <option value="VIEWER">VIEWER</option>
                </select>
              </div>

              {userError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{userError}</p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Create Account
              </button>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                New accounts default to password <span className="font-mono">password123</span>.
              </p>
            </form>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleSaveSettings} className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Scheduler Engine Settings
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tune worker concurrency, retry policy, and polling cadence
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Poll interval (seconds)
                </label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={pollInterval}
                  onChange={(e) => setPollInterval(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono tabular-nums bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Thread pool size
                </label>
                <input
                  type="number"
                  min={1}
                  max={64}
                  value={threadPool}
                  onChange={(e) => setThreadPool(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono tabular-nums bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Default retry count
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={retryCount}
                  onChange={(e) => setRetryCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono tabular-nums bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Log retention (days)
                </label>
                <input
                  type="number"
                  min={7}
                  max={365}
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono tabular-nums bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Default timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full sm:w-64 px-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York</option>
                <option value="America/Los_Angeles">America/Los_Angeles</option>
                <option value="Europe/London">Europe/London</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
                <option value="Asia/Tokyo">Asia/Tokyo</option>
              </select>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-white/8">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    Alert on job failure
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Automatically emit a Slack/Email notification when exit code is 1
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={alertFailure}
                  onChange={(e) => setAlertFailure(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    Alert on job completion
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Create an in-app notification when runs complete successfully
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={alertRecovery}
                  onChange={(e) => setAlertRecovery(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
              </label>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200/70 dark:border-white/8">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save Settings
              </button>
            </div>
          </form>

          {/* Demo Data Maintenance */}
          <div className="lg:col-span-4 glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Local Storage Store
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              All 8 relational tables are persisted in your browser’s localStorage so every change
              survives page reloads.
            </p>
            <div className="space-y-1.5 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums border-y border-slate-200/70 dark:border-white/8 py-3">
              <div className="flex justify-between"><span>users</span><span>{db.users.length}</span></div>
              <div className="flex justify-between"><span>jobs</span><span>{db.jobs.length}</span></div>
              <div className="flex justify-between"><span>job_executions</span><span>{db.job_executions.length}</span></div>
              <div className="flex justify-between"><span>job_logs</span><span>{db.job_logs.length}</span></div>
              <div className="flex justify-between"><span>job_dependencies</span><span>{db.job_dependencies.length}</span></div>
              <div className="flex justify-between"><span>job_templates</span><span>{db.job_templates.length}</span></div>
              <div className="flex justify-between"><span>scheduled_jobs</span><span>{db.scheduled_jobs.length}</span></div>
              <div className="flex justify-between"><span>notifications</span><span>{db.notifications.length}</span></div>
            </div>

            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Seed Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    resetDemoData();
                    setConfirmReset(false);
                  }}
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 py-2 rounded-xl glass-subtle text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
