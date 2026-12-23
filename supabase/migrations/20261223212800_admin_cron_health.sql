-- Admin-only readout for scheduled job health.
create or replace function public.admin_cron_health()
returns jsonb
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'cron'
as $function$
declare
  result jsonb;
begin
  if auth.uid() is null
     or not exists (
       select 1
       from public.admin_users
       where user_id = auth.uid()
     ) then
    raise exception 'admin access required' using errcode = '42501';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'job_name', j.jobname,
        'schedule', j.schedule,
        'active', j.active,
        'last_status', latest.status,
        'last_started_at', latest.start_time,
        'last_finished_at', latest.end_time,
        'successes_24h', coalesce(stats.successes_24h, 0),
        'failures_24h', coalesce(stats.failures_24h, 0),
        'last_message', left(latest.return_message, 300)
      )
      order by j.jobname
    ),
    '[]'::jsonb
  )
  into result
  from cron.job j
  left join lateral (
    select
      count(*) filter (where r.status = 'succeeded') as successes_24h,
      count(*) filter (where r.status = 'failed') as failures_24h
    from cron.job_run_details r
    where r.jobid = j.jobid
      and r.start_time >= now() - interval '24 hours'
  ) stats on true
  left join lateral (
    select r.status, r.start_time, r.end_time, r.return_message
    from cron.job_run_details r
    where r.jobid = j.jobid
    order by r.start_time desc
    limit 1
  ) latest on true;

  return result;
end;
$function$;

revoke all on function public.admin_cron_health() from public, anon;
grant execute on function public.admin_cron_health() to authenticated;
