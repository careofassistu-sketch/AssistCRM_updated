import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Send } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { TenantPublicInfo, useAuth } from '../../context/AuthContext';
import {
  buildAgencyEnquiryPath,
  decodeCompanyPortalCode,
  getCompanyPortalCode,
  sanitizePortalCode,
} from '../../utils/tenantCode';

export const EnquiryFormPage: React.FC = () => {
  const { state, createLead } = useCrm();
  const { fetchTenantInfo } = useAuth();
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

  const [remoteTenant, setRemoteTenant] = useState<TenantPublicInfo | null>(null);
  const [resolving, setResolving] = useState(Boolean(legacyCompanyId || scopedPortalCode));

  // Redirect any legacy numeric enquiry URL (/enquiry?company=1 or /enquiry/1) to the masked portal URL
  useEffect(() => {
    if (!legacyCompanyId) return;

    let active = true;
    setResolving(true);

    const localMatch = state.companies.find((c) => c.id === legacyCompanyId);
    if (localMatch) {
      navigate(buildAgencyEnquiryPath(getCompanyPortalCode(localMatch)), { replace: true });
      return;
    }

    fetchTenantInfo({ companyId: legacyCompanyId })
      .then((info) => {
        if (!active) return;
        if (info?.portalCode) {
          navigate(buildAgencyEnquiryPath(info.portalCode), { replace: true });
        }
      })
      .finally(() => {
        if (active) setResolving(false);
      });

    return () => {
      active = false;
    };
  }, [legacyCompanyId, fetchTenantInfo, navigate, state.companies]);

  const localCompany = useMemo(() => {
    if (!scopedPortalCode) return null;
    const direct = state.companies.find((c) => getCompanyPortalCode(c) === scopedPortalCode);
    if (direct) return direct;
    const decodedId = decodeCompanyPortalCode(scopedPortalCode);
    if (decodedId !== null) {
      return state.companies.find((c) => c.id === decodedId) ?? null;
    }
    return null;
  }, [scopedPortalCode, state.companies]);

  useEffect(() => {
    if (legacyCompanyId) return;
    if (!scopedPortalCode) {
      setRemoteTenant(null);
      setResolving(false);
      return;
    }
    if (localCompany) {
      setRemoteTenant({
        portalCode: getCompanyPortalCode(localCompany),
        companyName: localCompany.name,
      });
      setResolving(false);
      return;
    }

    let active = true;
    setResolving(true);
    fetchTenantInfo({ portalCode: scopedPortalCode })
      .then((info) => {
        if (!active) return;
        setRemoteTenant(info);
      })
      .finally(() => {
        if (active) setResolving(false);
      });

    return () => {
      active = false;
    };
  }, [scopedPortalCode, legacyCompanyId, localCompany, fetchTenantInfo]);

  const activeAgencyName = localCompany?.name ?? remoteTenant?.companyName ?? null;

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [destination, setDestination] = useState('');
  const [travelDates, setTravelDates] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submissionCount, setSubmissionCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!activeAgencyName) {
      setStatusMessage({
        type: 'err',
        text: 'Invalid enquiry link. Please use the direct enquiry URL shared by your travel agency.',
      });
      return;
    }

    if (honeypot.trim() !== '') {
      setStatusMessage({ type: 'ok', text: 'Thank you! We received your enquiry.' });
      return;
    }

    if (submissionCount >= 5) {
      setStatusMessage({
        type: 'err',
        text: 'Rate limit reached (max 5 enquiries per hour). Please contact us directly on WhatsApp.',
      });
      return;
    }

    if (!name.trim() || !phone.trim()) {
      setStatusMessage({ type: 'err', text: 'Please fill in your name and phone number.' });
      return;
    }

    if (localCompany) {
      const res = createLead({
        companyId: localCompany.id,
        name,
        phone,
        email,
        destination: destination || 'Website Enquiry',
        travelDates,
        source: 'website',
        notes: message ? `Website Message: ${message}` : 'Submitted via public Website Enquiry Form.',
        initialMessage:
          message ||
          `Website enquiry for ${destination || 'tour package'} (${travelDates || 'flexible dates'}).`,
      });

      if (!res.ok) {
        setStatusMessage({ type: 'err', text: res.error ?? 'Could not submit enquiry.' });
        return;
      }
    }

    setSubmissionCount((c) => c + 1);
    setStatusMessage({
      type: 'ok',
      text: `Thank you ${name.trim()}! Our team at ${activeAgencyName} has received your enquiry and will reach out on WhatsApp shortly.`,
    });
    setName('');
    setPhone('');
    setEmail('');
    setDestination('');
    setTravelDates('');
    setMessage('');
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="h-16 bg-ink text-white border-b border-white/10">
        <div className="max-w-3xl mx-auto h-full px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/aistudio/icon-192_0226c5f0.png"
              alt={activeAgencyName ?? 'Travel Enquiry Portal'}
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <div className="font-display text-sm font-semibold truncate">
                {activeAgencyName ?? 'Travel Enquiry Portal'}
              </div>
              <div className="text-[11px] text-white/65 truncate">
                {activeAgencyName
                  ? 'Direct Trip Enquiry Form'
                  : 'Private Agency Client Enquiry Form'}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-5">
        {resolving ? (
          <div className="bg-white border border-ink/12 rounded-2xl p-6 sm:p-8 text-center text-xs text-slate-ink">
            Loading agency enquiry form...
          </div>
        ) : !activeAgencyName ? (
          <div className="bg-white border border-ink/12 rounded-2xl p-6 sm:p-8 text-center space-y-2.5">
            <h1 className="font-display text-xl font-semibold text-ink">
              Agency Enquiry Link Required
            </h1>
            <p className="text-xs text-slate-ink max-w-md mx-auto leading-relaxed">
              This enquiry portal is scoped to an individual travel agency via its private enquiry link. Please open the direct enquiry URL shared by your travel agent.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-ink/12 rounded-2xl p-6 sm:p-8 space-y-5">
            <div>
              <h1 className="font-display text-2xl font-semibold text-ink">
                Plan Your Next Journey with {activeAgencyName}
              </h1>
              <p className="text-xs text-slate-ink mt-1">
                Share your destination and dates below. Your enquiry goes directly to the desk at{' '}
                <span className="font-medium text-ink">{activeAgencyName}</span>.
              </p>
            </div>

            {statusMessage && (
              <div
                className={`p-3.5 rounded-xl text-xs border flex items-start gap-2 ${
                  statusMessage.type === 'ok'
                    ? 'bg-pine/10 border-pine/25 text-pine'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {statusMessage.type === 'ok' && (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Hidden spam-protection honeypot field */}
              <input
                type="text"
                name="website_url"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
                aria-hidden="true"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-ink mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rohan Sharma"
                    className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Phone / WhatsApp *</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full min-h-[42px] px-3.5 font-mono border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-ink mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rohan@example.com"
                    className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Destination</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Ladakh, Kashmir, Spiti Valley"
                    className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-ink mb-1">Preferred Travel Dates</label>
                <input
                  type="text"
                  value={travelDates}
                  onChange={(e) => setTravelDates(e.target.value)}
                  placeholder="e.g. 15–21 June, 4 adults"
                  className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                />
              </div>

              <div>
                <label className="block font-medium text-ink mb-1">Trip Requirements</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share hotel preference, group size, pickup city, or special requests..."
                  className="w-full px-3.5 py-2.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto min-h-[44px] px-6 rounded-xl bg-marigold hover:bg-marigold-deep text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" />
                Send Travel Enquiry
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
