-- ════════════════════════════════════════════════════════════════════
--  디지털아트전공 홈페이지 — Supabase 스키마 (코드에서 거꾸로 추론한 판)
-- ════════════════════════════════════════════════════════════════════
--  ⚠ 이 파일은 실제 Supabase 프로젝트에서 내보낸 것이 아닙니다.
--    src/lib/portfolioApi.js · src/lib/api.js · src/pages/vanilla/*.js 가
--    테이블·저장소를 어떻게 읽고 쓰는지 보고 2026-12-20 에 다시 만든 것입니다.
--    컬럼 타입, 기본값, 제약, 특히 권한 정책(RLS)은 운영 DB 와 다를 수 있습니다.
--    운영 DB 의 진짜 스키마를 내보내면(아래 README 안내) 이 파일을 그것으로 바꾸세요.
--
--  [추론] 표시가 붙은 줄은 코드에 근거가 약해 짐작으로 채운 부분입니다.
--  여러 번 실행해도 되도록 if not exists / drop policy if exists 로 썼습니다.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;   -- gen_random_uuid()


-- ── 1. works : 학생 작품 ─────────────────────────────────────────────
--  공개 사이트(/works, 홈 Students 칸)는 published = true 이면서 status = 'approved' 인 것만 REST 로 읽는다.
--  /submit 은 status = 'pending', published = false 로 insert, /admin 은 upsert(승인·수정·순서)와 delete.
create table if not exists public.works (
  id              uuid primary key default gen_random_uuid(),   -- [추론] 코드는 id 를 보내지 않고 서버가 만든 값을 받는다
  sort            integer     not null default 0,                -- 게시 순서 (관리자 ▲▼). 화면의 001… 번호는 이 순서로 계산
  slug            text        not null unique,                   -- 주소용. 제출은 'sub-…', 관리자 생성은 'work-001'. [추론] unique
  title           text        not null default '',
  student         text        not null default '',
  category        text        not null default 'installation'
                    check (category in ('installation', 'mapping', 'animation', 'vfx', 'game')),   -- [추론] check 제약
  zone            text        not null default 'current'
                    check (zone in ('current', 'alumni')),       -- 재학생/졸업생 (supabase/2026-09-30_works_zone.sql 과 같음)
  year            text,                                          -- '2026' 같은 문자열로 저장
  tools           text[]      not null default '{}',             -- ['TouchDesigner', 'Kinect']
  statement       text,                                          -- 한 문장 설명
  paragraphs      text[]      not null default '{}',             -- 본문 문단
  dimensions      text,                                          -- 크기·러닝타임 등, 줄바꿈으로 여러 줄
  exhibition      text,                                          -- 전시 이력, 줄바꿈으로 여러 줄
  ratio           text,                                          -- 첫 화면 타일 화면비 '16:10', '9:16' …
  image           text,                                          -- 대표 이미지 공개 URL (portfolio 버킷)
  video           text,                                          -- 올린 영상 파일 공개 URL
  video_url       text,                                          -- 외부 영상 주소 (YouTube·Vimeo 임베드)
  status          text        not null default 'pending'
                    check (status in ('pending', 'approved', 'rejected')),
  published       boolean     not null default false,
  submitter_email text,                                          -- 제출자 연락처 (관리자만 봐야 함)
  submitter_note  text,                                          -- 제출자 메모
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- 예전 스키마로 만든 DB 에 나중에 생긴 칸을 붙인다 (코드도 이 칸들이 없으면 빼고 다시 저장하도록 되어 있음)
alter table public.works add column if not exists zone       text not null default 'current';
alter table public.works add column if not exists dimensions text;
alter table public.works add column if not exists exhibition text;
alter table public.works add column if not exists video_url  text;

create index if not exists works_public_idx on public.works (status, published, sort);


-- ── 2. site : 사이트 문구 (key → JSON 값) ─────────────────────────────
--  관리자 '사이트 정보' 탭이 upsert 하는 키: statement(문자열 배열), taglines(문자열 배열),
--  strapline(문자열), intro(문자열), contact({email, instagram, youtube, address[]})
create table if not exists public.site (
  key        text primary key,
  value      jsonb,
  updated_at timestamptz not null default now()
);


-- ── 3. admins : 관리자 이메일 목록 ────────────────────────────────────
--  src/lib/api.js 의 isAdmin() 이 읽는다. 지금 /admin 화면은 이 표를 쓰지 않고
--  브라우저 코드 안 고정 아이디로 로그인하므로, 실제로는 거의 쓰이지 않는다. [추론]
create table if not exists public.admins (
  email      text primary key,
  created_at timestamptz not null default now()
);


-- ── 4. subscribers : 소식 받기 이메일 (지금은 안 씀) ────────────────────
--  홈의 '소식 받기' 폼은 2026-09-07 에 없앴다. src/lib/api.js 에 함수만 남아 있다.
--  필요 없으면 이 블록은 실행하지 않아도 된다.
create table if not exists public.subscribers (
  id         bigint generated always as identity primary key,
  email      text not null unique,                               -- 코드가 중복(23505)을 '이미 구독 중'으로 처리
  source     text default 'homepage',
  created_at timestamptz not null default now()
);


-- ── 5. Storage : portfolio 버킷 (공개) ────────────────────────────────
--  경로: submissions/<slug>/image-<시각>.<확장자>  (/submit, 로그인 없음)
--        works/<slug>/video-<시각>.<확장자>        (/admin)
--  getPublicUrl() 로 주소를 만들어 쓰므로 버킷은 public 이어야 한다.
insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do update set public = true;


-- ════════════════════════════════════════════════════════════════════
--  6. 권한 정책 (RLS)
-- ════════════════════════════════════════════════════════════════════
--  지금 코드는 Supabase 로그인을 하지 않습니다. /admin 은 브라우저 안 고정 아이디로 들어가고,
--  승인·수정·삭제·순서 변경·사이트 문구 저장을 모두 공개 anon 키로 보냅니다.
--  그래서 지금 사이트가 동작하려면 운영 DB 가 anon 에게 works·site 쓰기를 허용하고 있어야 하고,
--  이는 누구나 anon 키로 작품을 지우거나 바꿀 수 있다는 뜻입니다. [추론 — 운영 DB 정책은 확인 못 함]
--
--  아래 6-A 는 "지금 코드가 그대로 동작하는" 정책, 6-B 는 관리자 로그인을 Supabase Auth 로 고친 뒤
--  쓸 안전한 정책입니다. 6-A 는 관리자 로그인 보안 문제를 고칠 때까지만 쓰는 임시 정책입니다.

alter table public.works       enable row level security;
alter table public.site        enable row level security;
alter table public.admins      enable row level security;
alter table public.subscribers enable row level security;

-- 관리자 여부 (6-B 에서 씀): 로그인한 사용자의 이메일이 admins 에 있으면 true
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where a.email = auth.jwt() ->> 'email');
$$;

-- ── 공통 (어느 쪽이든 필요) ──
drop policy if exists works_public_read  on public.works;
create policy works_public_read on public.works for select
  using (published = true and status = 'approved');

drop policy if exists works_public_submit on public.works;
create policy works_public_submit on public.works for insert to anon, authenticated
  with check (status = 'pending' and published = false);

drop policy if exists site_public_read on public.site;
create policy site_public_read on public.site for select using (true);

drop policy if exists subscribers_public_insert on public.subscribers;
create policy subscribers_public_insert on public.subscribers for insert to anon, authenticated
  with check (true);

drop policy if exists portfolio_public_read on storage.objects;
create policy portfolio_public_read on storage.objects for select
  using (bucket_id = 'portfolio');

-- 참고: 코드가 upload(..., { upsert: true }) 로 올리는데, Storage 의 upsert 는 insert 외에 update 권한도 요구할 수 있다.
--       6-B 로 바꾼 뒤 /submit 업로드가 막히면 submissions/ 경로에 anon update 정책을 더하거나 코드에서 upsert 를 끄세요. [추론]
drop policy if exists portfolio_submit_upload on storage.objects;
create policy portfolio_submit_upload on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = 'submissions');


-- ── 6-A. 임시: 지금 코드용 (anon 이 관리자 작업까지 함 — 위험) ──
drop policy if exists works_anon_admin   on public.works;
create policy works_anon_admin on public.works for all to anon
  using (true) with check (true);

drop policy if exists site_anon_admin on public.site;
create policy site_anon_admin on public.site for all to anon
  using (true) with check (true);

drop policy if exists portfolio_anon_admin on storage.objects;
create policy portfolio_anon_admin on storage.objects for all to anon
  using (bucket_id = 'portfolio') with check (bucket_id = 'portfolio');


-- ── 6-B. 안전: 관리자 로그인을 Supabase Auth 로 바꾼 뒤 (6-A 를 지우고 이것을 켜세요) ──
-- drop policy if exists works_anon_admin     on public.works;
-- drop policy if exists site_anon_admin      on public.site;
-- drop policy if exists portfolio_anon_admin on storage.objects;
--
-- drop policy if exists works_admin_all on public.works;
-- create policy works_admin_all on public.works for all to authenticated
--   using (public.is_admin()) with check (public.is_admin());
--
-- drop policy if exists site_admin_all on public.site;
-- create policy site_admin_all on public.site for all to authenticated
--   using (public.is_admin()) with check (public.is_admin());
--
-- drop policy if exists admins_self_read on public.admins;
-- create policy admins_self_read on public.admins for select to authenticated
--   using (email = auth.jwt() ->> 'email');
--
-- drop policy if exists portfolio_admin_all on storage.objects;
-- create policy portfolio_admin_all on storage.objects for all to authenticated
--   using (bucket_id = 'portfolio' and public.is_admin())
--   with check (bucket_id = 'portfolio' and public.is_admin());
--
-- 관리자 등록 예:
-- insert into public.admins (email) values ('admin@example.com') on conflict do nothing;
