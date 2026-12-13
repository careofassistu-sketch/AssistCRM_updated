export interface TenantAccountPolicy {
  status: 'active' | 'suspended';
  aiPackageSubscription: boolean;
  accountExpiryDate: string; // '' (no expiry) or 'YYYY-MM-DD'
  autoManageByExpiry: boolean;
  maxUsers: number;
}

export interface EvaluatedTenantAccess {
  effectiveStatus: 'active' | 'suspended';
  isExpired: boolean;
  daysRemaining: number | null;
  reason: 'active' | 'auto_enabled' | 'expired_auto_disabled' | 'manual_suspended';
}

export const DEFAULT_TENANT_POLICY: TenantAccountPolicy = {
  status: 'active',
  aiPackageSubscription: true,
  accountExpiryDate: '',
  autoManageByExpiry: true,
  maxUsers: 10,
};

export function sanitizeExpiryDate(raw: unknown): string {
  const val = String(raw ?? '').trim();
  if (!val) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const parsed = new Date(`${val}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === val) {
      return val;
    }
  }
  return '';
}

export function sanitizeMaxUsers(raw: unknown, fallback = DEFAULT_TENANT_POLICY.maxUsers): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(500, Math.round(parsed)));
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Evaluates whether a tenant agency account is effectively active or suspended,
 * honoring the expiry date and auto enable/disable option.
 */
export function evaluateTenantAccess(
  input: {
    status?: 'active' | 'suspended';
    accountExpiryDate?: string;
    autoManageByExpiry?: boolean;
  },
  todayIso: string = getTodayIsoDate()
): EvaluatedTenantAccess {
  const baseStatus: 'active' | 'suspended' =
    input.status === 'suspended' ? 'suspended' : 'active';
  const expiry = sanitizeExpiryDate(input.accountExpiryDate);
  const autoManage = input.autoManageByExpiry !== false;

  let daysRemaining: number | null = null;
  let isExpired = false;

  if (expiry) {
    const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
    const expiryMs = Date.parse(`${expiry}T00:00:00Z`);
    daysRemaining = Math.round((expiryMs - todayMs) / 86400000);
    isExpired = todayIso > expiry;
  }

  if (autoManage && expiry) {
    if (isExpired) {
      return {
        effectiveStatus: 'suspended',
        isExpired: true,
        daysRemaining,
        reason: 'expired_auto_disabled',
      };
    }
    return {
      effectiveStatus: 'active',
      isExpired: false,
      daysRemaining,
      reason: 'auto_enabled',
    };
  }

  if (baseStatus === 'suspended') {
    return {
      effectiveStatus: 'suspended',
      isExpired,
      daysRemaining,
      reason: 'manual_suspended',
    };
  }

  return {
    effectiveStatus: 'active',
    isExpired,
    daysRemaining,
    reason: 'active',
  };
}
