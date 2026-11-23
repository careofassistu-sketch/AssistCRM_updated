import React, { createContext, useContext, useState } from 'react';
import { ArtworkVariant } from '../types/crm';

export interface AgencySessionUser {
  scope: 'agency';
  email: string;
  name: string;
  employeeId: number;
  companyId: number;
  roleId: number;
  roleName: string;
  companyName: string;
}

export interface SuperAdminSessionUser {
  scope: 'super_admin';
  email: string;
  name: string;
}

export interface AgencyDirectoryAccount {
  employeeId: number;
  companyId: number;
  companyName: string;
  name: string;
  email: string;
  roleId: number;
  roleName: string;
  passwordSet: boolean;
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

  fetchAgencyAccounts: () => Promise<{
    accounts: AgencyDirectoryAccount[];
    envDefaultConfigured: boolean;
  }>;
  loginAgency: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; needsClaim?: boolean; user?: AgencySessionUser }>;
  claimAgencyPassword: (
    email: string,
    password: string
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
    companyName: string;
    roleId: number;
    roleName: string;
    portal: 'agency' | 'super_admin';
  }) => Promise<{ ok: boolean; error?: string }>;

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

  const fetchAgencyAccounts = async () => {
    const res = await fetch('/api/auth/agency/accounts');
    if (!res.ok) throw new Error('Unable to load agency directory.');
    return (await res.json()) as {
      accounts: AgencyDirectoryAccount[];
      envDefaultConfigured: boolean;
    };
  };

  const loginAgency: AuthContextValue['loginAgency'] = async (email, password) => {
    try {
      const res = await fetch('/api/auth/agency/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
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

  const claimAgencyPassword: AuthContextValue['claimAgencyPassword'] = async (email, password) => {
    try {
      const res = await fetch('/api/auth/agency/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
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
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Failed to register staff.' };
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to register staff on server.' };
    }
  };

  const generatePackageWithAI: AuthContextValue['generatePackageWithAI'] = async (input) => {
    if (!agencyToken) {
      return { ok: false, error: 'Please sign in to your Agency CRM account first.' };
    }
    try {
      const res = await fetch('/api/ai/generate-package', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${agencyToken}`,
        },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'AI generation failed.' };
      }
      return {
        ok: true,
        provider: data.provider,
        model: data.model,
        draft: data.draft as AiPackageDraft,
      };
    } catch {
      return { ok: false, error: 'Network error contacting AI package generator.' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        agencyToken,
        agencyUser,
        superAdminToken,
        superAdminUser,
        fetchAgencyAccounts,
        loginAgency,
        claimAgencyPassword,
        logoutAgency,
        fetchSuperAdminStatus,
        setupSuperAdmin,
        loginSuperAdmin,
        logoutSuperAdmin,
        registerStaffCredential,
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
