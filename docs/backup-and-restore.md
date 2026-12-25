# IPO RADAR database backup and restore

## Current free-tier approach

The project is intentionally kept on free tiers. Do not enable a paid backup add-on or introduce a paid backup service without explicit approval.

Supabase Free does not provide the same managed point-in-time recovery and scheduled backup retention as paid plans. Until the plan changes, maintain periodic manual exports of the critical application data.

## What to export

At minimum, export these tables before a release involving database changes and on a regular schedule:

- `ipos`
- `ipo_gmp`
- `ipo_gmp_sources`
- `ipo_subscriptions`
- `watchlist`
- `portfolio`
- `admin_users`
- `profiles`

Treat `watchlist`, `portfolio`, `admin_users`, and `profiles` as private user data. Store exports in a private location, restrict access, and never commit them to this repository.

## Manual export procedure

1. Open the Supabase project dashboard and use the Table Editor export action or SQL Editor to export each critical table as CSV.
2. Store the exports in a private, access-controlled location outside the Git repository.
3. Record the export date and the schema/migration version used.
4. Keep at least one separate copy of the latest export.
5. Never share exports containing user emails, account identifiers, portfolio holdings, or watchlist notes.

## Restore procedure

1. Create a fresh export of the current database before attempting a restore.
2. Restore schema/migrations first, in chronological order, to a compatible project.
3. Import reference tables (`ipos`, GMP and subscription data) before user tables because of foreign-key dependencies.
4. Import user tables only into the intended project and preserve their user IDs.
5. Verify row counts, foreign keys, RLS policies, scheduled jobs, and a test user's ability to read only their own data.
6. Run the production smoke test and verify the GMP/IPO refresh schedules before considering the restore complete.

## Automation limitation

A fully automated database dump needs a database connection credential or an approved backup integration. No database password or service secret is stored in GitHub Actions, and none is being requested or exposed here. This guide is the safe free-tier fallback, not a claim that automatic backups are already running.
