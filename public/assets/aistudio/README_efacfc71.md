# Assist CRM 4 Travellers — Stage 1 + Stage 2

Stage 1: WhatsApp lead capture via Twilio, lead inbox, conversation view.
Stage 2 (this update): Hotels/Homestays management, Drivers management,
Bookings module (customer + hotel + driver assignment), Employee
management, and WhatsApp template-sending groundwork (ready for once your
Meta template approval comes through).

## What's included now

**From Stage 1:**
- Login system (employees table, role-based: admin/manager/staff)
- Twilio webhook that auto-creates a lead from any incoming WhatsApp message
- Lead inbox dashboard (filter by status)
- Per-lead conversation view (see full thread, reply, update status/notes/follow-up)
- 24-hour session window warning

**New in Stage 2:**
- **Hotels/Homestays** (`hotels.php`) — add, edit, activate/deactivate
- **Drivers** (`drivers.php`) — add, edit, activate/deactivate
- **Bookings** (`bookings.php`, `booking_new.php`, `booking_view.php`) —
  create a booking from a converted lead or from scratch, assign a
  hotel/homestay and driver, track status (enquiry → confirmed → ongoing →
  completed/cancelled), set total amount
- **Employees** (`employees.php`, admin-only) — add staff/manager/admin
  accounts, deactivate accounts (you can't deactivate your own)
- **WhatsApp template sending** — a "Send a template message" panel on the
  lead page. This lets you message a customer outside the 24-hour window,
  which is required by WhatsApp policy. **Not usable yet** — see below.
- **Billing stub** (`bill_new.php`) — placeholder page linked from booking
  view; actual bill/EMI generation is the next stage, not built yet.

**New in Stage 2.5 (Tour Packages):**
- **Packages** (`packages.php`) — reusable catalog: name, duration (days/nights),
  price, inclusions (one per line), internal description, activate/deactivate
- **Share a package via WhatsApp** — on each lead's page, a "Share a tour
  package" panel lets you pick a package, preview the exact message text,
  and send it as a free-form WhatsApp message. Same 24-hour-window rule
  applies as regular replies (see warning banner on the lead page).
- **Package picker in bookings** — when creating a new booking, selecting a
  package auto-fills the package name and price (still editable before saving)

## Database migration if you already deployed Stage 1/2

If you previously imported `schema.sql` and now want Packages, **don't
re-import the full schema** — instead import `database/migration_packages.sql`
via phpMyAdmin. It only adds the new `packages` table and links it to
`bookings`, without touching your existing data. If this is a brand new
install, just import `schema.sql` as normal (it already includes packages).

## Stage 3 (in progress): Billing, Vendor Payments, Reports

This stage adds full financial tracking: customer payments (advance + EMI
installments, logged individually), vendor payments (what you owe/pay to
hotels, drivers, and other vendors per booking), and a Reports page that
rolls both up — per booking and as totals.

**Built so far:**
- `database/migration_payments.sql` — adds `payments`, `vendor_payments`,
  and `vendor_payment_log` tables. **Run this** if you already have an
  existing database (don't re-import the full schema). Fresh installs can
  just use `schema.sql`, which already includes these tables.
- **Reports page** (`reports.php`) — summary cards (total billed, received
  from customers, balance due, vendor owed/paid/balance), a per-booking
  breakdown table, and an all-time vendor payment status table. Filterable
  by date range. Safe to open even with zero data — it'll just show ₹0
  everywhere until payments start getting logged.

**Not built yet (coming next):**
- Forms to actually log a customer payment (advance/EMI) against a booking
- Forms to log vendor amount-owed and vendor payments against a booking
- Main bill generation with PDF
- EMI schedule generation
- Sending the bill PDF to the customer via WhatsApp

Until the logging forms exist, the Reports page will show ₹0 everywhere
since there's no data to read yet — that's expected, not a bug. It's
built first so you can confirm the report's shape (the columns and totals)
is actually what you need before the data-entry screens get built to feed it.

## Stage 3.5: Manual Lead Entry + AI Package Generation

**Manual lead entry** (`lead_new.php`) — a "+ Add Lead" button on the
dashboard opens a simple form (name, phone, source, initial status, notes).
This creates a lead exactly like the WhatsApp webhook does, just without
needing an inbound message first — useful for leads from calls, walk-ins,
or other channels. It checks for duplicate phone numbers before creating.

**AI-assisted package descriptions** — on the Packages page, there's a
"✨ Generate description & inclusions with AI" box. Type a short prompt
(e.g. "Ladakh 6N7D honeymoon package") and it calls OpenAI's API to draft
a description and inclusions list, which you can edit before saving.

### Setting up the OpenAI API key

1. Go to https://platform.openai.com/api-keys and create a key (you'll
   need to add a small amount of billing credit to your OpenAI account —
   this is separate from any ChatGPT Plus subscription).
2. Open `config/openai.php` and paste the key into `OPENAI_API_KEY`.
3. That's it — the "Generate" button on the Packages page will start
   working immediately. Until a key is added, clicking it shows a clear
   "API key not configured" message instead of failing silently.

This uses the `gpt-4o-mini` model by default (cheap, fast, good enough for
short marketing copy) — changeable in `config/openai.php` if you want a
different model later. Each generation costs a small fraction of a cent;
OpenAI bills you directly based on usage.

## Stage 4: Bill Generation, EMI Schedules, PDF Invoices, WhatsApp Sending

This is the big one — full billing is now wired up.

**What's included:**
- **Generate Bill** (`bill_new.php`, linked from each booking) — add line
  items (auto-calculates total), choose **Full Payment** or **EMI**, log
  an advance payment if one was taken, and generate a professional PDF
  invoice.
- **EMI schedules** — choose number of installments, first due date, and
  interval (months); splits the remaining balance (after advance) into
  equal installments, with rounding remainder absorbed by the last one.
  Generates a separate Payment Schedule PDF.
- **Bill detail page** (`bill_view.php`) — view bill summary, EMI
  installment table, download/view PDFs, send via WhatsApp.
- **Send Bill via WhatsApp** (`bill_send_whatsapp.php`) — sends the
  invoice (or EMI schedule) PDF as a WhatsApp document message. Same
  24-hour-window rule applies as text messages — shown as a warning
  banner, and the send will fail outside that window until template-based
  document sending is set up (not built yet — needs a Meta-approved
  template).

### ⚠️ Required: the FPDF `font/` folder

PDF generation needs **both** `vendor/fpdf/fpdf.php` (already included)
**and** a `vendor/fpdf/font/` folder containing FPDF's core font metric
files (small files like `helvetica.php`, `times.php` — not actual font
binaries, just character-width tables). These come bundled in the same
zip as `fpdf.php` from http://www.fpdf.org/en/download.php.

**Without this folder, generating any bill will throw a fatal error**
("Could not include font definition file"). Download the zip, copy the
`font/` folder into `vendor/fpdf/font/`, and you're done — no code changes
needed, FPDF finds it automatically since it looks right next to its own
`fpdf.php` file.

### Setting up business details for the invoice

Edit `config/business.php` — name, address, GST number, phone, email,
bank details (shown as a "Payment Details" box on the invoice if filled
in), footer note, and terms/small print. All optional except `name`;
leave the rest blank to omit those sections from the PDF.

### How the WhatsApp PDF sending actually works (technical note)

WhatsApp document messages need a **public URL** Twilio can fetch the
file from — there's no direct upload. Since `storage/bills/` is outside
`public/` and blocked by `.htaccess` (so PDFs aren't just sitting open on
the internet), `bill_send_whatsapp.php` generates a random, single-use,
**1-hour-expiring signed token** stored in the new `signed_links` table,
and builds a temporary URL like:
`download_bill.php?file=INV-2026-0001.pdf&token=<random>`
Twilio fetches that URL once to attach the PDF, and the token naturally
expires shortly after — it's not meant to be a permanent shareable link.

### Database migration if you already deployed earlier stages

Run `database/migration_signed_links.sql` in phpMyAdmin (adds just the
`signed_links` table). If you're missing `payments`/`vendor_payments` from
Stage 3 or `packages` from Stage 2, run those migrations too — see the
sections above. Fresh installs just need `schema.sql`, which includes
everything.

### What's still not built

- Template-based document sending (for sending bills outside the 24-hour
  WhatsApp window) — needs your Meta template approval first
- Editing/voiding a bill once generated (currently: generate a new one if
  something was wrong — no edit-in-place yet)

## Stage 5: Vendor Payment Tracking

**Vendor Payments** (`vendor_payments.php`, linked from each booking via
"Vendor Payments →") — lets you record what's owed to a hotel/homestay,
driver, or other vendor for a specific booking, then log individual
payments against that amount over time. Each vendor record shows owed /
paid / balance at a glance, and a payment history table once you've logged
any payments. This feeds directly into the Reports page — no extra step
needed, the totals and vendor breakdown there read from this data live.

**Note on hotel/driver assignment:** this stays at the booking level (one
hotel + one driver per booking, set in `booking_view.php`), not at the
package level. That's intentional — the same package can use different
hotels/drivers for different customers depending on availability or what
they're paying for. If you later want a package to suggest a *default*
hotel/driver that pre-fills (but stays editable) when creating a booking
from it, that's a small additional change — just say so.

## Stage 6: Customer Payment Logging + Public Enquiry Form

**Log a Customer Payment** (`payment_new.php`, linked from each bill via
"+ Log Payment") — log any payment against a bill after it's created: a
later EMI installment, a top-up payment, anything beyond the advance
captured when the bill was generated. If the bill has pending EMI
installments, you can pick one from a dropdown — it auto-fills the
remaining amount for that installment (still editable, e.g. for a partial
payment) and marks it paid once fully covered. The bill's `amount_paid`
and the Reports page update automatically. `bill_view.php` now also shows
a full payment history table.

**Public Enquiry Form** (`website-enquiry-form.html` + `enquiry_submit.php`)
— a form meant to live on your WordPress site, collecting Name, Phone,
Email, Destination, Travel Dates, and Message, which creates a lead in
this CRM (source = "website") the moment someone submits it. No login
involved — this is a public-facing endpoint, so it has its own layer of
abuse protection (see below).

### Setting up the enquiry form on WordPress

1. Open `website-enquiry-form.html` in this project — it's the full
   snippet, ready to paste.
2. In WordPress, edit the page where you want the form, add a **"Custom
   HTML"** block, and paste the entire contents of that file into it.
3. Inside the snippet, find this line:
   ```js
   const ENDPOINT_URL = "https://yourdomain.com/crm/public/enquiry_submit.php";
   ```
   and change it to your actual CRM domain/path.
4. Open `config/website.php` and set `WEBSITE_DOMAIN` to your real
   WordPress domain (e.g. `uniquedestination.com`, no `https://`, no
   trailing slash). **Until you do this, the endpoint accepts submissions
   from any origin** — fine for testing, but tighten it up once you're
   confident the form works.
5. Publish the page and test it — a submission should show up as a new
   lead in your CRM's dashboard within seconds, tagged "Website" as the
   source.

### Abuse protection on this public endpoint (what's in place, and limits)

- **Honeypot field** — a hidden input most bots fill in automatically;
  if it's filled, the submission is silently discarded (but still shown
  as "success" to whatever submitted it, so scripted bots don't learn to
  avoid it).
- **Rate limiting** — max 5 submissions per IP address per hour. Needs
  `database/migration_rate_limit.sql` run once (or `schema.sql` on a
  fresh install).
- **Referrer check** — soft check against `WEBSITE_DOMAIN`; blocks casual
  abuse hitting the URL directly, but referrers can be spoofed by a
  determined attacker, so don't treat this as a strong guarantee.
- **CORS** — locked to your domain once `WEBSITE_DOMAIN` is set; wide
  open before that, for ease of initial testing.

This is reasonable protection for a small business enquiry form, not
bank-grade security — if you ever see spam leads coming through despite
this, the next steps would be a CAPTCHA (e.g. Google reCAPTCHA) or
stricter email/phone format validation, which can be added on request.

### Database migrations for this stage

Run these in phpMyAdmin if you already have an existing database:
- `database/migration_lead_email.sql` (adds the `email` column to leads)
- `database/migration_rate_limit.sql` (adds the rate-limiting table)

Fresh installs: just use `schema.sql`, which already includes both.

### What's still not built

- Template-based document sending (for sending bills outside the 24-hour
  WhatsApp window) — needs your Meta template approval first
- Editing/voiding a bill once generated
- CAPTCHA on the public enquiry form (not needed yet, but the natural next
  step if spam becomes an issue)

## Stage 7: Hotel Stays, Driver Assignments & Auto-Calculated Vendor Dues

This replaces manual "type the amount owed" for hotels/drivers with
**calculated** amounts: nights × rate for hotels, days × rate for drivers,
based on actual dates — and a booking can now have **multiple** hotel
stays and **multiple** driver assignments (different legs of the same
trip), not just one of each.

**What changed on `vendor_payments.php`:**
- Three tabs when adding a vendor payment: **Hotel Stay**, **Driver
  Assignment**, **Other** (manual entry, same as before).
- **Hotel Stay tab** — pick a hotel, set check-in/check-out dates. Nights
  and amount owed (nights × the hotel's price/night) calculate live as you
  type, and get locked in when you save — so later price changes on the
  Hotels page don't retroactively change what a past booking owed.
- **Driver Assignment tab** — same idea: pick a driver, set start/end
  dates, days × rate calculates automatically (end date is inclusive, so a
  3-day trip from the 1st to the 3rd is 3 days, not 2).
- Each vendor card now shows the underlying dates and rate, not just a
  bare amount, so you can see exactly how a due was calculated.
- **Payment cap enforced** — the "Log a payment" amount field shows the
  remaining balance as a max, blocks it client-side as a first line of
  defense, and (more importantly) the server rejects any payment that
  would push `amount_paid` past `amount_owed`, with a clear error message.
  You genuinely cannot overpay a vendor through this form.

**What stayed the same:** the original single `hotel_id`/`driver_id`
fields on `bookings` (set in `booking_view.php`) are untouched — this is
a separate, additive system for tracking dues per stay/assignment, not a
replacement for the simple "which hotel/driver is this booking using"
field.

### Database migration for this stage

Run `database/migration_hotel_driver_stays.sql` in phpMyAdmin if you
already have an existing database. Fresh installs: just use `schema.sql`,
which already includes this.







## Setting up WhatsApp templates (once Meta approves them)

1. Submit your message templates for Meta approval via Twilio Console →
   Messaging → Content & Templates → Create new. Common ones to submit:
   an enquiry acknowledgement, a booking status update, and a bill/payment
   notice. Each can have variables (e.g. customer name) marked with `{{1}}`,
   `{{2}}`, etc.
2. Once approved, each template gets a **Content SID** (starts with `HX...`)
   in your Twilio Console.
3. Open `config/templates.php` and paste each SID into the matching
   `'sid' => ''` field. The three template slots already defined
   (`acknowledgement`, `booking_update`, `bill_notice`) match common use
   cases — rename or add more as needed, just keep the same structure.
4. That's it — the "Send a template message" panel on each lead's page
   will start working immediately once a SID is filled in. Until then it
   shows "(not configured)" next to that template in the dropdown and
   blocks sending with a clear message.

## Deployment steps (cPanel shared hosting)

(unchanged from Stage 1 — see below)

### 1. Upload files
Upload the entire `unique-destination-crm` folder to your hosting, e.g. as
a subfolder: `public_html/crm/`. Your live URLs will then look like
`https://yourdomain.com/crm/public/login.php`.

### 2. Create the database
In cPanel → MySQL Databases:
- Create a new database (e.g. `yourcpanel_crm`)
- Create a new database user with a strong password
- Add that user to the database with **All Privileges**

### 3. Import the schema
In cPanel → phpMyAdmin → select your new database → Import →
choose `database/schema.sql` → Go.

If you're updating an existing Stage 1 install: the schema file is safe to
re-import since it uses `CREATE TABLE` without `IF NOT EXISTS` — **don't**
re-import onto a database that already has data, or it will fail on
existing tables (which is actually a safe failure — it won't overwrite your
data, it'll just show "table already exists" errors and stop). If you're
starting fresh, import as normal.

### 4. Configure credentials
Edit `config/database.php` and fill in:
```
DB_NAME, DB_USER, DB_PASS
```
(DB_HOST is almost always `localhost` on shared hosting.)

Edit `config/twilio.php` and fill in your `TWILIO_ACCOUNT_SID`,
`TWILIO_AUTH_TOKEN`, and `TWILIO_WHATSAPP_FROM` (found in your Twilio
Console once your WhatsApp sender is approved/sandboxed).

### 5. Create your admin login
Visit `https://yourdomain.com/crm/setup.php` once in your browser, fill in
your name/email/password. This creates your real admin account with a
properly hashed password.

**Then delete `setup.php` from the server immediately** — leaving it live
lets anyone create an admin account.

### 6. Point Twilio at your webhook
In Twilio Console → Messaging → WhatsApp Sender settings, set:
- "When a message comes in" → `https://yourdomain.com/crm/public/webhook.php`
- Method: HTTP POST

### 7. Log in
Go to `https://yourdomain.com/crm/public/login.php` and log in with the
admin account you just created.

## Security notes before going live

- The app currently has Twilio signature verification **commented out** in
  `webhook.php` so you can test it easily first. Once you've confirmed
  messages are coming in correctly, uncomment that block — otherwise
  anyone who finds your webhook URL could inject fake messages.
- Make sure the site is served over HTTPS (most cPanel hosts give you a
  free Let's Encrypt SSL cert under "SSL/TLS Status").
- `.htaccess` files are included in `config/`, `includes/`, and `database/`
  to block direct browser access to those folders. Confirm your host
  actually has `mod_rewrite`/`.htaccess` support enabled (cPanel/Apache
  hosts almost always do).

## About the WhatsApp 24-hour window

Meta's policy: once a customer messages you, you have 24 hours to send
free-form replies. After that, you can only message them using a
**pre-approved message template** (e.g. "Your booking is confirmed for
{{1}}"). This is enforced by WhatsApp/Twilio, not something we can bypass.
The lead view shows a warning when you're outside that window, and the
template panel is the way to message them once that window closes.

## What's next (not built yet)

- Bill generation (main invoice) and EMI schedule generation — the
  `bill_new.php` page is currently a placeholder
- Sending bill/booking-update notifications automatically when status
  changes (currently manual via the template panel)
- Bulk template messaging to opted-in contacts
- CMS for the Ladakh landing page content (separate from this CRM —
  planned as its own lightweight system, likely Webflow or a simple
  PHP-based content editor depending on what you prefer)

Let me know once you've tested Hotels/Drivers/Bookings on your live
deployment, and we'll move to billing + EMI next.


## Stage 8: Transport Agents + Vehicles (replaces Drivers), Dual Pricing

This is a structural change: the standalone "Drivers" concept is replaced
everywhere with **Transport Agents → Vehicles**. An agent (a company or
individual) owns multiple vehicles; each vehicle has its own model, type,
capacity, and — like hotels now — **two prices**:

- **Vendor Price** — what it actually costs you (for margin reference)
- **Customer Price** — the negotiated/offer rate

**Vendor dues are always calculated using the Customer Price**, not the
vendor price. Vendor Price is informational only, shown alongside as a
margin indicator (e.g. "+₹2,000 margin") wherever prices are displayed.

Hotels got the same treatment: `price_per_night` is now split into
`vendor_price_per_night` and `customer_price_per_night`, and vendor-due
calculations (hotel stays in Vendor Payments) use the customer price.

### What changed

- **New pages:** `transport_agents.php` (agent CRUD) and `vehicles.php`
  (vehicle CRUD, scoped to an agent, with dual pricing) — nav now shows
  "Transport Agents" instead of "Drivers"
- **Hotels page:** now has Vendor Price / Customer Price fields instead
  of a single price, with a margin indicator
- **New Booking / Booking View:** the Driver dropdown is replaced by a
  Transport Agent dropdown that cascades into a Vehicle dropdown (only
  showing that agent's vehicles, with the customer rate shown inline)
- **Vendor Payments:** the "Driver Assignment" tab is now "Vehicle
  Assignment" — pick an agent, then a vehicle, then dates; days × the
  vehicle's *customer* price/day calculates automatically, same pattern
  as before. Hotel Stay tab now uses the hotel's customer price/night.
- **Booking Itinerary:** each day's "Driver" field is now "Vehicle
  (Transport Agent)", grouped by agent in the dropdown; shows the
  agent's phone number instead of a driver's
- **WhatsApp day-before reminders** (`cron_reminders.php`): now sends the
  vehicle name + agent name + agent phone instead of driver details
- **Reports & Vendor Statement:** vendor breakdown now includes
  agent/vehicle entries alongside hotels and any legacy driver records

### What was NOT touched (by design — data safety)

The old `drivers` table, `bookings.driver_id`, `booking_driver_assignments`,
and any existing `vendor_payments` rows with `vendor_type = 'driver'` are
**left completely alone**. Nothing was deleted or migrated. If you had
driver-based bookings before this update, their historical records still
display correctly (labeled where relevant as legacy) — they just won't
appear in new dropdowns, since all new bookings and vendor payments go
through Transport Agents + Vehicles from here on.

The old `drivers.php` management page still exists on the server (in case
you need to reference old data) but is no longer linked from the nav.

### Setting up Transport Agents

1. Go to **Transport Agents** in the nav → add an agent (name, contact
   phone, email, notes)
2. Click **Vehicles** next to that agent → add each vehicle: name/model,
   type, capacity, vehicle number, and both prices (vendor cost + customer
   offer rate)
3. That vehicle is now selectable (grouped under its agent) in New
   Booking, Booking View, Vendor Payments, and Booking Itinerary

### Database migration for this stage

Run `database/migration_agents_vehicles.sql` in phpMyAdmin. It:
- Creates `transport_agents`, `vehicles`, and `booking_vehicle_assignments`
- Adds `vendor_price_per_night` / `customer_price_per_night` to `hotels`
  (backfills both from the old `price_per_night` so nothing shows ₹0
  unexpectedly — update these to real vendor/offer rates afterward)
- Adds `vehicle_id` to `bookings` and `booking_itinerary_days`
- Adds `agent_id` / `vehicle_id` / `vehicle_assignment_id` to
  `vendor_payments`, and extends the `vendor_type` enum to include `agent`

Fresh installs: just use `schema.sql`, which already includes everything
in this stage.

## Stage 9: Full Cost-Based Package Total (Hotel Stays + Transport + Extras)

The New Booking form's total is no longer just per-head package pricing.
It now builds the package value bottom-up from real cost components, all
calculated and summed live as you fill in the form:

- **Hotel Stays** — add one or more hotel line items, each with its own
  hotel + check-in/check-out dates. Supports multi-hotel/multi-leg trips
  (e.g. 2 nights in Leh, 3 nights in Nubra). Each line shows nights × the
  hotel's *customer* rate.
- **Transport** — pick a Transport Agent, then a Vehicle (same cascading
  picker as elsewhere). Cost is calculated automatically using the
  booking's own Start/End dates × the vehicle's customer rate/day.
- **Extra Charges** — ad-hoc line items (e.g. "Barbeque Night — ₹2,500"),
  add as many as needed. Same pattern as the line items on the Generate
  Bill page.
- **Package (per-head)** — the original adult/child/infant × package rate
  calculation is still there and still contributes to the total if the
  selected package has rates configured.

**All four sums add up to the Total Amount**, shown as a running
breakdown box, and the field itself stays editable if you need to
override the auto-calculated figure.

### Important: this can double-count if you're not careful

If a package's per-head rate is meant to already *include* hotel and
transport costs, and you also add hotel/transport line items on top of
selecting that package, the total will count both — the breakdown box is
there specifically so this is visible before you submit. If your
packages don't have per-head rates set (adult_rate/child_rate left
blank), that line simply stays ₹0 and only the cost-based components
count, which is likely the intended pattern for most real bookings.

### What happens on submit

Creating the booking now also automatically creates the underlying
records that feed Vendor Payments and Reports — you don't need to
re-enter the same hotel/transport info again afterward:

- Each hotel line item becomes a `booking_hotel_stays` row **and** a
  linked `vendor_payments` entry (type `hotel`)
- The transport selection becomes a `booking_vehicle_assignments` row
  **and** a linked `vendor_payments` entry (type `agent`)
- Extra charges are saved to the new `booking_extra_charges` table and
  shown on the Booking View page (these are customer-facing charges, not
  vendor dues, so they don't appear in Vendor Payments)

Opening **Vendor Payments** on a booking right after creating it will
already show the hotel and transport dues you just set up — you can still
add more there later (e.g. a hotel added mid-trip) using the same tabs
as before.

### Database migration for this stage

Run `database/migration_extra_charges.sql` in phpMyAdmin (adds the
`booking_extra_charges` table only — everything else this stage uses
already existed from Stage 8). Fresh installs: `schema.sql` already
includes it.

## Stage 10: Itinerary Templates, Itinerary PDF, and Booking Edit

### Itinerary templates (Inclusions/Exclusions/Terms/Payment Policy)

Each package now has four text fields — **Inclusions**, **Exclusions**,
**Terms & Conditions**, and **Payment Policy** — shown on both the
WhatsApp itinerary share and the new itinerary PDF.

**Settings → Itinerary Defaults** holds default wording for all four.
When you create a *new* package, these fields pre-fill from the defaults
automatically — edit freely from there, it's just a starting point per
package, not a live link. Changing the defaults later does **not**
retroactively change packages that already have their own text saved.

### Itinerary PDF

On the Booking Itinerary page, **📄 Download Itinerary PDF** generates a
PDF with the full day-by-day plan (day, date, hotel, activities/notes)
followed by the package's Inclusions, Exclusions, Payment Policy, and
Terms & Conditions — meant for sharing manually via email or any channel
outside WhatsApp. Requires at least one itinerary day to exist first
(copy from a package template or add days manually on that page).

### Booking Edit

Each booking now has an **✏️ Edit Booking** button (on the Booking page)
that lets you change customer name/phone/email, the linked package,
travel dates, and passenger counts. Status, total amount, and the
simple legacy hotel/vehicle fields are still edited directly on the
Booking page as before; hotel stays and transport assignments are still
managed on the Vendor Payments page. Editing passenger counts here does
**not** auto-recalculate the total — adjust that manually on the Booking
page if the pax change affects pricing.

### Database migration for this stage

Run `database/migration_itinerary_template.sql` in phpMyAdmin — adds
Exclusions/Terms/Payment Policy columns to `packages` and seeds the four
default template settings. Fresh installs: `schema.sql` already includes
everything.

## Stage 11: Left Sidebar Layout (Desktop) + App-Style Drawer Menu (Mobile)

The navigation moved from a top bar to a proper left sidebar on desktop,
and a slide-in drawer menu on mobile — closer to how a native app menu
behaves, rather than a dropdown list.

### What changed

- **New shared component:** `includes/sidebar.php` — one file that
  renders the sidebar/drawer, used by all 8 main pages (Leads, Bookings,
  Packages, Hotels, Transport Agents, Reports, Employees, Settings).
  Previously each page repeated its own nav HTML, which is exactly what
  caused a duplicate-ID bug earlier — a single shared include removes
  that risk going forward.
- **Desktop (>900px):** fixed 230px sidebar on the left, company
  logo/name at the top, nav links with the current page highlighted,
  logged-in user's name + Logout at the bottom. Page content sits to the
  right of it, still centered within its own max-width as before.
- **Mobile (≤900px):** the sidebar becomes an off-canvas drawer, hidden
  by default. A slim top bar (hamburger icon + company name/logo) sits
  fixed at the top of the screen. Tapping the hamburger slides the full
  menu in from the left with a dark backdrop behind it — tapping the
  backdrop, the ✕ button, or any nav link closes it again.
- Detail/back-link pages (a booking, a lead, a bill, etc.) are
  **unchanged** — they still use the simple "← Back" bar, since a full
  sidebar isn't useful on a page you're already drilled into.

### Nothing to migrate

This is a frontend-only change — no database migration needed. Just
re-upload the updated files. `includes/sidebar.php` is new; make sure it
comes across with the rest of the `includes/` folder.

### If you add a new main page later

Instead of writing nav HTML again, just do this after `<body>`:
```php
<?php require_once __DIR__ . '/../includes/sidebar.php'; ?>
<div class="main-content">
  <div class="container">
    ... your page content ...
  </div>
</div>
```
and add the new page to the `$_navItems` array near the top of
`includes/sidebar.php` so it shows up in the menu everywhere at once.

## Stage 12: Multi-Tenant SaaS Conversion (Company-Wise Data + Super Admin + Roles)

This is the biggest architectural change to date — the app now supports
many separate companies (tenants) sharing one installation, each with
completely separate data, its own WhatsApp/Twilio number, its own
branding, and its own custom staff roles.

### ⚠️ READ THIS BEFORE DEPLOYING — what's done vs. what still needs work

Given the size of this change, I worked through it in priority order —
foundational architecture first (since getting that wrong would be a
serious bug), then the highest-traffic pages. **Not every file has been
converted yet.** Here's the exact state:

**✅ Fully converted (safe to use in a multi-company setup):**
- Database schema — every table now has `company_id`; existing data was
  preserved as "Unique Destination" (company #1)
- `includes/auth.php` — login now carries company_id; new `userCan()` /
  `requirePermission()` granular permission system
- `includes/settings.php` + `public/settings.php` — settings, logo, and
  WhatsApp/Twilio credentials are now per-company
- `includes/twilio_client.php` + `public/webhook.php` — each company
  connects its own WhatsApp number; the webhook figures out which
  company owns an incoming message automatically
- `public/enquiry_submit.php` + `website-enquiry-form.html` — the public
  enquiry form now requires a company_id (each company gets their own
  embed snippet)
- `cron_reminders.php` — one cron job now serves every company
- Super Admin system (`super-admin/` folder, completely separate login)
  — create companies, suspend/reactivate them, create additional admins
- `public/roles.php` — create custom roles, check off exactly which
  permissions each one has
- `public/employees.php` — assign a custom role to any Staff/Manager
  account; fully company-scoped
- `public/dashboard.php`, `public/bookings.php`, `public/booking_view.php`,
  `public/lead.php`, `public/lead_new.php` — fully company-scoped
- `includes/sidebar.php` — nav items now hide/show based on the logged-in
  user's actual permissions, not just their basic role

**🚧 NOT yet converted — still need company_id filtering added before
you run this with more than one real company:**
- `booking_new.php`, `booking_edit.php`, `booking_itinerary.php`
- `packages.php`, `package_itinerary.php`, `ajax_generate_package.php`
- `hotels.php`, `transport_agents.php`, `vehicles.php`
- `bill_new.php`, `bill_view.php`, `bill_send_whatsapp.php`, `download_bill.php`, `payment_new.php`
- `vendor_payments.php`, `vendor_statement.php`, `customer_statement.php`
- `reports.php`
- `itinerary_pdf.php`, `send_itinerary_whatsapp.php`

**What this means concretely:** until the files above are converted,
they will still show/affect data across ALL companies rather than just
the logged-in user's own company — safe with only one company in the
system (which is exactly the current state, since all existing data
belongs to company #1), but NOT safe to use once you create a second
company via the Super Admin panel, until each remaining file gets the
same `WHERE company_id = ?` treatment demonstrated in the files above.

### Setting up Super Admin

1. Run `database/migration_multitenant.sql` in phpMyAdmin (back up your
   database first — this is a big migration touching every table)
2. Visit `super-admin/setup.php` once to create your Super Admin account
3. **Delete `super-admin/setup.php` immediately after**
4. Log in at `super-admin/login.php` (bookmark this — it's a completely
   separate login from your normal company staff login)
5. From there, "+ New Company" creates a new tenant and its first Admin
   account in one step

### Setting up custom roles

Company Admins can go to **Roles & Permissions** in the sidebar to create
roles (e.g. "Front Desk", "Accountant") and tick exactly which of the 13
permissions each one has. Assign a role to any Staff/Manager account from
the Employees page — Admin accounts always have full access regardless.

### Each company's own WhatsApp number

Every company now configures its own Twilio Account SID, Auth Token, and
WhatsApp number under **Settings → WhatsApp / Twilio** — there's only
ONE webhook URL for the whole installation
(`public/webhook.php`), and it automatically figures out which company
an incoming message belongs to based on which of your registered numbers
received it.

## Stage 13: Customers Module, Package Itinerary Templates, Discount Billing

### ⚠️ Critical fix: fresh installs were broken

While building this stage, I discovered `database/schema.sql` (the
fresh-install script) had drifted badly out of sync with the app since
the multi-tenant conversion — the `companies` table itself, plus 4 other
core tables (`super_admins`, `permissions`, `roles`, `role_permissions`),
and `company_id` on ~21 other tables were only ever added to the
*upgrade* migration, never folded back into the fresh-install script. **A
brand new install would have failed completely.** This is now fixed and
**actually verified** by importing the corrected schema into a real
MySQL/MariaDB database — all 31 tables and seed data confirmed correct.

### Customers module

Leads and Customers are now separate. A customer is created automatically
the moment a lead's status is set to **Converted** (or linked to an
existing customer record if one already exists with that phone number) —
you don't need to do anything extra. You can also add a customer directly
from **Customers → + Add Customer** for walk-ins or direct enquiries that
never went through the lead pipeline.

Each customer has: name, phone, **alternate phone**, email, address, and
**reference** (how they found you) — plus their full booking history and
a link back to the original lead/WhatsApp thread if they came from one.

### Package itinerary templates (replaces fixed package pricing)

Packages no longer have a fixed price or duration of their own. Instead,
each package can have **multiple itinerary templates** (e.g. "Budget" vs
"Luxury"), each with its own duration and day-wise plan — every day
carries a **hotel**, a **transport vehicle**, and a description of that
day's activities/sights. Manage these under **Packages → Templates →
Days** for any package.

### Booking cost — now calculated entirely from the itinerary

Creating a booking now works like this: pick a package → pick one of its
templates → set a start date. The itinerary copies in automatically with
real calendar dates, and the total is calculated **purely from that
itinerary's day-wise hotel and transport rates**, plus any extra charges
— there is no separate "Hotel Stays" or "Transport" section to fill in
anymore, and no per-person package rate. This was verified end-to-end
against a real database: a 4-day itinerary (3 nights at one hotel, a
vehicle used all 4 days) correctly produced a 3-night hotel due and a
4-day vehicle due, matching exactly what a human would expect.

Consecutive days at the same hotel/vehicle are automatically grouped into
a single vendor due (e.g. "3 nights at Hotel X"), not one due per day —
these still show up on the Vendor Payments page exactly as before, just
generated from the itinerary now instead of entered separately.

### Billing discounts

Generating a bill now has a **Discount Type** (Percentage or Fixed
Amount) and **Discount Value** field, with a live preview showing
Subtotal → Discount → Final Total before you submit. The discount shows
as its own line on the generated PDF invoice, and EMI schedules (if
used) are calculated on the post-discount total.

### Database migration for this stage

Run `database/migration_customers_templates_discount.sql` in phpMyAdmin.
It's additive/safe — nothing is deleted; old package pricing columns are
left in place (just unused going forward), and every existing package's
old single itinerary is migrated into a "Standard" template automatically
so nothing is lost.

### What's NOT yet updated in this stage

`vendor_payments.php`'s manual "add a hotel stay / vehicle assignment"
tabs are unchanged — they still work for ad-hoc dues outside the normal
booking flow (e.g. an extra hotel night added after the fact). Bill
numbering (`INV-2026-0001` style) is still globally sequential rather
than per-company — a cosmetic issue, not a correctness one, worth fixing
if you're running multiple companies and want each to see its own
invoice sequence starting from 1.

## Stage 14: Hotel Room Capacity → Automatic Room Count

Each hotel now has a **room capacity** (max adults + max children per
room), set on the Hotels page. Booking cost calculation now works out
how many rooms a party actually needs from this capacity, instead of
assuming one room regardless of group size.

**The rule:** rooms needed = whichever is larger — rooms required to fit
all the adults, or rooms required to fit all the children (a room holds
its full adult AND child capacity at once, so the binding constraint is
whichever headcount needs more rooms, not the sum of both).

Verified against a real database with the exact scenario from the
request: a hotel with 2-adults-per-room capacity and a booking of 4
adults correctly calculates 2 rooms, and the nightly rate is multiplied
by both nights and rooms (2 nights × 2 rooms × ₹3,000 = ₹12,000 was
confirmed to land exactly as calculated in the actual database, not just
reviewed by eye).

This affects three places, all automatically: the live cost preview and
itinerary preview when creating a booking (shows "X rooms" per hotel
day), the final booking total, and the vendor due generated for that
hotel stay — `booking_hotel_stays` now has a `rooms` column recording how
many rooms were counted, alongside nights and rate, for full transparency
on the Vendor Payments page.

### Database migration for this stage

Run `database/migration_hotel_room_capacity.sql` in phpMyAdmin. Existing
hotels are backfilled with a default of 2 adults / 1 child per room —
edit each hotel afterward if its real capacity is different. Fresh
installs: `schema.sql` already includes this.

### Bonus fix while in this area

`public/hotels.php` was one of the files still missing `company_id`
scoping from the earlier multi-tenant conversion — since this stage
required rewriting that file anyway, it's now fully company-scoped too.

## Stage 15: Webhook Debug Log

A new diagnostic tool for exactly the "is my WhatsApp message even
reaching the system?" question. Every request that hits
`public/webhook.php` — valid or not, matched to a company or not — is
now logged to a new `webhook_debug_log` table, viewable at
**public/webhook_debug.php** (admin login required).

This separates two previously-invisible failure points:
- **No row appears at all** after sending a test WhatsApp message → the
  message never reached your server. The problem is in Twilio Console's
  webhook URL setting, not the CRM.
- **A row appears with "No company matched"** → Twilio is reaching your
  server correctly, but the `To` number in that row doesn't match what's
  saved in Settings → WhatsApp/Twilio for any company. The row shows you
  the exact raw value Twilio sent, so you can compare it directly.
- **A row appears with "Lead created/updated"** → it worked; check Leads.

Verified end-to-end against a real database: three scenarios (invalid
request, wrong/unconfigured number, and a correctly-matched number) all
logged with the right outcome, and the successful case correctly created
both the lead and its first message.

### Database migration for this stage

Run `database/migration_webhook_debug_log.sql` in phpMyAdmin — adds one
new table, nothing else changes. Fresh installs: `schema.sql` already
includes it.

### A note on this log growing over time

This table isn't automatically pruned. Use the "Clear Log" button on the
debug page periodically once you've confirmed things are working, or
it'll accumulate one row per incoming message indefinitely.

## Stage 16: Simplified Webhook Logic (No Number-Matching Needed for a Single Company)

The phone-number-matching step in the webhook was removed for the common
case — if there is only **one active company** in the system, every
incoming WhatsApp message goes straight to it, with no matching required
at all. This eliminates the exact failure mode that was blocking leads:
a mismatch between the number saved in Settings and what Twilio actually
sends no longer matters, because that comparison is skipped entirely
when there's just one company.

Matching by number only kicks back in automatically once a **second**
company is added to the system — at that point there's no way around
needing to know which company a message belongs to, so it falls back to
comparing the incoming number against each company's saved WhatsApp
number, same as before.

The actual lead-creation logic is unchanged, since it was already
correct: a new phone number creates a new lead (name, phone, and the
message); a phone number that's messaged before just appends the new
message to that same lead's thread, each with its own timestamp — this
was verified against a real database for all three cases (new number →
new lead, same number twice → one lead with two messages in order,
different number → a second separate lead), including with the
WhatsApp number setting left completely empty to simulate the exact
mismatch that was causing problems.

## Stage 17: Meta WhatsApp Cloud API (Replaces Twilio)

WhatsApp messaging now goes directly through Meta's own Cloud API — no
Twilio or other reseller in between. This is a genuinely different
integration, not just a config change: JSON instead of form-encoded
requests, a completely different webhook payload shape, and a
one-time verification handshake step Twilio never required.

### What changed

- **New client:** `includes/meta_whatsapp_client.php` replaces
  `includes/twilio_client.php` as the active provider (the old Twilio
  file is left in the project, unused, in case you ever want to
  reference it or switch back — nothing was deleted).
- **Settings → WhatsApp / Meta Cloud API** replaces the Twilio panel:
  Access Token (use a permanent System User token, not the 24-hour
  temporary one), Phone Number ID, WhatsApp Business Account ID
  (optional), App Secret, and Webhook Verify Token (a string you make up).
- **`public/webhook.php`** was rewritten to handle both of Meta's
  webhook phases: the one-time GET verification handshake (must echo
  back the raw `hub.challenge` value — not JSON — which is the single
  most common reason this fails for people setting it up themselves),
  and the actual POST message deliveries, which arrive as deeply nested
  JSON rather than Twilio's flat form fields.
- **`config/templates.php`** now stores each template's exact **name**
  and **language code** (e.g. `en_US`), matching what you'll see in Meta's
  Message Templates manager — Twilio's ContentSid system doesn't apply
  here.
- Same single-company simplification as before carries over: with only
  one active company, every incoming message is accepted with no
  phone-number-ID matching at all; matching only kicks in once a second
  company exists.

### What was verified (not just written)

- The verification handshake: confirmed a correct token produces the
  exact raw challenge echo required, and an incorrect token is properly
  rejected with 403.
- The full message-delivery flow: ran a realistic Meta webhook JSON
  payload (matching Meta's actual documented structure) through the real
  code and confirmed the lead was created with the correct name and
  phone number pulled from the right nested fields, the message text was
  saved correctly, and Meta's `wamid.` message ID was stored.

### Setting this up

1. Create a Meta App at developers.facebook.com, add the WhatsApp product
2. Generate a **permanent** access token via a System User (Business
   Settings → System Users) — not the default 24-hour token
3. Note your Phone Number ID from the WhatsApp → API Setup page
4. Fill all of this into Settings → WhatsApp / Meta Cloud API, **and
   save it**, before doing step 5
5. In the Meta App Dashboard → WhatsApp → Configuration, set the Callback
   URL to your webhook.php URL and the Verify Token to the same value
   you saved in step 4, then click "Verify and Save"
6. Click "Manage" next to Webhook fields and subscribe to **messages**
7. Send yourself a test WhatsApp message and check Leads, or
   `public/webhook_debug.php` if it doesn't show up

### Database migration for this stage

Run `database/migration_meta_whatsapp.sql` in phpMyAdmin — seeds the new
Meta settings keys for every existing company (harmless if run more than
once). Fresh installs: `schema.sql` already includes it.

## Stage 18: Tour Marketplace Mobile App (React PWA)

A consumer-facing mobile app where end customers search tour packages
across **every opted-in tour agent** on the platform, view day-by-day
itineraries calculated for their chosen dates, and either message the
agent directly on WhatsApp or send a "Book Request" that lands in that
agent's CRM. Built as an installable Progressive Web App (PWA) — see the
note on native apps below for why.

### ⚠️ On "iOS and Android app"

This was built as a real, working, installable web app rather than
native iOS/Android binaries, because producing actual App Store/Play
Store-ready apps requires Xcode on macOS, an Apple Developer account,
Android Studio, code signing, and app store review — infrastructure
outside what's available here. A PWA installs to the home screen on
both platforms, runs full-screen with no browser chrome, works offline
for already-visited content, and is genuinely testable today. If you
later want a true native app, a developer could wrap this same backend
API with React Native or Flutter — the `app-api/` layer underneath
doesn't change either way.

### Architecture

- **`app-api/`** — a PHP/JSON API layer, separate from both the CRM and
  Super Admin, with its own session type. This is the **one place in the
  entire system that deliberately reads across company boundaries** —
  but strictly limited to fields a company has explicitly published
  (package name, photo, itinerary, public price), never customer,
  booking, or financial data. Every other page in the CRM remains
  strictly isolated per company, as before.
- **`app-pwa/`** — a real Vite + React + Tailwind project (not a
  template or hand-written HTML). Run `npm run build` inside it to
  produce the deployable `dist/` folder.
- **New CRM pages/fields:** Settings → Marketplace Listing (the agent's
  opt-in switch), Packages → per-package public listing toggle + fixed
  per-head price + cover photo, and a new **Booking Requests** page
  (sidebar) where incoming app requests appear with status "open" and
  can be moved through Contacted → Converted/Closed.
- **New Super Admin control:** each company's page now has a
  **Marketplace Ranking** panel — Tier (Standard/Featured/Premium) and a
  numeric Rank Order — which together control search result ordering
  app-wide. This is independent of the company's own opt-in choice.

### What was verified against real data (not just written)

- The OTP login system: correct codes accepted, reused codes rejected,
  wrong codes rejected, brute-force lockout after 5 wrong attempts,
  expired codes rejected — all 5 tested against a live database.
- **The privacy-critical opt-in enforcement**: seeded one company that
  opted in (with a public package) and one that did NOT opt in (despite
  having a package individually marked "public"), ran the actual search
  query, and confirmed only the opted-in company's package appeared —
  proving a company's pricing/packages genuinely stay hidden unless they
  choose otherwise.
- The Book Request flow: confirmed a request lands with status exactly
  `open`, correctly linked to the right company, package, and app user.
- **The React app's production build actually compiles** — 1855 modules,
  zero errors, valid installable PWA manifest and service worker
  generated. Confirmed by running the real build, twice.

### Deployment steps

1. **Database:** run `database/migration_marketplace.sql` in phpMyAdmin
   (adds `app_users`, `app_user_otps`, `booking_requests` tables, plus
   marketplace fields on `companies` and `packages`). Fresh installs:
   already in `schema.sql`.

2. **Backend:** upload the `app-api/` folder alongside your existing
   `public/` and `super-admin/` folders (same server, same database
   config it already reads from `config/database.php`).

3. **Email OTPs:** the login system emails codes using PHP's built-in
   `mail()` function, which works out of the box on most cPanel/shared
   hosting. If codes aren't arriving reliably (landing in spam or not
   sending), that's the one thing that would need to switch to an
   SMTP-based sender — let me know if you hit this.

4. **Frontend build:**
   ```
   cd app-pwa
   npm install
   npm run build
   ```
   This produces `app-pwa/dist/` — upload the **contents** of that
   folder to wherever you want the app to live (e.g.
   `public_html/app/`). The app calls `/app-api/...` relative to its own
   location, so if you deploy the app somewhere other than the same
   folder level as `app-api/`, update `API_BASE` in
   `app-pwa/src/lib/api.js` and rebuild.

5. **Company setup (per agent):** each tour agent goes to their own
   Settings → Marketplace Listing and opts in, then on the Packages page
   marks specific packages "Public" with a per-head price and cover
   photo.

6. **Super Admin:** set each opted-in company's Tier and Rank Order
   under that company's page in the Super Admin panel to control search
   ordering.

7. **Customers:** visit the deployed app URL on a phone, tap "Add to
   Home Screen" (Safari) or accept the install prompt (Chrome/Android)
   to get the app-like icon and full-screen experience.

### What's NOT included in this stage

- Push notifications (e.g. notifying a customer when their Book Request
  status changes) — the app currently requires opening it to see status
  updates on the My Requests page.
- Payment collection through the app — Book Request is intentionally a
  lightweight lead-style handoff to the agent, not a checkout flow,
  matching how the rest of this platform is WhatsApp/contact-driven
  rather than self-serve payment.
- Photo galleries beyond one cover image per package, and filtering by
  destination/region (only keyword search on package name is built).

---

## Stage 19: Stability fixes + rename to "Assist CRM 4 Travellers"

**Blank pages fixed**
- *Transport Agents, Vehicles, Drivers, Vendor Payments, Payments, Booking Itinerary* — inserts were missing `company_id`
  (the multi-tenant column), so saving crashed with a white page. All now save with the logged-in company and every
  lookup on those pages is company-scoped.
- *Booking Itinerary → "Copy template"* queried a column that no longer exists; it now copies from an Itinerary Template.
- *Packages / Settings / Booking Requests* now work even when the Marketplace database update has not been applied. They show a notice
  instead of crashing.
- **New global error screen** (`includes/error_handler.php`): any PHP/database error now shows a readable message with a
  reference code (admins also see the technical detail) and is logged to `storage/error.log` — no more silent white pages.

**New: `public/db_update.php`** (admin only) — one-click, safe, repeatable. Adds only the missing Marketplace
tables/columns. Open it once after uploading this version: `https://yourdomain/…/public/db_update.php`

**Security hardening** — bookings, bills, statements, itineraries, roles and package lookups now also check
`company_id`, so one company can never open another company's records by changing an ID in the URL.

**Rename** — product name is now *Assist CRM 4 Travellers* (page titles, README, manuals). Your own business name
(Settings → Company Name, invoices via `config/business.php`) is unchanged.

**Email (OTP codes):** now sent over authenticated SMTP. Fill in `config/mail.php` (mailbox created in your hosting
panel, e.g. no-reply@yourdomain.com), then open `public/mail_test.php` as admin to send a test and see any error.
Failures are logged to `storage/mail.log`, and the app now tells the user if a code couldn't be sent.
