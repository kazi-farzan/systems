# Security

## Reporting a vulnerability

Email the contact listed in [/.well-known/security.txt](https://systems.farzankazi.com/.well-known/security.txt).
Please don't open a public issue for security problems.

## Rules for live demos and databases

The demo dashboards talk to real databases. Every change must keep to these rules.

### Secrets and credentials

- Database credentials live only in server code: route handlers, Server Actions, and
  modules that `import "server-only"`. Never in a client component.
- Never give a secret a `NEXT_PUBLIC_` name. Next.js copies every `NEXT_PUBLIC_` value
  into the JavaScript sent to browsers.
- Real values go in `.env.local` (git-ignored) and in Vercel's environment settings.
  `.env.example` holds placeholders only.
- If a secret is ever committed or pasted somewhere public, rotate it right away.
  Deleting the commit isn't enough.

### Databases

- Use a managed database (Neon, Supabase, RDS and similar). Never run a self-hosted
  database with its port open to the internet.
- The public demos connect as a least-privilege role: read-only where the demo only
  reads, and write access only to the demo's own schema. Never use the owner or
  superuser role in the app.
- Where the database supports it, turn on row-level security so a query can only see
  the rows it is meant to.
- Demo data is fake. Never put real customer or personal data in a demo database.

### Public API routes and Server Actions

- Rate-limit every public route and action. See `src/lib/demo/guard.ts` and `src/proxy.ts`.
- Validate every input with Zod, cap table sizes, and never show raw database errors
  to visitors.
- Endpoints meant only for the server or for cron jobs check a secret, compared in
  constant time (see `src/app/api/cron/reset/route.ts`).

### If anything moves to a VPS or EC2

- SSH: keys only. Set `PasswordAuthentication no` and `PermitRootLogin no` in
  `sshd_config`.
- Firewall: UFW denies incoming traffic by default and allows only 22, 80 and 443.
- Docker publishes ports by editing iptables directly, which **bypasses UFW**. Bind
  container ports to localhost (`127.0.0.1:3000:3000`, never `3000:3000`) and put Nginx
  in front on 80/443.
- Never expose the Docker API (port 2375/2376) or mount the Docker socket into a
  public-facing container.
- Keep `.env` files outside the web root, readable only by the app's user (`chmod 600`).
- Turn on automatic security updates (`unattended-upgrades`).

## Current hardening

- Security headers (CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy`) in `next.config.ts`. Vercel adds HSTS.
- `script-src` keeps `'unsafe-inline'` on purpose. A nonce-based CSP would make every
  page render on each request and give up the static and partial-prerendered pages.
  The site loads no third-party scripts and shows no user-supplied HTML, so the extra
  protection a nonce would add is small.
- No production source maps (`productionBrowserSourceMaps` is off).
