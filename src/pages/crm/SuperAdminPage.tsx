import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Copy,
  Database,
  Download,
  KeyRound,
  Plus,
  Server,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { useAuth } from '../../context/AuthContext';
import { Company, MarketplaceTier } from '../../types/crm';
import {
  generateJsonBackup,
  generateMySqlBackupSql,
  parseJsonBackupForRestore,
  triggerFileDownload,
} from '../../utils/databaseBackup';
import {
  downloadTrainingGuideMarkdown,
  downloadTrainingGuideWordDoc,
} from '../../utils/trainingGuideDownload';
import {
  buildAgencyEnquiryPath,
  buildAgencyLoginPath,
  getCompanyPortalCode,
} from '../../utils/tenantCode';
import {
  DEFAULT_TENANT_POLICY,
  evaluateTenantAccess,
  sanitizeMaxUsers,
} from '../../utils/tenantPolicy';

export const SuperAdminPage: React.FC = () => {
  const { state, updateCompanySettings, createCompany, restoreFromBackup } = useCrm();
  const {
    registerStaffCredential,
    superAdminToken,
    fetchTenantPolicies,
    updateTenantPolicy,
    logoutSuperAdmin,
  } = useAuth();
  const navigate = useNavigate();

  // Hydrate authoritative server-side tenant policies (AI subscription, expiry, user limits)
  useEffect(() => {
    if (!superAdminToken) return;
    let active = true;
    fetchTenantPolicies().then(async (res) => {
      if (!active) return;
      if (res.unauthorized) {
        await logoutSuperAdmin();
        navigate('/super-admin/login', {
          replace: true,
          state: { from: '/super-admin', reason: 'Session expired. Please sign in again.' },
        });
        return;
      }
      if (res.ok && res.policies) {
        for (const p of res.policies) {
          updateCompanySettings(p.companyId, {
            status: p.effectiveStatus,
            aiPackageSubscription: p.aiPackageSubscription,
            accountExpiryDate: p.accountExpiryDate,
            autoManageByExpiry: p.autoManageByExpiry,
            maxUsers: p.maxUsers,
          });
        }
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [superAdminToken]);

  // Keep server auth directory synchronized with all provisioned tenant companies & staff
  useEffect(() => {
    if (!superAdminToken) return;
    state.employees.forEach((emp) => {
      const comp = state.companies.find((c) => c.id === emp.companyId);
      const role = state.roles.find((r) => r.id === emp.roleId);
      if (!comp) return;
      void registerStaffCredential({
        email: emp.email,
        name: emp.name,
        employeeId: emp.id,
        companyId: comp.id,
        portalCode: getCompanyPortalCode(comp),
        companyName: comp.name,
        roleId: emp.roleId,
        roleName: role?.name ?? 'Staff',
        isActive: emp.isActive,
        portal: 'super_admin',
      });
    });
  }, [superAdminToken, state.companies, state.employees, state.roles, registerStaffCredential]);

  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lastProvisioned, setLastProvisioned] = useState<{
    id: number;
    portalCode: string;
    name: string;
    email: string;
  } | null>(null);
  const [downloadingBundle, setDownloadingBundle] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [passwordModal, setPasswordModal] = useState<{
    companyId: number;
    portalCode: string;
    companyName: string;
    email: string;
    name: string;
    employeeId: number;
    roleId: number;
    roleName: string;
  } | null>(null);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const handleDownloadBundle = async () => {
    if (!superAdminToken) return;
    setDownloadingBundle(true);
    setDownloadError(null);
    try {
      const res = await fetch('/api/super-admin/download-bundle', {
        headers: {
          Authorization: `Bearer ${superAdminToken}`,
        },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setDownloadError(data.error || 'Could not generate deployment package.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'assist-crm-4-travellers-server-package.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(
        'Server deployment package downloaded (assist-crm-4-travellers-server-package.zip). See DEPLOYMENT.md inside for VPS, Docker, and Nginx setup.'
      );
      setTimeout(() => setNotice(null), 7000);
    } catch {
      setDownloadError('Network error while downloading the server package.');
    } finally {
      setDownloadingBundle(false);
    }
  };

  const getDateStamp = () => new Date().toISOString().slice(0, 10);

  const handleDownloadSqlBackup = () => {
    setDownloadError(null);
    const filename = `assist-crm-full-backup-${getDateStamp()}.sql`;
    const sql = generateMySqlBackupSql(state);
    triggerFileDownload(filename, sql, 'application/sql;charset=utf-8');
    setNotice(
      `Full MySQL database backup downloaded (${filename}). Import it directly via Hostinger phpMyAdmin → Import or the mysql CLI.`
    );
    setTimeout(() => setNotice(null), 8000);
  };

  const handleDownloadJsonBackup = () => {
    setDownloadError(null);
    const filename = `assist-crm-full-backup-${getDateStamp()}.json`;
    const json = generateJsonBackup(state);
    triggerFileDownload(filename, json, 'application/json;charset=utf-8');
    setNotice(
      `Full JSON database snapshot downloaded (${filename}). Keep this file safe — you can restore it anytime from this panel.`
    );
    setTimeout(() => setNotice(null), 8000);
  };

  const handleRestoreJsonBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDownloadError(null);
    if (file.size > 15 * 1024 * 1024) {
      setDownloadError('Backup file is too large (maximum supported size is 15 MB).');
      return;
    }
    try {
      const rawText = await file.text();
      const parsed = parseJsonBackupForRestore(rawText);
      if (!parsed.ok) {
        setDownloadError(parsed.error);
        return;
      }
      restoreFromBackup(parsed.state);
      setNotice(
        `Database restored from "${file.name}" (${parsed.state.companies.length} companies, ${parsed.state.leads.length} leads, ${parsed.state.bookings.length} bookings).`
      );
      setTimeout(() => setNotice(null), 8000);
    } catch {
      setDownloadError('Unable to read the selected backup file.');
    }
  };
  const [form, setForm] = useState({
    name: '',
    email: '',
    adminPassword: '',
    phone: '',
    whatsappPhone: '',
    address: '',
    gstNumber: '',
    marketplaceOptIn: true,
    marketplaceTier: 'standard' as MarketplaceTier,
    rankOrder: state.companies.length + 1,
    aiPackageSubscription: true,
    accountExpiryDate: '',
    autoManageByExpiry: true,
    maxUsers: 10,
  });

  const handleUpdateCompanyPolicy = async (
    comp: Company,
    patch: {
      status?: 'active' | 'suspended';
      aiPackageSubscription?: boolean;
      accountExpiryDate?: string;
      autoManageByExpiry?: boolean;
      maxUsers?: number;
    },
    successLabel?: string
  ) => {
    setDownloadError(null);
    updateCompanySettings(comp.id, patch);

    const nextStatus = patch.status ?? comp.status;
    const nextAi =
      patch.aiPackageSubscription !== undefined
        ? patch.aiPackageSubscription
        : comp.aiPackageSubscription ?? DEFAULT_TENANT_POLICY.aiPackageSubscription;
    const nextExpiry =
      patch.accountExpiryDate !== undefined
        ? patch.accountExpiryDate
        : comp.accountExpiryDate ?? '';
    const nextAuto =
      patch.autoManageByExpiry !== undefined
        ? patch.autoManageByExpiry
        : comp.autoManageByExpiry ?? DEFAULT_TENANT_POLICY.autoManageByExpiry;
    const nextMaxUsers =
      patch.maxUsers !== undefined
        ? sanitizeMaxUsers(patch.maxUsers, comp.maxUsers ?? DEFAULT_TENANT_POLICY.maxUsers)
        : comp.maxUsers ?? DEFAULT_TENANT_POLICY.maxUsers;

    const res = await updateTenantPolicy(comp.id, {
      companyName: comp.name,
      portalCode: getCompanyPortalCode(comp),
      status: nextStatus,
      aiPackageSubscription: nextAi,
      accountExpiryDate: nextExpiry,
      autoManageByExpiry: nextAuto,
      maxUsers: nextMaxUsers,
    });

    if (res.unauthorized) {
      await logoutSuperAdmin();
      navigate('/super-admin/login', {
        replace: true,
        state: { from: '/super-admin', reason: 'Session expired. Please sign in again.' },
      });
      return;
    }

    if (!res.ok || !res.policy) {
      setDownloadError(res.error || 'Could not sync tenant account controls to the server.');
      return;
    }

    updateCompanySettings(comp.id, {
      status: res.policy.effectiveStatus,
      aiPackageSubscription: res.policy.aiPackageSubscription,
      accountExpiryDate: res.policy.accountExpiryDate,
      autoManageByExpiry: res.policy.autoManageByExpiry,
      maxUsers: res.policy.maxUsers,
    });

    if (successLabel) {
      setNotice(successLabel);
      setTimeout(() => setNotice(null), 5000);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    setDownloadError(null);

    if (form.adminPassword.trim().length > 0 && form.adminPassword.trim().length < 6) {
      setDownloadError('Initial Agency Admin password must be at least 6 characters.');
      return;
    }

    const { company: created, adminEmployee, adminRole } = createCompany({
      name: form.name,
      email: form.email,
      phone: form.phone,
      whatsappPhone: form.whatsappPhone,
      address: form.address,
      gstNumber: form.gstNumber,
      marketplaceOptIn: form.marketplaceOptIn,
      marketplaceTier: form.marketplaceTier,
      rankOrder: form.rankOrder,
      aiPackageSubscription: form.aiPackageSubscription,
      accountExpiryDate: form.accountExpiryDate,
      autoManageByExpiry: form.autoManageByExpiry,
      maxUsers: sanitizeMaxUsers(form.maxUsers, 10),
    });

    const createdPortalCode = getCompanyPortalCode(created);

    await updateTenantPolicy(created.id, {
      companyName: created.name,
      portalCode: createdPortalCode,
      status: created.status,
      aiPackageSubscription: created.aiPackageSubscription,
      accountExpiryDate: created.accountExpiryDate,
      autoManageByExpiry: created.autoManageByExpiry,
      maxUsers: created.maxUsers,
    });

    const reg = await registerStaffCredential({
      email: created.email,
      name: adminEmployee.name,
      password: form.adminPassword.trim() || undefined,
      employeeId: adminEmployee.id,
      companyId: created.id,
      portalCode: createdPortalCode,
      companyName: created.name,
      roleId: adminRole.id,
      roleName: adminRole.name,
      isActive: true,
      portal: 'super_admin',
    });

    if (!reg.ok) {
      setDownloadError(
        reg.error ||
          'Company was created, but registering its login credentials on the server failed. Use "Set Password" on the company row to sync.'
      );
    }

    setLastProvisioned({
      id: created.id,
      portalCode: createdPortalCode,
      name: created.name,
      email: created.email,
    });
    setNotice(
      `Tenant "${created.name}" provisioned (User limit: ${created.maxUsers}, AI Package: ${
        created.aiPackageSubscription ? 'Enabled' : 'Disabled'
      }${created.accountExpiryDate ? `, Expiry: ${created.accountExpiryDate}` : ''}). ${
        form.adminPassword.trim()
          ? 'Admin login password saved on server.'
          : 'Admin can choose a password on first sign-in or you can click Set Password below.'
      }`
    );
    setModalOpen(false);
    setForm({
      name: '',
      email: '',
      adminPassword: '',
      phone: '',
      whatsappPhone: '',
      address: '',
      gstNumber: '',
      marketplaceOptIn: true,
      marketplaceTier: 'standard',
      rankOrder: state.companies.length + 2,
      aiPackageSubscription: true,
      accountExpiryDate: '',
      autoManageByExpiry: true,
      maxUsers: 10,
    });
  };

  const handleSaveCompanyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModal) return;
    const pwd = newAdminPassword.trim();
    if (pwd.length < 6) {
      setDownloadError('Password must be at least 6 characters.');
      return;
    }
    setSavingPassword(true);
    setDownloadError(null);
    const reg = await registerStaffCredential({
      email: passwordModal.email,
      name: passwordModal.name,
      password: pwd,
      employeeId: passwordModal.employeeId,
      companyId: passwordModal.companyId,
      portalCode: passwordModal.portalCode,
      companyName: passwordModal.companyName,
      roleId: passwordModal.roleId,
      roleName: passwordModal.roleName,
      portal: 'super_admin',
    });
    setSavingPassword(false);
    if (!reg.ok) {
      setDownloadError(reg.error || 'Could not save password on server.');
      return;
    }
    setNotice(
      `Login password updated for ${passwordModal.companyName} (${passwordModal.email}). They can now sign in at ${buildAgencyLoginPath(passwordModal.portalCode)}.`
    );
    setPasswordModal(null);
    setNewAdminPassword('');
    setTimeout(() => setNotice(null), 8000);
  };

  const totalPackages = state.packages.length;
  const publicPackages = state.packages.filter((p) => {
    const comp = state.companies.find((c) => c.id === p.companyId);
    return comp?.status === 'active' && comp.marketplaceOptIn && p.isPublic;
  }).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">
            Tenant Companies & Marketplace Governance
          </h1>
          <p className="text-xs text-slate-ink mt-1 max-w-2xl">
            Provision agency tenants, issue initial Agency Admin logins, suspend or reactivate accounts, and govern Marketplace Tier (`premium` &gt; `featured` &gt; `standard`) and Rank Order sorting.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadBundle}
            disabled={downloadingBundle}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-ink hover:bg-ink/90 disabled:opacity-50 text-white text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            {downloadingBundle ? 'Building Package...' : 'Download Server Package (.zip)'}
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            Provision New Company
          </button>
        </div>
      </div>

      {downloadError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {downloadError}
        </div>
      )}

      {/* Platform KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Tenant Agencies</div>
          <div className="font-mono text-2xl font-bold text-ink tabular-nums mt-1">
            {state.companies.length}
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">AI Package Active</div>
          <div className="font-mono text-2xl font-bold text-marigold-deep tabular-nums mt-1">
            {
              state.companies.filter(
                (c) => (c.aiPackageSubscription ?? true) && evaluateTenantAccess(c).effectiveStatus === 'active'
              ).length
            }{' '}
            / {state.companies.length}
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Marketplace Opt-In</div>
          <div className="font-mono text-2xl font-bold text-pine tabular-nums mt-1">
            {
              state.companies.filter(
                (c) => c.marketplaceOptIn && evaluateTenantAccess(c).effectiveStatus === 'active'
              ).length
            }
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Public Packages</div>
          <div className="font-mono text-2xl font-bold text-ink tabular-nums mt-1">
            {publicPackages} / {totalPackages}
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Marketplace Requests</div>
          <div className="font-mono text-2xl font-bold text-marigold-deep tabular-nums mt-1">
            {state.bookingRequests.length}
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-pine/10 border border-pine/25 text-xs text-pine space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setLastProvisioned(null);
              }}
              className="p-1 rounded hover:bg-pine/10"
              aria-label="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {lastProvisioned && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1 text-ink">
              <div className="bg-white border border-pine/20 rounded-lg p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-slate-ink font-semibold">
                    Agent Login URL ({lastProvisioned.email})
                  </div>
                  <div className="font-mono text-[11px] truncate">
                    {origin}
                    {buildAgencyLoginPath(lastProvisioned.portalCode)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `new-login-${lastProvisioned.id}`,
                      `${origin}${buildAgencyLoginPath(lastProvisioned.portalCode)}`
                    )
                  }
                  className="px-2.5 py-1 rounded-md border border-ink/15 hover:bg-paper text-[11px] font-medium shrink-0 inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  {copiedKey === `new-login-${lastProvisioned.id}` ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="bg-white border border-pine/20 rounded-lg p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-slate-ink font-semibold">
                    Client Website Enquiry Form URL
                  </div>
                  <div className="font-mono text-[11px] truncate">
                    {origin}
                    {buildAgencyEnquiryPath(lastProvisioned.portalCode)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `new-enq-${lastProvisioned.id}`,
                      `${origin}${buildAgencyEnquiryPath(lastProvisioned.portalCode)}`
                    )
                  }
                  className="px-2.5 py-1 rounded-md border border-ink/15 hover:bg-paper text-[11px] font-medium shrink-0 inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  {copiedKey === `new-enq-${lastProvisioned.id}` ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-white border border-ink/12 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1160px] text-xs">
          <thead>
            <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
              <th className="py-3 px-4 font-semibold">Tenant Company &amp; Shareable URLs</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold">AI Package Sub</th>
              <th className="py-3 px-4 font-semibold">Account Expiry &amp; Auto Toggle</th>
              <th className="py-3 px-4 font-semibold">User Limit</th>
              <th className="py-3 px-4 font-semibold">Marketplace</th>
              <th className="py-3 px-4 font-semibold text-right">Account Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/8">
            {state.companies.map((comp) => {
              const pkgCount = state.packages.filter((p) => p.companyId === comp.id).length;
              const activeStaffCount = state.employees.filter(
                (e) => e.companyId === comp.id && e.isActive
              ).length;
              const totalStaffCount = state.employees.filter((e) => e.companyId === comp.id).length;
              const portalCode = getCompanyPortalCode(comp);
              const loginPath = buildAgencyLoginPath(portalCode);
              const enquiryPath = buildAgencyEnquiryPath(portalCode);
              const loginUrl = `${origin}${loginPath}`;
              const enquiryUrl = `${origin}${enquiryPath}`;
              const aiEnabled = comp.aiPackageSubscription ?? DEFAULT_TENANT_POLICY.aiPackageSubscription;
              const expiryDate = comp.accountExpiryDate ?? '';
              const autoManage = comp.autoManageByExpiry ?? DEFAULT_TENANT_POLICY.autoManageByExpiry;
              const maxUsers = comp.maxUsers ?? DEFAULT_TENANT_POLICY.maxUsers;
              const access = evaluateTenantAccess({
                status: comp.status,
                accountExpiryDate: expiryDate,
                autoManageByExpiry: autoManage,
              });
              const isAtUserLimit = activeStaffCount >= maxUsers;

              return (
                <tr key={comp.id} className="hover:bg-paper/40 align-top">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-ink">
                      #{comp.id} · {comp.name}
                    </div>
                    <div className="text-[11px] text-slate-ink font-mono mt-0.5">
                      {comp.email} · {totalStaffCount} staff · {pkgCount} packages
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => copyText(`login-${comp.id}`, loginUrl)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-ink/15 bg-paper/60 hover:bg-paper text-[11px] font-mono text-ink"
                        title={loginUrl}
                      >
                        <Copy className="w-3 h-3 text-marigold-deep" />
                        {copiedKey === `login-${comp.id}` ? 'Copied Login' : `Login: ${loginPath}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(`enq-${comp.id}`, enquiryUrl)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-ink/15 bg-paper/60 hover:bg-paper text-[11px] font-mono text-ink"
                        title={enquiryUrl}
                      >
                        <Copy className="w-3 h-3 text-pine" />
                        {copiedKey === `enq-${comp.id}` ? 'Copied Enquiry' : `Enquiry`}
                      </button>
                    </div>
                  </td>

                  {/* Effective Status */}
                  <td className="py-3.5 px-4">
                    <div
                      className={`font-semibold ${
                        access.effectiveStatus === 'active' ? 'text-pine' : 'text-red-700'
                      }`}
                    >
                      {access.reason === 'expired_auto_disabled'
                        ? 'Auto-Disabled'
                        : access.effectiveStatus === 'active'
                        ? 'Active'
                        : 'Suspended'}
                    </div>
                    <div className="text-[11px] text-slate-ink mt-0.5">
                      {access.reason === 'expired_auto_disabled'
                        ? 'Expired'
                        : access.daysRemaining !== null && access.daysRemaining >= 0
                        ? `${access.daysRemaining}d remaining`
                        : access.daysRemaining !== null && access.daysRemaining < 0
                        ? `Expired ${Math.abs(access.daysRemaining)}d ago`
                        : 'No expiry set'}
                    </div>
                  </td>

                  {/* AI Package Subscription Toggle */}
                  <td className="py-3.5 px-4">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={aiEnabled}
                        onChange={(e) => {
                          const enabled = e.target.checked;
                          void handleUpdateCompanyPolicy(
                            comp,
                            { aiPackageSubscription: enabled },
                            `AI Package Creation ${enabled ? 'enabled' : 'disabled'} for ${comp.name}.`
                          );
                        }}
                        className="rounded border-ink/30 text-marigold focus:ring-marigold"
                      />
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          aiEnabled ? 'text-pine' : 'text-slate-ink'
                        }`}
                      >
                        <Sparkles className="w-3 h-3 text-marigold-deep" />
                        {aiEnabled ? 'AI Active' : 'AI Off'}
                      </span>
                    </label>
                    <div className="text-[10px] text-slate-ink mt-1">
                      Package builder AI access
                    </div>
                  </td>

                  {/* Expiry Date & Auto Enable/Disable */}
                  <td className="py-3.5 px-4 space-y-1.5">
                    <div className="flex items-center gap-1">
                      <input
                        type="date"
                        value={expiryDate}
                        onChange={(e) => {
                          const nextDate = e.target.value;
                          void handleUpdateCompanyPolicy(
                            comp,
                            { accountExpiryDate: nextDate },
                            nextDate
                              ? `Expiry date for ${comp.name} set to ${nextDate}${
                                  autoManage ? ' (auto enable/disable active).' : '.'
                                }`
                              : `Expiry date cleared for ${comp.name}.`
                          );
                        }}
                        className="px-2 py-1 font-mono text-[11px] bg-white border border-ink/20 rounded-lg"
                        aria-label={`Expiry date for ${comp.name}`}
                      />
                      {expiryDate && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateCompanyPolicy(
                              comp,
                              { accountExpiryDate: '', status: 'active' },
                              `Expiry date removed for ${comp.name}.`
                            )
                          }
                          className="p-1 rounded border border-ink/15 text-slate-ink hover:text-ink hover:bg-paper"
                          title="Clear expiry date"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-ink">
                      <input
                        type="checkbox"
                        checked={autoManage}
                        onChange={(e) => {
                          const nextAuto = e.target.checked;
                          void handleUpdateCompanyPolicy(
                            comp,
                            { autoManageByExpiry: nextAuto },
                            `Auto enable/disable on expiry ${
                              nextAuto ? 'enabled' : 'disabled'
                            } for ${comp.name}.`
                          );
                        }}
                        className="rounded border-ink/30 text-marigold focus:ring-marigold"
                      />
                      <span>Auto enable/disable</span>
                    </label>
                  </td>

                  {/* User Limit Control */}
                  <td className="py-3.5 px-4 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={maxUsers}
                        onChange={(e) => {
                          const nextLimit = sanitizeMaxUsers(e.target.value, maxUsers);
                          void handleUpdateCompanyPolicy(comp, { maxUsers: nextLimit });
                        }}
                        className="w-16 px-2 py-1 font-mono bg-white border border-ink/20 rounded-lg tabular-nums"
                        aria-label={`Max users for ${comp.name}`}
                      />
                      <span className="text-[11px] text-slate-ink">max</span>
                    </div>
                    <div
                      className={`font-mono text-[11px] tabular-nums inline-flex items-center gap-1 ${
                        isAtUserLimit ? 'text-red-700 font-semibold' : 'text-slate-ink'
                      }`}
                    >
                      <Users className="w-3 h-3" />
                      {activeStaffCount} / {maxUsers} active
                    </div>
                  </td>

                  {/* Marketplace Controls (Compact) */}
                  <td className="py-3.5 px-4 space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={comp.marketplaceOptIn}
                        onChange={(e) =>
                          updateCompanySettings(comp.id, { marketplaceOptIn: e.target.checked })
                        }
                        className="rounded border-ink/30 text-marigold focus:ring-marigold"
                      />
                      <span
                        className={comp.marketplaceOptIn ? 'text-pine font-medium' : 'text-slate-ink'}
                      >
                        {comp.marketplaceOptIn ? 'Opted In' : 'Private'}
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={comp.marketplaceTier}
                        onChange={(e) =>
                          updateCompanySettings(comp.id, {
                            marketplaceTier: e.target.value as MarketplaceTier,
                          })
                        }
                        className="px-2 py-1 bg-white border border-ink/20 rounded-lg capitalize text-[11px]"
                      >
                        <option value="premium">Premium</option>
                        <option value="featured">Featured</option>
                        <option value="standard">Standard</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={comp.rankOrder}
                        onChange={(e) =>
                          updateCompanySettings(comp.id, {
                            rankOrder: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        title="Marketplace Rank Order"
                        className="w-12 px-1.5 py-1 font-mono bg-white border border-ink/20 rounded-lg text-[11px]"
                      />
                    </div>
                  </td>

                  {/* Account Controls */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex flex-col sm:flex-row items-end sm:items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const adminEmp =
                            state.employees.find(
                              (e) =>
                                e.companyId === comp.id &&
                                e.email.toLowerCase() === comp.email.toLowerCase()
                            ) ?? state.employees.find((e) => e.companyId === comp.id);
                          const adminRole = state.roles.find(
                            (r) =>
                              r.id === adminEmp?.roleId ||
                              (r.companyId === comp.id && r.name === 'Agency Admin')
                          );
                          setDownloadError(null);
                          setNewAdminPassword('');
                          setPasswordModal({
                            companyId: comp.id,
                            portalCode,
                            companyName: comp.name,
                            email: adminEmp?.email ?? comp.email,
                            name: adminEmp?.name ?? `${comp.name} Admin`,
                            employeeId: adminEmp?.id ?? state.employees.length + 1,
                            roleId: adminRole?.id ?? 1,
                            roleName: adminRole?.name ?? 'Agency Admin',
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-ink/20 bg-paper/60 hover:bg-paper text-ink font-medium whitespace-nowrap"
                      >
                        <KeyRound className="w-3 h-3 text-marigold-deep" />
                        Set Password
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus =
                            access.effectiveStatus === 'active' ? 'suspended' : 'active';
                          // Manual toggle overrides auto-expiry lock so Super Admin always stays in control
                          void handleUpdateCompanyPolicy(
                            comp,
                            {
                              status: nextStatus,
                              ...(autoManage && expiryDate ? { autoManageByExpiry: false } : {}),
                            },
                            `${comp.name} ${
                              nextStatus === 'active' ? 'reactivated' : 'suspended'
                            }${autoManage && expiryDate ? ' (switched to manual override).' : '.'}`
                          );
                        }}
                        className={`px-3 py-1.5 rounded-lg border font-medium whitespace-nowrap ${
                          access.effectiveStatus === 'active'
                            ? 'border-red-200 text-red-700 hover:bg-red-50'
                            : 'border-pine/30 text-pine hover:bg-pine/10'
                        }`}
                      >
                        {access.effectiveStatus === 'active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Database Backup & Restore Card */}
      <div className="bg-white border border-ink/12 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
            <Database className="w-4 h-4 text-pine" />
            Database Backup &amp; Restore (MySQL <span className="font-mono">.sql</span> · JSON Snapshot)
          </div>
          <p className="text-xs text-slate-ink leading-relaxed">
            Export the complete multi-tenant database ({state.companies.length} companies,{' '}
            {state.leads.length} leads, {state.customers.length} customers, {state.packages.length}{' '}
            packages, {state.bookings.length} bookings, {state.bills.length} bills) as a ready-to-import
            MySQL/MariaDB <span className="font-mono">.sql</span> dump for Hostinger phpMyAdmin, or as a
            portable <span className="font-mono">.json</span> backup that can be restored here. Password
            hashes and API secrets are excluded automatically.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadSqlBackup}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-pine hover:bg-pine/90 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Download MySQL (.sql)
          </button>
          <button
            type="button"
            onClick={handleDownloadJsonBackup}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-ink/20 bg-paper hover:bg-paper-warm text-ink text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5 text-marigold-deep" />
            Download JSON
          </button>
          <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-ink/20 bg-white hover:bg-paper text-ink text-xs font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-slate-ink" />
            Restore JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleRestoreJsonBackup}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Module-Wise Training & Workflow Manual Card */}
      <div className="bg-white border border-ink/12 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
            <BookOpen className="w-4 h-4 text-marigold-deep" />
            Module-Wise Workflow &amp; Staff Training Manual (16 Modules · SOPs · Exercises)
          </div>
          <p className="text-xs text-slate-ink leading-relaxed">
            Download the complete training guide covering every module, role permission matrix, room/booking/EMI calculation formulas, hands-on trainer exercises, a 4-session curriculum, and daily desk SOP checklists—available as an editable Word document (<span className="font-mono">.doc</span>) or Markdown (<span className="font-mono">.md</span>).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              downloadTrainingGuideWordDoc();
              setNotice('Training manual downloaded as Word document (Assist-CRM-Training-Workflow-Guide.doc).');
              setTimeout(() => setNotice(null), 6000);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Download Word (.doc)
          </button>
          <button
            type="button"
            onClick={() => {
              downloadTrainingGuideMarkdown();
              setNotice('Training manual downloaded as Markdown (Assist-CRM-Training-Workflow-Guide.md).');
              setTimeout(() => setNotice(null), 6000);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-ink/20 bg-paper hover:bg-paper-warm text-ink text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5 text-slate-ink" />
            Download Markdown (.md)
          </button>
        </div>
      </div>

      {/* Self-Hosting Deployment Package Card */}
      <div className="bg-white border border-ink/12 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
            <Server className="w-4 h-4 text-marigold-deep" />
            Self-Hosting Server Bundle (Hostinger · VPS · Docker · cPanel Node.js)
          </div>
          <p className="text-xs text-slate-ink leading-relaxed">
            Downloads a clean, secret-free archive containing the full React/Vite source, Express API server, pre-built production bundle (<span className="font-mono">dist/</span>), MySQL schema (<span className="font-mono">database/schema.sql</span>), <span className="font-mono">Dockerfile</span>, <span className="font-mono">docker-compose.yml</span>, PM2 <span className="font-mono">ecosystem.config.cjs</span>, <span className="font-mono">nginx.conf.example</span>, <span className="font-mono">.env.example</span>, and step-by-step <span className="font-mono">DEPLOYMENT.md</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadBundle}
          disabled={downloadingBundle}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-ink/20 bg-paper hover:bg-paper-warm text-ink text-xs font-semibold shrink-0 disabled:opacity-50"
        >
          <Download className="w-4 h-4 text-marigold-deep" />
          {downloadingBundle ? 'Preparing ZIP...' : 'Download .zip Archive'}
        </button>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-lg shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                Provision Tenant Company & Admin Login
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Agency Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Initial Admin Email *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-ink mb-1">
                    Initial Agency Admin Password (optional — leave blank for first-login setup)
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={form.adminPassword}
                    onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">WhatsApp Digits</label>
                  <input
                    type="text"
                    value={form.whatsappPhone}
                    onChange={(e) => setForm({ ...form, whatsappPhone: e.target.value })}
                    placeholder="9198..."
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Marketplace Tier</label>
                  <select
                    value={form.marketplaceTier}
                    onChange={(e) =>
                      setForm({ ...form, marketplaceTier: e.target.value as MarketplaceTier })
                    }
                    className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                  >
                    <option value="standard">Standard</option>
                    <option value="featured">Featured</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Rank Order</label>
                  <input
                    type="number"
                    min={1}
                    value={form.rankOrder}
                    onChange={(e) => setForm({ ...form, rankOrder: Number(e.target.value) })}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>

              {/* Subscription, Expiry & User Limit Controls */}
              <div className="p-3.5 rounded-xl bg-paper/70 border border-ink/12 space-y-3">
                <div className="font-semibold text-ink inline-flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-marigold-deep" />
                  Subscription, Expiry &amp; User Limit Controls
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-ink mb-1">
                      Account Expiry Date (optional)
                    </label>
                    <input
                      type="date"
                      value={form.accountExpiryDate}
                      onChange={(e) => setForm({ ...form, accountExpiryDate: e.target.value })}
                      className="w-full px-3 py-2 font-mono bg-white border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-ink mb-1">
                      Max Active Users Limit *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={form.maxUsers}
                      onChange={(e) =>
                        setForm({ ...form, maxUsers: sanitizeMaxUsers(e.target.value, 10) })
                      }
                      className="w-full px-3 py-2 font-mono bg-white border border-ink/20 rounded-lg"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.aiPackageSubscription}
                      onChange={(e) =>
                        setForm({ ...form, aiPackageSubscription: e.target.checked })
                      }
                      className="rounded border-ink/30 text-marigold"
                    />
                    <span className="font-medium text-ink">
                      Enable AI Package Creation Subscription
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.autoManageByExpiry}
                      onChange={(e) =>
                        setForm({ ...form, autoManageByExpiry: e.target.checked })
                      }
                      className="rounded border-ink/30 text-marigold"
                    />
                    <span className="font-medium text-ink">
                      Auto enable/disable by expiry date
                    </span>
                  </label>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.marketplaceOptIn}
                  onChange={(e) => setForm({ ...form, marketplaceOptIn: e.target.checked })}
                  className="rounded border-ink/30 text-marigold"
                />
                <span className="font-medium text-ink">Opt into Public Marketplace immediately</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Provision Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {passwordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-md shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                Set Agency Admin Password
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModal(null)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCompanyPassword} className="p-5 space-y-3.5 text-xs">
              <div className="p-3 rounded-lg bg-paper border border-ink/10 space-y-0.5">
                <div className="font-semibold text-ink">
                  #{passwordModal.companyId} · {passwordModal.companyName}
                </div>
                <div className="font-mono text-slate-ink">{passwordModal.email}</div>
                <div className="font-mono text-[11px] text-pine break-all">
                  Login URL: {origin}
                  {buildAgencyLoginPath(passwordModal.portalCode)}
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">
                  New Password (min 6 characters) *
                </label>
                <input
                  required
                  type="text"
                  minLength={6}
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Enter login password for this agency admin"
                  className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModal(null)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep disabled:opacity-50 text-white font-semibold"
                >
                  {savingPassword ? 'Saving...' : 'Save Login Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
