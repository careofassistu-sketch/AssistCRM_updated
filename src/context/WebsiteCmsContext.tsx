import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createDefaultWebsiteCms } from '../data/websiteDefaults';
import type { BlogPost, WebsiteCmsData, WebsiteDemoRequest } from '../types/website';

interface WebsiteCmsContextValue {
  cms: WebsiteCmsData;
  loading: boolean;
  refreshPublicCms: () => Promise<void>;
  fetchAdminCms: (
    superAdminToken: string
  ) => Promise<{ ok: boolean; cms?: WebsiteCmsData; demoRequests?: WebsiteDemoRequest[]; error?: string }>;
  saveCms: (
    superAdminToken: string,
    nextCms: WebsiteCmsData
  ) => Promise<{ ok: boolean; cms?: WebsiteCmsData; error?: string }>;
  createBlogPost: (
    superAdminToken: string,
    input: Omit<BlogPost, 'id' | 'updatedAt'>
  ) => Promise<{ ok: boolean; post?: BlogPost; cms?: WebsiteCmsData; error?: string }>;
  updateBlogPost: (
    superAdminToken: string,
    id: string,
    input: Partial<Omit<BlogPost, 'id'>>
  ) => Promise<{ ok: boolean; post?: BlogPost; cms?: WebsiteCmsData; error?: string }>;
  deleteBlogPost: (
    superAdminToken: string,
    id: string
  ) => Promise<{ ok: boolean; cms?: WebsiteCmsData; error?: string }>;
  submitDemoRequest: (input: {
    name: string;
    agencyName: string;
    email: string;
    phone: string;
    teamSize: string;
    message: string;
    website?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateDemoRequestStatus: (
    superAdminToken: string,
    id: string,
    status: WebsiteDemoRequest['status']
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteDemoRequest: (
    superAdminToken: string,
    id: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const WebsiteCmsContext = createContext<WebsiteCmsContextValue | null>(null);

export const WebsiteCmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cms, setCms] = useState<WebsiteCmsData>(() => createDefaultWebsiteCms());
  const [loading, setLoading] = useState(true);

  const refreshPublicCms = useCallback(async () => {
    try {
      const res = await fetch('/api/website/cms');
      if (res.ok) {
        const data = (await res.json()) as { cms?: WebsiteCmsData };
        if (data?.cms && typeof data.cms.brandName === 'string') {
          setCms(data.cms);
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
        const data = (await res.json().catch(() => ({}))) as {
          cms?: WebsiteCmsData;
          demoRequests?: WebsiteDemoRequest[];
          error?: string;
        };
        if (!res.ok || !data.cms) {
          return { ok: false, error: data.error || 'Could not load CMS data.' };
        }
        return { ok: true, cms: data.cms, demoRequests: data.demoRequests ?? [] };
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
        const data = (await res.json().catch(() => ({}))) as {
          cms?: WebsiteCmsData;
          error?: string;
        };
        if (!res.ok || !data.cms) {
          return { ok: false, error: data.error || 'Could not save website changes.' };
        }
        // Keep public state synchronized with published blogs
        setCms({
          ...data.cms,
          blogs: data.cms.blogs.filter((b) => b.status === 'published'),
        });
        return { ok: true, cms: data.cms };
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
        const data = (await res.json().catch(() => ({}))) as {
          post?: BlogPost;
          cms?: WebsiteCmsData;
          error?: string;
        };
        if (!res.ok || !data.post || !data.cms) {
          return { ok: false, error: data.error || 'Could not create blog post.' };
        }
        setCms({
          ...data.cms,
          blogs: data.cms.blogs.filter((b) => b.status === 'published'),
        });
        return { ok: true, post: data.post, cms: data.cms };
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
        const data = (await res.json().catch(() => ({}))) as {
          post?: BlogPost;
          cms?: WebsiteCmsData;
          error?: string;
        };
        if (!res.ok || !data.post || !data.cms) {
          return { ok: false, error: data.error || 'Could not update blog post.' };
        }
        setCms({
          ...data.cms,
          blogs: data.cms.blogs.filter((b) => b.status === 'published'),
        });
        return { ok: true, post: data.post, cms: data.cms };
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
        const data = (await res.json().catch(() => ({}))) as {
          cms?: WebsiteCmsData;
          error?: string;
        };
        if (!res.ok || !data.cms) {
          return { ok: false, error: data.error || 'Could not delete blog post.' };
        }
        setCms({
          ...data.cms,
          blogs: data.cms.blogs.filter((b) => b.status === 'published'),
        });
        return { ok: true, cms: data.cms };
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
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Unable to submit demo request.' };
        }
        return { ok: true };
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
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Could not update request status.' };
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
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Could not delete demo request.' };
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
