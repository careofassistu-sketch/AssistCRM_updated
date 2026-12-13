// Client-only media resolver mapping CMS media keys to Vite-bundled generated images
// (Never import this file from server.ts because Node/tsx does not load .jpg imports directly)
import heroDeskImg from '../assets/images/hero_travel_agency_desk_1797170929896.jpg';
import featureItineraryImg from '../assets/images/feature_itinerary_planning_1797170931110.jpg';
import blogWhatsappImg from '../assets/images/blog_whatsapp_sales_1797170929504.jpg';
import blogHimalayaImg from '../assets/images/blog_himalayan_tours_1797170932556.jpg';

export interface MediaLibraryOption {
  key: string;
  label: string;
  src: string;
}

export const WEBSITE_MEDIA_LIBRARY: MediaLibraryOption[] = [
  { key: 'media:hero_desk', label: 'Travel Agency Workspace (16:9)', src: heroDeskImg },
  { key: 'media:feature_itinerary', label: 'Itinerary Planning Desk (4:3)', src: featureItineraryImg },
  { key: 'media:blog_whatsapp', label: 'Travel Consultant & WhatsApp Desk (4:3)', src: blogWhatsappImg },
  { key: 'media:blog_himalaya', label: 'Himalayan Pass Panorama (4:3)', src: blogHimalayaImg },
];

const MEDIA_MAP: Record<string, string> = Object.fromEntries(
  WEBSITE_MEDIA_LIBRARY.map((m) => [m.key, m.src])
);

/**
 * Resolves a stored CMS image key or custom URL safely (blocks javascript: and data: schemes).
 */
export function resolveWebsiteMediaUrl(value?: string): string {
  const raw = String(value || '').trim();
  if (!raw) return heroDeskImg;
  if (MEDIA_MAP[raw]) return MEDIA_MAP[raw];
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fall through to safe default
  }
  return heroDeskImg;
}

/**
 * Validates navigation/CTA URLs safely (blocks javascript: / data: schemes).
 */
export function sanitizeSafeHref(value?: string, fallback = '/contact'): string {
  const raw = String(value || '').trim();
  if (!raw) return fallback;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  if (raw.startsWith('#')) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return parsed.toString();
    }
  } catch {
    // Invalid URL
  }
  return fallback;
}

const SAFE_RASTER_DATA_IMAGE_REGEX =
  /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Validates website logo URLs safely: allows relative paths, http(s) URLs, or raster
 * PNG/JPEG/WebP base64 data URLs (blocks SVG/HTML/javascript payloads).
 */
export function sanitizeSafeLogoUrl(value?: string): string {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (raw.startsWith('data:')) {
    if (raw.length <= 550_000 && SAFE_RASTER_DATA_IMAGE_REGEX.test(raw)) {
      return raw;
    }
    return '';
  }
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw.slice(0, 300);
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 400);
    }
  } catch {
    // Reject invalid URLs
  }
  return '';
}

