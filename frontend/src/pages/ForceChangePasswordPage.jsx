import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, LogOut, ShieldAlert } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { checkPasswordRules, getErrorMessage, isPasswordStrong } from '../utils/password';

export default function ForceChangePasswordPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const rules = checkPasswordRules(newPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!currentPassword) {
      setError('Please enter your temporary password.');
      return;
    }
    if (!isPasswordStrong(newPassword)) {
      setError(
        'New password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        currentPassword,
        newPassword,
        confirmPassword,
      };
      if (user?.role === 'ADMIN') {
        payload.fullName = fullName.trim();
        payload.username = username.trim();
        payload.email = email.trim();
      }

      const { data } = await api.post('/auth/change-password/', payload);
      updateUser(data.user);
      navigate(data.user.role === 'ADMIN' ? '/admin/overview' : '/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#070B16] via-[#0F172A] to-[#1E1B4B] px-4 py-10 text-white">
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-violet-600/25 blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-purple-400/20 blur-[130px]" />

      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-white/15 bg-white/[0.08] p-7 shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">Update Temporary Credentials</h1>
              <p className="text-xs text-slate-300">
                Required on your first sign-in to activate Shadow Works
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-3 text-xs text-rose-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {user?.role === 'ADMIN' && (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/30 p-4">
              <p className="text-xs font-semibold tracking-wide text-violet-300 uppercase">
                Administrator Identity Setup
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-200">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-950/50 px-3.5 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-200">New Username</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-950/50 px-3.5 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-200">New Email ID</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-950/50 px-3.5 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-200">Temporary Password</label>
              <button
                type="button"
                onClick={() => setShowPasswords((s) => !s)}
                className="inline-flex items-center gap-1 text-xs text-violet-300 hover:text-white"
              >
                {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showPasswords ? 'Hide' : 'Show'} passwords
              </button>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your temporary password"
                className="w-full rounded-xl border border-white/15 bg-slate-950/50 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 focus:border-violet-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-200">New Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Create a permanent strong password"
              className="w-full rounded-xl border border-white/15 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-200">
              Confirm New Password
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your new password"
              className="w-full rounded-xl border border-white/15 bg-slate-950/50 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950/35 p-3 text-xs text-slate-300">
            {[
              { ok: rules.minLength, label: 'Minimum 8 characters' },
              { ok: rules.hasUpper, label: 'One uppercase letter' },
              { ok: rules.hasLower, label: 'One lowercase letter' },
              { ok: rules.hasNumber, label: 'One number' },
              { ok: rules.hasSpecial, label: 'One special character' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${item.ok ? 'text-emerald-400' : 'text-slate-500'}`}
                />
                <span className={item.ok ? 'text-emerald-200' : 'text-slate-400'}>{item.label}</span>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60"
          >
            {loading ? 'Updating Credentials...' : 'Save Permanent Credentials & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}
