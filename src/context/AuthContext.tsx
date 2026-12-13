import React, { createContext, useContext, useState } from 'react';
import { ArtworkVariant } from '../types/crm';

export interface AgencySessionUser {
  scope: 'agency';
  email: string;
  name: string;
  employeeId: number;
  companyId: number;
  portalCode?: string;
  roleId: number;
  roleName: string;
  companyName: string;
}

export interface SuperAdminSessionUser {
  scope: 'super_admin';
  email: string;
  name: string;
}

export interface TenantPublicInfo {
  portalCode: string;
  companyName: string;
}

export interface TenantPolicyRecord {
  companyId: number;
  companyName?: string;
  portalCode?: string;
  status: 'active' | 'suspended';
  effectiveStatus: 'active' | 'suspended';
  aiPackageSubscription: boolean;
  accountExpiryDate: string;
  autoManageByExpiry: boolean;
  isExpired: boolean;
  daysRemaining: number | null;
  accessReason?: 'active' | 'auto_enabled' | 'expired_auto_disabled' | 'manual_suspended';
  maxUsers: number;
  activeStaffCount: number;
}

export interface AiPackageDraft {
  name: string;
  destination: string;
  durationDays: number;
  durationNights: number;
  summary: string;
  artwork: ArtworkVariant;
  publicPriceAdult: number;
  publicPriceChild: number;
  inclusions: string;
  exclusions: string;
  terms: string;
  paymentPolicy: string;
  templateName: string;
  templateSummary: string;
  days: { dayNumber: number; title: string; description: string }[];
}

interface AuthContextValue {
  // Tokens held strictly in React memory (never localStorage/sessionStorage)
  agencyToken: string | null;
  agencyUser: AgencySessionUser | null;
  superAdminToken: string | null;
  superAdminUser: SuperAdminSessionUser | null;

  fetchTenantInfo: (query: { portalCode?: string; companyId?: number }) => Promise<TenantPublicInfo | null>;
  loginAgency: (
    email: string,
    password: string,
    portalCode?: string
  ) => Promise<{ ok: boolean; error?: string; needsClaim?: boolean; user?: AgencySessionUser }>;
  claimAgencyPassword: (
    email: string,
    password: string,
    portalCode?: string
  ) => Promise<{ ok: boolean; error?: string; user?: AgencySessionUser }>;
  logoutAgency: () => Promise<void>;

  fetchSuperAdminStatus: () => Promise<{
    needsSetup: boolean;
    envConfigured: boolean;
    suggestedEmail: string;
  }>;
  setupSuperAdmin: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginSuperAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutSuperAdmin: () => Promise<void>;

  registerStaffCredential: (input: {
    email: string;
    name: string;
    password?: string;
    employeeId: number;
    companyId: number;
    portalCode?: string;
    companyName: string;
    roleId: number;
    roleName: string;
    isActive?: boolean;
    portal: 'agency' | 'super_admin';
  }) => Promise<{ ok: boolean; error?: string; code?: string }>;

  fetchTenantPolicies: () => Promise<{
    ok: boolean;
    unauthorized?: boolean;
    policies?: TenantPolicyRecord[];
    error?: string;
  }>;

  updateTenantPolicy: (
    companyId: number,
    patch: {
      companyName?: string;
      portalCode?: string;
      status?: 'active' | 'suspended';
      aiPackageSubscription?: boolean;
      accountExpiryDate?: string;
      autoManageByExpiry?: boolean;
      maxUsers?: number;
    }
  ) => Promise<{
    ok: boolean;
    unauthorized?: boolean;
    policy?: TenantPolicyRecord;
    error?: string;
  }>;

  fetchAgencyAccountPolicy: () => Promise<{
    ok: boolean;
    accountDisabled?: boolean;
    policy?: TenantPolicyRecord;
    error?: string;
  }>;

  generatePackageWithAI: (input: {
    prompt: string;
    destination?: string;
    durationDays?: number;
    hotelNames?: string[];
    vehicleNames?: string[];
  }) => Promise<{
    ok: boolean;
    provider?: string;
    model?: string;
    draft?: AiPackageDraft;
    error?: string;
  }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [agencyToken, setAgencyToken] = useState<string | null>(null);
  const [agencyUser, setAgencyUser] = useState<AgencySessionUser | null>(null);
  const [superAdminToken, setSuperAdminToken] = useState<string | null>(null);
  const [superAdminUser, setSuperAdminUser] = useState<SuperAdminSessionUser | null>(null);

  const fetchTenantInfo = async (query: {
    portalCode?: string;
    companyId?: number;
  }): Promise<TenantPublicInfo | null> => {
    try {
      const qs = query.portalCode
        ? `portal=${encodeURIComponent(query.portalCode)}`
        : query.companyId
        ? `company=${encodeURIComponent(String(query.companyId))}`
        : '';
      if (!qs) return null;
      const res = await fetch(`/api/auth/agency/tenant?${qs}`);
      if (!res.ok) return null;
      return (await res.json()) as TenantPublicInfo;
    } catch {
      return null;
    }
  };

  const loginAgency: AuthContextValue['loginAgency'] = async (email, password, portalCode) => {
    try {
      const res = await fetch('/api/auth/agency/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, portalCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Login failed.', needsClaim: Boolean(data.needsClaim) };
      }
      // Clear any super admin session to enforce strict role isolation
      setSuperAdminToken(null);
      setSuperAdminUser(null);
      setAgencyToken(data.token);
      setAgencyUser(data.user);
      return { ok: true, user: data.user };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  };

  const claimAgencyPassword: AuthContextValue['claimAgencyPassword'] = async (
    email,
    password,
    portalCode
  ) => {
    try {
      const res = await fetch('/api/auth/agency/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, portalCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Unable to set password.' };
      }
      setSuperAdminToken(null);
      setSuperAdminUser(null);
      setAgencyToken(data.token);
      setAgencyUser(data.user);
      return { ok: true, user: data.user };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  };

  const logoutAgency = async () => {
    if (agencyToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${agencyToken}` },
        });
      } catch {
        // Ignore network failure on logout
      }
    }
    setAgencyToken(null);
    setAgencyUser(null);
  };

  const fetchSuperAdminStatus = async () => {
    const res = await fetch('/api/auth/super-admin/status');
    if (!res.ok) throw new Error('Unable to check Super Admin status.');
    return (await res.json()) as {
      needsSetup: boolean;
      envConfigured: boolean;
      suggestedEmail: string;
    };
  };

  const setupSuperAdmin: AuthContextValue['setupSuperAdmin'] = async (name, email, password) => {
    try {
      const res = await fetch('/api/auth/super-admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Setup failed.' };
      }
      setAgencyToken(null);
      setAgencyUser(null);
      setSuperAdminToken(data.token);
      setSuperAdminUser(data.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  };

  const loginSuperAdmin: AuthContextValue['loginSuperAdmin'] = async (email, password) => {
    try {
      const res = await fetch('/api/auth/super-admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Invalid Super Admin credentials.' };
      }
      setAgencyToken(null);
      setAgencyUser(null);
      setSuperAdminToken(data.token);
      setSuperAdminUser(data.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  };

  const logoutSuperAdmin = async () => {
    if (superAdminToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${superAdminToken}` },
        });
      } catch {
        // Ignore network failure on logout
      }
    }
    setSuperAdminToken(null);
    setSuperAdminUser(null);
  };

  const registerStaffCredential: AuthContextValue['registerStaffCredential'] = async (input) => {
    const token = input.portal === 'super_admin' ? superAdminToken : agencyToken;
    if (!token) return { ok: false, error: 'Not authenticated.' };
    try {
      const res = await fetch('/api/auth/agency/register-staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      if (!res.ok) return { ok: false, error: data.error || 'Failed to register staff.', code: data.code };
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to register staff on server.' };
    }
  };

  const fetchTenantPolicies: AuthContextValue['fetchTenantPolicies'] = async () => {
    if (!superAdminToken) return { ok: false, unauthorized: true, error: 'Not authenticated.' };
    try {
      const res = await fetch('/api/super-admin/tenants/policies', {
        headers: { Authorization: `Bearer ${superAdminToken}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        policies?: TenantPolicyRecord[];
        error?: string;
      };
      if (res.status === 401) {
        return { ok: false, unauthorized: true, error: data.error || 'Session expired.' };
      }
      if (!res.ok || !data.policies) {
        return { ok: false, error: data.error || 'Unable to load tenant policies.' };
      }
      return { ok: true, policies: data.policies };
    } catch {
      return { ok: false, error: 'Network error while loading tenant policies.' };
    }
  };

  const updateTenantPolicy: AuthContextValue['updateTenantPolicy'] = async (companyId, patch) => {
    if (!superAdminToken) return { ok: false, unauthorized: true, error: 'Not authenticated.' };
    try {
      const res = await fetch(`/api/super-admin/tenants/${encodeURIComponent(String(companyId))}/policy`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        policy?: TenantPolicyRecord;
        error?: string;
      };
      if (res.status === 401) {
        return { ok: false, unauthorized: true, error: data.error || 'Session expired.' };
      }
      if (!res.ok || !data.policy) {
        return { ok: false, error: data.error || 'Unable to save tenant policy.' };
      }
      return { ok: true, policy: data.policy };
    } catch {
      return { ok: false, error: 'Network error while saving tenant policy.' };
    }
  };

  const fetchAgencyAccountPolicy: AuthContextValue['fetchAgencyAccountPolicy'] = async () => {
    if (!agencyToken) return { ok: false, error: 'Not authenticated.' };
    try {
      const res = await fetch('/api/agency/account-policy', {
        headers: { Authorization: `Bearer ${agencyToken}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        accountDisabled?: boolean;
        policy?: TenantPolicyRecord;
        error?: string;
      };
      if (res.status === 403 && data.accountDisabled) {
        return { ok: false, accountDisabled: true, error: data.error || 'Account disabled.' };
      }
      if (!res.ok || !data.policy) {
        return { ok: false, error: data.error || 'Unable to load agency account policy.' };
      }
      return { ok: true, policy: data.policy };
    } catch {
      return { ok: false, error: 'Network error while checking agency policy.' };
    }
  };

  const generatePackageWithAI: AuthContextValue['generatePackageWithAI'] = async (input) => {
    if (!agencyToken) {
      return { ok: false, error: 'Please sign in to your Agency CRM account first.' };
    }
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 55000);
    try {
      const res = await fetch('/api/ai/generate-package', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${agencyToken}`,
        },
        body: JSON.stringify(input),
      });
      const rawText = await res.text();
      let data: Record<string, unknown> = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          // Non-JSON response (e.g., reverse proxy 502/504/404 HTML page)
        }
      }
      if (!res.ok) {
        if (typeof data.error === 'string' && data.error.trim()) {
          return { ok: false, error: data.error };
        }
        if (res.status === 401) {
          return { ok: false, error: 'Your agency session expired. Please sign in again.' };
        }
        if (res.status === 404) {
          return {
            ok: false,
            error:
              'AI endpoint (/api/ai/generate-package) returned 404. Ensure the Node.js server (server.ts) is running.',
          };
        }
        if (res.status === 502 || res.status === 503 || res.status === 504) {
          return {
            ok: false,
            error: `AI request timed out or the server was restarting (HTTP ${res.status}). Please try again.`,
          };
        }
        return { ok: false, error: `AI generation failed (HTTP ${res.status}).` };
      }
      if (!data.draft) {
        return { ok: false, error: 'AI server returned an incomplete response. Please try again.' };
      }
      return {
        ok: true,
        provider: typeof data.provider === 'string' ? data.provider : undefined,
        model: typeof data.model === 'string' ? data.model : undefined,
        draft: data.draft as AiPackageDraft,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { ok: false, error: 'AI package generation timed out. Please try a shorter prompt or retry.' };
      }
      return {
        ok: false,
        error:
          'Unable to reach the AI package generator (/api/ai/generate-package). Verify the Node.js server is running.',
      };
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        agencyToken,
        agencyUser,
        superAdminToken,
        superAdminUser,
        fetchTenantInfo,
        loginAgency,
        claimAgencyPassword,
        logoutAgency,
        fetchSuperAdminStatus,
        setupSuperAdmin,
        loginSuperAdmin,
        logoutSuperAdmin,
        registerStaffCredential,
        fetchTenantPolicies,
        updateTenantPolicy,
        fetchAgencyAccountPolicy,
        generatePackageWithAI,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
