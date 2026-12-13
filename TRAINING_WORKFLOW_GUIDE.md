# Assist CRM 4 Travellers — Module-Wise Workflow & Training Manual

> **Purpose:** Complete operational handbook and training blueprint for onboarding **Super Admins**, **Agency Admins**, **Sales Executives**, **Operations Staff**, and **Accounts Managers** onto **Assist CRM 4 Travellers**. Each module includes its objective, portal URL, required permissions, step-by-step workflow, business rules/formulas, and a hands-on training exercise.

---

## 1. End-to-End Business Lifecycle

```text
[1. Platform Setup]     Super Admin provisions Agency -> Issues /login?company=ID & /enquiry?company=ID
         │
         ▼
[2. Catalog Setup]      Agency Admin configures Company Profile -> Hotels -> Transport & Vehicles -> Tour Packages (Manual or AI)
         │
         ▼
[3. Lead Capture]       Traveler submits via:
                        • Website Enquiry Form (/enquiry?company=ID)
                        • Public Tour Marketplace (/marketplace -> Booking Requests)
                        • WhatsApp Cloud API Webhook
                        • Manual Lead Entry (/crm/leads)
         │
         ▼
[4. Sales & Quoting]    Sales Executive chats via WhatsApp Inbox -> Shares Tour Packages -> Updates Lead Status (New -> Contacted -> Quoted -> Converted)
         │
         ▼
[5. Operations]         Operations creates Customer -> Creates Booking from Package & Itinerary Template
                        (Auto-calculates Rooms, Hotel Stays, Vehicle Days, Total Amount & Vendor Dues)
         │
         ▼
[6. Billing & EMI]      Accounts generates Invoice -> Applies Discount & Full/EMI Schedule -> Shares Invoice on WhatsApp -> Logs Customer Payments
         │
         ▼
[7. Settlement & P&L]   Accounts pays Hotels & Transport Vendors (/crm/vendor-payments) -> Reviews Revenue, Receivables & Net Profit (/crm/reports)
```

---

## 2. User Roles & Permission Matrix (Training Tracks)

Each agency operates in a strictly isolated tenant workspace (`company_id`). Staff only see their own company's data and only the sidebar modules permitted by their assigned role.

| Permission Key | Module Unlocked | Agency Admin | Sales Executive | Operations | Accounts Manager |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `leads.view` | Leads Inbox & Booking Requests | Yes | Yes | Optional | — |
| `leads.manage` | Create/Edit Leads & Send WhatsApp | Yes | Yes | — | — |
| `customers.manage` | Customers Directory | Yes | Yes | Yes | Optional |
| `bookings.manage` | Bookings & Itineraries | Yes | Optional | Yes | — |
| `billing.manage` | Billing, Discounts, EMI & Collections | Yes | — | — | Yes |
| `vendors.manage` | Vendor Dues & Payouts | Yes | — | Optional | Yes |
| `packages.manage` | Tour Packages, Templates & AI Drafts | Yes | Optional | Yes | — |
| `hotels.manage` | Hotels & Room Pricing | Yes | — | Yes | — |
| `transport.manage` | Transport Agents & Fleet Vehicles | Yes | — | Yes | — |
| `reports.view` | Financial Reports & P&L | Yes | — | — | Yes |
| `employees.manage` | Add/Edit/Deactivate Staff | Yes | — | — | — |
| `roles.manage` | Create/Edit Custom Roles | Yes | — | — | — |
| `settings.manage` | Company Profile, URLs, WhatsApp, Backups | Yes | — | — | — |

---

## 3. Portal 1 — Platform Administration (Super Admin)

### Module 1: Super Admin Console
- **URL:** `/super-admin/login` → `/super-admin`
- **Target Trainees:** Platform Owner / System Administrator
- **Isolation Rule:** Super Admin login is completely separate from agency logins. Agencies never see Super Admin controls or other companies.

#### Step-by-Step Workflow
1. **First-Time Login / Sign In:**
   - Open `/super-admin/login`.
   - If `SUPER_ADMIN_PASSWORD` is configured on the server, sign in with your email and password. Otherwise, complete the one-time setup form to create and lock the Super Admin account.
2. **Provision a New Travel Agency (Tenant):**
   - Click **Provision New Company**.
   - Enter **Agency Name**, **Initial Admin Email**, **Initial Password** (optional, min 6 characters), **Phone**, **WhatsApp Digits** (with country code, e.g., `9198...`), **Address**, **Marketplace Tier** (`standard`, `featured`, `premium`), **Rank Order**, and **Opt into Public Marketplace**.
   - Click **Provision Company**.
   - The system automatically creates the company, a default **Agency Admin** role (with all 13 permissions), and the initial admin employee account.
3. **Share Dedicated Company URLs:**
   - Copy the **Agent Login URL** (`/login?company=<id>`) and send it to the agency admin.
   - Copy the **Client Website Enquiry Form URL** (`/enquiry?company=<id>`) for the agency's website or social bio.
4. **Manage Passwords & Account Status:**
   - Click **Set Password** on any company row to issue or reset the agency admin's login password.
   - Toggle **Marketplace Opt-In**, change **Marketplace Tier** (`Premium` > `Featured` > `Standard`), adjust **Rank Order** (lower number ranks higher), or click **Suspend Tenant** / **Reactivate Tenant**.
5. **Database Backup, Restore & Deployment Export:**
   - Click **Download MySQL (.sql)** for a full multi-tenant SQL backup (22 tables, ready for Hostinger phpMyAdmin).
   - Click **Download JSON** for a portable snapshot, or **Restore JSON** to load a previous snapshot.
   - Click **Download Server Package (.zip)** to export the self-hostable deployment archive.

#### Trainer Exercise
> Create a test agency named *"Summit Voyages"* with tier `Featured` and rank `2`, set its admin password, copy its `/login?company=<id>` link, and verify it opens branded exclusively for *Summit Voyages*.

---

## 4. Portal 2 — Agency Access, Team & Configuration

### Module 2: Agency Staff Login & Account Activation
- **URL:** `/login?company=<id>` (or `/company/<id>/login`)
- **Target Trainees:** All Agency Staff

#### Step-by-Step Workflow
1. Open the company-specific Login URL shared by your Super Admin or Agency Admin.
2. Verify your company name and Company ID appear on the login screen.
3. Enter your **Work Email** and **Password**, then click **Sign In** (use the eye icon to verify typing if needed).
4. **First-Time Activation (if no password was pre-set):**
   - Enter your desired password (minimum 6 characters) and click **Sign In**.
   - When prompted for **First-time sign-in**, confirm the same password in the **Confirm Password** box and click **Set Password & Sign In**.
5. Upon sign-in, you are routed automatically to the first workspace module allowed by your role (typically `/crm/leads` for Sales or `/crm/billing` for Accounts).

---

### Module 3: Team & Custom Roles
- **URL:** `/crm/team`
- **Required Permissions:** `employees.manage`, `roles.manage`
- **Target Trainees:** Agency Admin

#### Step-by-Step Workflow
1. **Create Custom Roles (Roles Tab):**
   - Click **Add Role**, enter a **Role Name** (e.g., *Senior Travel Consultant*, *Operations Desk*, *Accounts Executive*) and description.
   - Tick the exact permissions this role should access from the Sales, Operations, Catalog, Finance, and Administration groups, then save.
   - *Rule:* System admin roles (`isSystem`) and roles currently assigned to active employees cannot be deleted until staff are reassigned.
2. **Add & Manage Employees (Employees Tab):**
   - Click **Add Employee**, enter **Full Name**, **Work Email**, **Phone**, assign a **Role**, and optionally set an initial **Login Password** (min 6 characters).
   - Click **Save** — the staff login is synced immediately to the server for this company.
   - To revoke access without losing historical records, click **Deactivate** (you cannot deactivate your own active account).

#### Trainer Exercise
> Create a *"Junior Sales"* role with only `leads.view`, `leads.manage`, and `customers.manage`. Add an employee under this role, log in as them in an incognito tab, and verify Finance and Admin menus are hidden.

---

### Module 4: Settings, Private URLs, WhatsApp API & Company Backups
- **URL:** `/crm/settings`
- **Required Permission:** `settings.manage`
- **Target Trainees:** Agency Admin

#### Step-by-Step Workflow (4 Tabs)
1. **Company & Marketplace Tab:**
   - Update official **Company Name**, **Email**, **Primary Phone**, **WhatsApp Number** (country code + digits), **Office Address**, and **GSTIN** (printed on invoices).
   - Toggle **List Public Tour Packages on the Tour Marketplace App** (master switch for marketplace visibility).
   - Copy your **Dedicated Staff Login URL**, **Client Website Enquiry Form URL**, or the **Website / WordPress `<iframe>` Embed Snippet**.
   - Use **Company Database Backup** to download strictly your company's `.sql` or `.json` records (zero other companies included).
2. **Itinerary Defaults Tab:**
   - Configure default **Inclusions**, **Exclusions**, **Terms & Conditions**, and **Payment Policy**. These auto-fill whenever staff create a new Tour Package.
3. **Meta WhatsApp API Tab:**
   - Enter your Meta **Phone Number ID**, **WhatsApp Business Account ID**, **Webhook Verify Token**, and **Callback Webhook URL**. (Access tokens stay server-side and appear masked.)
4. **Webhook Debug Log Tab:**
   - Use **Test Inbound Meta Webhook** to simulate an incoming WhatsApp customer message (auto-creates a new lead or appends to an existing lead with matching phone number).
   - Inspect incoming JSON delivery payloads in the **Inbound Meta Webhook Delivery Log**.

---

## 5. Portal 3 — Tour Catalog Setup (Prerequisites Before Booking)

> **Training Best Practice:** Always train staff to populate **Hotels** and **Transport/Vehicles** *before* building **Tour Packages**, so itinerary days can link directly to live room and vehicle rates.

### Module 5: Hotels & Homestays
- **URL:** `/crm/hotels`
- **Required Permission:** `hotels.manage`
- **Target Trainees:** Agency Admin, Operations Staff

#### Step-by-Step Workflow
1. Click **Add Hotel**.
2. Fill in **Hotel Name**, **Location/City**, **Room Type** (e.g., *Deluxe Mountain View*), and **Contact Phone**.
3. Set dual pricing:
   - **Vendor Price / Night (INR):** Your B2B net cost paid to the hotel (used for vendor cost tracking).
   - **Customer Price / Night (INR):** Selling rate per room per night (used in booking auto-calculations).
4. Set room occupancy limits: **Max Adults / Room** and **Max Children / Room** (directly drives automatic room-count calculations in Bookings).
5. Save the hotel. Use the **Active / Inactive** toggle to retire seasonal properties without deleting past booking records.

---

### Module 6: Transport Agents & Fleet Vehicles
- **URL:** `/crm/transport`
- **Required Permission:** `transport.manage`
- **Target Trainees:** Agency Admin, Operations Staff

#### Step-by-Step Workflow
1. **Add Transport Partner (Agent):**
   - Click **Add Agent**, enter **Partner/Company Name**, **Phone**, **Base City**, and optional **Notes**, then save.
2. **Add Vehicles under an Agent:**
   - Select the agent and click **Add Vehicle**.
   - Enter **Vehicle Type** (e.g., *Innova Crysta*, *Tempo Traveller 12-Seater*), **Vehicle Number**, **Seat Capacity**, **Vendor Price / Day**, and **Customer Price / Day**.
   - Toggle **Active / Inactive** to control availability for itinerary assignments.

---

### Module 7: Tour Packages, Itinerary Templates & AI Package Generator
- **URL:** `/crm/packages`
- **Required Permission:** `packages.manage`
- **Target Trainees:** Agency Admin, Operations Staff, Senior Sales

#### Step-by-Step Workflow
1. **Create a Package (Manual or AI-Assisted):**
   - Click **New Package**.
   - **Option A — AI Package Generator:** Enter a plain-English prompt (e.g., *"6N7D Ladakh Honeymoon Package with Pangong luxury camp and Nubra Valley"*) and click **Generate with AI**. The server drafts the package name, destination, duration, summary, pricing, inclusions, exclusions, terms, payment policy, and day-by-day itinerary using your agency's catalog context. Review and adjust any field before saving.
   - **Option B — Manual Entry:** Fill in **Package Name**, **Destination**, **Duration (Days / Nights)**, **Artwork Theme** (`ladakh`, `kashmir`, `spiti`, `himachal`, `kerala`, `rajasthan`), **Public Adult / Child Prices**, **Summary**, and **Publish to Marketplace (`isPublic`)**.
   - Default Inclusions, Exclusions, Terms, and Payment Policy pre-fill from Company Settings and can be customized per package.
2. **Build Multiple Itinerary Templates (e.g., Budget / Standard / Luxury):**
   - Select the saved package and click **Add Template** (or edit the default template).
   - For each **Day (`Day 1` … `Day N`)**, enter the **Day Title**, **Sightseeing Description**, select the assigned **Hotel** (leave empty on departure day), and select the assigned **Vehicle**.
   - Save the template. Linking hotels and vehicles on each day enables 100% automated pricing when creating bookings.

#### Trainer Exercise
> Generate a 5-day Kashmir family package using **Generate with AI**, save it, assign a catalog Hotel to Days 1–4 and a Vehicle to Days 1–5, and create a second *"Luxury"* template with a higher-tier hotel.

---

## 6. Portal 4 — Daily Sales, Operations & Finance Workflows

### Module 8: Leads & WhatsApp Inbox
- **URL:** `/crm/leads`
- **Required Permissions:** `leads.view`, `leads.manage`
- **Target Trainees:** Sales Executives, Agency Admin

#### Step-by-Step Workflow
1. **Review Incoming Leads:**
   - Filter leads by **Status** (`new`, `contacted`, `quoted`, `converted`, `lost`), **Source** (`whatsapp`, `website`, `marketplace`, `manual`), or search by name/phone/destination.
   - Click **Add Manual Lead** for phone calls or walk-ins (duplicate active phone numbers for the same company are automatically guarded).
2. **Qualify & Update Lead Details:**
   - Select a lead to open the split-pane conversation and detail view.
   - Update **Status**, **Destination**, **Follow-Up Date**, **Assigned Staff**, and internal **Notes**.
3. **Communicate via WhatsApp Inbox:**
   - **Within 24-Hour Meta Session Window** (measured from `lastInboundAt`): Send free-form text replies directly in the chat composer.
   - **Outside 24-Hour Window:** Use **Send Template** to re-engage the traveler with an approved Meta WhatsApp template message.
   - **Share Tour Package:** Click **Share Package**, pick a package & itinerary template, and send a structured itinerary & price quote directly into the thread (automatically updates lead progress).
4. **Handoff to Booking:**
   - Once the traveler confirms, mark the lead **Converted** and proceed to **Customers** / **Bookings**.

---

### Module 9: Marketplace Booking Requests
- **URL:** `/crm/booking-requests`
- **Required Permission:** `leads.view`
- **Target Trainees:** Sales Executives, Agency Admin

#### Step-by-Step Workflow
1. Open **Booking Requests** to view live trip requests submitted by travelers on `/marketplace` for your company's public packages.
2. Inspect traveler contact details, selected **Package & Itinerary Template**, **Start Date**, **Adults / Children**, **Estimated Total**, and special notes.
3. Update request status (`open` → `contacted` → `closed`) or click **Convert to Lead** to automatically create a linked CRM Lead (source: `marketplace`) with the full request summary pre-loaded in the Leads Inbox.

---

### Module 10: Customers Directory
- **URL:** `/crm/customers`
- **Required Permission:** `customers.manage`
- **Target Trainees:** Sales Executives, Operations Staff, Accounts

#### Step-by-Step Workflow
1. Search existing customers by name, phone, email, or reference before creating duplicates.
2. Click **Add Customer** to record **Full Name**, **Primary Phone**, **Alternate Phone**, **Email**, **Address**, **Reference**, and **Notes**.
3. Click any customer to view their **360° History**—linked bookings, total billed amount, payments received, and pending balance.

---

### Module 11: Bookings & Auto-Calculated Itineraries
- **URL:** `/crm/bookings`
- **Required Permission:** `bookings.manage`
- **Target Trainees:** Operations Staff, Agency Admin

#### Step-by-Step Workflow
1. Click **New Booking**.
2. Select the **Customer** (and optional **Lead**), choose a **Tour Package** and **Itinerary Template**, set the **Start Date**, **Adults**, **Children**, and trip **Notes**.
3. Add optional **Extra Charges** (e.g., *Inner Line Permits*, *Rohtang Pass Permit*, *Candlelight Dinner*, *Airport Meet & Greet*).
4. Review the **Live Auto-Calculation Preview**:
   - **End Date:** Automatically calculated from `Start Date + (Total Days - 1)`.
   - **Room Capacity Formula:**
     $$\text{Rooms} = \max\left(1,\ \left\lceil\frac{\text{Adults}}{\text{Max Adults/Room}}\right\rceil,\ \left\lceil\frac{\text{Children}}{\text{Max Children/Room}}\right\rceil\right)$$
   - **Hotel Stays:** Consecutive itinerary days using the same hotel are merged into one stay block: `Nights × Rooms × Customer Rate/Night`.
   - **Vehicle Assignments:** Consecutive days using the same vehicle are merged using inclusive days: `Inclusive Days × Customer Rate/Day`.
   - **Booking Grand Total:** `Hotel Subtotal + Vehicle Subtotal + Extra Charges`.
5. Click **Save Booking**.
   - The system automatically generates a unique **Reference Code** (e.g., `UD-2025-1004`).
   - **Crucial Automation:** Linked **Vendor Payment Dues** for every hotel stay and vehicle assignment are automatically created inside **Vendor Payments** (`/crm/vendor-payments`).
6. Manage booking lifecycle statuses (`confirmed` → `in_progress` → `completed` or `cancelled`) and edit dates, pax counts, or templates anytime (totals recalculate cleanly).

#### Trainer Exercise
> Create a booking for **5 Adults and 2 Children** on a 4-day package where the hotel allows max 2 adults & 1 child per room. Verify the system automatically computes **3 rooms** and creates linked hotel & vehicle entries in Vendor Payments.

---

### Module 12: Billing, Discounts, EMI & Customer Payments
- **URL:** `/crm/billing`
- **Required Permission:** `billing.manage`
- **Target Trainees:** Accounts Manager, Agency Admin

#### Step-by-Step Workflow
1. **Generate Invoice (Bill):**
   - Click **Create Bill** and select a **Booking** (line items pre-populate from the booking's hotel stays, vehicle assignments, and extra charges; you can add/edit/remove line items).
   - **Apply Discount:** Choose `None`, `Percentage (%)` (0–100%), or `Fixed Amount (INR)` to compute the **Final Total**.
   - **Choose Payment Mode:**
     - **Full Payment:** Single balance collection.
     - **EMI Plan:** Enter **Advance Amount**, **Number of Installments** (1–24), **First Due Date**, and **Interval (Months)**. The remaining balance splits evenly across installments, with any rupee remainder absorbed by the final installment.
   - Click **Save Bill** to generate an invoice number (if an advance amount was entered, an initial advance payment receipt is logged automatically).
2. **Share & Print Invoice:**
   - Click **Print / Save PDF** for a clean printable customer invoice showing company GSTIN, itemized breakdown, discounts, EMI schedule, and payment history.
   - Click **Send Invoice on WhatsApp** to log and share the invoice summary directly to the customer's lead thread.
3. **Record Customer Payments:**
   - Select a bill and click **Log Payment**.
   - Enter **Amount**, **Paid On Date**, **Payment Method** (`UPI`, `Bank Transfer`, `Card`, `Cash`), **Transaction Reference**, optional **Linked EMI Installment**, and **Notes**.
   - Installment statuses automatically transition from `pending` → `partial` → `paid`, and total collected vs. pending receivable balances update immediately.

---

### Module 13: Vendor Payments (Payables)
- **URL:** `/crm/vendor-payments`
- **Required Permission:** `vendors.manage`
- **Target Trainees:** Accounts Manager, Operations, Agency Admin

#### Step-by-Step Workflow
1. Review all auto-generated **Hotel** and **Vehicle** dues linked to each booking (showing exact calculation metadata such as `3 nights × 2 rooms × ₹4,500/night`).
2. Click **Add Vendor Due** to record any manual/third-party vendor payable (type: `hotel`, `vehicle`, or `other`—e.g., local guide, rafting operator, permit agent).
3. Filter by status (`Pending`, `Partial`, `Settled`) or vendor type.
4. Click **Log Payout** on any due, enter **Amount Paid**, **Date**, **Method** (`Bank Transfer`, `UPI`, `Cash`, `Cheque`), **UTR / Reference**, and **Notes**.
5. Track exact **Total Owed**, **Total Paid**, and **Remaining Payable** per vendor and per booking.

---

### Module 14: Financial Reports & P&L
- **URL:** `/crm/reports`
- **Required Permission:** `reports.view`
- **Target Trainees:** Agency Admin, Accounts Manager

#### Step-by-Step Workflow
1. Review executive KPI cards:
   - **Total Billed Revenue** (net of discounts)
   - **Total Collected** (customer payments received)
   - **Customer Receivables Pending** (`Total Billed - Total Collected`)
   - **Total Vendor Payables & Paid** (hotels + transport + extras)
   - **Net Profit & Profit Margin (%)**
2. Drill down into booking-wise profitability and destination/package performance to identify high-margin tours and overdue customer or vendor balances.

---

## 7. Portal 5 — Customer-Facing Public Channels

### Module 15: Company Website Enquiry Form
- **URL:** `/enquiry?company=<id>` (or `/enquiry/<id>`)
- **Audience:** Prospective Travelers (no login required)
- **How Staff Use It:**
  1. Copy the company's unique Enquiry URL or HTML `<iframe>` embed code from **Settings → Company & Marketplace** (`/crm/settings`).
  2. Place it on your website's *"Plan Your Trip"* page, Instagram/Facebook bio, or WhatsApp auto-greeting.
  3. When a client fills in **Name**, **Phone**, **Email**, **Destination**, **Travel Dates**, and **Message**, the enquiry is protected by built-in honeypot spam filtering and hourly rate limiting (max 5 submissions/hour) and arrives directly inside **your company's Leads Inbox** (`/crm/leads`) tagged `source: website`.

---

### Module 16: Public Tour Marketplace
- **URL:** `/marketplace`
- **Audience:** Travelers browsing verified local operators
- **Visibility & Ranking Rules (Important for Agency Training):**
  - A tour package appears on `/marketplace` **only if all 3 conditions are true**:
    1. Agency account `status === 'active'` (controlled by Super Admin)
    2. Agency **Marketplace Opt-In** is enabled (`/crm/settings` or `/super-admin`)
    3. Individual package **Public** toggle (`isPublic`) is enabled (`/crm/packages`)
  - Packages are ranked automatically by **Marketplace Tier** (`Premium` > `Featured` > `Standard`), then **Rank Order** ascending.
- **Traveler Flow:**
  1. Browse/search tours by destination or keyword → open a tour package → compare Itinerary Templates (`Budget` / `Standard` / `Luxury`).
  2. Enter travel date and adult/child count to see an instant **Estimated Total**.
  3. Verify traveler identity (email/OTP session) and click **Request Booking** — the request lands instantly in that agency's **Booking Requests** (`/crm/booking-requests`).

---

## 8. Suggested Staff Training Curriculum (4-Session Rollout Plan)

Use this schedule to train a new travel agency team in half a day:

| Session | Duration | Audience | Modules Covered | Practical Deliverable |
| :--- | :---: | :--- | :--- | :--- |
| **Session 1: Admin & Catalog Foundation** | 60 min | Agency Admin & Operations | Modules 2, 3, 4, 5, 6, 7 | Complete company profile, add 2 roles, 2 staff, 2 hotels, 1 transport agent + vehicle, and 1 AI-generated package with linked itinerary days. |
| **Session 2: Lead Capture & WhatsApp Sales** | 45 min | Sales Team | Modules 8, 9, 15, 16 | Submit a test Website Enquiry & Marketplace Request, convert request to lead, send WhatsApp reply & share a tour package quote. |
| **Session 3: Bookings & Operations Desk** | 45 min | Operations & Sales | Modules 10, 11 | Create a Customer, build a multi-room Booking with Extra Charges, verify auto-calculated hotel stays, vehicle days, and generated vendor dues. |
| **Session 4: Billing, EMI, Vendors & P&L** | 45 min | Accounts & Agency Admin | Modules 12, 13, 14 | Generate an EMI Invoice with discount, log an advance + 1st EMI payment, settle 1 hotel vendor due, and review Net Profit in Financial Reports. |

---

## 9. Quick Daily SOP Checklists (For Printed Desk Cards)

### Sales Executive Daily Checklist
- [ ] Check `/crm/booking-requests` every morning and click **Convert to Lead** on all `open` requests.
- [ ] Filter `/crm/leads` by `new` and reply within the 24-hour WhatsApp window (or send a template if >24h).
- [ ] Share at least one structured package quote per qualified enquiry and set a `Follow-Up Date`.
- [ ] Move closed deals to `converted` and confirm customer details are complete.

### Operations Executive Daily Checklist
- [ ] Convert confirmed leads into Bookings (`/crm/bookings`) with accurate adult/child counts and start dates.
- [ ] Verify auto-calculated room counts, hotel check-in/out dates, and vehicle inclusive days.
- [ ] Add all permits/extras before handing off to Accounts for billing.
- [ ] Update active trips to `in_progress` and finished trips to `completed`.

### Accounts Manager Daily Checklist
- [ ] Generate Bills (`/crm/billing`) for every new confirmed booking and share invoices on WhatsApp.
- [ ] Follow up on due EMI installments and log every UPI/Bank/Cash receipt with reference numbers.
- [ ] Reconcile and pay upcoming hotel & transport dues in `/crm/vendor-payments`.
- [ ] Review `/crm/reports` weekly for pending receivables, payables, and trip profit margins.

### Agency Admin Weekly Checklist
- [ ] Review active staff accounts and role permissions in `/crm/team`.
- [ ] Keep hotel rates, vehicle daily rates, and public marketplace packages current.
- [ ] Download a weekly **Company Database Backup** (`.sql` and `.json`) from `/crm/settings`.
