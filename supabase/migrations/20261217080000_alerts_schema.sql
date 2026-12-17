-- 방문 예정과 웹 푸시 알림. 가입이 없으므로 기기는 푸시 구독 정보로 구분한다.
-- 모든 표는 RLS를 켜고 anon, authenticated 권한을 닫는다. 화면의 서버 코드와 Edge Function만 서버 키로 접근한다.

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table public.visit_plans (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices (id) on delete cascade,
  area_cd text not null references public.places (area_cd),
  visit_at timestamptz not null,
  last_alert_at timestamptz,
  created_at timestamptz not null default now()
);
create index visit_plans_device_idx on public.visit_plans (device_id);
create index visit_plans_visit_at_idx on public.visit_plans (visit_at);

create table public.alert_log (
  id bigint generated always as identity primary key,
  plan_id uuid,
  device_id uuid not null references public.devices (id) on delete cascade,
  area_cd text not null,
  sent_at timestamptz not null default now(),
  ratio numeric
);
create index alert_log_device_sent_idx on public.alert_log (device_id, sent_at);

-- 서울 날짜별 장소의 최대 인구(범위 중앙값). 기준점의 재료이며 작아서 영구 보관한다.
create table public.place_daily_peak (
  area_cd text not null references public.places (area_cd),
  day date not null,
  peak integer not null,
  primary key (area_cd, day)
);

alter table public.devices enable row level security;
alter table public.visit_plans enable row level security;
alter table public.alert_log enable row level security;
alter table public.place_daily_peak enable row level security;
revoke all on public.devices, public.visit_plans, public.alert_log, public.place_daily_peak
  from anon, authenticated;

-- 오늘(서울 날짜)의 최대값을 갱신한다. 오늘 행만 훑으므로 가볍다.
create or replace function public.refresh_today_peak()
returns void
language sql
as $$
  insert into public.place_daily_peak (area_cd, day, peak)
  select s.area_cd, (s.run_at at time zone 'Asia/Seoul')::date, max((s.pop_min + s.pop_max) / 2)
  from public.snapshots s
  where s.run_at >= (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')
    and s.pop_min is not null and s.pop_max is not null
  group by s.area_cd, (s.run_at at time zone 'Asia/Seoul')::date
  on conflict (area_cd, day) do update set peak = greatest(public.place_daily_peak.peak, excluded.peak);
$$;

-- 장소별 현재값, 직전값, 기준점. 기준점은 오늘 이전 같은 요일유형(평일 / 토·일·공휴일)의 일별 최대값 중 가장 큰 값이다.
create or replace function public.place_status()
returns table (
  area_cd text,
  area_nm text,
  category text,
  current_pop integer,
  previous_pop integer,
  ppltn_time timestamptz,
  congest_lvl smallint,
  run_at timestamptz,
  baseline integer,
  baseline_days integer
)
language sql
stable
as $$
  with today as (
    select (now() at time zone 'Asia/Seoul')::date as d
  ),
  grp as (
    select case
      when extract(isodow from t.d) in (6, 7) or exists (select 1 from public.holidays h where h.day = t.d) then 2
      else 1
    end as g
    from today t
  ),
  peaks as (
    select p.area_cd, max(p.peak) as baseline, count(*) as days
    from public.place_daily_peak p, today t, grp
    where p.day < t.d
      and (case
        when extract(isodow from p.day) in (6, 7) or exists (select 1 from public.holidays h where h.day = p.day) then 2
        else 1
      end) = grp.g
    group by p.area_cd
  )
  select pl.area_cd, pl.area_nm, pl.category,
         l.cur, l.prev, l.ppltn_time, l.congest_lvl, l.run_at,
         pk.baseline::integer, pk.days::integer
  from public.places pl
  left join lateral (
    select
      max(x.mid) filter (where x.rn = 1) as cur,
      max(x.mid) filter (where x.rn = 2) as prev,
      max(x.ppltn_time) filter (where x.rn = 1) as ppltn_time,
      max(x.congest_lvl) filter (where x.rn = 1) as congest_lvl,
      max(x.run_at) filter (where x.rn = 1) as run_at
    from (
      select (s.pop_min + s.pop_max) / 2 as mid, s.ppltn_time, s.congest_lvl, s.run_at,
             row_number() over (order by s.run_at desc) as rn
      from public.snapshots s
      where s.area_cd = pl.area_cd
        and s.run_at > now() - interval '3 hours'
        and s.pop_min is not null and s.pop_max is not null
      order by s.run_at desc
      limit 2
    ) x
  ) l on true
  left join peaks pk on pk.area_cd = pl.area_cd
  order by pl.area_cd;
$$;

revoke all on function public.refresh_today_peak(), public.place_status() from public, anon, authenticated;

-- 수집(:02)이 끝난 뒤 :04에 판정하고 푸시를 보낸다. 서울 01～04시는 수집하지 않으므로 건너뛴다.
select cron.schedule(
  'notify-visits',
  '4-59/5 0-15,20-23 * * *',
  $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/notify',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-collector-token', (select decrypted_secret from vault.decrypted_secrets where name = 'collector_token')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $job$
);
