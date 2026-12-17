# Cam Crew Manager

A small hiring database for a camera crew company. Camera operators apply on a
public form. Admins review the applications in a protected panel.

Built with Next.js 16 (App Router), TypeScript, MongoDB/Mongoose, Tailwind CSS,
Zod and JWT cookies.

---

## Demo

Try the live demo: <https://camcrew.eonpulsetech.com/>

---

## Features

**Public form (`/`)**

- All applicant fields, responsive and mobile first.
- Client validation with react-hook-form + Zod. The same rules run again on the server.
- Consent checkbox (required), honeypot field for bots.
- Friendly duplicate email error, success screen, rate limit and 429 handling.

**Admin area**

- `/admin/login` with generic errors, account lock after 5 failures, and a
  redirect when a session already exists.
- `/admin/dashboard` with totals, new-this-week, specialty split, top 5 cities
  and status counts.
- `/admin/dashboard/users`: search, filters, server pagination, create, edit,
  view, delete, quick status change, admin notes, bulk delete, CSV download.
- `/admin/dashboard/admins`: superadmin-only create/delete for admins.
- Dark/light theme toggle, toasts, skeleton loaders, empty states.

**Security and data**

- JWT in an httpOnly, SameSite=strict cookie; verified in `src/proxy.ts` and again
  in each API route (with a fresh database lookup).
- MongoDB TTL rate limits (in-memory fallback if the database is down).
- bcrypt with a server-side pepper (`HASH_SECRET`).
- Zod validation, HTML stripping, Mongo operator stripping, escaped search regex.
- Origin check on mutating requests, CSP and other security headers, body size cap.
- Audit log for admin create/update/delete/export/login actions.

---

## Requirements

- Node.js 20.9 or newer (Next.js 16 minimum).
- MongoDB 6 or newer, local or MongoDB Atlas.

This project was built with Next.js 16.5.1, React 19 and Tailwind CSS 4.

---

## Setup

### 1. Install

```bash
npm install
```

### 2. Start MongoDB

Local install (macOS with Homebrew):

```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

Or run `mongod` directly:

```bash
mongod --dbpath ./data/db
```

MongoDB Atlas: create a free cluster, add a database user, allow your IP, and
copy the connection string. Use it as `MONGODB_URI`:

```text
mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/cam-crew?retryWrites=true&w=majority
```

### 3. Environment

```bash
cp .env.example .env.local
```

Fill these values. Generate secrets with:

```bash
openssl rand -base64 48
```

| Variable | Meaning |
| --- | --- |
| `MONGODB_URI` | Mongo connection string |
| `JWT_SECRET` | JWT signing key, 32+ characters |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `HASH_SECRET` | Pepper added before bcrypt |
| `BCRYPT_SALT_ROUNDS` | bcrypt cost, 12 is a good default |
| `NEXT_PUBLIC_APP_URL` | Public URL of the app |
| `ALLOWED_ORIGINS` | Comma separated allowed origins |
| `COOKIE_NAME` | Admin cookie name |
| `RATE_LIMIT_FORM_*` | Public form window and limit |
| `RATE_LIMIT_LOGIN_*` | Login window and limit |
| `RATE_LIMIT_API_*` | Other admin API limits |
| `LOGIN_MAX_ATTEMPTS`, `LOGIN_LOCK_MINUTES` | Account lock policy |
| `SEED_ADMIN_*` | First superadmin values |

`.env.local` is git-ignored. `.env.example` is committed.

### 4. Seed the first superadmin

```bash
npm run seed:admin
```

The script reads `.env.local`, creates the admin from `SEED_ADMIN_*`, and does
nothing if that email already exists.

### 5. Run

```bash
npm run dev
```

Open <http://localhost:3000> for the form and
<http://localhost:3000/admin/login> for the panel.

```bash
npm install
npm run seed:admin
npm run dev
```

These three commands are the full first run.

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Start the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run seed:admin` | Create the first superadmin |

---

## Project structure

```text
cam-crew-manager/
├── next.config.ts            # Security headers, CSP, Tailwind loader
├── package.json
├── tsconfig.json
├── .env.example
├── Dockerfile                # Multi-stage Next.js image (standalone output)
├── nginx.conf                # Optional reverse proxy in front of the app
├── .dockerignore
├── public/
│   └── theme.js              # Blocking theme script (no flash)
├── scripts/
│   └── seed-admin.ts
└── src/
    ├── proxy.ts              # Next.js 16 proxy (was middleware.ts)
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx                 # Public form page
    │   ├── globals.css
    │   ├── admin/
    │   │   ├── login/page.tsx
    │   │   └── dashboard/
    │   │       ├── layout.tsx
    │   │       ├── page.tsx         # Stats
    │   │       ├── users/page.tsx
    │   │       └── admins/page.tsx
    │   └── api/
    │       ├── users/route.ts              # POST public, GET admin
    │       ├── users/[id]/route.ts          # GET/PUT/DELETE
    │       ├── users/bulk-delete/route.ts
    │       ├── users/export/route.ts        # CSV
    │       ├── admin/login/route.ts
    │       ├── admin/logout/route.ts
    │       ├── admin/me/route.ts
    │       ├── admins/route.ts              # superadmin only
    │       └── stats/route.ts
    ├── components/
    │   ├── AdminShell.tsx
    │   ├── AdminsManager.tsx
    │   ├── Modal.tsx
    │   ├── Providers.tsx
    │   ├── PublicForm.tsx
    │   ├── ThemeToggle.tsx
    │   ├── UserForm.tsx
    │   ├── UsersManager.tsx
    │   └── ui.ts
    ├── lib/
    │   ├── api.ts        # JSON, body cap, CSRF, errors
    │   ├── audit.ts
    │   ├── auth.ts       # bcrypt, cookies, admin lookup
    │   ├── constants.ts  # Enums shared with the client
    │   ├── csv.ts
    │   ├── db.ts         # Cached Mongoose connection
    │   ├── env.ts
    │   ├── guard.ts      # Admin API guard
    │   ├── jwt.ts        # jose only (safe for proxy)
    │   ├── rateLimit.ts
    │   ├── sanitize.ts
    │   ├── serialize.ts
    │   ├── types.ts
    │   ├── usersQuery.ts
    │   └── validators.ts
    └── models/
        ├── Admin.ts
        ├── AuditLog.ts
        ├── RateLimit.ts
        └── User.ts
```

### Next.js 16 notes

- **`src/proxy.ts` replaces `src/middleware.ts`.** Next.js 16 deprecated the
  `middleware` file convention. Run `npx @next/codemod@canary middleware-to-proxy .`
  if you move this project to an older layout.
- **Cache Components is on** (`cacheComponents: true`). Route segment config such
  as `export const runtime` is not allowed. Route handlers that read cookies or
  headers render on demand and rethrow Next.js prerender bailouts.
- Request APIs (`cookies()`, `headers()`, `params`) are async.

---

## API

| Method | Route | Access |
| --- | --- | --- |
| `POST` | `/api/users` | Public (5 per 15 min per IP). Admins may also create, with status and notes |
| `GET` | `/api/users` | Admin. `page`, `limit`, `search`, `city`, `gender`, `specialty`, `status` |
| `GET` | `/api/users/[id]` | Admin |
| `PUT` | `/api/users/[id]` | Admin |
| `DELETE` | `/api/users/[id]` | Admin |
| `POST` | `/api/users/bulk-delete` | Admin, body `{ ids: string[] }` |
| `GET` | `/api/users/export` | Admin, same filters, returns CSV |
| `POST` | `/api/admin/login` | Public (5 per 15 min per IP) |
| `POST` | `/api/admin/logout` | Public (clears the cookie) |
| `GET` | `/api/admin/me` | Admin |
| `GET`/`POST`/`DELETE` | `/api/admins` | Superadmin only |
| `GET` | `/api/stats` | Admin |

All admin responses use `Cache-Control: no-store`. Errors return
`{ error: string }`; validation errors add `{ fields: { field: message } }`.

### CSV export

- File name: `users-YYYY-MM-DD.csv` (UTC date).
- UTF-8 BOM so Excel opens it correctly.
- Proper quoting of `"`, commas and newlines.
- Values starting with `=`, `+`, `-`, `@`, tab or carriage return get a `'`
  prefix to block CSV formula injection.
- Exports the current filters, or all users when no filters are set.

---

## Security checklist

Implemented in the code:

- [x] Rate limits: form 5/15 min, login 5/15 min, other admin APIs 100/min.
  Counters live in MongoDB with a TTL index; memory fallback for dev.
- [x] HTTP 429 with `Retry-After`.
- [x] IP from `x-forwarded-for` (first value), validated and capped.
- [x] JWT in httpOnly, secure-in-production, SameSite=strict cookie.
- [x] Proxy protects `/admin/dashboard/*` and admin APIs, verifies with `jose`.
- [x] API guard verifies the token again and reloads the admin from MongoDB.
- [x] bcrypt with `HASH_SECRET` pepper and configurable cost.
- [x] Generic `Invalid credentials` message and a dummy hash to level timing.
- [x] Account lock for 15 minutes after 5 failures (configurable).
- [x] Zod on the client and the server; only validated objects reach Mongoose.
- [x] `$` and `.` keys stripped; strings trimmed and HTML tags removed.
- [x] Search regex escaped.
- [x] Origin check on every POST/PUT/PATCH/DELETE.
- [x] CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy`, HSTS in production, `poweredByHeader: false`.
- [x] JSON body cap (32 KB) and generic 500s in production.
- [x] `hashpass` excluded from queries by default (`select: false`) and from JSON.
- [x] Audit log for admin login, create, update, delete and export.

Steps you must take before production:

- [ ] Set long random `JWT_SECRET` and `HASH_SECRET` (48+ bytes each).
- [ ] Change `SEED_ADMIN_PASSWORD` before seeding, or replace the seed admin.
- [ ] Use HTTPS. Keep `secure` cookies on (automatic when `NODE_ENV=production`).
- [ ] Restrict `ALLOWED_ORIGINS` to your real domain(s).
- [ ] Use a dedicated Atlas user with only the needed roles.
- [ ] Optional, stricter CSP: add a nonce in `src/proxy.ts` and remove
  `'unsafe-inline'` from `script-src` in `next.config.ts`. Next.js inline
  bootstrap scripts currently require `'unsafe-inline'`.
- [ ] Back up the database and review the audit log.

### Change the seeded admin password

There is no password-change screen in this version. To rotate the account:
sign in, open **Admins**, create a new superadmin with the new password, sign in
as that account, then delete the old one. The last superadmin cannot be deleted.

---

## Deploy: Vercel + MongoDB Atlas

1. Create an Atlas cluster and database user (see above). Allow Vercel egress
   (or `0.0.0.0/0` while testing).
2. Push this repository to GitHub.
3. In Vercel, **Add New → Project** and import the repository.
4. Add every variable from `.env.example` in **Settings → Environment Variables**.
   Use the Atlas URI and new secrets. Set `NEXT_PUBLIC_APP_URL` and
   `ALLOWED_ORIGINS` to your production URL. Set `NODE_ENV=production`.
5. Deploy. The build runs `next build`.
6. Seed once from your machine, pointing at Atlas:

   ```bash
   MONGODB_URI="mongodb+srv://..." SEED_ADMIN_EMAIL="you@company.com" \
   SEED_ADMIN_PASSWORD="a-long-password" HASH_SECRET="same-as-vercel" \
   BCRYPT_SALT_ROUNDS=12 npm run seed:admin
   ```

   `HASH_SECRET` must match the deployed value, or the password hash will not verify.
7. Sign in and create a second superadmin. Remove the seed account if you no
   longer need it.

Serverless notes: the MongoDB connection is cached per instance, and rate limit
counters live in MongoDB with a TTL index, so limits work across instances.

---

## Deploy: Docker

This is a Next.js server app, not a static site. The image builds with
`output: "standalone"` (set in `next.config.ts`) and runs `node server.js` on
the port from `PORT` (default 3000) as the non-root user `nextjs`. MongoDB
stays outside the container.

### Build

```bash
docker build -t cam-crew-manager \
  --build-arg NEXT_PUBLIC_APP_URL=https://crew.example.com .
```

`NEXT_PUBLIC_APP_URL` is inlined into the client code at build time, so rebuild
when your public URL changes. The build does not touch the database.

### Run

```bash
docker run -d --name cam-crew -p 3000:3000 \
  -e NODE_ENV=production \
  -e MONGODB_URI="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/cam-crew" \
  -e JWT_SECRET="<48+ random chars>" \
  -e HASH_SECRET="<48+ random chars>" \
  -e NEXT_PUBLIC_APP_URL="https://crew.example.com" \
  -e ALLOWED_ORIGINS="https://crew.example.com" \
  -e COOKIE_NAME=admin_token \
  cam-crew-manager
```

Or put the same variables in `.env.production` (git-ignored) and use
`--env-file .env.production` instead of the `-e` flags.

### Change the port

Set `PORT` in the env file. The container listens on that port, and the health
check follows it.

```bash
# .env.production
PORT=8080

docker run -d --name cam-crew -p 8080:8080 \
  --env-file .env.production cam-crew-manager
```

The `-p` mapping is `HOST_PORT:CONTAINER_PORT`. The container port must equal
`PORT` in the env file. The host port can be any free port, for example
`-p 80:8080`. Also update `NEXT_PUBLIC_APP_URL` and `ALLOWED_ORIGINS` to the
new port, and `NEXT_PUBLIC_APP_URL` needs a rebuild. If you use `nginx.conf`,
pass the same value with `-e PORT=...` to the nginx container (see below).

Seed the first superadmin once, from your machine, against the same database:

```bash
MONGODB_URI="mongodb+srv://..." SEED_ADMIN_EMAIL="you@company.com" \
SEED_ADMIN_PASSWORD="a-long-password" HASH_SECRET="<same as the container>" \
npm run seed:admin
```

Notes:

- The image contains no `.env.local`. Every secret comes from the run time
  environment, and `HASH_SECRET` must equal the value used when seeding.
- In production the admin cookie is `secure`, so put HTTPS in front of the
  container (nginx below, or your platform load balancer).
- A health check requests `/` every 30 seconds.
- `PORT` comes from the run time env; `EXPOSE` uses the build default
  (`--build-arg PORT=...` to change it). The `-p` container port must match
  `PORT`. Do not change `HOSTNAME` unless your platform needs it.

### Optional: nginx in front

`nginx.conf` is a reverse proxy, not a static file server. It forwards
`X-Forwarded-For` (rate limits and audit logs use the first address), caches
`/_next/static/` for a year and supports WebSocket upgrades.

`nginx.conf` uses `${PORT}`, the same value as `PORT` in the app env file.
nginx does not read env vars by itself, so mount the file as a template in
`/etc/nginx/templates/` and pass `-e PORT=...`. The nginx image fills the value
at container start.

```bash
docker network create cam-crew
docker run -d --name app --network cam-crew \
  --env-file .env.production cam-crew-manager
docker run -d --name proxy --network cam-crew -p 80:80 \
  -e PORT=3000 \
  -v "$PWD/nginx.conf:/etc/nginx/templates/default.conf.template:ro" \
  nginx:alpine
```

Set the same port in all three places: `PORT` in the app env file, `-e PORT=...`
on the nginx container, and the `upstream` block (filled from `${PORT}`). Do not
skip `-e PORT=...`: if the value is empty, nginx fails to start. The app
service must be named `app` in that network, or change the `upstream` block.
Add your TLS `listen 443 ssl` block to `nginx.conf` if nginx terminates HTTPS.
Keep the CSP in `next.config.ts` only: nginx must not add a second
`Content-Security-Policy` header, or the browser combines both policies and the
page can break.

---

## Troubleshooting

**“Database is not available”** — MongoDB is not running or `MONGODB_URI` is
wrong. Start `mongod` or check Atlas network access.

**429 on the form or login** — the IP hit its window. Wait for `Retry-After`
seconds, or raise `RATE_LIMIT_*` values.

**Account locked** — 5 failed logins in a row. Wait 15 minutes
(`LOGIN_LOCK_MINUTES`), or clear `lockUntil` in the `admins` collection.

**Seed says the admin exists** — it skips existing emails by design.

**CSV shows odd text in Excel** — keep the BOM. Do not strip the first bytes.
