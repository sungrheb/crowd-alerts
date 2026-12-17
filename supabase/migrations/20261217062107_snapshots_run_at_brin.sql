-- 60일치를 무료 용량(500MB)에 넣기 위해 run_at 인덱스를 BRIN으로 바꾼다.
-- 스냅샷은 시간 순서로 쌓이므로 삭제 범위 조회에는 BRIN으로 충분하고, 크기는 btree의 수천분의 일이다.
drop index if exists public.snapshots_run_at_idx;
create index snapshots_run_at_brin on public.snapshots using brin (run_at);
