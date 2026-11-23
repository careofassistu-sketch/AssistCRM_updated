import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, KeyRound, Lock } from 'lucide-react';
import { AgencyDirectoryAccount, useAuth } from '../../context/AuthContext';
import { useCrm } from '../../context/CrmContext';

export const AgencyLoginPage: React.FC = () => {
  const { agencyUser, fetchAgencyAccounts, loginAgency, claimAgencyPassword } = useAuth();
  const { setActiveEmployee } = useCrm();
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState<AgencyDirectoryAccount[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [email, setEmail] = useState('raghav@uniquedestination.in');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (agencyUser) {
      navigate('/crm', { replace: true });
    }
  }, [agencyUser, navigate]);

  useEffect(() => {
    let active = true;
    fetchAgencyAccounts()
      .then((res) => {
        if (!active) return;
        setAccounts(res.accounts);
        if (res.accounts.length > 0) {
          setEmail((prev) => prev || res.accounts[0].email);
        }
      })
      .catch(() => {
        if (active) setError('Could not load staff directory from server.');
      })
      .finally(() => {
        if (active) setLoadingAccounts(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAgencyAccounts]);

  const selectedAccount = accounts.find(
    (a) => a.email.toLowerCase() === email.trim().toLowerCase()
  );
  const isFirstTimeSetup = Boolean(selectedAccount && !selectedAccount.passwordSet);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your work email and password.');
      return;
    }

    if (isFirstTimeSetup) {
      if (password.length < 6) {
        setError('Choose a password of at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    const result = isFirstTimeSetup
      ? await claimAgencyPassword(email.trim(), password)
      : await loginAgency(email.trim(), password);
    setSubmitting(false);

    if (!result.ok || !result.user) {
      setError(result.error || 'Sign in failed.');
      return;
    }

    setActiveEmployee(result.user.employeeId);
    navigate('/crm', { replace: true });
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col lg:flex-row">
      {/* Left Brand Editorial Panel */}
      <div className="lg:w-5/12 bg-ink text-white p-8 lg:p-12 flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/icon-192_0226c5f0.png"
            alt="Assist CRM 4 Travellers"
            className="w-10 h-10 rounded-xl"
          />
          <div>
            <div className="font-display text-lg font-semibold leading-tight">
              Assist CRM 4 Travellers
            </div>
            <div className="text-xs text-white/60">Agency Operations Workspace</div>
          </div>
        </div>

        <div className="my-10 space-y-4 max-w-md">
          <div className="text-xs uppercase tracking-wider text-marigold font-semibold">
            Role-Scoped Agency Portal
          </div>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold leading-tight">
            Sign in to your travel agency workspace.
          </h1>
          <p className="text-sm text-white/75 leading-relaxed">
            Access is strictly scoped to your agency and assigned staff role — whether you manage leads and WhatsApp threads, itineraries and bookings, or billing and vendor settlements.
          </p>
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/70">
          <span>Public Traveler Channels:</span>
          <div className="flex items-center gap-4">
            <Link to="/marketplace" className="inline-flex items-center gap-1 text-marigold hover:underline">
              <Compass className="w-3.5 h-3.5" />
              Tour Marketplace
            </Link>
            <Link to="/enquiry" className="hover:text-white underline">
              Website Enquiry Form
            </Link>
          </div>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              {isFirstTimeSetup ? 'Set Your Staff Password' : 'Agency Staff Sign In'}
            </h2>
            <p className="text-xs text-slate-ink mt-1">
              {isFirstTimeSetup
                ? 'First-time sign-in for this staff account. Set a password to hash and lock your credentials on the server.'
                : 'Enter your company work email and password to open your CRM.'}
            </p>
          </div>

          {/* Quick Role Directory Picker (shows tenant & role separation clearly) */}
          {!loadingAccounts && accounts.length > 0 && (
            <div className="bg-white border border-ink/12 rounded-xl p-3.5 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-ink">
                Select Agency Staff Account
              </div>
              <div className="divide-y divide-ink/8">
                {accounts.map((acc) => {
                  const active = acc.email.toLowerCase() === email.trim().toLowerCase();
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword('');
                        setConfirmPassword('');
                        setError('');
                      }}
                      className={`w-full text-left py-2 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs transition-colors ${
                        active ? 'bg-paper-warm/80 text-ink' : 'hover:bg-paper/60 text-slate-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-ink truncate">
                          {acc.name} · <span className="text-marigold-deep">{acc.roleName}</span>
                        </div>
                        <div className="text-[11px] text-slate-ink truncate">
                          {acc.companyName} · <span className="font-mono">{acc.email}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-medium shrink-0 text-pine">
                        {acc.passwordSet ? 'Active' : 'Setup'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="bg-white border border-ink/12 rounded-2xl p-6 space-y-4 text-xs"
          >
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="block font-semibold text-ink mb-1">Work Email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@youragency.in"
                className="w-full min-h-[42px] px-3.5 font-mono border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
              />
            </div>

            <div>
              <label className="block font-semibold text-ink mb-1">
                {isFirstTimeSetup ? 'Create Password (min 6 characters)' : 'Password'}
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
              />
            </div>

            {isFirstTimeSetup && (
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
              className="w-full min-h-[44px] rounded-xl bg-marigold hover:bg-marigold-deep disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              {isFirstTimeSetup ? (
                <>
                  <KeyRound className="w-4 h-4" />
                  {submitting ? 'Setting Password...' : 'Set Password & Enter CRM'}
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  {submitting ? 'Signing In...' : 'Sign In to Agency CRM'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
