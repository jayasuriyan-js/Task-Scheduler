# Task Scheduler & Job Runner Platform

A full-stack **Task Scheduler & Job Runner Platform** that simulates real-world job scheduling systems like Jenkins and Cron Jobs. Built with a focus on role-based access control, cron expression scheduling, execution monitoring, structured logging, and real-time analytics.

> **Internship Project:** Java Full Stack Development  
> **Tech Stack:** Spring Boot · Hibernate (JPA) · MySQL · Quartz Scheduler · Spring Security · Thymeleaf / React

---

## Core Features

- **Role-Based Authentication (`ADMIN`, `OPERATOR`, `VIEWER`)** — Secure access control with role-specific dashboards and permissions.
- **Job Creation & Management** — Full CRUD operations for jobs with support for immediate execution (*Run Now*), pause, resume, and delete.
- **Cron Expression Scheduling** — Dynamic scheduling powered by Quartz Scheduler with a visual interactive cron builder.
- **Job Priority Management** — Assign `HIGH`, `MEDIUM`, or `LOW` priority levels to control execution order.
- **Job Dependencies** — Chain jobs together so downstream tasks wait for required upstream dependencies.
- **Execution Tracking & Monitoring** — Track job runs with status (`QUEUED`, `RUNNING`, `SUCCESS`, `FAILED`, `CANCELLED`), exit codes, execution duration, and executor node details.
- **Structured Job Logs** — Filterable terminal-style execution logs organized by log level (`INFO`, `WARN`, `ERROR`, `DEBUG`), timestamp, and source.
- **Reusable Job Templates** — Pre-configured JSON templates for one-click job creation.
- **Notifications Center** — Automated alert tracking (`EMAIL`, `SLACK`, `WEBHOOK`, `IN_APP`) for job failures and critical runs.
- **Dashboard & Analytics** — Role-specific KPI cards (Total Jobs, Active Jobs, Success Rate, Failed Runs, Average Duration) and execution trends.
- **Modern UI/UX** — Responsive glassmorphism interface with a persistent Dark/Light theme toggle.

---

## Role-Based Access Matrix

| Feature / Action | ADMIN | OPERATOR | VIEWER |
| :--- | :---: | :---: | :---: |
| View Dashboards, Jobs, Executions & Logs | Yes | Yes | Yes |
| Create / Edit / Pause / Resume / Trigger Jobs | Yes | Yes | No |
| Manage Job Templates | Yes | Yes | No |
| Delete Jobs | Yes | No | No |
| Manage Users & System Settings | Yes | No | No |

---

## Database Schema (MySQL)

| Table | Description | Key Fields |
| :--- | :--- | :--- |
| `users` | User accounts & roles | `id`, `email`, `password`, `name`, `role`, `created_at` |
| `jobs` | Job definitions | `id`, `name`, `description`, `cron_expression`, `priority`, `status`, `created_by`, `created_at`, `updated_at` |
| `job_executions` | Execution run history | `id`, `job_id`, `started_at`, `completed_at`, `status`, `exit_code`, `duration`, `executor` |
| `job_logs` | Structured execution logs | `id`, `execution_id`, `log_level`, `message`, `timestamp`, `source` |
| `job_dependencies` | Chained job dependencies | `id`, `job_id`, `depends_on_job_id`, `is_required` |
| `job_templates` | Reusable job presets | `id`, `name`, `description`, `template_data`, `created_at` |
| `scheduled_jobs` | Pending scheduled instances | `id`, `job_id`, `scheduled_time`, `status`, `created_at` |
| `notifications` | Alert delivery records | `id`, `job_id`, `type`, `sent_at`, `recipient`, `status` |

---

## Project Structure

```text
src/
├── main/
│   ├── java/com/scheduler/
│   │   ├── SchedulerApplication.java
│   │   ├── config/          # SecurityConfig, WebConfig, QuartzConfig, AppConfig
│   │   ├── controller/      # Auth, Job, Execution, Log, Template, Admin controllers
│   │   ├── model/           # JPA Entities matching all 8 database tables
│   │   ├── repository/      # Spring Data JPA repositories
│   │   ├── service/         # Core scheduling, execution, log & notification services
│   │   ├── dto/             # JobDto, ExecutionDto, LogDto
│   │   └── util/            # JobStatus, JobPriority, CronUtils, JobValidator
│   └── resources/
│       ├── templates/       # Role dashboards, jobs, executions, logs, templates, admin
│       ├── static/          # CSS (glassmorphism dark/light theme) & JS (cron-builder.js)
│       └── application.properties
└── test/java/com/scheduler/ # Unit tests for core services
