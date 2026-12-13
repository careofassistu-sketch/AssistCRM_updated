import React from 'react';
import type { SeoMeta, SeoRobotsDirective, SeoSchemaType } from '../../types/website';
import { WEBSITE_MEDIA_LIBRARY } from '../../utils/websiteMedia';

interface SeoEditorFieldsProps {
  seo: SeoMeta;
  onChange: (next: SeoMeta) => void;
  previewPath: string;
  compact?: boolean;
}

export const SeoEditorFields: React.FC<SeoEditorFieldsProps> = ({
  seo,
  onChange,
  previewPath,
  compact = false,
}) => {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://assistcrm4travel.com';
  const titleLen = seo.title.trim().length;
  const descLen = seo.description.trim().length;

  const titleHealth =
    titleLen === 0
      ? 'text-red-700'
      : titleLen >= 30 && titleLen <= 60
      ? 'text-pine'
      : 'text-marigold-deep';
  const descHealth =
    descLen === 0
      ? 'text-red-700'
      : descLen >= 120 && descLen <= 160
      ? 'text-pine'
      : 'text-marigold-deep';

  return (
    <div className="space-y-4 text-xs">
      {/* Live Search Engine Snippet Preview */}
      <div className="p-4 rounded-xl bg-paper border border-ink/12 space-y-1">
        <div className="text-[11px] font-medium text-slate-ink">Search Engine Snippet Preview</div>
        <div className="font-mono text-[11px] text-pine truncate">
          {seo.canonicalUrl.trim() || `${origin}${previewPath}`}
        </div>
        <div className="text-base font-medium text-[#1a0dab] leading-snug line-clamp-1">
          {seo.title || 'Untitled Page — Assist CRM 4Travel Agent'}
        </div>
        <div className="text-xs text-slate-ink leading-relaxed line-clamp-2">
          {seo.description || 'Add a 120–160 character meta description to control how this page appears in Google search results.'}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-2'} gap-3.5`}>
        <div className={compact ? '' : 'md:col-span-2'}>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="font-semibold text-ink">Meta Title (SEO Title) *</label>
            <span className={`font-mono text-[11px] tabular-nums ${titleHealth}`}>
              {titleLen} chars (recommended 30–60)
            </span>
          </div>
          <input
            type="text"
            value={seo.title}
            onChange={(e) => onChange({ ...seo, title: e.target.value })}
            placeholder="Assist CRM 4Travel Agent – Travel Agency CRM"
            className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
          />
        </div>

        <div className={compact ? '' : 'md:col-span-2'}>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="font-semibold text-ink">Meta Description *</label>
            <span className={`font-mono text-[11px] tabular-nums ${descHealth}`}>
              {descLen} chars (recommended 120–160)
            </span>
          </div>
          <textarea
            rows={2}
            value={seo.description}
            onChange={(e) => onChange({ ...seo, description: e.target.value })}
            placeholder="Summarize the page value clearly in 1–2 sentences..."
            className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
          />
        </div>

        <div className={compact ? '' : 'md:col-span-2'}>
          <label className="block font-semibold text-ink mb-1">
            Focus Keywords (comma-separated)
          </label>
          <input
            type="text"
            value={seo.keywords}
            onChange={(e) => onChange({ ...seo, keywords: e.target.value })}
            placeholder="travel agency CRM, tour operator software, itinerary builder"
            className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
          />
        </div>

        <div>
          <label className="block font-semibold text-ink mb-1">Search Engine Robots</label>
          <select
            value={seo.robots}
            onChange={(e) => onChange({ ...seo, robots: e.target.value as SeoRobotsDirective })}
            className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
          >
            <option value="index,follow">index, follow (Public Search)</option>
            <option value="noindex,follow">noindex, follow (Hide from Search)</option>
            <option value="noindex,nofollow">noindex, nofollow (Private)</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-ink mb-1">Schema.org Structured Data Type</label>
          <select
            value={seo.schemaType}
            onChange={(e) => onChange({ ...seo, schemaType: e.target.value as SeoSchemaType })}
            className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
          >
            <option value="SoftwareApplication">SoftwareApplication (Product Home)</option>
            <option value="WebPage">WebPage (General Page)</option>
            <option value="FAQPage">FAQPage (Pricing & FAQ)</option>
            <option value="Blog">Blog (Blog Listing)</option>
            <option value="Article">Article (Blog Post)</option>
            <option value="ContactPage">ContactPage (Contact & Demo)</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-ink mb-1">
            Canonical URL (optional — auto-fills if blank)
          </label>
          <input
            type="text"
            value={seo.canonicalUrl}
            onChange={(e) => onChange({ ...seo, canonicalUrl: e.target.value })}
            placeholder={`${origin}${previewPath}`}
            className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg bg-white"
          />
        </div>

        <div>
          <label className="block font-semibold text-ink mb-1">Twitter / X Card Format</label>
          <select
            value={seo.twitterCard}
            onChange={(e) =>
              onChange({
                ...seo,
                twitterCard: e.target.value === 'summary' ? 'summary' : 'summary_large_image',
              })
            }
            className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
          >
            <option value="summary_large_image">Summary Large Image</option>
            <option value="summary">Compact Summary</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-ink mb-1">OpenGraph Social Title</label>
          <input
            type="text"
            value={seo.ogTitle}
            onChange={(e) => onChange({ ...seo, ogTitle: e.target.value })}
            placeholder="Defaults to Meta Title if empty"
            className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
          />
        </div>

        <div>
          <label className="block font-semibold text-ink mb-1">OpenGraph Social Image</label>
          <select
            value={
              WEBSITE_MEDIA_LIBRARY.some((m) => m.key === seo.ogImage) ? seo.ogImage : '__custom__'
            }
            onChange={(e) => {
              if (e.target.value !== '__custom__') {
                onChange({ ...seo, ogImage: e.target.value });
              }
            }}
            className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
          >
            {WEBSITE_MEDIA_LIBRARY.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
            <option value="__custom__">Custom HTTPS Image URL</option>
          </select>
        </div>

        <div className={compact ? '' : 'md:col-span-2'}>
          <label className="block font-semibold text-ink mb-1">
            Custom OG Image URL (or selected library key)
          </label>
          <input
            type="text"
            value={seo.ogImage}
            onChange={(e) => onChange({ ...seo, ogImage: e.target.value })}
            placeholder="media:hero_desk or https://..."
            className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg bg-white"
          />
        </div>

        <div className={compact ? '' : 'md:col-span-2'}>
          <label className="block font-semibold text-ink mb-1">OpenGraph Social Description</label>
          <textarea
            rows={2}
            value={seo.ogDescription}
            onChange={(e) => onChange({ ...seo, ogDescription: e.target.value })}
            placeholder="Defaults to Meta Description if empty"
            className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
          />
        </div>
      </div>
    </div>
  );
};
