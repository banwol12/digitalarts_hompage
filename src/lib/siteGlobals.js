import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config';

/* 작품 페이지의 기본 문구. 작품 목록은 Supabase 의 승인·공개 작품으로 채운다 (portfolio.js applyRemote).
   contact.email 은 비어 있으면 꼬리말에 이메일 단추를 그리지 않는다 */
export const PORTFOLIO_DATA = {
  brand: 'DIGITAL ARTS',
  taglines: ['PIXELS PAST THE PANEL', 'SIGNALS SHAPING SPACE', 'SCREENS SET ON STAGES', 'CODE CRAFTING CULTURE'],
  strapline: 'for the screen and beyond',
  statement: ['화면 안에서 시작해', '공간과 관객 사이로 나간다.'],
  intro: '서울예술대학교 디지털아트전공 학생들의 작품 아카이브입니다. 코드와 데이터, 센서, 빛과 소리로 만든 작업을 연도와 분야로 정리했습니다.',
  works: [],   /* 작품은 관리자 페이지(Supabase works 테이블)에서만 넣는다. 가짜 작품은 두지 않는다 — DB 를 못 읽으면 방문자에게 '[작품 제목 001]' 이 보였다 (2027-01-01) */
  about: {
    heading: ['우리는 화면을 만들지 않는다.', '화면이 놓일 공간을 만든다.'],
    intro: '디지털아트전공은 코드와 데이터, 센서, 빛과 소리를 재료로 다루는 예술가를 기릅니다. 작품은 실시간으로 반응하고, 공간의 스케일로 커지고, 인공지능과 함께 태어납니다.',
    services: [
      { n:'001', label:'installation', body:'센서와 카메라, 관객의 움직임이 입력이 되는 공간 작품.' },
      { n:'002', label:'mapping', body:'프로젝션 맵핑과 미디어 파사드, 무대 영상.' },
      { n:'003', label:'animation', body:'2D·3D 애니메이션과 모션 그래픽.' },
      { n:'004', label:'vfx', body:'실사 합성과 시각효과, 실시간 렌더링.' },
      { n:'005', label:'game', body:'게임 엔진으로 만든 인터랙티브 세계와 플레이.' }
    ]
  },
  contact: { email: '', address: ['Seoul Institute of the Arts'], instagram: 'https://www.instagram.com/seoularts_digitalarts/', youtube: 'https://www.youtube.com/@sia_digitalarts' }
};

/* 포트폴리오·작품 게시·관리자 스크립트가 읽는 전역값 — React 로 옮기기 전에는 config.js · portfolio-data.js 를 <script> 로 불러 채웠다.
   이것이 빠져 궤도에 작품이 하나도 뜨지 않았다 (Supabase 에 승인된 작품이 없거나 못 읽으면 그렇다고 알려 준다) */
export function installSiteGlobals() {
  window.SITE_CONFIG = { SUPABASE_URL, SUPABASE_ANON_KEY };
  if (!window.PORTFOLIO_DATA) window.PORTFOLIO_DATA = PORTFOLIO_DATA;
}
