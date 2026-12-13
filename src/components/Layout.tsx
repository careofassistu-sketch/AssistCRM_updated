import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarCheck2,
  Compass,
  ExternalLink,
  Hotel as HotelIcon,
  Inbox,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  ReceiptIndianRupee,
  Settings,
  Shield,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import { useAuth } from '../context/AuthContext';
import { PermissionKey } from '../types/crm';
import {
  buildAgencyEnquiryPath,
  buildAgencyLoginPath,
  getCompanyPortalCode,
} from '../utils/tenantCode';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: PermissionKey;
  count?: number;
}

const ROUTE_TITLES: Record<string, string> = {
  '/crm/leads': 'Leads & WhatsApp Inbox',
  '/crm/booking-requests': 'Marketplace Booking Requests',
  '/crm/customers': 'Customers',
  '/crm/bookings': 'Bookings & Itineraries',
  '/crm/billing': 'Billing, Discounts & EMI',
  '/crm/vendor-payments': 'Vendor Payments',
  '/crm/packages': 'Tour Packages & Templates',
  '/crm/hotels': 'Hotels & Homestays',
  '/crm/transport': 'Transport Agents & Vehicles',
  '/crm/reports': 'Financial Reports & P&L',
  '/crm/team': 'Employees & Roles',
  '/crm/settings': 'Settings & Webhook Log',
};

export const Layout: React.FC = () => {
  const {
    state,
    activeCompany,
    activeEmployee,
    activeRole,
    userCan,
    setActiveEmployee,
    updateCompanySettings,
  } = useCrm();
  const { agencyUser, agencyToken, logoutAgency, fetchAgencyAccountPolicy } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expiryBanner, setExpiryBanner] = useState<string | null>(null);

  // Lock CRM workspace strictly to the authenticated agency staff member's company & role
  useEffect(() => {
    if (
      agencyUser &&
      (activeEmployee?.id !== agencyUser.employeeId || activeCompany?.id !== agencyUser.companyId)
    ) {
      setActiveEmployee(agencyUser.employeeId, {
        companyId: agencyUser.companyId,
        portalCode: agencyUser.portalCode,
        companyName: agencyUser.companyName,
        email: agencyUser.email,
        name: agencyUser.name,
        roleId: agencyUser.roleId,
        roleName: agencyUser.roleName,
      });
    }
  }, [agencyUser, activeEmployee?.id, activeCompany?.id, setActiveEmployee]);

  // Synchronize authoritative Super Admin policy (AI subscription, expiry auto-disable, user limit) from server
  useEffect(() => {
    if (!agencyToken || !agencyUser) return;
    let active = true;
    fetchAgencyAccountPolicy().then(async (res) => {
      if (!active) return;
      if (res.accountDisabled) {
        const portalCode = agencyUser.portalCode || getCompanyPortalCode(activeCompany);
        await logoutAgency();
        navigate(buildAgencyLoginPath(portalCode), { replace: true });
        return;
      }
      if (res.ok && res.policy) {
        updateCompanySettings(res.policy.companyId, {
          status: res.policy.effectiveStatus,
          aiPackageSubscription: res.policy.aiPackageSubscription,
          accountExpiryDate: res.policy.accountExpiryDate,
          autoManageByExpiry: res.policy.autoManageByExpiry,
          maxUsers: res.policy.maxUsers,
        });
        if (
          res.policy.accountExpiryDate &&
          res.policy.daysRemaining !== null &&
          res.policy.daysRemaining >= 0 &&
          res.policy.daysRemaining <= 7
        ) {
          setExpiryBanner(
            `Account subscription expires on ${res.policy.accountExpiryDate} (${
              res.policy.daysRemaining === 0
                ? 'today'
                : `${res.policy.daysRemaining} day${res.policy.daysRemaining === 1 ? '' : 's'} left`
            }). Contact your Super Admin to renew and avoid automatic deactivation.`
          );
        } else {
          setExpiryBanner(null);
        }
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agencyToken, agencyUser?.companyId]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const handleLogout = async () => {
    const portalCode = getCompanyPortalCode(activeCompany);
    await logoutAgency();
    navigate(buildAgencyLoginPath(portalCode), { replace: true });
  };

  const companyLeads = state.leads.filter((l) => l.companyId === activeCompany.id);
  const openRequestsCount = state.bookingRequests.filter(
    (r) => r.companyId === activeCompany.id && r.status === 'open'
  ).length;
  const newLeadsCount = companyLeads.filter((l) => l.status === 'new').length;

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Sales & Desk',
      items: [
        { to: '/crm/leads', label: 'Leads Inbox', icon: MessageSquare, permission: 'leads.view', count: newLeadsCount },
        { to: '/crm/booking-requests', label: 'Booking Requests', icon: Inbox, permission: 'leads.view', count: openRequestsCount },
        { to: '/crm/customers', label: 'Customers', icon: Users, permission: 'customers.manage' },
        { to: '/crm/bookings', label: 'Bookings', icon: CalendarCheck2, permission: 'bookings.manage' },
      ],
    },
    {
      title: 'Finance',
      items: [
        { to: '/crm/billing', label: 'Billing & EMI', icon: ReceiptIndianRupee, permission: 'billing.manage' },
        { to: '/crm/vendor-payments', label: 'Vendor Payments', icon: Wallet, permission: 'vendors.manage' },
        { to: '/crm/reports', label: 'Financial Reports', icon: BarChart3, permission: 'reports.view' },
      ],
    },
    {
      title: 'Tour Catalog',
      items: [
        { to: '/crm/packages', label: 'Tour Packages', icon: Package, permission: 'packages.manage' },
        { to: '/crm/hotels', label: 'Hotels & Stays', icon: HotelIcon, permission: 'hotels.manage' },
        { to: '/crm/transport', label: 'Transport & Fleet', icon: Truck, permission: 'transport.manage' },
      ],
    },
    {
      title: 'Agency Admin',
      items: [
        { to: '/crm/team', label: 'Team & Roles', icon: Shield, permission: 'employees.manage' },
        { to: '/crm/settings', label: 'Settings & Webhooks', icon: Settings, permission: 'settings.manage' },
      ],
    },
  ];

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Assist CRM 4 Travellers';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-ink text-white">
      {/* Company Brand Header (locked to signed-in tenant) */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/aistudio/icon-192_0226c5f0.png"
            alt={activeCompany.name}
            className="w-8 h-8 rounded-lg shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold leading-tight truncate text-white">
              {activeCompany.name}
            </div>
            <div className="text-[11px] text-white/60 truncate">Assist CRM Workspace</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Permission-Filtered Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter((item) => userCan(item.permission));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-marigold text-white'
                            : 'text-white/75 hover:text-white hover:bg-white/8'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.count === 'number' && item.count > 0 && (
                        <span className="font-mono text-[11px] tabular-nums opacity-90">
                          {item.count}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Public Customer Links for this Agency */}
        <div>
          <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
            Public Channels
          </div>
          <div className="space-y-0.5">
            <a
              href={buildAgencyEnquiryPath(getCompanyPortalCode(activeCompany))}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium text-white/75 hover:text-white hover:bg-white/8 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <ExternalLink className="w-4 h-4 shrink-0 text-marigold" />
                <span className="truncate">Website Enquiry Form</span>
              </span>
            </a>
            <a
              href="/marketplace"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium text-white/75 hover:text-white hover:bg-white/8 transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Compass className="w-4 h-4 shrink-0 text-marigold" />
                <span className="truncate">Tour Marketplace</span>
              </span>
            </a>
          </div>
        </div>
      </nav>

      {/* Signed-in Staff Footer & Sign Out */}
      <div className="p-3.5 border-t border-white/10 space-y-2.5 shrink-0">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-white truncate">
            {agencyUser?.name ?? activeEmployee?.name}
          </div>
          <div className="text-[11px] text-white/60 truncate">
            {activeRole?.name ?? agencyUser?.roleName ?? 'Staff'} · {activeCompany.name}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-paper text-ink">
      <aside className="hidden lg:block w-60 shrink-0 fixed inset-y-0 left-0 z-30 no-print">
        {sidebarContent}
      </aside>

      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex no-print">
          <div
            className="fixed inset-0 bg-ink/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 lg:pl-60">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-ink/10 px-4 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-ink/15 text-ink hover:bg-paper"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-ink truncate">
                {activeCompany.name} / {pageTitle}
              </div>
              <h1 className="font-display text-lg lg:text-xl font-semibold text-ink truncate leading-tight">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="text-right hidden sm:block shrink-0">
            <div className="text-xs font-semibold text-ink">
              {agencyUser?.name ?? activeEmployee?.name}
            </div>
            <div className="text-[11px] text-slate-ink">
              {activeRole?.name ?? agencyUser?.roleName}
            </div>
          </div>
        </header>

        {activeCompany.status === 'suspended' && (
          <div className="bg-red-50 border-b border-red-200 px-4 lg:px-8 py-2.5 text-xs text-red-800 no-print">
            This agency account is currently suspended. Contact platform support to restore Marketplace listings and portal access.
          </div>
        )}

        {expiryBanner && activeCompany.status === 'active' && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 lg:px-8 py-2.5 text-xs text-amber-900 no-print">
            {expiryBanner}
          </div>
        )}

        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
