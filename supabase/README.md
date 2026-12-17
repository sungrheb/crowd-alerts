# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## 붐빔 알리미 수집기 준비

새 프로젝트에 마이그레이션을 적용하기 전에 아래를 먼저 준비해야 5분 수집이 동작합니다. 값은 저장소에 적지 않습니다.

- Edge Function 비밀 값: `SEOUL_API_KEY`(서울 열린데이터광장 일반 인증키), `COLLECTOR_TOKEN`(임의의 긴 문자열). `supabase secrets set`으로 등록합니다.
- Vault 항목: `project_url`(프로젝트 주소), `collector_token`(위 `COLLECTOR_TOKEN`과 같은 값). `select vault.create_secret('값', '이름')`으로 만듭니다.
- 함수 배포: `supabase functions deploy collect --no-verify-jwt --use-api`. 인증은 `x-collector-token` 헤더로 합니다.

## 방문 예정 알림 준비

`notify` 함수는 5분마다 방문 예정 장소를 판정해 웹 푸시를 보냅니다.

- Supabase 비밀 값: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`(`mailto:` 주소). 키 쌍은 `npx.cmd web-push generate-vapid-keys`로 한 번만 만듭니다. 공개 키와 개인 키는 같은 출력의 한 쌍이어야 합니다.
- Vercel 환경변수: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`(위 공개 키와 같은 값), `SUPABASE_URL`, `SUPABASE_SECRET_KEY`(Secret 유형).
- 배포: `npx.cmd supabase functions deploy notify --use-api --no-verify-jwt`
- 비밀 값 이름만 `supabase secrets set 이름=값`으로 넣습니다. 예시의 한글 자리표시를 지우지 않고 실행하면 가짜 값이 등록되어 `notify`가 500으로 실패합니다.
