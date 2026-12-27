import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { checkPasswordRules, getErrorMessage, isPasswordStrong } from '../utils/password';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'forgot' | 'reset'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot / Reset password state
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [devResetPreview, setDevResetPreview] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!identifier.trim() || !password) {
      setError('Please enter your Username or Email ID and password.');
      return;
    }

    setLoading(true);
    try {
      const data = await login(identifier.trim(), password);
      if (data.mustChangePassword) {
        navigate('/force-change-password', { replace: true });
      } else if (data.user.role === 'ADMIN') {
        navigate('/admin/overview', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setDevResetPreview('');

    if (!forgotIdentifier.trim()) {
      setError('Please enter your Username or Email ID.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password/', {
        identifier: forgotIdentifier.trim(),
      });
      setSuccessMsg(data.message);
      if (data.devResetToken) {
        setDevResetPreview(data.devResetToken);
        setResetToken(data.devResetToken);
      }
      setMode('reset');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!resetToken.trim()) {
      setError('Please enter the password reset token.');
      return;
    }
    if (!isPasswordStrong(newPassword)) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password/', {
        token: resetToken.trim(),
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      setSuccessMsg(data.message);
      setDevResetPreview('');
      setResetToken('');
      setNewPassword('');
      setConfirmNewPassword('');
      setMode('login');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const rules = checkPasswordRules(newPassword);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#070B16] via-[#0F172A] to-[#1E1B4B] px-4 py-10 text-white">
      {/* Subtle blurred lavender & violet ambient lighting */}
      <div className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-violet-600/25 blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 -bottom-28 h-96 w-96 rounded-full bg-purple-400/20 blur-[130px]" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-[100px]" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-900/50 ring-1 ring-white/20">
            <ShieldCheck className="h-7 w-7 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">SHADOW WORKS</h1>
          <p className="mt-1.5 text-sm text-slate-300/90">
            Team Discipline &amp; Personal Improvement Platform
          </p>
        </div>

        {/* Glassmorphism Card */}
        <div className="rounded-3xl border border-white/15 bg-white/[0.07] p-7 shadow-2xl backdrop-blur-xl sm:p-8">
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-3 text-xs leading-relaxed text-rose-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-3 text-xs leading-relaxed text-emerald-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-5" noValidate>
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Welcome Back</h2>
                <p className="mt-0.5 text-xs text-slate-300">
                  Sign in with your Username or Email ID
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-200">
                  Username or Email ID
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter username or email"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/45 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 transition focus:border-violet-400 focus:bg-slate-950/70 focus:ring-2 focus:ring-violet-500/30 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-200">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setSuccessMsg('');
                      setMode('forgot');
                    }}
                    className="text-xs font-medium text-violet-300 transition hover:text-violet-200"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/45 py-2.5 pr-11 pl-10 text-sm text-white placeholder-slate-400 transition focus:border-violet-400 focus:bg-slate-950/70 focus:ring-2 focus:ring-violet-500/30 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:from-violet-500 hover:to-indigo-500 focus:ring-2 focus:ring-violet-400 focus:outline-none disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Sign In to Shadow Works'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-5" noValidate>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSuccessMsg('');
                    setMode('login');
                  }}
                  className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Login
                </button>
                <h2 className="font-display text-lg font-semibold text-white">Forgot Password</h2>
                <p className="mt-1 text-xs text-slate-300">
                  Enter your Username or Email ID to generate a secure recovery token.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-200">
                  Username or Email ID
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="username or email@domain.com"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/45 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/30 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60"
              >
                {loading ? 'Generating Reset Token...' : 'Request Password Reset'}
              </button>

              <button
                type="button"
                onClick={() => setMode('reset')}
                className="w-full text-center text-xs font-medium text-slate-300 hover:text-white"
              >
                Already have a reset token? Enter it here
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-4" noValidate>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSuccessMsg('');
                    setMode('login');
                  }}
                  className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Login
                </button>
                <h2 className="font-display text-lg font-semibold text-white">Reset Password</h2>
                <p className="mt-1 text-xs text-slate-300">
                  Enter your recovery token and choose a strong new password.
                </p>
              </div>

              {devResetPreview && (
                <div className="rounded-xl border border-violet-400/30 bg-violet-500/15 p-3 text-xs text-violet-100">
                  <p className="font-semibold">Local Development Reset Token:</p>
                  <p className="mt-1 font-mono text-[11px] break-all text-violet-200">{devResetPreview}</p>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-200">Reset Token</label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste reset token"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/45 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 focus:border-violet-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-200">New Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create strong password"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/45 py-2.5 pr-10 pl-10 text-sm text-white placeholder-slate-400 focus:border-violet-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((s) => !s)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showResetPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-200">
                  Confirm New Password
                </label>
                <input
                  type={showResetPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/45 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-violet-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                <span className={rules.minLength ? 'text-emerald-300' : ''}>• 8+ characters</span>
                <span className={rules.hasUpper ? 'text-emerald-300' : ''}>• 1 uppercase</span>
                <span className={rules.hasLower ? 'text-emerald-300' : ''}>• 1 lowercase</span>
                <span className={rules.hasNumber ? 'text-emerald-300' : ''}>• 1 number</span>
                <span className={rules.hasSpecial ? 'text-emerald-300' : ''}>• 1 special char</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60"
              >
                {loading ? 'Updating Password...' : 'Reset Password'}
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Private team discipline workspace &bull; Accounts provisioned by Administrator
        </p>
      </div>
    </div>
  );
}
