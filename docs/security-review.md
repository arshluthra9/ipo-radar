# IPO RADAR security review

Last reviewed: 2026-12-25

## Implemented controls

- All 15 application tables in the exposed `public` schema have Row Level Security enabled.
- Watchlist and portfolio policies scope SELECT, INSERT, UPDATE and DELETE to the signed-in user's `auth.uid()`.
- Admin writes are gated by membership in `admin_users`; the middleware also redirects non-admin users away from `/admin`.
- The browser client uses only the Supabase public/anonymous key. The service-role key is used only by server-side Edge Functions through environment secrets.
- Supabase SSR cookies use `Secure` in production and `SameSite=Lax`.
- Vercel deployment SSO protection is limited to preview deployments; production deployment URLs are public so invited users can open the site without a Vercel account.
- Vercel responses set `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and HSTS; the framework's powered-by header is disabled.
- Browser Supabase requests have a 15-second default timeout. GMP source fetches use 12-second timeouts and failures are isolated per source.
- Database operations use Supabase query-builder parameters rather than string-built SQL statements.
- New account signup asks for at least 8 password characters. Supabase Auth remains responsible for password storage and verification; the application does not store raw passwords.
- Supabase Auth's platform rate limits protect sign-in/sign-up endpoints. There are no public custom application API routes that accept arbitrary database writes.
- The scheduled GMP function validates a separate cron secret and stores only its SHA-256 digest in the database.
- Production route and security-header smoke checks are scheduled every six hours through GitHub Actions.

## Deliberate platform-managed controls

- Password hashing is managed by Supabase Auth. The application does not implement its own password hashing or store password hashes.
- Horizontal scaling, load balancing, compression and serverless execution are provided by Vercel.
- No Redis, external paid monitoring, paid API, or extra server is required for the current 100–200-user target.

## Known limitations

- Supabase's leaked-password protection was reported as unavailable on the current project plan. The app cannot safely override that provider-side setting in application code. Revisit if the plan or provider controls change.
- Supabase Auth does not expose a project-level Argon2id choice through this application. Do not add a second password store.
- The free-tier backup approach is documented in `docs/backup-and-restore.md`; this is a manual export/restore process, not an automatic point-in-time backup service.
- Full authenticated end-to-end tests still require dedicated test accounts and credentials. Do not place real user passwords or service-role secrets in GitHub Actions.
- p95 latency dashboards, OpenTelemetry, Redis caching, custom circuit-breaker infrastructure and automatic rollback policies are deferred because the platform already handles the relevant infrastructure or the current scale does not justify the added complexity.

## Security-definer admin health function

`public.admin_cron_health()` is a `SECURITY DEFINER` function because it reads the private `cron` schema. Its body explicitly checks that `auth.uid()` is present in `public.admin_users` before returning job health. It is intentionally executable by authenticated users only so the admin dashboard can call it; non-admin calls are rejected by the function itself.
