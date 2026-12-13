import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe,
  KeyRound,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const SuperAdminLayout: React.FC = () => {
  const { superAdminUser, superAdminToken, logoutSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const handleLogout = async () => {
    await logoutSuperAdmin();
    navigate('/super-admin/login', { replace: true });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (newPassword.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New password and confirmation do not match.');
      return;
    }
    if (!superAdminToken) return;

    setSavingPwd(true);
    try {
      const res = await fetch('/api/auth/super-admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPwdError(data.error || 'Could not update Super Admin password.');
        return;
      }
      setPwdSuccess('Super Admin password updated securely on the server.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      setPwdError('Network error while updating password.');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <header className="sticky top-0 z-30 bg-ink text-white border-b border-white/10">
        <div className="max-w-[1440px] mx-auto h-16 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-marigold" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] uppercase tracking-wider text-marigold font-semibold">
                  Super Admin Portal
                </div>
                <div className="font-display text-base font-semibold truncate leading-tight">
                  Assist CRM Governance
                </div>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-1" aria-label="Super Admin navigation">
              <NavLink
                to="/super-admin"
                end
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`
                }
              >
                <Building2 className="w-3.5 h-3.5 text-marigold" />
                Tenants & CRM
              </NavLink>
              <NavLink
                to="/super-admin/website"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`
                }
              >
                <Globe className="w-3.5 h-3.5 text-marigold" />
                Website CMS, Blog & SEO
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline text-xs text-white/70 font-mono mr-1">
              {superAdminUser?.email}
            </span>
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
            >
              <ExternalLink className="w-3.5 h-3.5 text-marigold" />
              Live Site
            </Link>
            <Link
              to="/marketplace"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
            >
              <Compass className="w-3.5 h-3.5 text-marigold" />
              Marketplace
            </Link>
            <button
              type="button"
              onClick={() => {
                setPwdError('');
                setPwdSuccess('');
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setPwdModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
            >
              <KeyRound className="w-3.5 h-3.5 text-marigold" />
              <span className="hidden sm:inline">Change Password</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Mobile Super Admin Section Switcher */}
        <div className="md:hidden border-t border-white/10 px-4 py-2 flex items-center gap-2">
          <NavLink
            to="/super-admin"
            end
            className={({ isActive }) =>
              `flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                isActive ? 'bg-white/15 text-white' : 'text-white/70'
              }`
            }
          >
            <Building2 className="w-3.5 h-3.5 text-marigold" />
            Tenants
          </NavLink>
          <NavLink
            to="/super-admin/website"
            className={({ isActive }) =>
              `flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                isActive ? 'bg-white/15 text-white' : 'text-white/70'
              }`
            }
          >
            <Globe className="w-3.5 h-3.5 text-marigold" />
            Website & SEO
          </NavLink>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 lg:p-8">
        <Outlet />
      </main>

      {pwdModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-md shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                Change Super Admin Password
              </h3>
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="p-5 space-y-3.5 text-xs">
              {pwdError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700">
                  {pwdError}
                </div>
              )}
              {pwdSuccess && (
                <div className="p-3 rounded-lg bg-pine/10 border border-pine/25 text-pine flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{pwdSuccess}</span>
                </div>
              )}

              <div>
                <label className="block font-medium text-ink mb-1">Current Password *</label>
                <input
                  required
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">
                  New Password * (min 6 characters)
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Confirm New Password *</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>

              <div className="text-[11px] text-slate-ink leading-relaxed">
                For persistence across server restarts, set <span className="font-mono">SUPER_ADMIN_PASSWORD</span> in Settings → Secrets (or your self-hosted <span className="font-mono">.env</span> file).
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwdModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingPwd}
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep disabled:opacity-50 text-white font-semibold"
                >
                  {savingPwd ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
