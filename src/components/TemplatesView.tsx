import React, { useState } from 'react';
import {
  Plus,
  PlayCircle,
  Code2,
  Trash2,
  Clock,
  X,
  Database,
  Activity,
  Sparkles,
  Layers,
} from 'lucide-react';
import { useScheduler } from '../context/SchedulerContext';
import { JobPriority, JobTemplateData } from '../types/schema';
import { PriorityBadge } from './StatusBadges';
import { describeCron } from '../utils/cron';
import { formatJsonPretty } from '../utils/format';

function parseTemplateData(raw: string): JobTemplateData {
  try {
    return JSON.parse(raw) as JobTemplateData;
  } catch {
    return {
      name: 'Untitled Template',
      description: '',
      cron_expression: '0 * * * *',
      priority: 'MEDIUM',
      category: 'General',
      default_executor: 'WORKER-1',
      timeout_seconds: 300,
      retries: 1,
      steps: [],
    };
  }
}

export const TemplatesView: React.FC = () => {
  const { db, canManageTemplates, openCreateJobModal, createTemplate, deleteTemplate } =
    useScheduler();

  const [inspectId, setInspectId] = useState<number | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  const [tplName, setTplName] = useState('');
  const [tplDesc, setTplDesc] = useState('');
  const [tplCron, setTplCron] = useState('0 6 * * *');
  const [tplPriority, setTplPriority] = useState<JobPriority>('MEDIUM');
  const [tplCategory, setTplCategory] = useState('Automation');
  const [tplSteps, setTplSteps] = useState(
    'Validate environment secrets\nExecute primary job task\nPublish summary metrics'
  );

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim()) return;
    const data: JobTemplateData = {
      name: tplName.trim(),
      description: tplDesc.trim() || 'Reusable scheduled job blueprint.',
      cron_expression: tplCron.trim() || '0 6 * * *',
      priority: tplPriority,
      category: tplCategory.trim() || 'Automation',
      default_executor: 'WORKER-1',
      timeout_seconds: 300,
      retries: 2,
      steps: tplSteps
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    createTemplate(data);
    setTplName('');
    setTplDesc('');
    setNewOpen(false);
  };

  const getCategoryIcon = (category: string) => {
    const lower = category.toLowerCase();
    if (lower.includes('infra') || lower.includes('data')) {
      return <Database className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />;
    }
    if (lower.includes('observ') || lower.includes('monitor')) {
      return <Activity className="w-5 h-5 text-sky-600 dark:text-sky-400" />;
    }
    if (lower.includes('maint')) {
      return <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    }
    return <Layers className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Job Templates
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Reusable blueprints stored as structured JSON. Launch any template in one click.
          </p>
        </div>

        {canManageTemplates && (
          <button
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            New Template
          </button>
        )}
      </div>

      {/* Gallery */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
        {db.job_templates.map((tpl) => {
          const data = parseTemplateData(tpl.template_data);
          const inspecting = inspectId === tpl.id;
          return (
            <div
              key={tpl.id}
              className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/10 flex items-center justify-center shrink-0">
                    {getCategoryIcon(data.category)}
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={data.priority} />
                    {canManageTemplates && (
                      <button
                        onClick={() => deleteTemplate(tpl.id)}
                        title="Delete template"
                        aria-label={`Delete ${tpl.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {data.category} · {data.default_executor}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {tpl.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono">
                  <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>{data.cron_expression}</span>
                  <span className="font-sans text-slate-400">·</span>
                  <span className="font-sans text-slate-500 dark:text-slate-400 truncate">
                    {describeCron(data.cron_expression)}
                  </span>
                </div>

                {inspecting ? (
                  <pre className="rounded-xl bg-[#0a101d] border border-slate-800 p-3 font-mono text-[11px] leading-relaxed text-sky-200 overflow-x-auto max-h-48">
                    {formatJsonPretty(tpl.template_data)}
                  </pre>
                ) : (
                  <ul className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-white/8">
                    {data.steps.slice(0, 4).map((step, i) => (
                      <li
                        key={i}
                        className="text-xs text-slate-600 dark:text-slate-300 flex items-baseline gap-2"
                      >
                        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                          0{i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200/70 dark:border-white/8">
                <button
                  onClick={() => setInspectId(inspecting ? null : tpl.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {inspecting ? 'Hide JSON' : 'Inspect JSON'}
                </button>

                {canManageTemplates ? (
                  <button
                    onClick={() => openCreateJobModal(data)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    Use Template
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400">Read-only</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Template Modal */}
      {newOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setNewOpen(false)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-lg glass-modal rounded-2xl overflow-hidden animate-fade-up">
            <div className="px-6 py-4 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Create Job Template
              </h3>
              <button
                onClick={() => setNewOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTemplate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Template name
                </label>
                <input
                  type="text"
                  required
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  placeholder="Weekly Audit Export"
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Exports compliance records and signs the manifest..."
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Cron
                  </label>
                  <input
                    type="text"
                    value={tplCron}
                    onChange={(e) => setTplCron(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl font-mono text-xs bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Priority
                  </label>
                  <select
                    value={tplPriority}
                    onChange={(e) => setTplPriority(e.target.value as JobPriority)}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  >
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={tplCategory}
                    onChange={(e) => setTplCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Execution steps (one per line)
                </label>
                <textarea
                  rows={3}
                  value={tplSteps}
                  onChange={(e) => setTplSteps(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs font-mono bg-white/80 dark:bg-slate-900/70 border border-slate-300/80 dark:border-white/12 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Save Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
