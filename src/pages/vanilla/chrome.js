/* 모든 페이지가 함께 쓰는 머리와 발의 마크업 — 메뉴를 고칠 곳은 여기 하나다 (모양은 base.css).
   홈: siteHeader() · siteFooter(true). 메뉴는 그 화면으로 굴러가고, 밝은 칸(.nav-ind) 하나가 지금 화면을 따라 옮겨 다닌다 (home.js 의 moveInd)
   다른 페이지: siteHeader('c3') 처럼 지금 있는 메뉴를 준다 (메뉴에 없는 제작진은 ''). 메뉴는 홈의 그 화면으로 입장 없이 바로 가고(/#fa → index.html 의 __boot.back), 로고는 홈에서 마지막으로 보던 화면으로 간다 */
const MENU = [['c1', '전공소개'], ['cu', '커리큘럼'], ['c2', '진로'], ['c3', 'Students'], ['fa', '교수진'], ['c4', '입학']];
const ADMISSION = 'https://www.seoularts.ac.kr/web/cop/bbsWeb/selectBoardList.do?bbsId=BBSMSTR_000000000924';
const LINKS = [['https://www.instagram.com/seoularts_digitalarts/', 'Instagram'], ['https://www.youtube.com/@sia_digitalarts', 'YouTube'], ['https://www.seoularts.ac.kr/web/main/mainPage.do', '대학 홈페이지']];

const NEW = '<span class="vh"> (새 창)</span>';                                     /* 화면 읽기에만 들리는 말: 누르면 다른 창이 열린다 */

const SYMBOLS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="logo" viewBox="0 0 32 34"><path d="M22 0h1v1h-1zM12 1h5v1h-5zM22 1h1v1h-1zM9 2h12v1h-12zM23 2h1v1h-1zM7 3h15v1h-15zM23 3h1v1h-1zM6 4h16v1h-16zM23 4h1v1h-1zM5 5h17v1h-17zM23 5h1v1h-1zM26 5h1v1h-1zM4 6h13v1h-13zM18 6h4v1h-4zM23 6h1v1h-1zM26 6h1v1h-1zM3 7h14v1h-14zM18 7h4v1h-4zM23 7h1v1h-1zM26 7h2v1h-2zM2 8h15v1h-15zM19 8h2v1h-2zM23 8h1v1h-1zM25 8h3v1h-3zM1 9h16v1h-16zM19 9h1v1h-1zM22 9h2v1h-2zM25 9h3v1h-3zM1 10h16v1h-16zM19 10h1v1h-1zM22 10h1v1h-1zM25 10h4v1h-4zM30 10h1v1h-1zM1 11h10v1h-10zM12 11h5v1h-5zM21 11h2v1h-2zM25 11h4v1h-4zM30 11h1v1h-1zM0 12h11v1h-11zM13 12h4v1h-4zM21 12h2v1h-2zM24 12h2v1h-2zM27 12h2v1h-2zM30 12h1v1h-1zM0 13h12v1h-12zM13 13h4v1h-4zM20 13h2v1h-2zM24 13h2v1h-2zM27 13h1v1h-1zM30 13h2v1h-2zM0 14h12v1h-12zM14 14h2v1h-2zM20 14h2v1h-2zM24 14h2v1h-2zM27 14h1v1h-1zM29 14h3v1h-3zM0 15h12v1h-12zM14 15h2v1h-2zM20 15h2v1h-2zM24 15h2v1h-2zM27 15h1v1h-1zM29 15h3v1h-3zM0 16h12v1h-12zM14 16h2v1h-2zM19 16h3v1h-3zM24 16h2v1h-2zM29 16h3v1h-3zM0 17h12v1h-12zM14 17h2v1h-2zM18 17h4v1h-4zM25 17h1v1h-1zM29 17h3v1h-3zM0 18h8v1h-8zM9 18h3v1h-3zM14 18h1v1h-1zM18 18h4v1h-4zM25 18h1v1h-1zM29 18h3v1h-3zM0 19h7v1h-7zM9 19h2v1h-2zM18 19h5v1h-5zM25 19h2v1h-2zM29 19h3v1h-3zM0 20h7v1h-7zM9 20h2v1h-2zM18 20h5v1h-5zM26 20h1v1h-1zM29 20h3v1h-3zM1 21h6v1h-6zM9 21h2v1h-2zM14 21h2v1h-2zM19 21h4v1h-4zM28 21h1v1h-1zM30 21h2v1h-2zM1 22h6v1h-6zM9 22h1v1h-1zM13 22h3v1h-3zM19 22h5v1h-5zM30 22h1v1h-1zM1 23h6v1h-6zM9 23h1v1h-1zM13 23h2v1h-2zM20 23h4v1h-4zM30 23h1v1h-1zM2 24h5v1h-5zM9 24h2v1h-2zM13 24h2v1h-2zM20 24h5v1h-5zM29 24h2v1h-2zM2 25h6v1h-6zM10 25h1v1h-1zM14 25h2v1h-2zM21 25h5v1h-5zM29 25h1v1h-1zM3 26h3v1h-3zM7 26h1v1h-1zM14 26h2v1h-2zM18 26h1v1h-1zM21 26h5v1h-5zM28 26h1v1h-1zM4 27h2v1h-2zM15 27h1v1h-1zM18 27h1v1h-1zM23 27h3v1h-3zM28 27h1v1h-1zM5 28h2v1h-2zM16 28h1v1h-1zM18 28h2v1h-2zM24 28h1v1h-1zM27 28h1v1h-1zM6 29h2v1h-2zM19 29h3v1h-3zM7 30h2v1h-2zM11 30h3v1h-3zM20 30h3v1h-3zM11 31h3v1h-3zM20 31h4v1h-4zM11 32h4v1h-4zM21 32h3v1h-3zM12 33h3v1h-3z"/></symbol>
  <symbol id="arrow-up-right" viewBox="0 0 24 24"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></symbol>
  <symbol id="arrow-up" viewBox="0 0 24 24"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></symbol>
  <symbol id="arrow-left" viewBox="0 0 24 24"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></symbol>
  <symbol id="arrow-right" viewBox="0 0 24 24"><path d="m12 5 7 7-7 7"/><path d="M5 12h14"/></symbol>
</svg>`;

export function siteHeader(on) {
  const home = on === undefined, still = home ? '' : ' still';
  const links = MENU.map(([id, name]) => (home ? `<a href="#${id}" data-ch="${id}">${name}</a>` : `<a href="${id === 'c3' ? '/portfolio.html#/' : '/#' + id}"${id === on ? ' class="is-active" aria-current="true"' : ''}>${name}</a>`)).join('')
    + (home ? '<span class="nav-ind" aria-hidden="true"></span>' : '');
  return `${SYMBOLS}
<a class="skip" href="#">본문으로 바로가기</a>
<header class="site-header" id="header">
  <div class="shell row">
    <a class="brand" href="${home ? '#c0' : '/'}" aria-label="서울예술대학교 디지털아트전공 홈"><span class="mark"><svg><use href="#logo"/></svg></span><span class="brand-text"><span>서울예술대학교</span> <strong>디지털아트전공</strong></span></a>
    <nav class="site-nav${still}" aria-label="주요 메뉴">${links}</nav>
    <div class="hdr-actions"><button class="lang-tg" type="button" data-lang-toggle aria-label="EN · 영어로 보기"></button><a class="btn cta" href="${ADMISSION}" target="_blank" rel="noopener" aria-label="입학처 바로가기 (새 창)">입학처 <svg class="i"><use href="#arrow-up-right"/></svg></a></div>
  </div>
  <nav class="shell subnav${still}" aria-label="주요 메뉴">${links}</nav>
</header>
`;
}

/* Students 의 하위 메뉴 (전시장 · 작품 · 사람들 / 로그인). on: 지금 화면 ('gallery' 'works' 'people' 'account', 없으면 ''), inPage: 작품 페이지 안에서는 # 주소만 써서 다시 불러오지 않는다.
   맨 끝 링크는 로그인했으면 '내 페이지' 로 바뀐다 — 그린 뒤 window.SITE_CONFIG.markAccount(document) 를 부른다. 작품 페이지의 스크립트는 import 를 못 하니 window.studentsNav 로도 내놓는다 */
const SNAV = [['gallery', '#/', '전시장'], ['works', '#/works', '작품'], ['people', '#/people', '사람들']];
export function studentsNav(on, inPage) {
  return `<nav class="snav" aria-label="Students 메뉴">${SNAV.map(([id, to, name]) => `<a href="${inPage ? to : '/portfolio.html' + to}"${id === on ? ' class="is-active" aria-current="page"' : ''}>${name}</a>`).join('')}<a data-acct href="/account"${on === 'account' ? ' class="is-active" aria-current="page"' : ''}>로그인</a></nav>`;
}
if (typeof window !== 'undefined') window.studentsNav = studentsNav;

export function siteFooter(home) {
  const own = home ? [['/credits.html', '제작진']] : [['/submit.html', '작품 게시'], ['/credits.html', '제작진']];   /* 홈에는 Students 화면에 작품 게시로 가는 길이 있다 */
  return `
<footer class="shell foot">
  <div class="row">
    <span>© ${new Date().getFullYear()} Seoul Institute of the Arts, Digital Arts</span>
    <span class="links">${own.map(([to, name]) => `<a href="${to}">${name}</a>`).join('')}${LINKS.map(([to, name]) => `<a href="${to}" target="_blank" rel="noopener">${name}${NEW}</a>`).join('')}${home ? '<a href="#c0">맨 위로 <svg class="i"><use href="#arrow-up"/></svg></a>' : ''}</span>
  </div>
</footer>`;
}
