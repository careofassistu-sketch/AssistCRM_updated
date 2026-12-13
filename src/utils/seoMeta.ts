import { useEffect } from 'react';
import type { BlogPost, SeoMeta } from '../types/website';
import { resolveWebsiteMediaUrl } from './websiteMedia';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(schemaObj: Record<string, unknown>): void {
  const id = 'assist-crm-dynamic-jsonld';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schemaObj);
}

export function useDynamicSeo(
  seo: SeoMeta | undefined,
  options?: {
    brandName?: string;
    article?: Pick<BlogPost, 'title' | 'excerpt' | 'authorName' | 'publishedAt' | 'updatedAt' | 'category'>;
    faqItems?: { question: string; answer: string }[];
  }
): void {
  useEffect(() => {
    if (!seo) return;
    const brandName = options?.brandName || 'Assist CRM 4Travel Agent';
    const origin = window.location.origin;
    const canonical =
      seo.canonicalUrl && /^https?:\/\//i.test(seo.canonicalUrl.trim())
        ? seo.canonicalUrl.trim()
        : `${origin}${window.location.pathname}`;

    const resolvedOgImage = resolveWebsiteMediaUrl(seo.ogImage);
    const absoluteOgImage = resolvedOgImage.startsWith('http')
      ? resolvedOgImage
      : `${origin}${resolvedOgImage.startsWith('/') ? '' : '/'}${resolvedOgImage}`;

    const title = seo.title || brandName;
    const description = seo.description || '';
    const ogTitle = seo.ogTitle || title;
    const ogDescription = seo.ogDescription || description;

    document.title = title;
    upsertMeta('name', 'description', description);
    if (seo.keywords) {
      upsertMeta('name', 'keywords', seo.keywords);
    }
    upsertMeta('name', 'robots', seo.robots || 'index,follow');
    upsertCanonical(canonical);

    upsertMeta('property', 'og:type', seo.schemaType === 'Article' ? 'article' : 'website');
    upsertMeta('property', 'og:site_name', brandName);
    upsertMeta('property', 'og:title', ogTitle);
    upsertMeta('property', 'og:description', ogDescription);
    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:image', absoluteOgImage);

    upsertMeta('name', 'twitter:card', seo.twitterCard || 'summary_large_image');
    upsertMeta('name', 'twitter:title', ogTitle);
    upsertMeta('name', 'twitter:description', ogDescription);
    upsertMeta('name', 'twitter:image', absoluteOgImage);

    if (seo.schemaType === 'Article' && options?.article) {
      upsertJsonLd({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: options.article.title,
        description: ogDescription,
        image: absoluteOgImage,
        datePublished: options.article.publishedAt,
        dateModified: options.article.updatedAt,
        articleSection: options.article.category,
        author: {
          '@type': 'Person',
          name: options.article.authorName,
        },
        publisher: {
          '@type': 'Organization',
          name: brandName,
        },
        mainEntityOfPage: canonical,
      });
    } else if (seo.schemaType === 'FAQPage' && options?.faqItems && options.faqItems.length > 0) {
      upsertJsonLd({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: options.faqItems.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      });
    } else if (seo.schemaType === 'SoftwareApplication') {
      upsertJsonLd({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: brandName,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        description,
        url: canonical,
        image: absoluteOgImage,
      });
    } else {
      upsertJsonLd({
        '@context': 'https://schema.org',
        '@type': seo.schemaType || 'WebPage',
        name: title,
        description,
        url: canonical,
      });
    }
  }, [seo, options?.brandName, options?.article, options?.faqItems]);
}
