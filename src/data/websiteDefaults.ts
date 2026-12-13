import type { WebsiteCmsData } from '../types/website';

export function createDefaultWebsiteCms(): WebsiteCmsData {
  const now = new Date().toISOString();
  return {
    brandName: 'Assist CRM 4Travel Agent',
    logoUrl: '',
    brandTagline: 'Complete Operations CRM for Travel Agencies',
    headerCtaLabel: 'Book a Demo',
    headerCtaUrl: '/contact',
    hero: {
      eyebrow: 'Built for Independent Tour Operators & Travel Agencies',
      headline: 'Run every travel inquiry, itinerary, booking, and vendor payout from one desk.',
      subheadline:
        'Assist CRM 4Travel Agent replaces scattered WhatsApp chats, pricing spreadsheets, and manual invoices with a multi-tenant workspace built specifically for tour operators.',
      primaryCtaLabel: 'Book a Live Demo',
      primaryCtaUrl: '/contact',
      secondaryCtaLabel: 'Explore All Modules',
      secondaryCtaUrl: '/features',
      heroImage: 'media:hero_desk',
      trustNote:
        'Multi-company ready with masked agency portals, Meta WhatsApp Cloud API inbox, EMI billing schedules, and an integrated public tour marketplace.',
    },
    proofStats: [
      {
        id: 'stat-response',
        value: '4 min',
        label: 'Average first quote turnaround',
        context: 'Using day-wise itinerary templates with auto-calculated hotel and fleet pricing',
      },
      {
        id: 'stat-leakage',
        value: '0%',
        label: 'Missed hotel or vehicle vendor dues',
        context: 'Every confirmed booking automatically generates hotel and transport payout ledgers',
      },
      {
        id: 'stat-isolation',
        value: '100%',
        label: 'Company-scoped data isolation',
        context: 'Dedicated masked login and client enquiry URLs for every agency tenant',
      },
      {
        id: 'stat-emi',
        value: '1-Click',
        label: 'GST invoice & EMI schedule builder',
        context: 'Split balances across custom installments and track every UPI or bank receipt',
      },
    ],
    capabilitiesSection: {
      heading: 'Operational clarity from first WhatsApp message to final hotel settlement.',
      intro:
        'Every workflow inside Assist CRM 4Travel Agent is modeled around how real destination specialists quote rooms, assign vehicles, collect advances, and pay suppliers.',
      items: [
        {
          id: 'cap-whatsapp',
          indexLabel: '01.',
          title: 'WhatsApp Leads Inbox & Website Capture',
          summary:
            'Capture leads from your private embeddable website enquiry form or Meta WhatsApp Cloud API directly into a chronological desk inbox. Reply with package summaries, update follow-up dates, and prevent duplicate phone records automatically.',
          outcome: 'Turns scattered agent phone chats into a searchable agency pipeline.',
          spanWide: true,
          image: 'media:blog_whatsapp',
        },
        {
          id: 'cap-itinerary',
          indexLabel: '02.',
          title: 'Day-Wise Itineraries & AI Package Drafting',
          summary:
            'Maintain Budget, Standard, and Luxury templates per destination with linked hotels and vehicles. Draft fresh multi-day packages in seconds using the built-in AI itinerary generator.',
          outcome: 'Cuts custom proposal preparation from hours to minutes.',
        },
        {
          id: 'cap-pricing',
          indexLabel: '03.',
          title: 'Automated Room & Fleet Booking Math',
          summary:
            'Calculate exact room counts from adult/child occupancy caps, consecutive hotel nights, and inclusive vehicle days with separate vendor cost and customer selling rates.',
          outcome: 'Eliminates manual spreadsheet pricing mistakes before quotes go out.',
        },
        {
          id: 'cap-billing',
          indexLabel: '04.',
          title: 'EMI Billing, Receipts & Vendor P&L Ledger',
          summary:
            'Generate printable customer invoices with percentage or fixed discounts, advance receipts, and multi-installment EMI schedules while tracking net profit against every hotel and fleet payable.',
          outcome: 'Real-time cash flow and per-trip margin visibility for agency owners.',
          spanWide: true,
        },
      ],
    },
    workflowShowcase: {
      heading: 'How a tour booking moves through Assist CRM in four structured steps.',
      description:
        'No re-typing passenger details across five tools. Each stage inherits the verified data from the step before it.',
      image: 'media:feature_itinerary',
      steps: [
        {
          id: 'wf-1',
          label: '01. Capture & Qualify',
          detail:
            'Traveler submits your masked website enquiry form or messages your WhatsApp Business number; a deduplicated lead appears in the desk inbox.',
        },
        {
          id: 'wf-2',
          label: '02. Quote & Convert',
          detail:
            'Sales executive selects a destination template (Budget, Standard, or Luxury), verifies live hotel and vehicle rates, and sends a polished itinerary.',
        },
        {
          id: 'wf-3',
          label: '03. Confirm & Bill',
          detail:
            'One click converts the lead into a booking, auto-populates hotel nights and fleet days, generates an invoice with optional EMI installments, and creates supplier payables.',
        },
        {
          id: 'wf-4',
          label: '04. Settle & Report',
          detail:
            'Accounts logs customer UPI/bank receipts and vendor payouts while management reviews live profit, receivables, and destination margins.',
        },
      ],
    },
    caseStudiesSection: {
      heading: 'Built alongside working Himalayan and pan-India tour operators.',
      intro:
        'Real operational improvements reported by agencies switching from spreadsheets and personal WhatsApp numbers.',
      items: [
        {
          id: 'case-1',
          agencyName: 'Unique Destination',
          location: 'Manali & Leh Circuit Specialist',
          metric: '3.2x faster quote turnaround',
          metricContext: 'Across peak May–August Ladakh departures',
          quote:
            'Before Assist CRM, our sales desk copied hotel tariffs into Word documents every morning and lost track of driver advances. Now every booking computes rooms, vehicle days, and hotel payables automatically.',
          authorName: 'Raghav Thakur',
          authorRole: 'Founder & Managing Director',
        },
        {
          id: 'case-2',
          agencyName: 'Himalayan Trails Co.',
          location: 'Kashmir & Spiti Custom Expeditions',
          metric: '100% EMI installment visibility',
          metricContext: 'Zero overdue balances missed before trip departure',
          quote:
            'Our accounts team used to chase three different sales executives to confirm if a traveler paid their second installment. Having billing, receipts, and vendor dues linked to one booking reference changed how we close trips.',
          authorName: 'Tenzin Dorje',
          authorRole: 'Operations Head',
        },
      ],
    },
    pricingSection: {
      heading: 'Straightforward pricing tailored to agency size.',
      intro:
        'Start with your core sales desk and scale to multi-branch operations or white-label multi-agency hosting.',
      plans: [
        {
          id: 'plan-starter',
          name: 'Boutique Agency',
          tagline: 'For solo founders & small sales desks',
          priceMonthly: '₹2,999',
          billingNote: 'per month · up to 5 staff seats',
          highlighted: false,
          ctaLabel: 'Request Starter Demo',
          features: [
            'Leads Inbox & Website Enquiry Form Embed',
            'Up to 50 Tour Packages & Itinerary Templates',
            'Automated Hotel Room & Vehicle Costing',
            'Printable Invoices, Discounts & EMI Schedules',
            'Masked Private Login & Enquiry URLs',
          ],
        },
        {
          id: 'plan-growth',
          name: 'Growth Tour Operator',
          tagline: 'For busy destination agencies scaling departures',
          priceMonthly: '₹5,999',
          billingNote: 'per month · up to 20 staff seats',
          highlighted: true,
          ctaLabel: 'Book Growth Demo',
          features: [
            'Everything in Boutique Agency',
            'Meta WhatsApp Cloud API Inbox & Webhooks',
            'AI-Assisted Day-Wise Tour Package Drafting',
            'Vendor Payables Ledger & Net Profit Reports',
            'Custom Staff Roles & Granular Permissions',
            'Featured Tour Marketplace Placement',
          ],
        },
        {
          id: 'plan-enterprise',
          name: 'Multi-Agency / Self-Hosted',
          tagline: 'For travel groups, franchises & B2B consolidators',
          priceMonthly: 'Custom',
          billingNote: 'dedicated Node.js + MySQL deployment',
          highlighted: false,
          ctaLabel: 'Talk to Sales',
          features: [
            'Unlimited Isolated Tenant Companies',
            'Super Admin Governance & Marketplace Ranking',
            'One-Click MySQL (.sql) & JSON Backups',
            'Hostinger, VPS, or Docker Deployment Package',
            'Dedicated Onboarding & Staff Training Manual',
          ],
        },
      ],
    },
    faqSection: {
      heading: 'Common questions from travel agency owners.',
      intro: 'Practical answers on onboarding, data ownership, and daily desk workflows.',
      items: [
        {
          id: 'faq-1',
          question: 'Can multiple travel agencies or branches run on one installation?',
          answer:
            'Yes. Assist CRM 4Travel Agent is architected as a multi-tenant platform. Each agency receives its own masked login URL, masked website enquiry URL, private staff roles, and strictly isolated customer, booking, and finance records.',
        },
        {
          id: 'faq-2',
          question: 'How does the Website Enquiry Form connect to our existing website?',
          answer:
            'Inside Settings, every agency gets a masked direct enquiry link and a ready-to-paste iframe snippet for WordPress, Webflow, or custom HTML sites. Submissions arrive straight into your Leads Inbox with spam protection built in.',
        },
        {
          id: 'faq-3',
          question: 'Does the CRM calculate hotel rooms and vehicle days automatically?',
          answer:
            'Yes. Each hotel defines room occupancy caps and vendor/customer nightly rates, while transport vehicles define per-day rates. When you create a booking, the CRM computes exact room counts, consecutive stay nights, inclusive vehicle days, and supplier payables.',
        },
        {
          id: 'faq-4',
          question: 'Can we export our database or host the CRM on our own Hostinger or VPS server?',
          answer:
            'Yes. You can download MySQL (.sql) and portable JSON snapshots anytime, and Super Admins can export a clean server deployment package compatible with Hostinger Node.js, Docker, or Ubuntu VPS hosting.',
        },
      ],
    },
    featuresPage: {
      heading: 'Every module engineered for real travel agency operations.',
      intro:
        'Explore how Assist CRM 4Travel Agent connects sales, itinerary production, supplier contracting, and accounting in a single role-scoped workspace.',
      chapters: [
        {
          id: 'feat-1',
          indexLabel: '01.',
          moduleName: 'Sales & Desk',
          headline: 'Leads Inbox, WhatsApp Cloud API & Masked Enquiry Capture',
          description:
            'Consolidate website enquiries, marketplace requests, and inbound WhatsApp messages into a unified timeline. Phone deduplication ensures repeat travelers append to existing conversations instead of creating messy duplicate leads.',
          highlights: [
            'Private masked enquiry URL and embeddable iframe for your agency website',
            'Two-way WhatsApp conversation log with package & invoice quick-sends',
            'Follow-up date tracking, lead status pipeline, and executive assignment',
          ],
          image: 'media:blog_whatsapp',
        },
        {
          id: 'feat-2',
          indexLabel: '02.',
          moduleName: 'Tour Catalog & AI Drafting',
          headline: 'Multi-Tier Itinerary Templates & Supplier Rate Cards',
          description:
            'Build reusable day-by-day tour packages with Budget, Standard, and Luxury itinerary variants. Attach contracted hotels and transport fleets once, or generate a structured multi-day draft with AI in seconds.',
          highlights: [
            'Dual vendor cost vs. customer selling price tracking on every hotel and vehicle',
            'Occupancy-aware room calculation based on adults and children per room',
            'One-click opt-in to publish selected packages to the public Tour Marketplace',
          ],
          image: 'media:feature_itinerary',
        },
        {
          id: 'feat-3',
          indexLabel: '03.',
          moduleName: 'Finance & Settlements',
          headline: 'EMI Installment Billing, Customer Receipts & Vendor Payables',
          description:
            'Turn confirmed bookings into clean, printable customer invoices with fixed or percentage discounts. Track partial advances, installment due dates, and every rupee owed to hoteliers and transport agents.',
          highlights: [
            'Automatic EMI installment splitting with overdue and partial status tracking',
            'Auto-generated hotel and transport vendor dues linked directly to booking IDs',
            'Live P&L reporting showing revenue, receivables, supplier cost, and net margin',
          ],
          image: 'media:blog_himalaya',
        },
        {
          id: 'feat-4',
          indexLabel: '04.',
          moduleName: 'Governance & Multi-Tenancy',
          headline: 'Role-Based Access, Masked Portals & Complete Backups',
          description:
            'Define custom permissions per staff role so sales executives see leads without seeing agency profit reports. Provision new agency tenants in seconds with masked login URLs and full MySQL/JSON export support.',
          highlights: [
            '13 granular permission keys across Sales, Operations, Finance, Catalog, and Admin',
            'Opaque masked portal URLs that keep numeric tenant IDs private',
            'Server-side password hashing, Bearer session isolation, and Hostinger Node.js readiness',
          ],
          image: 'media:hero_desk',
        },
      ],
    },
    contactPage: {
      heading: 'Schedule a walkthrough tailored to your travel agency.',
      intro:
        'Tell us about your team size and destinations. We will walk you through a live workspace with your own itinerary and billing workflow.',
      email: 'sales@assistuindia.com',
      phone: '+91 98160 44210',
      whatsapp: '+91 98160 44210',
      officeAddress: 'Assist CRM Solutions, Sector 17 Plaza, Chandigarh & Remote Support Pan-India',
      businessHours: 'Monday to Saturday, 9:30 AM – 7:00 PM IST',
    },
    footer: {
      summary:
        'Assist CRM 4Travel Agent is a multi-tenant operations platform for travel agencies, destination management companies, and custom tour operators.',
      copyright: '© 2026 Assist CRM 4Travel Agent. All rights reserved.',
    },
    pageSeo: {
      home: {
        title: 'Assist CRM 4Travel Agent – Travel Agency CRM & Itinerary Software',
        description:
          'Manage travel leads, WhatsApp enquiries, day-wise itineraries, automated hotel and fleet bookings, EMI billing, and vendor payouts in one CRM.',
        keywords:
          'travel agency CRM, tour operator software, travel itinerary builder, WhatsApp travel CRM, EMI billing for travel agents',
        canonicalUrl: '',
        robots: 'index,follow',
        ogTitle: 'Assist CRM 4Travel Agent – Complete CRM for Travel Agencies',
        ogDescription:
          'Replace scattered WhatsApp chats and spreadsheets with a unified travel agency CRM built for leads, itineraries, bookings, EMI billing, and vendor payouts.',
        ogImage: 'media:hero_desk',
        twitterCard: 'summary_large_image',
        schemaType: 'SoftwareApplication',
      },
      features: {
        title: 'Features – Assist CRM 4Travel Agent Modules & Workflows',
        description:
          'Explore WhatsApp leads inbox, AI tour package drafting, automated hotel and transport costing, EMI billing, vendor payables, and multi-tenant portals.',
        keywords:
          'travel CRM features, tour booking software modules, hotel room calculation CRM, vendor payment tracking travel agency',
        canonicalUrl: '',
        robots: 'index,follow',
        ogTitle: 'Assist CRM 4Travel Agent Features & Modules',
        ogDescription:
          'See how sales, itinerary planning, supplier rate cards, EMI billing, and P&L reporting connect inside Assist CRM 4Travel Agent.',
        ogImage: 'media:feature_itinerary',
        twitterCard: 'summary_large_image',
        schemaType: 'WebPage',
      },
      pricing: {
        title: 'Pricing – Assist CRM 4Travel Agent Plans for Tour Operators',
        description:
          'Transparent monthly and self-hosted multi-agency pricing for Assist CRM 4Travel Agent. Start with Boutique Agency or scale with Growth Tour Operator.',
        keywords:
          'travel agency CRM pricing, tour operator software India price, multi-tenant travel CRM cost',
        canonicalUrl: '',
        robots: 'index,follow',
        ogTitle: 'Assist CRM 4Travel Agent Pricing Plans',
        ogDescription:
          'Compare Boutique Agency, Growth Tour Operator, and Self-Hosted Multi-Agency CRM plans with zero hidden per-booking commissions.',
        ogImage: 'media:hero_desk',
        twitterCard: 'summary_large_image',
        schemaType: 'FAQPage',
      },
      blog: {
        title: 'Travel Agency Growth Blog – Assist CRM 4Travel Agent',
        description:
          'Practical playbooks on WhatsApp lead conversion, tour package costing, EMI payment collection, and scaling a modern travel agency.',
        keywords:
          'travel agency blog, tour operator tips, WhatsApp travel sales guide, travel itinerary pricing strategy',
        canonicalUrl: '',
        robots: 'index,follow',
        ogTitle: 'Assist CRM 4Travel Agent Blog & Operations Playbooks',
        ogDescription:
          'Read operational guides written for tour operators covering WhatsApp sales, dynamic itinerary templates, and protecting trip profit margins.',
        ogImage: 'media:blog_himalaya',
        twitterCard: 'summary_large_image',
        schemaType: 'Blog',
      },
      contact: {
        title: 'Book a Demo – Contact Assist CRM 4Travel Agent',
        description:
          'Request a personalized live demo of Assist CRM 4Travel Agent for your travel agency or multi-branch tour operation.',
        keywords:
          'book travel CRM demo, contact Assist CRM 4Travel Agent, travel software consultation',
        canonicalUrl: '',
        robots: 'index,follow',
        ogTitle: 'Book a Live Demo – Assist CRM 4Travel Agent',
        ogDescription:
          'Schedule a walkthrough of Assist CRM 4Travel Agent tailored to your destination packages, billing rules, and team permissions.',
        ogImage: 'media:hero_desk',
        twitterCard: 'summary_large_image',
        schemaType: 'ContactPage',
      },
    },
    blogs: [
      {
        id: 'blog-whatsapp-speed',
        slug: 'convert-whatsapp-travel-enquiries-faster',
        title: 'How Travel Agencies Cut Quote Turnaround Under 5 Minutes on WhatsApp',
        excerpt:
          'Most holiday buyers message three to five agencies at once. Here is how structuring reusable itinerary templates and a shared WhatsApp inbox wins bookings without discounting.',
        content: `When a family plans a 6-day Ladakh or Kashmir trip, they rarely wait 24 hours for a custom quotation. The agency that replies first with a clear day-by-day plan and transparent room count usually anchors the entire buying conversation.

## Why spreadsheets slow down your best sales executives

When every quote starts from a blank Word file or scattered Excel tabs, your team spends 40 minutes recalculating rooms, checking seasonal hotel rates, and copying driver per-day tariffs. During peak season, leads sit unread until evening—by which time the traveler has already paid an advance elsewhere.

## Three habits of high-converting travel desks

- Group your core circuits into Budget, Standard, and Luxury itinerary templates so executives only adjust dates and headcount.
- Store contracted hotel vendor rates alongside selling rates so your team never quotes an outdated tariff.
- Log every website enquiry and WhatsApp message in one deduplicated inbox with an explicit follow-up date.

> Speed paired with structured accuracy builds immediate buyer trust. Travelers equate an organized quotation with a stress-free trip on the ground.

## Connecting enquiries directly to bookings

Once a traveler approves the quote, converting that lead into a live booking should automatically carry forward hotel stays, vehicle assignments, and payment schedules—eliminating double entry between sales and operations.`,
        category: 'Sales Operations',
        authorName: 'Raghav Thakur',
        authorRole: 'Product & Travel Ops Advisor',
        coverImage: 'media:blog_whatsapp',
        readTimeMinutes: 5,
        status: 'published',
        featured: true,
        publishedAt: '2026-03-18',
        updatedAt: now,
        seo: {
          title: 'Cut Travel Quote Turnaround Under 5 Min on WhatsApp | Assist CRM',
          description:
            'Learn how travel agencies use structured itinerary templates and a shared WhatsApp inbox to send accurate trip quotes in under 5 minutes.',
          keywords: 'WhatsApp travel sales, travel agency quote speed, itinerary templates CRM',
          canonicalUrl: '',
          robots: 'index,follow',
          ogTitle: 'How Travel Agencies Cut Quote Turnaround Under 5 Minutes on WhatsApp',
          ogDescription:
            'A practical playbook for tour operators to convert WhatsApp inquiries faster using reusable itinerary templates and live hotel rate cards.',
          ogImage: 'media:blog_whatsapp',
          twitterCard: 'summary_large_image',
          schemaType: 'Article',
        },
      },
      {
        id: 'blog-vendor-margins',
        slug: 'protect-tour-margins-vendor-payout-ledger',
        title: 'Stopping Profit Leakage: Tracking Hotel & Fleet Payables Per Booking',
        excerpt:
          'A busy peak season can look profitable in your bank account while hiding unpaid hotel invoices and driver dues. Learn how booking-linked vendor ledgers protect net margin.',
        content: `Collecting a ₹1,20,000 package booking feels great—until two weeks after the group returns and three different hoteliers and a transport fleet owner send reconciliation bills you never accrued against the trip.

## Separate customer selling rates from supplier costs

Every hotel room and vehicle inside your catalog carries two numbers: what you pay the supplier and what you quote the traveler. Keeping both values structured inside your CRM ensures every confirmed booking instantly computes your true gross margin.

## Automate payables the moment a booking confirms

- Generate hotel payable rows automatically from check-in/check-out nights and calculated room counts.
- Generate transport payable rows from inclusive start-to-end vehicle days.
- Record every partial UPI or bank settlement with payment reference numbers so nothing gets paid twice.

> Profit is not what lands in your current account on booking day—profit is what remains after every hotel, cab, and permit is settled.

## Monthly P&L without manual reconciliation

When customer EMI receipts and supplier payment logs share the same booking reference, your finance report shows realized cash profit, customer receivables, and unpaid supplier balances in real time.`,
        category: 'Finance & Margins',
        authorName: 'Vikram Negi',
        authorRole: 'Travel Finance Specialist',
        coverImage: 'media:blog_himalaya',
        readTimeMinutes: 6,
        status: 'published',
        featured: false,
        publishedAt: '2026-03-04',
        updatedAt: now,
        seo: {
          title: 'Stop Tour Profit Leakage with Vendor Payout Ledgers | Assist CRM',
          description:
            'Track hotel and transport payables per booking alongside customer EMI receipts to protect your travel agency net profit margins.',
          keywords: 'travel agency accounting, tour operator vendor payments, travel P&L CRM',
          canonicalUrl: '',
          robots: 'index,follow',
          ogTitle: 'Stopping Profit Leakage: Tracking Hotel & Fleet Payables Per Booking',
          ogDescription:
            'How tour operators eliminate supplier reconciliation surprises by linking hotel and fleet dues directly to every confirmed booking.',
          ogImage: 'media:blog_himalaya',
          twitterCard: 'summary_large_image',
          schemaType: 'Article',
        },
      },
      {
        id: 'blog-itinerary-tiers',
        slug: 'three-tier-itinerary-pricing-for-tour-operators',
        title: 'Why Offering Budget, Standard, and Luxury Templates Lifts Conversion Rates',
        excerpt:
          'Sending a single take-it-or-leave-it tour price forces travelers to shop around. Presenting three curated stay tiers keeps the decision inside your agency.',
        content: `When a client asks for a 5-night hill station package without stating a firm budget, guessing wrong in either direction loses the booking. Quote too high and they ghost; quote too low and they assume your hotels are subpar.

## Let travelers self-select their comfort level

By attaching three structured templates—Budget, Standard, and Luxury—to the same core route, your sales desk can reply in seconds with transparent upgrades across hotel category and vehicle type.

### What changes across tiers

- Stay properties move from clean boutique homestays to 4-star resorts or luxury camps while keeping the proven sightseeing route intact.
- Vehicle assignments shift cleanly from Sedan to Innova Crysta or Tempo Traveller based on group size.
- Inclusions, exclusions, and payment policy stay consistent and pre-filled from company defaults.

> Travelers rarely compare your Standard and Luxury tiers against a competitor—they compare them against each other.

## Publish your best packages to attract direct buyers

Once your templates are perfected internally, opting your top itineraries into the public Tour Marketplace brings fresh inbound requests directly to your agency desk.`,
        category: 'Itinerary Design',
        authorName: 'Meera Chauhan',
        authorRole: 'Senior Destination Planner',
        coverImage: 'media:feature_itinerary',
        readTimeMinutes: 4,
        status: 'published',
        featured: false,
        publishedAt: '2026-02-19',
        updatedAt: now,
        seo: {
          title: '3-Tier Itinerary Pricing Strategy for Travel Agents | Assist CRM',
          description:
            'Increase travel agency booking conversions by presenting Budget, Standard, and Luxury itinerary templates from a single destination package.',
          keywords: 'travel itinerary tiers, tour package pricing strategy, travel agency sales tips',
          canonicalUrl: '',
          robots: 'index,follow',
          ogTitle: 'Why Offering Budget, Standard, and Luxury Templates Lifts Conversion Rates',
          ogDescription:
            'Learn how structured 3-tier tour templates help travel agencies close higher-value bookings without slow custom requoting.',
          ogImage: 'media:feature_itinerary',
          twitterCard: 'summary_large_image',
          schemaType: 'Article',
        },
      },
    ],
    updatedAt: now,
  };
}
