-- 붐빔 알리미 수집기: 장소, 스냅샷, 수집 기록, 기준선 요약, 정리 작업, 5분 수집 스케줄
-- 용어: GLOSSARY.md (장소, 스냅샷, 수집 주기, 기준선). 결정: docs/decisions/crowd-data-collection.md

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- 장소(서울시 주요 121곳). 코드는 서울시 목록의 AREA_CD를 그대로 쓴다.
create table public.places (
  area_cd text primary key,
  area_nm text not null,
  category text not null,
  eng_nm text
);

insert into public.places (area_cd, area_nm, category, eng_nm) values
  ('POI001', '강남 MICE 관광특구', '관광특구', 'Gangnam MICE Special Tourist Zone'),
  ('POI002', '동대문 관광특구', '관광특구', 'Dongdaemun Fashion Town Special Tourist Zone'),
  ('POI003', '명동 관광특구', '관광특구', 'Myeong-dong Namdaemun Bukchang-dong Da-dong Mugyo-dong Special Tourist Zone'),
  ('POI004', '이태원 관광특구', '관광특구', 'Itaewon Special Tourist Zone'),
  ('POI005', '잠실 관광특구', '관광특구', 'Jamsil Special Tourist Zone'),
  ('POI006', '종로·청계 관광특구', '관광특구', 'Jongno Cheonggye Special Toruist Zone'),
  ('POI007', '홍대 관광특구', '관광특구', 'HongDae Culture &amp; Arts Special Tourist Zone'),
  ('POI008', '경복궁', '고궁·문화유산', 'Gyeongbokgung Palace'),
  ('POI009', '광화문·덕수궁', '고궁·문화유산', 'Gwanghwamun &amp; Deoksugung Palace'),
  ('POI010', '보신각', '고궁·문화유산', 'Bosingak'),
  ('POI011', '서울 암사동 유적', '고궁·문화유산', 'Amsa Prehistoric Settlement Site'),
  ('POI012', '창덕궁·종묘', '고궁·문화유산', 'Changdeokgung Palace &amp; Jongmyo Shrine'),
  ('POI013', '가산디지털단지역', '인구밀집지역', 'Gasan Digital Complex station'),
  ('POI014', '강남역', '인구밀집지역', 'Gangnam station'),
  ('POI015', '건대입구역', '인구밀집지역', 'Konkuk University station'),
  ('POI016', '고덕역', '인구밀집지역', 'Godeok station'),
  ('POI017', '고속터미널역', '인구밀집지역', 'Express Bus Terminal station'),
  ('POI018', '교대역', '인구밀집지역', 'Seoul National University of Education station'),
  ('POI019', '구로디지털단지역', '인구밀집지역', 'Guro Digital Complex station'),
  ('POI020', '구로역', '인구밀집지역', 'Guro station'),
  ('POI021', '군자역', '인구밀집지역', 'Gunja station'),
  ('POI023', '대림역', '인구밀집지역', 'Daerim station'),
  ('POI024', '동대문역', '인구밀집지역', 'Dongdaemun station'),
  ('POI025', '뚝섬역', '인구밀집지역', 'Ttukseom station'),
  ('POI026', '미아사거리역', '인구밀집지역', 'Miasageori station'),
  ('POI027', '발산역', '인구밀집지역', 'Balsan station'),
  ('POI029', '사당역', '인구밀집지역', 'Sadang station'),
  ('POI030', '삼각지역', '인구밀집지역', 'Samgakji station'),
  ('POI031', '서울대입구역', '인구밀집지역', 'Seoul National University station'),
  ('POI032', '서울식물원·마곡나루역', '인구밀집지역', 'Seoul Botanic Park·Magongnaru station'),
  ('POI033', '서울역', '인구밀집지역', 'Seoul station'),
  ('POI034', '선릉역', '인구밀집지역', 'Seolleung station'),
  ('POI035', '성신여대입구역', '인구밀집지역', 'Sungshin Women''s University station'),
  ('POI036', '수유역', '인구밀집지역', 'Suyu station'),
  ('POI037', '신논현역·논현역', '인구밀집지역', 'Sinnonhyeon·Nonhyeon station'),
  ('POI038', '신도림역', '인구밀집지역', 'Sindorim station'),
  ('POI039', '신림역', '인구밀집지역', 'Sillim station'),
  ('POI040', '신촌·이대역', '인구밀집지역', 'Sinchon·Ewha Womans University station'),
  ('POI041', '양재역', '인구밀집지역', 'Yangjae station'),
  ('POI042', '역삼역', '인구밀집지역', 'Yeoksam station'),
  ('POI043', '연신내역', '인구밀집지역', 'Yeonsinnae station'),
  ('POI044', '오목교역·목동운동장', '인구밀집지역', 'Omokgyo·Mok-dong Stadium station'),
  ('POI045', '왕십리역', '인구밀집지역', 'Wangsimni station'),
  ('POI046', '용산역', '인구밀집지역', 'Yongsan station'),
  ('POI047', '이태원역', '인구밀집지역', 'Itaewon station'),
  ('POI048', '장지역', '인구밀집지역', 'Jangji station'),
  ('POI049', '장한평역', '인구밀집지역', 'Janghanpyeong station'),
  ('POI050', '천호역', '인구밀집지역', 'Cheonho station'),
  ('POI051', '총신대입구(이수)역', '인구밀집지역', 'Chongshin University(Isu) station'),
  ('POI052', '충정로역', '인구밀집지역', 'Chungjeongno station'),
  ('POI053', '합정역', '인구밀집지역', 'Hapjeong station'),
  ('POI054', '혜화역', '인구밀집지역', 'Hyehwa station'),
  ('POI055', '홍대입구역(2호선)', '인구밀집지역', 'Hongik University station(Line 2)'),
  ('POI056', '회기역', '인구밀집지역', 'Hoegi station'),
  ('POI058', '가락시장', '발달상권', 'Garak Market'),
  ('POI059', '가로수길', '발달상권', 'Garosu-gil'),
  ('POI060', '광장(전통)시장', '발달상권', 'Gwangjang(Traditional) Market'),
  ('POI061', '김포공항', '발달상권', 'Gimpo Airport'),
  ('POI063', '노량진', '발달상권', 'Noryangjin'),
  ('POI064', '덕수궁길·정동길', '발달상권', 'Deoksugung-gil·Jeongdong-gil'),
  ('POI066', '북촌한옥마을', '발달상권', 'Bukchon Hanok Village'),
  ('POI067', '서촌', '발달상권', 'Seochon'),
  ('POI068', '성수카페거리', '발달상권', 'Seongsu Cafe Street'),
  ('POI070', '쌍문역', '인구밀집지역', 'Ssangmun-dong station'),
  ('POI071', '압구정로데오거리', '발달상권', 'Apgujeong Rodeo Street'),
  ('POI072', '여의도', '발달상권', 'Yeouido'),
  ('POI073', '연남동', '발달상권', 'Yeonnam-dong'),
  ('POI074', '영등포 타임스퀘어', '발달상권', 'Yeongdeungpo Time square'),
  ('POI076', '용리단길', '발달상권', 'Yongnidan-gil'),
  ('POI077', '이태원 앤틱가구거리', '발달상권', 'Itaewon Antiques street'),
  ('POI078', '인사동', '발달상권', 'Insa-dong'),
  ('POI079', '창동 신경제 중심지', '발달상권', 'Changdong New Economic Center'),
  ('POI080', '청담동 명품거리', '발달상권', 'Cheongdam-dong Luxury Fashion street'),
  ('POI081', '청량리 제기동 일대 전통시장', '발달상권', 'Traditional market in Cheongnyangni Jegi-dong'),
  ('POI082', '해방촌·경리단길', '발달상권', 'Haebangchon·Gyeongnidan-gil'),
  ('POI083', 'DDP(동대문디자인플라자)', '발달상권', 'DDP(Dongdaemun Design Plaza)'),
  ('POI084', 'DMC(디지털미디어시티)', '발달상권', 'DMC(Digital Media City)'),
  ('POI085', '강서한강공원', '공원', 'Gangseo Hangang Park'),
  ('POI086', '고척돔', '공원', 'Gocheok Dome'),
  ('POI087', '광나루한강공원', '공원', 'Gwangnaru Hangang Park'),
  ('POI088', '광화문광장', '공원', 'Gwanghwamun Square'),
  ('POI089', '국립중앙박물관·용산가족공원', '공원', 'The National Museum of Korea·Yongsan Family Park'),
  ('POI090', '난지한강공원', '공원', 'Nanji Hangang Park'),
  ('POI091', '남산공원', '공원', 'Namsan Park'),
  ('POI092', '노들섬', '공원', 'Nodeul island'),
  ('POI093', '뚝섬한강공원', '공원', 'Ttukseom Hangang Park'),
  ('POI094', '망원한강공원', '공원', 'Mangwon Hangang Park'),
  ('POI095', '반포한강공원', '공원', 'Banpo Hangang Park'),
  ('POI096', '북서울꿈의숲', '공원', 'Dream Forest'),
  ('POI098', '서리풀공원·몽마르뜨공원', '공원', 'Seoripul Park·Montmartre Park'),
  ('POI100', '서울대공원', '공원', 'Seoul Grand Park'),
  ('POI101', '서울숲공원', '공원', 'Seoul Forest'),
  ('POI102', '아차산', '공원', 'Achasan'),
  ('POI103', '양화한강공원', '공원', 'Yanghwa Hangang Park'),
  ('POI104', '어린이대공원', '공원', 'Children''s Grand Park'),
  ('POI105', '여의도한강공원', '공원', 'Yeouido Hangang Park'),
  ('POI106', '월드컵공원', '공원', 'World Cup Park'),
  ('POI107', '응봉산', '공원', 'Eungbongsan'),
  ('POI108', '이촌한강공원', '공원', 'Ichon Hangang Park'),
  ('POI109', '잠실종합운동장', '공원', 'Jamsil (Seoul) Sports Complex'),
  ('POI110', '잠실한강공원', '공원', 'Jamsil Hangang Park'),
  ('POI111', '잠원한강공원', '공원', 'Jamwon Hangang Park'),
  ('POI112', '청계산', '공원', 'Cheonggyesan'),
  ('POI114', '북창동 먹자골목', '발달상권', 'Bukchang-dong food alley'),
  ('POI115', '남대문시장', '발달상권', 'Namdaemun Market'),
  ('POI116', '익선동', '발달상권', 'Ikseon-dong'),
  ('POI117', '신정네거리역', '인구밀집지역', 'Shinjeongnegeori Station'),
  ('POI118', '잠실새내역', '인구밀집지역', 'Jamsil Saenae Station'),
  ('POI119', '잠실역', '인구밀집지역', 'Jamsil Station'),
  ('POI120', '잠실롯데타워·석촌호수', '발달상권', 'Jamsil Lotte Tower·SeokchonhosuLake'),
  ('POI121', '송리단길·호수단길', '발달상권', 'Songridan-gil·Hosudan-gil'),
  ('POI122', '신촌 스타광장', '발달상권', 'Shinchon Star Plaza'),
  ('POI123', '보라매공원', '공원', 'Boramae Park'),
  ('POI124', '서대문독립공원', '공원', 'Seodaemun Independence Park'),
  ('POI125', '안양천', '공원', 'Anyangcheon River'),
  ('POI126', '여의서로', '공원', 'Yeouiseoro'),
  ('POI127', '올림픽공원', '공원', 'Olympic Park'),
  ('POI128', '홍제폭포', '공원', 'Hongje Waterfall'),
  ('POI129', '송현녹지광장', '공원', 'Songhyeon Green Plaza'),
  ('POI130', '시의회 앞', '인구밀집지역', 'City Council'),
  ('POI131', '숭례문', '인구밀집지역', 'Sungnyemun Gate');

-- 스냅샷: 장소 한 곳을 한 번 호출해 받은 값. run_at은 호출 시각이 속한 5분 구간의 시작이다.
create table public.snapshots (
  area_cd text not null,
  run_at timestamptz not null,
  call_delay_s smallint not null,
  sub_stn_cnt smallint,
  bus_stn_cnt smallint,
  pop_min integer,
  pop_max integer,
  congest_lvl smallint,
  ppltn_time timestamptz,
  replace_yn boolean,
  sub_acml_on_min integer,
  sub_acml_on_max integer,
  sub_acml_off_min integer,
  sub_acml_off_max integer,
  sub_30m_on_min smallint,
  sub_30m_on_max smallint,
  sub_30m_off_min smallint,
  sub_30m_off_max smallint,
  sub_10m_on_min smallint,
  sub_10m_on_max smallint,
  sub_10m_off_min smallint,
  sub_10m_off_max smallint,
  sub_5m_on_min smallint,
  sub_5m_on_max smallint,
  sub_5m_off_min smallint,
  sub_5m_off_max smallint,
  bus_acml_on_min integer,
  bus_acml_on_max integer,
  bus_acml_off_min integer,
  bus_acml_off_max integer,
  bus_30m_on_min smallint,
  bus_30m_on_max smallint,
  bus_30m_off_min smallint,
  bus_30m_off_max smallint,
  bus_10m_on_min smallint,
  bus_10m_on_max smallint,
  bus_10m_off_min smallint,
  bus_10m_off_max smallint,
  bus_5m_on_min smallint,
  bus_5m_on_max smallint,
  bus_5m_off_min smallint,
  bus_5m_off_max smallint,
  primary key (area_cd, run_at)
);
create index snapshots_run_at_idx on public.snapshots (run_at);

-- 수집 기록: 회차마다 성공·실패 장소 수와 걸린 시간
create table public.collection_runs (
  run_at timestamptz primary key,
  started_at timestamptz not null,
  finished_at timestamptz not null,
  duration_ms integer not null,
  ok_count smallint not null,
  fail_count smallint not null,
  failed_area_cds text[] not null default '{}',
  anomalous boolean not null default false
);

-- 공휴일: 공개 API(date.nager.at)의 2026-12～2027 값을 넣었다. 대체공휴일 일부가 공식과 다를 수 있다.
-- 공식 출처는 공공데이터포털 특일정보(15012690)이며 키가 생기면 이 표를 그 값으로 바꾼다. 2027년 말 전에 다시 채워야 한다.
create table public.holidays (
  day date primary key,
  name text not null
);
insert into public.holidays (day, name) values
  ('2026-12-25', '크리스마스'),
  ('2027-01-01', '새해'),
  ('2027-02-06', '설날'),
  ('2027-02-08', '설날'),
  ('2027-02-09', '설날'),
  ('2027-03-01', '3·1절'),
  ('2027-05-03', '노동절'),
  ('2027-05-05', '어린이날'),
  ('2027-05-13', '부처님 오신 날'),
  ('2027-06-06', '현충일'),
  ('2027-07-19', '제헌절'),
  ('2027-08-16', '광복절'),
  ('2027-09-14', '추석'),
  ('2027-09-15', '추석'),
  ('2027-09-16', '추석'),
  ('2027-10-04', '개천절'),
  ('2027-10-11', '한글날'),
  ('2027-12-27', '크리스마스');

-- 기준선 요약: 월 × 장소 × 요일유형 × 5분 슬롯. 원시 스냅샷이 삭제된 뒤에도 남는다.
-- day_type: 1 평일, 2 토요일, 3 일요일·공휴일. slot: 서울 시각 하루를 5분으로 나눈 0～287.
-- off10 / on10: 지하철+버스 최근 10분 하차 / 승차의 범위 중앙값.
create table public.baseline_summary (
  area_cd text not null,
  period_month date not null,
  day_type smallint not null,
  slot smallint not null,
  n integer not null,
  off10_median real,
  off10_mad real,
  on10_median real,
  on10_mad real,
  primary key (area_cd, period_month, day_type, slot)
);

alter table public.places enable row level security;
alter table public.snapshots enable row level security;
alter table public.collection_runs enable row level security;
alter table public.holidays enable row level security;
alter table public.baseline_summary enable row level security;
revoke all on public.places, public.snapshots, public.collection_runs, public.holidays, public.baseline_summary
  from anon, authenticated;

-- 요약 만들기: 원시 스냅샷에서 월별 기준선을 계산해 올린다. 표본이 줄어들면 덮어쓰지 않는다.
create or replace function public.rollup_baseline()
returns void
language sql
security invoker
set search_path = ''
as $$
  with base as (
    select
      s.area_cd,
      date_trunc('month', s.run_at at time zone 'Asia/Seoul')::date as period_month,
      case
        when h.day is not null or extract(isodow from s.run_at at time zone 'Asia/Seoul') = 7 then 3
        when extract(isodow from s.run_at at time zone 'Asia/Seoul') = 6 then 2
        else 1
      end::smallint as day_type,
      (floor((extract(hour from s.run_at at time zone 'Asia/Seoul') * 60
            + extract(minute from s.run_at at time zone 'Asia/Seoul')) / 5))::smallint as slot,
      case when s.sub_10m_off_min is null and s.bus_10m_off_min is null then null
           else (coalesce(s.sub_10m_off_min + s.sub_10m_off_max, 0) + coalesce(s.bus_10m_off_min + s.bus_10m_off_max, 0)) / 2.0 end as off10,
      case when s.sub_10m_on_min is null and s.bus_10m_on_min is null then null
           else (coalesce(s.sub_10m_on_min + s.sub_10m_on_max, 0) + coalesce(s.bus_10m_on_min + s.bus_10m_on_max, 0)) / 2.0 end as on10
    from public.snapshots s
    left join public.holidays h on h.day = (s.run_at at time zone 'Asia/Seoul')::date
  ),
  med as (
    select area_cd, period_month, day_type, slot,
      count(*) as n,
      percentile_cont(0.5) within group (order by off10) as off10_median,
      percentile_cont(0.5) within group (order by on10) as on10_median
    from base
    group by area_cd, period_month, day_type, slot
  ),
  mad as (
    select b.area_cd, b.period_month, b.day_type, b.slot,
      percentile_cont(0.5) within group (order by abs(b.off10 - m.off10_median)) as off10_mad,
      percentile_cont(0.5) within group (order by abs(b.on10 - m.on10_median)) as on10_mad
    from base b
    join med m using (area_cd, period_month, day_type, slot)
    group by b.area_cd, b.period_month, b.day_type, b.slot
  )
  insert into public.baseline_summary
    (area_cd, period_month, day_type, slot, n, off10_median, off10_mad, on10_median, on10_mad)
  select m.area_cd, m.period_month, m.day_type, m.slot, m.n,
         m.off10_median, d.off10_mad, m.on10_median, d.on10_mad
  from med m
  join mad d using (area_cd, period_month, day_type, slot)
  on conflict (area_cd, period_month, day_type, slot) do update set
    n = excluded.n,
    off10_median = excluded.off10_median,
    off10_mad = excluded.off10_mad,
    on10_median = excluded.on10_median,
    on10_mad = excluded.on10_mad
  where excluded.n >= public.baseline_summary.n;
$$;

-- 매일: 요약을 먼저 올리고, 60일이 지난 스냅샷을 지운다.
create or replace function public.maintain_collector()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform public.rollup_baseline();
  delete from public.snapshots where run_at < now() - interval '60 days';
  delete from public.collection_runs where run_at < now() - interval '400 days';
end;
$$;
revoke execute on function public.rollup_baseline(), public.maintain_collector() from public, anon, authenticated;

-- 스케줄(UTC). 서울 05:02～00:57에 5분마다 수집(서울 01:00～04:59 제외), 서울 04:30에 정리.
-- 프로젝트 주소와 수집 토큰은 Vault(project_url, collector_token)에서 읽는다.
select cron.schedule(
  'collect-citydata',
  '2-59/5 0-15,20-23 * * *',
  $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/collect',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-collector-token', (select decrypted_secret from vault.decrypted_secrets where name = 'collector_token')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $job$
);

select cron.schedule('maintain-collector', '30 19 * * *', $job$ select public.maintain_collector(); $job$);
