import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Edit3,
  History,
  MessageSquareWarning,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import api from '../../api/client';
import ConfirmDialog from '../../components/ConfirmDialog';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, formatDateTime, getErrorMessage, getTodayIsoDate } from '../../utils/password';

const STATUS_TABS = [
  'All',
  'In Progress',
  'Submitted for Verification',
  'Needs More Improvement',
  'Approved / Completed',
];

export default function MemberChangesPage() {
  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Create (Numbered infinite habit list) / Edit (Single) Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingChange, setEditingChange] = useState(null);
  const [form, setForm] = useState({
    title: '',
    startedAt: getTodayIsoDate(),
  });
  const [bulkStartedAt, setBulkStartedAt] = useState(getTodayIsoDate());
  const [habitItems, setHabitItems] = useState(['', '', '']);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Submit for Verification Modal
  const [submitTarget, setSubmitTarget] = useState(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation (only allowed for unapproved changes)
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [expandedHistoryId, setExpandedHistoryId] = useState(null);

  const fetchChanges = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/changes/', {
        params: statusFilter !== 'All' ? { status: statusFilter } : {},
      });
      setChanges(data.changes || []);
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchChanges();
  }, [fetchChanges]);

  const openCreateModal = () => {
    setEditingChange(null);
    setFormError('');
    setBulkStartedAt(getTodayIsoDate());
    setHabitItems(['', '', '']);
    setFormOpen(true);
  };

  const addHabitRow = () => {
    setHabitItems((prev) => [...prev, '']);
  };

  const removeHabitRow = (index) => {
    setHabitItems((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));
  };

  const updateHabitRow = (index, value) => {
    setHabitItems((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  };

  const openEditModal = (change) => {
    setEditingChange(change);
    setFormError('');
    setForm({
      title: change.title,
      startedAt: change.started_at,
    });
    setFormOpen(true);
  };

  const handleSaveChange = async (e) => {
    e.preventDefault();
    setFormError('');

    if (editingChange) {
      if (!form.title.trim()) {
        setFormError('Habit / Change title is required.');
        return;
      }

      setSaving(true);
      try {
        const { data } = await api.patch(`/changes/${editingChange.id}/`, {
          title: form.title.trim(),
          description: '',
          startedAt: form.startedAt,
          notes: '',
        });
        setFeedback({ type: 'success', text: data.message });
        setFormOpen(false);
        fetchChanges();
      } catch (err) {
        setFormError(getErrorMessage(err));
      } finally {
        setSaving(false);
      }
      return;
    }

    const filledHabits = habitItems
      .map((text) => text.trim())
      .filter(Boolean)
      .map((title) => ({
        title,
        description: '',
        startedAt: bulkStartedAt,
        notes: '',
      }));

    if (filledHabits.length === 0) {
      setFormError('Please enter at least one habit.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post('/changes/', { habits: filledHabits });
      setFeedback({ type: 'success', text: data.message });
      setFormOpen(false);
      fetchChanges();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmSubmitVerification = async (e) => {
    e.preventDefault();
    if (!submitTarget) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/changes/${submitTarget.id}/submit/`, {
        completionNotes: completionNotes.trim(),
      });
      setFeedback({ type: 'success', text: data.message });
      setSubmitTarget(null);
      setCompletionNotes('');
      fetchChanges();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/changes/${deleteTarget.id}/`);
      setFeedback({ type: 'success', text: data.message });
      setDeleteTarget(null);
      fetchChanges();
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
          <h1 className="font-display text-2xl font-bold text-slate-900">My Personal Changes</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track negative habits you are overcoming. Submit completed improvements for official Admin verification.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
        >
          <Plus className="h-4 w-4" />
          Add Personal Change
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

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === tab
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Change Cards */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Loading personal changes...
        </div>
      ) : changes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-violet-400" />
          <p className="mt-3 text-sm font-semibold text-slate-800">No personal changes yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Create a personal improvement goal such as eliminating phone distractions or improving time management.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {changes.map((change) => {
            const canEdit =
              change.status === 'In Progress' || change.status === 'Needs More Improvement';
            const canSubmit =
              change.status === 'In Progress' || change.status === 'Needs More Improvement';
            const isApproved = change.status === 'Approved / Completed';
            const latestAdminDecision = change.verificationHistory?.find((h) => h.admin_id !== null);
            const historyOpen = expandedHistoryId === change.id;

            return (
              <div
                key={change.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition ${
                  isApproved
                    ? 'border-emerald-200 bg-gradient-to-b from-emerald-50/35 to-white'
                    : change.status === 'Needs More Improvement'
                    ? 'border-rose-200'
                    : 'border-slate-200/80'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge value={change.status} />
                    <span className="text-xs text-slate-400">
                      Created {formatDate(change.created_at)}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">{change.title}</h2>
                    {change.description && (
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {change.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                    <span>Started: {formatDate(change.started_at)}</span>
                    {change.submitted_at && <span>Submitted: {formatDate(change.submitted_at)}</span>}
                  </div>

                  {change.notes && (
                    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                      <span className="font-semibold text-slate-700">Notes:</span> {change.notes}
                    </div>
                  )}

                  {/* Official Completed Indicator */}
                  {isApproved && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                      <Award className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
                      <div>
                        <p>Officially Verified &amp; Completed by Admin</p>
                        {change.approved_at && (
                          <p className="font-normal text-emerald-700">
                            Approved on {formatDateTime(change.approved_at)}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Latest Admin Feedback */}
                  {latestAdminDecision?.feedback && (
                    <div
                      className={`rounded-xl border p-3 text-xs ${
                        change.status === 'Needs More Improvement'
                          ? 'border-rose-200 bg-rose-50/70 text-rose-800'
                          : 'border-violet-200 bg-violet-50/60 text-violet-900'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        <MessageSquareWarning className="h-3.5 w-3.5" />
                        Admin Feedback ({latestAdminDecision.admin_name || 'Administrator'}):
                      </div>
                      <p className="mt-1">{latestAdminDecision.feedback}</p>
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEditModal(change)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      )}
                      {!isApproved && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(change)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedHistoryId(historyOpen ? null : change.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <History className="h-3.5 w-3.5" />
                        History ({change.verificationHistory?.length || 0})
                      </button>
                    </div>

                    {canSubmit && (
                      <button
                        type="button"
                        onClick={() => {
                          setSubmitTarget(change);
                          setCompletionNotes('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-violet-700"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Submit for Verification
                      </button>
                    )}

                    {change.status === 'Submitted for Verification' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Awaiting Admin Review
                      </span>
                    )}
                  </div>

                  {historyOpen && (
                    <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                      {!change.verificationHistory?.length ? (
                        <p className="text-slate-400">No verification events yet.</p>
                      ) : (
                        change.verificationHistory.map((h) => (
                          <div key={h.id} className="border-b border-slate-200/70 pb-2 last:border-0 last:pb-0">
                            <div className="flex justify-between gap-2 font-semibold text-slate-800">
                              <span>
                                {h.previous_status} &rarr; {h.new_status}
                              </span>
                              <span className="font-normal text-slate-400">
                                {formatDateTime(h.action_date)}
                              </span>
                            </div>
                            {h.feedback && <p className="mt-0.5 text-slate-600">{h.feedback}</p>}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create (Numbered Infinite Habit List) / Edit (Single) Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {editingChange ? 'Edit Habit / Change' : 'Add Personal Habits'}
                </h2>
                {!editingChange && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Enter your habits as a numbered list (1, 2, 3...) — add as many as you want at once.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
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

            <form onSubmit={handleSaveChange} className="mt-5 space-y-4">
              {editingChange ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Habit / Change Title
                    </label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g. Stop unnecessary mobile usage during working hours"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Date Started
                    </label>
                    <input
                      type="date"
                      required
                      value={form.startedAt}
                      onChange={(e) => setForm({ ...form, startedAt: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Date Started
                    </label>
                    <input
                      type="date"
                      required
                      value={bulkStartedAt}
                      onChange={(e) => setBulkStartedAt(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-violet-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Habits List
                    </label>
                    <div className="space-y-2">
                      {habitItems.map((habitText, index) => (
                        <div key={index} className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-xs font-bold text-violet-700">
                            {index + 1}.
                          </span>
                          <input
                            type="text"
                            value={habitText}
                            onChange={(e) => updateHabitRow(index, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addHabitRow();
                              }
                            }}
                            placeholder={`Enter habit #${index + 1} (e.g. Stop unnecessary mobile usage)`}
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
                          />
                          {habitItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeHabitRow(index)}
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`Remove habit ${index + 1}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={addHabitRow}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-violet-300 bg-violet-50/50 py-2.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-50"
                    >
                      <Plus className="h-4 w-4" />
                      Add More Habit ({habitItems.length + 1}.)
                    </button>
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {saving
                    ? 'Saving...'
                    : editingChange
                    ? 'Save Changes'
                    : `Save Habits (${habitItems.filter((h) => h.trim()).length})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit for Verification Modal */}
      {submitTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Submit for Admin Verification
              </h2>
              <button
                type="button"
                onClick={() => setSubmitTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Only the Administrator can officially approve &ldquo;{submitTarget.title}&rdquo; as completed.
            </p>

            <form onSubmit={handleConfirmSubmitVerification} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Completion Notes for Admin (Optional)
                </label>
                <textarea
                  rows={4}
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="Summarize how consistently you maintained this change and the improvements noticed..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSubmitTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? 'Submitting...' : 'Submit for Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Personal Change"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
