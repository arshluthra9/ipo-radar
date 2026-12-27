-- IPO RADAR security hardening: cron token oracle and numeric/profile input constraints.
-- Safe to re-run: constraints are replaced by name and grants are idempotent.
begin;

revoke all on function public.validate_ipo_radar_cron_token(text) from public, anon, authenticated;
grant execute on function public.validate_ipo_radar_cron_token(text) to service_role;
revoke all on function private.validate_ipo_radar_cron_token(text) from public, anon, authenticated;
grant execute on function private.validate_ipo_radar_cron_token(text) to service_role;

alter table public.portfolio drop constraint if exists portfolio_buy_price_finite_range;
alter table public.portfolio add constraint portfolio_buy_price_finite_range check (
  buy_price >= 0 and buy_price <= 10000000
  and buy_price not in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric)
);

alter table public.portfolio drop constraint if exists portfolio_current_price_finite_range;
alter table public.portfolio add constraint portfolio_current_price_finite_range check (
  current_price is null or (
    current_price >= 0 and current_price <= 10000000
    and current_price not in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric)
  )
);

alter table public.portfolio drop constraint if exists portfolio_shares_reasonable_range;
alter table public.portfolio add constraint portfolio_shares_reasonable_range check (shares between 1 and 1000000000);

alter table public.profiles drop constraint if exists profiles_full_name_length;
alter table public.profiles add constraint profiles_full_name_length check (
  full_name is null or (length(full_name) <= 100 and full_name !~ '[[:cntrl:]]')
);

alter table public.watchlist drop constraint if exists watchlist_note_length;
alter table public.watchlist add constraint watchlist_note_length check (note is null or length(note) <= 2000);


-- Restrict contact-form inserts to user-controlled columns only. The client cannot
-- mass-assign status, id, or created_at.
revoke insert on table public.contact_requests from anon, authenticated;
grant insert (user_id, name, email, topic, message) on table public.contact_requests to anon, authenticated;

alter table public.contact_requests drop constraint if exists contact_requests_name_length;
alter table public.contact_requests add constraint contact_requests_name_length check (length(btrim(name)) between 1 and 100);
alter table public.contact_requests drop constraint if exists contact_requests_email_length;
alter table public.contact_requests add constraint contact_requests_email_length check (length(btrim(email)) between 3 and 254);
alter table public.contact_requests drop constraint if exists contact_requests_topic_allowlist;
alter table public.contact_requests add constraint contact_requests_topic_allowlist check (topic in ('General question','Data correction','Privacy / account deletion','Bug report'));
alter table public.contact_requests drop constraint if exists contact_requests_message_length;
alter table public.contact_requests add constraint contact_requests_message_length check (length(btrim(message)) between 10 and 3000);

alter table public.watchlist drop constraint if exists watchlist_user_ipo_unique;
alter table public.watchlist add constraint watchlist_user_ipo_unique unique (user_id, ipo_id);

alter function public.admin_cron_health() set search_path = '';
revoke all on function public.admin_cron_health() from public, anon;
grant execute on function public.admin_cron_health() to authenticated;

commit;
