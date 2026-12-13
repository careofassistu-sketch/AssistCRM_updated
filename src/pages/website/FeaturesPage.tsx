import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useWebsiteCms } from '../../context/WebsiteCmsContext';
import { useDynamicSeo } from '../../utils/seoMeta';
import { EditorialImage } from '../../components/website/WebsiteLayout';

export const FeaturesPage: React.FC = () => {
  const { cms } = useWebsiteCms();

  useDynamicSeo(cms.pageSeo.features, { brandName: cms.brandName });

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-16">
      <div className="max-w-3xl space-y-4">
        <div className="text-sm font-medium text-marigold-deep">Platform Architecture</div>
        <h1 className="font-display text-[clamp(2.25rem,4vw,3.35rem)] font-semibold leading-[1.1] tracking-tight text-ink text-balance">
          {cms.featuresPage.heading}
        </h1>
        <p className="text-base sm:text-lg text-slate-ink leading-relaxed max-w-[65ch]">
          {cms.featuresPage.intro}
        </p>
      </div>

      <div className="divide-y divide-ink/10 border-t border-ink/10">
        {cms.featuresPage.chapters.map((chapter, idx) => {
          const reversed = idx % 2 === 1;
          return (
            <section
              key={chapter.id}
              className="py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
            >
              <div className={`lg:col-span-6 space-y-5 ${reversed ? 'lg:order-2' : ''}`}>
                <div className="text-xs text-slate-ink flex items-center gap-2">
                  <span className="font-mono font-semibold text-marigold-deep">
                    {chapter.indexLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{chapter.moduleName}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink text-balance">
                  {chapter.headline}
                </h2>
                <p className="text-sm sm:text-base text-slate-ink leading-relaxed max-w-[62ch]">
                  {chapter.description}
                </p>
                <ul className="space-y-2.5 pt-2">
                  {chapter.highlights.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-ink/90">
                      <Check className="w-4 h-4 text-pine shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`lg:col-span-6 ${reversed ? 'lg:order-1' : ''}`}>
                <EditorialImage
                  src={chapter.image || 'media:feature_itinerary'}
                  alt={chapter.headline}
                  aspectClassName="aspect-[4/3]"
                  className="rounded-2xl"
                />
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom Conversion Block */}
      <div className="bg-ink text-white rounded-2xl p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-balance">
            See every module running live with sample tour data.
          </h2>
          <p className="text-sm text-white/75 leading-relaxed">
            Book a guided session or explore how multi-tenant agency desks manage bookings end to end.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-marigold hover:bg-marigold-deep text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>Request Live Demo</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
