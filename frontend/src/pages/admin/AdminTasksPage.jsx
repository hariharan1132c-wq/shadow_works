import { useCallback, useEffect, useState } from 'react';
import { ClipboardPlus, Edit3, Search, Trash2, X } from 'lucide-react';
import api from '../../api/client';
import ConfirmDialog from '../../components/ConfirmDialog';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage, getTodayIsoDate } from '../../utils/password';

const CATEGORIES = [
  'Work Productivity',
  'Time Management',
  'Personal Discipline',
  'Professional Development',
  'Daily Responsibilities',
];

export default function AdminTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [memberFilter, setMemberFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    assignedUserId: '',
    assignmentDate: getTodayIsoDate(),
    startDate: getTodayIsoDate(),
    deadline: getTodayIsoDate(),
    priority: 'Medium',
    category: CATEGORIES[0],
  });

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, membersRes] = await Promise.all([
        api.get('/tasks/', {
          params: {
            ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
            ...(memberFilter ? { memberId: memberFilter } : {}),
            ...(priorityFilter !== 'All' ? { priority: priorityFilter } : {}),
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }),
        api.get('/members/'),
      ]);
      setTasks(tasksRes.data.tasks || []);
      setMembers(membersRes.data.members || []);
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, memberFilter, priorityFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    const today = getTodayIsoDate();
    setEditingTask(null);
    setFormError('');
    setForm({
      title: '',
      description: '',
      assignedUserId: members[0]?.id ? String(members[0].id) : '',
      assignmentDate: today,
      startDate: today,
      deadline: today,
      priority: 'Medium',
      category: CATEGORIES[0],
    });
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormError('');
    setForm({
      title: task.title,
      description: task.description,
      assignedUserId: String(task.assigned_user_id),
      assignmentDate: task.assignment_date,
      startDate: task.start_date,
      deadline: task.deadline,
      priority: task.priority,
      category: task.category,
    });
    setModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim() || !form.description.trim() || !form.assignedUserId) {
      setFormError('Please fill in all required task fields and select a member.');
      return;
    }
    if (form.deadline < form.startDate) {
      setFormError('Deadline cannot be earlier than the start date.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        assignedUserId: Number(form.assignedUserId),
      };
      if (editingTask) {
        const { data } = await api.patch(`/tasks/${editingTask.id}/`, payload);
        setFeedback({ type: 'success', text: data.message });
      } else {
        const { data } = await api.post('/tasks/', payload);
        setFeedback({ type: 'success', text: data.message });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/tasks/${deleteTarget.id}/`);
      setFeedback({ type: 'success', text: data.message });
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Task Assignment</h1>
          <p className="mt-1 text-sm text-slate-500">
            Assign individual responsibilities and monitor completion across your team.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={members.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
        >
          <ClipboardPlus className="h-4 w-4" />
          Assign New Task
        </button>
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

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs md:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks or member..."
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-violet-500 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-violet-500 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Assigned">Assigned</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Overdue">Overdue</option>
        </select>

        <select
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-violet-500 focus:outline-none"
        >
          <option value="">All Members</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.fullName}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-violet-500 focus:outline-none"
        >
          <option value="All">All Priorities</option>
          <option value="High">High Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="Low">Low Priority</option>
        </select>
      </div>

      {/* Tasks Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading assigned tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">No tasks match the current filter.</p>
            <p className="mt-1 text-xs text-slate-500">
              {members.length === 0
                ? 'Create a member first before assigning tasks.'
                : 'Assign a task to help keep your team accountable.'}
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Member Name</th>
                    <th className="px-5 py-3.5">Task Name</th>
                    <th className="px-5 py-3.5">Priority</th>
                    <th className="px-5 py-3.5">Assigned Date</th>
                    <th className="px-5 py-3.5">Deadline</th>
                    <th className="px-5 py-3.5">Current Status</th>
                    <th className="px-5 py-3.5">Completion Date</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.map((task) => (
                    <tr key={task.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-medium text-slate-900">{task.member_name}</td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{task.title}</p>
                        <p className="max-w-xs truncate text-xs text-slate-500">{task.category}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge value={task.priority} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">{formatDate(task.assignment_date)}</td>
                      <td className="px-5 py-3.5 text-slate-700">{formatDate(task.deadline)}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge value={task.status} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {task.completed_at ? formatDate(task.completed_at) : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(task)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Edit Task"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(task)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                            title="Delete Task"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 lg:hidden">
              {tasks.map((task) => (
                <div key={task.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500">
                        Assigned to <span className="font-medium text-slate-700">{task.member_name}</span>{' '}
                        &bull; {task.category}
                      </p>
                    </div>
                    <StatusBadge value={task.status} />
                  </div>
                  <p className="text-xs text-slate-600">{task.description}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <StatusBadge value={task.priority} />
                      <span>Due {formatDate(task.deadline)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(task)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 font-medium text-rose-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingTask ? 'Edit Assigned Task' : 'Assign New Task'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveTask} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Task Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Complete daily deep-work block without phone distractions"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Task Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Explain expected deliverables, discipline standards, and success criteria..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Select Member
                  </label>
                  <select
                    required
                    value={form.assignedUserId}
                    onChange={(e) => setForm({ ...form, assignedUserId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                  >
                    <option value="" disabled>
                      Select member
                    </option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName} (@{m.username})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Task Category
                  </label>
                  <input
                    type="text"
                    required
                    list="sw-task-categories"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                  />
                  <datalist id="sw-task-categories">
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Assignment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.assignmentDate}
                    onChange={(e) => setForm({ ...form, assignmentDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Deadline</label>
                  <input
                    type="date"
                    required
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Priority</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Low', 'Medium', 'High'].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setForm({ ...form, priority: level })}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        form.priority === level
                          ? 'border-violet-600 bg-violet-50 text-violet-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingTask ? 'Save Task Changes' : 'Assign Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Task"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
