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

commit;
