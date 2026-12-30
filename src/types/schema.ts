export type UserRole = 'ADMIN' | 'OPERATOR' | 'VIEWER';

export type JobPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export type JobStatus = 'ACTIVE' | 'PAUSED' | 'RUNNING' | 'SUCCESS' | 'FAILED';

export type ExecutionStatus = 'RUNNING' | 'SUCCESS' | 'FAILED';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

export type LogSource = 'SCHEDULER' | 'WORKER-1' | 'WORKER-2' | 'SYSTEM';

export type ScheduledJobStatus = 'PENDING' | 'QUEUED' | 'DISPATCHED' | 'CANCELLED';

export type NotificationType = 'EMAIL' | 'SLACK' | 'WEBHOOK' | 'IN_APP';

export type NotificationStatus = 'SENT' | 'FAILED' | 'UNREAD' | 'READ';

/**
 * Table 1: users
 */
export interface User {
  id: number;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  created_at: string;
  avatar_url?: string;
}

/**
 * Table 2: jobs
 */
export interface Job {
  id: number;
  name: string;
  description: string;
  cron_expression: string;
  priority: JobPriority;
  status: JobStatus;
  created_by: number;
  created_at: string;
  updated_at: string;
}

/**
 * Table 3: job_executions
 */
export interface JobExecution {
  id: number;
  job_id: number;
  started_at: string;
  completed_at: string | null;
  status: ExecutionStatus;
  exit_code: number | null;
  duration: number | null; // milliseconds
  executor: string;
}

/**
 * Table 4: job_logs
 */
export interface JobLog {
  id: number;
  execution_id: number;
  log_level: LogLevel;
  message: string;
  timestamp: string;
  source: LogSource;
}

/**
 * Table 5: job_dependencies
 */
export interface JobDependency {
  id: number;
  job_id: number;
  depends_on_job_id: number;
  is_required: boolean;
}

export interface JobTemplateData {
  name: string;
  description: string;
  cron_expression: string;
  priority: JobPriority;
  category: string;
  default_executor: string;
  timeout_seconds: number;
  retries: number;
  steps: string[];
}

/**
 * Table 6: job_templates
 */
export interface JobTemplate {
  id: number;
  name: string;
  description: string;
  template_data: string; // JSON string matching JobTemplateData
  created_at: string;
}

/**
 * Table 7: scheduled_jobs
 */
export interface ScheduledJob {
  id: number;
  job_id: number;
  scheduled_time: string;
  status: ScheduledJobStatus;
  created_at: string;
}

/**
 * Table 8: notifications
 */
export interface NotificationRecord {
  id: number;
  job_id: number;
  type: NotificationType;
  sent_at: string;
  recipient: string;
  status: NotificationStatus;
  summary?: string;
}

export interface SystemSettings {
  poll_interval_seconds: number;
  thread_pool_size: number;
  default_retry_count: number;
  log_retention_days: number;
  alert_on_failure: boolean;
  alert_on_recovery: boolean;
  timezone: string;
}

export interface DatabaseState {
  users: User[];
  jobs: Job[];
  job_executions: JobExecution[];
  job_logs: JobLog[];
  job_dependencies: JobDependency[];
  job_templates: JobTemplate[];
  scheduled_jobs: ScheduledJob[];
  notifications: NotificationRecord[];
  settings: SystemSettings;
}

export type AppRoute =
  | 'dashboard'
  | 'jobs'
  | 'executions'
  | 'logs'
  | 'templates'
  | 'notifications'
  | 'admin';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'error' | 'warning';
}
