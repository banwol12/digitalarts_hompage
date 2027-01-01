import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config';

/* 작품 페이지의 기본값. 작품은 관리자 페이지(Supabase works 테이블)에서만 넣고, 승인·공개된 것만 나온다 (portfolio.js applyRemote).
   가짜 작품은 두지 않는다 — DB 를 못 읽으면 방문자에게 '[작품 제목 001]' 이 보였다 (2027-01-01) */
export const PORTFOLIO_DATA = {
  statement: ['화면 안에서 시작해', '공간과 관객 사이로 나간다.'],   /* 목록의 첫 문장. 관리자 페이지의 사이트 탭에서 바꿀 수 있다 */
  works: []
};

/* 포트폴리오·작품 게시·관리자 스크립트가 읽는 전역값 — React 로 옮기기 전에는 config.js · portfolio-data.js 를 <script> 로 불러 채웠다.
   이것이 빠져 궤도에 작품이 하나도 뜨지 않았다 (Supabase 에 승인된 작품이 없거나 못 읽으면 그렇다고 알려 준다) */
export function installSiteGlobals() {
  window.SITE_CONFIG = { SUPABASE_URL, SUPABASE_ANON_KEY };
  if (!window.PORTFOLIO_DATA) window.PORTFOLIO_DATA = PORTFOLIO_DATA;
}
