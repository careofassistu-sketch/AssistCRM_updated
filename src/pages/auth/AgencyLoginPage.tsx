import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, Compass, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { TenantPublicInfo, useAuth } from '../../context/AuthContext';
import { useCrm } from '../../context/CrmContext';
import {
  buildAgencyEnquiryPath,
  buildAgencyLoginPath,
  decodeCompanyPortalCode,
  getCompanyPortalCode,
  sanitizePortalCode,
} from '../../utils/tenantCode';

export const AgencyLoginPage: React.FC = () => {
  const { agencyUser, fetchTenantInfo, loginAgency, claimAgencyPassword } = useAuth();
  const { state, setActiveEmployee } = useCrm();
  const navigate = useNavigate();
  const params = useParams<{ portalCode?: string; companyId?: string }>();
  const [searchParams] = useSearchParams();

  const scopedPortalCode = sanitizePortalCode(params.portalCode ?? searchParams.get('p'));
  const rawLegacyCompany = params.companyId ?? searchParams.get('company');
  const parsedLegacyCompanyId = rawLegacyCompany ? Number(rawLegacyCompany) : undefined;
  const legacyCompanyId =
    !scopedPortalCode &&
    parsedLegacyCompanyId &&
    Number.isInteger(parsedLegacyCompanyId) &&
    parsedLegacyCompanyId > 0
      ? parsedLegacyCompanyId
      : undefined;

  const [tenant, setTenant] = useState<TenantPublicInfo | null>(null);
  const [loadingTenant, setLoadingTenant] = useState(Boolean(scopedPortalCode || legacyCompanyId));
  const [tenantNotFound, setTenantNotFound] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [claimMode, setClaimMode] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (agencyUser) {
      navigate('/crm', { replace: true });
    }
  }, [agencyUser, navigate]);

  // Redirect any legacy numeric company URL (/login?company=1 or /company/1/login) to the masked portal URL
  useEffect(() => {
    if (!legacyCompanyId) return;

    let active = true;
    setLoadingTenant(true);
    setTenantNotFound(false);

    const localMatch = state.companies.find((c) => c.id === legacyCompanyId);
    if (localMatch) {
      navigate(buildAgencyLoginPath(getCompanyPortalCode(localMatch)), { replace: true });
      return;
    }

    fetchTenantInfo({ companyId: legacyCompanyId })
      .then((info) => {
        if (!active) return;
        if (info?.portalCode) {
          navigate(buildAgencyLoginPath(info.portalCode), { replace: true });
          return;
        }
        setTenant(null);
        setTenantNotFound(true);
      })
      .finally(() => {
        if (active) setLoadingTenant(false);
      });

    return () => {
      active = false;
    };
  }, [legacyCompanyId, fetchTenantInfo, navigate, state.companies]);

  // Resolve masked portalCode into the single agency's public display name
  useEffect(() => {
    if (legacyCompanyId) return;

    if (!scopedPortalCode) {
      setTenant(null);
      setTenantNotFound(false);
      setLoadingTenant(false);
      return;
    }

    let active = true;
    setLoadingTenant(true);
    setTenantNotFound(false);

    fetchTenantInfo({ portalCode: scopedPortalCode })
      .then((info) => {
        if (!active) return;
        if (info) {
          setTenant(info);
          return;
        }
        // Fallback to local company match ONLY for this exact masked portal code
        const decodedId = decodeCompanyPortalCode(scopedPortalCode);
        const localMatch =
          state.companies.find((c) => getCompanyPortalCode(c) === scopedPortalCode) ??
          (decodedId !== null ? state.companies.find((c) => c.id === decodedId) : undefined);
        if (localMatch) {
          setTenant({
            portalCode: getCompanyPortalCode(localMatch),
            companyName: localMatch.name,
          });
        } else {
          setTenant(null);
          setTenantNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoadingTenant(false);
      });

    return () => {
      active = false;
    };
  }, [scopedPortalCode, legacyCompanyId, fetchTenantInfo, state.companies]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if ((scopedPortalCode || legacyCompanyId) && tenantNotFound) {
      setError('Invalid company login URL. Please check the link shared by your administrator.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Please enter your work email and password.');
      return;
    }

    if (claimMode) {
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
    const activePortalCode = tenant?.portalCode ?? scopedPortalCode ?? undefined;
    const result = claimMode
      ? await claimAgencyPassword(email.trim(), password, activePortalCode)
      : await loginAgency(email.trim(), password, activePortalCode);
    setSubmitting(false);

    if (!result.ok || !result.user) {
      if ('needsClaim' in result && result.needsClaim) {
        setClaimMode(true);
        setConfirmPassword('');
        setInfoMessage(
          'First-time sign-in: confirm your new password below (min 6 characters) to activate this account.'
        );
        return;
      }
      setError(result.error || 'Invalid credentials.');
      return;
    }

    setActiveEmployee(result.user.employeeId, {
      companyId: result.user.companyId,
      portalCode: result.user.portalCode,
      companyName: result.user.companyName,
      email: result.user.email,
      name: result.user.name,
      roleId: result.user.roleId,
      roleName: result.user.roleName,
    });
    navigate('/crm', { replace: true });
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col lg:flex-row">
      {/* Left Brand Editorial Panel */}
      <div className="lg:w-5/12 bg-ink text-white p-8 lg:p-12 flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/icon-192_0226c5f0.png"
            alt={tenant?.companyName ?? 'Assist CRM 4 Travellers'}
            className="w-10 h-10 rounded-xl"
          />
          <div>
            <div className="font-display text-lg font-semibold leading-tight">
              {tenant ? tenant.companyName : 'Assist CRM 4 Travellers'}
            </div>
            <div className="text-xs text-white/60">
              {tenant ? 'Dedicated Agency Portal' : 'Private Agency CRM Portal'}
            </div>
          </div>
        </div>

        <div className="my-10 space-y-4 max-w-md">
          <div className="text-xs uppercase tracking-wider text-marigold font-semibold">
            {tenant ? 'Dedicated Agency Login' : 'Role-Scoped Agency Workspace'}
          </div>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold leading-tight">
            {tenant
              ? `Sign in to ${tenant.companyName}.`
              : 'Sign in to your travel agency workspace.'}
          </h1>
          <p className="text-sm text-white/75 leading-relaxed">
            Your session is isolated strictly to your company and assigned staff role. Enter the work email and password issued by your administrator.
          </p>
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/70">
          <span>Public Channels:</span>
          <div className="flex items-center gap-4">
            <Link to="/marketplace" className="inline-flex items-center gap-1 text-marigold hover:underline">
              <Compass className="w-3.5 h-3.5" />
              Tour Marketplace
            </Link>
            {tenant && (
              <Link
                to={buildAgencyEnquiryPath(tenant.portalCode)}
                className="hover:text-white underline"
              >
                Client Enquiry Form
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Right Private Sign-In Form (zero cross-company or user directory exposure) */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          <div>
            {tenant && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-marigold-deep mb-2">
                <Building2 className="w-4 h-4" />
                <span>{tenant.companyName}</span>
              </div>
            )}
            <h2 className="font-display text-2xl font-semibold text-ink">
              {claimMode ? 'Activate Your Staff Password' : 'Agency Staff Sign In'}
            </h2>
            <p className="text-xs text-slate-ink mt-1">
              {claimMode
                ? 'First-time sign-in detected. Confirm your new password below to lock your account.'
                : tenant
                ? `Enter your ${tenant.companyName} work email and password.`
                : 'Enter your company work email and password, or open the dedicated login link provided by your administrator.'}
            </p>
          </div>

          {loadingTenant ? (
            <div className="bg-white border border-ink/12 rounded-2xl p-6 text-xs text-slate-ink">
              Loading agency login portal...
            </div>
          ) : tenantNotFound ? (
            <div className="bg-white border border-red-200 rounded-2xl p-6 space-y-2 text-xs">
              <div className="font-semibold text-red-700">Company Portal Not Found</div>
              <p className="text-slate-ink leading-relaxed">
                This agency login link is invalid or no longer active. Please verify the login URL shared by your administrator.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-ink/12 rounded-2xl p-6 space-y-4 text-xs"
            >
              {infoMessage && (
                <div className="p-3 rounded-lg bg-marigold/10 border border-marigold/30 text-ink">
                  {infoMessage}
                </div>
              )}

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
                  autoComplete="username"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (claimMode) {
                      setClaimMode(false);
                      setInfoMessage('');
                    }
                  }}
                  placeholder="name@youragency.in"
                  className="w-full min-h-[42px] px-3.5 font-mono border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                />
              </div>

              <div>
                <label className="block font-semibold text-ink mb-1">
                  {claimMode ? 'Create Password (min 6 characters)' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={claimMode ? 'new-password' : 'current-password'}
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

              {claimMode && (
                <div>
                  <label className="block font-semibold text-ink mb-1">Confirm Password</label>
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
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
                {claimMode ? (
                  <>
                    <KeyRound className="w-4 h-4" />
                    {submitting ? 'Activating Account...' : 'Set Password & Sign In'}
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    {submitting ? 'Signing In...' : 'Sign In'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
