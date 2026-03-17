import React, { useState } from 'react';
import { Plus, RefreshCw, CheckCircle2, Calendar, Wrench, ChevronDown, ChevronUp } from 'lucide-react';
import { format, parseISO, isPast } from 'date-fns';
import { useFetch, apiPost, apiPatch } from '../hooks/useApi';
import { MaintenanceStatusBadge, CategoryBadge } from '../components/StatusBadge';
import type { RecurringMaintenance } from '../types';

const CATEGORIES = ['hvac', 'lighting', 'fire_system', 'electrical', 'plumbing', 'general'] as const;
const FREQUENCIES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'semi_annual', label: 'Semi-Annual' },
  { value: 'annual', label: 'Annual' },
];

const CATEGORY_ICONS: Record<string, string> = {
  hvac: '🌡️',
  lighting: '💡',
  fire_system: '🔥',
  electrical: '⚡',
  plumbing: '🔧',
  general: '🏢'
};

export default function MaintenanceSchedule() {
  const { data: tasks, loading, refetch } = useFetch<RecurringMaintenance[]>('/maintenance');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [completing, setCompleting] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    title: '', description: '', category: 'hvac', frequency: 'quarterly',
    next_due: '', assigned_to: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const submitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiPost('/maintenance', form);
      setShowNewForm(false);
      setForm({ title: '', description: '', category: 'hvac', frequency: 'quarterly', next_due: '', assigned_to: '' });
      refetch();
    } finally {
      setSubmitting(false);
    }
  };

  const completeTask = async (id: string) => {
    setCompleting(id);
    try {
      await apiPost(`/maintenance/${id}/complete`, {
        completed_by: 'Maintenance Team',
        notes: completionNotes[id] || ''
      });
      setCompletionNotes(prev => ({ ...prev, [id]: '' }));
      refetch();
    } finally {
      setCompleting(null);
    }
  };

  const grouped = tasks
    ? {
        overdue: tasks.filter(t => t.status === 'overdue'),
        scheduled: tasks.filter(t => t.status === 'scheduled'),
        in_progress: tasks.filter(t => t.status === 'in_progress'),
        completed: tasks.filter(t => t.status === 'completed'),
      }
    : {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Maintenance Schedule</h1>
          <p className="text-gray-500 text-sm mt-1">Recurring building maintenance tasks</p>
        </div>
        <button onClick={() => setShowNewForm(v => !v)} className="btn-primary text-sm">
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      {/* New Task Form */}
      {showNewForm && (
        <div className="card p-5 border-2 border-brand-200">
          <h3 className="font-semibold mb-4">Add Recurring Maintenance Task</h3>
          <form onSubmit={submitNew} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. HVAC Filter Replacement"
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="input">
                  {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Frequency *</label>
                <select value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))} className="input">
                  {FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Next Due Date *</label>
                <input type="date" value={form.next_due} onChange={e => setForm(f => ({ ...f, next_due: e.target.value }))} className="input" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assigned To</label>
                <input
                  value={form.assigned_to}
                  onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))}
                  placeholder="e.g. Maintenance Team"
                  className="input"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Describe what needs to be done..."
                  className="input min-h-[70px] resize-y"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary text-sm">
                {submitting ? 'Adding...' : 'Add Task'}
              </button>
              <button type="button" onClick={() => setShowNewForm(false)} className="btn-secondary text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-gray-400">
          <RefreshCw className="w-5 h-5 animate-spin mr-2" />Loading...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overdue */}
          {grouped.overdue && grouped.overdue.length > 0 && (
            <TaskGroup
              title="Overdue"
              tasks={grouped.overdue}
              expandedId={expandedId}
              setExpandedId={setExpandedId}
              completing={completing}
              completionNotes={completionNotes}
              setCompletionNotes={setCompletionNotes}
              onComplete={completeTask}
              headerClass="text-red-700 bg-red-50 border-red-200"
            />
          )}
          {grouped.in_progress && grouped.in_progress.length > 0 && (
            <TaskGroup
              title="In Progress"
              tasks={grouped.in_progress}
              expandedId={expandedId}
              setExpandedId={setExpandedId}
              completing={completing}
              completionNotes={completionNotes}
              setCompletionNotes={setCompletionNotes}
              onComplete={completeTask}
              headerClass="text-yellow-700 bg-yellow-50 border-yellow-200"
            />
          )}
          {grouped.scheduled && grouped.scheduled.length > 0 && (
            <TaskGroup
              title="Upcoming"
              tasks={grouped.scheduled}
              expandedId={expandedId}
              setExpandedId={setExpandedId}
              completing={completing}
              completionNotes={completionNotes}
              setCompletionNotes={setCompletionNotes}
              onComplete={completeTask}
              headerClass="text-blue-700 bg-blue-50 border-blue-200"
            />
          )}
          {grouped.completed && grouped.completed.length > 0 && (
            <TaskGroup
              title="Completed"
              tasks={grouped.completed}
              expandedId={expandedId}
              setExpandedId={setExpandedId}
              completing={completing}
              completionNotes={completionNotes}
              setCompletionNotes={setCompletionNotes}
              onComplete={completeTask}
              headerClass="text-green-700 bg-green-50 border-green-200"
            />
          )}
        </div>
      )}
    </div>
  );
}

function TaskGroup({
  title, tasks, expandedId, setExpandedId, completing, completionNotes, setCompletionNotes, onComplete, headerClass
}: {
  title: string;
  tasks: RecurringMaintenance[];
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
  completing: string | null;
  completionNotes: Record<string, string>;
  setCompletionNotes: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onComplete: (id: string) => void;
  headerClass: string;
}) {
  return (
    <div>
      <h2 className={`text-sm font-semibold uppercase tracking-wide px-3 py-1.5 rounded-t-lg border ${headerClass}`}>
        {title} ({tasks.length})
      </h2>
      <div className="space-y-2 mt-2">
        {tasks.map(task => {
          const isExpanded = expandedId === task.id;
          const isDueOrOverdue = task.status === 'overdue' || (task.next_due && isPast(parseISO(task.next_due)));
          return (
            <div key={task.id} className={`card ${isDueOrOverdue && task.status !== 'completed' ? 'ring-1 ring-red-200' : ''}`}>
              <button
                className="w-full text-left p-4 hover:bg-gray-50 transition-colors"
                onClick={() => setExpandedId(isExpanded ? null : task.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <span className="text-2xl mt-0.5">{CATEGORY_ICONS[task.category] || '🔧'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">{task.title}</p>
                      <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Due: {format(parseISO(task.next_due), 'MMM d, yyyy')}
                        </span>
                        <span className="capitalize">{task.frequency.replace('_', '-')}</span>
                        {task.assigned_to && <span>👤 {task.assigned_to}</span>}
                        {task.last_completed && (
                          <span>Last done: {format(parseISO(task.last_completed), 'MMM d, yyyy')}</span>
                        )}
                      </div>
                      <div className="flex gap-1.5 mt-2">
                        <MaintenanceStatusBadge status={task.status} />
                        <CategoryBadge category={task.category} />
                      </div>
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" /> : <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />}
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-gray-100 p-4 space-y-4">
                  {task.description && (
                    <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{task.description}</p>
                  )}
                  {task.notes && (
                    <p className="text-sm text-gray-600">{task.notes}</p>
                  )}

                  {task.status !== 'completed' && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
                      <p className="text-sm font-semibold text-green-800 flex items-center gap-2">
                        <Wrench className="w-4 h-4" />
                        Mark as Completed
                      </p>
                      <textarea
                        value={completionNotes[task.id] || ''}
                        onChange={e => setCompletionNotes(prev => ({ ...prev, [task.id]: e.target.value }))}
                        placeholder="Add completion notes (optional)..."
                        className="input text-sm min-h-[60px] resize-y"
                      />
                      <button
                        onClick={() => onComplete(task.id)}
                        disabled={completing === task.id}
                        className="btn-primary text-sm"
                      >
                        {completing === task.id ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        {completing === task.id ? 'Completing...' : 'Mark Complete & Schedule Next'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
