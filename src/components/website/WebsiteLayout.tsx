import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, PenSquare, X } from 'lucide-react';
import { useWebsiteCms } from '../../context/WebsiteCmsContext';
import { useAuth } from '../../context/AuthContext';
import { resolveWebsiteMediaUrl, sanitizeSafeHref, sanitizeSafeLogoUrl } from '../../utils/websiteMedia';

export const EditorialImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  priority?: boolean;
}> = ({ src, alt, className = '', aspectClassName = 'aspect-[16/9]', priority = false }) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveWebsiteMediaUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  return (
    <div
      className={`relative overflow-hidden bg-paper-warm border border-ink/10 ${aspectClassName} ${className}`}
    >
      {!failed ? (
        <img
          src={resolved}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-paper-warm via-paper to-ink/5">
          <div className="font-display text-base font-semibold text-ink max-w-xs">{alt}</div>
        </div>
      )}
    </div>
  );
};

/**
 * Safely renders structured blog prose (## Heading, ### Subheading, - Bullet, > Quote, paragraphs)
 * purely via React JSX nodes without dangerouslySetInnerHTML.
 */
export const StructuredArticleContent: React.FC<{ content: string }> = ({ content }) => {
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6 text-[16px] leading-[1.75] text-ink/90">
      {blocks.map((block, index) => {
        if (block.startsWith('## ')) {
          return (
            <h2
              key={index}
              className="font-display text-2xl sm:text-[28px] font-semibold text-ink tracking-tight pt-4 text-balance"
            >
              {block.slice(3).trim()}
            </h2>
          );
        }
        if (block.startsWith('### ')) {
          return (
            <h3
              key={index}
              className="font-display text-xl font-semibold text-ink tracking-tight pt-2 text-balance"
            >
              {block.slice(4).trim()}
            </h3>
          );
        }
        if (block.startsWith('> ')) {
          return (
            <blockquote
              key={index}
              className="bg-paper-warm border border-ink/10 rounded-xl p-6 font-display text-lg sm:text-xl text-ink leading-relaxed"
            >
              {block
                .split('\n')
                .map((l) => l.replace(/^>\s?/, ''))
                .join(' ')}
            </blockquote>
          );
        }
        const lines = block.split('\n').map((l) => l.trim());
        if (lines.every((l) => l.startsWith('- ') || l.startsWith('* '))) {
          return (
            <ul key={index} className="space-y-2.5 pl-5 list-disc marker:text-marigold-deep">
              {lines.map((item, i) => (
                <li key={i} className="pl-1">
                  {item.slice(2).trim()}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="max-w-[70ch]">
            {block}
          </p>
        );
      })}
    </div>
  );
};

export const WebsiteLayout: React.FC = () => {
  const { cms } = useWebsiteCms();
  const { superAdminUser } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const safeLogoUrl = sanitizeSafeLogoUrl(cms.logoUrl);
  const brandTagline = String(cms.brandTagline || '').trim();

  useEffect(() => {
    setLogoFailed(false);
  }, [safeLogoUrl]);

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const ctaHref = sanitizeSafeHref(cms.headerCtaUrl, '/contact');
  const isExternalCta = /^https?:\/\//i.test(ctaHref);

  const navItems = [
    { to: '/features', label: 'Features' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/blog', label: 'Blog' },
    { to: '/marketplace', label: 'Marketplace' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 min-h-[4.5rem] py-2 bg-paper/95 backdrop-blur-sm border-b border-ink/10 flex items-center">
        <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Brand logo (or wordmark) with editable one-liner below */}
          <Link
            to="/"
            className="flex flex-col items-start justify-center min-w-0 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold rounded"
          >
            {safeLogoUrl && !logoFailed ? (
              <img
                src={safeLogoUrl}
                alt={cms.brandName}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-8 sm:h-9 w-auto max-w-[190px] object-contain object-left"
              />
            ) : (
              <span className="font-display text-lg font-semibold tracking-tight text-ink whitespace-nowrap leading-tight">
                {cms.brandName}
              </span>
            )}
            {brandTagline && (
              <span className="text-[11px] leading-tight font-medium text-slate-ink mt-0.5 truncate max-w-[220px] sm:max-w-[280px]">
                {brandTagline}
              </span>
            )}
          </Link>

          {/* Zone 2: 5 clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-ink"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1 transition-colors hover:text-ink hover:underline underline-offset-4 ${
                    isActive ? 'text-ink underline' : ''
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Single primary action (plus mobile menu trigger on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            {isExternalCta ? (
              <a
                href={ctaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-ink hover:bg-ink-soft rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {cms.headerCtaLabel}
              </a>
            ) : (
              <Link
                to={ctaHref}
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-ink hover:bg-ink-soft rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {cms.headerCtaLabel}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-ink/15 text-ink hover:bg-paper-warm"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-ink/10 px-4 py-4 space-y-2 shadow-sm">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive ? 'bg-paper text-ink font-semibold' : 'text-slate-ink hover:bg-paper/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2 border-t border-ink/10">
              <Link
                to={ctaHref}
                className="flex items-center justify-center w-full min-h-[44px] rounded-lg bg-ink text-white text-sm font-semibold"
              >
                {cms.headerCtaLabel}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-ink text-white border-t border-white/10 mt-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="md:col-span-5 space-y-3">
              <div className="flex flex-col items-start">
                {safeLogoUrl && !logoFailed ? (
                  <div className="inline-flex items-center bg-white/95 px-2.5 py-1.5 rounded-lg">
                    <img
                      src={safeLogoUrl}
                      alt={cms.brandName}
                      referrerPolicy="no-referrer"
                      className="h-8 w-auto max-w-[180px] object-contain object-left"
                    />
                  </div>
                ) : (
                  <div className="font-display text-xl font-semibold text-white">{cms.brandName}</div>
                )}
                {brandTagline && (
                  <div className="text-xs font-medium text-marigold-soft mt-1.5">{brandTagline}</div>
                )}
              </div>
              <p className="text-sm text-white/70 leading-relaxed max-w-md">{cms.footer.summary}</p>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-sm">
              <div className="font-semibold text-white">Product</div>
              <ul className="space-y-2 text-white/70">
                <li>
                  <Link to="/features" className="hover:text-white transition-colors">
                    Features
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-white transition-colors">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link to="/blog" className="hover:text-white transition-colors">
                    Blog & Playbooks
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-white transition-colors">
                    Book a Demo
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-sm">
              <div className="font-semibold text-white">Portals</div>
              <ul className="space-y-2 text-white/70">
                <li>
                  <Link to="/login" className="hover:text-white transition-colors">
                    Agency Staff Login
                  </Link>
                </li>
                <li>
                  <Link to="/marketplace" className="hover:text-white transition-colors">
                    Tour Marketplace
                  </Link>
                </li>
                <li>
                  <Link to="/super-admin/website" className="hover:text-white transition-colors">
                    Website CMS & SEO
                  </Link>
                </li>
                <li>
                  <a
                    href="/sitemap.xml"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    XML Sitemap
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-sm">
              <div className="font-semibold text-white">Contact</div>
              <div className="space-y-1.5 text-white/70">
                <div>{cms.contactPage.email}</div>
                <div className="font-mono text-xs">{cms.contactPage.phone}</div>
                <div className="text-xs leading-relaxed text-white/60">
                  {cms.contactPage.officeAddress}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/60">
            <div>{cms.footer.copyright}</div>
            <div>{cms.contactPage.businessHours}</div>
          </div>
        </div>
      </footer>

      {/* Discreet Floating Edit Trigger (only visible when signed in as Super Admin) */}
      {superAdminUser && (
        <Link
          to="/super-admin/website"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold shadow-lg transition-colors"
        >
          <PenSquare className="w-4 h-4" />
          <span>Edit Content & SEO</span>
        </Link>
      )}
    </div>
  );
};
