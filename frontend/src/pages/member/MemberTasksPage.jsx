import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, ClipboardList, Search, X } from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage } from '../../utils/password';

const STATUS_TABS = ['All', 'Assigned', 'In Progress', 'Completed', 'Overdue'];

export default function MemberTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Progress update modal
  const [activeTask, setActiveTask] = useState(null);
  const [nextStatus, setNextStatus] = useState('In Progress');
  const [progressNotes, setProgressNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tasks/', {
        params: {
          ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setTasks(data.tasks || []);
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const openUpdateModal = (task) => {
    setActiveTask(task);
    setNextStatus(task.status === 'Overdue' ? 'Completed' : task.status);
    setProgressNotes(task.progress_notes || '');
  };

  const handleUpdateProgress = async (e) => {
    e.preventDefault();
    if (!activeTask) return;
    setSaving(true);
    try {
      const { data } = await api.patch(`/tasks/${activeTask.id}/`, {
        status: nextStatus,
        progressNotes: progressNotes.trim(),
      });
      setFeedback({ type: 'success', text: data.message });
      setActiveTask(null);
      fetchTasks();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickComplete = async (task) => {
    try {
      const { data } = await api.patch(`/tasks/${task.id}/`, {
        status: 'Completed',
        progressNotes: task.progress_notes || '',
      });
      setFeedback({ type: 'success', text: data.message });
      fetchTasks();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">My Assigned Tasks</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review responsibilities assigned by your Administrator and update your completion progress.
        </p>
      </div>

      {feedback.text && (
        <div
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback({ type: '', text: '' })}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-violet-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Tasks List */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Loading your tasks...
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <ClipboardList className="mx-auto h-8 w-8 text-violet-400" />
          <p className="mt-3 text-sm font-semibold text-slate-800">No assigned tasks found</p>
          <p className="mt-1 text-xs text-slate-500">
            Tasks assigned to you by the Administrator will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {tasks.map((task) => {
            const isCompleted = task.status === 'Completed';
            return (
              <div
                key={task.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition ${
                  task.status === 'Overdue'
                    ? 'border-rose-200 ring-1 ring-rose-100'
                    : 'border-slate-200/80'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      {task.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={task.priority} />
                      <StatusBadge value={task.status} />
                    </div>
                  </div>

                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">{task.title}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{task.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>Assigned: {formatDate(task.assignment_date)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-violet-500" />
                      <span className="font-semibold text-slate-800">
                        Deadline: {formatDate(task.deadline)}
                      </span>
                    </div>
                  </div>

                  {task.progress_notes && (
                    <div className="rounded-xl border border-slate-100 bg-violet-50/40 px-3 py-2 text-xs text-slate-700">
                      <span className="font-semibold">Progress note:</span> {task.progress_notes}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-400">
                    {isCompleted && task.completed_at
                      ? `Completed ${formatDate(task.completed_at)}`
                      : `Starts ${formatDate(task.start_date)}`}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openUpdateModal(task)}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Update Progress
                    </button>
                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => handleQuickComplete(task)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Update Progress Modal */}
      {activeTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Update Task Progress</h2>
              <button
                type="button"
                onClick={() => setActiveTask(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs font-medium text-slate-500">{activeTask.title}</p>

            <form onSubmit={handleUpdateProgress} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Task Status</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                >
                  <option value="Assigned">Assigned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Progress Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={progressNotes}
                  onChange={(e) => setProgressNotes(e.target.value)}
                  placeholder="Share an update on your progress or completion..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTask(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Progress'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
