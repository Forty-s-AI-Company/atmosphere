-- ============================================================================
-- Supabase 每週自動維護與保活 (Keep-Alive) SQL 腳本
-- 請於 Supabase Dashboard -> SQL Editor 貼上並執行一次
-- 搭配 .github/workflows/supabase-maintenance.yml 定時執行
-- ============================================================================

-- 1. 維護執行紀錄表（僅限 service_role / 內部 RPC 寫入，不開放前端直接讀取）
create table if not exists public.maintenance_logs (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  deleted_expired_sessions integer not null default 0,
  pruned_old_logs integer not null default 0,
  air_cases_count integer not null default 0,
  partners_count integer not null default 0,
  note text not null default 'scheduled_maintenance'
);

alter table public.maintenance_logs enable row level security;
-- 不建立 anon / authenticated 的 SELECT/INSERT/DELETE policy，避免內部統計資訊外洩

-- 2. 安全維護函式（僅限 service_role 呼叫）
create or replace function public.run_scheduled_maintenance()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted_sessions integer := 0;
  v_pruned_logs integer := 0;
  v_air_cases_count integer := 0;
  v_partners_count integer := 0;
  v_ran_at timestamptz := now();
begin
  -- 任務一：清理已過期的夥伴登入 Session，避免資料表持續膨脹
  delete from public.partner_sessions
  where expires_at <= v_ran_at;
  get diagnostics v_deleted_sessions = row_count;

  -- 任務二：清理 90 天前的舊維護紀錄
  delete from public.maintenance_logs
  where ran_at < (v_ran_at - interval '90 days');
  get diagnostics v_pruned_logs = row_count;

  -- 任務三：統計目前案例數與夥伴數（產生真實 PostgreSQL 讀取活動）
  select count(*)::integer into v_air_cases_count from public.air_cases;
  select count(*)::integer into v_partners_count from public.partners;

  -- 任務四：寫入本次維護快照（確保即使無過期資料也有真實寫入活動）
  insert into public.maintenance_logs (
    ran_at,
    deleted_expired_sessions,
    pruned_old_logs,
    air_cases_count,
    partners_count,
    note
  )
  values (
    v_ran_at,
    v_deleted_sessions,
    v_pruned_logs,
    v_air_cases_count,
    v_partners_count,
    'scheduled_maintenance'
  );

  return jsonb_build_object(
    'ok', true,
    'ranAt', v_ran_at,
    'deletedExpiredSessions', v_deleted_sessions,
    'prunedOldLogs', v_pruned_logs,
    'airCasesCount', v_air_cases_count,
    'partnersCount', v_partners_count
  );
end;
$$;

-- 嚴格限制僅 service_role 可執行此維護函式
revoke all on function public.run_scheduled_maintenance() from public, anon, authenticated;
grant execute on function public.run_scheduled_maintenance() to service_role;
