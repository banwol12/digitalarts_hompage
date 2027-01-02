-- 디지털아트전공 홈페이지 · 데이터베이스 설정. 처음 만들 때도, 이미 쓰던 것을 잠글 때도 이 파일 하나면 된다.
--
-- 쓰는 법
--   1. Supabase > Authentication > Users > Add user 에서 관리자 계정(이메일·비밀번호)을 만든다.
--   2. 아래 '관리자 이메일' 한 줄을 그 이메일로 바꾸고, 이 파일 전체를 SQL Editor 에 붙여넣어 Run.
--   3. 맨 아래 표에 '막힘'과 본인 이메일이 보이면 끝. 빨간 오류가 나오면 아무것도 바뀌지 않은 것이다.
--   여러 번 실행해도 된다. 관리자를 더할 때는 이메일만 바꿔 다시 실행하고, 뺄 때는 Users 에서 그 계정을 지운다.
--
-- 결과
--   누구나  승인해서 공개한 작품 읽기(제출자 이메일과 메모는 빼고), 작품을 '검토 대기'로 제출, 제출 폴더에 사진과 영상 올리기
--   관리자  작품 전체를 읽고 고치고 지우기, 사이트 문구 저장, 파일 관리
--   이 밖에는 아무도 아무것도 못 한다. 브라우저에 보이는 anon 키로 할 수 있는 일은 이 파일이 정한다.

begin;

select set_config('da.admin', '관리자 이메일', true);   -- ← 여기만 바꾼다. 예: 'name@example.com'


-- 1. 표 ----------------------------------------------------------------------------------------------------
create table if not exists public.works (
  id          uuid primary key default gen_random_uuid(),
  sort        integer not null default 0,                    -- 게시 순서 (관리자 ▲▼)
  slug        text not null unique,                          -- 주소. 제출은 sub-…, 관리자가 만들면 work-001
  title       text not null default '',
  student     text not null default '',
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
alter table public.works add column if not exists submitter_email text;                               -- 관리자만 본다
alter table public.works add column if not exists submitter_note  text;                               -- 관리자만 본다

create table if not exists public.site (                     -- 사이트 문구 (statement)
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

create table if not exists public.admins (
  email       text primary key,
  created_at  timestamptz not null default now()
);
-- 관리자는 이메일 글자가 아니라 계정(id)으로 알아본다. 계정을 지우면 관리자에서도 빠진다
alter table public.admins add column if not exists user_id uuid references auth.users (id) on delete cascade;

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


-- 3. 잠그기: 이 사이트가 쓰는 표와 저장소의 예전 규칙을 모두 걷어 내고 새로 건다 --------------------------------------
do $$
declare p record;
begin
  for p in select schemaname s, tablename t, policyname n from pg_policies
    where (schemaname = 'public' and tablename in ('works', 'site', 'admins', 'subscribers'))
       or (schemaname = 'storage' and tablename = 'objects' and concat(policyname, qual, with_check) ilike '%portfolio%')
  loop execute format('drop policy %I on %I.%I', p.n, p.s, p.t); end loop;
  if to_regclass('public.subscribers') is not null then       -- 2026-09 에 없앤 '소식 받기'의 표. 남아 있으면 닫아 둔다
    alter table public.subscribers enable row level security;
    revoke all on public.subscribers from public, anon, authenticated;
  end if;
end $$;

alter table public.works  enable row level security;
alter table public.site   enable row level security;
alter table public.admins enable row level security;
revoke all on public.works, public.site, public.admins from public, anon, authenticated;

grant select (id, slug, title, student, category, zone, year, tools, statement, paragraphs, dimensions, exhibition,
              ratio, image, video, video_url, sort, status, published, created_at) on public.works to anon;   -- 이메일과 메모는 없다
grant insert (slug, title, student, category, zone, year, tools, statement, paragraphs, dimensions, exhibition,
              ratio, image, video, video_url, sort, status, published, submitter_email, submitter_note) on public.works to anon;
grant select on public.site to anon;
grant select, insert, update, delete on public.works, public.site to authenticated;
grant select on public.admins to authenticated;
grant all on public.works, public.site, public.admins to service_role;   -- 서버에서만 쓰는 비밀 키의 역할. 새로 만든 표에는 저절로 주어지지 않는다 (Supabase, 2026-10-30 부터)

create policy "방문자: 공개한 작품 읽기" on public.works for select to anon
  using (published and status = 'approved');
create policy "방문자: 검토 대기로만 제출" on public.works for insert to anon
  with check (
    status = 'pending' and not published and sort = 0
    and slug ~ '^sub-[a-z0-9]{6,20}$'
    and submitter_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    and image like 'https://%/storage/v1/object/public/portfolio/submissions/%'
    and length(concat(title, student, category, zone, year, ratio, image, video, video_url, submitter_email)) < 4000   -- 사람이 적을 만한 길이까지만
    and length(concat(statement, dimensions, exhibition, submitter_note, tools, paragraphs)) < 30000
  );
create policy "관리자: 작품 전체" on public.works for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "방문자: 사이트 문구 읽기" on public.site for select to anon using (true);
create policy "관리자: 사이트 문구 전체" on public.site for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "관리자: 본인 줄만 읽기" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- 저장소: 공개 주소로 사진을 보는 데는 규칙이 필요 없다. restrictive 는 다른 규칙이 무엇을 허락하든 반드시 지켜야 하는 조건이라,
-- 이름을 모르는 예전 규칙이 남아 있어도 이 버킷은 잠긴다. 다른 버킷은 건드리지 않는다
create policy "portfolio 방문자: 제출 폴더에 올리기" on storage.objects for insert to anon
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = 'submissions');
create policy "portfolio 관리자: 전체" on storage.objects for all to authenticated
  using (bucket_id = 'portfolio' and public.is_admin()) with check (bucket_id = 'portfolio' and public.is_admin());
create policy "portfolio 잠금: 방문자" on storage.objects as restrictive for all to anon
  using (bucket_id <> 'portfolio') with check (bucket_id <> 'portfolio' or (storage.foldername(name))[1] = 'submissions');
create policy "portfolio 잠금: 로그인한 사람" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'portfolio' or public.is_admin()) with check (bucket_id <> 'portfolio' or public.is_admin());

notify pgrst, 'reload schema';

commit;


-- 4. 확인: 지금 실제로 걸린 것을 다시 읽어 보여 준다 ------------------------------------------------------------------
select * from (values
  (1, '관리자', (select string_agg(email, ', ' order by created_at) from public.admins)),
  (2, '제출자 이메일과 메모를 아무나 읽기', case when has_column_privilege('anon', 'public.works', 'submitter_email', 'select') or has_column_privilege('anon', 'public.works', 'submitter_note', 'select') then '열림 !!' else '막힘' end),
  (3, '작품을 아무나 고치거나 지우기',      case when has_any_column_privilege('anon', 'public.works', 'update') or has_table_privilege('anon', 'public.works', 'delete') then '열림 !!' else '막힘' end),
  (4, '사이트 문구를 아무나 고치기',        case when has_any_column_privilege('anon', 'public.site', 'insert, update') or has_table_privilege('anon', 'public.site', 'delete') then '열림 !!' else '막힘' end),
  (5, '올린 사진과 영상을 아무나 바꾸거나 지우기', case when (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and permissive = 'RESTRICTIVE' and policyname like 'portfolio 잠금%') = 2 then '막힘' else '열림 !!' end),
  (6, '그 밖에 잠기지 않은 표', coalesce((select string_agg(c.relname, ', ' order by c.relname) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not c.relrowsecurity), '없음'))
) as t ("순서", "무엇을", "지금") order by 1;
