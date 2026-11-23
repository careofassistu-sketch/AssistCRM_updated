import React from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Compass, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const SuperAdminLayout: React.FC = () => {
  const { superAdminUser, logoutSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutSuperAdmin();
    navigate('/super-admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <header className="sticky top-0 z-30 h-16 bg-ink text-white border-b border-white/10">
        <div className="max-w-[1440px] mx-auto h-full px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-marigold" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-marigold font-semibold">
                Super Admin Portal
              </div>
              <div className="font-display text-base font-semibold truncate leading-tight">
                Assist CRM Platform Governance
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-white/70 font-mono">
              {superAdminUser?.email}
            </span>
            <Link
              to="/marketplace"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
            >
              <Compass className="w-3.5 h-3.5 text-marigold" />
              View Public Marketplace
            </Link>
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
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
};
