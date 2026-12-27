import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, KeyRound, LogOut, Save, Shield, UserCheck } from 'lucide-react';
import api from '../api/client';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { checkPasswordRules, getErrorMessage, isPasswordStrong } from '../utils/password';

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  // Profile form state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [lifeGoal, setLifeGoal] = useState(user?.lifeGoal || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });

  // Logout confirmation dialog
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const rules = checkPasswordRules(newPassword);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });

    if (!fullName.trim() || !username.trim() || !email.trim()) {
      setProfileMsg({ type: 'error', text: 'Full Name, Username, and Email ID are required.' });
      return;
    }

    setProfileSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
      };
      if (user?.role === 'USER') {
        payload.lifeGoal = lifeGoal.trim();
      }
      const { data } = await api.patch('/auth/profile/', payload);
      updateUser(data.user);
      setProfileMsg({ type: 'success', text: data.message });
    } catch (err) {
      setProfileMsg({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });

    if (!currentPassword) {
      setPasswordMsg({ type: 'error', text: 'Current password is required.' });
      return;
    }
    if (!isPasswordStrong(newPassword)) {
      setPasswordMsg({
        type: 'error',
        text: 'New password must meet all complexity requirements below.',
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMsg({ type: 'error', text: 'New password and confirm password do not match.' });
      return;
    }

    setPasswordSaving(true);
    try {
      const { data } = await api.post('/auth/change-password/', {
        currentPassword,
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMsg({ type: 'success', text: data.message });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleConfirmLogout = async () => {
    setSigningOut(true);
    await logout();
    setSigningOut(false);
    setSignOutOpen(false);
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Account Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your personal profile, security password, and active session.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Settings */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Profile Information
              </h2>
              <p className="text-xs text-slate-500">Keep your Shadow Works identity up to date</p>
            </div>
          </div>

          {profileMsg.text && (
            <div
              className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                profileMsg.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email ID</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none"
              />
            </div>

            {user?.role === 'USER' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  What do you want to change in your life? (Optional)
                </label>
                <textarea
                  rows={3}
                  value={lifeGoal}
                  onChange={(e) => setLifeGoal(e.target.value)}
                  placeholder="Describe the core habits or discipline areas you want to improve..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={profileSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {profileSaving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </section>

        {/* Change Password */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Change Password
                </h2>
                <p className="text-xs text-slate-500">Use a strong unique password</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>

          {passwordMsg.text && (
            <div
              className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                passwordMsg.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {passwordMsg.text}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Current Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create new password"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Confirm New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs sm:grid-cols-2">
              {[
                { ok: rules.minLength, label: 'Minimum 8 characters' },
                { ok: rules.hasUpper, label: '1 uppercase letter' },
                { ok: rules.hasLower, label: '1 lowercase letter' },
                { ok: rules.hasNumber, label: '1 number' },
                { ok: rules.hasSpecial, label: '1 special character' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${item.ok ? 'text-emerald-600' : 'text-slate-400'}`}
                  />
                  <span className={item.ok ? 'font-medium text-emerald-700' : 'text-slate-500'}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={passwordSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
            >
              <Shield className="h-4 w-4" />
              {passwordSaving ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>

      {/* Sign Out Card */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-rose-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">Sign Out</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            End your current Shadow Works session and invalidate active tokens.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSignOutOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </section>

      <ConfirmDialog
        open={signOutOpen}
        title="Sign Out"
        message="Are you sure you want to sign out of Shadow Works?"
        confirmLabel="Yes, Sign Out"
        cancelLabel="Cancel"
        variant="danger"
        loading={signingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setSignOutOpen(false)}
      />
    </div>
  );
}
