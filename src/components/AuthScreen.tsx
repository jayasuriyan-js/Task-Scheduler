import React, { useState } from 'react';
import { Clock, ArrowRight, Sun, Moon, Shield, Wrench, Eye } from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { UserRole } from '../types/schema';
import { UserAvatar } from './UserAvatar';

export const AuthScreen: React.FC = () => {
  const { db, login, register, loginAsDemo, theme, toggleTheme } = useScheduler();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('admin@scheduler.com');
  const [password, setPassword] = useState('password123');
  const [role, setRole] = useState<UserRole>('OPERATOR');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result =
      mode === 'login' ? login(email, password) : register(name, email, password, role);
    if (!result.ok) {
      setError(result.error ?? 'Authentication failed.');
    }
  };

  const demoAccounts: Array<{
    role: UserRole;
    title: string;
    email: string;
    summary: string;
    icon: React.ReactNode;
  }> = [
    {
      role: 'ADMIN',
      title: 'Administrator',
      email: 'admin@scheduler.com',
      summary: 'Full access, users & settings',
      icon: <Shield className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />,
    },
    {
      role: 'OPERATOR',
      title: 'Operator',
      email: 'operator@scheduler.com',
      summary: 'Manage jobs, templates & runs',
      icon: <Wrench className="w-4 h-4 text-amber-500 dark:text-amber-400" />,
    },
    {
      role: 'VIEWER',
      title: 'Viewer',
      email: 'viewer@scheduler.com',
      summary: 'Read-only monitoring & logs',
      icon: <Eye className="w-4 h-4 text-slate-500 dark:text-slate-400" />,
    },
  ];

  return (
    <div className="min-h-screen app-canvas flex flex-col">
      <div className="flex items-center justify-between px-6 sm:px-10 py-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center text-white shadow-sm">
            <Clock className="w-4 h-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Chronos
          </span>
        </div>
        <button
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg glass-subtle text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      <main className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-5xl grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Left editorial column */}
          <div className="lg:col-span-6 flex flex-col justify-between py-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-indigo-600 dark:text-indigo-400 mb-3">
                Task Scheduler &amp; Job Runner Platform
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                Orchestrate recurring jobs, dependencies, and live executions in one workspace.
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Build cron schedules visually, monitor worker logs in real time, trigger instant
                retries, and test role-based access across Admin, Operator, and Viewer views.
              </p>
            </div>

            <div className="mt-8 space-y-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                One-click demo access
              </p>
              <div className="grid gap-2.5">
                {demoAccounts.map((acc) => {
                  const user = db.users.find((u) => u.email === acc.email);
                  return (
                    <button
                      key={acc.role}
                      onClick={() => loginAsDemo(acc.role)}
                      className="w-full glass-panel rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-left hover:border-indigo-400/50 dark:hover:border-indigo-400/40 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar name={user?.name ?? acc.title} src={user?.avatar_url} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {acc.title}
                            </span>
                            {acc.icon}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                            {acc.email} · {acc.summary}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right auth card */}
          <div className="lg:col-span-6 flex items-center">
            <div className="w-full glass-modal rounded-2xl p-6 sm:p-8">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/5 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Register
                </button>
              </div>

              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {mode === 'login' ? 'Sign in to Chronos' : 'Create a workspace account'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {mode === 'login'
                  ? 'Use any demo email with password "password123".'
                  : 'Stored locally in your browser with role-based permissions.'}
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Full name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Rivera"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@scheduler.com"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>

                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Role
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    >
                      <option value="ADMIN">ADMIN — Full access</option>
                      <option value="OPERATOR">OPERATOR — Jobs &amp; Templates</option>
                      <option value="VIEWER">VIEWER — Read-only</option>
                    </select>
                  </div>
                )}

                {error && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
                >
                  <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
