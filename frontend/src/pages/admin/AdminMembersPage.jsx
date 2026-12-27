import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import api from '../../api/client';
import ConfirmDialog from '../../components/ConfirmDialog';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, getErrorMessage, isPasswordStrong } from '../../utils/password';

function generateTempPassword() {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const nums = '23456789';
  const special = '!@#$%&*';
  const all = upper + lower + nums + special;
  const pick = (str) => str[Math.floor(Math.random() * str.length)];
  let pwd = pick(upper) + pick(lower) + pick(nums) + pick(special);
  for (let i = 0; i < 8; i += 1) {
    pwd += pick(all);
  }
  return pwd
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('');
}

export default function AdminMembersPage() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Add/Edit Modal
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    temporaryPassword: '',
    lifeGoal: '',
    accountStatus: 'ACTIVE',
  });
  const [showTempPassword, setShowTempPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // One-time created credentials summary
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // View Profile Modal
  const [profileData, setProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/members/', {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        },
      });
      setMembers(data.members || []);
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const openCreateModal = () => {
    setFormError('');
    setEditingMember(null);
    setForm({
      fullName: '',
      username: '',
      email: '',
      temporaryPassword: '',
      lifeGoal: '',
      accountStatus: 'ACTIVE',
    });
    setModalMode('create');
  };

  const openEditModal = (member) => {
    setFormError('');
    setEditingMember(member);
    setForm({
      fullName: member.fullName,
      username: member.username,
      email: member.email,
      temporaryPassword: '',
      lifeGoal: member.lifeGoal || '',
      accountStatus: member.accountStatus,
    });
    setModalMode('edit');
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.fullName.trim() || !form.username.trim() || !form.email.trim()) {
      setFormError('Full Name, Username, and Email ID are required.');
      return;
    }

    if (modalMode === 'create' && !isPasswordStrong(form.temporaryPassword)) {
      setFormError(
        'Temporary password must be at least 8 characters with uppercase, lowercase, number, and special character.'
      );
      return;
    }

    setSaving(true);
    try {
      if (modalMode === 'create') {
        const { data } = await api.post('/members/', {
          fullName: form.fullName.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          temporaryPassword: form.temporaryPassword,
          lifeGoal: form.lifeGoal.trim(),
        });
        setCreatedCredentials({
          fullName: data.member.fullName,
          username: data.member.username,
          email: data.member.email,
          temporaryPassword: form.temporaryPassword,
        });
        setFeedback({ type: 'success', text: data.message });
      } else {
        const { data } = await api.patch(`/members/${editingMember.id}/`, {
          fullName: form.fullName.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          accountStatus: form.accountStatus,
          lifeGoal: form.lifeGoal.trim(),
        });
        setFeedback({ type: 'success', text: data.message });
      }
      setModalMode(null);
      fetchMembers();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (member) => {
    const nextStatus = member.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await api.patch(`/members/${member.id}/`, { accountStatus: nextStatus });
      setFeedback({
        type: 'success',
        text: `${member.fullName} is now ${nextStatus}.`,
      });
      fetchMembers();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/members/${deleteTarget.id}/`);
      setFeedback({ type: 'success', text: data.message });
      setDeleteTarget(null);
      fetchMembers();
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  const handleViewProfile = async (memberId) => {
    setProfileLoading(true);
    setProfileData({ loading: true });
    try {
      const { data } = await api.get(`/members/${memberId}/`);
      setProfileData(data);
    } catch (err) {
      setProfileData(null);
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setProfileLoading(false);
    }
  };

  const copyCredentials = async () => {
    if (!createdCredentials) return;
    const text = `Shadow Works Login Credentials\nName: ${createdCredentials.fullName}\nUsername: ${createdCredentials.username}\nEmail: ${createdCredentials.email}\nTemporary Password: ${createdCredentials.temporaryPassword}\n(You will be required to change this password on your first login.)`;
    await navigator.clipboard.writeText(text);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Member Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create team members, manage account status, and inspect progress.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-violet-500/25 transition hover:bg-violet-700"
        >
          <UserPlus className="h-4 w-4" />
          Add New Member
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

      {/* One-time Created Credentials Summary */}
      {createdCredentials && (
        <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-violet-600" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  One-Time Temporary Credentials for {createdCredentials.fullName}
                </h3>
                <p className="text-xs text-slate-600">
                  Share these securely. The member will be required to set a new password on first login.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyCredentials}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
              >
                {copiedCreds ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCreds ? 'Copied' : 'Copy Credentials'}
              </button>
              <button
                type="button"
                onClick={() => setCreatedCredentials(null)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Dismiss
              </button>
            </div>
          </div>
          <div className="mt-3 grid gap-2 rounded-xl border border-violet-200/80 bg-white p-3 text-xs sm:grid-cols-3">
            <div>
              <span className="text-slate-400">Username:</span>{' '}
              <span className="font-mono font-semibold text-slate-800">{createdCredentials.username}</span>
            </div>
            <div>
              <span className="text-slate-400">Email:</span>{' '}
              <span className="font-mono font-semibold text-slate-800">{createdCredentials.email}</span>
            </div>
            <div>
              <span className="text-slate-400">Temp Password:</span>{' '}
              <span className="font-mono font-semibold text-violet-700">
                {createdCredentials.temporaryPassword}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, username, or email..."
            className="w-full rounded-xl border border-slate-200 py-2 pr-4 pl-10 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          {['', 'ACTIVE', 'INACTIVE'].map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st || 'All Members'}
            </button>
          ))}
        </div>
      </div>

      {/* Members Table (Desktop) & Cards (Mobile) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading members...</div>
        ) : members.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">No members found.</p>
            <p className="mt-1 text-xs text-slate-500">
              Click &ldquo;Add New Member&rdquo; to register your first team member.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Profile</th>
                    <th className="px-5 py-3.5">Full Name</th>
                    <th className="px-5 py-3.5">Username</th>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Joined Date</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((m) => (
                    <tr key={m.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-xs font-bold text-violet-700">
                          {m.fullName.slice(0, 2).toUpperCase()}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{m.fullName}</td>
                      <td className="px-5 py-3.5 text-slate-600">@{m.username}</td>
                      <td className="px-5 py-3.5 text-slate-600">{m.email}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge value={m.accountStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">{formatDate(m.createdAt)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleViewProfile(m.id)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-violet-50 hover:text-violet-700"
                            title="View Profile"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Edit Member"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(m)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                            title={m.accountStatus === 'ACTIVE' ? 'Deactivate Member' : 'Activate Member'}
                          >
                            {m.accountStatus === 'ACTIVE' ? (
                              <UserX className="h-4 w-4" />
                            ) : (
                              <UserCheck className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(m)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                            title="Delete Member"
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

            {/* Mobile Card View */}
            <div className="divide-y divide-slate-100 md:hidden">
              {members.map((m) => (
                <div key={m.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-xs font-bold text-violet-700">
                        {m.fullName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{m.fullName}</p>
                        <p className="text-xs text-slate-500">
                          @{m.username} &bull; {m.email}
                        </p>
                      </div>
                    </div>
                    <StatusBadge value={m.accountStatus} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Joined {formatDate(m.createdAt)}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleViewProfile(m.id)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700"
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(m)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(m)}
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

      {/* Add / Edit Member Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {modalMode === 'create' ? 'Add New Member' : 'Edit Member'}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveMember} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g. Aarav Nair"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Username <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="e.g. aarav.n"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Email ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="aarav@company.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              {modalMode === 'create' && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      Temporary Password <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, temporaryPassword: generateTempPassword() })
                      }
                      className="text-xs font-semibold text-violet-600 hover:text-violet-700"
                    >
                      Generate Strong Password
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showTempPassword ? 'text' : 'password'}
                      required
                      value={form.temporaryPassword}
                      onChange={(e) => setForm({ ...form, temporaryPassword: e.target.value })}
                      placeholder="Min 8 chars, upper, lower, number, symbol"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pr-10 pl-3.5 text-sm focus:border-violet-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTempPassword((s) => !s)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showTempPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {modalMode === 'edit' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Account Status
                  </label>
                  <select
                    value={form.accountStatus}
                    onChange={(e) => setForm({ ...form, accountStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  What do you want to change in your life?{' '}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={form.lifeGoal}
                  onChange={(e) => setForm({ ...form, lifeGoal: e.target.value })}
                  placeholder="Optional: member can leave this blank and fill it in later."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {saving ? 'Saving...' : modalMode === 'create' ? 'Create Member' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Member Profile Modal */}
      {profileData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Member Profile</h2>
              <button
                type="button"
                onClick={() => setProfileData(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {profileLoading ? (
              <div className="py-10 text-center text-sm text-slate-500">Loading profile...</div>
            ) : (
              <div className="mt-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600 text-sm font-bold text-white">
                      {profileData.member.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{profileData.member.fullName}</h3>
                      <p className="text-xs text-slate-500">
                        @{profileData.member.username} &bull; {profileData.member.email}
                      </p>
                    </div>
                  </div>
                  <StatusBadge value={profileData.member.accountStatus} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">
                    Personal Life Improvement Goal
                  </p>
                  <p className="mt-1 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
                    {profileData.member.lifeGoal || 'Not specified yet by member.'}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-semibold text-slate-500 uppercase">
                      Assigned Tasks ({profileData.tasks.length})
                    </p>
                    <ul className="mt-2 space-y-2 text-xs">
                      {profileData.tasks.slice(0, 5).map((t) => (
                        <li key={t.id} className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-slate-800">{t.title}</span>
                          <StatusBadge value={t.status} />
                        </li>
                      ))}
                      {profileData.tasks.length === 0 && (
                        <li className="text-slate-400">No tasks assigned.</li>
                      )}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-semibold text-slate-500 uppercase">
                      Personal Changes ({profileData.changes.length})
                    </p>
                    <ul className="mt-2 space-y-2 text-xs">
                      {profileData.changes.slice(0, 5).map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-slate-800">{c.title}</span>
                          <StatusBadge value={c.status} />
                        </li>
                      ))}
                      {profileData.changes.length === 0 && (
                        <li className="text-slate-400">No personal changes logged.</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Member"
        message={`Are you sure you want to permanently remove ${deleteTarget?.fullName} (@${deleteTarget?.username})? All their tasks and change records will also be removed.`}
        confirmLabel="Delete Member"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
