import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
} from 'lucide-react';
import { EagleLogo } from '../EagleLogo';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

const REMEMBER_EMAIL_KEY = 'eagle_admin_remember_email';

export function AdminLogin({
  externalError = '',
  recoveryMode = false,
  onLoginSuccess,
  onPasswordUpdated,
}) {
  const [mode, setMode] = useState(recoveryMode ? 'recovery' : 'login');
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (recoveryMode) setMode('recovery');
  }, [recoveryMode]);

  const displayError = error || (mode === 'login' ? externalError : '');

  const validateEmail = (value) => {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return 'Please enter your administrator email.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return 'Please enter a valid email address.';
    }
    return '';
  };

  const focusField = (id) => {
    window.requestAnimationFrame(() => document.getElementById(id)?.focus());
  };

  const clearFieldError = (field) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    const trimmed = email.trim().toLowerCase();
    const nextFieldErrors = {};
    const emailError = validateEmail(trimmed);
    if (emailError) nextFieldErrors.email = emailError;
    if (!password) {
      nextFieldErrors.password = 'Please enter your password.';
    } else if (password.length < 6) {
      nextFieldErrors.password = 'Password must be at least 6 characters.';
    }
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.email || nextFieldErrors.password) {
      focusField(nextFieldErrors.email ? 'admin-email' : 'admin-password');
      return;
    }
    setEmail(trimmed);

    setSubmitting(true);
    try {
      // Ensure no lingering stale local session interferes when switching admin accounts
      try {
        const { data: existing } = await supabase.auth.getSession();
        if (existing?.session) {
          await supabase.auth.signOut({ scope: 'local' });
        }
      } catch {
        // Proceed with sign-in attempt
      }

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmed,
        password,
      });
      if (signInError) {
        setError(signInError.message || 'Invalid email or password.');
        return;
      }

      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBER_EMAIL_KEY, trimmed);
        } else {
          localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // ignore storage restrictions
      }

      if (data?.session) {
        setSuccess('Sign in successful. Loading dashboard…');
        const accepted = await onLoginSuccess(data.session);
        if (accepted === false) {
          setSuccess('');
          setError('Access denied: this account is inactive or lacks an approved admin role.');
        }
      } else {
        setError('Sign in did not return a session. Please try again.');
      }
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const emailError = validateEmail(normalizedEmail);
    setFieldErrors(emailError ? { email: emailError } : {});
    if (emailError) {
      focusField('reset-email');
      return;
    }
    setEmail(normalizedEmail);

    setSubmitting(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${window.location.origin}/admin`,
      });
      if (resetError) {
        setError(resetError.message || 'Could not send reset email.');
        return;
      }
      setSuccess(
        'If an authorized admin account matches that email, a reset link has been sent.'
      );
    } catch {
      setError('Unable to send reset email right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePassword = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const nextFieldErrors = {};
    if (password.length < 8) {
      nextFieldErrors.password = 'New password must be at least 8 characters long.';
    }
    if (!confirmPassword) {
      nextFieldErrors.confirmPassword = 'Please confirm your new password.';
    } else if (password !== confirmPassword) {
      nextFieldErrors.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.password || nextFieldErrors.confirmPassword) {
      focusField(nextFieldErrors.password ? 'new-password' : 'confirm-password');
      return;
    }

    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message || 'Could not update password.');
        return;
      }
      setSuccess('Password updated. Opening your dashboard…');
      setTimeout(() => onPasswordUpdated?.(), 900);
    } catch {
      setError('Unable to update password right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35 disabled:bg-surface-muted';

  return (
    <div className="flex min-h-screen flex-col justify-center bg-navy-900 px-6 py-12 text-white">
      <div className="bg-hero-grid pointer-events-none fixed inset-0 opacity-45" aria-hidden="true" />

      <div className="relative z-10 mx-auto w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <EagleLogo name="Eagle Groups" subtitle="" variant="light" />
          <p className="mt-4 font-display text-sm font-semibold text-gold-400">
            Welcome to Eagle Group Administration
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-[0.7rem] font-semibold text-gold-200">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Protected Enterprise Console
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white p-7 text-navy-900 shadow-2xl shadow-navy-950/60 sm:p-8">
          <h1 className="font-display text-2xl font-bold tracking-tight text-navy-900">
            {mode === 'forgot'
              ? 'Forgot Password'
              : mode === 'recovery'
                ? 'Set New Password'
                : 'Secure Login'}
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            {mode === 'forgot'
              ? 'Enter your email address to receive a password reset link.'
              : mode === 'recovery'
                ? 'Choose a strong password with at least 8 characters.'
                : 'Authorized administrators only. Public registration is disabled.'}
          </p>

          {!isSupabaseConfigured && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-gold-500/50 bg-gold-500/10 p-4 text-xs leading-relaxed text-navy-900"
            >
              <p className="font-semibold">Connect Supabase to activate live login</p>
              <p className="mt-1 text-ink-secondary">
                Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in{' '}
                <code className="font-mono">.env.local</code> and run migrations{' '}
                <code className="font-mono">001</code> → <code className="font-mono">003</code>.
                See <code className="font-mono">SUPABASE_SETUP.md</code>.
              </p>
            </div>
          )}

          {displayError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{displayError}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-sm font-semibold text-navy-900">
                  Email / Username
                </label>
                <input
                  id="admin-email"
                  name="admin-email"
                  type="email"
                  autoComplete="off"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                    setError('');
                  }}
                  placeholder="Enter admin email"
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
                  className={`${inputClass} ${fieldErrors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25' : ''}`}
                />
                {fieldErrors.email && (
                  <p id="admin-email-error" className="mt-1.5 text-xs font-medium text-red-700">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-sm font-semibold text-navy-900">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    name="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                      setError('');
                    }}
                    placeholder="Enter password"
                    disabled={submitting}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'admin-password-error' : undefined}
                    className={`${inputClass} pr-11 ${fieldErrors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={submitting}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 rounded p-1 text-slate-500 hover:text-navy-900"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="admin-password-error" className="mt-1.5 text-xs font-medium text-red-700">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded accent-navy-900"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError('');
                    setSuccess('');
                    setFieldErrors({});
                  }}
                  className="font-semibold text-gold-700 hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:cursor-not-allowed disabled:opacity-55"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Signing in…' : 'Secure Login'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email" className="block text-sm font-semibold text-navy-900">
                  Admin email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                    setError('');
                  }}
                  placeholder="Enter admin email"
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'reset-email-error' : undefined}
                  className={`${inputClass} ${fieldErrors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25' : ''}`}
                />
                {fieldErrors.email && (
                  <p id="reset-email-error" className="mt-1.5 text-xs font-medium text-red-700">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:opacity-55"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Sending link…' : 'Send Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccess('');
                }}
                className="w-full text-center text-xs font-semibold text-ink-secondary hover:text-navy-900"
              >
                Back to Secure Login
              </button>
            </form>
          )}

          {mode === 'recovery' && (
            <form onSubmit={handleUpdatePassword} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="new-password" className="block text-sm font-semibold text-navy-900">
                  New password
                </label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('password');
                    setError('');
                  }}
                  placeholder="At least 8 characters"
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'new-password-error' : undefined}
                  className={`${inputClass} ${fieldErrors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25' : ''}`}
                />
                {fieldErrors.password && (
                  <p id="new-password-error" className="mt-1.5 text-xs font-medium text-red-700">
                    {fieldErrors.password}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="confirm-password" className="block text-sm font-semibold text-navy-900">
                  Confirm password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                    setError('');
                  }}
                  placeholder="Repeat new password"
                  disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={fieldErrors.confirmPassword ? 'confirm-password-error' : undefined}
                  className={`${inputClass} ${fieldErrors.confirmPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25' : ''}`}
                />
                {fieldErrors.confirmPassword && (
                  <p id="confirm-password-error" className="mt-1.5 text-xs font-medium text-red-700">
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:opacity-55"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 transition-colors hover:text-gold-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Return to Eagle Groups Website
          </Link>
        </div>
      </div>
    </div>
  );
}
