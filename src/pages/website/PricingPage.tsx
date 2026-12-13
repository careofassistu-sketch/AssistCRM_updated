import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown } from 'lucide-react';
import { useWebsiteCms } from '../../context/WebsiteCmsContext';
import { useDynamicSeo } from '../../utils/seoMeta';

export const PricingPage: React.FC = () => {
  const { cms } = useWebsiteCms();
  const [openFaqId, setOpenFaqId] = useState<string | null>(cms.faqSection.items[0]?.id ?? null);

  useDynamicSeo(cms.pageSeo.pricing, {
    brandName: cms.brandName,
    faqItems: cms.faqSection.items,
  });

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-20">
      <div className="max-w-3xl space-y-4">
        <div className="text-sm font-medium text-marigold-deep">Transparent Plans</div>
        <h1 className="font-display text-[clamp(2.25rem,4vw,3.35rem)] font-semibold leading-[1.1] tracking-tight text-ink text-balance">
          {cms.pricingSection.heading}
        </h1>
        <p className="text-base sm:text-lg text-slate-ink leading-relaxed max-w-[65ch]">
          {cms.pricingSection.intro}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {cms.pricingSection.plans.map((plan) => (
          <div
            key={plan.id}
            className={`rounded-2xl p-8 flex flex-col justify-between gap-8 border ${
              plan.highlighted
                ? 'bg-ink text-white border-ink'
                : 'bg-white text-ink border-ink/12'
            }`}
          >
            <div className="space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-semibold">{plan.name}</h2>
                <p className={`text-xs ${plan.highlighted ? 'text-white/70' : 'text-slate-ink'}`}>
                  {plan.tagline}
                </p>
              </div>

              <div className="pb-6 border-b border-current/10">
                <div className="font-mono text-4xl font-semibold tabular-nums">
                  {plan.priceMonthly}
                </div>
                <div className={`text-xs mt-1.5 ${plan.highlighted ? 'text-white/70' : 'text-slate-ink'}`}>
                  {plan.billingNote}
                </div>
              </div>

              <ul className="space-y-3 text-sm">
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

      {/* FAQ Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10 border-t border-ink/10">
        <div className="lg:col-span-4 space-y-3">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink text-balance">
            {cms.faqSection.heading}
          </h2>
          <p className="text-sm text-slate-ink leading-relaxed">{cms.faqSection.intro}</p>
        </div>

        <div className="lg:col-span-8 divide-y divide-ink/10 border-y border-ink/10">
          {cms.faqSection.items.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div key={item.id} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  className="w-full flex items-center justify-between gap-4 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="font-display text-lg font-semibold text-ink">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-ink shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm text-slate-ink leading-relaxed max-w-[68ch]">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
