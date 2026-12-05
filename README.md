# Mystic Falls — Event Venue & Booking Management System

Mystic Falls is a production-ready community center website, availability & booking engine, WordPress-style admin dashboard, database-backed CMS, and BulkSMSBD notification system built with **Laravel 12 (PHP)**, **Inertia.js + React**, **Tailwind CSS**, and **MySQL**.

Built assets compile statically via Vite into `public/build`, so production deployment requires only PHP + MySQL (no persistent Node.js server process).

---

## Core Architecture & Features

- **Public Website & CMS**: Mobile-first Home, Venue Details, Availability & Booking, Packages, Gallery, FAQ, Contact, and custom CMS pages (`/p/{slug}`) with reusable blocks (`hero`, `rich_text`, `image`, `video`, `gallery`, `facilities`, `packages`, `cta`, `faq`, `contact`, `availability_calendar`) and customizable Header, Footer, Brand Colors, and Typography under **Appearance**.
- **Slots, Availability & Pricing (`Asia/Dhaka`, `BDT`)**:
  - Reusable slot templates supporting post-midnight schedules (`19:00` → `01:00`).
  - Bulk template assignment to a single date, date range, or selected weekdays with live **Preview** before applying.
  - Independent dated slots (`venue_slots`) with manual block, offline booking, and release controls.
  - Deterministic pricing override precedence: `Exact Date` → `Date Range` → `Specific Month & Year` → `Base Slot Fee` (slot-specific beats all-slots within the same level), with overlap validation.
- **Decoration, Catering & Server-Side Quotes**:
  - Decoration packages (fixed BDT) or customer's own decoration.
  - Catering categories, menu items, preset menus (included items + optional add-ons without double charging), and custom selections with non-overlapping guest-count tiers.
  - All money stored as integer **poisha** (`100 poisha = 1 BDT`). Bookings save immutable itemized snapshots (`booking_items`).
- **Booking Lifecycle & Concurrency Safety**:
  - Guest booking without requiring an account; Bangladeshi mobile number normalization (`8801XXXXXXXXX`).
  - Configurable pending hold window (default `60` minutes) with lazy expiry and scheduled cleanup (`mystic-falls:expire-holds`).
  - Venue row-level database lock (`SELECT ... FOR UPDATE`), datetime overlap checks, repeat-submission `idempotency_key`, and `quote_hash` price-change detection.
  - Separate manual payment ledger (`booking_payments`) supporting payments, refunds, and independent `payment_status`.
- **BulkSMSBD Integration**:
  - Admin-only **SMS Configuration** page with encrypted API key at rest (masked in UI), local test mode, master switch, independent customer/admin submission switches, customer confirmation switch, editable templates, test SMS action, and delivery logs.

---

## Local Setup

### Prerequisites
- PHP `8.2+` with extensions: `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `json`, `fileinfo`
- Composer `2.x`
- Node.js `20+` & npm (only needed to build static frontend assets)
- MySQL `8.0+` or MariaDB `10.4+`

### Installation Steps

1. **Install PHP and JS dependencies**
   ```bash
   composer install
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
   Update `.env` with your MySQL credentials (`DB_DATABASE=mystic_falls`, `DB_USERNAME=...`, `DB_PASSWORD=...`).

3. **Create the MySQL database and run migrations**
   ```sql
   CREATE DATABASE mystic_falls CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
   ```bash
   php artisan migrate
   ```

4. **Seed demo data (optional, for local development)**
   ```bash
   php artisan db:seed
   ```
   Demo accounts created by `DatabaseSeeder` (change or remove before production):
   - Administrator: `admin@mysticfalls.local` / `MysticAdmin#2026`
   - Booking Manager: `manager@mysticfalls.local` / `MysticManager#2026`

5. **Build frontend assets**
   ```bash
   npm run build
   ```
   *(For local hot-reload development, run `npm run dev` alongside `php artisan serve`.)*

6. **Run the local server**
   ```bash
   php artisan serve
   ```
   Visit `http://localhost:8000` for the public website and `http://localhost:8000/admin` for the admin console.

---

## Creating the First Administrator Securely (Production)

Do **not** run `db:seed` with demo credentials in production. Instead, create your first Administrator via the Artisan CLI:

```bash
php artisan mystic-falls:create-admin
```
You can also pass options (for CI/provisioning):
```bash
php artisan mystic-falls:create-admin --name="Site Owner" --email="owner@yourdomain.com"
```
*(You will be prompted securely for the password if `--password` is omitted.)*

---

## Configuring the Scheduler & Queue Worker

### 1. Persistent Worker Hosting (VPS / Dedicated / Cloud with Supervisor)
Run Laravel's scheduler every minute via cron:
```cron
* * * * * cd /path/to/mystic-falls && php artisan schedule:run >> /dev/null 2>&1
```
Run a persistent queue worker via Supervisor for `database` queue jobs (SMS notifications):
```ini
[program:mystic-falls-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /path/to/mystic-falls/artisan queue:work database --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
numprocs=1
redirect_stderr=true
stdout_logfile=/path/to/mystic-falls/storage/logs/worker.log
```

### 2. Shared / cPanel Hosting Without Persistent Queue Workers (Cron Alternative)
If your hosting environment allows cron jobs but does **not** allow long-running background daemons (`Supervisor`), use `--stop-when-empty --max-time=50` via cron every minute alongside `schedule:run`:

```cron
* * * * * cd /path/to/mystic-falls && php artisan schedule:run >> /dev/null 2>&1
* * * * * cd /path/to/mystic-falls && php artisan queue:work database --stop-when-empty --tries=3 --max-time=50 >> /dev/null 2>&1
```
- `--stop-when-empty` exits cleanly once all queued SMS jobs are processed so processes never pile up.
- `--max-time=50` ensures the cron process exits before the next minute tick.
- `QUEUE_CONNECTION=database` (already configured in `.env.example`) stores pending jobs in MySQL so no Redis daemon is required.

---

## Setting Up BulkSMSBD

1. Sign in as an **Administrator** and open **SMS Configuration** (`/admin/sms-configuration`).
2. Keep **Local Test Mode** enabled while verifying templates and switches (`Customer SMS on Booking Submit`, `Admin SMS on Booking Submit`, `Customer SMS on Confirm`). In Test Mode, messages are written to `sms_logs` with `status = accepted` and `TEST_202` without calling BulkSMSBD.
3. To enable live SMS delivery:
   - Enter your **BulkSMSBD API Key** (encrypted at rest using `APP_KEY`, masked in UI, never sent to the browser or written to logs).
   - Enter your approved **Sender ID**.
   - Confirm API Endpoint URL: `https://bulksmsbd.net/api/smsapi`.
   - Add one or more **Admin Notification Numbers** (Bangladeshi mobile numbers, auto-normalized to `8801XXXXXXXXX`).
   - Turn **Master SMS Switch** ON and **Local Test Mode** OFF, then save.
   - Use **Send Test SMS** to verify gateway acceptance (`response_code = 202`). Note: code `202` indicates the message was **accepted by the BulkSMSBD gateway** for dispatch, not final handset delivery.

---

## Deploying to Laravel-Compatible Hosting

1. Build assets locally or during CI (`npm ci && npm run build`) and include `public/build/` in your release artifact (no Node.js needed on the server).
2. Point your web server (Apache/Nginx) document root to the `public/` directory.
3. Configure `.env` for production (`APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://yourdomain.com`, `APP_TIMEZONE=Asia/Dhaka`, MySQL credentials).
4. Ensure `storage/` and `bootstrap/cache/` are writable by the web server PHP user.
5. Run database migrations and cache configs:
   ```bash
   php artisan migrate --force
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```
6. Uploaded media files are served safely via `/media/file/{id}` (`MediaServeController`), so uploads work even on hosts where `public/storage` symlinks are restricted.

---

## One-Push Auto-Deploy (GitHub → Hostinger)

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), root [`.htaccess`](.htaccess), and a signed deploy hook (`POST /_deploy/run` via `DeployHookController`) so every `git push` to `main` automatically builds Composer + Vite assets, syncs them to Hostinger `public_html/`, runs `php artisan migrate --force`, and refreshes Laravel production caches.

### One-Time Setup

1. **Add GitHub Repository Secrets** (`Settings → Secrets and variables → Actions → New repository secret`):
   - `HOSTINGER_FTP_SERVER`: Your Hostinger FTP host (from hPanel → Files → FTP Accounts)
   - `HOSTINGER_FTP_USERNAME`: Your Hostinger FTP username (e.g. `u468554968` or sub-FTP user rooted at `public_html`)
   - `HOSTINGER_FTP_PASSWORD`: Your Hostinger FTP password
   - `DEPLOY_WEBHOOK_TOKEN`: A strong random 32+ char token (must match `DEPLOY_WEBHOOK_TOKEN` in server `.env`)

2. **Create Server `.env` in Hostinger** (`/home/u468554968/domains/mysticfallsbd.com/public_html/.env`):
   - Set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://mysticfallsbd.com`, `APP_TIMEZONE=Asia/Dhaka`
   - Set `APP_KEY=` (generate via `php artisan key:generate --show`)
   - Set `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE=...`, `DB_USERNAME=...`, `DB_PASSWORD=...`
   - Set `DEPLOY_WEBHOOK_TOKEN=` to the same token stored in GitHub Secrets.

3. **Every Future Update**:
   ```bash
   git add .
   git commit -m "Update site"
   git push origin main
   ```
   GitHub Actions automatically builds, uploads, migrates, and warms caches on `mysticfallsbd.com`.

