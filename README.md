# ARKA JAIN University — Engineering & IT Newsletter Portal

A secure, mobile-first academic newsletter and departmental communication platform built for the School of Engineering & IT at ARKA JAIN University.

---

## 1. Features & Architectural Overview

- **Institutional Authentication**: Email and password authentication strictly restricted to `@arkajainuniversity.ac.in` domain accounts, with bcrypt (cost 12) hashing and timing-attack resistance.
- **Email Verification & Password Recovery**: Single-use cryptographically random tokens (32 bytes) stored exclusively as SHA-256 hashes with strict expirations (24 hours for email verification, 1 hour for password reset). Session invalidation upon password changes.
- **Three-Tier Role-Based Access Control**:
  - `STUDENT`: Read public newsletter feeds, submit posts (always `PENDING`), RSVP to campus events, and comment.
  - `TEACHER`: Review, approve, or reject student and faculty submissions in the moderation queue (`/admin`).
  - `ADMIN`: Full access to the moderation queue, authority to promote posts to department-wide announcements, and user administration (`/admin/users`).
- **Post Lifecycle & Moderation**:
  - Submittable post types: `ACHIEVEMENT`, `EVENT`, `OPPORTUNITY`.
  - All new posts default to `PENDING` status regardless of author role.
  - Only `APPROVED` posts appear in public feeds and event schedules.
  - `ADMIN` users can designate approved posts as official Announcements with bulk notifications delivered to all accounts.
- **Security & Rate Limiting**:
  - Distributed rate limiting powered by Upstash Redis (`@upstash/ratelimit`) with sliding windows. Fails closed on authentication routes in production if credentials are unavailable.
  - HTTP Security Headers: Content-Security-Policy (CSP), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`.
  - HTML stripping and sanitization on all user input with strict maximum length boundaries across all Zod validation schemas.
  - Comprehensive privacy controls preventing exposure of user emails and password hashes.

---

## 2. Environment Variables

Create a `.env` file in the project root:

```env
# ── Application Environment ──────────────────────────────────────────────
APP_ENV="development" # Set to "production" in production deployments

# ── Database Connections (PostgreSQL / Neon) ────────────────────────────
# Pooled runtime connection used by Prisma Client:
DATABASE_URL="postgresql://user:password@ep-sample-pooler.region.neon.tech/neondb?sslmode=require"
# Direct non-pooler connection used by Prisma Migrate:
DIRECT_URL="postgresql://user:password@ep-sample.region.neon.tech/neondb?sslmode=require&connect_timeout=30"

# ── NextAuth Configuration ───────────────────────────────────────────────
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-32-byte-base64-random-secret"

# ── Upstash Redis (Distributed Rate Limiting) ───────────────────────────
# Optional in development (bypasses with console notice). Required in production.
UPSTASH_REDIS_REST_URL="https://sample-region.upstash.io"
UPSTASH_REDIS_REST_TOKEN="your-upstash-token"

# ── Email Service (SMTP) ─────────────────────────────────────────────────
# Optional in development (prints links to console in clear box). Required in production.
SMTP_HOST="smtp.mailprovider.com"
SMTP_PORT="587"
SMTP_USER="smtp-username"
SMTP_PASS="smtp-password"
SMTP_FROM="no-reply@arkajainuniversity.ac.in"

# ── Vercel Blob Storage (Image Uploads) ──────────────────────────────────
# Required to enable uploads in production. Development can use /public/uploads/.
BLOB_READ_WRITE_TOKEN="vercel_blob_rw_token"
```

---

## 3. Database Migrations & Seeding

### Running Migrations in Production
To apply pending Prisma migrations in production (using `DIRECT_URL` as defined in `prisma.config.ts`):

```bash
npx prisma migrate deploy
```

### Production Seeding
The production seed creates only the official academic departments with zero fake users or test posts:

```bash
npm run seed
```

This guarantees clean initial state with the three core departments:
- Computer Science and IT (`computer-science-and-it`)
- Mechanical Engineering (`mechanical-engineering`)
- Electrical and Electronics Engineering (`electrical-and-electronics-engineering`)

### Development Seeding (Local Testing Only)
To seed mock users (`Dr. Elias Vance`, `Marcus Chen`) and sample posts for local development:

```bash
npm run seed:dev
```

---

## 4. Bootstrapping the First ADMIN User

By design, public registration defaults all new accounts to the `STUDENT` role to prevent unauthorized privilege escalation.

To promote an initial user to `ADMIN`:

1. Sign up on the registration page (`/auth/signup`) with your university email (e.g. `admin.office@arkajainuniversity.ac.in`).
2. Verify the account via the verification email link or dev console output.
3. Run the bootstrap script from your terminal:

```bash
npm run set-role -- admin.office@arkajainuniversity.ac.in ADMIN
```

The script connects to the database, prints the database host for confirmation, validates the requested role, and promotes the user to `ADMIN`.

Once the first administrator is established:
- The administrator can manage, promote, or demote other users directly via the user management dashboard at `/admin/users`.
- The system prevents the last remaining administrator from demoting themselves to avoid lockouts.

---

## 5. Post Submission & Moderation Workflow

```
[User Submits Post]
  │
  ├─ Validates text lengths, category, and strict 20/hr limit
  ├─ Strips HTML markup to prevent XSS
  └─ Sets Status = PENDING
        │
        ▼
[Moderation Queue (/admin)]
  │
  ├─ Visible to TEACHER & ADMIN roles only (server-side gated)
  │
  ├─► [Approve Action]
  │     └─ Sets Status = APPROVED
  │     └─ Dispatches POST_APPROVED notification to author
  │     └─ Post now appears in public feeds
  │
  ├─► [Reject Action]
  │     └─ Sets Status = REJECTED + optional rejection reason
  │     └─ Dispatches POST_REJECTED notification to author
  │     └─ Visible only to author on their profile history
  │
  └─► [Mark as Announcement Action] (ADMIN Only)
        └─ Requires post to be already APPROVED
        └─ Sets isAnnouncement = true & announcedAt = now
        └─ Bulk-dispatches ANNOUNCEMENT notification to ALL registered users
```

---

## 6. Mobile-First Responsive Design

- **Viewport Optimized**: Specifically designed and verified for phone screens down to 375px width.
- **Consistent Navigation**:
  - **Desktop / Tablet**: Top `AppHeader` with brand logo, a link to Notifications, and a user profile menu.
  - **Mobile (< 768px)**: Exact 4-tab fixed bottom navigation bar:
    1. **Home** (`/`)
    2. **Post** (`/posts/create`)
    3. **Notifications** (`/notifications`)
    4. **Events** (`/events`)
- **Theme**: Flat academic Navy palette (`#002046`, `#1b365d`, `#ffffff`, `#c4c6cf`) without gradients, conforming to ARKA JAIN University institutional identity.

---

## 7. Development & Verification Commands

Use Node.js 24.x for local development and for the build and runtime on Vercel.

```bash
# Start development server
npm run dev

# Run static type checking (zero errors required)
npm run typecheck

# Run ESLint validation
npm run lint

# PostgreSQL regression test. Set TEST_DATABASE_URL to a disposable database first.
npm run test:integration

# Build production bundle
npm run build

# Start production server
npm run start
```
