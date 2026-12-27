import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, History, RotateCcw, Search, Sparkles, X } from 'lucide-react';
import api from '../../api/client';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, formatDateTime, getErrorMessage } from '../../utils/password';

const STATUS_TABS = [
  'All',
  'Submitted for Verification',
  'Needs More Improvement',
  'In Progress',
  'Approved / Completed',
];

export default function AdminChangesPage() {
  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState({ type: '', text: '' });

  // Verification modal state
  const [verifyTarget, setVerifyTarget] = useState(null); // { change, action: 'APPROVE' | 'REQUEST_IMPROVEMENT' }
  const [adminFeedback, setAdminFeedback] = useState('');
  const [submittingVerify, setSubmittingVerify] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  const [expandedHistoryId, setExpandedHistoryId] = useState(null);

  const fetchChanges = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/changes/', {
        params: {
          ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setChanges(data.changes || []);
    } catch (err) {
      setFeedbackBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchChanges();
  }, [fetchChanges]);

  const openVerifyModal = (change, action) => {
    setVerifyTarget({ change, action });
    setAdminFeedback('');
    setVerifyError('');
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    if (!verifyTarget) return;
    setVerifyError('');

    if (verifyTarget.action === 'REQUEST_IMPROVEMENT' && adminFeedback.trim().length < 3) {
      setVerifyError('Please provide clear feedback explaining what improvement is still needed.');
      return;
    }

    setSubmittingVerify(true);
    try {
      const endpoint =
        verifyTarget.action === 'APPROVE'
          ? `/changes/${verifyTarget.change.id}/approve/`
          : `/changes/${verifyTarget.change.id}/request-improvement/`;
      const { data } = await api.post(endpoint, {
        feedback: adminFeedback.trim(),
      });
      setFeedbackBanner({ type: 'success', text: data.message });
      setVerifyTarget(null);
      fetchChanges();
    } catch (err) {
      setVerifyError(getErrorMessage(err));
    } finally {
      setSubmittingVerify(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Personal Changes &amp; Verification
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review member personal improvement submissions and officially approve or request further growth.
        </p>
      </div>

      {feedbackBanner.text && (
        <div
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${
            feedbackBanner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span>{feedbackBanner.text}</span>
          <button type="button" onClick={() => setFeedbackBanner({ type: '', text: '' })}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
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

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by member name, change title, or description..."
            className="w-full rounded-xl border border-slate-200 py-2 pr-4 pl-10 text-sm focus:border-violet-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Changes List */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Loading personal changes...
        </div>
      ) : changes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-violet-400" />
          <p className="mt-3 text-sm font-semibold text-slate-800">No changes found</p>
          <p className="mt-1 text-xs text-slate-500">
            Submitted member improvements awaiting verification will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {changes.map((change) => {
            const isPendingReview = change.status === 'Submitted for Verification';
            const historyOpen = expandedHistoryId === change.id;

            return (
              <div
                key={change.id}
                className={`rounded-2xl border bg-white p-6 shadow-xs transition ${
                  isPendingReview ? 'border-amber-300/80 ring-1 ring-amber-200/60' : 'border-slate-200/80'
                }`}
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                        {change.member_name} (@{change.member_username})
                      </span>
                      <StatusBadge value={change.status} />
                      {change.submitted_at && (
                        <span className="text-xs text-slate-400">
                          Submitted {formatDateTime(change.submitted_at)}
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-lg font-bold text-slate-900">{change.title}</h2>
                    {change.description && (
                      <p className="text-sm leading-relaxed text-slate-600">{change.description}</p>
                    )}

                    <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-500">
                      <span>Started: {formatDate(change.started_at)}</span>
                      <span>Created: {formatDate(change.created_at)}</span>
                      {change.approved_at && (
                        <span className="font-semibold text-emerald-700">
                          Approved: {formatDateTime(change.approved_at)}
                        </span>
                      )}
                    </div>

                    {change.completion_notes && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                        <p className="font-semibold text-slate-700">Member Completion Notes:</p>
                        <p className="mt-1 text-slate-600">{change.completion_notes}</p>
                      </div>
                    )}
                  </div>

                  {/* Admin Primary Actions */}
                  <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
                    {isPendingReview && (
                      <>
                        <button
                          type="button"
                          onClick={() => openVerifyModal(change, 'APPROVE')}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          APPROVE CHANGE
                        </button>
                        <button
                          type="button"
                          onClick={() => openVerifyModal(change, 'REQUEST_IMPROVEMENT')}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                          <RotateCcw className="h-4 w-4" />
                          REQUEST MORE IMPROVEMENT
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setExpandedHistoryId(historyOpen ? null : change.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <History className="h-3.5 w-3.5" />
                      History ({change.verificationHistory?.length || 0})
                    </button>
                  </div>
                </div>

                {/* Verification History Timeline */}
                {historyOpen && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="mb-2.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      Verification History
                    </p>
                    {!change.verificationHistory?.length ? (
                      <p className="text-xs text-slate-400">No verification actions recorded yet.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {change.verificationHistory.map((h) => (
                          <div
                            key={h.id}
                            className="flex flex-col justify-between gap-1 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                          >
                            <div>
                              <span className="font-semibold text-slate-800">
                                {h.previous_status} &rarr; {h.new_status}
                              </span>
                              {h.admin_name && (
                                <span className="ml-2 text-slate-500">by {h.admin_name}</span>
                              )}
                              {h.feedback && <p className="mt-1 text-slate-600">{h.feedback}</p>}
                            </div>
                            <span className="shrink-0 text-slate-400">{formatDateTime(h.action_date)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Verification Decision Modal */}
      {verifyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {verifyTarget.action === 'APPROVE'
                  ? 'Approve Personal Change'
                  : 'Request More Improvement'}
              </h2>
              <button
                type="button"
                onClick={() => setVerifyTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              Member: <span className="font-semibold text-slate-800">{verifyTarget.change.member_name}</span>{' '}
              &bull; Change: <span className="font-semibold text-slate-800">{verifyTarget.change.title}</span>
            </p>

            {verifyError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {verifyError}
              </div>
            )}

            <form onSubmit={handleSubmitVerification} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {verifyTarget.action === 'APPROVE'
                    ? 'Approval Note (Optional)'
                    : 'Feedback for Member (Required)'}
                </label>
                <textarea
                  rows={4}
                  required={verifyTarget.action === 'REQUEST_IMPROVEMENT'}
                  value={adminFeedback}
                  onChange={(e) => setAdminFeedback(e.target.value)}
                  placeholder={
                    verifyTarget.action === 'APPROVE'
                      ? 'Commend their consistency or leave a motivating note...'
                      : 'Explain clearly what habits or evidence are still needed before approval...'
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setVerifyTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingVerify}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
                    verifyTarget.action === 'APPROVE'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submittingVerify
                    ? 'Submitting...'
                    : verifyTarget.action === 'APPROVE'
                    ? 'Confirm Approval'
                    : 'Send Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
