# 서울예술대학교 디지털아트전공 홈페이지 — 테스트 배포 안내

정적 페이지 한 장(`index.html`)입니다. 서버 코드가 없어 Vercel 에 그대로 올리면 되고,
작품은 Supabase 에서 읽습니다.

## 폴더 구성
| 파일 | 역할 |
| --- | --- |
| `index.html` | 홈페이지 전체 (Cascades 토큰·컴포넌트, 픽셀 로고 씬 포함) |
| `config.js` | Supabase URL 과 anon key 를 넣는 자리. 비어 있으면 폼이 "연결 전" 안내만 띄움 |
| `vercel.json` | Vercel 정적 배포 설정 |
| `supabase/schema.sql` | 데이터베이스 표, 파일 저장소, 누가 무엇을 할 수 있는지(RLS) |
| `logo.png`, `logo-grid.json` | 원본 로고와 32×34 픽셀 그리드 (참고용) |

## 1. Supabase (데이터베이스)

작품과 사이트 문구, 올린 사진·영상이 들어 있습니다. 설정은 `supabase/schema.sql` 파일 하나이고, 새로 만들 때도 이미 쓰던 것을 잠글 때도 같습니다.

1. **관리자 계정**: 대시보드 › Authentication › Users › *Add user* 에서 이메일과 비밀번호로 계정을 만듭니다.
2. **가입 막기**: Authentication › Sign In / Providers 에서 *Allow new users to sign up* 을 끕니다.
3. **표와 잠금**: SQL Editor 에 `supabase/schema.sql` 전체를 붙여넣고, 위쪽의 `관리자 이메일`을 1번의 이메일로 바꿔 Run. 맨 아래 표에 본인 이메일과 '막힘'이 보이면 끝입니다. 오류가 나면 아무것도 바뀌지 않습니다.
4. **연결**: Settings › API Keys 의 공개 키와 프로젝트 주소를 `src/lib/config.js` 에 적습니다.

| | 할 수 있는 일 |
| --- | --- |
| 누구나 | 승인해서 공개한 작품 읽기(제출자 이메일과 메모는 빼고), 작품을 '검토 대기'로 제출, `submissions/` 폴더에 사진·영상 올리기 |
| 관리자 | 작품 읽기·고치기·지우기, 사이트 문구 저장, 파일 관리 |

- 공개 키는 브라우저에 그대로 보입니다. 누가 무엇을 할 수 있는지는 화면이 아니라 위 파일의 규칙이 정합니다. `service_role` · `sb_secret_` 로 시작하는 키는 코드에 넣지 마세요.
- 관리자를 더하려면 1번과 3번을 그 이메일로 한 번 더 하고, 빼려면 Users 에서 그 계정을 지웁니다.
- 규칙을 바꿀 때는 대시보드에서 하나씩 고치지 말고 `supabase/schema.sql` 을 고쳐 다시 실행합니다.

## 2. Vercel (약 3분)
터미널에서 이 폴더로 이동한 뒤:

```bash
cd ~/Desktop/02_코드/seoularts-digital-art
npx vercel login
npx vercel --prod
```

질문이 나오면 모두 Enter(기본값). 끝나면 `https://<프로젝트명>.vercel.app` 주소가 출력됩니다.
CLI 대신 https://vercel.com/new 에서 이 폴더를 드래그해 올려도 같습니다.

수정 후 다시 배포하려면 `npx vercel --prod` 만 다시 실행하면 됩니다.

## 3. 배포 후 확인
- 첫 화면 인트로(픽셀 조립 3초)와 스크롤 챕터 전환
- 입학안내 버튼 → 서울예대 입학처 페이지 새 탭

## 4. 포트폴리오 관리자 페이지 (`/admin`)

`admin.html` 에서 작품을 추가·수정·삭제하고 이미지·GIF·영상을 올리면 `portfolio.html` 이 그 데이터를 바로 씁니다.
관리자에서 저장한 작품이 하나도 없으면 사이트는 `portfolio-data.js` 의 자리표시 작품을 보여줍니다.

1번 항목에서 만든 관리자 계정의 이메일과 비밀번호로 `/admin` 에 로그인합니다. 비밀번호는 Supabase 만 알고, 코드에는 없습니다.

관리자 페이지에서 할 수 있는 것
- 작품: 제목 · 학생 · 분야(installation / mapping / animation / vfx / game) · 연도 · 도구 · 한 문장 · 본문 · 첫 화면 타일 화면비 · 이미지(jpg/png/gif) · 영상(mp4/webm) · 공개 여부, 목록 순서(▲▼). 번호는 순서대로 001부터 자동.
- 사이트 정보: 목록 페이지 첫 문장, 첫 화면 태그라인, strapline, 소개, 연락처.
- 올린 파일은 Supabase Storage 의 `portfolio` 버킷에 들어가고 공개 주소로 사이트에 표시됩니다.

## 5. 작품 게시 페이지 (`/submit`) 와 데이터 계약 — 백엔드 담당자용

`submit.html` 은 학생 누구나 작품을 올리는 공개 페이지입니다. 제출은 항상 **검토 대기(pending) · 비공개** 로 들어가고,
관리자(`/admin`)의 "검토 대기" 목록에서 **승인 · 게시 / 수정만 저장 / 반려** 를 고릅니다. 승인된 작품만 사이트에 나옵니다.

프론트엔드(`submit.html`, `admin.html`)는 오직 `portfolio-api.js` 의 `window.PortfolioAPI` 만 호출합니다.
백엔드를 Supabase 가 아닌 것으로 바꾸려면 그 파일의 `remote` 객체만 같은 계약으로 다시 구현하면 되고, 화면 코드는 손댈 필요가 없습니다.
`config.js` 가 비어 있으면 자동으로 **미리보기 모드**(이 브라우저의 localStorage)로 동작하므로 백엔드 없이도 제출 → 승인 → 사이트 표시 흐름을 볼 수 있습니다.

### 작품(work) 한 건의 모양
| 필드 | 타입 | 설명 |
|---|---|---|
| id | uuid/string | 서버가 부여 |
| sort | int | 게시 순서 (관리자 ▲▼). 번호 001… 은 이 순서로 화면에서 계산 |
| slug | string | 주소용, 유일. 제출은 `sub-…`, 관리자 생성은 `work-001` 식 |
| title, student | string | 제목, 학생 이름 |
| category | string | installation · mapping · animation · vfx · game |
| year | string | 제작 연도 |
| tools | string[] | 도구 |
| statement | string | 한 문장 |
| paragraphs | string[] | 본문 문단 |
| ratio | string | 첫 화면 타일 화면비 `16:10` 등 |
| image, video | string/null | 공개 URL (이미지 필수, 영상 선택) |
| status | string | pending · approved · rejected |
| published | bool | 사이트 표시 여부 (approved 이면서 true 일 때만 공개) |
| submitter_email, submitter_note | string/null | 제출자 연락처·메모 (관리자만 봄) |
| created_at, updated_at | timestamp | |

### 프론트엔드가 부르는 함수 (`PortfolioAPI`)
| 함수 | 누가 | 하는 일 |
|---|---|---|
| `listWorks({all})` | 사이트·관리자 | all 이 없으면 `published && status='approved'` 만, 있으면 전부 (관리자) |
| `getSite()` | 사이트·관리자 | `{statement, taglines, strapline, intro, contact}` |
| `upload(file, path)` | 게시·관리자 | 파일 저장 후 공개 URL 반환. 게시 페이지는 `submissions/<slug>/…`, 관리자는 `works/<slug>/…` 경로 |
| `submitWork(row)` | 게시 페이지 (로그인 없음) | `status='pending', published=false` 로 새 작품 생성 |
| `saveWork(row)` | 관리자 | 생성/수정 (승인 = status→approved, published→true, sort 부여) |
| `deleteWork(id)` | 관리자 | 삭제 |
| `reorder([{id, slug}…])` | 관리자 | 순서대로 sort 1… 부여 |
| `saveSite(map)` | 관리자 | 사이트 정보 저장 |
| `auth.getUser / signIn / signOut / onChange`, `isAdmin()` | 관리자 | 로그인과 관리자 여부 (`admins` 표에 있는 계정인지) |

홈과 `portfolio.html`(공개 사이트)은 라이브러리 없이 REST 로 `works`(승인·게시된 것)와 `site` 만 읽습니다. 작품은 `src/lib/siteGlobals.js` 의 `publicWorks` 한 곳에서, 공개해도 되는 칸만 이름을 적어 청합니다(`select=*` 는 데이터베이스가 거절합니다).
Supabase 를 쓸 때 필요한 테이블·정책은 `supabase/schema.sql` 에 다 있고, 다시 실행해도 안전합니다.
공개 제출은 anon 키로 insert 하므로 스팸이 걱정되면 백엔드에서 rate limit 이나 captcha 를 붙이면 됩니다. 어차피 관리자가 승인해야 게시됩니다.
