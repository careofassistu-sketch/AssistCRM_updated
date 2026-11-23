import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Code2, Copy, Send } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';

export const EnquiryFormPage: React.FC = () => {
  const { state, createLead } = useCrm();
  const [searchParams] = useSearchParams();

  const queryCompanyId = Number(searchParams.get('company')) || state.companies[0]?.id || 1;
  const [tab, setTab] = useState<'form' | 'embed'>('form');
  const [targetCompanyId, setTargetCompanyId] = useState<number>(queryCompanyId);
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
  const [copied, setCopied] = useState(false);

  const selectedCompany =
    state.companies.find((c) => c.id === targetCompanyId) ?? state.companies[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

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

    const res = createLead({
      companyId: selectedCompany.id,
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

    setSubmissionCount((c) => c + 1);
    setStatusMessage({
      type: 'ok',
      text: `Thank you ${name.trim()}! Our team at ${selectedCompany.name} has received your enquiry and will reach out on WhatsApp shortly.`,
    });
    setName('');
    setPhone('');
    setEmail('');
    setDestination('');
    setTravelDates('');
    setMessage('');
  };

  const embedSnippet = `<!-- Assist CRM 4 Travellers — WordPress Custom HTML Block -->
<div id="assist-crm-enquiry-widget">
  <form id="assist-crm-form" method="POST" action="https://crm.yourdomain.com/api/public-enquiry">
    <input type="hidden" name="company_id" value="${selectedCompany.id}" />
    <input type="text" name="website_url" style="display:none" tabindex="-1" autocomplete="off" />
    <label>Full Name * <input type="text" name="name" required /></label>
    <label>Phone / WhatsApp * <input type="tel" name="phone" required /></label>
    <label>Email <input type="email" name="email" /></label>
    <label>Destination <input type="text" name="destination" placeholder="e.g. Ladakh, Kashmir" /></label>
    <label>Preferred Travel Dates <input type="text" name="travel_dates" /></label>
    <label>Message <textarea name="message" rows="3"></textarea></label>
    <button type="submit">Send Travel Enquiry</button>
  </form>
</div>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="h-16 bg-ink text-white border-b border-white/10">
        <div className="max-w-3xl mx-auto h-full px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/aistudio/icon-192_0226c5f0.png"
              alt={selectedCompany.name}
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <div className="font-display text-sm font-semibold truncate">
                {selectedCompany.name}
              </div>
              <div className="text-[11px] text-white/65 truncate">Public Trip Enquiry Portal</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('form')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                tab === 'form' ? 'bg-marigold text-white' : 'text-white/75 hover:bg-white/10'
              }`}
            >
              Enquiry Form
            </button>
            <button
              type="button"
              onClick={() => setTab('embed')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                tab === 'embed' ? 'bg-marigold text-white' : 'text-white/75 hover:bg-white/10'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Embed HTML
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-5">
        {!searchParams.get('company') && (
          <div className="flex items-center justify-end gap-2 text-xs">
            <span className="text-slate-ink">Agency:</span>
            <select
              value={targetCompanyId}
              onChange={(e) => setTargetCompanyId(Number(e.target.value))}
              className="px-2.5 py-1.5 bg-white border border-ink/15 rounded-lg font-medium text-ink"
            >
              {state.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {tab === 'form' ? (
          <div className="bg-white border border-ink/12 rounded-2xl p-6 sm:p-8 space-y-5">
            <div>
              <div className="text-xs font-semibold text-marigold-deep uppercase tracking-wider">
                {selectedCompany.name}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink mt-1">
                Plan Your Next Trip
              </h1>
              <p className="text-xs text-slate-ink mt-1">
                Share your destination and dates below to receive a custom itinerary and quote directly from our travel desk.
              </p>
            </div>

            {statusMessage && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
                  statusMessage.type === 'ok'
                    ? 'bg-pine/10 border-pine/25 text-pine'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {statusMessage.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{statusMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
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
                  <label className="block font-semibold text-ink mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-ink mb-1">Phone / WhatsApp *</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full min-h-[42px] px-3.5 font-mono border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-ink mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-ink mb-1">Destination of Interest</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Ladakh, Kashmir, Spiti Valley..."
                    className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-ink mb-1">
                  Preferred Travel Dates & Group Size
                </label>
                <input
                  type="text"
                  value={travelDates}
                  onChange={(e) => setTravelDates(e.target.value)}
                  placeholder="e.g. Second week of June · 4 Adults"
                  className="w-full min-h-[42px] px-3.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                />
              </div>

              <div>
                <label className="block font-semibold text-ink mb-1">Message / Requirements</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about hotel tier, pickup city, or special requests..."
                  className="w-full px-3.5 py-2.5 border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-[11px] text-slate-ink font-mono">
                  {selectedCompany.phone} · {selectedCompany.email}
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send Travel Enquiry
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="bg-white border border-ink/12 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  WordPress / Custom HTML Embed Snippet
                </h2>
                <p className="text-xs text-slate-ink">
                  Paste into any WordPress Custom HTML block for {selectedCompany.name} (company_id=
                  {selectedCompany.id}).
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-ink-soft"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? 'Copied' : 'Copy HTML'}
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-ink text-white/90 font-mono text-[11px] overflow-x-auto leading-relaxed">
              {embedSnippet}
            </pre>
          </div>
        )}
      </main>
    </div>
  );
};
