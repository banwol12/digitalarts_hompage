import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config';

/* 작품 페이지의 기본값. 작품은 관리자 페이지(Supabase works 테이블)에서만 넣고, 승인·공개된 것만 나온다 (portfolio.js applyRemote).
   가짜 작품은 두지 않는다 — DB 를 못 읽으면 방문자에게 '[작품 제목 001]' 이 보였다 (2027-01-01) */
export const PORTFOLIO_DATA = {
  statement: ['화면 안에서 시작해', '공간과 관객 사이로 나간다.'],   /* 목록의 첫 문장. 관리자 페이지의 사이트 탭에서 바꿀 수 있다 */
  works: []
};

/* 승인해서 공개한 작품을 읽는 단 한 곳 (홈과 작품 페이지가 함께 쓴다). 방문자가 봐도 되는 칸만 청한다 —
   제출자 이메일(submitter_email)과 메모(submitter_note)는 데이터베이스도 내주지 않아 select=* 는 통째로 거절된다 (supabase/schema.sql).
   아직 없는 칸이 있으면 그 칸만 빼고 다시 청한다 (schema.sql 을 실행하기 전의 데이터베이스) */
const SHOWN = 'slug,title,student,category,zone,year,tools,statement,paragraphs,dimensions,exhibition,ratio,image,video,video_url'.split(',');
export const KEY_HEADERS = { apikey: SUPABASE_ANON_KEY, ...(/^eyJ/.test(SUPABASE_ANON_KEY) && { Authorization: 'Bearer ' + SUPABASE_ANON_KEY }) };   /* 새 공개 키(sb_publishable_…)는 apikey 머리글로만 보낸다 */
export function publicWorks(rest) {
  return fetch(SUPABASE_URL + '/rest/v1/works?select=' + SHOWN + '&published=eq.true&status=eq.approved&order=sort.asc,' + rest, { headers: KEY_HEADERS }).then(async (r) => {
    if (r.ok) return r.json();
    const lack = r.status === 400 && /column works\.(\w+) does not exist/.exec((await r.json()).message);
    if (!lack || !SHOWN.includes(lack[1])) throw new Error('HTTP ' + r.status);
    SHOWN.splice(SHOWN.indexOf(lack[1]), 1);
    return publicWorks(rest);
  });
}

/* 포트폴리오·작품 게시·관리자 스크립트가 읽는 전역값 — React 로 옮기기 전에는 config.js · portfolio-data.js 를 <script> 로 불러 채웠다.
   이것이 빠져 궤도에 작품이 하나도 뜨지 않았다 (Supabase 에 승인된 작품이 없거나 못 읽으면 그렇다고 알려 준다) */
export function installSiteGlobals() {
  window.SITE_CONFIG = { SUPABASE_URL, SUPABASE_ANON_KEY, KEY_HEADERS, publicWorks };
  if (!window.PORTFOLIO_DATA) window.PORTFOLIO_DATA = PORTFOLIO_DATA;
}
