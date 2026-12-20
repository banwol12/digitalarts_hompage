-- 관리자 로그인 보안 강화: Supabase Auth + RLS(행 단위 보안) 정책
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여넣고 Run. 여러 번 실행해도 됩니다.
--
-- 결과
--   · 누구나(anon): 공개·승인된 작품과 사이트 정보 읽기, 작품을 "검토 대기 · 비공개" 로만 제출,
--                   portfolio 버킷의 submissions/ 폴더에만 파일 올리기
--   · admins 표에 등록된 이메일로 로그인한 계정: 작품 전체 읽기·추가·수정·승인·반려·순서 변경·삭제,
--                   사이트 정보 저장, portfolio 버킷 전체 관리
--
-- 주의: works · site 표에 지금 걸려 있는 정책은 이름과 상관없이 모두 지우고 아래 정책으로 바꿉니다.
--       (예전 정책 중 anon 쓰기를 허용하는 것이 남아 있으면 RLS 가 의미 없어지기 때문)

-- 1) 관리자 명단 ------------------------------------------------------------
create table if not exists public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- admins 표에는 정책을 두지 않아 API(anon · 로그인 사용자)로는 읽기·쓰기 모두 불가. 명단은 SQL Editor 에서만 관리.
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'admins' loop
    execute format('drop policy %I on public.admins', p.policyname);
  end loop;
end $$;

-- 2) 지금 로그인한 사람이 관리자인가 ----------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(auth.role() = 'authenticated', false)
     and exists (
       select 1 from public.admins a
       where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
     );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 3) works --------------------------------------------------------------------
alter table public.works enable row level security;
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'works' loop
    execute format('drop policy %I on public.works', p.policyname);
  end loop;
end $$;

create policy "works: 공개 작품 읽기" on public.works
  for select to anon, authenticated
  using (published = true and coalesce(status, 'approved') = 'approved');

create policy "works: 관리자 전체 읽기" on public.works
  for select to authenticated
  using (public.is_admin());

create policy "works: 학생 제출은 검토 대기로만" on public.works
  for insert to anon, authenticated
  with check (status = 'pending' and published = false);

create policy "works: 관리자 추가" on public.works
  for insert to authenticated
  with check (public.is_admin());

create policy "works: 관리자 수정" on public.works
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "works: 관리자 삭제" on public.works
  for delete to authenticated
  using (public.is_admin());

-- 4) site ---------------------------------------------------------------------
alter table public.site enable row level security;
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'site' loop
    execute format('drop policy %I on public.site', p.policyname);
  end loop;
end $$;

create policy "site: 누구나 읽기" on public.site
  for select to anon, authenticated
  using (true);

create policy "site: 관리자 쓰기" on public.site
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5) subscribers (있을 때만) — 누구나 구독 등록만, 목록은 아무도 API 로 못 읽음 ---------
do $$
declare p record;
begin
  if to_regclass('public.subscribers') is not null then
    execute 'alter table public.subscribers enable row level security';
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'subscribers' loop
      execute format('drop policy %I on public.subscribers', p.policyname);
    end loop;
    execute $p$create policy "subscribers: 누구나 등록" on public.subscribers for insert to anon, authenticated with check (true)$p$;
    execute $p$create policy "subscribers: 관리자 읽기" on public.subscribers for select to authenticated using (public.is_admin())$p$;
  end if;
end $$;

-- 6) 저장소 portfolio 버킷 -------------------------------------------------------
-- 버킷이 공개(public)라 공개 주소로 보는 데는 정책이 필요 없습니다.
-- storage.objects 의 다른 버킷 정책은 건드리지 않도록, 여기서 만드는 이름만 지우고 다시 만듭니다.
-- 예전에 portfolio 버킷에 anon 쓰기를 허용한 정책이 있다면 대시보드 > Storage > Policies 에서 직접 지워야 합니다.
drop policy if exists "portfolio: 학생 제출 파일 올리기" on storage.objects;
drop policy if exists "portfolio: 관리자 전체" on storage.objects;

create policy "portfolio: 학생 제출 파일 올리기" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = 'submissions');

create policy "portfolio: 관리자 전체" on storage.objects
  for all to authenticated
  using (bucket_id = 'portfolio' and public.is_admin())
  with check (bucket_id = 'portfolio' and public.is_admin());

-- 7) 관리자 등록 — 아래 이메일을 Authentication > Users 에서 만든 계정 이메일로 바꿔 실행 ---------
-- insert into public.admins (email) values ('관리자이메일@example.com') on conflict do nothing;
