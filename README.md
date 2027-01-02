# 서울예술대학교 디지털아트전공 홈페이지

전공 소개와 학생 작품을 보여 주는 사이트입니다. 주소는 https://digitalarts-homepage.vercel.app 입니다.

- 화면은 React(Vite)로 만들었고, 작품과 사이트 문구, 올린 사진과 영상은 Supabase 에 있습니다. 따로 돌리는 서버는 없습니다.
- `main` 에 푸시하면 Vercel 이 빌드해서 바로 올립니다. 다른 브랜치는 미리보기 주소로만 올라갑니다.

백엔드를 맡은 분은 바로 아래 '백엔드 할 일'부터 보시면 됩니다. 그 뒤는 필요할 때 찾아보는 내용입니다.

## 백엔드 할 일

화면 쪽 코드는 다 되어 있습니다. 1~5번을 마쳐야 `/admin` 에 로그인할 수 있고 데이터베이스 권한도 정리되니, 먼저 차례대로 해 주세요.

- [ ] **1. 프로젝트 열기**<br>
  [Supabase 대시보드](https://supabase.com/dashboard/project/bahikfjsschmlvaazdub)에서 프로젝트가 멈춰 있으면(Paused) 되살립니다. 들어갈 수 없는 프로젝트라면 [새 프로젝트에 연결](#다른-supabase-프로젝트에-연결하기)하면 됩니다.
- [ ] **2. 내려받아 두기**<br>
  [Table Editor](https://supabase.com/dashboard/project/bahikfjsschmlvaazdub/editor)에서 `works` 와 `site` 를 CSV 로 내보냅니다. 4번은 작품과 문구를 바꾸지 않지만, 무료 요금제에는 자동 백업이 없습니다.
- [ ] **3. 관리자 계정 만들기**<br>
  [Authentication › Users](https://supabase.com/dashboard/project/bahikfjsschmlvaazdub/auth/users) 의 *Add user › Create new user* 에서 이메일과 비밀번호로 만듭니다. *Auto Confirm User* 는 켠 채로 두고, 비밀번호는 전에 쓰던 것 말고 새것으로 정합니다. 그다음 [Sign In / Providers](https://supabase.com/dashboard/project/bahikfjsschmlvaazdub/auth/providers) 에서 *Allow new users to sign up* 을 끕니다.
- [ ] **4. 표와 권한 넣기**<br>
  [SQL Editor](https://supabase.com/dashboard/project/bahikfjsschmlvaazdub/sql/new) 에 [`supabase/schema.sql`](supabase/schema.sql) 전체를 붙여 넣고, 위쪽의 `관리자 이메일` 을 3번의 이메일로 바꿔 *Run* 합니다. 확인 창이 뜨면 그대로 실행합니다. 맨 아래 표에 그 이메일과 '막힘' 네 개가 보이면 끝입니다. 오류가 나면 아무것도 바뀌지 않으니 고쳐서 다시 실행하면 됩니다.<br>
  똑같이 꾸민 시험용 데이터베이스에서 확인했고, 운영 데이터베이스에서는 아직 실행해 본 적이 없습니다.
- [ ] **5. 확인하기**<br>
  `/submit` 에서 시험 작품을 하나 올리고, `/admin` 에 3번 계정으로 들어가 승인합니다. 로그인하지 않은 창의 `/works` 에 그 작품이 보이면 된 것입니다. 시험 작품은 `/admin` 에서 지웁니다.

### 그다음

급하지 않습니다. 작품이 쌓이기 전에 정하면 됩니다.

- [ ] **공개 키 바꾸기**<br>
  `src/lib/config.js` 의 키는 예전 방식(`eyJ…`)이고, Supabase 는 [2027년 초에 예전 키를 정리한다](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)고 알렸습니다. [Settings › API Keys](https://supabase.com/dashboard/project/bahikfjsschmlvaazdub/settings/api-keys) 에서 새 공개 키(`sb_publishable_…`)를 만들어 같은 자리에 넣으면 됩니다. 코드는 둘 다 받습니다. 올린 뒤 사이트를 확인하고 나서 예전 키를 끕니다.
- [ ] **저장 공간과 전송량**<br>
  [무료 요금제](https://supabase.com/pricing)는 파일 1GB, 한 달 전송 5GB 입니다. 제출 한 건이 사진 15MB, 영상 50MB 까지이고 사이트는 올린 원본을 그대로 보여 줍니다. 요금제를 올릴지, 사진을 줄여서 보관할지, 영상은 링크로만 받을지 정해야 합니다.
- [ ] **지운 작품의 파일**<br>
  `/admin` 에서 작품을 지우면 표의 줄만 지워지고, 사진과 영상은 `portfolio` 버킷에 남습니다.
- [ ] **새 제출 알림**<br>
  지금은 `/admin` 을 열어 봐야 새 작품이 왔는지 압니다.
- [ ] **제출 횟수 제한**<br>
  로그인 없이 받는 폼이라 모양과 길이만 검사하고 횟수는 세지 않습니다. 장난 제출이 생기면 captcha 를 붙입니다. 승인하기 전에는 사이트에 나오지 않습니다.

## 데이터베이스

설정은 `supabase/schema.sql` 하나에 다 있습니다. 새로 만들 때도, 이미 쓰던 것을 고칠 때도 이 파일을 실행합니다. 여러 번 실행해도 됩니다.

| 이름 | 들어 있는 것 |
| --- | --- |
| `works` 표 | 작품. 한 줄이 작품 하나 |
| `site` 표 | 사이트 문구. 지금은 작품 목록의 첫 문장(`statement`)만 씁니다 |
| `admins` 표 | 관리자 계정. `schema.sql` 이 채웁니다 |
| `portfolio` 버킷 | 사진과 영상. 제출한 것은 `submissions/`, 관리자가 올린 것은 `works/` |

| | 읽기 | 쓰기 |
| --- | --- | --- |
| 방문자 | 승인해서 공개한 작품(제출자 이메일과 메모는 빼고), 사이트 문구 | 작품을 '검토 대기'로 제출, `submissions/` 에 사진과 영상 올리기 |
| 관리자 | 모두 | 모두 |
| 관리자로 등록하지 않은 계정 | 없음 | 없음 |

공개 키는 브라우저에 그대로 보입니다. 그 키로 무엇을 할 수 있는지는 화면이 아니라 위 규칙이 정합니다. `service_role` 키와 `sb_secret_…` 키는 이 규칙을 건너뛰니 저장소에 올리지 않습니다.

- **관리자를 더할 때**: 그 이메일로 할 일 3번과 4번을 한 번 더 합니다. 먼저 있던 관리자는 그대로 남습니다.
- **관리자를 뺄 때**: Authentication › Users 에서 그 계정을 지웁니다.
- **비밀번호를 잊었을 때**: 사이트에는 비밀번호 찾기가 없습니다. 계정을 지우고 3번과 4번을 다시 합니다.
- **규칙을 바꿀 때**: `schema.sql` 을 고쳐 다시 실행합니다. 대시보드에서만 고치면 다음에 이 파일을 실행할 때 지워집니다.
- **`works` 에 칸을 더할 때**: 먼저 `schema.sql` 의 `add column` 과 `grant` 에 적어 실행하고, 그다음 `src/lib/siteGlobals.js` 의 `SHOWN` 과 화면에 넣습니다. `grant` 에 없는 칸이 `SHOWN` 에 있으면 요청이 통째로 거절되어 작품이 하나도 안 보입니다. 관리자만 볼 칸은 `SHOWN` 과 `grant select` 에 넣지 않습니다.

### 다른 Supabase 프로젝트에 연결하기

새 프로젝트로 옮기거나, 운영 데이터를 건드리지 않고 시험해 볼 때의 순서입니다.

1. 새 프로젝트에서 할 일 3번과 4번을 합니다. 표와 버킷도 4번이 만듭니다.
2. `src/lib/config.js` 의 두 값을 새 프로젝트의 주소(`https://<프로젝트 ID>.supabase.co`)와 공개 키로 바꿉니다.
3. `main` 에 푸시하면 운영 사이트가 새 데이터베이스를 씁니다. 시험만 할 때는 커밋하지 않습니다.

이미 올라온 작품이 있으면 표와 파일을 함께 옮겨야 합니다. `image` 와 `video` 에는 예전 프로젝트의 주소가 통째로 적혀 있으니 그 부분도 새 주소로 바꿉니다.

## 화면과 백엔드의 약속

### 작품 한 줄 (`works`)

| 칸 | 형식 | 뜻 |
| --- | --- | --- |
| `id` | uuid | 데이터베이스가 정합니다 |
| `slug` | text, 하나뿐 | 작품 주소. 제출은 `sub-…`, 관리자가 만든 것은 `work-001` |
| `title`, `student` | text | 작품 제목, 학생 이름 |
| `category` | text | `installation` `mapping` `animation` `vfx` `game` |
| `zone` | text | `current` 재학생, `alumni` 졸업생 |
| `year` | text | 제작 연도 |
| `tools` | text[] | 도구 |
| `statement` | text | 한 줄 소개 |
| `paragraphs` | text[] | 작품 설명. 문단마다 하나 |
| `dimensions`, `exhibition` | text | 규격과 재료, 전시와 상영 |
| `ratio` | text | 전시장에 걸리는 비율. `16:10` `9:16` 등 |
| `image` | text | 대표 이미지의 공개 주소. 꼭 있어야 합니다 |
| `video` | text | 올린 영상의 공개 주소 |
| `video_url` | text | YouTube, Vimeo 링크 |
| `status` | text | `pending` 검토 대기, `approved` 승인, `rejected` 반려 |
| `published` | boolean | `approved` 이면서 `true` 여야 사이트에 나옵니다 |
| `sort` | integer | 보이는 순서. 관리자 페이지의 ▲▼ |
| `submitter_email`, `submitter_note` | text | 제출자 이메일과 메모. 관리자만 봅니다 |
| `created_at`, `updated_at` | timestamptz | 만든 때, 고친 때 |

### 화면이 부르는 함수 (`window.PortfolioAPI`)

`/submit` 과 `/admin` 은 `src/lib/portfolioApi.js` 의 이 함수들만 부릅니다.

| 함수 | 쓰는 곳 | 하는 일 |
| --- | --- | --- |
| `upload(file, path)` | 제출, 관리자 | `portfolio` 버킷에 올리고 공개 주소를 돌려줍니다 |
| `submitWork(row)` | 제출 | 작품을 `pending`, 비공개로 넣습니다 |
| `auth.signIn` `signOut` `getUser` `onChange` | 관리자 | 이메일과 비밀번호 로그인 |
| `isAdmin()` | 관리자 | 로그인한 계정이 관리자인지. 데이터베이스의 `is_admin()` 을 부릅니다 |
| `listWorks({ all: true })` | 관리자 | 모든 작품. `all` 이 없으면 공개한 작품만 |
| `saveWork(row)` | 관리자 | 만들기와 고치기. 승인은 `status` 와 `published` 를 바꿔 저장하는 것입니다 |
| `deleteWork(id)` | 관리자 | 지우기 |
| `reorder([{ id, slug }, …])` | 관리자 | 받은 순서대로 `sort` 를 1부터 매깁니다 |
| `getSite()`, `saveSite({ statement: […] })` | 관리자 | 사이트 문구 읽기와 저장 |

### 방문자 화면이 읽는 것

홈과 작품 페이지는 빨리 열리도록 라이브러리 없이 두 가지만 읽습니다.

- 작품: `GET /rest/v1/works`. `src/lib/siteGlobals.js` 의 `publicWorks` 한 곳에서, 방문자에게 보여 줄 칸만 이름을 적어 청합니다. `select=*` 는 데이터베이스가 거절합니다.
- 문구: `GET /rest/v1/site?select=key,value`. `src/pages/vanilla/portfolio.js` 에 있습니다.

Supabase 가 아닌 것으로 바꾼다면 `portfolioApi.js` 의 `remote` 와 이 두 요청을 같은 모양으로 다시 만들면 됩니다.

## 파일

| 백엔드와 닿아 있는 파일 | 하는 일 |
| --- | --- |
| `supabase/schema.sql` | 표, 버킷, 권한 |
| `src/lib/config.js` | Supabase 주소와 공개 키 |
| `src/lib/supabase.js` | supabase-js 연결 |
| `src/lib/portfolioApi.js` | 제출과 관리자 화면이 부르는 함수 |
| `src/lib/siteGlobals.js` | 방문자 화면의 작품 읽기 |
| `api/geo.js` | 접속한 나라를 알려 주는 Vercel 함수. 한국이면 한국어로, 아니면 영어로 엽니다 |
| `vercel.json` | 주소 규칙과 보안 머리글 |

| 주소 | 화면 | `src/pages/vanilla/` 의 파일 |
| --- | --- | --- |
| `/` | 홈. 3D 는 `src/lib/home*.js` | `home.*` |
| `/works`, `/portfolio` | 작품 전시장, 목록, 상세 | `portfolio.*` |
| `/submit` | 작품 제출. 누구나 | `submit.*` |
| `/admin` | 승인, 수정, 삭제, 순서, 사이트 문구 | `admin.*` |
| `/credits` | 제작진 | `credits.*` |

- `src/pages/*Page.jsx` 가 위 HTML·CSS·JS 를 불러와 실행합니다. 공통 머리와 발은 `chrome.js`, 글자와 색은 `base.css` 에 있습니다.
- 영어판은 한국어 문장을 열쇠로 `src/lib/i18n-en.js` 에서 찾습니다. 한국어 문장을 고치면 이 파일의 같은 문장도 고쳐야 영어로 나옵니다.
- `src/components/` 는 예전 코드이고 지금은 쓰지 않습니다.

## 내 컴퓨터에서 보기

Node.js 22.12 이상이 필요합니다.

```bash
npm install
npm run dev       # http://localhost:3000
npm run build     # dist/ 에 빌드
```

- 내 컴퓨터에서도 운영 데이터베이스에 연결됩니다. `/admin` 에서 저장하면 운영 사이트가 바로 바뀝니다.
- `src/lib/config.js` 의 두 값을 `""` 로 비우면 데이터베이스 없이 열립니다. 제출한 작품은 그 브라우저에만 저장되고, `/admin` 에는 아무 이메일과 비밀번호로 들어가 승인까지 해 볼 수 있습니다.
