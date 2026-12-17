-- 판정 함수는 서버 키(service_role)로만 호출한다. 앞선 revoke가 service_role의 실행 권한까지 막지 않도록 명시한다.
grant execute on function public.refresh_today_peak(), public.place_status() to service_role;
