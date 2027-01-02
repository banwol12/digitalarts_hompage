import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config';
import { demoData } from './demoSeed';

/* 작품 페이지의 기본값. 작품은 관리자 페이지(Supabase works 테이블)에서만 넣고, 승인·공개된 것만 나온다 (portfolio.js applyRemote).
   가짜 작품은 두지 않는다 — DB 를 못 읽으면 방문자에게 '[작품 제목 001]' 이 보였다 (2027-01-01) */
export const PORTFOLIO_DATA = {
  statement: ['화면 안에서 시작해', '공간과 관객 사이로 나간다.'],   /* 목록의 첫 문장. 관리자 페이지의 사이트 탭에서 바꿀 수 있다 */
  works: []
};

/* ── 미리보기(local) 모드: Supabase 대신 이 브라우저의 localStorage 로 돈다 (portfolioApi.js 의 local).
   config.js 가 비어 있을 때, 그리고 주소에 ?demo=1 을 한 번 붙인 브라우저에서 (?demo=0 으로 끈다). 운영 주소에서는 켜지지 않는다 — 방문자가 링크 하나로 가짜 자료를 보게 되지 않도록.
   모드는 페이지를 열 때 한 번만 정한다. 전에는 주소의 ? 뒤가 바뀔 때마다(연락 페이지의 replaceState · 페이지 이동) 다시 알아봐서, 다른 탭이 미리보기를 켜거나 끄면
   이미 만들어 둔 SITE_CONFIG · PortfolioAPI 와 읽는 곳이 어긋났다 (보통 모드 화면에 시연 자료가 뜨거나 그 반대). ?demo=1 · ?demo=0 은 늘 새로 열리면서 온다 */
const PROD = 'digitalarts-homepage.vercel.app';
let local = null;
function isLocal() {
  if (local !== null) return local;
  let demo = false;
  if (location.hostname !== PROD) try {
    const v = new URLSearchParams(location.search).get('demo');
    if (v === '1') localStorage.setItem('pf-demo', '1'); else if (v === '0') localStorage.removeItem('pf-demo');
    demo = localStorage.getItem('pf-demo') === '1';
  } catch (e) { /* 저장이 막힌 브라우저에서는 미리보기를 켤 수 없다 */ }
  return (local = demo || !(SUPABASE_URL && SUPABASE_ANON_KEY));
}
function read(key, none) { try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? none : v; } catch (e) { return none; } }
function pick(row, cols) { const o = {}; cols.forEach((c) => { o[c] = row[c] === undefined ? null : row[c]; }); return o; }
const byCreated = (a, b) => String(a.created_at || '').localeCompare(String(b.created_at || ''));

/* 시연 자료는 회원이 하나도 없는 브라우저에 한 번만 넣는다. 전에 미리보기로 넣어 둔 작품과 사이트 문구는 그대로 두고 그 뒤에 잇는다 */
function seed() {
  try {
    if (localStorage.getItem('pf-seeded') || read('pf-members', []).length) return;
    const d = demoData();
    Object.keys(d).forEach((k) => {
      const had = read(k, null);
      localStorage.setItem(k, JSON.stringify(Array.isArray(d[k]) ? (Array.isArray(had) ? had : []).concat(d[k]) : { ...d[k], ...had }));
    });
    localStorage.setItem('pf-seeded', '1');
  } catch (e) { /* 저장이 막혔거나 가득 찼으면 빈 채로 돈다 */ }
}

/* 승인해서 공개한 작품을 읽는 단 한 곳 (홈과 작품 페이지가 함께 쓴다). 방문자가 봐도 되는 칸만 청한다 —
   제출자 이메일(submitter_email)과 메모(submitter_note)는 데이터베이스도 내주지 않아 select=* 는 통째로 거절된다 (supabase/schema.sql).
   아직 없는 칸이 있으면 그 칸만 빼고 다시 청한다 (schema.sql 을 실행하기 전의 데이터베이스). owner · credits 는 함께 생기는 칸이라 하나가 없으면 둘 다 뺀다 (헛걸음 한 번으로 끝나게).
   빠진 칸은 owner: null · credits: [] 로 채워 돌려준다 — 화면이 옛 데이터베이스를 따로 살피지 않아도 되게.
   로그인한 사람도 공개 작품은 늘 방문자(anon)로 읽는다: 로그인한 역할은 표의 모든 칸을 읽을 수 있어 규칙을 열면 제출자 이메일이 샌다 */
const COLS = 'id,slug,title,student,category,zone,year,tools,statement,paragraphs,dimensions,exhibition,ratio,image,video,video_url,owner,credits'.split(','), MEMBER_COLS = ['owner', 'credits'];
const SHOWN = COLS.slice();
export const KEY_HEADERS = { apikey: SUPABASE_ANON_KEY, ...(/^eyJ/.test(SUPABASE_ANON_KEY) && { Authorization: 'Bearer ' + SUPABASE_ANON_KEY }) };   /* 새 공개 키(sb_publishable_…)는 apikey 머리글로만 보낸다 */
export function publicWorks(rest) {
  if (isLocal()) return Promise.resolve().then(() => localWorks(rest));
  const cols = SHOWN.slice();
  return fetch(SUPABASE_URL + '/rest/v1/works?select=' + cols + '&published=eq.true&status=eq.approved&order=sort.asc,' + rest, { headers: KEY_HEADERS }).then(async (r) => {
    if (r.ok) { const rows = await r.json(); return cols.includes('owner') ? rows : rows.map((w) => ({ ...w, owner: null, credits: [] })); }
    const lack = r.status === 400 && /column works\.(\w+) does not exist/.exec((await r.json()).message);
    if (!lack || !cols.includes(lack[1])) throw new Error('HTTP ' + r.status);
    /* 함께 떠난 다른 요청이 그 칸을 먼저 뺐을 수 있다 (홈과 작품 페이지가 동시에 읽을 때) — 이미 빠졌어도 다시 청한다. 전에는 늦게 돌아온 쪽이 실패했다 */
    (MEMBER_COLS.includes(lack[1]) ? MEMBER_COLS : [lack[1]]).forEach((c) => { if (SHOWN.includes(c)) SHOWN.splice(SHOWN.indexOf(c), 1); });
    return publicWorks(rest);
  });
}
/* local: 데이터베이스의 규칙과 같은 것만 — 공개 · 승인, 그리고 주인이 확인된 회원(live)이거나 조교가 넣은 작품. rest 는 'created_at.asc' · 'created_at.desc&limit=3' 꼴 */
function localWorks(rest) {
  const live = {}; read('pf-profiles', []).forEach((p) => { live[p.id] = p.live; });
  const dir = /created_at\.desc/.test(rest || '') ? -1 : 1, lim = /limit=(\d+)/.exec(rest || '');
  const rows = read('pf-works', []).filter((w) => w.published && w.status === 'approved' && (!w.owner || live[w.owner]))
    .sort((a, b) => (a.sort || 0) - (b.sort || 0) || dir * byCreated(a, b)).map((w) => ({ ...pick(w, COLS), credits: w.credits || [] }));
  return lim ? rows.slice(0, +lim[1]) : rows;
}

/* 공개된 포트폴리오 (사람들). 확인된 회원(live)이 공개해 둔(published) 것만 온다. 회원 표가 아직 없는 데이터베이스(404)에서는 빈 목록 */
const PEOPLE = 'id,handle,name,kind,headline,bio,org,fields,links,avatar,open,email';
export function publicPeople() {
  if (isLocal()) return Promise.resolve().then(() => read('pf-profiles', []).filter((p) => p.live && p.published).sort(byCreated).map((p) => pick(p, PEOPLE.split(','))));
  return fetch(SUPABASE_URL + '/rest/v1/profiles?select=' + PEOPLE + '&order=created_at.asc', { headers: KEY_HEADERS }).then((r) => {
    if (r.ok) return r.json();
    if (r.status === 404) return [];
    throw new Error('HTTP ' + r.status);
  });
}

/* 로그인 흔적이 있는가 — 하위 메뉴가 '로그인' / '내 페이지' 를 고르는 데만 쓴다 (supabase-js 를 받지 않고 알아본다. 실제 권한은 데이터베이스가 본다) */
let TOKEN = '';
try { TOKEN = 'sb-' + new URL(SUPABASE_URL).hostname.split('.')[0] + '-auth-token'; } catch (e) { /* config.js 가 비어 있다 */ }   /* supabase-js 가 세션을 두는 자리 */
export function signedIn() { try { return isLocal() ? !!localSession() : !!localStorage.getItem(TOKEN); } catch (e) { return false; } }
/* local 모드의 로그인 { id, email }. 그 계정이 pf-users 에 같은 id 로 있을 때만 믿는다 — 손대거나 깨진 값, 지워진 계정의 것은 치우고 로그아웃한 것으로 본다.
   전에는 값이 있기만 하면 로그인으로 쳐서, 없는 계정으로 가입 신청까지 됐고 메뉴는 '내 페이지' 인데 me() 는 null 이었다. portfolioApi.js 의 local 도 이것으로 묻는다 (같은 답이 나오게) */
export function localSession() {
  const s = read('pf-session', null), users = read('pf-users', []);
  if (s && typeof s === 'object' && typeof s.id === 'string' && typeof s.email === 'string' && Array.isArray(users) && users.some((u) => u && u.id === s.id && u.email === s.email)) return { id: s.id, email: s.email };
  try { if (localStorage.getItem('pf-session') !== null) localStorage.removeItem('pf-session'); } catch (e) { /* 저장이 막혀 있으면 로그인도 없다 */ }
  return null;
}
export function markAccount(root) {
  const t = signedIn() ? '내 페이지' : '로그인';
  (root || document).querySelectorAll('[data-acct]').forEach((a) => { if (a.textContent !== t) a.textContent = t; });
}

/* 포트폴리오·작품 게시·관리자 스크립트가 읽는 전역값 — React 로 옮기기 전에는 config.js · portfolio-data.js 를 <script> 로 불러 채웠다.
   이것이 빠져 궤도에 작품이 하나도 뜨지 않았다 (Supabase 에 승인된 작품이 없거나 못 읽으면 그렇다고 알려 준다).
   local 모드에서는 연결 정보가 빈 값으로 보인다 — 홈과 작품 페이지가 그것을 보고 이 브라우저의 작품(pf-works)을 읽는다.
   한 번 만든 객체를 그대로 둔다 (페이지마다 불린다. portfolioApi.js 가 이 객체가 바뀌었는지로 API 를 다시 만들지 정한다) */
let installed = false;
export function installSiteGlobals() {
  if (!installed || !window.SITE_CONFIG) {
    installed = true;
    const l = isLocal();
    if (l) seed();
    window.SITE_CONFIG = { SUPABASE_URL: l ? '' : SUPABASE_URL, SUPABASE_ANON_KEY: l ? '' : SUPABASE_ANON_KEY, KEY_HEADERS: l ? {} : KEY_HEADERS, publicWorks, publicPeople, signedIn, markAccount, LOCAL: l };
  }
  if (!window.PORTFOLIO_DATA) window.PORTFOLIO_DATA = PORTFOLIO_DATA;
}
