import { DatabaseState, JobTemplateData } from '../types/schema';

const now = Date.now();
const min = 60 * 1000;
const hour = 60 * min;
const day = 24 * hour;

function isoAgo(ms: number): string {
  return new Date(now - ms).toISOString();
}

function isoAhead(ms: number): string {
  return new Date(now + ms).toISOString();
}

const templateBackup: JobTemplateData = {
  name: 'Daily Database Backup',
  description: 'Full encrypted PostgreSQL snapshot uploaded to object storage with checksum verification.',
  cron_expression: '0 2 * * *',
  priority: 'HIGH',
  category: 'Infrastructure',
  default_executor: 'WORKER-1',
  timeout_seconds: 900,
  retries: 3,
  steps: [
    'Acquire read-consistent snapshot lock',
    'Stream pg_dump archive through zstd compressor',
    'Encrypt payload with KMS envelope key',
    'Verify SHA-256 manifest and upload to S3',
  ],
};

const templateHealth: JobTemplateData = {
  name: 'API Health Check',
  description: 'Synthetic latency and status code probe across primary gateway endpoints.',
  cron_expression: '*/5 * * * *',
  priority: 'MEDIUM',
  category: 'Observability',
  default_executor: 'WORKER-2',
  timeout_seconds: 45,
  retries: 2,
  steps: [
    'Resolve active ingress DNS records',
    'Probe /healthz and /readyz TLS endpoints',
    'Validate p95 latency threshold (<250ms)',
    'Push metric snapshot to time-series store',
  ],
};

const templateCleanup: JobTemplateData = {
  name: 'Cleanup Temp Files',
  description: 'Reclaim expired build artifacts, orphaned staging uploads, and rotated log segments.',
  cron_expression: '0 4 * * 0',
  priority: 'LOW',
  category: 'Maintenance',
  default_executor: 'WORKER-1',
  timeout_seconds: 300,
  retries: 1,
  steps: [
    'Scan ephemeral volumes for files older than 7 days',
    'Skip active lockfiles and pinned releases',
    'Purge stale temp artifacts in batched deletes',
    'Emit reclaimed disk capacity summary',
  ],
};

export function createSeedDatabase(): DatabaseState {
  return {
    users: [
      {
        id: 1,
        email: 'admin@scheduler.com',
        password: 'password123',
        name: 'Priya Nair',
        role: 'ADMIN',
        created_at: isoAgo(120 * day),
        avatar_url: '/src/assets/images/avatar_admin_1798650203331.jpg',
      },
      {
        id: 2,
        email: 'operator@scheduler.com',
        password: 'password123',
        name: 'Daniel Brooks',
        role: 'OPERATOR',
        created_at: isoAgo(84 * day),
        avatar_url: '/src/assets/images/avatar_operator_1798650203209.jpg',
      },
      {
        id: 3,
        email: 'viewer@scheduler.com',
        password: 'password123',
        name: 'Hannah Lindqvist',
        role: 'VIEWER',
        created_at: isoAgo(42 * day),
        avatar_url: '/src/assets/images/avatar_viewer_1798650202001.jpg',
      },
    ],

    jobs: [
      {
        id: 101,
        name: 'Nightly Database Backup',
        description: 'Encrypted snapshot of primary production ledger and user tables pushed to cold storage.',
        cron_expression: '0 2 * * *',
        priority: 'HIGH',
        status: 'ACTIVE',
        created_by: 1,
        created_at: isoAgo(95 * day),
        updated_at: isoAgo(2 * day),
      },
      {
        id: 102,
        name: 'Analytics Warehouse ETL',
        description: 'Extracts incremental transactions, normalizes schema, and loads daily rollup marts.',
        cron_expression: '30 3 * * *',
        priority: 'HIGH',
        status: 'FAILED',
        created_by: 1,
        created_at: isoAgo(72 * day),
        updated_at: isoAgo(5 * hour),
      },
      {
        id: 103,
        name: 'API Gateway Health Probe',
        description: 'Synthetic end-to-end check across regional API ingress routes and auth token issuers.',
        cron_expression: '*/5 * * * *',
        priority: 'MEDIUM',
        status: 'ACTIVE',
        created_by: 2,
        created_at: isoAgo(64 * day),
        updated_at: isoAgo(12 * hour),
      },
      {
        id: 104,
        name: 'Customer Digest Dispatch',
        description: 'Compiles and queues weekly activity summaries for opted-in workspace accounts.',
        cron_expression: '0 9 * * 1-5',
        priority: 'MEDIUM',
        status: 'ACTIVE',
        created_by: 2,
        created_at: isoAgo(48 * day),
        updated_at: isoAgo(3 * day),
      },
      {
        id: 105,
        name: 'Cleanup Temp Artifacts',
        description: 'Purges expired worker scratch directories, old cache chunks, and uncompressed debug dumps.',
        cron_expression: '0 4 * * 0',
        priority: 'LOW',
        status: 'PAUSED',
        created_by: 2,
        created_at: isoAgo(38 * day),
        updated_at: isoAgo(6 * day),
      },
      {
        id: 106,
        name: 'Search Index Compaction',
        description: 'Merges fragmented Lucene segments and warms query caches after warehouse refresh.',
        cron_expression: '0 5 * * *',
        priority: 'LOW',
        status: 'SUCCESS',
        created_by: 1,
        created_at: isoAgo(29 * day),
        updated_at: isoAgo(1 * day),
      },
    ],

    // 2 chained dependencies: 102 depends on 101; 106 depends on 102
    job_dependencies: [
      {
        id: 1,
        job_id: 102,
        depends_on_job_id: 101,
        is_required: true,
      },
      {
        id: 2,
        job_id: 106,
        depends_on_job_id: 102,
        is_required: true,
      },
    ],

    job_templates: [
      {
        id: 1,
        name: 'Daily Database Backup',
        description: templateBackup.description,
        template_data: JSON.stringify(templateBackup),
        created_at: isoAgo(60 * day),
      },
      {
        id: 2,
        name: 'API Health Check',
        description: templateHealth.description,
        template_data: JSON.stringify(templateHealth),
        created_at: isoAgo(45 * day),
      },
      {
        id: 3,
        name: 'Cleanup Temp Files',
        description: templateCleanup.description,
        template_data: JSON.stringify(templateCleanup),
        created_at: isoAgo(30 * day),
      },
    ],

    job_executions: [
      {
        id: 5012,
        job_id: 103,
        started_at: isoAgo(8 * min),
        completed_at: isoAgo(8 * min - 1420),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 1420,
        executor: 'WORKER-2',
      },
      {
        id: 5011,
        job_id: 101,
        started_at: isoAgo(3 * hour),
        completed_at: isoAgo(3 * hour - 42180),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 42180,
        executor: 'WORKER-1',
      },
      {
        id: 5010,
        job_id: 102,
        started_at: isoAgo(5 * hour),
        completed_at: isoAgo(5 * hour - 18940),
        status: 'FAILED',
        exit_code: 1,
        duration: 18940,
        executor: 'WORKER-1',
      },
      {
        id: 5009,
        job_id: 104,
        started_at: isoAgo(1 * day + 2 * hour),
        completed_at: isoAgo(1 * day + 2 * hour - 11420),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 11420,
        executor: 'WORKER-2',
      },
      {
        id: 5008,
        job_id: 106,
        started_at: isoAgo(1 * day + 4 * hour),
        completed_at: isoAgo(1 * day + 4 * hour - 26510),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 26510,
        executor: 'WORKER-1',
      },
      {
        id: 5007,
        job_id: 103,
        started_at: isoAgo(2 * day + 1 * hour),
        completed_at: isoAgo(2 * day + 1 * hour - 1680),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 1680,
        executor: 'WORKER-2',
      },
      {
        id: 5006,
        job_id: 101,
        started_at: isoAgo(2 * day + 6 * hour),
        completed_at: isoAgo(2 * day + 6 * hour - 39820),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 39820,
        executor: 'WORKER-1',
      },
      {
        id: 5005,
        job_id: 105,
        started_at: isoAgo(3 * day + 3 * hour),
        completed_at: isoAgo(3 * day + 3 * hour - 8410),
        status: 'FAILED',
        exit_code: 1,
        duration: 8410,
        executor: 'WORKER-1',
      },
      {
        id: 5004,
        job_id: 104,
        started_at: isoAgo(3 * day + 5 * hour),
        completed_at: isoAgo(3 * day + 5 * hour - 10900),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 10900,
        executor: 'WORKER-2',
      },
      {
        id: 5003,
        job_id: 102,
        started_at: isoAgo(4 * day + 4 * hour),
        completed_at: isoAgo(4 * day + 4 * hour - 21340),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 21340,
        executor: 'WORKER-1',
      },
      {
        id: 5002,
        job_id: 101,
        started_at: isoAgo(5 * day + 2 * hour),
        completed_at: isoAgo(5 * day + 2 * hour - 44120),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 44120,
        executor: 'WORKER-1',
      },
      {
        id: 5001,
        job_id: 103,
        started_at: isoAgo(6 * day + 1 * hour),
        completed_at: isoAgo(6 * day + 1 * hour - 1510),
        status: 'SUCCESS',
        exit_code: 0,
        duration: 1510,
        executor: 'WORKER-2',
      },
    ],

    // 26 structured log lines
    job_logs: [
      { id: 1, execution_id: 5012, log_level: 'INFO', message: 'Scheduled trigger dispatched for job #103 (API Gateway Health Probe).', timestamp: isoAgo(8 * min), source: 'SCHEDULER' },
      { id: 2, execution_id: 5012, log_level: 'DEBUG', message: 'Claimed worker slot on WORKER-2 (pool utilization 2/8).', timestamp: isoAgo(8 * min - 120), source: 'WORKER-2' },
      { id: 3, execution_id: 5012, log_level: 'INFO', message: 'GET https://api.internal/healthz returned 200 OK in 118ms.', timestamp: isoAgo(8 * min - 640), source: 'WORKER-2' },
      { id: 4, execution_id: 5012, log_level: 'INFO', message: 'GET https://api.internal/readyz returned 200 OK in 94ms.', timestamp: isoAgo(8 * min - 980), source: 'WORKER-2' },
      { id: 5, execution_id: 5012, log_level: 'INFO', message: 'Execution completed with exit code 0 (1420ms).', timestamp: isoAgo(8 * min - 1420), source: 'SYSTEM' },

      { id: 6, execution_id: 5011, log_level: 'INFO', message: 'Starting Nightly Database Backup (#101) under maintenance window.', timestamp: isoAgo(3 * hour), source: 'SCHEDULER' },
      { id: 7, execution_id: 5011, log_level: 'INFO', message: 'Consistent read snapshot acquired at LSN 0/4F92A180.', timestamp: isoAgo(3 * hour - 4200), source: 'WORKER-1' },
      { id: 8, execution_id: 5011, log_level: 'DEBUG', message: 'Compressing archive stream with zstd level 4 (4 threads).', timestamp: isoAgo(3 * hour - 14800), source: 'WORKER-1' },
      { id: 9, execution_id: 5011, log_level: 'WARN', message: 'Network throughput dipped temporarily to 62 MB/s during upload chunk 14/28.', timestamp: isoAgo(3 * hour - 28400), source: 'WORKER-1' },
      { id: 10, execution_id: 5011, log_level: 'INFO', message: 'Uploaded 18.4 GB snapshot to vault bucket; SHA-256 verified.', timestamp: isoAgo(3 * hour - 41800), source: 'WORKER-1' },
      { id: 11, execution_id: 5011, log_level: 'INFO', message: 'Job #101 finished cleanly (exit_code=0, duration=42180ms).', timestamp: isoAgo(3 * hour - 42180), source: 'SYSTEM' },

      { id: 12, execution_id: 5010, log_level: 'INFO', message: 'Dependency check passed: #101 (Nightly Database Backup) succeeded.', timestamp: isoAgo(5 * hour), source: 'SCHEDULER' },
      { id: 13, execution_id: 5010, log_level: 'INFO', message: 'Extracting 148,290 ledger events from replica db-ro-02.', timestamp: isoAgo(5 * hour - 3400), source: 'WORKER-1' },
      { id: 14, execution_id: 5010, log_level: 'DEBUG', message: 'Batch normalization stage completed for partition 2026-12-29.', timestamp: isoAgo(5 * hour - 10200), source: 'WORKER-1' },
      { id: 15, execution_id: 5010, log_level: 'WARN', message: 'Unexpected nullable column "currency_rate" encountered in 4 rows.', timestamp: isoAgo(5 * hour - 15100), source: 'WORKER-1' },
      { id: 16, execution_id: 5010, log_level: 'ERROR', message: 'Warehouse upsert failed: deadlock detected on table mart_daily_revenue.', timestamp: isoAgo(5 * hour - 18300), source: 'WORKER-1' },
      { id: 17, execution_id: 5010, log_level: 'ERROR', message: 'Process terminated with exit code 1 after exhausting 2 inline retries.', timestamp: isoAgo(5 * hour - 18940), source: 'SYSTEM' },

      { id: 18, execution_id: 5009, log_level: 'INFO', message: 'Queued 4,182 digest emails for active workspace subscribers.', timestamp: isoAgo(1 * day + 2 * hour), source: 'SCHEDULER' },
      { id: 19, execution_id: 5009, log_level: 'INFO', message: 'SMTP relay batch 1–4 delivered with 99.9% acceptance rate.', timestamp: isoAgo(1 * day + 2 * hour - 9600), source: 'WORKER-2' },
      { id: 20, execution_id: 5009, log_level: 'INFO', message: 'Execution #5009 succeeded (duration=11420ms).', timestamp: isoAgo(1 * day + 2 * hour - 11420), source: 'SYSTEM' },

      { id: 21, execution_id: 5008, log_level: 'INFO', message: 'Triggered Search Index Compaction (#106) after upstream ETL.', timestamp: isoAgo(1 * day + 4 * hour), source: 'SCHEDULER' },
      { id: 22, execution_id: 5008, log_level: 'DEBUG', message: 'Merged 42 index segments down to 6 optimized blocks.', timestamp: isoAgo(1 * day + 4 * hour - 19500), source: 'WORKER-1' },
      { id: 23, execution_id: 5008, log_level: 'INFO', message: 'Cache warm-up completed across 120 frequent facets.', timestamp: isoAgo(1 * day + 4 * hour - 26510), source: 'SYSTEM' },

      { id: 24, execution_id: 5005, log_level: 'INFO', message: 'Starting Cleanup Temp Artifacts (#105).', timestamp: isoAgo(3 * day + 3 * hour), source: 'SCHEDULER' },
      { id: 25, execution_id: 5005, log_level: 'WARN', message: 'Encountered read-only mount on /var/tmp/artifact-cache.', timestamp: isoAgo(3 * day + 3 * hour - 4800), source: 'WORKER-1' },
      { id: 26, execution_id: 5005, log_level: 'ERROR', message: 'Permission denied while unlinking stale archive chunk (exit_code=1).', timestamp: isoAgo(3 * day + 3 * hour - 8410), source: 'SYSTEM' },
    ],

    scheduled_jobs: [
      { id: 1, job_id: 103, scheduled_time: isoAhead(4 * min), status: 'QUEUED', created_at: isoAgo(5 * min) },
      { id: 2, job_id: 103, scheduled_time: isoAhead(9 * min), status: 'PENDING', created_at: isoAgo(5 * min) },
      { id: 3, job_id: 104, scheduled_time: isoAhead(2 * hour + 15 * min), status: 'PENDING', created_at: isoAgo(1 * hour) },
      { id: 4, job_id: 101, scheduled_time: isoAhead(16 * hour), status: 'PENDING', created_at: isoAgo(3 * hour) },
      { id: 5, job_id: 102, scheduled_time: isoAhead(17 * hour + 30 * min), status: 'PENDING', created_at: isoAgo(3 * hour) },
      { id: 6, job_id: 106, scheduled_time: isoAhead(19 * hour), status: 'PENDING', created_at: isoAgo(3 * hour) },
    ],

    notifications: [
      {
        id: 1,
        job_id: 102,
        type: 'SLACK',
        sent_at: isoAgo(5 * hour - 19100),
        recipient: '#ops-alerts',
        status: 'UNREAD',
        summary: 'Analytics Warehouse ETL failed with exit code 1 (deadlock on mart_daily_revenue).',
      },
      {
        id: 2,
        job_id: 102,
        type: 'EMAIL',
        sent_at: isoAgo(5 * hour - 19250),
        recipient: 'admin@scheduler.com',
        status: 'UNREAD',
        summary: 'Critical alert: Job #102 failed after 2 retries on WORKER-1.',
      },
      {
        id: 3,
        job_id: 101,
        type: 'IN_APP',
        sent_at: isoAgo(3 * hour - 42300),
        recipient: 'operator@scheduler.com',
        status: 'SENT',
        summary: 'Nightly Database Backup completed successfully (18.4 GB verified).',
      },
      {
        id: 4,
        job_id: 105,
        type: 'WEBHOOK',
        sent_at: isoAgo(3 * day + 3 * hour - 8600),
        recipient: 'https://hooks.internal/pagerduty',
        status: 'FAILED',
        summary: 'Webhook delivery timed out (504 Gateway Timeout) for Cleanup Temp Artifacts alert.',
      },
      {
        id: 5,
        job_id: 106,
        type: 'IN_APP',
        sent_at: isoAgo(1 * day + 4 * hour - 26600),
        recipient: 'admin@scheduler.com',
        status: 'READ',
        summary: 'Search Index Compaction finished cleanly in 26.5s.',
      },
    ],

    settings: {
      poll_interval_seconds: 15,
      thread_pool_size: 8,
      default_retry_count: 2,
      log_retention_days: 30,
      alert_on_failure: true,
      alert_on_recovery: true,
      timezone: 'UTC',
    },
  };
}
