import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy } from 'lucide-react';
import { useWebsiteCms } from '../../context/WebsiteCmsContext';
import { useDynamicSeo } from '../../utils/seoMeta';
import {
  EditorialImage,
  StructuredArticleContent,
} from '../../components/website/WebsiteLayout';

export const BlogDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { cms } = useWebsiteCms();
  const [copied, setCopied] = useState(false);

  const post = cms.blogs.find((b) => b.slug === slug);

  useDynamicSeo(post?.seo ?? cms.pageSeo.blog, {
    brandName: cms.brandName,
    article: post
      ? {
          title: post.title,
          excerpt: post.excerpt,
          authorName: post.authorName,
          publishedAt: post.publishedAt,
          updatedAt: post.updatedAt,
          category: post.category,
        }
      : undefined,
  });

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-ink">Article Not Found</h1>
        <p className="text-sm text-slate-ink">
          This blog article may have been moved, renamed, or saved as a draft.
        </p>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Blog
        </Link>
      </div>
    );
  }

  const related = cms.blogs.filter((b) => b.id !== post.id).slice(0, 2);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <article className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-10">
      <div className="space-y-6">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-ink hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to all articles
        </Link>

        <div className="space-y-4">
          <div className="text-xs text-slate-ink flex flex-wrap items-center gap-2">
            <span className="font-semibold text-marigold-deep">{post.category}</span>
            <span aria-hidden="true">·</span>
            <span>Published {post.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span>{post.readTimeMinutes} min read</span>
          </div>

          <h1 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.12] tracking-tight text-ink text-balance">
            {post.title}
          </h1>

          <p className="text-base sm:text-lg text-slate-ink leading-relaxed max-w-[65ch]">
            {post.excerpt}
          </p>

          <div className="pt-4 border-t border-ink/10 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-ink">
              <span className="font-semibold text-ink">{post.authorName}</span>
              <span aria-hidden="true"> · </span>
              <span>{post.authorRole}</span>
            </div>
            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink/15 bg-white hover:bg-paper-warm text-xs font-medium text-ink transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-pine" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Link Copied' : 'Copy Article Link'}</span>
            </button>
          </div>
        </div>
      </div>

      <EditorialImage
        src={post.coverImage}
        alt={post.title}
        priority
        aspectClassName="aspect-[16/9]"
        className="rounded-2xl"
      />

      <div className="pt-2">
        <StructuredArticleContent content={post.content} />
      </div>

      {/* Article End CTA */}
      <div className="bg-ink text-white rounded-2xl p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-lg">
          <div className="font-display text-2xl font-semibold">
            Put this workflow into practice at your agency.
          </div>
          <p className="text-sm text-white/75">
            See how {cms.brandName} connects inquiries, itineraries, and supplier ledgers in one workspace.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-marigold hover:bg-marigold-deep text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
        >
          Book a Live Demo
        </Link>
      </div>

      {/* Related Articles */}
      {related.length > 0 && (
        <section className="pt-10 border-t border-ink/10 space-y-6">
          <h2 className="font-display text-2xl font-semibold text-ink">Continue Reading</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`/blog/${item.slug}`}
                className="group space-y-3 block"
              >
                <EditorialImage
                  src={item.coverImage}
                  alt={item.title}
                  aspectClassName="aspect-[16/10]"
                  className="rounded-xl"
                />
                <div className="text-xs text-slate-ink flex items-center gap-2">
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.readTimeMinutes} min read</span>
                </div>
                <div className="font-display text-lg font-semibold text-ink group-hover:text-marigold-deep transition-colors leading-snug">
                  {item.title}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
};
