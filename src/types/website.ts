export type SeoRobotsDirective = 'index,follow' | 'noindex,follow' | 'noindex,nofollow';

export type SeoSchemaType =
  | 'SoftwareApplication'
  | 'WebPage'
  | 'Blog'
  | 'Article'
  | 'ContactPage'
  | 'FAQPage';

export interface SeoMeta {
  title: string;
  description: string;
  keywords: string;
  canonicalUrl: string;
  robots: SeoRobotsDirective;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: 'summary_large_image' | 'summary';
  schemaType: SeoSchemaType;
}

export type WebsitePageKey = 'home' | 'features' | 'pricing' | 'blog' | 'contact';

export interface WebsiteProofStat {
  id: string;
  value: string;
  label: string;
  context: string;
}

export interface WebsiteCapability {
  id: string;
  indexLabel: string;
  title: string;
  summary: string;
  outcome: string;
  spanWide?: boolean;
  image?: string;
}

export interface WebsiteWorkflowStep {
  id: string;
  label: string;
  detail: string;
}

export interface WebsiteCaseStudy {
  id: string;
  agencyName: string;
  location: string;
  metric: string;
  metricContext: string;
  quote: string;
  authorName: string;
  authorRole: string;
}

export interface WebsitePricingPlan {
  id: string;
  name: string;
  tagline: string;
  priceMonthly: string;
  billingNote: string;
  highlighted?: boolean;
  ctaLabel: string;
  features: string[];
}

export interface WebsiteFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface WebsiteFeatureChapter {
  id: string;
  indexLabel: string;
  moduleName: string;
  headline: string;
  description: string;
  highlights: string[];
  image?: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  authorName: string;
  authorRole: string;
  coverImage: string;
  readTimeMinutes: number;
  status: 'published' | 'draft';
  featured: boolean;
  publishedAt: string;
  updatedAt: string;
  seo: SeoMeta;
}

export interface WebsiteDemoRequest {
  id: string;
  name: string;
  agencyName: string;
  email: string;
  phone: string;
  teamSize: string;
  message: string;
  sourcePage?: string;
  emailSentTo?: string;
  emailDeliveryStatus?: 'sent' | 'failed' | 'not_configured';
  status: 'new' | 'contacted' | 'scheduled';
  createdAt: string;
}

export interface WebsiteCmsData {
  brandName: string;
  logoUrl?: string;
  brandTagline?: string;
  headerCtaLabel: string;
  headerCtaUrl: string;
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCtaLabel: string;
    primaryCtaUrl: string;
    secondaryCtaLabel: string;
    secondaryCtaUrl: string;
    heroImage: string;
    trustNote: string;
  };
  proofStats: WebsiteProofStat[];
  capabilitiesSection: {
    heading: string;
    intro: string;
    items: WebsiteCapability[];
  };
  workflowShowcase: {
    heading: string;
    description: string;
    image: string;
    steps: WebsiteWorkflowStep[];
  };
  caseStudiesSection: {
    heading: string;
    intro: string;
    items: WebsiteCaseStudy[];
  };
  pricingSection: {
    heading: string;
    intro: string;
    plans: WebsitePricingPlan[];
  };
  faqSection: {
    heading: string;
    intro: string;
    items: WebsiteFaqItem[];
  };
  featuresPage: {
    heading: string;
    intro: string;
    chapters: WebsiteFeatureChapter[];
  };
  contactPage: {
    heading: string;
    intro: string;
    email: string;
    phone: string;
    whatsapp: string;
    officeAddress: string;
    businessHours: string;
  };
  footer: {
    summary: string;
    copyright: string;
  };
  pageSeo: Record<WebsitePageKey, SeoMeta>;
  blogs: BlogPost[];
  updatedAt: string;
}
