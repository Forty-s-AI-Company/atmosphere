-- ============================================================================
-- 空氣清淨機出風口實測見證資料庫 - Supabase 初始化腳本
-- 請於 Supabase Dashboard -> SQL Editor 貼上並執行一次
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- 1. 夥伴帳號資料表（密碼加鹽雜湊儲存，不開放前端直接讀取）
create table if not exists public.partners (
  partner_id text primary key,
  name text not null,
  line_url text,
  invite_code text,
  password_salt text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

alter table public.partners add column if not exists invite_code text;

alter table public.partners enable row level security;
-- 故意不建立 SELECT/INSERT/DELETE policy，全面封鎖直接讀取密碼雜湊

-- 1.5 團隊註冊邀請碼表（不開放前端直接讀取，僅透過安全 RPC 驗證與 ADMIN 管理）
create table if not exists public.invite_codes (
  code text primary key,
  label text,
  is_active boolean not null default true,
  used_count int not null default 0,
  max_uses int,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.invite_codes enable row level security;

insert into public.invite_codes (code, label, is_active)
values ('9826515', '團隊預設邀請碼', true)
on conflict (code) do nothing;

-- 2. 夥伴登入 Session Token 表（不開放前端直接讀取）
create table if not exists public.partner_sessions (
  token text primary key,
  partner_id text not null references public.partners(partner_id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days')
);

alter table public.partner_sessions enable row level security;

-- 3. 實測見證案例資料表（公開可讀，寫入與刪除需透過安全 RPC 驗證 Token）
create table if not exists public.air_cases (
  id text primary key,
  scenario text not null check (scenario in ('competitor_vs_amway', 'three_stage', 'amway_only')),
  city text not null,
  district text not null,
  brand_alias text not null,
  filter_age text not null,
  odor_description text not null,
  flags jsonb not null default '{}'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  test_date date not null default current_date,
  stages jsonb not null default '[]'::jsonb,
  filter_comparison jsonb,
  is_default_sample boolean not null default false,
  reporter_partner_id text references public.partners(partner_id) on delete set null,
  reporter_name text,
  reporter_line_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_air_cases_created_at on public.air_cases (created_at desc);

alter table public.air_cases enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.air_cases to anon, authenticated;

drop policy if exists "Allow public read air_cases" on public.air_cases;
create policy "Allow public read air_cases"
  on public.air_cases
  for select
  to anon, authenticated
  using (true);

-- 4. 安全 RPC：夥伴註冊（需驗證有效團隊邀請碼）
drop function if exists public.register_partner(text, text, text, text);
create or replace function public.register_partner(
  p_name text,
  p_partner_id text,
  p_password text,
  p_line_url text default null,
  p_invite_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_partner_id text := upper(btrim(coalesce(p_partner_id, '')));
  v_line_url text := nullif(btrim(coalesce(p_line_url, '')), '');
  v_invite_code text := upper(btrim(coalesce(p_invite_code, '')));
  v_matched_code text;
  v_salt text;
  v_hash text;
  v_token text;
  v_created_at timestamptz;
begin
  if v_invite_code = '' then
    raise exception '請輸入團隊邀請碼';
  end if;

  select code into v_matched_code
  from public.invite_codes
  where upper(code) = v_invite_code
    and is_active = true
    and (expires_at is null or expires_at > now())
    and (max_uses is null or used_count < max_uses)
  for update;

  if not found then
    raise exception '團隊邀請碼無效或已停用，請向推薦夥伴索取最新邀請碼';
  end if;

  if v_name = '' then
    raise exception '請輸入夥伴姓名';
  end if;

  if v_partner_id !~ '^[A-Z0-9_-]{2,32}$' then
    raise exception '夥伴編號請輸入 2～32 碼英數字（可含 - 或 _）';
  end if;

  if length(coalesce(p_password, '')) < 6 then
    raise exception '密碼長度至少需 6 個字元';
  end if;

  if v_line_url is not null and v_line_url !~* '^https?://' then
    raise exception 'LINE 連結僅支援 http 或 https 開頭的網址';
  end if;

  if exists (select 1 from public.partners where partner_id = v_partner_id) then
    raise exception '夥伴編號「%」已被註冊，請直接登入或更換編號', v_partner_id;
  end if;

  v_salt := encode(gen_random_bytes(16), 'hex');
  v_hash := encode(digest(v_salt || ':' || p_password, 'sha256'), 'hex');
  v_token := encode(gen_random_bytes(24), 'hex');

  update public.invite_codes
  set used_count = used_count + 1
  where code = v_matched_code;

  insert into public.partners (partner_id, name, line_url, invite_code, password_salt, password_hash)
  values (v_partner_id, v_name, v_line_url, v_matched_code, v_salt, v_hash)
  returning created_at into v_created_at;

  insert into public.partner_sessions (token, partner_id)
  values (v_token, v_partner_id);

  return jsonb_build_object(
    'sessionToken', v_token,
    'profile', jsonb_build_object(
      'partnerId', v_partner_id,
      'name', v_name,
      'lineUrl', v_line_url,
      'createdAt', v_created_at
    )
  );
end;
$$;

-- 5. 安全 RPC：夥伴登入
create or replace function public.login_partner(
  p_partner_id text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_partner_id text := upper(btrim(coalesce(p_partner_id, '')));
  v_partner public.partners%rowtype;
  v_attempt_hash text;
  v_token text;
begin
  if v_partner_id = '' or coalesce(p_password, '') = '' then
    raise exception '請輸入夥伴編號與密碼';
  end if;

  select * into v_partner
  from public.partners
  where partner_id = v_partner_id;

  if not found then
    raise exception '查無此夥伴編號，請先註冊或確認編號是否正確';
  end if;

  v_attempt_hash := encode(digest(v_partner.password_salt || ':' || p_password, 'sha256'), 'hex');
  if v_attempt_hash <> v_partner.password_hash then
    raise exception '密碼不正確，請再試一次';
  end if;

  v_token := encode(gen_random_bytes(24), 'hex');
  insert into public.partner_sessions (token, partner_id)
  values (v_token, v_partner.partner_id);

  return jsonb_build_object(
    'sessionToken', v_token,
    'profile', jsonb_build_object(
      'partnerId', v_partner.partner_id,
      'name', v_partner.name,
      'lineUrl', v_partner.line_url,
      'createdAt', v_partner.created_at
    )
  );
end;
$$;

-- 6. 安全 RPC：登出撤銷 Token
create or replace function public.logout_partner(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.partner_sessions where token = p_token;
end;
$$;

-- 7. 安全 RPC：驗證目前 Session Token 是否有效
create or replace function public.get_partner_by_token(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_partner public.partners%rowtype;
begin
  select p.* into v_partner
  from public.partner_sessions s
  join public.partners p on p.partner_id = s.partner_id
  where s.token = p_token
    and s.expires_at > now();

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'partnerId', v_partner.partner_id,
    'name', v_partner.name,
    'lineUrl', v_partner.line_url,
    'createdAt', v_partner.created_at
  );
end;
$$;

-- 8. 安全 RPC：發布實測案例（自動由 Token 綁定實測夥伴身份）
create or replace function public.create_air_case(
  p_token text,
  p_case jsonb
)
returns public.air_cases
language plpgsql
security definer
set search_path = public
as $$
declare
  v_partner public.partners%rowtype;
  v_inserted public.air_cases%rowtype;
begin
  select p.* into v_partner
  from public.partner_sessions s
  join public.partners p on p.partner_id = s.partner_id
  where s.token = p_token
    and s.expires_at > now();

  if not found then
    raise exception '登入已過期或無效，請重新登入夥伴帳號';
  end if;

  insert into public.air_cases (
    id,
    scenario,
    city,
    district,
    brand_alias,
    filter_age,
    odor_description,
    flags,
    tags,
    test_date,
    stages,
    filter_comparison,
    is_default_sample,
    reporter_partner_id,
    reporter_name,
    reporter_line_url
  )
  values (
    coalesce(nullif(p_case->>'id', ''), 'case-' || floor(extract(epoch from now()) * 1000)::text),
    p_case->>'scenario',
    p_case->'location'->>'city',
    p_case->'location'->>'district',
    p_case->>'brandAlias',
    p_case->>'filterAge',
    p_case->>'odorDescription',
    coalesce(p_case->'flags', '{}'::jsonb),
    coalesce(p_case->'tags', '[]'::jsonb),
    coalesce((p_case->>'testDate')::date, current_date),
    coalesce(p_case->'stages', '[]'::jsonb),
    p_case->'filterComparison',
    false,
    v_partner.partner_id,
    v_partner.name,
    v_partner.line_url
  )
  returning * into v_inserted;

  return v_inserted;
end;
$$;

-- 9. 安全 RPC：刪除本人發布（或 ADMIN 管理員刪除全站）的實測案例
create or replace function public.delete_air_case(
  p_token text,
  p_case_id text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_partner_id text;
  v_deleted_count int;
begin
  select s.partner_id into v_partner_id
  from public.partner_sessions s
  where s.token = p_token
    and s.expires_at > now();

  if not found then
    raise exception '登入已過期或無效，請重新登入夥伴帳號';
  end if;

  delete from public.air_cases
  where id = p_case_id
    and is_default_sample = false
    and (
      reporter_partner_id = v_partner_id
      or upper(v_partner_id) = 'ADMIN'
    );

  get diagnostics v_deleted_count = row_count;
  return v_deleted_count > 0;
end;
$$;

-- 9.5 安全 RPC：編輯本人發布（或 ADMIN 管理員編輯全站並保留原回報者資訊）的實測案例
create or replace function public.update_air_case(
  p_token text,
  p_case_id text,
  p_case jsonb
)
returns public.air_cases
language plpgsql
security definer
set search_path = public
as $$
declare
  v_partner public.partners%rowtype;
  v_updated public.air_cases%rowtype;
begin
  select p.* into v_partner
  from public.partner_sessions s
  join public.partners p on p.partner_id = s.partner_id
  where s.token = p_token
    and s.expires_at > now();

  if not found then
    raise exception '登入已過期或無效，請重新登入夥伴帳號';
  end if;

  update public.air_cases
  set
    scenario = p_case->>'scenario',
    city = p_case->'location'->>'city',
    district = p_case->'location'->>'district',
    brand_alias = p_case->>'brandAlias',
    filter_age = p_case->>'filterAge',
    odor_description = p_case->>'odorDescription',
    flags = coalesce(p_case->'flags', '{}'::jsonb),
    tags = coalesce(p_case->'tags', '[]'::jsonb),
    test_date = coalesce((p_case->>'testDate')::date, test_date),
    stages = coalesce(p_case->'stages', '[]'::jsonb),
    filter_comparison = p_case->'filterComparison',
    reporter_name = case
      when reporter_partner_id = v_partner.partner_id then v_partner.name
      else reporter_name
    end,
    reporter_line_url = case
      when reporter_partner_id = v_partner.partner_id then v_partner.line_url
      else reporter_line_url
    end
  where id = p_case_id
    and is_default_sample = false
    and (
      reporter_partner_id = v_partner.partner_id
      or upper(v_partner.partner_id) = 'ADMIN'
    )
  returning * into v_updated;

  if not found then
    raise exception '找不到此實測案例或您無編輯權限';
  end if;

  return v_updated;
end;
$$;

-- 9.6 安全 RPC：依夥伴編號公開查詢姓名與 LINE 連結（不含密碼雜湊）
create or replace function public.get_partner_contact(p_partner_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_partner public.partners%rowtype;
begin
  select * into v_partner
  from public.partners
  where partner_id = upper(btrim(coalesce(p_partner_id, '')));

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'partnerId', v_partner.partner_id,
    'name', v_partner.name,
    'lineUrl', v_partner.line_url
  );
end;
$$;

-- 9.7 安全 RPC：已登入夥伴更新個人 LINE 加好友連結
create or replace function public.update_partner_line_url(
  p_token text,
  p_line_url text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_partner_id text;
  v_line_url text := nullif(btrim(coalesce(p_line_url, '')), '');
  v_partner public.partners%rowtype;
begin
  select s.partner_id into v_partner_id
  from public.partner_sessions s
  where s.token = p_token
    and s.expires_at > now();

  if not found then
    raise exception '登入已過期或無效，請重新登入夥伴帳號';
  end if;

  if v_line_url is not null and v_line_url !~* '^https?://' then
    raise exception 'LINE 連結僅支援 http 或 https 開頭的網址';
  end if;

  update public.partners
  set line_url = v_line_url
  where partner_id = v_partner_id
  returning * into v_partner;

  return jsonb_build_object(
    'partnerId', v_partner.partner_id,
    'name', v_partner.name,
    'lineUrl', v_partner.line_url,
    'createdAt', v_partner.created_at
  );
end;
$$;

-- 9.8 安全 RPC：ADMIN 查詢團隊邀請碼列表
create or replace function public.admin_list_invite_codes(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_partner_id text;
  v_items jsonb;
begin
  select s.partner_id into v_partner_id
  from public.partner_sessions s
  where s.token = p_token
    and s.expires_at > now();

  if not found or upper(v_partner_id) <> 'ADMIN' then
    raise exception '僅系統管理員（ADMIN）可管理邀請碼';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'code', code,
        'label', coalesce(label, ''),
        'isActive', is_active,
        'usedCount', used_count,
        'createdAt', created_at
      )
      order by is_active desc, created_at desc
    ),
    '[]'::jsonb
  )
  into v_items
  from public.invite_codes;

  return v_items;
end;
$$;

-- 9.9 安全 RPC：ADMIN 新增或更新邀請碼啟用狀態
create or replace function public.admin_upsert_invite_code(
  p_token text,
  p_code text,
  p_label text default null,
  p_is_active boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_partner_id text;
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_label text := nullif(btrim(coalesce(p_label, '')), '');
  v_row public.invite_codes%rowtype;
begin
  select s.partner_id into v_partner_id
  from public.partner_sessions s
  where s.token = p_token
    and s.expires_at > now();

  if not found or upper(v_partner_id) <> 'ADMIN' then
    raise exception '僅系統管理員（ADMIN）可管理邀請碼';
  end if;

  if v_code !~ '^[A-Z0-9_-]{2,32}$' then
    raise exception '邀請碼請輸入 2～32 碼英數字（可含 - 或 _）';
  end if;

  insert into public.invite_codes (code, label, is_active)
  values (v_code, v_label, coalesce(p_is_active, true))
  on conflict (code) do update set
    label = coalesce(excluded.label, public.invite_codes.label),
    is_active = excluded.is_active
  returning * into v_row;

  return jsonb_build_object(
    'code', v_row.code,
    'label', coalesce(v_row.label, ''),
    'isActive', v_row.is_active,
    'usedCount', v_row.used_count,
    'createdAt', v_row.created_at
  );
end;
$$;

-- 10. 開放前端呼叫安全 RPC
grant execute on function public.register_partner(text, text, text, text, text) to anon, authenticated;
grant execute on function public.admin_list_invite_codes(text) to anon, authenticated;
grant execute on function public.admin_upsert_invite_code(text, text, text, boolean) to anon, authenticated;
grant execute on function public.login_partner(text, text) to anon, authenticated;
grant execute on function public.logout_partner(text) to anon, authenticated;
grant execute on function public.get_partner_by_token(text) to anon, authenticated;
grant execute on function public.get_partner_contact(text) to anon, authenticated;
grant execute on function public.update_partner_line_url(text, text) to anon, authenticated;
grant execute on function public.create_air_case(text, jsonb) to anon, authenticated;
grant execute on function public.update_air_case(text, text, jsonb) to anon, authenticated;
grant execute on function public.delete_air_case(text, text) to anon, authenticated;

-- 11. 實測照片 Storage Bucket（公開讀取、限制 5MB 與圖片格式）
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'case-images',
  'case-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public read case images" on storage.objects;
create policy "Public read case images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'case-images');

drop policy if exists "Allow upload case images" on storage.objects;
create policy "Allow upload case images"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'case-images');

-- 12. 高血壓與體重管理預留資料表（預設全面啟用 RLS 且不開放任何公開讀寫，待欄位定案後另建安全 RPC）
create table if not exists public.bp_records (
  id text primary key,
  reporter_partner_id text references public.partners(partner_id) on delete set null,
  is_public boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bp_records enable row level security;

create table if not exists public.weight_records (
  id text primary key,
  reporter_partner_id text references public.partners(partner_id) on delete set null,
  is_public boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.weight_records enable row level security;
