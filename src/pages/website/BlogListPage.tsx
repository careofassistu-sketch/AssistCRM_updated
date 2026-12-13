import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useWebsiteCms } from '../../context/WebsiteCmsContext';
import { useDynamicSeo } from '../../utils/seoMeta';
import { EditorialImage } from '../../components/website/WebsiteLayout';

export const BlogListPage: React.FC = () => {
  const { cms } = useWebsiteCms();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  useDynamicSeo(cms.pageSeo.blog, { brandName: cms.brandName });

  const categories = useMemo(() => {
    const unique = Array.from(new Set(cms.blogs.map((b) => b.category).filter(Boolean)));
    return ['All', ...unique];
  }, [cms.blogs]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cms.blogs.filter((post) => {
      if (selectedCategory !== 'All' && post.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q)
      );
    });
  }, [cms.blogs, selectedCategory, searchQuery]);

  const featuredPost =
    selectedCategory === 'All' && !searchQuery.trim()
      ? filteredPosts.find((p) => p.featured) ?? filteredPosts[0] ?? null
      : null;

  const gridPosts = featuredPost
    ? filteredPosts.filter((p) => p.id !== featuredPost.id)
    : filteredPosts;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-14">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <div className="text-sm font-medium text-marigold-deep">Editorial & Playbooks</div>
          <h1 className="font-display text-[clamp(2.25rem,4vw,3.35rem)] font-semibold leading-[1.1] tracking-tight text-ink text-balance">
            Practical guides for growing a modern travel agency.
          </h1>
          <p className="text-base text-slate-ink leading-relaxed">
            Insights on WhatsApp lead speed, itinerary templates, supplier margin control, and agency workflows.
          </p>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-ink absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles..."
            className="w-full min-h-[42px] pl-10 pr-4 text-sm rounded-xl border border-ink/20 bg-white focus:outline-none focus:border-marigold"
          />
        </div>
      </div>

      {/* Interactive Category Filter Controls (Functional buttons, not static pills) */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-paper-warm rounded-xl w-fit max-w-full">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === cat
                ? 'bg-white text-ink shadow-xs'
                : 'text-slate-ink hover:text-ink'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Featured Editorial Lead Story */}
      {featuredPost && (
        <article className="bg-white border border-ink/12 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <Link to={`/blog/${featuredPost.slug}`} className="lg:col-span-6 block">
            <EditorialImage
              src={featuredPost.coverImage}
              alt={featuredPost.title}
              priority
              aspectClassName="aspect-[4/3] lg:aspect-auto lg:h-full w-full"
              className="border-0"
            />
          </Link>
          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="text-xs text-slate-ink flex flex-wrap items-center gap-2">
                <span className="font-semibold text-marigold-deep">Featured</span>
                <span aria-hidden="true">·</span>
                <span>{featuredPost.category}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredPost.publishedAt}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredPost.readTimeMinutes} min read</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink leading-tight text-balance">
                <Link
                  to={`/blog/${featuredPost.slug}`}
                  className="hover:text-marigold-deep transition-colors"
                >
                  {featuredPost.title}
                </Link>
              </h2>
              <p className="text-sm sm:text-base text-slate-ink leading-relaxed">
                {featuredPost.excerpt}
              </p>
            </div>

            <div className="pt-5 border-t border-ink/10 flex items-center justify-between gap-4">
              <div className="text-xs text-slate-ink">
                <span className="font-semibold text-ink">{featuredPost.authorName}</span>
                <span aria-hidden="true"> · </span>
                <span>{featuredPost.authorRole}</span>
              </div>
              <Link
                to={`/blog/${featuredPost.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-marigold-deep whitespace-nowrap shrink-0"
              >
                <span>Read Article</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </article>
      )}

      {/* Articles Grid */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white border border-ink/12 rounded-2xl p-12 text-center space-y-2">
          <div className="font-display text-xl font-semibold text-ink">No matching articles</div>
          <p className="text-sm text-slate-ink">
            Try clearing your search or switching back to all categories.
          </p>
        </div>
      ) : gridPosts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {gridPosts.map((post) => (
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
                <div className="text-xs text-slate-ink flex flex-wrap items-center gap-2">
                  <span>{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.publishedAt}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.readTimeMinutes} min read</span>
                </div>
                <h2 className="font-display text-xl font-semibold text-ink leading-snug group-hover:text-marigold-deep transition-colors">
                  <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>
                <p className="text-sm text-slate-ink leading-relaxed">{post.excerpt}</p>
                <div className="pt-2 text-xs text-slate-ink mt-auto">
                  By <span className="font-medium text-ink">{post.authorName}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
};
