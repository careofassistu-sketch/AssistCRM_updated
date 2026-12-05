# Hostinger Deployment & Database Setup Guide — Assist CRM 4 Travellers

Complete step-by-step guide to deploying **Assist CRM 4 Travellers** (React + Vite + Express Node.js) and setting up its **MySQL / MariaDB** database on **Hostinger** (both **hPanel Node.js Hosting** and **Hostinger KVM VPS**).

---

## 1. Architecture & Requirements

| Component | Requirement |
| :--- | :--- |
| **Runtime** | Node.js **22.x LTS** (`npm` 10+) |
| **Web Server / Backend** | Express (`server.ts` via `tsx`, or launcher `server.js`) |
| **Frontend Build** | Vite production bundle (`dist/` built via `npm run build`) |
| **Database** | MySQL **8.0+** or MariaDB **10.6+** (`InnoDB`, `utf8mb4`) |
| **AI Package Generator** | `GEMINI_API_KEY` (recommended) and/or valid `OPENAI_API_KEY` |
| **SSL / Domain** | HTTPS enabled via Hostinger SSL / Let's Encrypt |

---

## 2. Step 1 — Export Your App Package & Database Backup

Before deploying, download both files from your running **Super Admin** portal (`/super-admin`):

1. **Application Code Bundle:** Click **Download Server Package (.zip)** (`assist-crm-4-travellers-server-package.zip`).
   - Contains `src/`, `dist/`, `server.ts`, `server.js`, `package.json`, `ecosystem.config.cjs`, `nginx.conf.example`, `database/schema.sql`, `.env.example`, and this guide.
2. **Live Database Backup (SQL):** In **Database Backup & Restore**, click **Download MySQL (.sql)** (`assist-crm-full-backup-YYYY-MM-DD.sql`).
   - Includes `CREATE TABLE IF NOT EXISTS` for all **22 multi-tenant tables** plus your live companies, staff, leads, customers, packages, itineraries, bookings, invoices, and payments.
   - *For a blank/empty database instead, use `database/schema.sql` included inside the `.zip`.*

---

## 3. Step 2 — Create & Import the MySQL Database on Hostinger

### Option A: Hostinger hPanel (Web / Cloud / Node.js Hosting)

1. Log in to **Hostinger hPanel** → open **Websites → Manage** for your domain.
2. Go to **Databases → Management** in the left sidebar.
3. Under **Create a New MySQL Database and Database User**, fill in:
   - **MySQL Database Name** (e.g. `u123456789_assistcrm`)
   - **MySQL Username** (e.g. `u123456789_crmuser`)
   - **Password** (generate a strong 16+ character password and save it securely)
4. Click **Create**.
5. Record the 4 connection details shown in hPanel:
   - **Host:** `localhost` or `127.0.0.1` (use the exact MySQL Hostname shown in hPanel)
   - **Port:** `3306`
   - **Database Name:** `u123456789_assistcrm`
   - **Username & Password:** the credentials you created
6. Click **Enter phpMyAdmin** next to your new database:
   - Click your database name in the left sidebar.
   - Open the **Import** tab at the top.
   - Click **Choose File** and select `assist-crm-full-backup-YYYY-MM-DD.sql` (or `database/schema.sql`).
   - Leave format as **SQL** and click **Import / Go**.
7. Confirm that all **22 tables** appear (`companies`, `roles`, `employees`, `customers`, `leads`, `whatsapp_messages`, `hotels`, `transport_agents`, `vehicles`, `tour_packages`, `itinerary_templates`, `itinerary_days`, `bookings`, `booking_hotel_stays`, `booking_vehicle_assignments`, `booking_extra_charges`, `bills`, `bill_line_items`, `emi_installments`, `customer_payments`, `vendor_payment_dues`, `vendor_payment_logs`, `booking_requests`, `webhook_logs`).

---

### Option B: Hostinger KVM VPS (Ubuntu / Debian via SSH)

1. Connect to your VPS via SSH:
   ```bash
   ssh root@YOUR_VPS_IP
   ```
2. Install MariaDB / MySQL Server (if not installed yet):
   ```bash
   sudo apt update
   sudo apt install -y mariadb-server
   sudo systemctl enable --now mariadb
   sudo mysql_secure_installation
   ```
3. Create the database and dedicated least-privilege user:
   ```bash
   sudo mysql -e "
   CREATE DATABASE assist_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'assist_crm_user'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_STRONG_PASSWORD';
   GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX ON assist_crm.* TO 'assist_crm_user'@'127.0.0.1';
   FLUSH PRIVILEGES;
   "
   ```
4. Import your SQL backup (or empty schema):
   ```bash
   mysql -h 127.0.0.1 -u assist_crm_user -p assist_crm < /var/www/assist-crm/database/schema.sql
   # Or import your full live backup:
   # mysql -h 127.0.0.1 -u assist_crm_user -p assist_crm < assist-crm-full-backup-YYYY-MM-DD.sql
   ```
5. Verify tables were created:
   ```bash
   mysql -h 127.0.0.1 -u assist_crm_user -p -e "USE assist_crm; SHOW TABLES;"
   ```

---

## 4. Step 3 — Configure Environment Variables (`.env`)

Create a `.env` file in your application root (or enter these in **Hostinger hPanel → Node.js → Environment Variables**):

```env
NODE_ENV=production
PORT=3000
APP_URL="https://crm.yourdomain.com"

# 1. Strong random session token signing secret (generate via: openssl rand -hex 32)
SESSION_SECRET="REPLACE_WITH_64_CHAR_RANDOM_HEX"

# 2. Super Admin Login (/super-admin/login)
SUPER_ADMIN_EMAIL="superadmin@yourdomain.com"
SUPER_ADMIN_PASSWORD="REPLACE_WITH_STRONG_ADMIN_PASSWORD"

# 3. Optional default agency password (leave empty so each company admin sets their own)
AGENCY_DEFAULT_PASSWORD=""

# 4. AI Package Generator (Gemini is recommended; OpenAI falls back to Gemini if set)
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
OPENAI_API_KEY=""
OPENAI_MODEL="gpt-4o-mini"

# 5. Hostinger MySQL Database Credentials
DB_HOST="127.0.0.1"
DB_PORT="3306"
DB_NAME="u123456789_assistcrm"
DB_USER="u123456789_crmuser"
DB_PASSWORD="REPLACE_WITH_STRONG_DB_PASSWORD"
```

**Security Rules:**
- Restrict `.env` permissions on VPS: `chmod 600 .env`
- Never upload `.env` into `public_html` or commit it to Git.
- Never place `data/auth-store.json` inside `public/` or `dist/`.

---

## 5. Step 4 — Deploy the Application on Hostinger

### Path A: Hostinger hPanel (Managed Node.js Web App)

1. In **hPanel → Websites → Manage**, open **Advanced → Node.js** (or **Deploy Node.js Web App**).
2. Upload & extract `assist-crm-4-travellers-server-package.zip` into your Node.js app root directory (or connect your Git repository).
3. Configure the Node.js App settings:
   - **Node.js Version:** `22.x`
   - **Build Command:** `npm install && npm run build` (builds both React `dist/` and compiled backend `dist-server/server.mjs`)
   - **Start Command / Startup File:** `server.js` (or `npm start`, which runs `node server.js` directly — no `npx` or `tsx` required at runtime)
     - *Note:* `server.js` imports `./dist-server/server.mjs` directly inside the active Node.js process, automatically sets `NODE_ENV=production`, listens on `process.env.PORT`, and binds to `0.0.0.0`.
4. Add the environment variables from **Step 3** in the hPanel **Environment Variables** panel (keep `NODE_ENV=production`).
   - *Important:* On Hostinger shared/cloud Node.js hosting, let Hostinger inject `PORT` automatically if it provides one; otherwise set `PORT=3000`.
5. Click **Deploy / Restart Application**.
6. Wait for the build to finish and test `https://crm.yourdomain.com/api/health`.

---

### Path B: Hostinger KVM VPS (Ubuntu 22.04 / 24.04 + PM2 + Nginx + SSL)

1. **Install Node.js 22 LTS, PM2, and Nginx:**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs nginx unzip certbot python3-certbot-nginx
   sudo npm install -g pm2
   node -v   # Should print v22.x.x
   ```
2. **Upload & extract the server package:**
   ```bash
   sudo mkdir -p /var/www/assist-crm
   sudo chown -R $USER:$USER /var/www/assist-crm
   unzip assist-crm-4-travellers-server-package.zip -d /var/www/assist-crm
   cd /var/www/assist-crm
   ```
3. **Create `.env`** (from Step 3):
   ```bash
   cp .env.example .env
   nano .env
   chmod 600 .env
   ```
4. **Install dependencies & build the frontend:**
   ```bash
   npm install
   npm run build
   ```
5. **Start the server with PM2 (auto-restarts on crash & server reboot):**
   ```bash
   pm2 start ecosystem.config.cjs
   pm2 save
   pm2 startup
   ```
   Verify locally:
   ```bash
   curl http://127.0.0.1:3000/api/health
   # Expected: {"ok":true,"mode":"production"}
   ```
6. **Configure Nginx Reverse Proxy:**
   ```bash
   sudo cp nginx.conf.example /etc/nginx/sites-available/assist-crm
   sudo nano /etc/nginx/sites-available/assist-crm
   # Replace crm.yourdomain.com with your actual domain
   sudo ln -s /etc/nginx/sites-available/assist-crm /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```
7. **Enable Free HTTPS (Let's Encrypt SSL):**
   ```bash
   sudo certbot --nginx -d crm.yourdomain.com
   ```
   Confirm auto-renewal:
   ```bash
   sudo certbot renew --dry-run
   ```

---

## 6. Step 5 — Post-Deployment Verification Checklist

Open your live domain (`https://crm.yourdomain.com`) and verify each item:

1. **Health Endpoint:** Visit `https://crm.yourdomain.com/api/health` → must return `{"ok":true,"mode":"production"}`.
2. **Super Admin Login:** Visit `https://crm.yourdomain.com/super-admin/login` and sign in with `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`.
3. **Provision or Verify a Tenant Company:**
   - Create a company (or click **Set Password** on an existing company row).
   - Copy its **Login URL** (`/login?company=<id>`) and **Client Enquiry URL** (`/enquiry?company=<id>`).
4. **Agency Staff Login:** Open `/login?company=<id>` in a fresh private/incognito window and sign in — verify it opens only that agency's workspace.
5. **Client Enquiry Routing:** Open `/enquiry?company=<id>`, submit a test enquiry, and verify it lands in that agency's **Leads Inbox**.
6. **AI Package Generator:** Inside **Tour Packages → New Package**, run **Generate with AI** to confirm your server `GEMINI_API_KEY` (or `OPENAI_API_KEY`) responds cleanly.
7. **Public Marketplace:** Visit `https://crm.yourdomain.com/marketplace` and confirm opted-in public packages display.

---

## 7. Data Persistence & Backup Operations

- **Server Auth Persistence:** Tenant portal records and salted `scrypt` password hashes persist automatically on the server in `data/auth-store.json` (permissions `0600`), surviving server restarts.
- **CRM Operational Data & MySQL Backups:**
  - In the standalone bundle, the CRM frontend caches operational records in browser storage (`localStorage`) while `database/schema.sql` and one-click `.sql` / `.json` exports in `/super-admin` and `/crm/settings` keep your MySQL database in sync for archival and migration.
  - **Recommended Backup Schedule:** Download a weekly `.sql` + `.json` backup from `/super-admin` (or schedule `mysqldump` on VPS via cron) and back up `/var/www/assist-crm/data/auth-store.json`.
  - *Note:* If you want live multi-device MySQL read/write queries wired directly into `server.ts` via `mysql2`, enable the `mysql2` database adapter against the `DB_*` variables configured in Step 3.

---

## 8. Troubleshooting on Hostinger

| Issue | Likely Cause | Fix |
| :--- | :--- | :--- |
| **502 Bad Gateway / App not starting** | Node process crashed or wrong startup file | Run `pm2 logs assist-crm-4-travellers` (VPS) or check hPanel Node.js logs. Ensure `npm install && npm run build` ran and Node version is `22.x`. |
| **`tsx: not found`** | `devDependencies` skipped during install | Run `npm install --include=dev` (or move `tsx` to `dependencies` in `package.json`). |
| **AI Package Generator error** | Expired `OPENAI_API_KEY` or missing `GEMINI_API_KEY` | Set a valid `GEMINI_API_KEY` in `.env` (leave expired `OPENAI_API_KEY` blank) and restart the app. |
| **504 Gateway Timeout on AI requests** | Proxy timeout too low | Ensure Nginx has `proxy_read_timeout 90s;` (already set in `nginx.conf.example`). |
| **Agency login says "Invalid credentials"** | Company admin password not yet synced to server | Sign in to `/super-admin`, click **Set Password** next to that company, and save a 6+ character password. |
| **MySQL import error in phpMyAdmin** | Wrong charset or SQL file size | Ensure database collation is `utf8mb4_unicode_ci`. For large `.sql` files (>10 MB), import via SSH `mysql` CLI instead of phpMyAdmin. |
