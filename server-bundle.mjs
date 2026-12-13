// server.ts
import "dotenv/config";
import crypto from "crypto";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "node:url";
import express from "express";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import JSZip from "jszip";
import nodemailer from "nodemailer";

// src/utils/tenantCode.ts
var ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
var ROUND_KEYS = [40503, 32586, 50927, 14127];
function feistelRound(half, key) {
  const mixed = Math.imul((half ^ key) & 65535, 73244475) >>> 0;
  return (mixed >>> 16 ^ mixed) & 65535;
}
function scramble32(value) {
  let left = value >>> 16 & 65535;
  let right = value & 65535;
  for (let i = 0; i < ROUND_KEYS.length; i += 1) {
    const nextLeft = right;
    const nextRight = (left ^ feistelRound(right, ROUND_KEYS[i])) & 65535;
    left = nextLeft;
    right = nextRight;
  }
  return (left << 16 | right) >>> 0;
}
function unscramble32(value) {
  let left = value >>> 16 & 65535;
  let right = value & 65535;
  for (let i = ROUND_KEYS.length - 1; i >= 0; i -= 1) {
    const prevRight = left;
    const prevLeft = (right ^ feistelRound(left, ROUND_KEYS[i])) & 65535;
    left = prevLeft;
    right = prevRight;
  }
  return (left << 16 | right) >>> 0;
}
function computeTag16(scrambled) {
  return Math.imul((scrambled ^ 2246822507) >>> 0, 3266489909) >>> 16 & 65535;
}
function encodeCompanyPortalCode(companyId) {
  if (!Number.isInteger(companyId) || companyId <= 0 || companyId > 2147483647) {
    throw new Error("Company ID must be a positive 32-bit integer.");
  }
  const scrambled = scramble32(companyId >>> 0);
  const tag = computeTag16(scrambled);
  let hi = tag & 65535;
  let lo = scrambled >>> 0;
  const chars = new Array(10);
  for (let i = 9; i >= 0; i -= 1) {
    const idx = lo & 31;
    chars[i] = ALPHABET[idx];
    lo = (lo >>> 5 | (hi & 31) << 27) >>> 0;
    hi = hi >>> 5;
  }
  return chars.join("");
}
function decodeCompanyPortalCode(code) {
  const normalized = String(code || "").trim().toLowerCase();
  if (normalized.length !== 10) return null;
  let hi = 0;
  let lo = 0;
  for (let i = 0; i < 10; i += 1) {
    const val = ALPHABET.indexOf(normalized[i]);
    if (val === -1) return null;
    hi = (hi << 5 | lo >>> 27) >>> 0;
    lo = (lo << 5 >>> 0 | val) >>> 0;
  }
  if ((hi & ~65535) !== 0) return null;
  const scrambled = lo >>> 0;
  const tag = hi & 65535;
  if (computeTag16(scrambled) !== tag) return null;
  const companyId = unscramble32(scrambled);
  if (!Number.isInteger(companyId) || companyId <= 0 || companyId > 2147483647) {
    return null;
  }
  return companyId;
}
function sanitizePortalCode(raw) {
  const trimmed = String(raw ?? "").trim().toLowerCase();
  if (!/^[a-z0-9_-]{6,32}$/.test(trimmed)) return null;
  return trimmed;
}

// src/utils/tenantPolicy.ts
var DEFAULT_TENANT_POLICY = {
  status: "active",
  aiPackageSubscription: true,
  accountExpiryDate: "",
  autoManageByExpiry: true,
  maxUsers: 10
};
function sanitizeExpiryDate(raw) {
  const val = String(raw ?? "").trim();
  if (!val) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const parsed = /* @__PURE__ */ new Date(`${val}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === val) {
      return val;
    }
  }
  return "";
}
function sanitizeMaxUsers(raw, fallback = DEFAULT_TENANT_POLICY.maxUsers) {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(500, Math.round(parsed)));
}
function getTodayIsoDate() {
  return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
}
function evaluateTenantAccess(input, todayIso = getTodayIsoDate()) {
  const baseStatus = input.status === "suspended" ? "suspended" : "active";
  const expiry = sanitizeExpiryDate(input.accountExpiryDate);
  const autoManage = input.autoManageByExpiry !== false;
  let daysRemaining = null;
  let isExpired = false;
  if (expiry) {
    const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
    const expiryMs = Date.parse(`${expiry}T00:00:00Z`);
    daysRemaining = Math.round((expiryMs - todayMs) / 864e5);
    isExpired = todayIso > expiry;
  }
  if (autoManage && expiry) {
    if (isExpired) {
      return {
        effectiveStatus: "suspended",
        isExpired: true,
        daysRemaining,
        reason: "expired_auto_disabled"
      };
    }
    return {
      effectiveStatus: "active",
      isExpired: false,
      daysRemaining,
      reason: "auto_enabled"
    };
  }
  if (baseStatus === "suspended") {
    return {
      effectiveStatus: "suspended",
      isExpired,
      daysRemaining,
      reason: "manual_suspended"
    };
  }
  return {
    effectiveStatus: "active",
    isExpired,
    daysRemaining,
    reason: "active"
  };
}

// src/data/websiteDefaults.ts
function createDefaultWebsiteCms() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    brandName: "Assist CRM 4Travel Agent",
    logoUrl: "",
    brandTagline: "Complete Operations CRM for Travel Agencies",
    headerCtaLabel: "Book a Demo",
    headerCtaUrl: "/contact",
    hero: {
      eyebrow: "Built for Independent Tour Operators & Travel Agencies",
      headline: "Run every travel inquiry, itinerary, booking, and vendor payout from one desk.",
      subheadline: "Assist CRM 4Travel Agent replaces scattered WhatsApp chats, pricing spreadsheets, and manual invoices with a multi-tenant workspace built specifically for tour operators.",
      primaryCtaLabel: "Book a Live Demo",
      primaryCtaUrl: "/contact",
      secondaryCtaLabel: "Explore All Modules",
      secondaryCtaUrl: "/features",
      heroImage: "media:hero_desk",
      trustNote: "Multi-company ready with masked agency portals, Meta WhatsApp Cloud API inbox, EMI billing schedules, and an integrated public tour marketplace."
    },
    proofStats: [
      {
        id: "stat-response",
        value: "4 min",
        label: "Average first quote turnaround",
        context: "Using day-wise itinerary templates with auto-calculated hotel and fleet pricing"
      },
      {
        id: "stat-leakage",
        value: "0%",
        label: "Missed hotel or vehicle vendor dues",
        context: "Every confirmed booking automatically generates hotel and transport payout ledgers"
      },
      {
        id: "stat-isolation",
        value: "100%",
        label: "Company-scoped data isolation",
        context: "Dedicated masked login and client enquiry URLs for every agency tenant"
      },
      {
        id: "stat-emi",
        value: "1-Click",
        label: "GST invoice & EMI schedule builder",
        context: "Split balances across custom installments and track every UPI or bank receipt"
      }
    ],
    capabilitiesSection: {
      heading: "Operational clarity from first WhatsApp message to final hotel settlement.",
      intro: "Every workflow inside Assist CRM 4Travel Agent is modeled around how real destination specialists quote rooms, assign vehicles, collect advances, and pay suppliers.",
      items: [
        {
          id: "cap-whatsapp",
          indexLabel: "01.",
          title: "WhatsApp Leads Inbox & Website Capture",
          summary: "Capture leads from your private embeddable website enquiry form or Meta WhatsApp Cloud API directly into a chronological desk inbox. Reply with package summaries, update follow-up dates, and prevent duplicate phone records automatically.",
          outcome: "Turns scattered agent phone chats into a searchable agency pipeline.",
          spanWide: true,
          image: "media:blog_whatsapp"
        },
        {
          id: "cap-itinerary",
          indexLabel: "02.",
          title: "Day-Wise Itineraries & AI Package Drafting",
          summary: "Maintain Budget, Standard, and Luxury templates per destination with linked hotels and vehicles. Draft fresh multi-day packages in seconds using the built-in AI itinerary generator.",
          outcome: "Cuts custom proposal preparation from hours to minutes."
        },
        {
          id: "cap-pricing",
          indexLabel: "03.",
          title: "Automated Room & Fleet Booking Math",
          summary: "Calculate exact room counts from adult/child occupancy caps, consecutive hotel nights, and inclusive vehicle days with separate vendor cost and customer selling rates.",
          outcome: "Eliminates manual spreadsheet pricing mistakes before quotes go out."
        },
        {
          id: "cap-billing",
          indexLabel: "04.",
          title: "EMI Billing, Receipts & Vendor P&L Ledger",
          summary: "Generate printable customer invoices with percentage or fixed discounts, advance receipts, and multi-installment EMI schedules while tracking net profit against every hotel and fleet payable.",
          outcome: "Real-time cash flow and per-trip margin visibility for agency owners.",
          spanWide: true
        }
      ]
    },
    workflowShowcase: {
      heading: "How a tour booking moves through Assist CRM in four structured steps.",
      description: "No re-typing passenger details across five tools. Each stage inherits the verified data from the step before it.",
      image: "media:feature_itinerary",
      steps: [
        {
          id: "wf-1",
          label: "01. Capture & Qualify",
          detail: "Traveler submits your masked website enquiry form or messages your WhatsApp Business number; a deduplicated lead appears in the desk inbox."
        },
        {
          id: "wf-2",
          label: "02. Quote & Convert",
          detail: "Sales executive selects a destination template (Budget, Standard, or Luxury), verifies live hotel and vehicle rates, and sends a polished itinerary."
        },
        {
          id: "wf-3",
          label: "03. Confirm & Bill",
          detail: "One click converts the lead into a booking, auto-populates hotel nights and fleet days, generates an invoice with optional EMI installments, and creates supplier payables."
        },
        {
          id: "wf-4",
          label: "04. Settle & Report",
          detail: "Accounts logs customer UPI/bank receipts and vendor payouts while management reviews live profit, receivables, and destination margins."
        }
      ]
    },
    caseStudiesSection: {
      heading: "Built alongside working Himalayan and pan-India tour operators.",
      intro: "Real operational improvements reported by agencies switching from spreadsheets and personal WhatsApp numbers.",
      items: [
        {
          id: "case-1",
          agencyName: "Unique Destination",
          location: "Manali & Leh Circuit Specialist",
          metric: "3.2x faster quote turnaround",
          metricContext: "Across peak May\u2013August Ladakh departures",
          quote: "Before Assist CRM, our sales desk copied hotel tariffs into Word documents every morning and lost track of driver advances. Now every booking computes rooms, vehicle days, and hotel payables automatically.",
          authorName: "Raghav Thakur",
          authorRole: "Founder & Managing Director"
        },
        {
          id: "case-2",
          agencyName: "Himalayan Trails Co.",
          location: "Kashmir & Spiti Custom Expeditions",
          metric: "100% EMI installment visibility",
          metricContext: "Zero overdue balances missed before trip departure",
          quote: "Our accounts team used to chase three different sales executives to confirm if a traveler paid their second installment. Having billing, receipts, and vendor dues linked to one booking reference changed how we close trips.",
          authorName: "Tenzin Dorje",
          authorRole: "Operations Head"
        }
      ]
    },
    pricingSection: {
      heading: "Straightforward pricing tailored to agency size.",
      intro: "Start with your core sales desk and scale to multi-branch operations or white-label multi-agency hosting.",
      plans: [
        {
          id: "plan-starter",
          name: "Boutique Agency",
          tagline: "For solo founders & small sales desks",
          priceMonthly: "\u20B92,999",
          billingNote: "per month \xB7 up to 5 staff seats",
          highlighted: false,
          ctaLabel: "Request Starter Demo",
          features: [
            "Leads Inbox & Website Enquiry Form Embed",
            "Up to 50 Tour Packages & Itinerary Templates",
            "Automated Hotel Room & Vehicle Costing",
            "Printable Invoices, Discounts & EMI Schedules",
            "Masked Private Login & Enquiry URLs"
          ]
        },
        {
          id: "plan-growth",
          name: "Growth Tour Operator",
          tagline: "For busy destination agencies scaling departures",
          priceMonthly: "\u20B95,999",
          billingNote: "per month \xB7 up to 20 staff seats",
          highlighted: true,
          ctaLabel: "Book Growth Demo",
          features: [
            "Everything in Boutique Agency",
            "Meta WhatsApp Cloud API Inbox & Webhooks",
            "AI-Assisted Day-Wise Tour Package Drafting",
            "Vendor Payables Ledger & Net Profit Reports",
            "Custom Staff Roles & Granular Permissions",
            "Featured Tour Marketplace Placement"
          ]
        },
        {
          id: "plan-enterprise",
          name: "Multi-Agency / Self-Hosted",
          tagline: "For travel groups, franchises & B2B consolidators",
          priceMonthly: "Custom",
          billingNote: "dedicated Node.js + MySQL deployment",
          highlighted: false,
          ctaLabel: "Talk to Sales",
          features: [
            "Unlimited Isolated Tenant Companies",
            "Super Admin Governance & Marketplace Ranking",
            "One-Click MySQL (.sql) & JSON Backups",
            "Hostinger, VPS, or Docker Deployment Package",
            "Dedicated Onboarding & Staff Training Manual"
          ]
        }
      ]
    },
    faqSection: {
      heading: "Common questions from travel agency owners.",
      intro: "Practical answers on onboarding, data ownership, and daily desk workflows.",
      items: [
        {
          id: "faq-1",
          question: "Can multiple travel agencies or branches run on one installation?",
          answer: "Yes. Assist CRM 4Travel Agent is architected as a multi-tenant platform. Each agency receives its own masked login URL, masked website enquiry URL, private staff roles, and strictly isolated customer, booking, and finance records."
        },
        {
          id: "faq-2",
          question: "How does the Website Enquiry Form connect to our existing website?",
          answer: "Inside Settings, every agency gets a masked direct enquiry link and a ready-to-paste iframe snippet for WordPress, Webflow, or custom HTML sites. Submissions arrive straight into your Leads Inbox with spam protection built in."
        },
        {
          id: "faq-3",
          question: "Does the CRM calculate hotel rooms and vehicle days automatically?",
          answer: "Yes. Each hotel defines room occupancy caps and vendor/customer nightly rates, while transport vehicles define per-day rates. When you create a booking, the CRM computes exact room counts, consecutive stay nights, inclusive vehicle days, and supplier payables."
        },
        {
          id: "faq-4",
          question: "Can we export our database or host the CRM on our own Hostinger or VPS server?",
          answer: "Yes. You can download MySQL (.sql) and portable JSON snapshots anytime, and Super Admins can export a clean server deployment package compatible with Hostinger Node.js, Docker, or Ubuntu VPS hosting."
        }
      ]
    },
    featuresPage: {
      heading: "Every module engineered for real travel agency operations.",
      intro: "Explore how Assist CRM 4Travel Agent connects sales, itinerary production, supplier contracting, and accounting in a single role-scoped workspace.",
      chapters: [
        {
          id: "feat-1",
          indexLabel: "01.",
          moduleName: "Sales & Desk",
          headline: "Leads Inbox, WhatsApp Cloud API & Masked Enquiry Capture",
          description: "Consolidate website enquiries, marketplace requests, and inbound WhatsApp messages into a unified timeline. Phone deduplication ensures repeat travelers append to existing conversations instead of creating messy duplicate leads.",
          highlights: [
            "Private masked enquiry URL and embeddable iframe for your agency website",
            "Two-way WhatsApp conversation log with package & invoice quick-sends",
            "Follow-up date tracking, lead status pipeline, and executive assignment"
          ],
          image: "media:blog_whatsapp"
        },
        {
          id: "feat-2",
          indexLabel: "02.",
          moduleName: "Tour Catalog & AI Drafting",
          headline: "Multi-Tier Itinerary Templates & Supplier Rate Cards",
          description: "Build reusable day-by-day tour packages with Budget, Standard, and Luxury itinerary variants. Attach contracted hotels and transport fleets once, or generate a structured multi-day draft with AI in seconds.",
          highlights: [
            "Dual vendor cost vs. customer selling price tracking on every hotel and vehicle",
            "Occupancy-aware room calculation based on adults and children per room",
            "One-click opt-in to publish selected packages to the public Tour Marketplace"
          ],
          image: "media:feature_itinerary"
        },
        {
          id: "feat-3",
          indexLabel: "03.",
          moduleName: "Finance & Settlements",
          headline: "EMI Installment Billing, Customer Receipts & Vendor Payables",
          description: "Turn confirmed bookings into clean, printable customer invoices with fixed or percentage discounts. Track partial advances, installment due dates, and every rupee owed to hoteliers and transport agents.",
          highlights: [
            "Automatic EMI installment splitting with overdue and partial status tracking",
            "Auto-generated hotel and transport vendor dues linked directly to booking IDs",
            "Live P&L reporting showing revenue, receivables, supplier cost, and net margin"
          ],
          image: "media:blog_himalaya"
        },
        {
          id: "feat-4",
          indexLabel: "04.",
          moduleName: "Governance & Multi-Tenancy",
          headline: "Role-Based Access, Masked Portals & Complete Backups",
          description: "Define custom permissions per staff role so sales executives see leads without seeing agency profit reports. Provision new agency tenants in seconds with masked login URLs and full MySQL/JSON export support.",
          highlights: [
            "13 granular permission keys across Sales, Operations, Finance, Catalog, and Admin",
            "Opaque masked portal URLs that keep numeric tenant IDs private",
            "Server-side password hashing, Bearer session isolation, and Hostinger Node.js readiness"
          ],
          image: "media:hero_desk"
        }
      ]
    },
    contactPage: {
      heading: "Schedule a walkthrough tailored to your travel agency.",
      intro: "Tell us about your team size and destinations. We will walk you through a live workspace with your own itinerary and billing workflow.",
      email: "sales@assistuindia.com",
      phone: "+91 98160 44210",
      whatsapp: "+91 98160 44210",
      officeAddress: "Assist CRM Solutions, Sector 17 Plaza, Chandigarh & Remote Support Pan-India",
      businessHours: "Monday to Saturday, 9:30 AM \u2013 7:00 PM IST"
    },
    footer: {
      summary: "Assist CRM 4Travel Agent is a multi-tenant operations platform for travel agencies, destination management companies, and custom tour operators.",
      copyright: "\xA9 2026 Assist CRM 4Travel Agent. All rights reserved."
    },
    pageSeo: {
      home: {
        title: "Assist CRM 4Travel Agent \u2013 Travel Agency CRM & Itinerary Software",
        description: "Manage travel leads, WhatsApp enquiries, day-wise itineraries, automated hotel and fleet bookings, EMI billing, and vendor payouts in one CRM.",
        keywords: "travel agency CRM, tour operator software, travel itinerary builder, WhatsApp travel CRM, EMI billing for travel agents",
        canonicalUrl: "",
        robots: "index,follow",
        ogTitle: "Assist CRM 4Travel Agent \u2013 Complete CRM for Travel Agencies",
        ogDescription: "Replace scattered WhatsApp chats and spreadsheets with a unified travel agency CRM built for leads, itineraries, bookings, EMI billing, and vendor payouts.",
        ogImage: "media:hero_desk",
        twitterCard: "summary_large_image",
        schemaType: "SoftwareApplication"
      },
      features: {
        title: "Features \u2013 Assist CRM 4Travel Agent Modules & Workflows",
        description: "Explore WhatsApp leads inbox, AI tour package drafting, automated hotel and transport costing, EMI billing, vendor payables, and multi-tenant portals.",
        keywords: "travel CRM features, tour booking software modules, hotel room calculation CRM, vendor payment tracking travel agency",
        canonicalUrl: "",
        robots: "index,follow",
        ogTitle: "Assist CRM 4Travel Agent Features & Modules",
        ogDescription: "See how sales, itinerary planning, supplier rate cards, EMI billing, and P&L reporting connect inside Assist CRM 4Travel Agent.",
        ogImage: "media:feature_itinerary",
        twitterCard: "summary_large_image",
        schemaType: "WebPage"
      },
      pricing: {
        title: "Pricing \u2013 Assist CRM 4Travel Agent Plans for Tour Operators",
        description: "Transparent monthly and self-hosted multi-agency pricing for Assist CRM 4Travel Agent. Start with Boutique Agency or scale with Growth Tour Operator.",
        keywords: "travel agency CRM pricing, tour operator software India price, multi-tenant travel CRM cost",
        canonicalUrl: "",
        robots: "index,follow",
        ogTitle: "Assist CRM 4Travel Agent Pricing Plans",
        ogDescription: "Compare Boutique Agency, Growth Tour Operator, and Self-Hosted Multi-Agency CRM plans with zero hidden per-booking commissions.",
        ogImage: "media:hero_desk",
        twitterCard: "summary_large_image",
        schemaType: "FAQPage"
      },
      blog: {
        title: "Travel Agency Growth Blog \u2013 Assist CRM 4Travel Agent",
        description: "Practical playbooks on WhatsApp lead conversion, tour package costing, EMI payment collection, and scaling a modern travel agency.",
        keywords: "travel agency blog, tour operator tips, WhatsApp travel sales guide, travel itinerary pricing strategy",
        canonicalUrl: "",
        robots: "index,follow",
        ogTitle: "Assist CRM 4Travel Agent Blog & Operations Playbooks",
        ogDescription: "Read operational guides written for tour operators covering WhatsApp sales, dynamic itinerary templates, and protecting trip profit margins.",
        ogImage: "media:blog_himalaya",
        twitterCard: "summary_large_image",
        schemaType: "Blog"
      },
      contact: {
        title: "Book a Demo \u2013 Contact Assist CRM 4Travel Agent",
        description: "Request a personalized live demo of Assist CRM 4Travel Agent for your travel agency or multi-branch tour operation.",
        keywords: "book travel CRM demo, contact Assist CRM 4Travel Agent, travel software consultation",
        canonicalUrl: "",
        robots: "index,follow",
        ogTitle: "Book a Live Demo \u2013 Assist CRM 4Travel Agent",
        ogDescription: "Schedule a walkthrough of Assist CRM 4Travel Agent tailored to your destination packages, billing rules, and team permissions.",
        ogImage: "media:hero_desk",
        twitterCard: "summary_large_image",
        schemaType: "ContactPage"
      }
    },
    blogs: [
      {
        id: "blog-whatsapp-speed",
        slug: "convert-whatsapp-travel-enquiries-faster",
        title: "How Travel Agencies Cut Quote Turnaround Under 5 Minutes on WhatsApp",
        excerpt: "Most holiday buyers message three to five agencies at once. Here is how structuring reusable itinerary templates and a shared WhatsApp inbox wins bookings without discounting.",
        content: `When a family plans a 6-day Ladakh or Kashmir trip, they rarely wait 24 hours for a custom quotation. The agency that replies first with a clear day-by-day plan and transparent room count usually anchors the entire buying conversation.

## Why spreadsheets slow down your best sales executives

When every quote starts from a blank Word file or scattered Excel tabs, your team spends 40 minutes recalculating rooms, checking seasonal hotel rates, and copying driver per-day tariffs. During peak season, leads sit unread until evening\u2014by which time the traveler has already paid an advance elsewhere.

## Three habits of high-converting travel desks

- Group your core circuits into Budget, Standard, and Luxury itinerary templates so executives only adjust dates and headcount.
- Store contracted hotel vendor rates alongside selling rates so your team never quotes an outdated tariff.
- Log every website enquiry and WhatsApp message in one deduplicated inbox with an explicit follow-up date.

> Speed paired with structured accuracy builds immediate buyer trust. Travelers equate an organized quotation with a stress-free trip on the ground.

## Connecting enquiries directly to bookings

Once a traveler approves the quote, converting that lead into a live booking should automatically carry forward hotel stays, vehicle assignments, and payment schedules\u2014eliminating double entry between sales and operations.`,
        category: "Sales Operations",
        authorName: "Raghav Thakur",
        authorRole: "Product & Travel Ops Advisor",
        coverImage: "media:blog_whatsapp",
        readTimeMinutes: 5,
        status: "published",
        featured: true,
        publishedAt: "2026-03-18",
        updatedAt: now,
        seo: {
          title: "Cut Travel Quote Turnaround Under 5 Min on WhatsApp | Assist CRM",
          description: "Learn how travel agencies use structured itinerary templates and a shared WhatsApp inbox to send accurate trip quotes in under 5 minutes.",
          keywords: "WhatsApp travel sales, travel agency quote speed, itinerary templates CRM",
          canonicalUrl: "",
          robots: "index,follow",
          ogTitle: "How Travel Agencies Cut Quote Turnaround Under 5 Minutes on WhatsApp",
          ogDescription: "A practical playbook for tour operators to convert WhatsApp inquiries faster using reusable itinerary templates and live hotel rate cards.",
          ogImage: "media:blog_whatsapp",
          twitterCard: "summary_large_image",
          schemaType: "Article"
        }
      },
      {
        id: "blog-vendor-margins",
        slug: "protect-tour-margins-vendor-payout-ledger",
        title: "Stopping Profit Leakage: Tracking Hotel & Fleet Payables Per Booking",
        excerpt: "A busy peak season can look profitable in your bank account while hiding unpaid hotel invoices and driver dues. Learn how booking-linked vendor ledgers protect net margin.",
        content: `Collecting a \u20B91,20,000 package booking feels great\u2014until two weeks after the group returns and three different hoteliers and a transport fleet owner send reconciliation bills you never accrued against the trip.

## Separate customer selling rates from supplier costs

Every hotel room and vehicle inside your catalog carries two numbers: what you pay the supplier and what you quote the traveler. Keeping both values structured inside your CRM ensures every confirmed booking instantly computes your true gross margin.

## Automate payables the moment a booking confirms

- Generate hotel payable rows automatically from check-in/check-out nights and calculated room counts.
- Generate transport payable rows from inclusive start-to-end vehicle days.
- Record every partial UPI or bank settlement with payment reference numbers so nothing gets paid twice.

> Profit is not what lands in your current account on booking day\u2014profit is what remains after every hotel, cab, and permit is settled.

## Monthly P&L without manual reconciliation

When customer EMI receipts and supplier payment logs share the same booking reference, your finance report shows realized cash profit, customer receivables, and unpaid supplier balances in real time.`,
        category: "Finance & Margins",
        authorName: "Vikram Negi",
        authorRole: "Travel Finance Specialist",
        coverImage: "media:blog_himalaya",
        readTimeMinutes: 6,
        status: "published",
        featured: false,
        publishedAt: "2026-03-04",
        updatedAt: now,
        seo: {
          title: "Stop Tour Profit Leakage with Vendor Payout Ledgers | Assist CRM",
          description: "Track hotel and transport payables per booking alongside customer EMI receipts to protect your travel agency net profit margins.",
          keywords: "travel agency accounting, tour operator vendor payments, travel P&L CRM",
          canonicalUrl: "",
          robots: "index,follow",
          ogTitle: "Stopping Profit Leakage: Tracking Hotel & Fleet Payables Per Booking",
          ogDescription: "How tour operators eliminate supplier reconciliation surprises by linking hotel and fleet dues directly to every confirmed booking.",
          ogImage: "media:blog_himalaya",
          twitterCard: "summary_large_image",
          schemaType: "Article"
        }
      },
      {
        id: "blog-itinerary-tiers",
        slug: "three-tier-itinerary-pricing-for-tour-operators",
        title: "Why Offering Budget, Standard, and Luxury Templates Lifts Conversion Rates",
        excerpt: "Sending a single take-it-or-leave-it tour price forces travelers to shop around. Presenting three curated stay tiers keeps the decision inside your agency.",
        content: `When a client asks for a 5-night hill station package without stating a firm budget, guessing wrong in either direction loses the booking. Quote too high and they ghost; quote too low and they assume your hotels are subpar.

## Let travelers self-select their comfort level

By attaching three structured templates\u2014Budget, Standard, and Luxury\u2014to the same core route, your sales desk can reply in seconds with transparent upgrades across hotel category and vehicle type.

### What changes across tiers

- Stay properties move from clean boutique homestays to 4-star resorts or luxury camps while keeping the proven sightseeing route intact.
- Vehicle assignments shift cleanly from Sedan to Innova Crysta or Tempo Traveller based on group size.
- Inclusions, exclusions, and payment policy stay consistent and pre-filled from company defaults.

> Travelers rarely compare your Standard and Luxury tiers against a competitor\u2014they compare them against each other.

## Publish your best packages to attract direct buyers

Once your templates are perfected internally, opting your top itineraries into the public Tour Marketplace brings fresh inbound requests directly to your agency desk.`,
        category: "Itinerary Design",
        authorName: "Meera Chauhan",
        authorRole: "Senior Destination Planner",
        coverImage: "media:feature_itinerary",
        readTimeMinutes: 4,
        status: "published",
        featured: false,
        publishedAt: "2026-02-19",
        updatedAt: now,
        seo: {
          title: "3-Tier Itinerary Pricing Strategy for Travel Agents | Assist CRM",
          description: "Increase travel agency booking conversions by presenting Budget, Standard, and Luxury itinerary templates from a single destination package.",
          keywords: "travel itinerary tiers, tour package pricing strategy, travel agency sales tips",
          canonicalUrl: "",
          robots: "index,follow",
          ogTitle: "Why Offering Budget, Standard, and Luxury Templates Lifts Conversion Rates",
          ogDescription: "Learn how structured 3-tier tour templates help travel agencies close higher-value bookings without slow custom requoting.",
          ogImage: "media:feature_itinerary",
          twitterCard: "summary_large_image",
          schemaType: "Article"
        }
      }
    ],
    updatedAt: now
  };
}

// server.ts
function resolvePort() {
  const idx = process.argv.indexOf("--port");
  if (idx !== -1 && process.argv[idx + 1]) {
    const parsed = Number(process.argv[idx + 1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const envPort = Number(process.env.PORT);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3e3;
}
function resolveRootDir() {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  if (fs.existsSync(path.join(currentDir, "package.json"))) {
    return currentDir;
  }
  const parentDir = path.resolve(currentDir, "..");
  if (fs.existsSync(path.join(parentDir, "package.json"))) {
    return parentDir;
  }
  return path.resolve(process.cwd());
}
var ROOT_DIR = resolveRootDir();
var AUTH_STORE_DIR = path.join(ROOT_DIR, "data");
var AUTH_STORE_PATH = path.join(AUTH_STORE_DIR, "auth-store.json");
var WEBSITE_CMS_PATH = path.join(AUTH_STORE_DIR, "website-cms.json");
var PORT = resolvePort();
var IS_PROD = process.env.NODE_ENV === "production";
var SESSION_SECRET = process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16 ? process.env.SESSION_SECRET : crypto.randomBytes(32).toString("hex");
function staffKey(companyId, email) {
  return `${companyId}:${email.trim().toLowerCase()}`;
}
var staffDirectory = /* @__PURE__ */ new Map([
  [
    staffKey(1, "raghav@uniquedestination.in"),
    {
      employeeId: 1,
      companyId: 1,
      companyName: "Unique Destination",
      name: "Raghav Thakur",
      email: "raghav@uniquedestination.in",
      roleId: 1,
      roleName: "Agency Admin"
    }
  ],
  [
    staffKey(1, "meera@uniquedestination.in"),
    {
      employeeId: 2,
      companyId: 1,
      companyName: "Unique Destination",
      name: "Meera Chauhan",
      email: "meera@uniquedestination.in",
      roleId: 2,
      roleName: "Sales Executive"
    }
  ],
  [
    staffKey(1, "vikram@uniquedestination.in"),
    {
      employeeId: 3,
      companyId: 1,
      companyName: "Unique Destination",
      name: "Vikram Negi",
      email: "vikram@uniquedestination.in",
      roleId: 3,
      roleName: "Accounts Manager"
    }
  ],
  [
    staffKey(2, "tenzin@himalayantrails.in"),
    {
      employeeId: 4,
      companyId: 2,
      companyName: "Himalayan Trails Co.",
      name: "Tenzin Dorje",
      email: "tenzin@himalayantrails.in",
      roleId: 4,
      roleName: "Agency Admin"
    }
  ],
  [
    staffKey(2, "sonam@himalayantrails.in"),
    {
      employeeId: 5,
      companyId: 2,
      companyName: "Himalayan Trails Co.",
      name: "Sonam Angmo",
      email: "sonam@himalayantrails.in",
      roleId: 5,
      roleName: "Sales Executive"
    }
  ]
]);
var tenantRegistry = /* @__PURE__ */ new Map([
  [
    1,
    {
      companyId: 1,
      companyName: "Unique Destination",
      portalCode: encodeCompanyPortalCode(1),
      status: "active",
      aiPackageSubscription: true,
      accountExpiryDate: "",
      autoManageByExpiry: true,
      maxUsers: 10
    }
  ],
  [
    2,
    {
      companyId: 2,
      companyName: "Himalayan Trails Co.",
      portalCode: encodeCompanyPortalCode(2),
      status: "active",
      aiPackageSubscription: true,
      accountExpiryDate: "",
      autoManageByExpiry: true,
      maxUsers: 5
    }
  ]
]);
var agencyPasswordHashes = /* @__PURE__ */ new Map();
var superAdminAccount = null;
var revokedJtis = /* @__PURE__ */ new Set();
function isValidStoredPassword(val) {
  return Boolean(val) && typeof val === "object" && typeof val.salt === "string" && typeof val.hash === "string" && val.salt.length > 0 && val.hash.length > 0;
}
function loadAuthStore() {
  try {
    if (!fs.existsSync(AUTH_STORE_PATH)) return;
    const raw = fs.readFileSync(AUTH_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;
    if (Array.isArray(parsed.tenants)) {
      for (const t of parsed.tenants) {
        if (t && Number.isInteger(t.companyId) && t.companyId > 0 && typeof t.companyName === "string") {
          const portalCode = sanitizePortalCode(t.portalCode) ?? encodeCompanyPortalCode(t.companyId);
          tenantRegistry.set(t.companyId, {
            companyId: t.companyId,
            companyName: t.companyName,
            portalCode,
            status: t.status === "suspended" ? "suspended" : "active",
            aiPackageSubscription: typeof t.aiPackageSubscription === "boolean" ? t.aiPackageSubscription : DEFAULT_TENANT_POLICY.aiPackageSubscription,
            accountExpiryDate: sanitizeExpiryDate(t.accountExpiryDate),
            autoManageByExpiry: typeof t.autoManageByExpiry === "boolean" ? t.autoManageByExpiry : DEFAULT_TENANT_POLICY.autoManageByExpiry,
            maxUsers: sanitizeMaxUsers(t.maxUsers, DEFAULT_TENANT_POLICY.maxUsers)
          });
        }
      }
    }
    if (Array.isArray(parsed.staff)) {
      for (const s of parsed.staff) {
        if (s && Number.isInteger(s.companyId) && s.companyId > 0 && typeof s.email === "string" && s.email.includes("@") && typeof s.name === "string") {
          const email = s.email.trim().toLowerCase();
          staffDirectory.set(staffKey(s.companyId, email), {
            employeeId: Number(s.employeeId) || 1,
            companyId: s.companyId,
            companyName: String(s.companyName || tenantRegistry.get(s.companyId)?.companyName || "Agency"),
            name: s.name,
            email,
            roleId: Number(s.roleId) || 1,
            roleName: String(s.roleName || "Staff"),
            isActive: s.isActive !== false
          });
        }
      }
    }
    if (parsed.agencyPasswordHashes && typeof parsed.agencyPasswordHashes === "object") {
      for (const [k, v] of Object.entries(parsed.agencyPasswordHashes)) {
        if (k.includes(":") && isValidStoredPassword(v)) {
          agencyPasswordHashes.set(k, { salt: v.salt, hash: v.hash });
        }
      }
    }
    if (parsed.superAdminAccount && typeof parsed.superAdminAccount.email === "string" && isValidStoredPassword(parsed.superAdminAccount.passwordHash)) {
      superAdminAccount = {
        email: parsed.superAdminAccount.email.trim().toLowerCase(),
        name: String(parsed.superAdminAccount.name || "Platform Super Admin"),
        passwordHash: {
          salt: parsed.superAdminAccount.passwordHash.salt,
          hash: parsed.superAdminAccount.passwordHash.hash
        }
      };
    }
  } catch (err) {
    console.warn("Could not load persisted auth store; using defaults:", err);
  }
}
function persistAuthStore() {
  try {
    if (!fs.existsSync(AUTH_STORE_DIR)) {
      fs.mkdirSync(AUTH_STORE_DIR, { recursive: true, mode: 448 });
    }
    const payload = {
      version: 1,
      tenants: Array.from(tenantRegistry.values()),
      staff: Array.from(staffDirectory.values()),
      agencyPasswordHashes: Object.fromEntries(agencyPasswordHashes.entries()),
      superAdminAccount
    };
    const tmpPath = `${AUTH_STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), { encoding: "utf8", mode: 384 });
    fs.renameSync(tmpPath, AUTH_STORE_PATH);
  } catch (err) {
    console.warn("Could not persist auth store:", err);
  }
}
function findTenantByPortalCode(rawCode) {
  const code = sanitizePortalCode(rawCode);
  if (!code) return null;
  for (const tenant of tenantRegistry.values()) {
    if (tenant.portalCode.toLowerCase() === code) {
      return tenant;
    }
  }
  const decodedId = decodeCompanyPortalCode(code);
  if (decodedId !== null) {
    return tenantRegistry.get(decodedId) ?? null;
  }
  return null;
}
function resolveCompanyScopeFromBody(body) {
  if (body?.portalCode !== void 0 && body?.portalCode !== null && String(body.portalCode).trim() !== "") {
    const tenant = findTenantByPortalCode(body.portalCode);
    if (!tenant) return { ok: false };
    return { ok: true, companyId: tenant.companyId };
  }
  if (body?.companyId !== void 0 && body?.companyId !== null && String(body.companyId).trim() !== "") {
    const parsed = Number(body.companyId);
    if (!Number.isInteger(parsed) || parsed <= 0) return { ok: false };
    return { ok: true, companyId: parsed };
  }
  return { ok: true, companyId: void 0 };
}
function findStaffByScope(email, requestedCompanyId) {
  const normalized = email.trim().toLowerCase();
  if (requestedCompanyId !== void 0 && Number.isInteger(requestedCompanyId) && requestedCompanyId > 0) {
    const exact = staffDirectory.get(staffKey(requestedCompanyId, normalized));
    return exact ? [exact] : [];
  }
  const matches = [];
  for (const entry of staffDirectory.values()) {
    if (entry.email === normalized) {
      matches.push(entry);
    }
  }
  return matches;
}
function getOrDefaultTenantEntry(companyId, fallbackName = "Agency", fallbackPortalCode) {
  const existing = tenantRegistry.get(companyId);
  if (existing) return existing;
  return {
    companyId,
    companyName: fallbackName,
    portalCode: sanitizePortalCode(fallbackPortalCode) ?? encodeCompanyPortalCode(companyId),
    status: DEFAULT_TENANT_POLICY.status,
    aiPackageSubscription: DEFAULT_TENANT_POLICY.aiPackageSubscription,
    accountExpiryDate: DEFAULT_TENANT_POLICY.accountExpiryDate,
    autoManageByExpiry: DEFAULT_TENANT_POLICY.autoManageByExpiry,
    maxUsers: DEFAULT_TENANT_POLICY.maxUsers
  };
}
function countActiveStaffForCompany(companyId) {
  let count = 0;
  for (const entry of staffDirectory.values()) {
    if (entry.companyId === companyId && entry.isActive !== false) {
      count += 1;
    }
  }
  return count;
}
function validateAgencyAccess(companyId, email) {
  const tenant = getOrDefaultTenantEntry(companyId);
  const access = evaluateTenantAccess(tenant);
  if (access.effectiveStatus === "suspended") {
    const error = access.reason === "expired_auto_disabled" && tenant.accountExpiryDate ? `This agency account expired on ${tenant.accountExpiryDate} and was automatically disabled. Contact your platform Super Admin to renew.` : "This agency account is currently suspended. Contact your platform Super Admin to reactivate access.";
    return { ok: false, error, tenant, access };
  }
  if (email) {
    const staff = staffDirectory.get(staffKey(companyId, email));
    if (staff && staff.isActive === false) {
      return {
        ok: false,
        error: "Your staff account has been deactivated by your Agency Admin.",
        tenant,
        access
      };
    }
  }
  return { ok: true, tenant, access };
}
loadAuthStore();
var websiteCmsStore = createDefaultWebsiteCms();
var websiteDemoRequests = [];
var demoRequestRateLimits = /* @__PURE__ */ new Map();
function sanitizeSlug(raw) {
  const cleaned = String(raw ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 90);
  return cleaned || `post-${Date.now()}`;
}
function sanitizeSafeUrlString(raw) {
  const val = String(raw ?? "").trim();
  if (!val) return "";
  if (val.startsWith("media:") && /^media:[a-z0-9_-]{2,40}$/i.test(val)) return val;
  if (val.startsWith("/") && !val.startsWith("//")) return val.slice(0, 300);
  if (val.startsWith("#")) return val.slice(0, 120);
  try {
    const parsed = new URL(val);
    if (parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:" || parsed.protocol === "tel:") {
      return parsed.toString().slice(0, 400);
    }
  } catch {
  }
  return "";
}
var SAFE_RASTER_LOGO_DATA_REGEX = /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
function sanitizeSafeLogoUrl(raw) {
  const val = String(raw ?? "").trim();
  if (!val) return "";
  if (val.startsWith("data:")) {
    if (val.length <= 55e4 && SAFE_RASTER_LOGO_DATA_REGEX.test(val)) {
      return val;
    }
    return "";
  }
  if (val.startsWith("/") && !val.startsWith("//")) return val.slice(0, 300);
  try {
    const parsed = new URL(val);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString().slice(0, 400);
    }
  } catch {
  }
  return "";
}
function sanitizeSeoMeta(raw, fallback) {
  const obj = raw && typeof raw === "object" ? raw : {};
  const validRobots = ["index,follow", "noindex,follow", "noindex,nofollow"];
  const validSchemas = [
    "SoftwareApplication",
    "WebPage",
    "Blog",
    "Article",
    "ContactPage",
    "FAQPage"
  ];
  return {
    title: String(obj.title ?? fallback.title).trim().slice(0, 140) || fallback.title,
    description: String(obj.description ?? fallback.description).trim().slice(0, 320),
    keywords: String(obj.keywords ?? fallback.keywords).trim().slice(0, 320),
    canonicalUrl: sanitizeSafeUrlString(obj.canonicalUrl ?? fallback.canonicalUrl),
    robots: validRobots.includes(obj.robots) ? obj.robots : fallback.robots,
    ogTitle: String(obj.ogTitle ?? fallback.ogTitle).trim().slice(0, 140),
    ogDescription: String(obj.ogDescription ?? fallback.ogDescription).trim().slice(0, 320),
    ogImage: sanitizeSafeUrlString(obj.ogImage ?? fallback.ogImage) || fallback.ogImage,
    twitterCard: obj.twitterCard === "summary" ? "summary" : "summary_large_image",
    schemaType: validSchemas.includes(obj.schemaType) ? obj.schemaType : fallback.schemaType
  };
}
function loadWebsiteCmsStore() {
  try {
    if (!fs.existsSync(WEBSITE_CMS_PATH)) return;
    const raw = fs.readFileSync(WEBSITE_CMS_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;
    const defaults = createDefaultWebsiteCms();
    if (parsed.cms && typeof parsed.cms === "object") {
      websiteCmsStore = {
        ...defaults,
        ...parsed.cms,
        hero: { ...defaults.hero, ...parsed.cms.hero || {} },
        capabilitiesSection: {
          ...defaults.capabilitiesSection,
          ...parsed.cms.capabilitiesSection || {}
        },
        workflowShowcase: {
          ...defaults.workflowShowcase,
          ...parsed.cms.workflowShowcase || {}
        },
        caseStudiesSection: {
          ...defaults.caseStudiesSection,
          ...parsed.cms.caseStudiesSection || {}
        },
        pricingSection: {
          ...defaults.pricingSection,
          ...parsed.cms.pricingSection || {}
        },
        faqSection: {
          ...defaults.faqSection,
          ...parsed.cms.faqSection || {}
        },
        featuresPage: {
          ...defaults.featuresPage,
          ...parsed.cms.featuresPage || {}
        },
        contactPage: {
          ...defaults.contactPage,
          ...parsed.cms.contactPage || {}
        },
        footer: {
          ...defaults.footer,
          ...parsed.cms.footer || {}
        },
        pageSeo: {
          home: sanitizeSeoMeta(parsed.cms.pageSeo?.home, defaults.pageSeo.home),
          features: sanitizeSeoMeta(parsed.cms.pageSeo?.features, defaults.pageSeo.features),
          pricing: sanitizeSeoMeta(parsed.cms.pageSeo?.pricing, defaults.pageSeo.pricing),
          blog: sanitizeSeoMeta(parsed.cms.pageSeo?.blog, defaults.pageSeo.blog),
          contact: sanitizeSeoMeta(parsed.cms.pageSeo?.contact, defaults.pageSeo.contact)
        },
        blogs: Array.isArray(parsed.cms.blogs) ? parsed.cms.blogs : defaults.blogs
      };
    }
    if (Array.isArray(parsed.demoRequests)) {
      websiteDemoRequests = parsed.demoRequests;
    }
  } catch (err) {
    console.warn("Could not load persisted website CMS; using defaults:", err);
  }
}
function persistWebsiteCmsStore() {
  try {
    if (!fs.existsSync(AUTH_STORE_DIR)) {
      fs.mkdirSync(AUTH_STORE_DIR, { recursive: true, mode: 448 });
    }
    const payload = {
      version: 1,
      cms: websiteCmsStore,
      demoRequests: websiteDemoRequests
    };
    const tmpPath = `${WEBSITE_CMS_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), { encoding: "utf8", mode: 384 });
    fs.renameSync(tmpPath, WEBSITE_CMS_PATH);
  } catch (err) {
    console.warn("Could not persist website CMS:", err);
  }
}
loadWebsiteCmsStore();
function escapeHtmlAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function resolveRequestOrigin(req) {
  if (process.env.APP_URL && /^https?:\/\//i.test(process.env.APP_URL)) {
    return process.env.APP_URL.replace(/\/+$/, "");
  }
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").split(",")[0].trim();
  const host = String(req.headers["x-forwarded-host"] || req.get("host") || "localhost:3000").split(",")[0].trim();
  return `${proto}://${host}`;
}
function resolveSeoForPath(pathname) {
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const map = {
    "/": "home",
    "/features": "features",
    "/pricing": "pricing",
    "/blog": "blog",
    "/contact": "contact"
  };
  if (map[cleanPath]) {
    return { seo: websiteCmsStore.pageSeo[map[cleanPath]] };
  }
  if (cleanPath.startsWith("/blog/")) {
    const slug = decodeURIComponent(cleanPath.slice("/blog/".length));
    const post = websiteCmsStore.blogs.find((b) => b.slug === slug && b.status === "published");
    if (post) {
      return { seo: post.seo, blog: post };
    }
  }
  return null;
}
function injectDynamicSeoIntoHtml(html, req) {
  const resolved = resolveSeoForPath(req.path);
  if (!resolved) return html;
  const { seo, blog } = resolved;
  const origin = resolveRequestOrigin(req);
  const canonical = seo.canonicalUrl && /^https?:\/\//i.test(seo.canonicalUrl) ? seo.canonicalUrl : `${origin}${req.path === "/" ? "/" : req.path}`;
  const title = seo.title || websiteCmsStore.brandName;
  const description = seo.description || "";
  const ogTitle = seo.ogTitle || title;
  const ogDescription = seo.ogDescription || description;
  const jsonLdObj = blog && seo.schemaType === "Article" ? {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: blog.title,
    description: ogDescription,
    datePublished: blog.publishedAt,
    dateModified: blog.updatedAt,
    author: { "@type": "Person", name: blog.authorName },
    publisher: { "@type": "Organization", name: websiteCmsStore.brandName },
    mainEntityOfPage: canonical
  } : {
    "@context": "https://schema.org",
    "@type": seo.schemaType || "WebPage",
    name: title,
    description,
    url: canonical
  };
  const jsonLdString = JSON.stringify(jsonLdObj).replace(/</g, "\\u003c");
  const injectedHead = [
    `<title>${escapeHtmlAttr(title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(description)}" />`,
    seo.keywords ? `<meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />` : "",
    `<meta name="robots" content="${escapeHtmlAttr(seo.robots || "index,follow")}" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(canonical)}" />`,
    `<meta property="og:type" content="${seo.schemaType === "Article" ? "article" : "website"}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(websiteCmsStore.brandName)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(ogDescription)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(canonical)}" />`,
    `<meta name="twitter:card" content="${escapeHtmlAttr(seo.twitterCard || "summary_large_image")}" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(ogDescription)}" />`,
    `<script id="assist-crm-dynamic-jsonld" type="application/ld+json">${jsonLdString}</script>`
  ].filter(Boolean).join("\n    ");
  let out = html.replace(/<title>[\s\S]*?<\/title>/i, "");
  out = out.replace(/<meta\s+name="(description|keywords|robots|twitter:card|twitter:title|twitter:description)"[^>]*>\s*/gi, "");
  out = out.replace(/<meta\s+property="og:(title|description|type|url|site_name)"[^>]*>\s*/gi, "");
  return out.replace(/<\/head>/i, `    ${injectedHead}
  </head>`);
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}
function verifyPassword(password, stored) {
  const derived = crypto.scryptSync(password, stored.salt, 64);
  const expected = Buffer.from(stored.hash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
function timingSafeStringCompare(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
function signToken(payload) {
  const full = {
    ...payload,
    jti: crypto.randomBytes(16).toString("hex"),
    exp: Date.now() + 12 * 60 * 60 * 1e3
    // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifyToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  if (!timingSafeStringCompare(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.exp !== "number" || Date.now() > parsed.exp) return null;
    if (revokedJtis.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}
function extractBearer(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  return verifyToken(header.slice(7).trim());
}
function requireScope(allowedScopes) {
  return (req, res, next) => {
    const session = extractBearer(req);
    if (!session) {
      res.status(401).json({ error: "Authentication required. Please sign in." });
      return;
    }
    if (!allowedScopes.includes(session.scope)) {
      res.status(403).json({ error: "Access denied for this portal role." });
      return;
    }
    if (session.scope === "agency" && typeof session.companyId === "number") {
      const check = validateAgencyAccess(session.companyId, session.email);
      if (!check.ok) {
        res.status(403).json({ error: check.error, accountDisabled: true });
        return;
      }
    }
    req.session = session;
    next();
  };
}
function normalizeEnvValue(val) {
  const trimmed = (val || "").trim();
  if (trimmed.length >= 2 && (trimmed.startsWith('"') && trimmed.endsWith('"') || trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}
function getEnvSuperAdminConfig() {
  const envPass = normalizeEnvValue(process.env.SUPER_ADMIN_PASSWORD);
  const envEmail = (normalizeEnvValue(process.env.SUPER_ADMIN_EMAIL) || "superadmin@assistcrm.in").toLowerCase();
  return { envPass, envEmail, configured: envPass.length > 0 };
}
function getEnvAgencyDefaultPassword() {
  return normalizeEnvValue(process.env.AGENCY_DEFAULT_PASSWORD);
}
function isUsableSecret(val) {
  const cleaned = normalizeEnvValue(val);
  if (!cleaned) return false;
  if (cleaned === "MY_GEMINI_API_KEY" || cleaned === "MY_OPENAI_API_KEY") return false;
  return true;
}
function parseJsonLoose(raw) {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}
async function runWithRetry(fn, maxAttempts = 2) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isPermanent = /400|401|403|404|API_KEY_INVALID|PERMISSION_DENIED|invalid_api_key/i.test(msg);
      if (isPermanent || attempt >= maxAttempts) break;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw lastErr;
}
var VALID_ARTWORKS = /* @__PURE__ */ new Set(["ladakh", "kashmir", "spiti", "himachal", "kerala", "rajasthan"]);
async function generateTourPackageWithAI(params) {
  const { prompt, destinationHint, durationDaysHint, hotelNames = [], vehicleNames = [] } = params;
  const systemInstruction = `You are a senior Indian travel agency product designer creating structured tour packages for a B2B travel CRM.
Given a brief prompt from an agency staff member, produce a realistic, commercially accurate tour package in JSON with:
- name: crisp marketing title (max 70 chars)
- destination: primary region/city (e.g. "Ladakh", "Kashmir", "Spiti Valley", "Kerala", "Rajasthan", "Himachal Pradesh")
- durationDays: integer between 2 and 14
- durationNights: integer equal to durationDays - 1
- summary: 2-sentence compelling customer-facing overview
- artwork: one of "ladakh", "kashmir", "spiti", "himachal", "kerala", "rajasthan"
- publicPriceAdult: realistic INR integer per adult (e.g. 18500)
- publicPriceChild: realistic INR integer per child (roughly 55-65% of adult price)
- inclusions: newline-separated bullet items (no markdown symbols, 4-6 concise lines)
- exclusions: newline-separated bullet items (no markdown symbols, 4-5 concise lines)
- terms: 3 concise booking terms separated by newlines
- paymentPolicy: 3 concise payment milestone lines separated by newlines
- templateName: itinerary edition name (e.g. "Honeymoon Signature", "Standard Comfort", "Luxury Expedition")
- templateSummary: 1-sentence summary of the stays and transport tier
- days: array of exactly durationDays objects, each with dayNumber (1..durationDays), title (short day headline), and description (2 concise sentences of route and sights).`;
  const userPrompt = [
    `Agent prompt: ${prompt}`,
    destinationHint ? `Preferred destination: ${destinationHint}` : "",
    durationDaysHint ? `Preferred duration: ${durationDaysHint} days` : "",
    hotelNames.length > 0 ? `Agency catalog hotels available: ${hotelNames.slice(0, 8).join(", ")}` : "",
    vehicleNames.length > 0 ? `Agency catalog vehicles available: ${vehicleNames.slice(0, 8).join(", ")}` : "",
    "Return valid JSON only."
  ].filter(Boolean).join("\n");
  const openaiKey = normalizeEnvValue(process.env.OPENAI_API_KEY);
  const geminiKey = normalizeEnvValue(process.env.GEMINI_API_KEY);
  const hasOpenAI = isUsableSecret(openaiKey);
  const hasGemini = isUsableSecret(geminiKey);
  const errors = [];
  if (hasOpenAI) {
    try {
      const model = normalizeEnvValue(process.env.OPENAI_MODEL) || "gpt-4o-mini";
      const result = await runWithRetry(async () => {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          signal: AbortSignal.timeout(25e3),
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`
          },
          body: JSON.stringify({
            model,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: systemInstruction },
              { role: "user", content: userPrompt }
            ]
          })
        });
        if (!response.ok) {
          let detail = `status ${response.status}`;
          try {
            const errJson = await response.json();
            if (errJson?.error?.message) detail = `${response.status}: ${errJson.error.message}`;
          } catch {
          }
          throw new Error(`OpenAI request failed (${detail})`);
        }
        const data = await response.json();
        const raw = data.choices?.[0]?.message?.content;
        if (!raw) throw new Error("OpenAI returned an empty response.");
        const parsed = parseJsonLoose(raw);
        return { provider: "OpenAI GPT", model, draft: normalizeDraft(parsed, durationDaysHint) };
      });
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "OpenAI request failed.";
      console.warn("[AI Package Generator] OpenAI failed, checking Gemini fallback:", msg);
      errors.push(msg);
    }
  }
  if (hasGemini) {
    try {
      const model = "gemini-4-hydrogen";
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });
      const result = await runWithRetry(async () => {
        const response = await ai.models.generateContent({
          model,
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                destination: { type: Type.STRING },
                durationDays: { type: Type.INTEGER },
                durationNights: { type: Type.INTEGER },
                summary: { type: Type.STRING },
                artwork: { type: Type.STRING },
                publicPriceAdult: { type: Type.INTEGER },
                publicPriceChild: { type: Type.INTEGER },
                inclusions: { type: Type.STRING },
                exclusions: { type: Type.STRING },
                terms: { type: Type.STRING },
                paymentPolicy: { type: Type.STRING },
                templateName: { type: Type.STRING },
                templateSummary: { type: Type.STRING },
                days: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      dayNumber: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      description: { type: Type.STRING }
                    },
                    required: ["dayNumber", "title", "description"]
                  }
                }
              },
              required: [
                "name",
                "destination",
                "durationDays",
                "durationNights",
                "summary",
                "artwork",
                "publicPriceAdult",
                "publicPriceChild",
                "inclusions",
                "exclusions",
                "terms",
                "paymentPolicy",
                "templateName",
                "templateSummary",
                "days"
              ]
            }
          }
        });
        const raw = (response.text ?? "").trim();
        if (!raw) throw new Error("Gemini returned an empty response.");
        const parsed = parseJsonLoose(raw);
        return { provider: "Gemini AI", model, draft: normalizeDraft(parsed, durationDaysHint) };
      });
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gemini request failed.";
      console.warn("[AI Package Generator] Gemini failed:", msg);
      errors.push(`Gemini error: ${msg}`);
    }
  }
  if (errors.length > 0) {
    throw new Error(errors.join(" | "));
  }
  throw new Error(
    "No AI API key is configured on the server. Set GEMINI_API_KEY or OPENAI_API_KEY in Settings -> Secrets (or your server .env)."
  );
}
function normalizeDraft(raw, durationHint) {
  const daysArr = Array.isArray(raw.days) ? raw.days : [];
  const durationDays = Math.max(
    1,
    Math.min(21, Number(raw.durationDays) || daysArr.length || durationHint || 5)
  );
  const durationNights = Math.max(0, Number(raw.durationNights) || durationDays - 1);
  const artworkRaw = String(raw.artwork || "himachal").toLowerCase();
  const artwork = VALID_ARTWORKS.has(artworkRaw) ? artworkRaw : "himachal";
  const normalizedDays = daysArr.length > 0 ? daysArr.slice(0, 21).map((d, idx) => ({
    dayNumber: idx + 1,
    title: String(d.title || `Day ${idx + 1}`).slice(0, 120),
    description: String(d.description || "Sightseeing and local transfers.").slice(0, 600)
  })) : Array.from({ length: durationDays }, (_, idx) => ({
    dayNumber: idx + 1,
    title: `Day ${idx + 1}`,
    description: "Sightseeing and transfers as planned."
  }));
  return {
    name: String(raw.name || "Custom Tour Package").slice(0, 120),
    destination: String(raw.destination || "Himalayas").slice(0, 80),
    durationDays: normalizedDays.length,
    durationNights: Math.max(0, normalizedDays.length - 1),
    summary: String(raw.summary || "").slice(0, 600),
    artwork,
    publicPriceAdult: Math.max(0, Math.round(Number(raw.publicPriceAdult) || 18e3)),
    publicPriceChild: Math.max(0, Math.round(Number(raw.publicPriceChild) || 10500)),
    inclusions: String(raw.inclusions || ""),
    exclusions: String(raw.exclusions || ""),
    terms: String(raw.terms || ""),
    paymentPolicy: String(raw.paymentPolicy || ""),
    templateName: String(raw.templateName || "AI Draft Standard").slice(0, 60),
    templateSummary: String(raw.templateSummary || "AI-generated day-by-day tour itinerary.").slice(
      0,
      240
    ),
    days: normalizedDays
  };
}
var ALLOWLISTED_ROOT_FILES = [
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "vite.config.ts",
  "index.html",
  "server.ts",
  "server.js",
  "server-bundle.mjs",
  "scripts/postinstall-build.mjs",
  ".env.example",
  ".gitignore",
  "Dockerfile",
  "docker-compose.yml",
  "ecosystem.config.cjs",
  "nginx.conf.example",
  "DEPLOYMENT.md",
  "HOSTINGER_DEPLOYMENT.md",
  "TRAINING_WORKFLOW_GUIDE.md",
  "database/schema.sql"
];
var ALLOWLISTED_ICONS = /* @__PURE__ */ new Set([
  "icon-192_0226c5f0.png",
  "icon-512_0ae31f54.png"
]);
function addFileIfConfined(zip, relativePath, zipPath = relativePath) {
  const resolved = path.resolve(ROOT_DIR, relativePath);
  if (!resolved.startsWith(ROOT_DIR + path.sep)) return;
  if (!fs.existsSync(resolved)) return;
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink() || !stat.isFile()) return;
  zip.file(zipPath.replace(/\\/g, "/"), fs.readFileSync(resolved));
}
function addDirectorySafe(zip, relativeDir, options) {
  const baseAbs = path.resolve(ROOT_DIR, relativeDir);
  if (!baseAbs.startsWith(ROOT_DIR + path.sep) || !fs.existsSync(baseAbs)) return;
  const walk = (currentAbs, currentRel) => {
    const entries = fs.readdirSync(currentAbs, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      if (entry.isSymbolicLink()) continue;
      const nextAbs = path.resolve(currentAbs, entry.name);
      if (!nextAbs.startsWith(baseAbs + path.sep)) continue;
      const nextRel = path.posix.join(currentRel.replace(/\\/g, "/"), entry.name);
      if (entry.isDirectory()) {
        walk(nextAbs, nextRel);
      } else if (entry.isFile()) {
        if (options?.filterUnusedAiStudioUploads && nextRel.includes("/assets/aistudio/") && !ALLOWLISTED_ICONS.has(entry.name)) {
          continue;
        }
        zip.file(nextRel, fs.readFileSync(nextAbs));
      }
    }
  };
  walk(baseAbs, relativeDir);
}
async function buildSelfHostZipBuffer() {
  const zip = new JSZip();
  for (const rel of ALLOWLISTED_ROOT_FILES) {
    addFileIfConfined(zip, rel);
  }
  for (const iconName of ALLOWLISTED_ICONS) {
    addFileIfConfined(zip, path.posix.join("public/assets/aistudio", iconName));
  }
  addDirectorySafe(zip, "src");
  if (fs.existsSync(path.join(ROOT_DIR, "dist", "index.html"))) {
    addDirectorySafe(zip, "dist", { filterUnusedAiStudioUploads: true });
  }
  if (fs.existsSync(path.join(ROOT_DIR, "dist-server", "server.mjs"))) {
    addDirectorySafe(zip, "dist-server");
  }
  return zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 }
  });
}
async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, mode: IS_PROD ? "production" : "development" });
  });
  app.get("/api/docs/training-workflow", (_req, res) => {
    const guidePath = path.resolve(ROOT_DIR, "TRAINING_WORKFLOW_GUIDE.md");
    if (!guidePath.startsWith(ROOT_DIR + path.sep) || !fs.existsSync(guidePath)) {
      res.status(404).json({ error: "Training workflow guide not found." });
      return;
    }
    res.setHeader("Content-Type", "text/markdown; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="Assist-CRM-Training-Workflow-Guide.md"'
    );
    res.setHeader("Cache-Control", "no-store");
    res.sendFile(guidePath);
  });
  app.get("/api/auth/super-admin/status", (_req, res) => {
    const env = getEnvSuperAdminConfig();
    const needsSetup = !env.configured && superAdminAccount === null;
    res.json({
      needsSetup,
      envConfigured: env.configured,
      suggestedEmail: superAdminAccount?.email ?? env.envEmail
    });
  });
  app.post("/api/auth/super-admin/setup", (req, res) => {
    const env = getEnvSuperAdminConfig();
    if (env.configured || superAdminAccount !== null) {
      res.status(409).json({ error: "Super Admin password is already configured. Please sign in." });
      return;
    }
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const name = String(req.body?.name || "Platform Super Admin").trim();
    if (!email || !email.includes("@")) {
      res.status(400).json({ error: "Please enter a valid Super Admin email." });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters." });
      return;
    }
    superAdminAccount = {
      email,
      name: name || "Platform Super Admin",
      passwordHash: hashPassword(password)
    };
    persistAuthStore();
    const token = signToken({
      scope: "super_admin",
      email: superAdminAccount.email,
      name: superAdminAccount.name
    });
    res.json({
      token,
      user: {
        scope: "super_admin",
        email: superAdminAccount.email,
        name: superAdminAccount.name
      }
    });
  });
  app.post("/api/auth/super-admin/login", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }
    const env = getEnvSuperAdminConfig();
    let authenticated = false;
    let displayName = "Platform Super Admin";
    if (env.configured) {
      if (timingSafeStringCompare(email, env.envEmail) && timingSafeStringCompare(password, env.envPass)) {
        authenticated = true;
      }
    } else if (superAdminAccount) {
      if (timingSafeStringCompare(email, superAdminAccount.email) && verifyPassword(password, superAdminAccount.passwordHash)) {
        authenticated = true;
        displayName = superAdminAccount.name;
      }
    } else {
      res.status(400).json({ error: "Super Admin is not initialized yet. Complete first-run setup." });
      return;
    }
    if (!authenticated) {
      res.status(401).json({ error: "Invalid Super Admin credentials." });
      return;
    }
    const token = signToken({
      scope: "super_admin",
      email,
      name: displayName
    });
    res.json({
      token,
      user: {
        scope: "super_admin",
        email,
        name: displayName
      }
    });
  });
  app.post(
    "/api/auth/super-admin/change-password",
    requireScope(["super_admin"]),
    (req, res) => {
      const env = getEnvSuperAdminConfig();
      if (env.configured) {
        res.status(409).json({
          error: "Super Admin password is controlled by the SUPER_ADMIN_PASSWORD environment secret. Update it in Settings -> Secrets (or your server .env) and restart."
        });
        return;
      }
      if (!superAdminAccount) {
        res.status(400).json({ error: "Super Admin account is not initialized." });
        return;
      }
      const currentPassword = String(req.body?.currentPassword || "");
      const newPassword = String(req.body?.newPassword || "");
      if (!currentPassword || !verifyPassword(currentPassword, superAdminAccount.passwordHash)) {
        res.status(401).json({ error: "Current password is incorrect." });
        return;
      }
      if (newPassword.length < 6) {
        res.status(400).json({ error: "New password must be at least 6 characters." });
        return;
      }
      superAdminAccount.passwordHash = hashPassword(newPassword);
      persistAuthStore();
      res.json({ ok: true });
    }
  );
  app.get("/api/auth/agency/tenant", (req, res) => {
    const rawPortal = req.query.portal;
    let tenant = null;
    if (typeof rawPortal === "string" && rawPortal.trim() !== "") {
      tenant = findTenantByPortalCode(rawPortal);
    } else if (req.query.company !== void 0) {
      const companyId = Number(req.query.company);
      if (Number.isInteger(companyId) && companyId > 0) {
        tenant = tenantRegistry.get(companyId) ?? null;
      }
    } else {
      res.status(400).json({ error: "A valid agency portal code is required." });
      return;
    }
    if (!tenant) {
      res.status(404).json({ error: "Company portal not found." });
      return;
    }
    res.json({ portalCode: tenant.portalCode, companyName: tenant.companyName });
  });
  app.post("/api/auth/agency/claim", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const scope = resolveCompanyScopeFromBody(req.body);
    if (!scope.ok) {
      res.status(401).json({ error: "Invalid credentials for this company." });
      return;
    }
    const matches = findStaffByScope(email, scope.companyId);
    if (matches.length === 0) {
      res.status(401).json({ error: "Invalid credentials for this company." });
      return;
    }
    if (matches.length > 1) {
      res.status(400).json({
        error: "This email is registered under multiple companies. Please sign in using your dedicated company login URL."
      });
      return;
    }
    const entry = matches[0];
    const accessCheck = validateAgencyAccess(entry.companyId, entry.email);
    if (!accessCheck.ok) {
      res.status(403).json({ error: accessCheck.error });
      return;
    }
    const key = staffKey(entry.companyId, entry.email);
    if (getEnvAgencyDefaultPassword().length > 0 || agencyPasswordHashes.has(key)) {
      res.status(409).json({ error: "Password is already set for this account. Please sign in." });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters." });
      return;
    }
    agencyPasswordHashes.set(key, hashPassword(password));
    persistAuthStore();
    const token = signToken({
      scope: "agency",
      email: entry.email,
      name: entry.name,
      employeeId: entry.employeeId,
      companyId: entry.companyId,
      roleId: entry.roleId
    });
    const portalCode = tenantRegistry.get(entry.companyId)?.portalCode ?? encodeCompanyPortalCode(entry.companyId);
    res.json({
      token,
      user: {
        scope: "agency",
        email: entry.email,
        name: entry.name,
        employeeId: entry.employeeId,
        companyId: entry.companyId,
        portalCode,
        roleId: entry.roleId,
        roleName: entry.roleName,
        companyName: entry.companyName
      }
    });
  });
  app.post("/api/auth/agency/login", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const scope = resolveCompanyScopeFromBody(req.body);
    if (!email || !password) {
      res.status(400).json({ error: "Work email and password are required." });
      return;
    }
    if (!scope.ok) {
      res.status(401).json({ error: "Invalid credentials for this company." });
      return;
    }
    const matches = findStaffByScope(email, scope.companyId);
    if (matches.length === 0) {
      res.status(401).json({ error: "Invalid credentials for this company." });
      return;
    }
    const envDefault = getEnvAgencyDefaultPassword();
    const verifyEntry = (candidate) => {
      const storedHash = agencyPasswordHashes.get(staffKey(candidate.companyId, candidate.email));
      if (storedHash) {
        return verifyPassword(password, storedHash) ? "ok" : "wrong";
      }
      if (envDefault.length > 0) {
        return timingSafeStringCompare(password, envDefault) ? "ok" : "wrong";
      }
      return "needs_claim";
    };
    let matchedEntry = null;
    if (matches.length === 1) {
      const status = verifyEntry(matches[0]);
      if (status === "needs_claim") {
        res.status(400).json({
          error: "First-time sign-in: confirm a password (min 6 characters) to activate your account.",
          needsClaim: true
        });
        return;
      }
      if (status === "ok") {
        matchedEntry = matches[0];
      }
    } else {
      const authenticated = matches.filter((m) => verifyEntry(m) === "ok");
      if (authenticated.length === 1) {
        matchedEntry = authenticated[0];
      } else if (authenticated.length > 1) {
        res.status(400).json({
          error: "This email belongs to multiple companies. Please sign in using your dedicated company login URL."
        });
        return;
      } else {
        const unclaimed = matches.filter((m) => verifyEntry(m) === "needs_claim");
        if (unclaimed.length > 0) {
          res.status(400).json({
            error: "This email belongs to multiple companies. Open your dedicated company login URL to activate or sign in."
          });
          return;
        }
      }
    }
    if (!matchedEntry) {
      res.status(401).json({ error: "Invalid credentials for this company." });
      return;
    }
    const accessCheck = validateAgencyAccess(matchedEntry.companyId, matchedEntry.email);
    if (!accessCheck.ok) {
      res.status(403).json({ error: accessCheck.error });
      return;
    }
    const token = signToken({
      scope: "agency",
      email: matchedEntry.email,
      name: matchedEntry.name,
      employeeId: matchedEntry.employeeId,
      companyId: matchedEntry.companyId,
      roleId: matchedEntry.roleId
    });
    const portalCode = tenantRegistry.get(matchedEntry.companyId)?.portalCode ?? encodeCompanyPortalCode(matchedEntry.companyId);
    res.json({
      token,
      user: {
        scope: "agency",
        email: matchedEntry.email,
        name: matchedEntry.name,
        employeeId: matchedEntry.employeeId,
        companyId: matchedEntry.companyId,
        portalCode,
        roleId: matchedEntry.roleId,
        roleName: matchedEntry.roleName,
        companyName: matchedEntry.companyName
      }
    });
  });
  app.post(
    "/api/auth/agency/register-staff",
    requireScope(["super_admin", "agency"]),
    (req, res) => {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const name = String(req.body?.name || "").trim();
      const password = String(req.body?.password || "");
      const employeeId = Number(req.body?.employeeId) || Date.now();
      const companyId = req.session?.scope === "agency" ? Number(req.session.companyId) : Number(req.body?.companyId) || 1;
      const companyName = String(req.body?.companyName || "Agency").trim();
      const roleId = Number(req.body?.roleId) || 1;
      const roleName = String(req.body?.roleName || "Staff").trim();
      if (req.session?.scope === "agency") {
        const caller = staffDirectory.get(
          staffKey(Number(req.session.companyId), req.session.email)
        );
        if (!caller || caller.roleName !== "Agency Admin") {
          res.status(403).json({ error: "Only Agency Admins can manage staff credentials." });
          return;
        }
      }
      if (!email || !email.includes("@") || !name) {
        res.status(400).json({ error: "Valid name and email are required." });
        return;
      }
      if (password.length > 0 && password.length < 6) {
        res.status(400).json({ error: "Password must be at least 6 characters." });
        return;
      }
      const key = staffKey(companyId, email);
      const existingStaff = staffDirectory.get(key);
      const nextIsActive = req.body?.isActive !== void 0 ? Boolean(req.body.isActive) : true;
      const existingTenant = getOrDefaultTenantEntry(
        companyId,
        companyName,
        typeof req.body?.portalCode === "string" ? req.body.portalCode : void 0
      );
      if (req.session?.scope === "agency" && nextIsActive) {
        const wasAlreadyActive = existingStaff ? existingStaff.isActive !== false : false;
        if (!wasAlreadyActive) {
          const activeCount = countActiveStaffForCompany(companyId);
          if (activeCount >= existingTenant.maxUsers) {
            res.status(403).json({
              error: `User limit reached (${activeCount}/${existingTenant.maxUsers} active users). Contact Super Admin to increase your agency's user limit.`,
              code: "USER_LIMIT_REACHED",
              activeCount,
              maxUsers: existingTenant.maxUsers
            });
            return;
          }
        }
      }
      const portalCode = sanitizePortalCode(req.body?.portalCode) ?? existingTenant.portalCode ?? encodeCompanyPortalCode(companyId);
      tenantRegistry.set(companyId, {
        ...existingTenant,
        companyId,
        companyName,
        portalCode
      });
      staffDirectory.set(key, {
        employeeId,
        companyId,
        companyName,
        name,
        email,
        roleId,
        roleName,
        isActive: nextIsActive
      });
      if (password.length >= 6) {
        agencyPasswordHashes.set(key, hashPassword(password));
      }
      persistAuthStore();
      res.json({
        ok: true,
        companyId,
        portalCode,
        email,
        isActive: nextIsActive,
        passwordSet: agencyPasswordHashes.has(key),
        activeStaffCount: countActiveStaffForCompany(companyId),
        maxUsers: existingTenant.maxUsers
      });
    }
  );
  app.get(
    "/api/super-admin/tenants/policies",
    requireScope(["super_admin"]),
    (_req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const policies = Array.from(tenantRegistry.values()).map((t) => {
        const access = evaluateTenantAccess(t);
        return {
          ...t,
          effectiveStatus: access.effectiveStatus,
          isExpired: access.isExpired,
          daysRemaining: access.daysRemaining,
          accessReason: access.reason,
          activeStaffCount: countActiveStaffForCompany(t.companyId)
        };
      });
      res.json({ ok: true, policies });
    }
  );
  app.put(
    "/api/super-admin/tenants/:companyId/policy",
    requireScope(["super_admin"]),
    (req, res) => {
      const companyId = Number(req.params.companyId);
      if (!Number.isInteger(companyId) || companyId <= 0) {
        res.status(400).json({ error: "Valid company ID is required." });
        return;
      }
      const prev = getOrDefaultTenantEntry(
        companyId,
        typeof req.body?.companyName === "string" && req.body.companyName.trim() ? req.body.companyName.trim() : `Agency #${companyId}`,
        typeof req.body?.portalCode === "string" ? req.body.portalCode : void 0
      );
      const companyName = typeof req.body?.companyName === "string" && req.body.companyName.trim() ? req.body.companyName.trim().slice(0, 140) : prev.companyName;
      const portalCode = sanitizePortalCode(req.body?.portalCode) ?? prev.portalCode;
      const aiPackageSubscription = typeof req.body?.aiPackageSubscription === "boolean" ? req.body.aiPackageSubscription : prev.aiPackageSubscription;
      const accountExpiryDate = req.body?.accountExpiryDate !== void 0 ? sanitizeExpiryDate(req.body.accountExpiryDate) : prev.accountExpiryDate;
      const autoManageByExpiry = typeof req.body?.autoManageByExpiry === "boolean" ? req.body.autoManageByExpiry : prev.autoManageByExpiry;
      const maxUsers = req.body?.maxUsers !== void 0 ? sanitizeMaxUsers(req.body.maxUsers, prev.maxUsers) : prev.maxUsers;
      const requestedStatus = req.body?.status === "suspended" ? "suspended" : req.body?.status === "active" ? "active" : prev.status;
      const access = evaluateTenantAccess({
        status: requestedStatus,
        accountExpiryDate,
        autoManageByExpiry
      });
      const updated = {
        companyId,
        companyName,
        portalCode,
        status: access.effectiveStatus,
        aiPackageSubscription,
        accountExpiryDate,
        autoManageByExpiry,
        maxUsers
      };
      tenantRegistry.set(companyId, updated);
      persistAuthStore();
      res.json({
        ok: true,
        policy: {
          ...updated,
          effectiveStatus: access.effectiveStatus,
          isExpired: access.isExpired,
          daysRemaining: access.daysRemaining,
          accessReason: access.reason,
          activeStaffCount: countActiveStaffForCompany(companyId)
        }
      });
    }
  );
  app.get(
    "/api/agency/account-policy",
    requireScope(["agency"]),
    (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const companyId = Number(req.session?.companyId);
      const tenant = getOrDefaultTenantEntry(companyId);
      const access = evaluateTenantAccess(tenant);
      res.json({
        ok: true,
        policy: {
          companyId: tenant.companyId,
          status: tenant.status,
          effectiveStatus: access.effectiveStatus,
          aiPackageSubscription: tenant.aiPackageSubscription,
          accountExpiryDate: tenant.accountExpiryDate,
          autoManageByExpiry: tenant.autoManageByExpiry,
          isExpired: access.isExpired,
          daysRemaining: access.daysRemaining,
          maxUsers: tenant.maxUsers,
          activeStaffCount: countActiveStaffForCompany(companyId)
        }
      });
    }
  );
  app.get("/api/auth/session", (req, res) => {
    const session = extractBearer(req);
    if (!session) {
      res.status(401).json({ error: "Not authenticated." });
      return;
    }
    res.json({ user: session });
  });
  app.post("/api/auth/logout", (req, res) => {
    const session = extractBearer(req);
    if (session) {
      revokedJtis.add(session.jti);
    }
    res.json({ ok: true });
  });
  app.post(
    "/api/ai/generate-package",
    requireScope(["agency"]),
    async (req, res) => {
      const companyId = Number(req.session?.companyId);
      const tenant = getOrDefaultTenantEntry(companyId);
      if (!tenant.aiPackageSubscription) {
        res.status(403).json({
          error: "AI Package Creation subscription is disabled for your agency account. Contact your platform Super Admin to activate it.",
          code: "AI_SUBSCRIPTION_DISABLED"
        });
        return;
      }
      const prompt = String(req.body?.prompt || "").trim();
      const destinationHint = String(req.body?.destination || "").trim() || void 0;
      const durationDaysHint = req.body?.durationDays ? Number(req.body.durationDays) : void 0;
      const hotelNames = Array.isArray(req.body?.hotelNames) ? req.body.hotelNames.map((h) => String(h)).slice(0, 10) : [];
      const vehicleNames = Array.isArray(req.body?.vehicleNames) ? req.body.vehicleNames.map((v) => String(v)).slice(0, 10) : [];
      if (prompt.length < 3 || prompt.length > 600) {
        res.status(400).json({
          error: 'Please enter a tour prompt between 3 and 600 characters (e.g. "Ladakh 6N7D honeymoon package").'
        });
        return;
      }
      try {
        const result = await generateTourPackageWithAI({
          prompt,
          destinationHint,
          durationDaysHint,
          hotelNames,
          vehicleNames
        });
        res.json(result);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to generate package with AI.";
        res.status(502).json({ error: message });
      }
    }
  );
  app.get("/api/website/cms", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({
      cms: {
        ...websiteCmsStore,
        blogs: websiteCmsStore.blogs.filter((b) => b.status === "published")
      }
    });
  });
  const DEFAULT_CONTACT_TO_EMAIL = "sales@assistuindia.com";
  const STRICT_EMAIL_REGEX = /^[^\s@<>,"'\\]+@[^\s@<>,"'\\]+\.[^\s@<>,"'\\]{2,}$/;
  function escapeEmailHtml(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function sanitizeEmailHeader(value, maxLen = 180) {
    return value.replace(/[\r\n\t\x00-\x1f\x7f]+/g, " ").trim().slice(0, maxLen);
  }
  function resolveContactRecipient() {
    const configured = sanitizeEmailHeader(String(process.env.CONTACT_TO_EMAIL || ""), 160).toLowerCase();
    return STRICT_EMAIL_REGEX.test(configured) ? configured : DEFAULT_CONTACT_TO_EMAIL;
  }
  async function sendContactNotificationEmail(entry) {
    const recipient = resolveContactRecipient();
    const smtpHost = sanitizeEmailHeader(String(process.env.SMTP_HOST || ""), 200);
    const smtpUser = sanitizeEmailHeader(String(process.env.SMTP_USER || ""), 200);
    const smtpPass = String(process.env.SMTP_PASS || "");
    if (!smtpHost || !smtpUser || !smtpPass) {
      console.warn(
        `[Assist CRM] Contact enquiry ${entry.id} saved, but SMTP_HOST/SMTP_USER/SMTP_PASS are not configured for outbound mail to ${recipient}.`
      );
      return { status: "not_configured", recipient };
    }
    const parsedPort = Number(process.env.SMTP_PORT);
    const smtpPort = Number.isFinite(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 465;
    const rawSecure = String(process.env.SMTP_SECURE || "").trim().toLowerCase();
    const smtpSecure = rawSecure ? rawSecure === "true" || rawSecure === "1" : smtpPort === 465;
    const configuredFrom = sanitizeEmailHeader(String(process.env.SMTP_FROM || ""), 200);
    const fromHeader = configuredFrom || `"Assist CRM Website" <${smtpUser}>`;
    const safeName = sanitizeEmailHeader(entry.name, 120);
    const safeAgency = sanitizeEmailHeader(entry.agencyName, 160);
    const safeEmail = sanitizeEmailHeader(entry.email, 160);
    const safePhone = sanitizeEmailHeader(entry.phone, 40);
    const safeTeamSize = sanitizeEmailHeader(entry.teamSize, 60);
    const safeSource = sanitizeEmailHeader(entry.sourcePage || "Website Contact Form", 80);
    const subject = sanitizeEmailHeader(
      `[Assist CRM Enquiry] ${safeName} \u2013 ${safeAgency}`,
      200
    );
    const textBody = [
      "New Contact / Demo Enquiry from Assist CRM Website",
      "--------------------------------------------------",
      `Request ID : ${entry.id}`,
      `Source     : ${safeSource}`,
      `Full Name  : ${safeName}`,
      `Agency     : ${safeAgency}`,
      `Work Email : ${safeEmail}`,
      `Phone      : ${safePhone}`,
      `Team Size  : ${safeTeamSize}`,
      `Submitted  : ${entry.createdAt}`,
      "",
      "Message:",
      entry.message || "(No additional message provided)"
    ].join("\n");
    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1f2421; max-width: 620px; margin: 0 auto; border: 1px solid #e5e2dc; border-radius: 12px; overflow: hidden;">
        <div style="background: #1f2421; color: #ffffff; padding: 20px 24px;">
          <div style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #f5b971;">Assist CRM 4Travel Agent</div>
          <h2 style="margin: 6px 0 0; font-size: 20px; font-weight: 600;">New Website Contact Enquiry</h2>
        </div>
        <div style="padding: 24px; background: #ffffff;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 8px 0; color: #5c635f; width: 140px;"><strong>Full Name</strong></td><td style="padding: 8px 0;">${escapeEmailHtml(safeName)}</td></tr>
            <tr><td style="padding: 8px 0; color: #5c635f;"><strong>Travel Agency</strong></td><td style="padding: 8px 0;">${escapeEmailHtml(safeAgency)}</td></tr>
            <tr><td style="padding: 8px 0; color: #5c635f;"><strong>Work Email</strong></td><td style="padding: 8px 0;">${escapeEmailHtml(safeEmail)}</td></tr>
            <tr><td style="padding: 8px 0; color: #5c635f;"><strong>Phone / WhatsApp</strong></td><td style="padding: 8px 0;">${escapeEmailHtml(safePhone)}</td></tr>
            <tr><td style="padding: 8px 0; color: #5c635f;"><strong>Team Size</strong></td><td style="padding: 8px 0;">${escapeEmailHtml(safeTeamSize)}</td></tr>
            <tr><td style="padding: 8px 0; color: #5c635f;"><strong>Source Form</strong></td><td style="padding: 8px 0;">${escapeEmailHtml(safeSource)}</td></tr>
            <tr><td style="padding: 8px 0; color: #5c635f;"><strong>Submitted At</strong></td><td style="padding: 8px 0;">${escapeEmailHtml(entry.createdAt)}</td></tr>
          </table>
          <div style="margin-top: 18px; padding: 14px 16px; background: #faf8f4; border: 1px solid #e5e2dc; border-radius: 8px;">
            <div style="font-size: 12px; font-weight: 600; color: #5c635f; margin-bottom: 6px;">Message</div>
            <div style="font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeEmailHtml(entry.message || "No additional message provided.")}</div>
          </div>
          <p style="margin-top: 18px; font-size: 12px; color: #6c736f;">
            Reference ID: ${escapeEmailHtml(entry.id)} \xB7 Reply directly to this email to respond to ${escapeEmailHtml(safeName)}.
          </p>
        </div>
      </div>
    `;
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass
        },
        connectionTimeout: 1e4,
        greetingTimeout: 1e4,
        socketTimeout: 15e3
      });
      await transporter.sendMail({
        from: fromHeader,
        to: recipient,
        replyTo: STRICT_EMAIL_REGEX.test(safeEmail) ? safeEmail : void 0,
        subject,
        text: textBody,
        html: htmlBody
      });
      return { status: "sent", recipient };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "SMTP send error";
      console.error(`[Assist CRM] Failed to send contact email to ${recipient}: ${errMsg}`);
      return { status: "failed", recipient };
    }
  }
  app.post("/api/website/demo-request", async (req, res) => {
    if (String(req.body?.website || "").trim() !== "") {
      res.json({ ok: true });
      return;
    }
    const ip = String(req.headers["x-forwarded-for"] || req.ip || "unknown").split(",")[0].trim();
    const now = Date.now();
    const recent = (demoRequestRateLimits.get(ip) || []).filter((ts) => now - ts < 60 * 60 * 1e3);
    if (recent.length >= 10) {
      res.status(429).json({
        error: "Too many demo requests from this connection. Please try again later or email us directly."
      });
      return;
    }
    const name = sanitizeEmailHeader(String(req.body?.name || ""), 120);
    const agencyName = sanitizeEmailHeader(String(req.body?.agencyName || ""), 160);
    const email = sanitizeEmailHeader(String(req.body?.email || ""), 160).toLowerCase();
    const phone = sanitizeEmailHeader(String(req.body?.phone || ""), 40);
    const teamSize = sanitizeEmailHeader(String(req.body?.teamSize || "1\u20135 staff"), 60) || "1\u20135 staff";
    const message = String(req.body?.message || "").replace(/\x00/g, "").trim().slice(0, 1500);
    const rawSource = sanitizeEmailHeader(String(req.body?.sourcePage || ""), 60);
    const sourcePage = rawSource === "Contact Page" || rawSource === "Home Page" ? rawSource : "Website Contact Form";
    if (!name || !STRICT_EMAIL_REGEX.test(email) || !phone) {
      res.status(400).json({ error: "Name, valid work email, and phone number are required." });
      return;
    }
    recent.push(now);
    demoRequestRateLimits.set(ip, recent);
    const entry = {
      id: `demo_${crypto.randomBytes(6).toString("hex")}`,
      name,
      agencyName: agencyName || "Independent Travel Agency",
      email,
      phone,
      teamSize,
      message,
      sourcePage,
      emailSentTo: resolveContactRecipient(),
      emailDeliveryStatus: "not_configured",
      status: "new",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    websiteDemoRequests = [entry, ...websiteDemoRequests].slice(0, 200);
    persistWebsiteCmsStore();
    const delivery = await sendContactNotificationEmail(entry);
    entry.emailSentTo = delivery.recipient;
    entry.emailDeliveryStatus = delivery.status;
    persistWebsiteCmsStore();
    res.json({ ok: true, id: entry.id, emailSent: delivery.status === "sent" });
  });
  app.get(
    "/api/website/admin/cms",
    requireScope(["super_admin"]),
    (_req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.json({
        cms: websiteCmsStore,
        demoRequests: websiteDemoRequests
      });
    }
  );
  app.put(
    "/api/website/cms",
    requireScope(["super_admin"]),
    (req, res) => {
      const incoming = req.body?.cms;
      if (!incoming || typeof incoming !== "object") {
        res.status(400).json({ error: "Website CMS payload is required." });
        return;
      }
      const defaults = createDefaultWebsiteCms();
      const prev = websiteCmsStore;
      const safeHero = {
        eyebrow: String(incoming.hero?.eyebrow ?? prev.hero.eyebrow).trim().slice(0, 160),
        headline: String(incoming.hero?.headline ?? prev.hero.headline).trim().slice(0, 240),
        subheadline: String(incoming.hero?.subheadline ?? prev.hero.subheadline).trim().slice(0, 500),
        primaryCtaLabel: String(incoming.hero?.primaryCtaLabel ?? prev.hero.primaryCtaLabel).trim().slice(0, 60),
        primaryCtaUrl: sanitizeSafeUrlString(incoming.hero?.primaryCtaUrl ?? prev.hero.primaryCtaUrl) || "/contact",
        secondaryCtaLabel: String(
          incoming.hero?.secondaryCtaLabel ?? prev.hero.secondaryCtaLabel
        ).trim().slice(0, 60),
        secondaryCtaUrl: sanitizeSafeUrlString(incoming.hero?.secondaryCtaUrl ?? prev.hero.secondaryCtaUrl) || "/features",
        heroImage: sanitizeSafeUrlString(incoming.hero?.heroImage ?? prev.hero.heroImage) || defaults.hero.heroImage,
        trustNote: String(incoming.hero?.trustNote ?? prev.hero.trustNote).trim().slice(0, 320)
      };
      const nextPageSeo = {
        home: sanitizeSeoMeta(incoming.pageSeo?.home, prev.pageSeo.home),
        features: sanitizeSeoMeta(incoming.pageSeo?.features, prev.pageSeo.features),
        pricing: sanitizeSeoMeta(incoming.pageSeo?.pricing, prev.pageSeo.pricing),
        blog: sanitizeSeoMeta(incoming.pageSeo?.blog, prev.pageSeo.blog),
        contact: sanitizeSeoMeta(incoming.pageSeo?.contact, prev.pageSeo.contact)
      };
      websiteCmsStore = {
        ...prev,
        brandName: String(incoming.brandName ?? prev.brandName).trim().slice(0, 100) || defaults.brandName,
        logoUrl: incoming.logoUrl !== void 0 ? sanitizeSafeLogoUrl(incoming.logoUrl) : sanitizeSafeLogoUrl(prev.logoUrl),
        brandTagline: incoming.brandTagline !== void 0 ? String(incoming.brandTagline ?? "").trim().slice(0, 140) : String(prev.brandTagline ?? defaults.brandTagline ?? "").trim().slice(0, 140),
        headerCtaLabel: String(incoming.headerCtaLabel ?? prev.headerCtaLabel).trim().slice(0, 40) || defaults.headerCtaLabel,
        headerCtaUrl: sanitizeSafeUrlString(incoming.headerCtaUrl ?? prev.headerCtaUrl) || "/contact",
        hero: safeHero,
        proofStats: Array.isArray(incoming.proofStats) ? incoming.proofStats.slice(0, 8).map((s, idx) => ({
          id: String(s?.id || `stat-${idx + 1}`).slice(0, 40),
          value: String(s?.value || "").trim().slice(0, 32),
          label: String(s?.label || "").trim().slice(0, 100),
          context: String(s?.context || "").trim().slice(0, 220)
        })) : prev.proofStats,
        capabilitiesSection: incoming.capabilitiesSection ? {
          heading: String(incoming.capabilitiesSection.heading || prev.capabilitiesSection.heading).trim().slice(0, 200),
          intro: String(incoming.capabilitiesSection.intro || prev.capabilitiesSection.intro).trim().slice(0, 400),
          items: Array.isArray(incoming.capabilitiesSection.items) ? incoming.capabilitiesSection.items.slice(0, 10).map((item, idx) => ({
            id: String(item?.id || `cap-${idx + 1}`).slice(0, 40),
            indexLabel: String(item?.indexLabel || `0${idx + 1}.`).trim().slice(0, 12),
            title: String(item?.title || "").trim().slice(0, 140),
            summary: String(item?.summary || "").trim().slice(0, 600),
            outcome: String(item?.outcome || "").trim().slice(0, 220),
            spanWide: Boolean(item?.spanWide),
            image: sanitizeSafeUrlString(item?.image) || void 0
          })) : prev.capabilitiesSection.items
        } : prev.capabilitiesSection,
        workflowShowcase: incoming.workflowShowcase ? {
          heading: String(incoming.workflowShowcase.heading || prev.workflowShowcase.heading).trim().slice(0, 200),
          description: String(
            incoming.workflowShowcase.description || prev.workflowShowcase.description
          ).trim().slice(0, 400),
          image: sanitizeSafeUrlString(incoming.workflowShowcase.image) || prev.workflowShowcase.image,
          steps: Array.isArray(incoming.workflowShowcase.steps) ? incoming.workflowShowcase.steps.slice(0, 8).map((st, idx) => ({
            id: String(st?.id || `wf-${idx + 1}`).slice(0, 40),
            label: String(st?.label || "").trim().slice(0, 100),
            detail: String(st?.detail || "").trim().slice(0, 400)
          })) : prev.workflowShowcase.steps
        } : prev.workflowShowcase,
        caseStudiesSection: incoming.caseStudiesSection ? {
          heading: String(incoming.caseStudiesSection.heading || prev.caseStudiesSection.heading).trim().slice(0, 200),
          intro: String(incoming.caseStudiesSection.intro || prev.caseStudiesSection.intro).trim().slice(0, 400),
          items: Array.isArray(incoming.caseStudiesSection.items) ? incoming.caseStudiesSection.items.slice(0, 8).map((cs, idx) => ({
            id: String(cs?.id || `case-${idx + 1}`).slice(0, 40),
            agencyName: String(cs?.agencyName || "").trim().slice(0, 120),
            location: String(cs?.location || "").trim().slice(0, 120),
            metric: String(cs?.metric || "").trim().slice(0, 100),
            metricContext: String(cs?.metricContext || "").trim().slice(0, 180),
            quote: String(cs?.quote || "").trim().slice(0, 600),
            authorName: String(cs?.authorName || "").trim().slice(0, 100),
            authorRole: String(cs?.authorRole || "").trim().slice(0, 100)
          })) : prev.caseStudiesSection.items
        } : prev.caseStudiesSection,
        pricingSection: incoming.pricingSection ? {
          heading: String(incoming.pricingSection.heading || prev.pricingSection.heading).trim().slice(0, 200),
          intro: String(incoming.pricingSection.intro || prev.pricingSection.intro).trim().slice(0, 400),
          plans: Array.isArray(incoming.pricingSection.plans) ? incoming.pricingSection.plans.slice(0, 6).map((pl, idx) => ({
            id: String(pl?.id || `plan-${idx + 1}`).slice(0, 40),
            name: String(pl?.name || "").trim().slice(0, 80),
            tagline: String(pl?.tagline || "").trim().slice(0, 160),
            priceMonthly: String(pl?.priceMonthly || "").trim().slice(0, 40),
            billingNote: String(pl?.billingNote || "").trim().slice(0, 120),
            highlighted: Boolean(pl?.highlighted),
            ctaLabel: String(pl?.ctaLabel || "Book a Demo").trim().slice(0, 50),
            features: Array.isArray(pl?.features) ? pl.features.slice(0, 14).map((f) => String(f || "").trim().slice(0, 160)).filter(Boolean) : []
          })) : prev.pricingSection.plans
        } : prev.pricingSection,
        faqSection: incoming.faqSection ? {
          heading: String(incoming.faqSection.heading || prev.faqSection.heading).trim().slice(0, 200),
          intro: String(incoming.faqSection.intro || prev.faqSection.intro).trim().slice(0, 400),
          items: Array.isArray(incoming.faqSection.items) ? incoming.faqSection.items.slice(0, 15).map((f, idx) => ({
            id: String(f?.id || `faq-${idx + 1}`).slice(0, 40),
            question: String(f?.question || "").trim().slice(0, 240),
            answer: String(f?.answer || "").trim().slice(0, 800)
          })) : prev.faqSection.items
        } : prev.faqSection,
        featuresPage: incoming.featuresPage ? {
          heading: String(incoming.featuresPage.heading || prev.featuresPage.heading).trim().slice(0, 200),
          intro: String(incoming.featuresPage.intro || prev.featuresPage.intro).trim().slice(0, 400),
          chapters: Array.isArray(incoming.featuresPage.chapters) ? incoming.featuresPage.chapters.slice(0, 12).map((ch, idx) => ({
            id: String(ch?.id || `feat-${idx + 1}`).slice(0, 40),
            indexLabel: String(ch?.indexLabel || `0${idx + 1}.`).trim().slice(0, 12),
            moduleName: String(ch?.moduleName || "").trim().slice(0, 80),
            headline: String(ch?.headline || "").trim().slice(0, 180),
            description: String(ch?.description || "").trim().slice(0, 800),
            highlights: Array.isArray(ch?.highlights) ? ch.highlights.slice(0, 10).map((h) => String(h || "").trim().slice(0, 200)).filter(Boolean) : [],
            image: sanitizeSafeUrlString(ch?.image) || void 0
          })) : prev.featuresPage.chapters
        } : prev.featuresPage,
        contactPage: incoming.contactPage ? {
          heading: String(incoming.contactPage.heading || prev.contactPage.heading).trim().slice(0, 200),
          intro: String(incoming.contactPage.intro || prev.contactPage.intro).trim().slice(0, 400),
          email: String(incoming.contactPage.email || prev.contactPage.email).trim().slice(0, 160),
          phone: String(incoming.contactPage.phone || prev.contactPage.phone).trim().slice(0, 40),
          whatsapp: String(incoming.contactPage.whatsapp || prev.contactPage.whatsapp).trim().slice(0, 40),
          officeAddress: String(
            incoming.contactPage.officeAddress || prev.contactPage.officeAddress
          ).trim().slice(0, 260),
          businessHours: String(
            incoming.contactPage.businessHours || prev.contactPage.businessHours
          ).trim().slice(0, 140)
        } : prev.contactPage,
        footer: incoming.footer ? {
          summary: String(incoming.footer.summary || prev.footer.summary).trim().slice(0, 320),
          copyright: String(incoming.footer.copyright || prev.footer.copyright).trim().slice(0, 140)
        } : prev.footer,
        pageSeo: nextPageSeo,
        blogs: prev.blogs,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      persistWebsiteCmsStore();
      res.json({ ok: true, cms: websiteCmsStore });
    }
  );
  app.post(
    "/api/website/blogs",
    requireScope(["super_admin"]),
    (req, res) => {
      const title = String(req.body?.title || "").trim().slice(0, 180);
      const excerpt = String(req.body?.excerpt || "").trim().slice(0, 400);
      const content = String(req.body?.content || "").trim().slice(0, 25e3);
      if (!title || !content) {
        res.status(400).json({ error: "Blog title and article content are required." });
        return;
      }
      let baseSlug = sanitizeSlug(req.body?.slug || title);
      let slug = baseSlug;
      let suffix = 2;
      while (websiteCmsStore.blogs.some((b) => b.slug === slug)) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const coverImage = sanitizeSafeUrlString(req.body?.coverImage) || "media:blog_whatsapp";
      const defaultSeo = {
        title: `${title.slice(0, 46)} | Assist CRM`,
        description: excerpt.slice(0, 158) || content.slice(0, 158),
        keywords: "",
        canonicalUrl: "",
        robots: "index,follow",
        ogTitle: title,
        ogDescription: excerpt || content.slice(0, 160),
        ogImage: coverImage,
        twitterCard: "summary_large_image",
        schemaType: "Article"
      };
      const post = {
        id: `blog_${crypto.randomBytes(6).toString("hex")}`,
        slug,
        title,
        excerpt: excerpt || content.slice(0, 200),
        content,
        category: String(req.body?.category || "Travel Operations").trim().slice(0, 60),
        authorName: String(req.body?.authorName || req.session?.name || "Editorial Team").trim().slice(0, 80),
        authorRole: String(req.body?.authorRole || "Assist CRM Team").trim().slice(0, 80),
        coverImage,
        readTimeMinutes: Math.max(
          1,
          Math.min(60, Number(req.body?.readTimeMinutes) || Math.ceil(content.split(/\s+/).length / 200))
        ),
        status: req.body?.status === "draft" ? "draft" : "published",
        featured: Boolean(req.body?.featured),
        publishedAt: String(req.body?.publishedAt || nowIso.slice(0, 10)).slice(0, 24),
        updatedAt: nowIso,
        seo: sanitizeSeoMeta(req.body?.seo, defaultSeo)
      };
      if (post.featured) {
        websiteCmsStore.blogs = websiteCmsStore.blogs.map((b) => ({ ...b, featured: false }));
      }
      websiteCmsStore.blogs = [post, ...websiteCmsStore.blogs];
      websiteCmsStore.updatedAt = nowIso;
      persistWebsiteCmsStore();
      res.json({ ok: true, post, cms: websiteCmsStore });
    }
  );
  app.put(
    "/api/website/blogs/:id",
    requireScope(["super_admin"]),
    (req, res) => {
      const id = String(req.params.id || "");
      const existing = websiteCmsStore.blogs.find((b) => b.id === id);
      if (!existing) {
        res.status(404).json({ error: "Blog post not found." });
        return;
      }
      const title = String(req.body?.title ?? existing.title).trim().slice(0, 180);
      const excerpt = String(req.body?.excerpt ?? existing.excerpt).trim().slice(0, 400);
      const content = String(req.body?.content ?? existing.content).trim().slice(0, 25e3);
      if (!title || !content) {
        res.status(400).json({ error: "Blog title and content cannot be empty." });
        return;
      }
      let slug = existing.slug;
      if (req.body?.slug !== void 0) {
        const requestedSlug = sanitizeSlug(req.body.slug || title);
        const collision = websiteCmsStore.blogs.some((b) => b.id !== id && b.slug === requestedSlug);
        slug = collision ? `${requestedSlug}-${Date.now().toString().slice(-4)}` : requestedSlug;
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const coverImage = sanitizeSafeUrlString(req.body?.coverImage ?? existing.coverImage) || existing.coverImage;
      const updated = {
        ...existing,
        slug,
        title,
        excerpt,
        content,
        category: String(req.body?.category ?? existing.category).trim().slice(0, 60),
        authorName: String(req.body?.authorName ?? existing.authorName).trim().slice(0, 80),
        authorRole: String(req.body?.authorRole ?? existing.authorRole).trim().slice(0, 80),
        coverImage,
        readTimeMinutes: Math.max(
          1,
          Math.min(60, Number(req.body?.readTimeMinutes ?? existing.readTimeMinutes) || 4)
        ),
        status: req.body?.status === "draft" ? "draft" : "published",
        featured: req.body?.featured !== void 0 ? Boolean(req.body.featured) : existing.featured,
        publishedAt: String(req.body?.publishedAt ?? existing.publishedAt).slice(0, 24),
        updatedAt: nowIso,
        seo: sanitizeSeoMeta(req.body?.seo, existing.seo)
      };
      websiteCmsStore.blogs = websiteCmsStore.blogs.map((b) => {
        if (b.id === id) return updated;
        return updated.featured ? { ...b, featured: false } : b;
      });
      websiteCmsStore.updatedAt = nowIso;
      persistWebsiteCmsStore();
      res.json({ ok: true, post: updated, cms: websiteCmsStore });
    }
  );
  app.delete(
    "/api/website/blogs/:id",
    requireScope(["super_admin"]),
    (req, res) => {
      const id = String(req.params.id || "");
      const before = websiteCmsStore.blogs.length;
      websiteCmsStore.blogs = websiteCmsStore.blogs.filter((b) => b.id !== id);
      if (websiteCmsStore.blogs.length === before) {
        res.status(404).json({ error: "Blog post not found." });
        return;
      }
      websiteCmsStore.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      persistWebsiteCmsStore();
      res.json({ ok: true, cms: websiteCmsStore });
    }
  );
  app.patch(
    "/api/website/demo-requests/:id",
    requireScope(["super_admin"]),
    (req, res) => {
      const id = String(req.params.id || "");
      const status = req.body?.status;
      if (status !== "new" && status !== "contacted" && status !== "scheduled") {
        res.status(400).json({ error: "Invalid status." });
        return;
      }
      const found = websiteDemoRequests.find((r) => r.id === id);
      if (!found) {
        res.status(404).json({ error: "Demo request not found." });
        return;
      }
      found.status = status;
      persistWebsiteCmsStore();
      res.json({ ok: true });
    }
  );
  app.delete(
    "/api/website/demo-requests/:id",
    requireScope(["super_admin"]),
    (req, res) => {
      const id = String(req.params.id || "");
      websiteDemoRequests = websiteDemoRequests.filter((r) => r.id !== id);
      persistWebsiteCmsStore();
      res.json({ ok: true });
    }
  );
  app.get("/robots.txt", (req, res) => {
    const origin = resolveRequestOrigin(req);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.send(
      [
        "User-agent: *",
        "Allow: /",
        "Allow: /features",
        "Allow: /pricing",
        "Allow: /blog",
        "Allow: /contact",
        "Allow: /marketplace",
        "Disallow: /crm",
        "Disallow: /super-admin",
        "Disallow: /api/",
        `Sitemap: ${origin}/sitemap.xml`
      ].join("\n")
    );
  });
  app.get("/sitemap.xml", (req, res) => {
    const origin = resolveRequestOrigin(req);
    const staticPages = [
      { path: "/", key: "home", priority: "1.0" },
      { path: "/features", key: "features", priority: "0.9" },
      { path: "/pricing", key: "pricing", priority: "0.9" },
      { path: "/blog", key: "blog", priority: "0.8" },
      { path: "/contact", key: "contact", priority: "0.8" }
    ];
    const urls = [];
    for (const p of staticPages) {
      const seo = websiteCmsStore.pageSeo[p.key];
      if (seo.robots.startsWith("noindex")) continue;
      urls.push(
        `  <url>
    <loc>${escapeHtmlAttr(`${origin}${p.path}`)}</loc>
    <lastmod>${escapeHtmlAttr(
          websiteCmsStore.updatedAt.slice(0, 10)
        )}</lastmod>
    <priority>${p.priority}</priority>
  </url>`
      );
    }
    for (const post of websiteCmsStore.blogs) {
      if (post.status !== "published" || post.seo.robots.startsWith("noindex")) continue;
      urls.push(
        `  <url>
    <loc>${escapeHtmlAttr(`${origin}/blog/${encodeURIComponent(post.slug)}`)}</loc>
    <lastmod>${escapeHtmlAttr(
          (post.updatedAt || post.publishedAt).slice(0, 10)
        )}</lastmod>
    <priority>0.7</priority>
  </url>`
      );
    }
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join(
        "\n"
      )}
</urlset>`
    );
  });
  app.get(
    "/api/super-admin/download-bundle",
    requireScope(["super_admin"]),
    async (_req, res) => {
      try {
        const buffer = await buildSelfHostZipBuffer();
        res.setHeader("Content-Type", "application/zip");
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="assist-crm-4-travellers-server-package.zip"'
        );
        res.setHeader("Cache-Control", "no-store");
        res.send(buffer);
      } catch {
        res.status(500).json({ error: "Failed to assemble server deployment package." });
      }
    }
  );
  const httpServer = http.createServer(app);
  if (!IS_PROD) {
    process.env.DISABLE_HMR = "true";
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false
      },
      appType: "spa"
    });
    app.get("/@vite/client", (_req, res) => {
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.send(`const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (!url.startsWith('.') && !url.startsWith('/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const parsed = new URL(url, 'http://localhost');
  return pathname + '?' + queryToInject + (parsed.search ? '&' + parsed.search.slice(1) : '') + parsed.hash;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    app.use("/api", (_req, res) => {
      res.status(404).json({ error: "API endpoint not found." });
    });
    app.use(vite.middlewares);
  } else {
    const distCandidates = [
      path.resolve(ROOT_DIR, "dist"),
      path.resolve(process.cwd(), "dist"),
      path.resolve(ROOT_DIR, "..", "dist"),
      path.resolve(ROOT_DIR, "..", "public_html"),
      path.resolve(ROOT_DIR, "public"),
      path.resolve(ROOT_DIR, "build")
    ];
    const distDir = distCandidates.find((dir) => fs.existsSync(path.join(dir, "index.html"))) ?? path.resolve(ROOT_DIR, "dist");
    app.use(express.static(distDir));
    app.use("/api", (_req, res) => {
      res.status(404).json({ error: "API endpoint not found." });
    });
    app.get("*", (req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        try {
          const rawHtml = fs.readFileSync(indexHtml, "utf8");
          const seoHtml = injectDynamicSeoIntoHtml(rawHtml, req);
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.send(seoHtml);
        } catch {
          res.sendFile(indexHtml);
        }
      } else {
        res.status(404).send(
          'Application build not found. Ensure "npm run build" runs during Hostinger deployment so dist/index.html is generated.'
        );
      }
    });
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Assist CRM 4 Travellers server running on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
