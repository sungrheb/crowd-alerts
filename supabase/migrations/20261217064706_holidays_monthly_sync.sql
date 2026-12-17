-- 공휴일을 공식 출처(공공데이터포털 특일정보)로 매월 맞춘다. 대체공휴일·임시공휴일 지정이 달 중에 생기기 때문이다.
-- 함수 sync-holidays가 DATA_GO_KR_KEY 비밀 값을 쓴다. 매일 서울 04:10에 깨어나 서울 날짜가 1일일 때만 호출한다.
select cron.schedule(
  'sync-holidays',
  '10 19 * * *',
  $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/sync-holidays',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-collector-token', (select decrypted_secret from vault.decrypted_secrets where name = 'collector_token')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  )
  where extract(day from (now() at time zone 'Asia/Seoul')) = 1;
  $job$
);
