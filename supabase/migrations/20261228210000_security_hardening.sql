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


-- Bound application-supplied and imported numeric values. GMP may legitimately
-- be negative; profit and net worth may also be negative.
alter table public.ipos drop constraint if exists ipos_issue_size_finite_range;
alter table public.ipos add constraint ipos_issue_size_finite_range check (issue_size is null or (issue_size between 0 and 1000000000 and issue_size not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)));
alter table public.ipos drop constraint if exists ipos_issue_price_finite_range;
alter table public.ipos add constraint ipos_issue_price_finite_range check (issue_price is null or (issue_price > 0 and issue_price <= 10000000 and issue_price not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)));
alter table public.ipos drop constraint if exists ipos_lot_size_range;
alter table public.ipos add constraint ipos_lot_size_range check (lot_size is null or lot_size between 1 and 10000000);
alter table public.ipos drop constraint if exists ipos_current_price_finite_range;
alter table public.ipos add constraint ipos_current_price_finite_range check (current_price is null or (current_price between 0 and 10000000 and current_price not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)));
alter table public.ipos drop constraint if exists ipos_listing_gain_finite_range;
alter table public.ipos add constraint ipos_listing_gain_finite_range check (listing_gain_percent is null or (listing_gain_percent between -100 and 10000 and listing_gain_percent not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)));
alter table public.ipos drop constraint if exists ipos_current_gain_finite_range;
alter table public.ipos add constraint ipos_current_gain_finite_range check (current_gain_percent is null or (current_gain_percent between -100 and 1000000 and current_gain_percent not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)));
alter table public.ipo_gmp drop constraint if exists ipo_gmp_value_finite_range;
alter table public.ipo_gmp add constraint ipo_gmp_value_finite_range check (gmp_value is null or (gmp_value between -10000000 and 10000000 and gmp_value not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)));
alter table public.ipo_subscriptions drop constraint if exists ipo_subscriptions_times_finite_range;
alter table public.ipo_subscriptions add constraint ipo_subscriptions_times_finite_range check (subscription_times is null or (subscription_times between 0 and 1000000000 and subscription_times not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)));
alter table public.ipo_subscriptions drop constraint if exists ipo_subscriptions_bid_counts_nonnegative;
alter table public.ipo_subscriptions add constraint ipo_subscriptions_bid_counts_nonnegative check ((bid_count is null or bid_count >= 0) and (offered_count is null or offered_count >= 0) and (application_count is null or application_count >= 0));
alter table public.ipo_financials drop constraint if exists ipo_financials_finite_bounded;
alter table public.ipo_financials add constraint ipo_financials_finite_bounded check ((revenue is null or (revenue between 0 and 1000000000000000 and revenue not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))) and (profit is null or (profit between -1000000000000000 and 1000000000000000 and profit not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))) and (assets is null or (assets between 0 and 1000000000000000 and assets not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))) and (liabilities is null or (liabilities between 0 and 1000000000000000 and liabilities not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))) and (net_worth is null or (net_worth between -1000000000000000 and 1000000000000000 and net_worth not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))));
alter table public.ipo_financial_documents drop constraint if exists ipo_financial_documents_confidence_range;
alter table public.ipo_financial_documents add constraint ipo_financial_documents_confidence_range check (match_confidence is null or match_confidence between 0 and 100);
alter table public.ipo_financial_documents drop constraint if exists ipo_financial_documents_pdf_metadata_range;
alter table public.ipo_financial_documents add constraint ipo_financial_documents_pdf_metadata_range check ((pdf_page_count is null or pdf_page_count between 1 and 100000) and (pdf_size_bytes is null or pdf_size_bytes between 0 and 524288000));
alter table public.ipo_data_ingestion_runs drop constraint if exists ipo_data_ingestion_runs_counts_nonnegative;
alter table public.ipo_data_ingestion_runs add constraint ipo_data_ingestion_runs_counts_nonnegative check (records_seen >= 0 and records_inserted >= 0);
alter table public.ipo_subscription_refresh_state drop constraint if exists ipo_subscription_refresh_state_counts_nonnegative;
alter table public.ipo_subscription_refresh_state add constraint ipo_subscription_refresh_state_counts_nonnegative check (next_offset >= 0 and expected_total >= 0 and retry_count >= 0);

-- Profile self-service may change the display name only; email and timestamps
-- remain controlled by the authentication trigger/server.
revoke update on table public.profiles from authenticated;
grant update (full_name) on table public.profiles to authenticated;

commit;
