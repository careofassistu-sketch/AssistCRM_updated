import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Code2, Copy, Database, Download, Link2, Send } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { formatDateTimeIN } from '../../utils/calculations';
import {
  generateJsonBackup,
  generateMySqlBackupSql,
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

export const SettingsPage: React.FC = () => {
  const { state, activeCompany, updateCompanySettings, simulateIncomingWebhook } = useCrm();

  const [tab, setTab] = useState<'profile' | 'itinerary' | 'whatsapp' | 'webhook'>('profile');
  const [savedNotice, setSavedNotice] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const portalCode = getCompanyPortalCode(activeCompany);
  const agencyLoginUrl = `${origin}${buildAgencyLoginPath(portalCode)}`;
  const agencyEnquiryUrl = `${origin}${buildAgencyEnquiryPath(portalCode)}`;
  const embedSnippet = `<!-- ${activeCompany.name} — Private Client Enquiry Form Embed -->
<iframe
  src="${agencyEnquiryUrl}"
  title="${activeCompany.name} Travel Enquiry Form"
  style="width:100%;min-height:640px;border:0;border-radius:12px;"
  loading="lazy"
></iframe>`;

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  // Company profile state
  const [name, setName] = useState(activeCompany.name);
  const [email, setEmail] = useState(activeCompany.email);
  const [phone, setPhone] = useState(activeCompany.phone);
  const [whatsappPhone, setWhatsappPhone] = useState(activeCompany.whatsappPhone);
  const [address, setAddress] = useState(activeCompany.address);
  const [gstNumber, setGstNumber] = useState(activeCompany.gstNumber);
  const [marketplaceOptIn, setMarketplaceOptIn] = useState(activeCompany.marketplaceOptIn);

  // Itinerary defaults
  const [inclusions, setInclusions] = useState(activeCompany.itineraryDefaults.inclusions);
  const [exclusions, setExclusions] = useState(activeCompany.itineraryDefaults.exclusions);
  const [terms, setTerms] = useState(activeCompany.itineraryDefaults.terms);
  const [paymentPolicy, setPaymentPolicy] = useState(activeCompany.itineraryDefaults.paymentPolicy);

  // WhatsApp config
  const [phoneNumberId, setPhoneNumberId] = useState(activeCompany.whatsappConfig.phoneNumberId);
  const [businessAccountId, setBusinessAccountId] = useState(
    activeCompany.whatsappConfig.businessAccountId
  );
  const [verifyToken, setVerifyToken] = useState(activeCompany.whatsappConfig.verifyToken);
  const [webhookUrl, setWebhookUrl] = useState(activeCompany.whatsappConfig.webhookUrl);

  // Webhook simulator
  const [simName, setSimName] = useState('Aarav Joshi');
  const [simPhone, setSimPhone] = useState('+91 98231 44019');
  const [simMsg, setSimMsg] = useState('Hi! Looking for a 6-day Ladakh itinerary for 4 adults next month.');
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);

  useEffect(() => {
    setName(activeCompany.name);
    setEmail(activeCompany.email);
    setPhone(activeCompany.phone);
    setWhatsappPhone(activeCompany.whatsappPhone);
    setAddress(activeCompany.address);
    setGstNumber(activeCompany.gstNumber);
    setMarketplaceOptIn(activeCompany.marketplaceOptIn);
    setInclusions(activeCompany.itineraryDefaults.inclusions);
    setExclusions(activeCompany.itineraryDefaults.exclusions);
    setTerms(activeCompany.itineraryDefaults.terms);
    setPaymentPolicy(activeCompany.itineraryDefaults.paymentPolicy);
    setPhoneNumberId(activeCompany.whatsappConfig.phoneNumberId);
    setBusinessAccountId(activeCompany.whatsappConfig.businessAccountId);
    setVerifyToken(activeCompany.whatsappConfig.verifyToken);
    setWebhookUrl(activeCompany.whatsappConfig.webhookUrl);
  }, [activeCompany]);

  const logs = useMemo(
    () => state.webhookLogs.filter((l) => l.companyId === activeCompany.id),
    [state.webhookLogs, activeCompany.id]
  );

  const flashSaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanySettings(activeCompany.id, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      whatsappPhone: whatsappPhone.replace(/[^\d]/g, ''),
      address: address.trim(),
      gstNumber: gstNumber.trim(),
      marketplaceOptIn,
    });
    flashSaved();
  };

  const handleSaveItinerary = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanySettings(activeCompany.id, {
      itineraryDefaults: { inclusions, exclusions, terms, paymentPolicy },
    });
    flashSaved();
  };

  const handleSaveWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanySettings(activeCompany.id, {
      whatsappConfig: {
        ...activeCompany.whatsappConfig,
        phoneNumberId: phoneNumberId.trim(),
        businessAccountId: businessAccountId.trim(),
        verifyToken: verifyToken.trim(),
        webhookUrl: webhookUrl.trim(),
      },
    });
    flashSaved();
  };

  const handleSimulateWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simPhone.trim() || !simMsg.trim()) return;
    simulateIncomingWebhook({
      senderName: simName,
      senderPhone: simPhone,
      messageText: simMsg,
    });
    setSimMsg('');
    flashSaved();
  };

  const handleDownloadCompanyBackup = (format: 'sql' | 'json') => {
    const slug = activeCompany.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const dateStamp = new Date().toISOString().slice(0, 10);
    if (format === 'sql') {
      const filename = `assist-crm-company-${activeCompany.id}-${slug || 'backup'}-${dateStamp}.sql`;
      const sql = generateMySqlBackupSql(state, activeCompany.id);
      triggerFileDownload(filename, sql, 'application/sql;charset=utf-8');
      setBackupNotice(`MySQL backup downloaded for ${activeCompany.name} (${filename}).`);
    } else {
      const filename = `assist-crm-company-${activeCompany.id}-${slug || 'backup'}-${dateStamp}.json`;
      const json = generateJsonBackup(state, activeCompany.id);
      triggerFileDownload(filename, json, 'application/json;charset=utf-8');
      setBackupNotice(`JSON backup downloaded for ${activeCompany.name} (${filename}).`);
    }
    setTimeout(() => setBackupNotice(null), 6000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'profile', label: 'Company & Marketplace' },
          { id: 'itinerary', label: 'Itinerary Defaults' },
          { id: 'whatsapp', label: 'Meta WhatsApp API' },
          { id: 'webhook', label: `Webhook Debug Log (${logs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
              tab === t.id
                ? 'bg-ink text-white'
                : 'bg-white border border-ink/15 text-slate-ink hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {savedNotice && (
        <div className="p-3 rounded-lg bg-pine/10 border border-pine/20 text-xs text-pine flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Changes saved for {activeCompany.name}.</span>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-ink/12 rounded-xl p-5 lg:p-6 space-y-5 max-w-3xl text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-ink mb-1">Company Name</label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Official Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Primary Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">
                WhatsApp Number (digits with country code)
              </label>
              <input
                type="text"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                placeholder="919816044210"
                className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-ink mb-1">Office Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">GSTIN</label>
              <input
                type="text"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
              />
            </div>
          </div>

          {/* Stage 18 Marketplace Opt-In */}
          <div className="p-4 rounded-xl bg-paper border border-ink/12 space-y-2">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={marketplaceOptIn}
                onChange={(e) => setMarketplaceOptIn(e.target.checked)}
                className="mt-0.5 rounded border-ink/30 text-marigold focus:ring-marigold"
              />
              <div>
                <div className="font-semibold text-ink">
                  List Public Tour Packages on the Tour Marketplace App (Stage 18)
                </div>
                <p className="text-slate-ink mt-0.5">
                  When disabled, none of your packages appear in public traveler searches even if individually marked public. Current Tier:{' '}
                  <span className="font-semibold capitalize text-ink">
                    {activeCompany.marketplaceTier}
                  </span>{' '}
                  · Rank <span className="font-mono">#{activeCompany.rankOrder}</span> (configured by Super Admin).
                </p>
              </div>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
            >
              Save Company Settings
            </button>
          </div>
        </form>
      )}

      {tab === 'profile' && (
        <div className="bg-white border border-ink/12 rounded-xl p-5 lg:p-6 space-y-4 max-w-3xl text-xs">
          <div className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
            <Link2 className="w-4 h-4 text-marigold-deep" />
            <span>Your Private Agency URLs ({activeCompany.name})</span>
          </div>
          <p className="text-slate-ink">
            Share your dedicated Staff Login URL with your own team and your Website Enquiry Form URL with clients. Enquiries submitted on your link arrive directly in {activeCompany.name}&apos;s Leads Inbox.
          </p>

          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-paper border border-ink/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-ink">
                  Dedicated Staff Login URL
                </div>
                <div className="font-mono text-ink truncate mt-0.5">{agencyLoginUrl}</div>
              </div>
              <button
                type="button"
                onClick={() => copyValue('login-url', agencyLoginUrl)}
                className="px-3 py-1.5 rounded-lg bg-white border border-ink/15 hover:bg-paper-warm font-semibold text-ink inline-flex items-center gap-1.5 shrink-0"
              >
                <Copy className="w-3.5 h-3.5 text-marigold-deep" />
                {copiedKey === 'login-url' ? 'Copied' : 'Copy Login URL'}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-paper border border-ink/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-ink">
                  Client Website Enquiry Form URL
                </div>
                <div className="font-mono text-ink truncate mt-0.5">{agencyEnquiryUrl}</div>
              </div>
              <button
                type="button"
                onClick={() => copyValue('enquiry-url', agencyEnquiryUrl)}
                className="px-3 py-1.5 rounded-lg bg-white border border-ink/15 hover:bg-paper-warm font-semibold text-ink inline-flex items-center gap-1.5 shrink-0"
              >
                <Copy className="w-3.5 h-3.5 text-pine" />
                {copiedKey === 'enquiry-url' ? 'Copied' : 'Copy Enquiry URL'}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-paper border border-ink/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-slate-ink">
                  <Code2 className="w-3.5 h-3.5 text-ink" />
                  Website / WordPress Embed Snippet
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('embed-html', embedSnippet)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-ink/15 hover:bg-paper-warm font-semibold text-ink inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  {copiedKey === 'embed-html' ? 'Copied HTML' : 'Copy HTML'}
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-ink text-white/90 font-mono text-[11px] overflow-x-auto leading-relaxed">
                {embedSnippet}
              </pre>
            </div>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className="bg-white border border-ink/12 rounded-xl p-5 lg:p-6 space-y-4 max-w-3xl text-xs">
          <div className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
            <Database className="w-4 h-4 text-pine" />
            <span>Company Database Backup ({activeCompany.name})</span>
          </div>
          <p className="text-slate-ink leading-relaxed">
            Download a complete backup containing strictly {activeCompany.name}&apos;s own leads,
            customers, packages, itineraries, bookings, invoices, payments, and vendor records (Company
            ID #{activeCompany.id}). Exports exclude password hashes and API secrets.
          </p>
          {backupNotice && (
            <div className="p-3 rounded-lg bg-pine/10 border border-pine/20 text-pine flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{backupNotice}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleDownloadCompanyBackup('sql')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-pine hover:bg-pine/90 text-white font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Download Company MySQL (.sql)
            </button>
            <button
              type="button"
              onClick={() => handleDownloadCompanyBackup('json')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-ink/20 bg-paper hover:bg-paper-warm text-ink font-semibold"
            >
              <Download className="w-3.5 h-3.5 text-marigold-deep" />
              Download Company JSON (.json)
            </button>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className="bg-white border border-ink/12 rounded-xl p-5 lg:p-6 space-y-4 max-w-3xl text-xs">
          <div className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
            <BookOpen className="w-4 h-4 text-marigold-deep" />
            <span>Module-Wise Staff Training &amp; Workflow Guide</span>
          </div>
          <p className="text-slate-ink leading-relaxed">
            Download the complete module-by-module CRM workflow guide with step-by-step operating
            procedures, role permissions, booking/EMI formulas, and daily checklists to train your
            agency team.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                downloadTrainingGuideWordDoc();
                setBackupNotice('Training guide downloaded as Word document (.doc).');
                setTimeout(() => setBackupNotice(null), 5000);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Download Word Document (.doc)
            </button>
            <button
              type="button"
              onClick={() => {
                downloadTrainingGuideMarkdown();
                setBackupNotice('Training guide downloaded as Markdown (.md).');
                setTimeout(() => setBackupNotice(null), 5000);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-ink/20 bg-paper hover:bg-paper-warm text-ink font-semibold"
            >
              <Download className="w-3.5 h-3.5 text-slate-ink" />
              Download Markdown (.md)
            </button>
          </div>
        </div>
      )}

      {tab === 'itinerary' && (
        <form
          onSubmit={handleSaveItinerary}
          className="bg-white border border-ink/12 rounded-xl p-5 lg:p-6 space-y-4 max-w-3xl text-xs"
        >
          <p className="text-slate-ink">
            These defaults pre-fill Inclusions, Exclusions, Terms, and Payment Policy whenever your team creates a new Tour Package.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-ink mb-1">Default Inclusions</label>
              <textarea
                rows={5}
                value={inclusions}
                onChange={(e) => setInclusions(e.target.value)}
                className="w-full px-3 py-2 border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Default Exclusions</label>
              <textarea
                rows={5}
                value={exclusions}
                onChange={(e) => setExclusions(e.target.value)}
                className="w-full px-3 py-2 border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Terms & Conditions</label>
              <textarea
                rows={4}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                className="w-full px-3 py-2 border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Payment Policy</label>
              <textarea
                rows={4}
                value={paymentPolicy}
                onChange={(e) => setPaymentPolicy(e.target.value)}
                className="w-full px-3 py-2 border border-ink/20 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
            >
              Save Itinerary Defaults
            </button>
          </div>
        </form>
      )}

      {tab === 'whatsapp' && (
        <form
          onSubmit={handleSaveWhatsApp}
          className="bg-white border border-ink/12 rounded-xl p-5 lg:p-6 space-y-4 max-w-3xl text-xs"
        >
          <p className="text-slate-ink">
            Configure your Meta WhatsApp Cloud API phone number and webhook verification token. Access tokens are stored server-side and masked here.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-ink mb-1">Phone Number ID</label>
              <input
                type="text"
                value={phoneNumberId}
                onChange={(e) => setPhoneNumberId(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">WhatsApp Business Account ID</label>
              <input
                type="text"
                value={businessAccountId}
                onChange={(e) => setBusinessAccountId(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Webhook Verify Token</label>
              <input
                type="text"
                value={verifyToken}
                onChange={(e) => setVerifyToken(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Masked System Token</label>
              <input
                type="text"
                disabled
                value={activeCompany.whatsappConfig.accessTokenMasked || 'Not provisioned'}
                className="w-full px-3 py-2 font-mono border border-ink/15 rounded-lg bg-paper text-slate-ink"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-ink mb-1">Callback Webhook URL</label>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
            >
              Save WhatsApp Configuration
            </button>
          </div>
        </form>
      )}

      {tab === 'webhook' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Interactive Meta Webhook Simulator */}
          <form
            onSubmit={handleSimulateWebhook}
            className="xl:col-span-5 bg-white border border-ink/12 rounded-xl p-5 space-y-3.5 text-xs"
          >
            <div>
              <h3 className="font-display text-base font-semibold text-ink">
                Test Inbound Meta Webhook
              </h3>
              <p className="text-slate-ink mt-0.5">
                Simulates an incoming WhatsApp Cloud API webhook payload, appends to an existing lead or auto-creates a new lead, and records the JSON payload in the debug log.
              </p>
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Sender Profile Name</label>
              <input
                required
                type="text"
                value={simName}
                onChange={(e) => setSimName(e.target.value)}
                className="w-full px-3 py-2 border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Sender WhatsApp Phone</label>
              <input
                required
                type="tel"
                value={simPhone}
                onChange={(e) => setSimPhone(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-ink mb-1">Incoming Message Body</label>
              <textarea
                required
                rows={3}
                value={simMsg}
                onChange={(e) => setSimMsg(e.target.value)}
                className="w-full px-3 py-2 border border-ink/20 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-ink hover:bg-ink-soft text-white font-semibold"
            >
              <Send className="w-3.5 h-3.5" />
              Dispatch Simulated Webhook
            </button>
          </form>

          {/* Webhook Debug Log Table */}
          <div className="xl:col-span-7 bg-white border border-ink/12 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-ink/10 text-xs font-semibold text-ink">
              Inbound Meta Webhook Delivery Log ({logs.length})
            </div>
            <div className="divide-y divide-ink/8 text-xs">
              {logs.length === 0 ? (
                <div className="p-8 text-center text-slate-ink">
                  No webhook deliveries recorded yet for {activeCompany.name}.
                </div>
              ) : (
                logs.map((entry) => {
                  const open = expandedLogId === entry.id;
                  return (
                    <div key={entry.id} className="p-4 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-ink">{entry.payloadSummary}</div>
                          <div className="font-mono text-[11px] text-slate-ink mt-0.5">
                            {formatDateTimeIN(entry.receivedAt)} · {entry.senderPhone} ·{' '}
                            <span className="text-pine font-semibold uppercase">{entry.result}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedLogId(open ? null : entry.id)}
                          className="text-[11px] font-semibold text-marigold-deep hover:underline"
                        >
                          {open ? 'Hide Payload' : 'Inspect JSON'}
                        </button>
                      </div>
                      {open && (
                        <pre className="p-3 rounded-lg bg-ink text-white/90 font-mono text-[11px] overflow-x-auto leading-relaxed">
                          {entry.rawPayload}
                        </pre>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
