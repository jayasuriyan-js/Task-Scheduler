import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppRoute,
  DatabaseState,
  ExecutionStatus,
  Job,
  JobDependency,
  JobExecution,
  JobLog,
  JobPriority,
  JobStatus,
  JobTemplate,
  JobTemplateData,
  LogLevel,
  LogSource,
  NotificationRecord,
  NotificationType,
  ScheduledJob,
  SystemSettings,
  ToastItem,
  User,
  UserRole,
} from '../types/schema';
import { createSeedDatabase } from '../data/seed';
import { getNextCronRuns } from '../utils/cron';

const DB_STORAGE_KEY = 'chronos_scheduler_db_v1';
const USER_STORAGE_KEY = 'chronos_scheduler_user_v1';
const THEME_STORAGE_KEY = 'chronos_scheduler_theme_v1';

export type ThemeMode = 'dark' | 'light';

export interface JobFormInput {
  name: string;
  description: string;
  cron_expression: string;
  priority: JobPriority;
  status?: JobStatus;
  dependency_job_id?: number | null;
  dependency_required?: boolean;
}

interface SchedulerContextValue {
  db: DatabaseState;
  currentUser: User | null;
  theme: ThemeMode;
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;

  // Navigation helpers
  selectedExecutionId: number | null;
  setSelectedExecutionId: (id: number | null) => void;
  logFilterExecutionId: number | null;
  setLogFilterExecutionId: (id: number | null) => void;
  notificationsDrawerOpen: boolean;
  setNotificationsDrawerOpen: (open: boolean) => void;

  // Job modal orchestration
  jobModalOpen: boolean;
  editingJob: Job | null;
  prefillTemplateData: JobTemplateData | null;
  openCreateJobModal: (templateData?: JobTemplateData | null) => void;
  openEditJobModal: (job: Job) => void;
  closeJobModal: () => void;

  // Permissions
  canManageJobs: boolean;
  canManageTemplates: boolean;
  canManageAdmin: boolean;

  // Auth
  login: (email: string, password: string) => { ok: boolean; error?: string };
  register: (name: string, email: string, password: string, role: UserRole) => { ok: boolean; error?: string };
  loginAsDemo: (role: UserRole) => void;
  switchDemoUser: (userId: number) => void;
  logout: () => void;

  // Jobs CRUD & Execution
  createJob: (input: JobFormInput) => Job;
  updateJob: (jobId: number, input: JobFormInput) => void;
  deleteJob: (jobId: number) => void;
  togglePauseJob: (jobId: number) => void;
  runJobNow: (jobId: number, forceOutcome?: 'SUCCESS' | 'FAILED') => JobExecution | null;
  runningJobIds: number[];

  // Dependencies helper
  getJobDependencies: (jobId: number) => JobDependency[];

  // Templates
  createTemplate: (data: JobTemplateData) => JobTemplate;
  deleteTemplate: (templateId: number) => void;

  // Notifications
  unreadNotificationsCount: number;
  markNotificationRead: (id: number) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: number) => void;
  resendNotification: (id: number) => void;

  // Admin
  addUser: (name: string, email: string, role: UserRole, password?: string) => { ok: boolean; error?: string };
  updateUserRole: (userId: number, role: UserRole) => void;
  deleteUser: (userId: number) => { ok: boolean; error?: string };
  updateSettings: (settings: Partial<SystemSettings>) => void;
  resetDemoData: () => void;

  // Toasts
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const SchedulerContext = createContext<SchedulerContextValue | null>(null);

function loadInitialDb(): DatabaseState {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.jobs)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data
  }
  return createSeedDatabase();
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

function loadInitialUserId(db: DatabaseState): number | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (raw === 'logged_out') return null;
    if (raw) {
      const id = Number(raw);
      if (db.users.some((u) => u.id === id)) return id;
    }
  } catch {
    // ignore
  }
  // Show login screen initially? Let's land on login screen so the user experiences the sleek Auth + Demo Role Switcher, or auto-login?
  // Prompt: "Provide a sleek Login/Register screen plus a quick Demo Role Switcher inside the app (or demo buttons on login...)"
  // Starting authenticated as ADMIN with a visible Logout + Demo Role Switcher makes the live dashboard immediately alive on first load AND lets users visit the Login/Register screen via Sign Out!
  return db.users[0]?.id ?? null;
}

function nextId(items: Array<{ id: number }>, fallbackStart = 1): number {
  if (items.length === 0) return fallbackStart;
  return Math.max(...items.map((item) => item.id)) + 1;
}

export const SchedulerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState>(() => loadInitialDb());
  const [theme, setThemeState] = useState<ThemeMode>(() => loadInitialTheme());
  const [currentUserId, setCurrentUserId] = useState<number | null>(() => loadInitialUserId(loadInitialDb()));
  const [route, setRouteState] = useState<AppRoute>('dashboard');

  const [selectedExecutionId, setSelectedExecutionId] = useState<number | null>(null);
  const [logFilterExecutionId, setLogFilterExecutionId] = useState<number | null>(null);
  const [notificationsDrawerOpen, setNotificationsDrawerOpen] = useState(false);

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [prefillTemplateData, setPrefillTemplateData] = useState<JobTemplateData | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota errors
    }
  }, [db]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(USER_STORAGE_KEY, currentUserId === null ? 'logged_out' : String(currentUserId));
    } catch {
      // ignore
    }
  }, [currentUserId]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === currentUserId) ?? null,
    [db.users, currentUserId]
  );

  const canManageJobs = currentUser?.role === 'ADMIN' || currentUser?.role === 'OPERATOR';
  const canManageTemplates = currentUser?.role === 'ADMIN' || currentUser?.role === 'OPERATOR';
  const canManageAdmin = currentUser?.role === 'ADMIN';

  const setRoute = useCallback(
    (next: AppRoute) => {
      if (next === 'admin' && currentUser?.role !== 'ADMIN') {
        setRouteState('dashboard');
        return;
      }
      setRouteState(next);
    },
    [currentUser?.role]
  );

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
    timersRef.current.push(timer);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  // Auth
  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'No account found with that email address.' };
      }
      if (user.password !== password) {
        return { ok: false, error: 'Incorrect password. Demo accounts use "password123".' };
      }
      setCurrentUserId(user.id);
      setRouteState('dashboard');
      pushToast({ title: `Welcome back, ${user.name}`, description: `Signed in as ${user.role}`, variant: 'success' });
      return { ok: true };
    },
    [db.users, pushToast]
  );

  const register = useCallback(
    (name: string, email: string, password: string, role: UserRole) => {
      const normalized = email.trim().toLowerCase();
      if (!name.trim() || !normalized || password.length < 6) {
        return { ok: false, error: 'Enter a name, valid email, and password (min 6 characters).' };
      }
      if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const newUser: User = {
        id: nextId(db.users, 1),
        name: name.trim(),
        email: normalized,
        password,
        role,
        created_at: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, users: [...prev.users, newUser] }));
      setCurrentUserId(newUser.id);
      setRouteState('dashboard');
      pushToast({ title: 'Account created', description: `Signed in as ${newUser.role}`, variant: 'success' });
      return { ok: true };
    },
    [db.users, pushToast]
  );

  const loginAsDemo = useCallback(
    (role: UserRole) => {
      const user = db.users.find((u) => u.role === role) ?? db.users[0];
      if (!user) return;
      setCurrentUserId(user.id);
      setRouteState('dashboard');
      pushToast({ title: `Switched to ${user.name}`, description: `Active role: ${user.role}`, variant: 'info' });
    },
    [db.users, pushToast]
  );

  const switchDemoUser = useCallback(
    (userId: number) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) return;
      setCurrentUserId(user.id);
      if (user.role !== 'ADMIN' && route === 'admin') {
        setRouteState('dashboard');
      }
      pushToast({ title: `Role switched to ${user.role}`, description: `Acting as ${user.name}`, variant: 'info' });
    },
    [db.users, route, pushToast]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    setNotificationsDrawerOpen(false);
    setSelectedExecutionId(null);
  }, []);

  // Job modal orchestration
  const openCreateJobModal = useCallback((templateData?: JobTemplateData | null) => {
    setEditingJob(null);
    setPrefillTemplateData(templateData ?? null);
    setJobModalOpen(true);
  }, []);

  const openEditJobModal = useCallback((job: Job) => {
    setEditingJob(job);
    setPrefillTemplateData(null);
    setJobModalOpen(true);
  }, []);

  const closeJobModal = useCallback(() => {
    setJobModalOpen(false);
    setEditingJob(null);
    setPrefillTemplateData(null);
  }, []);

  const getJobDependencies = useCallback(
    (jobId: number) => db.job_dependencies.filter((d) => d.job_id === jobId),
    [db.job_dependencies]
  );

  // Jobs CRUD
  const createJob = useCallback(
    (input: JobFormInput): Job => {
      const nowIso = new Date().toISOString();
      const newJobId = nextId(db.jobs, 101);
      const newJob: Job = {
        id: newJobId,
        name: input.name.trim(),
        description: input.description.trim(),
        cron_expression: input.cron_expression.trim(),
        priority: input.priority,
        status: input.status ?? 'ACTIVE',
        created_by: currentUser?.id ?? 1,
        created_at: nowIso,
        updated_at: nowIso,
      };

      const nextRuns = getNextCronRuns(newJob.cron_expression, 1);

      setDb((prev) => {
        const nextDeps = [...prev.job_dependencies];
        if (input.dependency_job_id) {
          nextDeps.push({
            id: nextId(nextDeps, 1),
            job_id: newJobId,
            depends_on_job_id: input.dependency_job_id,
            is_required: input.dependency_required ?? true,
          });
        }

        const nextScheduled = [...prev.scheduled_jobs];
        if (nextRuns[0] && newJob.status !== 'PAUSED') {
          nextScheduled.push({
            id: nextId(nextScheduled, 1),
            job_id: newJobId,
            scheduled_time: nextRuns[0].toISOString(),
            status: 'PENDING',
            created_at: nowIso,
          });
        }

        return {
          ...prev,
          jobs: [newJob, ...prev.jobs],
          job_dependencies: nextDeps,
          scheduled_jobs: nextScheduled,
        };
      });

      pushToast({ title: 'Job created', description: `"${newJob.name}" added to schedule.`, variant: 'success' });
      return newJob;
    },
    [currentUser?.id, db.jobs, pushToast]
  );

  const updateJob = useCallback(
    (jobId: number, input: JobFormInput) => {
      const nowIso = new Date().toISOString();
      setDb((prev) => {
        const jobs = prev.jobs.map((job) =>
          job.id === jobId
            ? {
                ...job,
                name: input.name.trim(),
                description: input.description.trim(),
                cron_expression: input.cron_expression.trim(),
                priority: input.priority,
                status: input.status ?? job.status,
                updated_at: nowIso,
              }
            : job
        );

        let deps = prev.job_dependencies.filter((d) => d.job_id !== jobId);
        if (input.dependency_job_id && input.dependency_job_id !== jobId) {
          deps = [
            ...deps,
            {
              id: nextId(deps, 1),
              job_id: jobId,
              depends_on_job_id: input.dependency_job_id,
              is_required: input.dependency_required ?? true,
            },
          ];
        }

        // Refresh pending scheduled entry for updated cron
        let scheduled = prev.scheduled_jobs.filter((s) => !(s.job_id === jobId && s.status === 'PENDING'));
        const updatedJob = jobs.find((j) => j.id === jobId);
        if (updatedJob && updatedJob.status !== 'PAUSED') {
          const nextRun = getNextCronRuns(updatedJob.cron_expression, 1)[0];
          if (nextRun) {
            scheduled = [
              ...scheduled,
              {
                id: nextId(scheduled, 1),
                job_id: jobId,
                scheduled_time: nextRun.toISOString(),
                status: 'PENDING',
                created_at: nowIso,
              },
            ];
          }
        }

        return {
          ...prev,
          jobs,
          job_dependencies: deps,
          scheduled_jobs: scheduled,
        };
      });
      pushToast({ title: 'Job updated', description: `Saved changes to "${input.name.trim()}".`, variant: 'success' });
    },
    [pushToast]
  );

  const deleteJob = useCallback(
    (jobId: number) => {
      const target = db.jobs.find((j) => j.id === jobId);
      setDb((prev) => {
        const removedExecIds = new Set(prev.job_executions.filter((e) => e.job_id === jobId).map((e) => e.id));
        return {
          ...prev,
          jobs: prev.jobs.filter((j) => j.id !== jobId),
          job_dependencies: prev.job_dependencies.filter(
            (d) => d.job_id !== jobId && d.depends_on_job_id !== jobId
          ),
          scheduled_jobs: prev.scheduled_jobs.filter((s) => s.job_id !== jobId),
          job_executions: prev.job_executions.filter((e) => e.job_id !== jobId),
          job_logs: prev.job_logs.filter((l) => !removedExecIds.has(l.execution_id)),
          notifications: prev.notifications.filter((n) => n.job_id !== jobId),
        };
      });
      pushToast({
        title: 'Job deleted',
        description: target ? `"${target.name}" and its linked schedule were removed.` : undefined,
        variant: 'info',
      });
    },
    [db.jobs, pushToast]
  );

  const togglePauseJob = useCallback(
    (jobId: number) => {
      const target = db.jobs.find((j) => j.id === jobId);
      if (!target || target.status === 'RUNNING') return;
      const nextStatus: JobStatus = target.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
      const nowIso = new Date().toISOString();

      setDb((prev) => {
        const jobs = prev.jobs.map((j) =>
          j.id === jobId ? { ...j, status: nextStatus, updated_at: nowIso } : j
        );
        let scheduled = prev.scheduled_jobs;
        if (nextStatus === 'PAUSED') {
          scheduled = scheduled.map((s) =>
            s.job_id === jobId && (s.status === 'PENDING' || s.status === 'QUEUED')
              ? { ...s, status: 'CANCELLED' }
              : s
          );
        } else {
          const nextRun = getNextCronRuns(target.cron_expression, 1)[0];
          if (nextRun) {
            scheduled = [
              ...scheduled,
              {
                id: nextId(scheduled, 1),
                job_id: jobId,
                scheduled_time: nextRun.toISOString(),
                status: 'PENDING',
                created_at: nowIso,
              },
            ];
          }
        }
        return { ...prev, jobs, scheduled_jobs: scheduled };
      });

      pushToast({
        title: nextStatus === 'PAUSED' ? 'Job paused' : 'Job resumed',
        description: target.name,
        variant: 'info',
      });
    },
    [db.jobs, pushToast]
  );

  const runningJobIds = useMemo(
    () => db.jobs.filter((j) => j.status === 'RUNNING').map((j) => j.id),
    [db.jobs]
  );

  // Live Simulated Execution Runner
  const runJobNow = useCallback(
    (jobId: number, forceOutcome?: 'SUCCESS' | 'FAILED'): JobExecution | null => {
      const job = db.jobs.find((j) => j.id === jobId);
      if (!job) return null;
      if (job.status === 'RUNNING') {
        pushToast({ title: 'Already running', description: `"${job.name}" is currently executing.`, variant: 'warning' });
        return null;
      }

      const startMs = Date.now();
      const startedAt = new Date(startMs).toISOString();
      const executor = jobId % 2 === 0 ? 'WORKER-1' : 'WORKER-2';
      const executionId = nextId(db.job_executions, 5001);

      const newExecution: JobExecution = {
        id: executionId,
        job_id: job.id,
        started_at: startedAt,
        completed_at: null,
        status: 'RUNNING',
        exit_code: null,
        duration: null,
        executor,
      };

      const requiredDeps = db.job_dependencies.filter((d) => d.job_id === job.id && d.is_required);
      const upstreamFailed = requiredDeps.some((dep) => {
        const upJob = db.jobs.find((j) => j.id === dep.depends_on_job_id);
        return upJob?.status === 'FAILED';
      });

      const willFail =
        forceOutcome === 'FAILED'
          ? true
          : forceOutcome === 'SUCCESS'
            ? false
            : upstreamFailed
              ? Math.random() < 0.55
              : Math.random() < 0.22;

      const appendLog = (log_level: LogLevel, message: string, source: LogSource) => {
        setDb((prev) => {
          const log: JobLog = {
            id: nextId(prev.job_logs, 1),
            execution_id: executionId,
            log_level,
            message,
            timestamp: new Date().toISOString(),
            source,
          };
          return { ...prev, job_logs: [...prev.job_logs, log] };
        });
      };

      // Mark job & execution RUNNING immediately
      setDb((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === job.id ? { ...j, status: 'RUNNING', updated_at: startedAt } : j
        ),
        job_executions: [newExecution, ...prev.job_executions],
        job_logs: [
          ...prev.job_logs,
          {
            id: nextId(prev.job_logs, 1),
            execution_id: executionId,
            log_level: 'INFO',
            message: `Manual execution triggered for "${job.name}" (#${job.id}) by ${currentUser?.email ?? 'system'}.`,
            timestamp: startedAt,
            source: 'SCHEDULER',
          },
        ],
      }));

      pushToast({
        title: `Running "${job.name}"`,
        description: `Dispatched to ${executor} · Execution #${executionId}`,
        variant: 'info',
      });

      const t1 = window.setTimeout(() => {
        appendLog(
          'DEBUG',
          `Acquired worker slot on ${executor} (concurrency pool active: ${db.settings.thread_pool_size}).`,
          executor as LogSource
        );
      }, 650);

      const t2 = window.setTimeout(() => {
        if (requiredDeps.length > 0) {
          const depNames = requiredDeps
            .map((d) => db.jobs.find((j) => j.id === d.depends_on_job_id)?.name ?? `#${d.depends_on_job_id}`)
            .join(', ');
          appendLog(
            upstreamFailed ? 'WARN' : 'INFO',
            upstreamFailed
              ? `Upstream dependency warning (${depNames} last run failed); proceeding with fallback snapshot.`
              : `Verified required dependencies: ${depNames}.`,
            'SCHEDULER'
          );
        } else {
          appendLog('INFO', `Initialized runtime environment and loaded job configuration.`, executor as LogSource);
        }
      }, 1350);

      const t3 = window.setTimeout(() => {
        appendLog(
          willFail ? 'WARN' : 'INFO',
          willFail
            ? `Transient lock contention detected on target partition; retrying step (1/${db.settings.default_retry_count}).`
            : `Processing payload batch and streaming checksum validation...`,
          executor as LogSource
        );
      }, 2150);

      const finishDelay = 3050 + Math.floor(Math.random() * 650);
      const t4 = window.setTimeout(() => {
        const completedAt = new Date().toISOString();
        const finalDuration = Date.now() - startMs;
        const finalStatus: ExecutionStatus = willFail ? 'FAILED' : 'SUCCESS';
        const exitCode = willFail ? 1 : 0;

        setDb((prev) => {
          const nextLogId = nextId(prev.job_logs, 1);
          const logsToAdd: JobLog[] = willFail
            ? [
                {
                  id: nextLogId,
                  execution_id: executionId,
                  log_level: 'ERROR',
                  message: `Step execution aborted: upstream connection reset (exit_code=1).`,
                  timestamp: completedAt,
                  source: executor as LogSource,
                },
                {
                  id: nextLogId + 1,
                  execution_id: executionId,
                  log_level: 'ERROR',
                  message: `Execution #${executionId} finished with status FAILED after ${finalDuration}ms.`,
                  timestamp: completedAt,
                  source: 'SYSTEM',
                },
              ]
            : [
                {
                  id: nextLogId,
                  execution_id: executionId,
                  log_level: 'INFO',
                  message: `Output artifacts verified and state checkpoint committed.`,
                  timestamp: completedAt,
                  source: executor as LogSource,
                },
                {
                  id: nextLogId + 1,
                  execution_id: executionId,
                  log_level: 'INFO',
                  message: `Execution #${executionId} finished with status SUCCESS (exit_code=0, ${finalDuration}ms).`,
                  timestamp: completedAt,
                  source: 'SYSTEM',
                },
              ];

          const notifType: NotificationType = willFail ? 'SLACK' : 'IN_APP';
          const recipient = willFail ? '#ops-alerts' : currentUser?.email ?? 'admin@scheduler.com';
          const newNotification: NotificationRecord = {
            id: nextId(prev.notifications, 1),
            job_id: job.id,
            type: notifType,
            sent_at: completedAt,
            recipient,
            status: willFail ? 'UNREAD' : 'SENT',
            summary: willFail
              ? `${job.name} failed on ${executor} (exit code 1, ${finalDuration}ms).`
              : `${job.name} completed successfully on ${executor} in ${finalDuration}ms.`,
          };

          const shouldAddAlert = willFail ? prev.settings.alert_on_failure : prev.settings.alert_on_recovery;

          // Enqueue next scheduled run
          const nextRun = getNextCronRuns(job.cron_expression, 1)[0];
          const updatedScheduled: ScheduledJob[] = prev.scheduled_jobs.some(
            (s) => s.job_id === job.id && s.status === 'PENDING'
          )
            ? prev.scheduled_jobs
            : nextRun
              ? [
                  ...prev.scheduled_jobs,
                  {
                    id: nextId(prev.scheduled_jobs, 1),
                    job_id: job.id,
                    scheduled_time: nextRun.toISOString(),
                    status: 'PENDING',
                    created_at: completedAt,
                  },
                ]
              : prev.scheduled_jobs;

          return {
            ...prev,
            jobs: prev.jobs.map((j) =>
              j.id === job.id ? { ...j, status: finalStatus, updated_at: completedAt } : j
            ),
            job_executions: prev.job_executions.map((ex) =>
              ex.id === executionId
                ? {
                    ...ex,
                    completed_at: completedAt,
                    status: finalStatus,
                    exit_code: exitCode,
                    duration: finalDuration,
                  }
                : ex
            ),
            job_logs: [...prev.job_logs, ...logsToAdd],
            notifications: shouldAddAlert ? [newNotification, ...prev.notifications] : prev.notifications,
            scheduled_jobs: updatedScheduled,
          };
        });

        pushToast({
          title: willFail ? `Execution failed: ${job.name}` : `Execution succeeded: ${job.name}`,
          description: `Exit code ${exitCode} · ${finalDuration}ms on ${executor}`,
          variant: willFail ? 'error' : 'success',
        });
      }, finishDelay);

      timersRef.current.push(t1, t2, t3, t4);
      return newExecution;
    },
    [currentUser?.email, db.job_dependencies, db.job_executions, db.jobs, db.settings.default_retry_count, db.settings.thread_pool_size, pushToast]
  );

  // Templates
  const createTemplate = useCallback(
    (data: JobTemplateData): JobTemplate => {
      const tpl: JobTemplate = {
        id: nextId(db.job_templates, 1),
        name: data.name.trim(),
        description: data.description.trim(),
        template_data: JSON.stringify(data),
        created_at: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, job_templates: [tpl, ...prev.job_templates] }));
      pushToast({ title: 'Template saved', description: tpl.name, variant: 'success' });
      return tpl;
    },
    [db.job_templates, pushToast]
  );

  const deleteTemplate = useCallback(
    (templateId: number) => {
      setDb((prev) => ({
        ...prev,
        job_templates: prev.job_templates.filter((t) => t.id !== templateId),
      }));
      pushToast({ title: 'Template deleted', variant: 'info' });
    },
    [pushToast]
  );

  // Notifications
  const unreadNotificationsCount = useMemo(
    () => db.notifications.filter((n) => n.status === 'UNREAD' || n.status === 'FAILED').length,
    [db.notifications]
  );

  const markNotificationRead = useCallback((id: number) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, status: 'READ' } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.status === 'UNREAD' ? { ...n, status: 'READ' } : n
      ),
    }));
    pushToast({ title: 'All alerts marked as read', variant: 'info' });
  }, [pushToast]);

  const deleteNotification = useCallback((id: number) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
  }, []);

  const resendNotification = useCallback(
    (id: number) => {
      setDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, status: 'SENT', sent_at: new Date().toISOString() } : n
        ),
      }));
      pushToast({ title: 'Notification re-dispatched', description: 'Delivery status updated to SENT.', variant: 'success' });
    },
    [pushToast]
  );

  // Admin
  const addUser = useCallback(
    (name: string, email: string, role: UserRole, password = 'password123') => {
      const normalized = email.trim().toLowerCase();
      if (!name.trim() || !normalized) {
        return { ok: false, error: 'Name and email are required.' };
      }
      if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'Email is already registered.' };
      }
      const user: User = {
        id: nextId(db.users, 1),
        name: name.trim(),
        email: normalized,
        password,
        role,
        created_at: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, users: [...prev.users, user] }));
      pushToast({ title: 'User added', description: `${user.name} (${user.role})`, variant: 'success' });
      return { ok: true };
    },
    [db.users, pushToast]
  );

  const updateUserRole = useCallback(
    (userId: number, role: UserRole) => {
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
      }));
      pushToast({ title: 'Role updated', description: `Assigned ${role} permissions.`, variant: 'success' });
    },
    [pushToast]
  );

  const deleteUser = useCallback(
    (userId: number) => {
      if (userId === currentUserId) {
        return { ok: false, error: 'You cannot delete the currently active user account.' };
      }
      setDb((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
      }));
      pushToast({ title: 'User removed', variant: 'info' });
      return { ok: true };
    },
    [currentUserId, pushToast]
  );

  const updateSettings = useCallback(
    (partial: Partial<SystemSettings>) => {
      setDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }));
      pushToast({ title: 'Scheduler settings saved', variant: 'success' });
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    const fresh = createSeedDatabase();
    setDb(fresh);
    setCurrentUserId(fresh.users[0].id);
    setRouteState('dashboard');
    pushToast({ title: 'Demo data restored', description: 'All 8 tables reset to initial seed state.', variant: 'info' });
  }, [pushToast]);

  const value: SchedulerContextValue = {
    db,
    currentUser,
    theme,
    route,
    setRoute,
    toggleTheme,
    setTheme,
    selectedExecutionId,
    setSelectedExecutionId,
    logFilterExecutionId,
    setLogFilterExecutionId,
    notificationsDrawerOpen,
    setNotificationsDrawerOpen,
    jobModalOpen,
    editingJob,
    prefillTemplateData,
    openCreateJobModal,
    openEditJobModal,
    closeJobModal,
    canManageJobs,
    canManageTemplates,
    canManageAdmin,
    login,
    register,
    loginAsDemo,
    switchDemoUser,
    logout,
    createJob,
    updateJob,
    deleteJob,
    togglePauseJob,
    runJobNow,
    runningJobIds,
    getJobDependencies,
    createTemplate,
    deleteTemplate,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    resendNotification,
    addUser,
    updateUserRole,
    deleteUser,
    updateSettings,
    resetDemoData,
    toasts,
    dismissToast,
    pushToast,
  };

  return <SchedulerContext.Provider value={value}>{children}</SchedulerContext.Provider>;
};

export function useScheduler(): SchedulerContextValue {
  const ctx = useContext(SchedulerContext);
  if (!ctx) throw new Error('useScheduler must be used within SchedulerProvider');
  return ctx;
}
