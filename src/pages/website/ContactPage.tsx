import React, { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useWebsiteCms } from '../../context/WebsiteCmsContext';
import { useDynamicSeo } from '../../utils/seoMeta';

export const ContactPage: React.FC = () => {
  const { cms, submitDemoRequest } = useWebsiteCms();

  useDynamicSeo(cms.pageSeo.contact, { brandName: cms.brandName });

  const [name, setName] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [teamSize, setTeamSize] = useState('1–5 staff');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!name.trim() || !email.trim() || !phone.trim()) {
      setStatus({ type: 'err', text: 'Please enter your name, work email, and phone number.' });
      return;
    }
    setSubmitting(true);
    const res = await submitDemoRequest({
      name: name.trim(),
      agencyName: agencyName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      teamSize,
      message: message.trim(),
      sourcePage: 'Contact Page',
      website: honeypot,
    });
    setSubmitting(false);

    if (!res.ok) {
      setStatus({ type: 'err', text: res.error || 'Could not submit demo request.' });
      return;
    }

    setStatus({
      type: 'ok',
      text: `Thank you, ${name.trim()}! Your demo request for ${agencyName.trim() || 'your travel agency'} has been received. Our team will reach out shortly.`,
    });
    setName('');
    setAgencyName('');
    setEmail('');
    setPhone('');
    setMessage('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <div className="text-sm font-medium text-marigold-deep">Book a Walkthrough</div>
            <h1 className="font-display text-[clamp(2.25rem,3.8vw,3.15rem)] font-semibold leading-[1.1] tracking-tight text-ink text-balance">
              {cms.contactPage.heading}
            </h1>
            <p className="text-base text-slate-ink leading-relaxed">{cms.contactPage.intro}</p>
          </div>

          <div className="divide-y divide-ink/10 border-y border-ink/10 text-sm">
            <div className="py-4">
              <div className="text-xs font-semibold text-slate-ink">Sales & Onboarding Email</div>
              <div className="font-medium text-ink mt-0.5">{cms.contactPage.email}</div>
            </div>
            <div className="py-4">
              <div className="text-xs font-semibold text-slate-ink">Phone & WhatsApp Desk</div>
              <div className="font-mono text-ink mt-0.5">{cms.contactPage.phone}</div>
            </div>
            <div className="py-4">
              <div className="text-xs font-semibold text-slate-ink">Office Location</div>
              <div className="text-ink mt-0.5 leading-relaxed">{cms.contactPage.officeAddress}</div>
            </div>
            <div className="py-4">
              <div className="text-xs font-semibold text-slate-ink">Business Hours</div>
              <div className="text-ink mt-0.5">{cms.contactPage.businessHours}</div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-ink/12 rounded-2xl p-7 sm:p-10 space-y-5 text-sm"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Request Your Live Product Demo
            </h2>
            <p className="text-xs text-slate-ink mt-1">
              Every demo is tailored to your destinations, team roles, and billing preferences.
            </p>
          </div>

          <input
            type="text"
            name="website"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          {status && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                status.type === 'ok'
                  ? 'bg-pine/10 border-pine/25 text-pine'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {status.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
              <span>{status.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Full Name *</label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rohan Mehta"
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Travel Agency Name
              </label>
              <input
                type="text"
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                placeholder="e.g. Alpine Voyages India"
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Work Email *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohan@alpinevoyages.in"
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Phone / WhatsApp *
              </label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full min-h-[42px] px-3.5 font-mono rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Agency Team Size</label>
            <select
              value={teamSize}
              onChange={(e) => setTeamSize(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-ink/20 bg-white focus:outline-none focus:border-marigold"
            >
              <option value="1–5 staff">1–5 staff</option>
              <option value="6–20 staff">6–20 staff</option>
              <option value="21–50 staff">21–50 staff</option>
              <option value="Multi-agency / Self-hosted">Multi-agency / Self-hosted</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Tell us about your travel agency
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Destinations you operate, monthly bookings, WhatsApp integration or self-hosting requirements..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-xl bg-marigold hover:bg-marigold-deep disabled:opacity-50 text-white text-sm font-semibold transition-colors"
          >
            <span>{submitting ? 'Submitting...' : 'Request Demo Walkthrough'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
