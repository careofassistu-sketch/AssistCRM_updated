import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

function resolveSafeSuperAdminTarget(raw: unknown): string {
  if (
    typeof raw === 'string' &&
    raw.startsWith('/super-admin') &&
    !raw.startsWith('/super-admin/login') &&
    !raw.startsWith('//')
  ) {
    return raw;
  }
  return '/super-admin';
}

export const SuperAdminLoginPage: React.FC = () => {
  const { superAdminUser, fetchSuperAdminStatus, setupSuperAdmin, loginSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as { from?: unknown; reason?: unknown } | null;
  const redirectTarget = resolveSafeSuperAdminTarget(locationState?.from);
  const initialReason = typeof locationState?.reason === 'string' ? locationState.reason : '';

  const [needsSetup, setNeedsSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('Platform Super Admin');
  const [email, setEmail] = useState('superadmin@assistcrm.in');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(initialReason);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (superAdminUser) {
      navigate(redirectTarget, { replace: true });
    }
  }, [superAdminUser, navigate, redirectTarget]);

  useEffect(() => {
    let active = true;
    fetchSuperAdminStatus()
      .then((res) => {
        if (!active) return;
        setNeedsSetup(res.needsSetup);
        setEnvConfigured(res.envConfigured);
        setEmail(res.suggestedEmail);
      })
      .catch(() => {
        if (active) setError('Unable to reach Super Admin authentication service.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (needsSetup) {
      if (password.length < 6) {
        setError('Super Admin password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const res = await setupSuperAdmin(name, email, password);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Setup failed.');
        return;
      }
      navigate(redirectTarget, { replace: true });
      return;
    }

    setSubmitting(true);
    const res = await loginSuperAdmin(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Invalid credentials.');
      return;
    }
    navigate(redirectTarget, { replace: true });
  };

  return (
    <div className="min-h-screen bg-ink text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6 text-marigold" />
          </div>
          <div className="text-[11px] uppercase tracking-widest text-marigold font-semibold">
            Restricted Platform Console
          </div>
          <h1 className="font-display text-2xl font-semibold">
            {needsSetup ? 'Initialize Super Admin' : 'Super Admin Sign In'}
          </h1>
          <p className="text-xs text-white/65">
            {needsSetup
              ? 'One-time setup: choose your platform administrator email and password. Once claimed, this setup route locks automatically.'
              : envConfigured
              ? 'Authenticate using the server-configured Super Admin credentials.'
              : 'Isolated platform administration URL for multi-tenant governance and Marketplace ranking.'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white text-ink rounded-2xl p-6 space-y-4 text-xs shadow-2xl"
        >
          {loading ? (
            <div className="py-8 text-center text-slate-ink">Checking console status...</div>
          ) : (
            <>
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700">
                  {error}
                </div>
              )}

              {needsSetup && (
                <div>
                  <label className="block font-semibold text-ink mb-1">Administrator Name</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-ink mb-1">Super Admin Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 font-mono border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                />
              </div>

              <div>
                <label className="block font-semibold text-ink mb-1">
                  {needsSetup ? 'Choose Password (min 6 chars)' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[42px] pl-3.5 pr-10 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-ink hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {needsSetup && (
                <div>
                  <label className="block font-semibold text-ink mb-1">Confirm Password</label>
                  <input
                    required
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] rounded-xl bg-ink hover:bg-ink-soft disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <KeyRound className="w-4 h-4 text-marigold" />
                {needsSetup
                  ? submitting
                    ? 'Claiming Admin Access...'
                    : 'Claim Super Admin & Enter Console'
                  : submitting
                  ? 'Verifying...'
                  : 'Sign In to Super Admin Console'}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
