# Self-Hosting & Server Deployment Guide — Assist CRM 4 Travellers

This archive contains the complete, production-ready full-stack **React + Vite + Express (Node.js)** application with:
- **Agency CRM Portal** (`/login` → `/crm`)
- **Isolated Super Admin Portal** (`/super-admin/login` → `/super-admin`)
- **Public Tour Marketplace App** (`/marketplace`)
- **Embeddable Website Enquiry Form** (`/enquiry`)
- **Server-Side AI / GPT Package Generator** (`POST /api/ai/generate-package`)

---

## Prerequisites
- **Node.js 22.x** (LTS recommended) and **npm 10+** — *or* **Docker & Docker Compose**
- An **OpenAI API key** (`OPENAI_API_KEY`) and/or **Google Gemini API key** (`GEMINI_API_KEY`) for AI package creation

---

## Step 1: Configure Environment Variables

Copy `.env.example` to `.env` on your server and set your production credentials:

```bash
cp .env.example .env
nano .env
```

Recommended production `.env`:

```env
NODE_ENV=production
PORT=3000
APP_URL="https://crm.yourdomain.com"

# Strong random secret for signing session tokens (generate with: openssl rand -hex 32)
SESSION_SECRET="replace-with-64-char-random-hex"

# Super Admin credentials (required before making your server public)
SUPER_ADMIN_EMAIL="superadmin@yourdomain.com"
SUPER_ADMIN_PASSWORD="choose-a-strong-password"

# Optional shared initial password for seeded agency staff accounts
# (or leave blank to set passwords individually on first login / via Team & Roles)
AGENCY_DEFAULT_PASSWORD=""

# AI / GPT Package Generator (configure either or both; OpenAI is used first if set)
OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-4o-mini"
GEMINI_API_KEY=""
```

> **Security Note:** Never commit `.env` to Git or place it inside any public web directory.

---

## Option A: Deploy on a VPS (Ubuntu / Debian / AlmaLinux) with PM2 & Nginx

1. Upload and extract the `.zip` archive on your server (e.g. `/var/www/assist-crm`):
   ```bash
   mkdir -p /var/www/assist-crm
   unzip assist-crm-4-travellers-server-package.zip -d /var/www/assist-crm
   cd /var/www/assist-crm
   ```

2. Install dependencies and build the production frontend:
   ```bash
   npm install
   npm run build
   ```

3. Start the server with **PM2**:
   ```bash
   npm install -g pm2
   pm2 start ecosystem.config.cjs
   pm2 save
   pm2 startup
   ```

4. Verify it is running:
   ```bash
   curl http://127.0.0.1:3000/api/health
   ```

5. Point your domain to port `3000` using the included `nginx.conf.example`, then enable HTTPS with Certbot (`sudo certbot --nginx -d crm.yourdomain.com`).

---

## Option B: Deploy with Docker / Docker Compose

1. Extract the `.zip` archive and create your `.env` file (Step 1).
2. Build and launch:
   ```bash
   docker compose up -d --build
   ```
3. The server will listen on port `3000` (check `http://your-server-ip:3000/api/health`).

---

## Option C: Deploy on cPanel / Plesk (Node.js Selector) / Render / Railway

- **Node.js Version:** `22`
- **Build Command:** `npm install && npm run build`
- **Start Command:** `NODE_ENV=production npx tsx server.ts` (or `npm run start:prod`)
- **Environment Variables:** Add the variables from Step 1 in your hosting panel's Environment/Secrets settings.
- **Health Check Path:** `/api/health`

---

## Portal URLs After Deployment

| Portal | URL |
| :--- | :--- |
| Agency Staff / Admin Login | `https://crm.yourdomain.com/login` |
| Super Admin Console | `https://crm.yourdomain.com/super-admin/login` |
| Public Tour Marketplace | `https://crm.yourdomain.com/marketplace` |
| Public Website Enquiry Form | `https://crm.yourdomain.com/enquiry` |
| Health Check | `https://crm.yourdomain.com/api/health` |

---

## Database Note
In this standalone package, CRM records persist in browser `localStorage` and authentication hashes/revocations live in server memory. For multi-device persistence on your own server, connect **MySQL / MariaDB** (`mysql2`) or **PostgreSQL** (`pg` / Drizzle ORM) inside `server.ts` and back the `/api/*` endpoints with parameterized SQL queries scoped by `company_id`.
