# 서울예술대학교 디지털아트전공 홈페이지

전공 소개와 학생 작품 아카이브를 보여 주는 사이트입니다.

- 운영 주소: https://digitalarts-hompage.vercel.app
- 배포: `main` 브랜치에 푸시하면 Vercel 이 자동으로 빌드·배포합니다.

## 스택

| 영역 | 사용 |
| --- | --- |
| 빌드 | Vite 8 (`@vitejs/plugin-react`) |
| 화면 | React 19 + react-router-dom 7 |
| 그래픽·움직임 | three.js (홈 3D 씬), anime.js 4, spectral.js (색 섞기) |
| 데이터 | Supabase (Postgres 테이블 + Storage), `@supabase/supabase-js` 2 |
| 호스팅 | Vercel (정적 빌드 + `api/geo.js` 서버리스 함수 하나) |

## 페이지

| 주소 | 하는 일 | 파일 |
| --- | --- | --- |
| `/` | 홈. 3D 로고 씬, 전공 소개 챕터, Students 칸(승인된 작품 3개) | `src/pages/HomePage.jsx`, `src/pages/vanilla/home.*`, `src/lib/homeScene.js` |
| `/works` | 작품 목록·상세 (`/portfolio`, `/works/*` 도 같은 페이지). 재학생/졸업생 탭 | `src/pages/PortfolioPage.jsx`, `src/pages/vanilla/portfolio.*` |
| `/submit` | 학생 누구나 작품을 올리는 공개 페이지. 올린 작품은 검토 대기로 들어감 | `src/pages/SubmitPage.jsx`, `src/pages/vanilla/submit.*` |
| `/admin` | 관리자. 검토 대기 작품 승인·반려, 작품 추가·수정·삭제·순서, 사이트 문구 | `src/pages/AdminPage.jsx`, `src/pages/vanilla/admin.*` |
| `/credits` | 만든 사람들 | `src/pages/CreditsPage.jsx`, `src/pages/vanilla/credits.*` |

예전 주소(`/index.html`, `/portfolio.html`, `/submit.html`, `/admin.html`, `/credits.html`)도 같은 페이지로 연결되고, 그 밖의 주소는 홈을 보여 줍니다.
라우팅은 `src/App.jsx`, Vercel 쪽 SPA 되돌림은 `vercel.json` 에 있습니다.

## 폴더 구성

```
index.html              앱 껍데기. 첫 로딩 로고(#boot)와 언어 결정(/api/geo) 스크립트
api/geo.js              Vercel 함수. 접속 나라(x-vercel-ip-country)를 돌려줌 → 한국이면 한국어, 아니면 영어
public/                 logo.png, logo-grid.json (픽셀 로고 격자)
supabase/
  schema.sql            테이블·버킷·권한 정책 (코드에서 추론한 판, 아래 'Supabase' 참고)
  2026-09-30_works_zone.sql  works 에 zone(재학생/졸업생) 칸을 더한 마이그레이션
src/
  main.jsx              시작점. 전역값·PortfolioAPI·언어 설정 후 <App> 렌더
  App.jsx               라우트
  pages/*.jsx           각 페이지. 대부분 vanilla/ 의 HTML·CSS·JS 를 그대로 감싸 실행
  pages/vanilla/        페이지 원본 (*.html 마크업, *.css, *.js 스크립트)
    useVanillaPage.js   위 원본을 React 안에서 실행해 주는 훅
  lib/
    config.js           Supabase URL 과 anon(공개) 키
    supabase.js         supabase-js 클라이언트 하나
    portfolioApi.js     window.PortfolioAPI — /submit · /admin 이 쓰는 데이터 계층
    siteGlobals.js      window.SITE_CONFIG, window.PORTFOLIO_DATA (사이트 기본 문구·자리표시 작품)
    homeScene.js        홈 three.js 씬
    anime.js            anime.js 를 전역으로 노출
    i18n.js, i18n-en.js 한국어 문장을 열쇠로 영어로 바꾸는 사전
```

### 페이지가 만들어지는 방식

사이트는 원래 정적 HTML 여러 장이었고, React 로 옮길 때 각 페이지의 HTML·CSS·JS 를 `src/pages/vanilla/` 에 그대로 두었습니다.
각 `*Page.jsx` 는 `?raw` 로 그 파일들을 문자열로 불러와 `useVanillaPage` 로 실행합니다. 화면을 고칠 때는 대개 `vanilla/` 안의 파일을 고치면 됩니다.

### 지금 쓰이지 않는 파일

`src/lib/api.js`, `src/lib/initialData.js`(Unsplash 예시 작품), `src/components/` 의 `Navigation`, `Footer`, `OrbitCanvas`, `SceneCanvas`, `WorkDetailModal` 은 React 로 옮기던 중 남은 코드로, 현재 라우트에서는 불러오지 않습니다.

## 로컬에서 실행

Node.js 20 이상을 권장합니다.

```bash
npm install
npm run dev       # http://localhost:3000
npm run build     # dist/ 에 빌드
npm run preview   # 빌드 결과 미리보기
```

- `/api/geo` 는 Vercel 에서만 돌아가므로, 로컬에서는 브라우저 언어로 한국어/영어를 고릅니다. 헤더의 언어 버튼으로 바꿀 수 있습니다.
- `src/lib/config.js` 에 운영 Supabase 주소와 키가 들어 있어, 로컬에서도 운영 데이터를 읽고 씁니다. 관리자 화면에서 저장하면 운영 사이트에 바로 반영되니 주의하세요.
- `config.js` 의 두 값을 비우면 `PortfolioAPI` 가 **미리보기 모드**(이 브라우저의 localStorage)로 바뀌어, 백엔드 없이 제출 → 승인 → 표시 흐름을 볼 수 있습니다.

## 배포 (Vercel)

이 저장소가 Vercel 프로젝트에 연결되어 있어 `main` 에 푸시하면 자동으로 배포됩니다. 다른 브랜치나 PR 은 미리보기 주소로 배포됩니다.

- 빌드 명령 `npm run build`, 출력 폴더 `dist` (Vite 기본값, Vercel 이 자동 인식)
- 환경 변수는 쓰지 않습니다. Supabase 값은 `src/lib/config.js` 에 직접 들어 있습니다.
- `vercel.json`: 모든 주소를 앱으로 되돌리는 rewrite, `X-Content-Type-Options: nosniff` 헤더

## Supabase

| 이름 | 종류 | 쓰는 곳 |
| --- | --- | --- |
| `works` | 테이블 | 작품. 공개 사이트는 `published = true` 이고 `status = 'approved'` 인 것만 REST 로 읽음 |
| `site` | 테이블 (`key` → `value` jsonb) | 사이트 문구: `statement`, `taglines`, `strapline`, `intro`, `contact` |
| `portfolio` | Storage 공개 버킷 | 작품 이미지·영상. `/submit` 은 `submissions/<slug>/…`, `/admin` 은 `works/<slug>/…` |
| `admins` | 테이블 | 관리자 이메일. `src/lib/api.js` 에만 남아 있고 지금 관리자 화면은 쓰지 않음 |
| `subscribers` | 테이블 | 예전 '소식 받기' 폼. 2026-09-07 에 폼을 없애 지금은 안 씀 |

### `supabase/schema.sql` 에 대해

> **주의: 이 파일은 운영 DB 에서 내보낸 것이 아니라, 코드가 테이블을 쓰는 방식을 보고 다시 만든 것입니다.**
> 컬럼 타입·기본값·제약·권한 정책은 운영 DB 와 다를 수 있고, 짐작한 부분에는 `[추론]` 표시를 달았습니다.

새 Supabase 프로젝트에 같은 구조를 만들 때는 대시보드 › SQL Editor 에 `schema.sql` 을 붙여넣고 Run 하면 됩니다. 여러 번 실행해도 안전합니다.

운영 DB 의 진짜 스키마로 이 파일을 바꾸려면 둘 중 하나로 내보내면 됩니다.

```bash
# Supabase CLI (프로젝트 설정 › Database 의 연결 문자열 필요)
npx supabase db dump --db-url "<연결 문자열>" --schema public,storage -f supabase/schema.sql
```

또는 대시보드 › Database › Tables / Policies 화면에서 각 테이블의 정의와 정책을 확인해 옮깁니다.

### 작품(`works`) 한 건의 모양

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | uuid | 서버가 부여 |
| `sort` | int | 게시 순서 (관리자 ▲▼). 화면의 001… 번호는 이 순서로 계산 |
| `slug` | text, 유일 | 주소용. 제출은 `sub-…`, 관리자 생성은 `work-001` 식 |
| `title`, `student` | text | 제목, 학생 이름 |
| `category` | text | `installation` · `mapping` · `animation` · `vfx` · `game` |
| `zone` | text | `current`(재학생) · `alumni`(졸업생) |
| `year` | text | 제작 연도 |
| `tools` | text[] | 도구 |
| `statement` | text | 한 문장 |
| `paragraphs` | text[] | 본문 문단 |
| `dimensions`, `exhibition` | text | 크기·러닝타임, 전시 이력 (줄바꿈으로 여러 줄) |
| `ratio` | text | 첫 화면 타일 화면비 (`16:10`, `9:16` …) |
| `image` | text | 대표 이미지 공개 URL (필수) |
| `video` | text | 올린 영상 파일 공개 URL |
| `video_url` | text | 외부 영상 주소 (YouTube·Vimeo) |
| `status` | text | `pending` · `approved` · `rejected` |
| `published` | bool | `approved` 이면서 `true` 일 때만 사이트에 나옴 |
| `submitter_email`, `submitter_note` | text | 제출자 연락처·메모 |
| `created_at`, `updated_at` | timestamptz | |

### 데이터 계층 (`window.PortfolioAPI`)

`/submit` 과 `/admin` 의 스크립트는 `src/lib/portfolioApi.js` 가 만든 `window.PortfolioAPI` 만 부릅니다.
백엔드를 Supabase 가 아닌 것으로 바꾸려면 그 파일의 `remote` 객체만 같은 함수들로 다시 구현하면 됩니다.
공개 목록(`/works`)과 홈 Students 칸은 가볍게 하려고 supabase-js 없이 REST(`/rest/v1/works`, `/rest/v1/site`)로 직접 읽습니다.

| 함수 | 누가 | 하는 일 |
| --- | --- | --- |
| `listWorks({all})` | 관리자 | `all` 이 없으면 승인·게시된 것만, 있으면 전부 |
| `getSite()` | 관리자 | `site` 를 `{key: value}` 로 |
| `upload(file, path)` | 게시·관리자 | `portfolio` 버킷에 올리고 공개 URL 반환 |
| `submitWork(row)` | 게시 페이지 | `status='pending', published=false` 로 새 작품 |
| `saveWork(row)` | 관리자 | 생성·수정 (승인 = `status→approved`, `published→true`, `sort` 부여) |
| `deleteWork(id)` | 관리자 | 삭제 |
| `reorder([{id, slug}…])` | 관리자 | 순서대로 `sort` 1… 부여 |
| `saveSite(map)` | 관리자 | 사이트 문구 저장 |

운영 DB 에 `zone`, `dimensions`, `exhibition`, `video_url` 칸이 아직 없으면 저장할 때 그 칸만 빼고 다시 시도하도록 되어 있습니다.

## 알려진 문제

- **관리자 로그인이 안전하지 않습니다.** `/admin` 은 브라우저 코드 안에 고정된 아이디·비밀번호로 들어가고, 모든 쓰기를 공개 anon 키로 보냅니다.
  따라서 지금 동작하려면 Supabase 가 anon 에게 `works`·`site`·`portfolio` 쓰기를 허용해야 하며, 이는 키를 아는 누구나 작품을 바꾸거나 지울 수 있다는 뜻입니다.
  `schema.sql` 의 6-A 정책이 이 현재 상태를 옮긴 것이고, Supabase Auth 로그인으로 고친 뒤에는 6-B 정책으로 바꿔야 합니다.
- 공개 제출(`/submit`)은 로그인 없이 insert 하므로 스팸이 걱정되면 rate limit 이나 captcha 를 붙이세요. 어차피 관리자가 승인해야 게시됩니다.
- 실제 작품이 아직 없어 홈 Students 칸과 목록은 자리표시 작품을 보여 줍니다 (`src/lib/siteGlobals.js` 의 `PORTFOLIO_DATA`).
