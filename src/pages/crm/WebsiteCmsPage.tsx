import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  Inbox,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWebsiteCms } from '../../context/WebsiteCmsContext';
import type {
  BlogPost,
  SeoMeta,
  WebsiteCmsData,
  WebsiteDemoRequest,
  WebsitePageKey,
} from '../../types/website';
import { sanitizeSafeLogoUrl, WEBSITE_MEDIA_LIBRARY } from '../../utils/websiteMedia';
import { SeoEditorFields } from '../../components/cms/SeoEditorFields';
import { StructuredArticleContent } from '../../components/website/WebsiteLayout';

type StudioTab = 'content' | 'blogs' | 'seo' | 'leads';
type ContentSection =
  | 'hero'
  | 'stats'
  | 'capabilities'
  | 'workflow'
  | 'cases'
  | 'pricing'
  | 'faq'
  | 'features'
  | 'contact';

const PAGE_SEO_META_LIST: { key: WebsitePageKey; label: string; path: string }[] = [
  { key: 'home', label: 'Home Page', path: '/' },
  { key: 'features', label: 'Features Page', path: '/features' },
  { key: 'pricing', label: 'Pricing & FAQ Page', path: '/pricing' },
  { key: 'blog', label: 'Blog Index Page', path: '/blog' },
  { key: 'contact', label: 'Contact & Demo Page', path: '/contact' },
];

function createEmptyBlogDraft(): Omit<BlogPost, 'id' | 'updatedAt'> {
  const today = new Date().toISOString().slice(0, 10);
  return {
    slug: '',
    title: '',
    excerpt: '',
    content: '',
    category: 'Sales Operations',
    authorName: 'Editorial Team',
    authorRole: 'Assist CRM Team',
    coverImage: 'media:blog_whatsapp',
    readTimeMinutes: 5,
    status: 'published',
    featured: false,
    publishedAt: today,
    seo: {
      title: '',
      description: '',
      keywords: '',
      canonicalUrl: '',
      robots: 'index,follow',
      ogTitle: '',
      ogDescription: '',
      ogImage: 'media:blog_whatsapp',
      twitterCard: 'summary_large_image',
      schemaType: 'Article',
    },
  };
}

export const WebsiteCmsPage: React.FC = () => {
  const { superAdminToken, logoutSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const {
    cms: publicCms,
    fetchAdminCms,
    saveCms,
    createBlogPost,
    updateBlogPost,
    deleteBlogPost,
    updateDemoRequestStatus,
    deleteDemoRequest,
  } = useWebsiteCms();

  const [activeTab, setActiveTab] = useState<StudioTab>('content');
  const [contentSection, setContentSection] = useState<ContentSection>('hero');
  const [selectedSeoPage, setSelectedSeoPage] = useState<WebsitePageKey>('home');

  const [draft, setDraft] = useState<WebsiteCmsData>(publicCms);
  const [demoRequests, setDemoRequests] = useState<WebsiteDemoRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Blog editor modal state
  const [blogModalOpen, setBlogModalOpen] = useState(false);
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogForm, setBlogForm] = useState<Omit<BlogPost, 'id' | 'updatedAt'>>(
    createEmptyBlogDraft()
  );
  const [blogEditorTab, setBlogEditorTab] = useState<'write' | 'preview' | 'seo'>('write');
  const [savingBlog, setSavingBlog] = useState(false);
  const [blogError, setBlogError] = useState<string | null>(null);

  const handleUnauthorized = useCallback(
    async (msg?: string) => {
      await logoutSuperAdmin();
      navigate('/super-admin/login', {
        replace: true,
        state: {
          from: '/super-admin/website',
          reason: msg || 'Your Super Admin session expired. Please sign in again.',
        },
      });
    },
    [logoutSuperAdmin, navigate]
  );

  const loadAdminCms = useCallback(async () => {
    if (!superAdminToken) return;
    setLoading(true);
    setError(null);
    const res = await fetchAdminCms(superAdminToken);
    if (res.unauthorized) {
      await handleUnauthorized(res.error);
      return;
    }
    if (res.ok && res.cms) {
      setDraft(res.cms);
      setDemoRequests(res.demoRequests ?? []);
    } else if (res.error) {
      setError(res.error);
    }
    setLoading(false);
  }, [superAdminToken, fetchAdminCms, handleUnauthorized]);

  useEffect(() => {
    void loadAdminCms();
  }, [loadAdminCms]);

  const flashNotice = (msg: string) => {
    setError(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 6000);
  };

  const handleSaveSite = async () => {
    if (!superAdminToken) return;
    setSaving(true);
    setError(null);
    const res = await saveCms(superAdminToken, draft);
    setSaving(false);
    if (res.unauthorized) {
      await handleUnauthorized(res.error);
      return;
    }
    if (!res.ok || !res.cms) {
      setError(res.error || 'Could not save website changes.');
      return;
    }
    setDraft(res.cms);
    flashNotice('Website content and SEO settings saved and published live.');
  };

  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoUploadError(null);

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setLogoUploadError('Please upload a PNG, JPG, or WebP logo image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoUploadError('Logo file must be 2 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        setLogoUploadError('Could not read logo file.');
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxWidth = 480;
        const maxHeight = 160;
        const scale = Math.min(1, maxWidth / Math.max(1, img.width), maxHeight / Math.max(1, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setLogoUploadError('Browser canvas is unavailable for image processing.');
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputType = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        const optimized =
          outputType === 'image/jpeg'
            ? canvas.toDataURL('image/jpeg', 0.9)
            : canvas.toDataURL('image/png');
        const safeUrl = sanitizeSafeLogoUrl(optimized);
        if (!safeUrl) {
          setLogoUploadError('Processed logo is too large. Please use a smaller PNG/WebP image.');
          return;
        }
        setDraft((prev) => ({ ...prev, logoUrl: safeUrl }));
      };
      img.onerror = () => {
        setLogoUploadError('Invalid image file. Please select a valid PNG, JPG, or WebP image.');
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      setLogoUploadError('Failed to read the selected logo file.');
    };
    reader.readAsDataURL(file);
  };

  const openNewBlog = () => {
    setEditingBlogId(null);
    setBlogForm(createEmptyBlogDraft());
    setBlogError(null);
    setBlogEditorTab('write');
    setBlogModalOpen(true);
  };

  const openEditBlog = (post: BlogPost) => {
    setEditingBlogId(post.id);
    setBlogError(null);
    setBlogForm({
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      category: post.category,
      authorName: post.authorName,
      authorRole: post.authorRole,
      coverImage: post.coverImage,
      readTimeMinutes: post.readTimeMinutes,
      status: post.status,
      featured: post.featured,
      publishedAt: post.publishedAt,
      seo: { ...post.seo },
    });
    setBlogEditorTab('write');
    setBlogModalOpen(true);
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!superAdminToken) return;
    if (!blogForm.title.trim() || !blogForm.content.trim()) {
      setBlogError('Blog title and article content are required.');
      setBlogEditorTab('write');
      return;
    }

    const preparedSeo: SeoMeta = {
      ...blogForm.seo,
      title: blogForm.seo.title.trim() || `${blogForm.title.trim().slice(0, 48)} | Assist CRM`,
      description:
        blogForm.seo.description.trim() ||
        blogForm.excerpt.trim().slice(0, 158) ||
        blogForm.content.trim().slice(0, 158),
      ogTitle: blogForm.seo.ogTitle.trim() || blogForm.title.trim(),
      ogDescription: blogForm.seo.ogDescription.trim() || blogForm.excerpt.trim(),
      ogImage: blogForm.seo.ogImage.trim() || blogForm.coverImage,
    };

    setSavingBlog(true);
    setBlogError(null);
    setError(null);
    const payload = { ...blogForm, seo: preparedSeo };
    const res = editingBlogId
      ? await updateBlogPost(superAdminToken, editingBlogId, payload)
      : await createBlogPost(superAdminToken, payload);
    setSavingBlog(false);

    if (res.unauthorized) {
      await handleUnauthorized(res.error);
      return;
    }

    if (!res.ok || !res.cms) {
      setBlogError(res.error || 'Could not save blog post.');
      return;
    }

    setDraft(res.cms);
    setBlogModalOpen(false);
    flashNotice(
      editingBlogId
        ? `Blog post "${blogForm.title.trim()}" updated.`
        : `Blog post "${blogForm.title.trim()}" created and ${blogForm.status === 'published' ? 'published' : 'saved as draft'}.`
    );
  };

  const handleDeleteBlog = async (post: BlogPost) => {
    if (!superAdminToken) return;
    const res = await deleteBlogPost(superAdminToken, post.id);
    if (res.unauthorized) {
      await handleUnauthorized(res.error);
      return;
    }
    if (!res.ok || !res.cms) {
      setError(res.error || 'Could not delete blog post.');
      return;
    }
    setDraft(res.cms);
    flashNotice(`Deleted blog post "${post.title}".`);
  };

  const handleChangeLeadStatus = async (id: string, status: WebsiteDemoRequest['status']) => {
    if (!superAdminToken) return;
    const res = await updateDemoRequestStatus(superAdminToken, id, status);
    if (res.unauthorized) {
      await handleUnauthorized(res.error);
      return;
    }
    if (!res.ok) {
      setError(res.error || 'Could not update demo request status.');
      return;
    }
    setDemoRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const handleRemoveLead = async (id: string) => {
    if (!superAdminToken) return;
    const res = await deleteDemoRequest(superAdminToken, id);
    if (res.unauthorized) {
      await handleUnauthorized(res.error);
      return;
    }
    if (!res.ok) {
      setError(res.error || 'Could not remove demo request.');
      return;
    }
    setDemoRequests((prev) => prev.filter((r) => r.id !== id));
  };

  if (loading) {
    return (
      <div className="bg-white border border-ink/12 rounded-xl p-8 text-xs text-slate-ink">
        Loading Website CMS, Blogs, and SEO Studio...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">
            Website CMS, Blog &amp; SEO Studio
          </h1>
          <p className="text-xs text-slate-ink mt-1 max-w-2xl">
            Modify any section of the Assist CRM 4Travel Agent website, publish SEO-optimized blog posts, configure per-page metadata, and review incoming demo requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-ink/20 bg-white hover:bg-paper text-ink text-xs font-semibold"
          >
            <ExternalLink className="w-3.5 h-3.5 text-marigold-deep" />
            View Live Website
          </Link>
          <button
            type="button"
            onClick={handleSaveSite}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-marigold hover:bg-marigold-deep disabled:opacity-50 text-white text-xs font-semibold"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Publishing...' : 'Save & Publish Changes'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-pine/10 border border-pine/25 text-pine text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadAdminCms()}
            className="px-3 py-1 rounded-lg border border-red-300 bg-white hover:bg-red-50 text-red-800 font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Primary Studio Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-ink/12 rounded-xl w-fit">
        {[
          { id: 'content', label: 'Site Content Editor', icon: Globe },
          { id: 'blogs', label: `Blog Manager (${draft.blogs.length})`, icon: FileText },
          { id: 'seo', label: 'Page-Wise SEO Settings', icon: Search },
          { id: 'leads', label: `Demo Requests (${demoRequests.length})`, icon: Inbox },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as StudioTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                active ? 'bg-ink text-white' : 'text-slate-ink hover:text-ink hover:bg-paper'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SITE CONTENT EDITOR */}
      {activeTab === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Section Switcher */}
          <div className="lg:col-span-3 bg-white border border-ink/12 rounded-xl p-2 space-y-1 text-xs">
            {[
              { id: 'hero', label: 'Brand, Header & Hero' },
              { id: 'stats', label: 'Proof Metrics Strip' },
              { id: 'capabilities', label: 'Capabilities Bento Grid' },
              { id: 'workflow', label: '4-Step Workflow' },
              { id: 'cases', label: 'Agency Case Studies' },
              { id: 'pricing', label: 'Pricing Plans' },
              { id: 'faq', label: 'FAQ Items' },
              { id: 'features', label: 'Features Page Chapters' },
              { id: 'contact', label: 'Contact & Footer' },
            ].map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setContentSection(sec.id as ContentSection)}
                className={`w-full text-left px-3 py-2.5 rounded-lg font-medium transition-colors ${
                  contentSection === sec.id
                    ? 'bg-ink text-white font-semibold'
                    : 'text-slate-ink hover:bg-paper hover:text-ink'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          {/* Active Section Form */}
          <div className="lg:col-span-9 bg-white border border-ink/12 rounded-xl p-6 space-y-5 text-xs">
            {contentSection === 'hero' && (
              <div className="space-y-4">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Brand Logo, One-Liner, Top Bar CTA &amp; Hero Section
                </h2>

                {/* Website Logo & One-Liner Editor */}
                <div className="p-4 rounded-xl border border-ink/12 bg-paper/50 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-ink">Website Logo &amp; One-Liner</div>
                      <p className="text-[11px] text-slate-ink mt-0.5">
                        Upload your logo (PNG, JPG, or WebP) or paste an image URL, and customize the one-liner displayed right below it in the header and footer.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink hover:bg-ink-soft text-white font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Logo</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleLogoFileUpload}
                          className="hidden"
                        />
                      </label>
                      {draft.logoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setLogoUploadError(null);
                            setDraft({ ...draft, logoUrl: '' });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 font-semibold"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remove Logo
                        </button>
                      )}
                    </div>
                  </div>

                  {logoUploadError && (
                    <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px]">
                      {logoUploadError}
                    </div>
                  )}

                  {/* Live Header Brand Preview */}
                  <div className="p-3.5 rounded-lg bg-paper border border-ink/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-col items-start">
                      <span className="text-[10px] uppercase tracking-wider text-slate-ink mb-1.5">
                        Live Header Preview
                      </span>
                      {sanitizeSafeLogoUrl(draft.logoUrl) ? (
                        <img
                          src={sanitizeSafeLogoUrl(draft.logoUrl)}
                          alt={draft.brandName}
                          className="h-9 w-auto max-w-[190px] object-contain object-left"
                        />
                      ) : (
                        <span className="font-display text-lg font-semibold tracking-tight text-ink leading-tight">
                          {draft.brandName || 'Assist CRM 4Travel Agent'}
                        </span>
                      )}
                      {String(draft.brandTagline || '').trim() && (
                        <span className="text-[11px] font-medium text-slate-ink mt-0.5">
                          {draft.brandTagline}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-ink">
                      Click <strong>Save &amp; Publish Changes</strong> above to make this live.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        One-Liner Below Logo
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={draft.brandTagline || ''}
                        onChange={(e) => setDraft({ ...draft, brandTagline: e.target.value })}
                        placeholder="e.g. Complete Operations CRM for Travel Agencies"
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        Logo Image URL (or Upload above)
                      </label>
                      <input
                        type="text"
                        value={
                          draft.logoUrl?.startsWith('data:image/')
                            ? ''
                            : draft.logoUrl || ''
                        }
                        onChange={(e) => {
                          setLogoUploadError(null);
                          setDraft({ ...draft, logoUrl: e.target.value });
                        }}
                        placeholder={
                          draft.logoUrl?.startsWith('data:image/')
                            ? 'Uploaded logo active (paste URL here to replace)'
                            : 'https://yourdomain.com/logo.png'
                        }
                        className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-semibold text-ink mb-1">Brand Name (Alt &amp; Fallback)</label>
                    <input
                      type="text"
                      value={draft.brandName}
                      onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Header CTA Label</label>
                    <input
                      type="text"
                      value={draft.headerCtaLabel}
                      onChange={(e) => setDraft({ ...draft, headerCtaLabel: e.target.value })}
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Header CTA Link</label>
                    <input
                      type="text"
                      value={draft.headerCtaUrl}
                      onChange={(e) => setDraft({ ...draft, headerCtaUrl: e.target.value })}
                      className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Hero Eyebrow Lead-In</label>
                  <input
                    type="text"
                    value={draft.hero.eyebrow}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, eyebrow: e.target.value } })
                    }
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Hero Headline (H1)</label>
                  <textarea
                    rows={2}
                    value={draft.hero.headline}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, headline: e.target.value } })
                    }
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Hero Subheadline</label>
                  <textarea
                    rows={3}
                    value={draft.hero.subheadline}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, subheadline: e.target.value } })
                    }
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-ink mb-1">Primary CTA Label</label>
                    <input
                      type="text"
                      value={draft.hero.primaryCtaLabel}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          hero: { ...draft.hero, primaryCtaLabel: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Primary CTA URL</label>
                    <input
                      type="text"
                      value={draft.hero.primaryCtaUrl}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          hero: { ...draft.hero, primaryCtaUrl: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Secondary CTA Label</label>
                    <input
                      type="text"
                      value={draft.hero.secondaryCtaLabel}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          hero: { ...draft.hero, secondaryCtaLabel: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Secondary CTA URL</label>
                    <input
                      type="text"
                      value={draft.hero.secondaryCtaUrl}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          hero: { ...draft.hero, secondaryCtaUrl: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-ink mb-1">
                      Hero Image (Built-In Library)
                    </label>
                    <select
                      value={
                        WEBSITE_MEDIA_LIBRARY.some((m) => m.key === draft.hero.heroImage)
                          ? draft.hero.heroImage
                          : '__custom__'
                      }
                      onChange={(e) => {
                        if (e.target.value !== '__custom__') {
                          setDraft({
                            ...draft,
                            hero: { ...draft.hero, heroImage: e.target.value },
                          });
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
                  <div>
                    <label className="block font-semibold text-ink mb-1">
                      Hero Image Key or Custom HTTPS URL
                    </label>
                    <input
                      type="text"
                      value={draft.hero.heroImage}
                      onChange={(e) =>
                        setDraft({ ...draft, hero: { ...draft.hero, heroImage: e.target.value } })
                      }
                      className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Hero Trust Note</label>
                  <textarea
                    rows={2}
                    value={draft.hero.trustNote}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, trustNote: e.target.value } })
                    }
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
              </div>
            )}

            {contentSection === 'stats' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Quantitative Proof Strip ({draft.proofStats.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        proofStats: [
                          ...draft.proofStats,
                          {
                            id: `stat-${Date.now()}`,
                            value: '99%',
                            label: 'New Metric Title',
                            context: 'Explain the operational context behind this number.',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-ink/15 bg-paper hover:bg-paper-warm font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Metric
                  </button>
                </div>

                <div className="space-y-3">
                  {draft.proofStats.map((stat, idx) => (
                    <div
                      key={stat.id}
                      className="p-4 rounded-xl bg-paper/60 border border-ink/10 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink">Metric #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              proofStats: draft.proofStats.filter((s) => s.id !== stat.id),
                            })
                          }
                          className="text-red-700 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={stat.value}
                          onChange={(e) => {
                            const next = [...draft.proofStats];
                            next[idx] = { ...stat, value: e.target.value };
                            setDraft({ ...draft, proofStats: next });
                          }}
                          placeholder="Value (e.g. 4 min)"
                          className="px-3 py-2 font-mono border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={stat.label}
                          onChange={(e) => {
                            const next = [...draft.proofStats];
                            next[idx] = { ...stat, label: e.target.value };
                            setDraft({ ...draft, proofStats: next });
                          }}
                          placeholder="Metric Label"
                          className="sm:col-span-2 px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                      </div>
                      <input
                        type="text"
                        value={stat.context}
                        onChange={(e) => {
                          const next = [...draft.proofStats];
                          next[idx] = { ...stat, context: e.target.value };
                          setDraft({ ...draft, proofStats: next });
                        }}
                        placeholder="Supporting context"
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {contentSection === 'capabilities' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Core Capabilities Bento Grid
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        capabilitiesSection: {
                          ...draft.capabilitiesSection,
                          items: [
                            ...draft.capabilitiesSection.items,
                            {
                              id: `cap-${Date.now()}`,
                              indexLabel: `0${draft.capabilitiesSection.items.length + 1}.`,
                              title: 'New Capability',
                              summary: 'Describe what this CRM capability solves for travel teams.',
                              outcome: 'Measurable operational outcome.',
                              spanWide: false,
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-ink/15 bg-paper hover:bg-paper-warm font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Card
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block font-semibold text-ink mb-1">Section Heading</label>
                    <input
                      type="text"
                      value={draft.capabilitiesSection.heading}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          capabilitiesSection: {
                            ...draft.capabilitiesSection,
                            heading: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Section Intro</label>
                    <textarea
                      rows={2}
                      value={draft.capabilitiesSection.intro}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          capabilitiesSection: {
                            ...draft.capabilitiesSection,
                            intro: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  {draft.capabilitiesSection.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-paper/60 border border-ink/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">
                          {item.indexLabel} {item.title}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              capabilitiesSection: {
                                ...draft.capabilitiesSection,
                                items: draft.capabilitiesSection.items.filter(
                                  (c) => c.id !== item.id
                                ),
                              },
                            })
                          }
                          className="text-red-700 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <input
                          type="text"
                          value={item.indexLabel}
                          onChange={(e) => {
                            const next = [...draft.capabilitiesSection.items];
                            next[idx] = { ...item, indexLabel: e.target.value };
                            setDraft({
                              ...draft,
                              capabilitiesSection: { ...draft.capabilitiesSection, items: next },
                            });
                          }}
                          placeholder="01."
                          className="px-3 py-2 font-mono border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const next = [...draft.capabilitiesSection.items];
                            next[idx] = { ...item, title: e.target.value };
                            setDraft({
                              ...draft,
                              capabilitiesSection: { ...draft.capabilitiesSection, items: next },
                            });
                          }}
                          placeholder="Capability Title"
                          className="sm:col-span-3 px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={item.summary}
                        onChange={(e) => {
                          const next = [...draft.capabilitiesSection.items];
                          next[idx] = { ...item, summary: e.target.value };
                          setDraft({
                            ...draft,
                            capabilitiesSection: { ...draft.capabilitiesSection, items: next },
                          });
                        }}
                        placeholder="Capability Summary"
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                        <input
                          type="text"
                          value={item.outcome}
                          onChange={(e) => {
                            const next = [...draft.capabilitiesSection.items];
                            next[idx] = { ...item, outcome: e.target.value };
                            setDraft({
                              ...draft,
                              capabilitiesSection: { ...draft.capabilitiesSection, items: next },
                            });
                          }}
                          placeholder="Outcome highlight"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(item.spanWide)}
                            onChange={(e) => {
                              const next = [...draft.capabilitiesSection.items];
                              next[idx] = { ...item, spanWide: e.target.checked };
                              setDraft({
                                ...draft,
                                capabilitiesSection: { ...draft.capabilitiesSection, items: next },
                              });
                            }}
                          />
                          <span>Wide Bento Span (7 columns)</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {contentSection === 'workflow' && (
              <div className="space-y-4">
                <h2 className="font-display text-lg font-semibold text-ink">
                  4-Step Booking Workflow Showcase
                </h2>
                <div>
                  <label className="block font-semibold text-ink mb-1">Heading</label>
                  <input
                    type="text"
                    value={draft.workflowShowcase.heading}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        workflowShowcase: { ...draft.workflowShowcase, heading: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-ink mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={draft.workflowShowcase.description}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        workflowShowcase: {
                          ...draft.workflowShowcase,
                          description: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-ink mb-1">Workflow Image Key / URL</label>
                  <input
                    type="text"
                    value={draft.workflowShowcase.image}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        workflowShowcase: { ...draft.workflowShowcase, image: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div className="space-y-3">
                  {draft.workflowShowcase.steps.map((st, idx) => (
                    <div
                      key={st.id}
                      className="p-4 rounded-xl bg-paper/60 border border-ink/10 space-y-2.5"
                    >
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) => {
                          const next = [...draft.workflowShowcase.steps];
                          next[idx] = { ...st, label: e.target.value };
                          setDraft({
                            ...draft,
                            workflowShowcase: { ...draft.workflowShowcase, steps: next },
                          });
                        }}
                        className="w-full px-3 py-2 font-semibold border border-ink/20 rounded-lg bg-white"
                      />
                      <textarea
                        rows={2}
                        value={st.detail}
                        onChange={(e) => {
                          const next = [...draft.workflowShowcase.steps];
                          next[idx] = { ...st, detail: e.target.value };
                          setDraft({
                            ...draft,
                            workflowShowcase: { ...draft.workflowShowcase, steps: next },
                          });
                        }}
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {contentSection === 'cases' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Agency Case Studies &amp; Testimonials
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        caseStudiesSection: {
                          ...draft.caseStudiesSection,
                          items: [
                            ...draft.caseStudiesSection.items,
                            {
                              id: `case-${Date.now()}`,
                              agencyName: 'New Travel Agency',
                              location: 'City / Region',
                              metric: '2x faster bookings',
                              metricContext: 'Measured over peak season',
                              quote: 'Share the customer outcome story here.',
                              authorName: 'Founder Name',
                              authorRole: 'Managing Director',
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-ink/15 bg-paper hover:bg-paper-warm font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Case Study
                  </button>
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Section Heading</label>
                  <input
                    type="text"
                    value={draft.caseStudiesSection.heading}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        caseStudiesSection: {
                          ...draft.caseStudiesSection,
                          heading: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>

                <div className="space-y-3">
                  {draft.caseStudiesSection.items.map((cs, idx) => (
                    <div
                      key={cs.id}
                      className="p-4 rounded-xl bg-paper/60 border border-ink/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">{cs.agencyName}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              caseStudiesSection: {
                                ...draft.caseStudiesSection,
                                items: draft.caseStudiesSection.items.filter((i) => i.id !== cs.id),
                              },
                            })
                          }
                          className="text-red-700 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={cs.agencyName}
                          onChange={(e) => {
                            const next = [...draft.caseStudiesSection.items];
                            next[idx] = { ...cs, agencyName: e.target.value };
                            setDraft({
                              ...draft,
                              caseStudiesSection: { ...draft.caseStudiesSection, items: next },
                            });
                          }}
                          placeholder="Agency Name"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={cs.location}
                          onChange={(e) => {
                            const next = [...draft.caseStudiesSection.items];
                            next[idx] = { ...cs, location: e.target.value };
                            setDraft({
                              ...draft,
                              caseStudiesSection: { ...draft.caseStudiesSection, items: next },
                            });
                          }}
                          placeholder="Location / Specialty"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={cs.metric}
                          onChange={(e) => {
                            const next = [...draft.caseStudiesSection.items];
                            next[idx] = { ...cs, metric: e.target.value };
                            setDraft({
                              ...draft,
                              caseStudiesSection: { ...draft.caseStudiesSection, items: next },
                            });
                          }}
                          placeholder="Headline Metric"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={cs.metricContext}
                          onChange={(e) => {
                            const next = [...draft.caseStudiesSection.items];
                            next[idx] = { ...cs, metricContext: e.target.value };
                            setDraft({
                              ...draft,
                              caseStudiesSection: { ...draft.caseStudiesSection, items: next },
                            });
                          }}
                          placeholder="Metric Timeframe / Context"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={cs.quote}
                        onChange={(e) => {
                          const next = [...draft.caseStudiesSection.items];
                          next[idx] = { ...cs, quote: e.target.value };
                          setDraft({
                            ...draft,
                            caseStudiesSection: { ...draft.caseStudiesSection, items: next },
                          });
                        }}
                        placeholder="Customer Quote"
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={cs.authorName}
                          onChange={(e) => {
                            const next = [...draft.caseStudiesSection.items];
                            next[idx] = { ...cs, authorName: e.target.value };
                            setDraft({
                              ...draft,
                              caseStudiesSection: { ...draft.caseStudiesSection, items: next },
                            });
                          }}
                          placeholder="Author Name"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={cs.authorRole}
                          onChange={(e) => {
                            const next = [...draft.caseStudiesSection.items];
                            next[idx] = { ...cs, authorRole: e.target.value };
                            setDraft({
                              ...draft,
                              caseStudiesSection: { ...draft.caseStudiesSection, items: next },
                            });
                          }}
                          placeholder="Author Role"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {contentSection === 'pricing' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-ink">Pricing Plans</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        pricingSection: {
                          ...draft.pricingSection,
                          plans: [
                            ...draft.pricingSection.plans,
                            {
                              id: `plan-${Date.now()}`,
                              name: 'New Plan',
                              tagline: 'Short plan description',
                              priceMonthly: '₹4,999',
                              billingNote: 'per month',
                              highlighted: false,
                              ctaLabel: 'Book a Demo',
                              features: ['Feature one', 'Feature two'],
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-ink/15 bg-paper hover:bg-paper-warm font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Plan
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <input
                    type="text"
                    value={draft.pricingSection.heading}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        pricingSection: { ...draft.pricingSection, heading: e.target.value },
                      })
                    }
                    placeholder="Pricing Section Heading"
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={draft.pricingSection.intro}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        pricingSection: { ...draft.pricingSection, intro: e.target.value },
                      })
                    }
                    placeholder="Pricing Section Intro"
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>

                <div className="space-y-3">
                  {draft.pricingSection.plans.map((plan, idx) => (
                    <div
                      key={plan.id}
                      className="p-4 rounded-xl bg-paper/60 border border-ink/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">{plan.name}</span>
                        <div className="flex items-center gap-4">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(plan.highlighted)}
                              onChange={(e) => {
                                const next = [...draft.pricingSection.plans];
                                next[idx] = { ...plan, highlighted: e.target.checked };
                                setDraft({
                                  ...draft,
                                  pricingSection: { ...draft.pricingSection, plans: next },
                                });
                              }}
                            />
                            <span>Highlighted (Dark Card)</span>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                pricingSection: {
                                  ...draft.pricingSection,
                                  plans: draft.pricingSection.plans.filter((p) => p.id !== plan.id),
                                },
                              })
                            }
                            className="text-red-700 hover:underline inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={plan.name}
                          onChange={(e) => {
                            const next = [...draft.pricingSection.plans];
                            next[idx] = { ...plan, name: e.target.value };
                            setDraft({
                              ...draft,
                              pricingSection: { ...draft.pricingSection, plans: next },
                            });
                          }}
                          placeholder="Plan Name"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={plan.priceMonthly}
                          onChange={(e) => {
                            const next = [...draft.pricingSection.plans];
                            next[idx] = { ...plan, priceMonthly: e.target.value };
                            setDraft({
                              ...draft,
                              pricingSection: { ...draft.pricingSection, plans: next },
                            });
                          }}
                          placeholder="Price (e.g. ₹5,999)"
                          className="px-3 py-2 font-mono border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={plan.tagline}
                          onChange={(e) => {
                            const next = [...draft.pricingSection.plans];
                            next[idx] = { ...plan, tagline: e.target.value };
                            setDraft({
                              ...draft,
                              pricingSection: { ...draft.pricingSection, plans: next },
                            });
                          }}
                          placeholder="Tagline"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={plan.billingNote}
                          onChange={(e) => {
                            const next = [...draft.pricingSection.plans];
                            next[idx] = { ...plan, billingNote: e.target.value };
                            setDraft({
                              ...draft,
                              pricingSection: { ...draft.pricingSection, plans: next },
                            });
                          }}
                          placeholder="Billing note"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-ink mb-1">
                          Included Features (one per line)
                        </label>
                        <textarea
                          rows={4}
                          value={plan.features.join('\n')}
                          onChange={(e) => {
                            const next = [...draft.pricingSection.plans];
                            next[idx] = {
                              ...plan,
                              features: e.target.value.split('\n'),
                            };
                            setDraft({
                              ...draft,
                              pricingSection: { ...draft.pricingSection, plans: next },
                            });
                          }}
                          className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {contentSection === 'faq' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Frequently Asked Questions (Synced to FAQPage Schema)
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        faqSection: {
                          ...draft.faqSection,
                          items: [
                            ...draft.faqSection.items,
                            {
                              id: `faq-${Date.now()}`,
                              question: 'New question?',
                              answer: 'Clear, helpful answer for travel agencies.',
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-ink/15 bg-paper hover:bg-paper-warm font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add FAQ
                  </button>
                </div>

                <div className="space-y-3">
                  {draft.faqSection.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-paper/60 border border-ink/10 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">Question #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              faqSection: {
                                ...draft.faqSection,
                                items: draft.faqSection.items.filter((f) => f.id !== item.id),
                              },
                            })
                          }
                          className="text-red-700 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                      <input
                        type="text"
                        value={item.question}
                        onChange={(e) => {
                          const next = [...draft.faqSection.items];
                          next[idx] = { ...item, question: e.target.value };
                          setDraft({
                            ...draft,
                            faqSection: { ...draft.faqSection, items: next },
                          });
                        }}
                        className="w-full px-3 py-2 font-medium border border-ink/20 rounded-lg bg-white"
                      />
                      <textarea
                        rows={2}
                        value={item.answer}
                        onChange={(e) => {
                          const next = [...draft.faqSection.items];
                          next[idx] = { ...item, answer: e.target.value };
                          setDraft({
                            ...draft,
                            faqSection: { ...draft.faqSection, items: next },
                          });
                        }}
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {contentSection === 'features' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Features Page Module Chapters
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        featuresPage: {
                          ...draft.featuresPage,
                          chapters: [
                            ...draft.featuresPage.chapters,
                            {
                              id: `feat-${Date.now()}`,
                              indexLabel: `0${draft.featuresPage.chapters.length + 1}.`,
                              moduleName: 'Module Group',
                              headline: 'New Feature Module Headline',
                              description: 'Detailed explanation of how this module works.',
                              highlights: ['Key workflow benefit one', 'Key workflow benefit two'],
                              image: 'media:feature_itinerary',
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-ink/15 bg-paper hover:bg-paper-warm font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Chapter
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <input
                    type="text"
                    value={draft.featuresPage.heading}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        featuresPage: { ...draft.featuresPage, heading: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={draft.featuresPage.intro}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        featuresPage: { ...draft.featuresPage, intro: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>

                <div className="space-y-3">
                  {draft.featuresPage.chapters.map((ch, idx) => (
                    <div
                      key={ch.id}
                      className="p-4 rounded-xl bg-paper/60 border border-ink/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">
                          {ch.indexLabel} {ch.moduleName}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              featuresPage: {
                                ...draft.featuresPage,
                                chapters: draft.featuresPage.chapters.filter((c) => c.id !== ch.id),
                              },
                            })
                          }
                          className="text-red-700 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={ch.moduleName}
                          onChange={(e) => {
                            const next = [...draft.featuresPage.chapters];
                            next[idx] = { ...ch, moduleName: e.target.value };
                            setDraft({
                              ...draft,
                              featuresPage: { ...draft.featuresPage, chapters: next },
                            });
                          }}
                          placeholder="Module Category"
                          className="px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={ch.headline}
                          onChange={(e) => {
                            const next = [...draft.featuresPage.chapters];
                            next[idx] = { ...ch, headline: e.target.value };
                            setDraft({
                              ...draft,
                              featuresPage: { ...draft.featuresPage, chapters: next },
                            });
                          }}
                          placeholder="Headline"
                          className="sm:col-span-2 px-3 py-2 border border-ink/20 rounded-lg bg-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={ch.description}
                        onChange={(e) => {
                          const next = [...draft.featuresPage.chapters];
                          next[idx] = { ...ch, description: e.target.value };
                          setDraft({
                            ...draft,
                            featuresPage: { ...draft.featuresPage, chapters: next },
                          });
                        }}
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                      />
                      <textarea
                        rows={3}
                        value={ch.highlights.join('\n')}
                        onChange={(e) => {
                          const next = [...draft.featuresPage.chapters];
                          next[idx] = { ...ch, highlights: e.target.value.split('\n') };
                          setDraft({
                            ...draft,
                            featuresPage: { ...draft.featuresPage, chapters: next },
                          });
                        }}
                        placeholder="Highlights (one per line)"
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {contentSection === 'contact' && (
              <div className="space-y-4">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Contact Information &amp; Footer Copy
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-ink mb-1">Contact Page Heading</label>
                    <input
                      type="text"
                      value={draft.contactPage.heading}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactPage: { ...draft.contactPage, heading: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-ink mb-1">Contact Intro</label>
                    <textarea
                      rows={2}
                      value={draft.contactPage.intro}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactPage: { ...draft.contactPage, intro: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Sales Email</label>
                    <input
                      type="email"
                      value={draft.contactPage.email}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactPage: { ...draft.contactPage, email: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Phone / WhatsApp</label>
                    <input
                      type="text"
                      value={draft.contactPage.phone}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactPage: { ...draft.contactPage, phone: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Office Address</label>
                    <input
                      type="text"
                      value={draft.contactPage.officeAddress}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactPage: { ...draft.contactPage, officeAddress: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-ink mb-1">Business Hours</label>
                    <input
                      type="text"
                      value={draft.contactPage.businessHours}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactPage: { ...draft.contactPage, businessHours: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-ink mb-1">Footer Summary</label>
                    <textarea
                      rows={2}
                      value={draft.footer.summary}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          footer: { ...draft.footer, summary: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-ink mb-1">Footer Copyright Line</label>
                    <input
                      type="text"
                      value={draft.footer.copyright}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          footer: { ...draft.footer, copyright: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: BLOG MANAGER (CREATE / EDIT / DELETE + PER-POST SEO) */}
      {activeTab === 'blogs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Blog Articles ({draft.blogs.length})
              </h2>
              <p className="text-xs text-slate-ink">
                Every blog post includes its own SEO title, meta description, canonical URL, OpenGraph card, and Article JSON-LD.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewBlog}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Create New Blog Post
            </button>
          </div>

          <div className="bg-white border border-ink/12 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px] text-xs">
              <thead>
                <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
                  <th className="py-3 px-4 font-semibold">Article &amp; URL Slug</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">SEO Title / Robots</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8">
                {draft.blogs.map((post) => (
                  <tr key={post.id} className="hover:bg-paper/40">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-ink">
                        {post.title}
                        {post.featured && (
                          <span className="ml-2 text-[11px] font-medium text-marigold-deep">
                            · Featured
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-slate-ink mt-0.5">
                        /blog/{post.slug} · {post.publishedAt} · {post.readTimeMinutes} min
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-ink">{post.category}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`font-semibold capitalize ${
                          post.status === 'published' ? 'text-pine' : 'text-marigold-deep'
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="truncate text-ink">{post.seo.title || 'Default title'}</div>
                      <div className="font-mono text-[11px] text-slate-ink">{post.seo.robots}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {post.status === 'published' && (
                          <Link
                            to={`/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-ink/15 hover:bg-paper text-ink font-medium"
                          >
                            <ExternalLink className="w-3 h-3" />
                            View
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditBlog(post)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-ink/15 bg-paper/60 hover:bg-paper text-ink font-medium"
                        >
                          <Edit3 className="w-3 h-3 text-marigold-deep" />
                          Edit &amp; SEO
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBlog(post)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 font-medium"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PAGE-WISE SEO MANAGER */}
      {activeTab === 'seo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-3 space-y-3">
            <div className="bg-white border border-ink/12 rounded-xl p-2 space-y-1 text-xs">
              {PAGE_SEO_META_LIST.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setSelectedSeoPage(p.key)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                    selectedSeoPage === p.key
                      ? 'bg-ink text-white font-semibold'
                      : 'text-slate-ink hover:bg-paper hover:text-ink'
                  }`}
                >
                  <div>{p.label}</div>
                  <div
                    className={`font-mono text-[10px] ${
                      selectedSeoPage === p.key ? 'text-white/70' : 'text-slate-ink'
                    }`}
                  >
                    {p.path}
                  </div>
                </button>
              ))}
            </div>

            <div className="bg-white border border-ink/12 rounded-xl p-4 space-y-2 text-xs">
              <div className="font-semibold text-ink">Crawler &amp; Indexing Feeds</div>
              <p className="text-slate-ink leading-relaxed">
                Generated dynamically from your published pages, blogs, and robots directives.
              </p>
              <div className="flex flex-col gap-1.5 pt-1 font-mono text-[11px]">
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-pine hover:underline inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  /sitemap.xml
                </a>
                <a
                  href="/robots.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-pine hover:underline inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  /robots.txt
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-9 bg-white border border-ink/12 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-ink/10">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  SEO Settings —{' '}
                  {PAGE_SEO_META_LIST.find((p) => p.key === selectedSeoPage)?.label}
                </h2>
                <p className="text-xs text-slate-ink">
                  Updates HTML title, meta description, keywords, canonical URL, OpenGraph, Twitter Card, and Schema.org JSON-LD.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveSite}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Page SEO'}
              </button>
            </div>

            <SeoEditorFields
              seo={draft.pageSeo[selectedSeoPage]}
              previewPath={
                PAGE_SEO_META_LIST.find((p) => p.key === selectedSeoPage)?.path ?? '/'
              }
              onChange={(nextSeo) =>
                setDraft({
                  ...draft,
                  pageSeo: { ...draft.pageSeo, [selectedSeoPage]: nextSeo },
                })
              }
            />
          </div>
        </div>
      )}

      {/* TAB 4: DEMO REQUESTS INBOX */}
      {activeTab === 'leads' && (
        <div className="bg-white border border-ink/12 rounded-xl overflow-x-auto">
          {demoRequests.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-ink">
              No website demo requests received yet. Inquiries submitted on the Home or Contact page will appear here.
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[780px] text-xs">
              <thead>
                <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
                  <th className="py-3 px-4 font-semibold">Contact &amp; Agency</th>
                  <th className="py-3 px-4 font-semibold">Phone / Email</th>
                  <th className="py-3 px-4 font-semibold">Team &amp; Notes</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8">
                {demoRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-paper/40">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-ink">{req.name}</div>
                      <div className="text-slate-ink">{req.agencyName}</div>
                      <div className="font-mono text-[10px] text-slate-ink mt-0.5">
                        {req.createdAt.slice(0, 16).replace('T', ' ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div className="text-ink">{req.phone}</div>
                      <div className="text-slate-ink">{req.email}</div>
                    </td>
                    <td className="py-3.5 px-4 max-w-sm">
                      <div className="font-medium text-ink">{req.teamSize}</div>
                      <p className="text-slate-ink mt-0.5 line-clamp-2">
                        {req.message || 'No additional notes.'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={req.status}
                        onChange={(e) =>
                          handleChangeLeadStatus(
                            req.id,
                            e.target.value as WebsiteDemoRequest['status']
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-ink/20 bg-white capitalize"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="scheduled">Scheduled</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveLead(req.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 font-medium"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* BLOG EDITOR & PER-POST SEO MODAL */}
      {blogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-ink/15 w-full max-w-4xl shadow-2xl my-8 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-ink/10 flex items-center justify-between gap-4 shrink-0">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  {editingBlogId ? 'Edit Blog Article & SEO' : 'Create New Blog Article'}
                </h3>
                <div className="flex items-center gap-1.5 mt-2">
                  {[
                    { id: 'write', label: 'Article Content' },
                    { id: 'preview', label: 'Live Preview' },
                    { id: 'seo', label: 'Blog SEO Settings' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBlogEditorTab(t.id as typeof blogEditorTab)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                        blogEditorTab === t.id
                          ? 'bg-ink text-white'
                          : 'bg-paper text-slate-ink hover:text-ink'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBlogModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveBlog}
              className="flex-1 overflow-y-auto p-6 space-y-4 text-xs"
            >
              {blogError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700">
                  {blogError}
                </div>
              )}
              {blogEditorTab === 'write' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-ink mb-1">Article Title *</label>
                      <input
                        required
                        type="text"
                        value={blogForm.title}
                        onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                        placeholder="e.g. 5 Ways to Automate Hotel Room Quotes for Group Tours"
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        URL Slug (auto-generated if blank)
                      </label>
                      <input
                        type="text"
                        value={blogForm.slug}
                        onChange={(e) => setBlogForm({ ...blogForm, slug: e.target.value })}
                        placeholder="automate-hotel-room-quotes"
                        className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Category</label>
                      <input
                        type="text"
                        value={blogForm.category}
                        onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })}
                        placeholder="Sales Operations"
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Author Name</label>
                      <input
                        type="text"
                        value={blogForm.authorName}
                        onChange={(e) => setBlogForm({ ...blogForm, authorName: e.target.value })}
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Author Role</label>
                      <input
                        type="text"
                        value={blogForm.authorRole}
                        onChange={(e) => setBlogForm({ ...blogForm, authorRole: e.target.value })}
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Cover Image</label>
                      <select
                        value={
                          WEBSITE_MEDIA_LIBRARY.some((m) => m.key === blogForm.coverImage)
                            ? blogForm.coverImage
                            : '__custom__'
                        }
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            setBlogForm({ ...blogForm, coverImage: e.target.value });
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
                    <div>
                      <label className="block font-semibold text-ink mb-1">
                        Custom Cover Image Key / HTTPS URL
                      </label>
                      <input
                        type="text"
                        value={blogForm.coverImage}
                        onChange={(e) => setBlogForm({ ...blogForm, coverImage: e.target.value })}
                        className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-ink mb-1">Publish Status</label>
                      <select
                        value={blogForm.status}
                        onChange={(e) =>
                          setBlogForm({
                            ...blogForm,
                            status: e.target.value === 'draft' ? 'draft' : 'published',
                          })
                        }
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg bg-white"
                      >
                        <option value="published">Published (Live on Website)</option>
                        <option value="draft">Draft (Hidden from Public)</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-ink mb-1">Publish Date</label>
                        <input
                          type="date"
                          value={blogForm.publishedAt}
                          onChange={(e) =>
                            setBlogForm({ ...blogForm, publishedAt: e.target.value })
                          }
                          className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-ink mb-1">Read Min</label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={blogForm.readTimeMinutes}
                          onChange={(e) =>
                            setBlogForm({
                              ...blogForm,
                              readTimeMinutes: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={blogForm.featured}
                      onChange={(e) => setBlogForm({ ...blogForm, featured: e.target.checked })}
                    />
                    <span className="font-medium text-ink">
                      Feature this article at the top of the Blog page
                    </span>
                  </label>

                  <div>
                    <label className="block font-semibold text-ink mb-1">Short Excerpt</label>
                    <textarea
                      rows={2}
                      value={blogForm.excerpt}
                      onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                      placeholder="1–2 sentence summary shown on blog cards and featured previews..."
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="font-semibold text-ink">Article Content *</label>
                      <span className="text-[11px] text-slate-ink">
                        Supports ## Heading, ### Subheading, - Bullet list, &gt; Quote (blank line between blocks)
                      </span>
                    </div>
                    <textarea
                      required
                      rows={11}
                      value={blogForm.content}
                      onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                      placeholder="Write your article paragraphs here..."
                      className="w-full px-3.5 py-2.5 border border-ink/20 rounded-lg leading-relaxed"
                    />
                  </div>
                </>
              )}

              {blogEditorTab === 'preview' && (
                <div className="p-5 rounded-xl bg-paper border border-ink/10 space-y-4">
                  <div className="text-xs text-slate-ink">
                    {blogForm.category} · {blogForm.publishedAt} · {blogForm.readTimeMinutes} min read
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    {blogForm.title || 'Untitled Article'}
                  </h2>
                  <p className="text-sm text-slate-ink">{blogForm.excerpt}</p>
                  <div className="pt-4 border-t border-ink/10">
                    <StructuredArticleContent
                      content={blogForm.content || 'Start writing in the Article Content tab to preview formatting.'}
                    />
                  </div>
                </div>
              )}

              {blogEditorTab === 'seo' && (
                <SeoEditorFields
                  seo={blogForm.seo}
                  previewPath={`/blog/${blogForm.slug || 'your-article-slug'}`}
                  onChange={(nextSeo) => setBlogForm({ ...blogForm, seo: nextSeo })}
                />
              )}

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-ink/10">
                <button
                  type="button"
                  onClick={() => setBlogModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBlog}
                  className="px-5 py-2 rounded-lg bg-marigold hover:bg-marigold-deep disabled:opacity-50 text-white font-semibold"
                >
                  {savingBlog
                    ? 'Saving...'
                    : editingBlogId
                    ? 'Save Blog & SEO'
                    : 'Publish Blog Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
