import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createDefaultWebsiteCms } from '../data/websiteDefaults';
import type { BlogPost, WebsiteCmsData, WebsiteDemoRequest } from '../types/website';

interface WebsiteCmsContextValue {
  cms: WebsiteCmsData;
  loading: boolean;
  refreshPublicCms: () => Promise<void>;
  fetchAdminCms: (superAdminToken: string) => Promise<{
    ok: boolean;
    unauthorized?: boolean;
    cms?: WebsiteCmsData;
    demoRequests?: WebsiteDemoRequest[];
    error?: string;
  }>;
  saveCms: (
    superAdminToken: string,
    nextCms: WebsiteCmsData
  ) => Promise<{ ok: boolean; unauthorized?: boolean; cms?: WebsiteCmsData; error?: string }>;
  createBlogPost: (
    superAdminToken: string,
    input: Omit<BlogPost, 'id' | 'updatedAt'>
  ) => Promise<{
    ok: boolean;
    unauthorized?: boolean;
    post?: BlogPost;
    cms?: WebsiteCmsData;
    error?: string;
  }>;
  updateBlogPost: (
    superAdminToken: string,
    id: string,
    input: Partial<Omit<BlogPost, 'id'>>
  ) => Promise<{
    ok: boolean;
    unauthorized?: boolean;
    post?: BlogPost;
    cms?: WebsiteCmsData;
    error?: string;
  }>;
  deleteBlogPost: (
    superAdminToken: string,
    id: string
  ) => Promise<{ ok: boolean; unauthorized?: boolean; cms?: WebsiteCmsData; error?: string }>;
  submitDemoRequest: (input: {
    name: string;
    agencyName: string;
    email: string;
    phone: string;
    teamSize: string;
    message: string;
    sourcePage?: string;
    website?: string;
  }) => Promise<{ ok: boolean; emailSent?: boolean; error?: string }>;
  updateDemoRequestStatus: (
    superAdminToken: string,
    id: string,
    status: WebsiteDemoRequest['status']
  ) => Promise<{ ok: boolean; unauthorized?: boolean; error?: string }>;
  deleteDemoRequest: (
    superAdminToken: string,
    id: string
  ) => Promise<{ ok: boolean; unauthorized?: boolean; error?: string }>;
}

const WebsiteCmsContext = createContext<WebsiteCmsContextValue | null>(null);

function normalizeWebsiteCms(raw?: Partial<WebsiteCmsData> | null): WebsiteCmsData {
  const defaults = createDefaultWebsiteCms();
  if (!raw || typeof raw !== 'object') return defaults;
  return {
    ...defaults,
    ...raw,
    hero: { ...defaults.hero, ...(raw.hero || {}) },
    proofStats: Array.isArray(raw.proofStats) ? raw.proofStats : defaults.proofStats,
    capabilitiesSection: {
      ...defaults.capabilitiesSection,
      ...(raw.capabilitiesSection || {}),
      items: Array.isArray(raw.capabilitiesSection?.items)
        ? raw.capabilitiesSection.items
        : defaults.capabilitiesSection.items,
    },
    workflowShowcase: {
      ...defaults.workflowShowcase,
      ...(raw.workflowShowcase || {}),
      steps: Array.isArray(raw.workflowShowcase?.steps)
        ? raw.workflowShowcase.steps
        : defaults.workflowShowcase.steps,
    },
    caseStudiesSection: {
      ...defaults.caseStudiesSection,
      ...(raw.caseStudiesSection || {}),
      items: Array.isArray(raw.caseStudiesSection?.items)
        ? raw.caseStudiesSection.items
        : defaults.caseStudiesSection.items,
    },
    pricingSection: {
      ...defaults.pricingSection,
      ...(raw.pricingSection || {}),
      plans: Array.isArray(raw.pricingSection?.plans)
        ? raw.pricingSection.plans
        : defaults.pricingSection.plans,
    },
    faqSection: {
      ...defaults.faqSection,
      ...(raw.faqSection || {}),
      items: Array.isArray(raw.faqSection?.items)
        ? raw.faqSection.items
        : defaults.faqSection.items,
    },
    featuresPage: {
      ...defaults.featuresPage,
      ...(raw.featuresPage || {}),
      chapters: Array.isArray(raw.featuresPage?.chapters)
        ? raw.featuresPage.chapters
        : defaults.featuresPage.chapters,
    },
    contactPage: { ...defaults.contactPage, ...(raw.contactPage || {}) },
    footer: { ...defaults.footer, ...(raw.footer || {}) },
    pageSeo: {
      home: { ...defaults.pageSeo.home, ...(raw.pageSeo?.home || {}) },
      features: { ...defaults.pageSeo.features, ...(raw.pageSeo?.features || {}) },
      pricing: { ...defaults.pageSeo.pricing, ...(raw.pageSeo?.pricing || {}) },
      blog: { ...defaults.pageSeo.blog, ...(raw.pageSeo?.blog || {}) },
      contact: { ...defaults.pageSeo.contact, ...(raw.pageSeo?.contact || {}) },
    },
    blogs: Array.isArray(raw.blogs) ? raw.blogs : defaults.blogs,
  };
}

async function readJsonSafe<T>(res: Response): Promise<{ json: T | null; isHtml: boolean }> {
  const text = await res.text();
  if (!text) return { json: null, isHtml: false };
  const trimmed = text.trim();
  if (trimmed.startsWith('<!') || trimmed.startsWith('<html')) {
    return { json: null, isHtml: true };
  }
  try {
    return { json: JSON.parse(trimmed) as T, isHtml: false };
  } catch {
    return { json: null, isHtml: false };
  }
}

export const WebsiteCmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cms, setCms] = useState<WebsiteCmsData>(() => createDefaultWebsiteCms());
  const [loading, setLoading] = useState(true);

  const refreshPublicCms = useCallback(async () => {
    try {
      const res = await fetch('/api/website/cms');
      if (res.ok) {
        const { json } = await readJsonSafe<{ cms?: Partial<WebsiteCmsData> }>(res);
        if (json?.cms && typeof json.cms.brandName === 'string') {
          setCms(normalizeWebsiteCms(json.cms));
        }
      }
    } catch {
      // Keep default fallback CMS if server is temporarily unavailable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicCms();
  }, [refreshPublicCms]);

  const fetchAdminCms: WebsiteCmsContextValue['fetchAdminCms'] = useCallback(
    async (superAdminToken) => {
      try {
        const res = await fetch('/api/website/admin/cms', {
          headers: { Authorization: `Bearer ${superAdminToken}` },
        });
        const { json, isHtml } = await readJsonSafe<{
          cms?: Partial<WebsiteCmsData>;
          demoRequests?: WebsiteDemoRequest[];
          error?: string;
        }>(res);
        if (res.status === 401) {
          return {
            ok: false,
            unauthorized: true,
            error: json?.error || 'Your Super Admin session expired. Please sign in again.',
          };
        }
        if (isHtml) {
          return {
            ok: false,
            error:
              'Website CMS API returned HTML instead of JSON. Run "npm run build" and restart the Node.js server so the latest backend routes are active.',
          };
        }
        if (!res.ok || !json?.cms) {
          return {
            ok: false,
            error: json?.error || `Could not load Website CMS data (HTTP ${res.status}).`,
          };
        }
        return {
          ok: true,
          cms: normalizeWebsiteCms(json.cms),
          demoRequests: Array.isArray(json.demoRequests) ? json.demoRequests : [],
        };
      } catch {
        return { ok: false, error: 'Network error while loading website CMS.' };
      }
    },
    []
  );

  const saveCms: WebsiteCmsContextValue['saveCms'] = useCallback(
    async (superAdminToken, nextCms) => {
      try {
        const res = await fetch('/api/website/cms', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${superAdminToken}`,
          },
          body: JSON.stringify({ cms: nextCms }),
        });
        const { json, isHtml } = await readJsonSafe<{
          cms?: Partial<WebsiteCmsData>;
          error?: string;
        }>(res);
        if (res.status === 401) {
          return {
            ok: false,
            unauthorized: true,
            error: json?.error || 'Your Super Admin session expired. Please sign in again.',
          };
        }
        if (isHtml) {
          return {
            ok: false,
            error:
              'Website CMS backend route was not found. Rebuild and restart the server with "npm run build".',
          };
        }
        if (!res.ok || !json?.cms) {
          return { ok: false, error: json?.error || 'Could not save website changes.' };
        }
        const normalized = normalizeWebsiteCms(json.cms);
        setCms({
          ...normalized,
          blogs: normalized.blogs.filter((b) => b.status === 'published'),
        });
        return { ok: true, cms: normalized };
      } catch {
        return { ok: false, error: 'Network error while saving website content.' };
      }
    },
    []
  );

  const createBlogPost: WebsiteCmsContextValue['createBlogPost'] = useCallback(
    async (superAdminToken, input) => {
      try {
        const res = await fetch('/api/website/blogs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${superAdminToken}`,
          },
          body: JSON.stringify(input),
        });
        const { json } = await readJsonSafe<{
          post?: BlogPost;
          cms?: Partial<WebsiteCmsData>;
          error?: string;
        }>(res);
        if (res.status === 401) {
          return {
            ok: false,
            unauthorized: true,
            error: json?.error || 'Your Super Admin session expired. Please sign in again.',
          };
        }
        if (!res.ok || !json?.post || !json?.cms) {
          return { ok: false, error: json?.error || 'Could not create blog post.' };
        }
        const normalized = normalizeWebsiteCms(json.cms);
        setCms({
          ...normalized,
          blogs: normalized.blogs.filter((b) => b.status === 'published'),
        });
        return { ok: true, post: json.post, cms: normalized };
      } catch {
        return { ok: false, error: 'Network error while creating blog post.' };
      }
    },
    []
  );

  const updateBlogPost: WebsiteCmsContextValue['updateBlogPost'] = useCallback(
    async (superAdminToken, id, input) => {
      try {
        const res = await fetch(`/api/website/blogs/${encodeURIComponent(id)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${superAdminToken}`,
          },
          body: JSON.stringify(input),
        });
        const { json } = await readJsonSafe<{
          post?: BlogPost;
          cms?: Partial<WebsiteCmsData>;
          error?: string;
        }>(res);
        if (res.status === 401) {
          return {
            ok: false,
            unauthorized: true,
            error: json?.error || 'Your Super Admin session expired. Please sign in again.',
          };
        }
        if (!res.ok || !json?.post || !json?.cms) {
          return { ok: false, error: json?.error || 'Could not update blog post.' };
        }
        const normalized = normalizeWebsiteCms(json.cms);
        setCms({
          ...normalized,
          blogs: normalized.blogs.filter((b) => b.status === 'published'),
        });
        return { ok: true, post: json.post, cms: normalized };
      } catch {
        return { ok: false, error: 'Network error while updating blog post.' };
      }
    },
    []
  );

  const deleteBlogPost: WebsiteCmsContextValue['deleteBlogPost'] = useCallback(
    async (superAdminToken, id) => {
      try {
        const res = await fetch(`/api/website/blogs/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${superAdminToken}` },
        });
        const { json } = await readJsonSafe<{
          cms?: Partial<WebsiteCmsData>;
          error?: string;
        }>(res);
        if (res.status === 401) {
          return {
            ok: false,
            unauthorized: true,
            error: json?.error || 'Your Super Admin session expired. Please sign in again.',
          };
        }
        if (!res.ok || !json?.cms) {
          return { ok: false, error: json?.error || 'Could not delete blog post.' };
        }
        const normalized = normalizeWebsiteCms(json.cms);
        setCms({
          ...normalized,
          blogs: normalized.blogs.filter((b) => b.status === 'published'),
        });
        return { ok: true, cms: normalized };
      } catch {
        return { ok: false, error: 'Network error while deleting blog post.' };
      }
    },
    []
  );

  const submitDemoRequest: WebsiteCmsContextValue['submitDemoRequest'] = useCallback(
    async (input) => {
      try {
        const res = await fetch('/api/website/demo-request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const { json } = await readJsonSafe<{ ok?: boolean; emailSent?: boolean; error?: string }>(res);
        if (!res.ok || !json?.ok) {
          return { ok: false, error: json?.error || 'Unable to submit demo request.' };
        }
        return { ok: true, emailSent: Boolean(json.emailSent) };
      } catch {
        return { ok: false, error: 'Network error while submitting demo request.' };
      }
    },
    []
  );

  const updateDemoRequestStatus: WebsiteCmsContextValue['updateDemoRequestStatus'] = useCallback(
    async (superAdminToken, id, status) => {
      try {
        const res = await fetch(`/api/website/demo-requests/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${superAdminToken}`,
          },
          body: JSON.stringify({ status }),
        });
        const { json } = await readJsonSafe<{ ok?: boolean; error?: string }>(res);
        if (res.status === 401) {
          return {
            ok: false,
            unauthorized: true,
            error: json?.error || 'Your Super Admin session expired. Please sign in again.',
          };
        }
        if (!res.ok || !json?.ok) {
          return { ok: false, error: json?.error || 'Could not update request status.' };
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while updating request status.' };
      }
    },
    []
  );

  const deleteDemoRequest: WebsiteCmsContextValue['deleteDemoRequest'] = useCallback(
    async (superAdminToken, id) => {
      try {
        const res = await fetch(`/api/website/demo-requests/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${superAdminToken}` },
        });
        const { json } = await readJsonSafe<{ ok?: boolean; error?: string }>(res);
        if (res.status === 401) {
          return {
            ok: false,
            unauthorized: true,
            error: json?.error || 'Your Super Admin session expired. Please sign in again.',
          };
        }
        if (!res.ok || !json?.ok) {
          return { ok: false, error: json?.error || 'Could not delete demo request.' };
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while deleting demo request.' };
      }
    },
    []
  );

  return (
    <WebsiteCmsContext.Provider
      value={{
        cms,
        loading,
        refreshPublicCms,
        fetchAdminCms,
        saveCms,
        createBlogPost,
        updateBlogPost,
        deleteBlogPost,
        submitDemoRequest,
        updateDemoRequestStatus,
        deleteDemoRequest,
      }}
    >
      {children}
    </WebsiteCmsContext.Provider>
  );
};

export function useWebsiteCms(): WebsiteCmsContextValue {
  const ctx = useContext(WebsiteCmsContext);
  if (!ctx) throw new Error('useWebsiteCms must be used inside WebsiteCmsProvider');
  return ctx;
}
