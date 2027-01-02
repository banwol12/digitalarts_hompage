-- 디지털아트전공 홈페이지 · 데이터베이스 설정. 처음 만들 때도, 이미 쓰던 것을 잠글 때도 이 파일 하나면 된다.
--
-- 쓰는 법
--   1. Supabase > Authentication > Users > Add user 에서 관리자 계정(이메일·비밀번호)을 만든다.
--   2. 아래 '관리자 이메일' 한 줄을 그 이메일로 바꾸고, 이 파일 전체를 SQL Editor 에 붙여넣어 Run.
--   3. 맨 아래 표에 '막힘'과 본인 이메일이 보이면 끝. 빨간 오류가 나오면 아무것도 바뀌지 않은 것이다.
--   여러 번 실행해도 된다. 관리자를 더할 때는 이메일만 바꿔 다시 실행하고, 뺄 때는 Users 에서 그 계정을 지운다.
--
-- 결과
--   누구나  승인해서 공개한 작품과 포트폴리오 읽기(제출자 이메일과 메모는 빼고), 포트폴리오 주인에게 연락 남기기
--   회원    가입해서 본인 확인을 거친 재학생 · 졸업생 · 교수·조교. 내 포트폴리오 고치기, 받은 연락 읽기,
--           작품 게시와 자기 폴더에 사진과 영상 올리기(재학생 · 졸업생), 건의 보내기(재학생), 받은 건의 읽고 답하기(학회 임원 · 교수·조교)
--   관리자  작품 전체를 읽고 고치고 지우기, 사이트 문구와 설정 저장, 파일 관리, 회원 승인, 재학생 명단
--   이 밖에는 아무도 아무것도 못 한다. 브라우저에 보이는 anon 키로 할 수 있는 일은 이 파일이 정한다.
--
-- 본인 확인
--   재학생은 설정(site 표의 join 줄, /admin 에서 바꾼다)에 켜진 방법으로 가입 즉시 확인된다. 나머지는 모두 관리자가 승인한다.
--   roster  학번+이름이 관리자가 올린 명단에 있다 (기본)
--   email   학교 메일로 가입했다. Authentication > Sign In / Providers 의 Confirm email 이 켜져 있을 때만 켠다.
--           꺼져 있으면 메일을 받아 보지 않고도 가입되므로 아무나 학교 주소를 적어 재학생이 된다.

begin;

select set_config('da.admin', '관리자 이메일', true);   -- ← 여기만 바꾼다. 예: 'name@example.com'


-- 1. 표 ----------------------------------------------------------------------------------------------------
create table if not exists public.works (
  id          uuid primary key default gen_random_uuid(),
  sort        integer not null default 0,                    -- 게시 순서 (관리자 ▲▼)
  slug        text not null unique,                          -- 주소. 회원이 올리면 w-…, 관리자가 만들면 work-001
  title       text not null default '',
  student     text not null default '',                      -- 만든 사람들의 이름. 회원이 올린 작품은 credits 에서 저절로 이어진다
  category    text not null default 'installation',          -- installation · mapping · animation · vfx · game
  year        text not null default '',
  tools       text[] not null default '{}',
  statement   text not null default '',
  paragraphs  text[] not null default '{}',
  ratio       text not null default '16:10',                 -- 전시장에 걸리는 비율
  image       text,
  video       text,
  published   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.works add column if not exists zone            text not null default 'current';    -- current 재학생 · alumni 졸업생
alter table public.works add column if not exists dimensions      text;                               -- 규격과 재료
alter table public.works add column if not exists exhibition      text;                               -- 전시 · 상영
alter table public.works add column if not exists video_url       text;                               -- YouTube · Vimeo 링크
alter table public.works add column if not exists status          text not null default 'approved';   -- pending · approved · rejected
alter table public.works add column if not exists submitter_email text;                               -- 관리자만 본다 (예전 방문자 제출)
alter table public.works add column if not exists submitter_note  text;                               -- 관리자만 본다

create table if not exists public.site (                     -- 사이트 문구 (statement) 와 회원 설정 (join)
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);
-- 회원 설정. 이미 있으면 건드리지 않는다. auto: 재학생을 바로 확인하는 방법, review: 회원의 작품을 관리자가 승인한 뒤 공개, screen: 방문자의 연락을 관리자가 먼저 확인
insert into public.site (key, value)
  values ('join', '{"auto": ["roster"], "domains": ["student.seoularts.ac.kr"], "review": false, "screen": false}')
  on conflict (key) do nothing;

create table if not exists public.admins (
  email       text primary key,
  created_at  timestamptz not null default now()
);
-- 관리자는 이메일 글자가 아니라 계정(id)으로 알아본다. 계정을 지우면 관리자에서도 빠진다
alter table public.admins add column if not exists user_id uuid references auth.users (id) on delete cascade;

create table if not exists public.members (                  -- 회원의 신분과 상태. 본인과 관리자만 읽고, 쓰기는 아래 함수로만
  id          uuid primary key references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('student', 'alumni', 'faculty')),                     -- 재학생 · 졸업생 · 교수·조교
  status      text not null default 'pending' check (status in ('pending', 'active', 'rejected', 'suspended')),
  name        text not null check (name ~ '\S' and char_length(name) <= 40),                      -- 실명
  student_no  text check (char_length(student_no) <= 20),
  grad_year   text check (char_length(grad_year) <= 4),
  note        text check (char_length(note) <= 500),                                              -- 관리자에게 전할 말
  roles       text[] not null default '{}',                                                       -- council 학회 임원
  how         text,                                                                               -- 확인된 길: roster · email · staff
  reason      text check (char_length(reason) <= 500),                                            -- 반려 · 정지 까닭. 본인에게 보인다
  email       text,                                                                               -- 가입할 때의 계정 이메일
  decided_by  uuid,
  decided_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.profiles (                 -- 포트폴리오. 공개되고 본인이 고친다
  id          uuid primary key references public.members (id) on delete cascade,
  handle      text not null unique check (handle ~ '^[a-z0-9][a-z0-9-]{2,29}$' and handle not in                -- 주소 #/by/<handle>. 화면이 쓰는 길 이름은 못 쓴다
                ('admin', 'me', 'new', 'edit', 'login', 'join', 'people', 'works', 'work', 'by', 'contact', 'account', 'submit', 'students')),
  name        text not null check (name ~ '\S' and char_length(name) <= 40),                                    -- 보이는 이름
  kind        text not null,                                                                                    -- members.kind 를 따라간다
  live        boolean not null default false,                                                                   -- 확인된 회원인가. members.status 를 따라간다
  published   boolean not null default true,                                                                    -- 본인이 끄면 목록에서 숨는다
  headline    text not null default '' check (char_length(headline) <= 80),
  bio         text not null default '' check (char_length(bio) <= 2000),
  org         text not null default '' check (char_length(org) <= 60),                                          -- 지금 일하는 곳
  fields      text[] not null default '{}' check (cardinality(fields) <= 6 and array_to_string(fields, E'\n') !~ '[^\n]{21}' and char_length(array_to_string(fields, '')) <= 120),   -- 6개, 각 20자까지
  links       jsonb not null default '[]' check (case when jsonb_typeof(links) = 'array' then                   -- [{ "label": "Instagram", "url": "https://…" }] 8개까지. 주소는 http(s) 만: 화면이 놓쳐도 다른 것은 링크가 되지 않게
                jsonb_array_length(links) <= 8 and char_length(links::text) <= 2000
                and jsonb_array_length(jsonb_path_query_array(links, 'strict $[*] ? (@.label.type() == "string" && @.url like_regex "^https?://")')) = jsonb_array_length(links)
                else false end),
  avatar      text check (avatar like 'https://%/storage/v1/object/public/portfolio/members/' || id::text || '/%'),   -- 본인 폴더에 올린 그림만
  open        boolean not null default true,                                                                    -- 연락 받기
  email       text check (email is null or (kind <> 'student' and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 120)),   -- 공개 이메일. 재학생은 싣지 않는다
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 회원이 올린 작품의 주인. 관리자가 넣은 작품은 비어 있다. 회원이 나가면 그 작품도 지워진다
alter table public.works add column if not exists owner   uuid constraint works_owner_fkey references public.profiles (id) on delete cascade;
-- 만든 사람들 [{ "name": "김하나", "role": "기획 · 연출", "id": "<profiles.id 또는 null>" }]
alter table public.works add column if not exists credits jsonb not null default '[]';
create index if not exists works_owner_idx on public.works (owner);

create table if not exists public.messages (                 -- 연락. 누구나 남기고 받은 회원만 읽는다
  id          uuid primary key default gen_random_uuid(),
  to_id       uuid not null constraint messages_to_id_fkey references public.profiles (id) on delete cascade,
  from_id     uuid constraint messages_from_id_fkey references public.profiles (id) on delete set null,   -- 확인된 회원이 보냈으면 그 사람
  name        text not null check (name ~ '\S' and char_length(name) <= 40),
  org         text not null check (org ~ '\S' and char_length(org) <= 60),                                -- 소속
  job         text not null check (job ~ '\S' and char_length(job) <= 60),                                -- 직함 · 하는 일
  email       text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 120),
  proof       text check (proof ~ '^https?://' and char_length(proof) <= 300),                            -- 보낸 사람을 확인할 수 있는 주소
  purpose     text not null check (purpose in ('hire', 'collab', 'show', 'other')),
  body        text not null check (body ~ '\S' and char_length(body) <= 4000),
  work        text check (char_length(work) <= 60),                                                       -- 어느 작품을 보고 (slug)
  role        text check (char_length(role) <= 60),                                                       -- 받는 사람이 그 작품에서 맡은 역할. 보낼 때의 사본
  status      text not null default 'ok' check (status in ('ok', 'pending', 'blocked')),                  -- pending: 관리자의 확인을 기다린다 (설정 screen)
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists messages_to_idx on public.messages (to_id, created_at);
create index if not exists messages_at_idx on public.messages (created_at);

create table if not exists public.suggestions (              -- 건의. 쓴 사람만 표에서 읽는다. 받는 쪽은 함수로 읽는다 (익명이면 이름을 가리려고)
  id          uuid primary key default gen_random_uuid(),
  author      uuid not null references public.members (id) on delete cascade,
  to_whom     text not null check (to_whom in ('council', 'faculty')),                                    -- 학회 · 교수진
  title       text not null default '' check (char_length(title) <= 80),
  body        text not null check (body ~ '\S' and char_length(body) <= 4000),
  anonymous   boolean not null default false,
  status      text not null default 'new' check (status in ('new', 'seen', 'answered')),
  reply       text check (char_length(reply) <= 4000),
  replied_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists suggestions_author_idx on public.suggestions (author, created_at);

create table if not exists public.roster (                   -- 재학생 명단. 학번과 이름은 두지 않고, 둘을 섞어 알아볼 수 없게 만든 값만 둔다
  hash        text primary key,
  used_by     uuid references auth.users (id) on delete set null,                                         -- 이 줄로 확인된 계정. 한 줄은 한 사람만 쓴다
  created_at  timestamptz not null default now()
);

create schema if not exists private;                         -- API 에 드러나지 않는 곳. 규칙이 쓰는 도우미 함수를 둔다
create table if not exists private.tries (                   -- 가입 신청을 하루에 몇 번 했는가. 학번을 바꿔 가며 명단을 알아맞히지 못하게 센다
  id          uuid primary key references auth.users (id) on delete cascade,
  day         date not null default current_date,
  n           integer not null default 1
);

insert into storage.buckets (id, name, public) values ('portfolio', 'portfolio', true) on conflict (id) do nothing;
update storage.buckets set public = true, file_size_limit = 52428800,    -- 50MB. 브라우저가 그리는 사진과 영상만
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif', 'video/mp4', 'video/webm']
  where id = 'portfolio';


-- 2. 관리자 ------------------------------------------------------------------------------------------------
do $$
declare mail text := lower(trim(current_setting('da.admin'))); who uuid;
begin
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception '위쪽의 ''관리자 이메일''을 본인 이메일로 바꾼 뒤 다시 Run 해 주세요. 아직 아무것도 바뀌지 않았습니다.';
  end if;
  select id into who from auth.users where lower(email) = mail;
  if who is null then
    raise exception '% 계정이 없습니다. Authentication > Users > Add user 에서 먼저 만든 뒤 다시 Run 해 주세요. 아직 아무것도 바뀌지 않았습니다.', mail;
  end if;
  update public.admins a set user_id = u.id from auth.users u where a.user_id is null and lower(u.email) = lower(a.email);   -- 전에 등록한 관리자는 그대로 둔다
  delete from public.admins where user_id is null or user_id = who;                                                         -- 계정이 없는 이메일은 뺀다
  insert into public.admins (email, user_id) values (mail, who);
end $$;

create or replace function public.is_admin() returns boolean
language sql stable security invoker set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
grant execute on function public.is_admin() to authenticated;


-- 3. 도우미 함수: 규칙이 남의 줄을 읽지 않고도 물어볼 수 있게 답만 돌려준다 ----------------------------------------------
create or replace function private.live(p uuid) returns boolean            -- 그 회원이 확인된 회원인가
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.members where id = p and status = 'active') $$;

create or replace function private.reachable(p uuid) returns boolean       -- 그 포트폴리오가 연락을 받는가
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id = p and live and open) $$;

create or replace function private.kind() returns text                     -- 지금 사람이 확인된 회원이면 그 종류
language sql stable security definer set search_path = ''
as $$ select kind from public.members where id = (select auth.uid()) and status = 'active' $$;

create or replace function private.role(p text) returns boolean            -- 지금 사람이 확인된 회원이고 그 역할을 맡았는가
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.members where id = (select auth.uid()) and status = 'active' and p = any (roles)) $$;

create or replace function private.cfg() returns jsonb                     -- 회원 설정. 로그인한 사람은 site 표를 읽지 못한다
language sql stable security definer set search_path = ''
as $$ select coalesce((select value from public.site where key = 'join'), '{}') $$;

-- 명단의 한 줄. 학번은 영숫자만 소문자로, 이름은 빈칸 없이: 적는 사람마다 다른 띄어쓰기와 자모 조합을 같게 본다
create or replace function private.roster_key(p_no text, p_name text) returns text
language sql immutable set search_path = ''
as $$ select encode(sha256(convert_to(lower(regexp_replace(p_no, '[^A-Za-z0-9]', '', 'g')) || '|' || regexp_replace(normalize(p_name, NFC), '\s', '', 'g'), 'UTF8')), 'hex') $$;


-- 4. 잠그기: 이 사이트가 쓰는 표와 저장소의 예전 규칙을 모두 걷어 내고 새로 건다 --------------------------------------
do $$
declare p record;
begin
  for p in select schemaname s, tablename t, policyname n from pg_policies
    where (schemaname = 'public' and tablename in ('works', 'site', 'admins', 'subscribers', 'members', 'profiles', 'messages', 'suggestions', 'roster'))
       or (schemaname = 'storage' and tablename = 'objects' and concat(policyname, qual, with_check) ilike '%portfolio%')
  loop execute format('drop policy %I on %I.%I', p.n, p.s, p.t); end loop;
  if to_regclass('public.subscribers') is not null then       -- 2026-09 에 없앤 '소식 받기'의 표. 남아 있으면 닫아 둔다
    alter table public.subscribers enable row level security;
    revoke all on public.subscribers from public, anon, authenticated;
  end if;
end $$;

alter table public.works       enable row level security;
alter table public.site        enable row level security;
alter table public.admins      enable row level security;
alter table public.members     enable row level security;
alter table public.profiles    enable row level security;
alter table public.messages    enable row level security;
alter table public.suggestions enable row level security;
alter table public.roster      enable row level security;
alter table private.tries      enable row level security;
revoke all on public.works, public.site, public.admins, public.members, public.profiles, public.messages, public.suggestions, public.roster, private.tries
  from public, anon, authenticated;

-- 방문자
grant select (id, slug, title, student, category, zone, year, tools, statement, paragraphs, dimensions, exhibition,
              ratio, image, video, video_url, sort, status, published, created_at, owner, credits) on public.works to anon;   -- 이메일과 메모는 없다
grant select on public.site, public.profiles to anon;
grant insert (to_id, name, org, job, email, proof, purpose, body, work, role) on public.messages to anon, authenticated;   -- 누가 보냈는지 · 상태 · 읽음은 적어 보낼 수 없다
-- 로그인한 사람. 어느 줄까지인지는 아래 규칙이 정한다
grant select, insert, update, delete on public.works, public.site to authenticated;
grant select on public.admins, public.members, public.profiles, public.roster to authenticated;
grant update (handle, name, published, headline, bio, org, fields, links, avatar, open, email) on public.profiles to authenticated;   -- kind · live 는 본인이 못 고친다
grant select, delete on public.messages, public.suggestions to authenticated;
grant update (read_at) on public.messages to authenticated;
grant insert (to_whom, title, body, anonymous) on public.suggestions to authenticated;
grant all on public.works, public.site, public.admins, public.members, public.profiles, public.messages, public.suggestions, public.roster
  to service_role;   -- 서버에서만 쓰는 비밀 키의 역할. 새로 만든 표에는 저절로 주어지지 않는다 (Supabase, 2026-10-30 부터)

grant usage on schema private to anon, authenticated, service_role;
revoke execute on function private.live(uuid), private.reachable(uuid), private.kind(), private.role(text), private.cfg(), private.roster_key(text, text)
  from public, anon, authenticated;
grant execute on function private.live(uuid), private.reachable(uuid) to anon, authenticated;   -- 규칙은 요청한 사람의 권한으로 돈다. 규칙이 부르는 것만 연다
grant execute on function private.kind(), private.cfg() to authenticated;

-- 작품. 로그인한 사람에게는 남의 공개 작품을 읽는 규칙을 주지 않는다: 표 전체에 읽기 권한이 있어 제출자 이메일까지 보인다. 공개 화면은 늘 방문자로 읽는다
create policy "방문자: 공개한 작품 읽기" on public.works for select to anon
  using (published and status = 'approved' and (owner is null or private.live(owner)));   -- 회원이 정지되면 그 사람의 작품도 내려간다
create policy "회원: 본인 작품 읽기" on public.works for select to authenticated
  using (owner = (select auth.uid()));
create policy "회원: 본인 작품 올리고 고치고 지우기" on public.works for all to authenticated
  using (owner = (select auth.uid()) and (select private.kind()) in ('student', 'alumni'))
  with check (                                                                            -- 주인 · 상태 · 순서는 아래 works_guard 가 먼저 맞춰 놓는다
    owner = (select auth.uid()) and (select private.kind()) in ('student', 'alumni')
    and (status = 'approved' or not published)
    and slug ~ '^w-[a-z0-9]{6,20}$'
    and image like 'https://%/storage/v1/object/public/portfolio/members/' || (select auth.uid()) || '/%'   -- 자기 폴더에 올린 것만
    and (video is null or video like 'https://%/storage/v1/object/public/portfolio/members/' || (select auth.uid()) || '/%'
         or video ~* '^(https?://)?([a-z0-9-]+\.)?(youtube\.com|youtu\.be|vimeo\.com)/')
    and (video_url is null or video_url ~* '^(https?://)?([a-z0-9-]+\.)?(youtube\.com|youtu\.be|vimeo\.com)/')
    and length(concat(title, student, category, zone, year, ratio, image, video, video_url)) < 4000         -- 사람이 적을 만한 길이까지만
    and length(concat(statement, dimensions, exhibition, tools, paragraphs, credits)) < 30000
  );
create policy "관리자: 작품 전체" on public.works for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "방문자: 사이트 문구 읽기" on public.site for select to anon using (true);
create policy "관리자: 사이트 문구 전체" on public.site for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "관리자: 본인 줄만 읽기" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

create policy "회원: 본인 줄 읽기, 관리자는 전체" on public.members for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "방문자: 공개한 포트폴리오 읽기" on public.profiles for select to anon
  using (live and published);
create policy "로그인: 공개한 포트폴리오와 본인 것 읽기, 관리자는 전체" on public.profiles for select to authenticated
  using ((live and published) or id = (select auth.uid()) or (select public.is_admin()));
create policy "회원: 본인 포트폴리오 고치기" on public.profiles for update to authenticated   -- 확인을 기다리는 동안에도 고칠 수 있다. 공개는 확인된 뒤
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "누구나: 연락 남기기" on public.messages for insert to anon, authenticated
  with check (private.reachable(to_id) and (from_id is null or from_id = (select auth.uid())) and status <> 'blocked' and read_at is null);
create policy "회원: 받은 연락 읽기" on public.messages for select to authenticated
  using (to_id = (select auth.uid()) and status = 'ok');
create policy "회원: 받은 연락에 읽음 표시" on public.messages for update to authenticated
  using (to_id = (select auth.uid()) and status = 'ok') with check (to_id = (select auth.uid()) and status = 'ok');
create policy "회원: 받은 연락 지우기" on public.messages for delete to authenticated
  using (to_id = (select auth.uid()) and status = 'ok');
create policy "관리자: 확인을 기다리는 연락 읽기" on public.messages for select to authenticated   -- 전달된 연락은 관리자도 읽지 못한다
  using ((select public.is_admin()) and status in ('pending', 'blocked'));

create policy "재학생: 건의 보내기" on public.suggestions for insert to authenticated
  with check (author = (select auth.uid()) and (select private.kind()) = 'student' and status = 'new' and reply is null);
create policy "회원: 본인 건의 읽기" on public.suggestions for select to authenticated
  using (author = (select auth.uid()));
create policy "회원: 본인 건의 지우기" on public.suggestions for delete to authenticated
  using (author = (select auth.uid()));

create policy "관리자: 명단 읽기" on public.roster for select to authenticated
  using ((select public.is_admin()));

-- 저장소: 공개 주소로 사진을 보는 데는 규칙이 필요 없다. restrictive 는 다른 규칙이 무엇을 허락하든 반드시 지켜야 하는 조건이라,
-- 이름을 모르는 예전 규칙이 남아 있어도 이 버킷은 잠긴다. 다른 버킷은 건드리지 않는다. with check 를 적지 않으면 using 과 같다
create policy "portfolio 회원: 본인 폴더" on storage.objects for all to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1:2] = array['members', (select auth.uid())::text] and private.live((select auth.uid())));
create policy "portfolio 관리자: 전체" on storage.objects for all to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());
create policy "portfolio 잠금: 방문자" on storage.objects as restrictive for all to anon
  using (bucket_id <> 'portfolio');
create policy "portfolio 잠금: 로그인한 사람" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'portfolio' or public.is_admin()
         or ((storage.foldername(name))[1:2] = array['members', (select auth.uid())::text] and private.live((select auth.uid()))));


-- 5. 지키는 것: 요청에 적혀 온 값을 믿지 않고, 넣기 전에 데이터베이스가 다시 정한다 ----------------------------------------
-- 오류는 'da:<까닭>' 으로 알린다 (auth 로그인 필요 · denied · invalid · already · busy · full). 화면이 이 글자로 까닭을 가른다

-- 회원이 작품을 올리고 고칠 때. 관리자 · SQL Editor · 비밀 키가 하는 일은 건드리지 않는다 (when: 그 역할들은 이 함수를 부르지도 않는다)
create or replace function private.works_guard() returns trigger
language plpgsql security invoker set search_path = ''
as $$
declare me uuid := (select auth.uid()); c jsonb := '[]'; e jsonb; who text;
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if (select count(*) from public.works where owner = me) >= 60 then raise exception 'da:full'; end if;
    new.owner := me; new.sort := 0; new.submitter_email := null; new.submitter_note := null; new.created_at := now();
    new.zone := case when private.kind() = 'alumni' then 'alumni' else 'current' end;
    new.status := case when private.cfg() -> 'review' = 'true'::jsonb then 'pending' else 'approved' end;
    new.published := new.status = 'approved';                 -- 올리면 바로 공개. 숨기려면 올린 뒤에 끈다
  else
    new.id := old.id; new.owner := old.owner; new.slug := old.slug; new.sort := old.sort; new.status := old.status; new.zone := old.zone;
    new.created_at := old.created_at; new.submitter_email := old.submitter_email; new.submitter_note := old.submitter_note;
    new.published := new.published and new.status = 'approved';
  end if;
  new.updated_at := now();
  -- 만든 사람들: 이름 · 역할 · id 만 남긴다. id 는 확인된 회원의 것만 (고칠 때는 전부터 적혀 있던 사람도 둔다: 그 사람이 나가도 작품을 고칠 수 있게)
  if jsonb_typeof(new.credits) is distinct from 'array' or jsonb_array_length(new.credits) > 12 then raise exception 'da:invalid'; end if;
  for e in select x from jsonb_array_elements(new.credits) with ordinality t (x, i) order by i loop
    if jsonb_typeof(e) <> 'object' or coalesce(e ->> 'name', '') !~ '\S' or char_length(btrim(e ->> 'name')) > 40 or char_length(btrim(coalesce(e ->> 'role', ''))) > 60 then
      raise exception 'da:invalid';
    end if;
    who := lower(e ->> 'id');
    if who is not null then
      if who !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'da:invalid'; end if;
      if not private.live(who::uuid) and not (tg_op = 'UPDATE' and old.credits @> jsonb_build_array(jsonb_build_object('id', who))) then raise exception 'da:invalid'; end if;
    end if;
    c := c || jsonb_build_object('name', btrim(e ->> 'name'), 'role', btrim(coalesce(e ->> 'role', '')), 'id', who);
  end loop;
  if not c @> jsonb_build_array(jsonb_build_object('id', new.owner)) then   -- 올린 사람은 늘 만든 사람이다
    c := jsonb_build_array(jsonb_build_object('name', (select name from public.profiles where id = new.owner), 'role', '', 'id', new.owner)) || c;
  end if;
  if jsonb_array_length(c) > 12 then raise exception 'da:invalid'; end if;
  new.credits := c;
  new.student := coalesce((select string_agg(x ->> 'name', ' · ' order by i) from jsonb_array_elements(c) with ordinality t (x, i)), '');   -- 전시장 이름표가 쓴다
  return new;
end $$;
create or replace trigger works_guard before insert or update on public.works
  for each row when (current_user = 'authenticated') execute function private.works_guard();

-- 연락을 남길 때. 보낸 사람이 확인된 회원이면 신원을 회원 정보로 채운다 (방문자는 적어 보낸 그대로)
create or replace function private.messages_guard() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare me uuid := (select auth.uid()); s record;
begin
  select p.name, p.org, m.kind, m.email into s from public.members m join public.profiles p on p.id = m.id where m.id = me and m.status = 'active';
  if found then
    if new.to_id = me then raise exception 'da:invalid'; end if;
    new.from_id := me; new.name := s.name; new.org := coalesce(nullif(btrim(s.org), ''), '서울예술대학교 디지털아트전공');
    new.job := case s.kind when 'student' then '재학생' when 'alumni' then '졸업생' else '교수·조교' end;
    new.email := s.email; new.proof := null;
  else
    new.from_id := null; new.proof := nullif(btrim(new.proof), '');
  end if;
  new.work := nullif(btrim(new.work), ''); new.role := nullif(btrim(new.role), '');
  new.status := case when new.from_id is null and private.cfg() -> 'screen' = 'true'::jsonb then 'pending' else 'ok' end;
  new.read_at := null; new.created_at := now();
  if (select count(*) from public.messages where to_id = new.to_id and created_at > now() - interval '1 day') >= 30       -- 한 사람에게 하루 30통
     or (select count(*) from public.messages where created_at > now() - interval '1 day') >= 500 then                    -- 모두 합쳐 하루 500통
    raise exception 'da:busy';
  end if;
  return new;
end $$;
create or replace trigger messages_guard before insert on public.messages
  for each row when (current_user in ('anon', 'authenticated')) execute function private.messages_guard();

create or replace function private.suggestions_guard() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  new.author := (select auth.uid()); new.status := 'new'; new.reply := null; new.replied_at := null; new.created_at := now();
  if (select count(*) from public.suggestions where author = new.author and created_at > now() - interval '1 day') >= 10 then raise exception 'da:busy'; end if;   -- 한 사람 하루 10건
  return new;
end $$;
create or replace trigger suggestions_guard before insert on public.suggestions
  for each row when (current_user = 'authenticated') execute function private.suggestions_guard();

-- 회원의 종류와 상태가 바뀌면 포트폴리오가 따라간다. 재학생이 되면 공개 이메일을 내린다
create or replace function private.members_sync() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set kind = new.kind, live = (new.status = 'active'), email = case when new.kind = 'student' then null else email end where id = new.id;
  return null;
end $$;
create or replace trigger members_sync after insert or update on public.members
  for each row execute function private.members_sync();

create or replace function private.touch() returns trigger
language plpgsql security invoker set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;
create or replace trigger members_touch  before update on public.members  for each row execute function private.touch();
create or replace trigger profiles_touch before update on public.profiles for each row execute function private.touch();

revoke execute on function private.works_guard(), private.messages_guard(), private.suggestions_guard(), private.members_sync(), private.touch()
  from public, anon, authenticated;


-- 6. 함수: 화면이 부르는 것. 로그인한 사람만 부를 수 있고, 누구인지는 함수 안에서 다시 본다 -----------------------------------
create or replace function public.me() returns jsonb                       -- 로그인한 사람의 회원 정보 · 포트폴리오 · 할 수 있는 일
language plpgsql stable security definer set search_path = ''
as $$
declare me uuid := (select auth.uid()); adm boolean := public.is_admin(); m public.members; p public.profiles;
begin
  if me is null then raise exception 'da:auth'; end if;
  select * into m from public.members where id = me;
  select * into p from public.profiles where id = me;
  return jsonb_build_object(
    'member', case when m.id is not null then to_jsonb(m) end,
    'profile', case when p.id is not null then to_jsonb(p) end,
    'caps', to_jsonb(array_remove(array[
      case when m.status = 'active' and m.kind in ('student', 'alumni') then 'work' end,
      case when m.status = 'active' and m.kind = 'student' then 'suggest' end,
      case when m.status = 'active' and 'council' = any (m.roles) then 'council' end,
      case when m.status = 'active' and m.kind = 'faculty' then 'faculty' end,
      case when adm then 'admin' end], null)),
    'unread', (select count(*) from public.messages where to_id = me and status = 'ok' and read_at is null),
    'admin', adm);
end $$;

-- 가입 신청. p = { kind, name, student_no, grad_year, note }. 상태 · 역할은 받지 않는다
create or replace function public.join(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := (select auth.uid()); u record; m public.members; cfg jsonb := private.cfg(); auto jsonb; via text; tried integer;
  v_kind text := p ->> 'kind'; v_name text := btrim(coalesce(p ->> 'name', '')); v_no text := nullif(btrim(p ->> 'student_no'), '');
  v_year text := nullif(btrim(p ->> 'grad_year'), ''); v_note text := nullif(btrim(p ->> 'note'), '');
begin
  select email, email_confirmed_at into u from auth.users where id = me;
  if not found then raise exception 'da:auth'; end if;
  if v_kind is null or v_kind not in ('student', 'alumni', 'faculty') or v_name = '' or char_length(v_name) > 40 or char_length(v_no) > 20
     or char_length(v_year) > 4 or char_length(v_note) > 500 or (v_kind = 'student' and v_no is null) then raise exception 'da:invalid'; end if;
  select * into m from public.members where id = me for update;
  if m.status in ('active', 'suspended') then raise exception 'da:already'; end if;

  insert into private.tries as t (id) values (me)
    on conflict (id) do update set n = case when t.day = current_date then t.n + 1 else 1 end, day = current_date returning n into tried;
  if tried > 20 then raise exception 'da:busy'; end if;

  update public.roster set used_by = null where used_by = me;          -- 다시 신청하면 전에 쓴 줄은 놓는다
  if v_kind = 'student' then
    auto := coalesce(cfg -> 'auto', '["roster"]');
    if auto ? 'roster' then                                             -- 같은 줄을 두 사람이 동시에 잡아도 먼저 온 한 사람만 쓴다
      update public.roster set used_by = me where hash = private.roster_key(v_no, v_name) and used_by is null;
      if found then via := 'roster'; end if;
    end if;
    if via is null and auto ? 'email' and u.email_confirmed_at is not null and lower(split_part(u.email, '@', 2)) in (
        select lower(d) from jsonb_array_elements_text(case when jsonb_typeof(cfg -> 'domains') = 'array' then cfg -> 'domains' else '["student.seoularts.ac.kr"]' end) d) then
      via := 'email';
    end if;
  end if;
  if via is null and m.status is distinct from 'pending' and (select count(*) from public.members where status = 'pending') >= 300 then   -- 관리자가 볼 수 있는 만큼만 쌓는다. 이미 기다리던 사람은 고칠 수 있다
    raise exception 'da:busy';
  end if;

  insert into public.members (id, kind, status, name, student_no, grad_year, note, how, email)
    values (me, v_kind, case when via is null then 'pending' else 'active' end, v_name, v_no, v_year, v_note, via, u.email)
    on conflict (id) do update set kind = excluded.kind, status = excluded.status, name = excluded.name, student_no = excluded.student_no, grad_year = excluded.grad_year,
      note = excluded.note, how = excluded.how, email = excluded.email, reason = null, decided_by = null, decided_at = null;
  loop
    begin
      insert into public.profiles (id, handle, name, kind, live, published)
        values (me, 'u' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9), v_name, v_kind, via is not null, v_kind <> 'faculty')
        on conflict (id) do nothing;
      exit;
    exception when unique_violation then null;                          -- 주소가 겹쳤다. 다시 뽑는다
    end;
  end loop;
  return public.me();
end $$;

-- 탈퇴. 포트폴리오 · 작품 · 받은 연락 · 건의가 함께 지워진다 (올린 파일은 버킷에 남는다)
create or replace function public.leave() returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'da:auth'; end if;
  update public.roster set used_by = null where used_by = me;
  delete from public.members where id = me;
  if not public.is_admin() then                                         -- 관리자 계정은 남긴다. 계정이 지워지면 관리자에서도 빠진다
    begin delete from auth.users where id = me; exception when others then null; end;   -- 계정을 지울 권한이 없는 프로젝트에서는 회원 정보만 지운다
  end if;
end $$;

-- 남의 작품의 만든 사람들에서 내 이름을 뺀다
create or replace function public.uncredit(p_work uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := (select auth.uid()); w record; c jsonb;
begin
  if me is null then raise exception 'da:auth'; end if;
  select owner, credits into w from public.works where id = p_work for update;
  if not found or jsonb_typeof(w.credits) is distinct from 'array' then return; end if;   -- 없는 작품이어도 조용히 끝낸다: 숨긴 작품이 있는지 알아보는 데 쓰이지 않게
  if w.owner = me then raise exception 'da:denied'; end if;             -- 올린 사람은 늘 만든 사람이다
  select coalesce(jsonb_agg(x order by i), '[]') into c from jsonb_array_elements(w.credits) with ordinality t (x, i) where x ->> 'id' is distinct from me::text;
  if c <> w.credits then
    update public.works set credits = c, student = coalesce((select string_agg(x ->> 'name', ' · ' order by i) from jsonb_array_elements(c) with ordinality t (x, i)), '')
      where id = p_work;
  end if;
end $$;

-- 관리자: 회원의 상태 · 종류 · 역할 · 까닭 가운데 p 에 온 것만 바꾼다
create or replace function public.set_member(p_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare m public.members;
begin
  if not public.is_admin() then raise exception 'da:denied'; end if;
  select * into m from public.members where id = p_id for update;
  if not found or jsonb_typeof(p) is distinct from 'object' then raise exception 'da:invalid'; end if;
  if p ? 'status' then
    if coalesce(p ->> 'status', '') not in ('pending', 'active', 'rejected', 'suspended') then raise exception 'da:invalid'; end if;
    m.status := p ->> 'status'; m.decided_by := (select auth.uid()); m.decided_at := now();
    if m.status = 'active' then m.how := coalesce(m.how, 'staff'); m.reason := null; end if;
  end if;
  if p ? 'kind' then
    if coalesce(p ->> 'kind', '') not in ('student', 'alumni', 'faculty') then raise exception 'da:invalid'; end if;
    m.kind := p ->> 'kind';
  end if;
  if p ? 'roles' then
    if jsonb_typeof(p -> 'roles') <> 'array' or not p -> 'roles' <@ '["council"]'::jsonb then raise exception 'da:invalid'; end if;
    m.roles := array(select distinct jsonb_array_elements_text(p -> 'roles'));
  end if;
  if p ? 'reason' then
    if char_length(p ->> 'reason') > 500 then raise exception 'da:invalid'; end if;
    m.reason := nullif(btrim(p ->> 'reason'), '');
  end if;
  update public.members set status = m.status, kind = m.kind, roles = m.roles, reason = m.reason, how = m.how, decided_by = m.decided_by, decided_at = m.decided_at
    where id = p_id returning * into m;
  return to_jsonb(m);
end $$;

-- 관리자: 명단을 이 목록으로 바꾼다. 줄마다 "학번 이름" (빈칸 · 쉼표 · 탭으로 나눈다). 이미 쓰인 줄은 누가 썼는지 그대로 둔다
create or replace function public.set_roster(p_lines text[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare added integer; removed integer;
begin
  if not public.is_admin() then raise exception 'da:denied'; end if;
  with want as (
    select distinct private.roster_key(t[1], array_to_string(t[2:], '')) h
    from (select regexp_split_to_array(btrim(l, E' \t\r\n,'), '[\s,]+') t from unnest(p_lines) l) s
    where t[1] ~ '[A-Za-z0-9]' and array_to_string(t[2:], '') <> ''    -- 제목 줄 · 빈 줄은 건너뛴다
  ), gone as (
    delete from public.roster r where not exists (select 1 from want where h = r.hash) returning 1
  ), fresh as (
    insert into public.roster (hash) select h from want on conflict (hash) do nothing returning 1
  )
  select (select count(*) from fresh), (select count(*) from gone) into added, removed;
  return jsonb_build_object('total', (select count(*) from public.roster), 'added', added, 'removed', removed);
end $$;

-- 관리자: 확인을 기다리는 연락을 전달하거나 막는다
create or replace function public.screen_message(p_id uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'da:denied'; end if;
  if p_ok is null then raise exception 'da:invalid'; end if;
  update public.messages set status = case when p_ok then 'ok' else 'blocked' end where id = p_id and status in ('pending', 'blocked');
  if not found then raise exception 'da:invalid'; end if;             -- 이미 전달된 연락은 되돌리지 못한다
end $$;

-- 받은 건의. 학회 임원은 학회 앞으로 온 것, 교수·조교는 교수진 앞으로 온 것, 관리자는 전체. 쓴 사람의 id 는 내주지 않고, 익명이면 이름도 없다.
-- 이름은 실명이다: 포트폴리오의 보이는 이름은 본인이 바꿀 수 있어서 남의 이름으로 건의할 수 있다
create or replace function public.suggestion_inbox() returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare adm boolean := public.is_admin(); fac boolean := coalesce(private.kind() = 'faculty', false); cou boolean := private.role('council');
begin
  if not (adm or fac or cou) then raise exception 'da:denied'; end if;
  return query
    select jsonb_build_object('id', s.id, 'to_whom', s.to_whom, 'title', s.title, 'body', s.body, 'status', s.status, 'reply', s.reply,
      'replied_at', s.replied_at, 'created_at', s.created_at, 'author_name', case when not s.anonymous then (select name from public.members where id = s.author) end)
    from public.suggestions s
    where adm or (fac and s.to_whom = 'faculty') or (cou and s.to_whom = 'council')
    order by s.created_at desc;
end $$;

-- 받은 건의에 읽음 표시를 하거나 답한다. 자기가 받는 쪽인 것만
create or replace function public.answer_suggestion(p_id uuid, p_status text, p_reply text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare adm boolean := public.is_admin(); fac boolean := coalesce(private.kind() = 'faculty', false); cou boolean := private.role('council');
  s public.suggestions; v_reply text := nullif(btrim(p_reply), '');
begin
  if not (adm or fac or cou) then raise exception 'da:denied'; end if;
  select * into s from public.suggestions where id = p_id and (adm or (fac and to_whom = 'faculty') or (cou and to_whom = 'council')) for update;
  if not found then raise exception 'da:denied'; end if;               -- 남의 쪽 건의는 있는지도 알려 주지 않는다
  if p_status is null or p_status not in ('seen', 'answered') or char_length(v_reply) > 4000 or (p_status = 'answered' and coalesce(v_reply, s.reply) is null) then
    raise exception 'da:invalid';
  end if;
  update public.suggestions set status = case when s.status = 'answered' then 'answered' else p_status end,   -- 답한 것을 '읽음'으로 되돌리지 않는다
    reply = coalesce(v_reply, reply), replied_at = case when v_reply is not null then now() else replied_at end where id = p_id;
end $$;

revoke execute on function public.me(), public.join(jsonb), public.leave(), public.uncredit(uuid), public.set_member(uuid, jsonb), public.set_roster(text[]),
  public.screen_message(uuid, boolean), public.suggestion_inbox(), public.answer_suggestion(uuid, text, text) from public, anon, authenticated;
grant execute on function public.me(), public.join(jsonb), public.leave(), public.uncredit(uuid), public.set_member(uuid, jsonb), public.set_roster(text[]),
  public.screen_message(uuid, boolean), public.suggestion_inbox(), public.answer_suggestion(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';

commit;


-- 7. 확인: 지금 실제로 걸린 것을 다시 읽어 보여 준다 ------------------------------------------------------------------
with shut as (   -- 방문자에게 읽을 권한이 없고, 줄마다 규칙을 보고, 읽기 규칙이 모두 '본인' 이나 '관리자' 를 묻는 표
  select c.relname t from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relrowsecurity and not has_any_column_privilege('anon', c.oid, 'select')
    and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname and p.cmd in ('SELECT', 'ALL') and coalesce(p.qual, 'true') !~ 'auth\.uid\(|is_admin\(')
)
select * from (values
  (1, '관리자', (select string_agg(email, ', ' order by created_at) from public.admins)),
  (2, '제출자 이메일과 메모를 아무나 읽기', case when has_column_privilege('anon', 'public.works', 'submitter_email', 'select') or has_column_privilege('anon', 'public.works', 'submitter_note', 'select') then '열림 !!' else '막힘' end),
  (3, '작품을 아무나 고치거나 지우기',      case when has_any_column_privilege('anon', 'public.works', 'update') or has_table_privilege('anon', 'public.works', 'delete') then '열림 !!' else '막힘' end),
  (4, '작품을 방문자가 제출하기',           case when has_any_column_privilege('anon', 'public.works', 'insert') then '열림 !!' else '막힘' end),
  (5, '사이트 문구를 아무나 고치기',        case when has_any_column_privilege('anon', 'public.site', 'insert, update') or has_table_privilege('anon', 'public.site', 'delete') then '열림 !!' else '막힘' end),
  (6, '올린 사진과 영상을 아무나 바꾸거나 지우기', case when (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and permissive = 'RESTRICTIVE' and policyname like 'portfolio 잠금%') = 2 then '막힘' else '열림 !!' end),
  (7, '회원의 신분과 학번을 아무나 읽기',   case when 'members' in (select t from shut) then '막힘' else '열림 !!' end),
  (8, '남의 연락을 읽기',                   case when 'messages' in (select t from shut) then '막힘' else '열림 !!' end),
  (9, '건의를 아무나 읽기',                 case when 'suggestions' in (select t from shut) then '막힘' else '열림 !!' end),
  (10, '명단을 아무나 읽기',                case when 'roster' in (select t from shut) then '막힘' else '열림 !!' end),
  (11, '그 밖에 잠기지 않은 표', coalesce((select string_agg(c.relname, ', ' order by c.relname) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not c.relrowsecurity), '없음')),
  (12, '재학생 확인 방법', coalesce((select value ->> 'auto' from public.site where key = 'join'), '["roster"]')),
  (13, '명단', (select count(*) || '줄' from public.roster))
) as t ("순서", "무엇을", "지금") order by 1;
