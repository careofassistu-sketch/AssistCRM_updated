import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2 } from 'lucide-react';
import { useWebsiteCms } from '../../context/WebsiteCmsContext';
import { useDynamicSeo } from '../../utils/seoMeta';
import { EditorialImage } from '../../components/website/WebsiteLayout';
import { sanitizeSafeHref } from '../../utils/websiteMedia';

export const HomePage: React.FC = () => {
  const { cms, submitDemoRequest } = useWebsiteCms();

  useDynamicSeo(cms.pageSeo.home, {
    brandName: cms.brandName,
    faqItems: cms.faqSection.items,
  });

  const [demoName, setDemoName] = useState('');
  const [demoAgency, setDemoAgency] = useState('');
  const [demoEmail, setDemoEmail] = useState('');
  const [demoPhone, setDemoPhone] = useState('');
  const [demoTeamSize, setDemoTeamSize] = useState('1–5 staff');
  const [demoMessage, setDemoMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoStatus, setDemoStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleQuickDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setDemoStatus(null);
    if (!demoName.trim() || !demoEmail.trim() || !demoPhone.trim()) {
      setDemoStatus({ type: 'err', text: 'Please enter your name, work email, and phone number.' });
      return;
    }
    setSubmitting(true);
    const res = await submitDemoRequest({
      name: demoName.trim(),
      agencyName: demoAgency.trim(),
      email: demoEmail.trim(),
      phone: demoPhone.trim(),
      teamSize: demoTeamSize,
      message: demoMessage.trim(),
      sourcePage: 'Home Page',
      website: honeypot,
    });
    setSubmitting(false);
    if (!res.ok) {
      setDemoStatus({ type: 'err', text: res.error || 'Could not send request.' });
      return;
    }
    setDemoStatus({
      type: 'ok',
      text: `Thank you, ${demoName.trim()}. Our onboarding team has received your demo request and will contact you shortly.`,
    });
    setDemoName('');
    setDemoAgency('');
    setDemoEmail('');
    setDemoPhone('');
    setDemoMessage('');
  };

  const latestBlogs = cms.blogs.slice(0, 3);

  return (
    <div>
      {/* 1. PROPOSITION: Editorial Split Hero + Full-Width Proof Strip Below */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="text-sm font-medium text-marigold-deep">{cms.hero.eyebrow}</div>
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.6rem)] font-semibold leading-[1.08] tracking-tight text-ink text-balance">
              {cms.hero.headline}
            </h1>
            <p className="text-base sm:text-lg text-slate-ink leading-relaxed max-w-[60ch]">
              {cms.hero.subheadline}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={sanitizeSafeHref(cms.hero.primaryCtaUrl, '/contact')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-marigold hover:bg-marigold-deep text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>{cms.hero.primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={sanitizeSafeHref(cms.hero.secondaryCtaUrl, '/features')}
                className="inline-flex items-center justify-center px-5 py-3.5 rounded-xl border border-ink/20 hover:bg-white text-ink text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {cms.hero.secondaryCtaLabel}
              </Link>
            </div>
            <p className="text-xs text-slate-ink leading-relaxed pt-2 border-t border-ink/10 max-w-xl">
              {cms.hero.trustNote}
            </p>
          </div>

          <div className="lg:col-span-6 flex">
            <EditorialImage
              src={cms.hero.heroImage}
              alt={`${cms.brandName} travel agency workspace`}
              priority
              aspectClassName="aspect-[16/10] lg:aspect-auto lg:h-full w-full"
              className="rounded-2xl"
            />
          </div>
        </div>

        {/* Full-Width 4-Column Quantitative Proof Strip */}
        <div className="mt-14 pt-10 border-t border-ink/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {cms.proofStats.map((stat) => (
            <div key={stat.id} className="space-y-1.5">
              <div className="font-mono text-3xl font-semibold text-ink tabular-nums">
                {stat.value}
              </div>
              <div className="text-sm font-semibold text-ink">{stat.label}</div>
              <p className="text-xs text-slate-ink leading-relaxed">{stat.context}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. MECHANISM / CAPABILITIES: Asymmetric Bento Grid */}
      <section className="bg-white border-y border-ink/10 py-16 lg:py-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink text-balance">
              {cms.capabilitiesSection.heading}
            </h2>
            <p className="text-base text-slate-ink leading-relaxed">
              {cms.capabilitiesSection.intro}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {cms.capabilitiesSection.items.map((item) => (
              <div
                key={item.id}
                className={`${
                  item.spanWide ? 'lg:col-span-7' : 'lg:col-span-5'
                } bg-paper border border-ink/10 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6`}
              >
                <div className="space-y-3">
                  <div className="font-mono text-xs font-semibold text-marigold-deep tabular-nums">
                    {item.indexLabel}
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-ink tracking-tight text-balance">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-ink leading-relaxed max-w-[65ch]">
                    {item.summary}
                  </p>
                </div>

                {item.image && (
                  <EditorialImage
                    src={item.image}
                    alt={item.title}
                    aspectClassName="aspect-[16/9]"
                    className="rounded-xl"
                  />
                )}

                <div className="pt-4 border-t border-ink/10 text-xs font-medium text-pine">
                  {item.outcome}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. WORKFLOW WALKTHROUGH: Editorial Split */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink text-balance">
                {cms.workflowShowcase.heading}
              </h2>
              <p className="text-base text-slate-ink leading-relaxed">
                {cms.workflowShowcase.description}
              </p>
            </div>
            <EditorialImage
              src={cms.workflowShowcase.image}
              alt={cms.workflowShowcase.heading}
              aspectClassName="aspect-[4/3]"
              className="rounded-2xl"
            />
          </div>

          <div className="lg:col-span-7 divide-y divide-ink/10 border-y border-ink/10 flex flex-col justify-center">
            {cms.workflowShowcase.steps.map((step) => (
              <div key={step.id} className="py-6 space-y-1.5">
                <div className="font-display text-lg font-semibold text-ink">{step.label}</div>
                <p className="text-sm text-slate-ink leading-relaxed max-w-[65ch]">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PROOF OF IMPACT: Attributable Agency Case Studies */}
      <section className="bg-ink text-white py-16 lg:py-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white text-balance">
              {cms.caseStudiesSection.heading}
            </h2>
            <p className="text-base text-white/75 leading-relaxed">
              {cms.caseStudiesSection.intro}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {cms.caseStudiesSection.items.map((cs) => (
              <article
                key={cs.id}
                className="bg-white/5 border border-white/12 rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="text-xs text-white/65 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{cs.agencyName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{cs.location}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="font-display text-2xl sm:text-3xl font-semibold text-marigold">
                      {cs.metric}
                    </div>
                    <div className="text-xs text-white/70">{cs.metricContext}</div>
                  </div>
                  <p className="text-sm sm:text-[15px] text-white/85 leading-relaxed">
                    “{cs.quote}”
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 text-xs text-white/70">
                  <span className="font-semibold text-white">{cs.authorName}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{cs.authorRole}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. PRICING PREVIEW */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink text-balance">
              {cms.pricingSection.heading}
            </h2>
            <p className="text-base text-slate-ink leading-relaxed">{cms.pricingSection.intro}</p>
          </div>
          <Link
            to="/pricing"
            className="text-sm font-semibold text-ink hover:text-marigold-deep underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Compare plans & FAQ
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {cms.pricingSection.plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl p-7 flex flex-col justify-between gap-6 border ${
                plan.highlighted
                  ? 'bg-ink text-white border-ink'
                  : 'bg-white text-ink border-ink/12'
              }`}
            >
              <div className="space-y-5">
                <div className="space-y-1">
                  <h3 className="font-display text-2xl font-semibold">{plan.name}</h3>
                  <p className={`text-xs ${plan.highlighted ? 'text-white/70' : 'text-slate-ink'}`}>
                    {plan.tagline}
                  </p>
                </div>

                <div className="pb-5 border-b border-current/10">
                  <div className="font-mono text-3xl font-semibold tabular-nums">
                    {plan.priceMonthly}
                  </div>
                  <div className={`text-xs mt-1 ${plan.highlighted ? 'text-white/70' : 'text-slate-ink'}`}>
                    {plan.billingNote}
                  </div>
                </div>

                <ul className="space-y-2.5 text-sm">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          plan.highlighted ? 'text-marigold' : 'text-pine'
                        }`}
                      />
                      <span className={plan.highlighted ? 'text-white/90' : 'text-ink/85'}>
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to="/contact"
                className={`inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  plan.highlighted
                    ? 'bg-marigold hover:bg-marigold-deep text-white'
                    : 'bg-paper hover:bg-paper-warm text-ink border border-ink/15'
                }`}
              >
                {plan.ctaLabel}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 6. LATEST EDITORIAL BLOG PLAYBOOKS */}
      {latestBlogs.length > 0 && (
        <section className="bg-white border-y border-ink/10 py-16 lg:py-24">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-3xl font-semibold tracking-tight text-ink text-balance">
                  Playbooks for modern travel agencies
                </h2>
                <p className="text-sm text-slate-ink">
                  Operational guides on WhatsApp conversion, itinerary pricing tiers, and protecting supplier margins.
                </p>
              </div>
              <Link
                to="/blog"
                className="text-sm font-semibold text-ink hover:text-marigold-deep underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                View all articles
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {latestBlogs.map((post) => (
                <article key={post.id} className="group flex flex-col space-y-4">
                  <Link to={`/blog/${post.slug}`} className="block">
                    <EditorialImage
                      src={post.coverImage}
                      alt={post.title}
                      aspectClassName="aspect-[4/3]"
                      className="rounded-xl transition-transform duration-200 group-hover:scale-[1.01]"
                    />
                  </Link>
                  <div className="space-y-2 flex-1 flex flex-col">
                    <div className="text-xs text-slate-ink flex items-center gap-2">
                      <span>{post.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.readTimeMinutes} min read</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-ink leading-snug group-hover:text-marigold-deep transition-colors">
                      <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                    </h3>
                    <p className="text-sm text-slate-ink leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. CONVERSION: Interactive Demo Request Form */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-16 lg:pt-24">
        <div className="bg-white border border-ink/12 rounded-2xl p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink text-balance">
              {cms.contactPage.heading}
            </h2>
            <p className="text-sm text-slate-ink leading-relaxed">{cms.contactPage.intro}</p>
            <div className="pt-4 border-t border-ink/10 space-y-2 text-xs text-slate-ink">
              <div>
                <span className="font-semibold text-ink">Email:</span> {cms.contactPage.email}
              </div>
              <div>
                <span className="font-semibold text-ink">Phone / WhatsApp:</span>{' '}
                <span className="font-mono">{cms.contactPage.phone}</span>
              </div>
              <div>
                <span className="font-semibold text-ink">Hours:</span> {cms.contactPage.businessHours}
              </div>
            </div>
          </div>

          <form onSubmit={handleQuickDemo} className="lg:col-span-7 space-y-4 text-sm">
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

            {demoStatus && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                  demoStatus.type === 'ok'
                    ? 'bg-pine/10 border-pine/25 text-pine'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {demoStatus.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{demoStatus.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Your Name *</label>
                <input
                  required
                  type="text"
                  value={demoName}
                  onChange={(e) => setDemoName(e.target.value)}
                  placeholder="e.g. Ananya Verma"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Agency Name</label>
                <input
                  type="text"
                  value={demoAgency}
                  onChange={(e) => setDemoAgency(e.target.value)}
                  placeholder="e.g. Summit Horizon Travels"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Work Email *</label>
                <input
                  required
                  type="email"
                  value={demoEmail}
                  onChange={(e) => setDemoEmail(e.target.value)}
                  placeholder="you@agency.com"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Phone / WhatsApp *</label>
                <input
                  required
                  type="tel"
                  value={demoPhone}
                  onChange={(e) => setDemoPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full min-h-[42px] px-3.5 font-mono rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Team Size</label>
                <select
                  value={demoTeamSize}
                  onChange={(e) => setDemoTeamSize(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-ink/20 bg-white focus:outline-none focus:border-marigold"
                >
                  <option value="1–5 staff">1–5 staff</option>
                  <option value="6–20 staff">6–20 staff</option>
                  <option value="21–50 staff">21–50 staff</option>
                  <option value="Multi-agency group">Multi-agency group</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Primary destinations or workflow needs
              </label>
              <textarea
                rows={3}
                value={demoMessage}
                onChange={(e) => setDemoMessage(e.target.value)}
                placeholder="Tell us if you need WhatsApp inbox, EMI billing, vendor payouts, or multi-branch setup..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-ink/20 bg-paper/40 focus:bg-white focus:outline-none focus:border-marigold"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-marigold hover:bg-marigold-deep disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              <span>{submitting ? 'Sending Request...' : 'Schedule Live Demo'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
