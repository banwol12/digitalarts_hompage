/* 모든 페이지에서 똑같이 하는 작은 일 두 가지 (main.jsx 가 한 번 켠다) */
export function installUI() {
  /* '본문으로 바로가기' (chrome.js 의 .skip): 탭을 처음 누르면 나타나고, 누르면 메뉴를 건너뛴다. 홈에서는 지금 보고 있는 화면으로.
     주소의 #… 을 건드리지 않는다 — 작품 페이지는 그것으로 목록과 작품을 나눈다 */
  document.addEventListener('click', (e) => {
    if (!(e.target.closest && e.target.closest('.skip'))) return;
    e.preventDefault(); e.stopPropagation();
    const m = document.querySelector('.chapter.is-active .panel.on') || document.querySelector('.chapter.is-active') || document.querySelector('main');
    if (m) { m.tabIndex = -1; m.focus({ preventScroll: true }); }
  }, true);
  document.addEventListener('touchstart', () => {}, { passive: true });   /* 사파리는 터치를 듣는 것이 있어야 누르는 동안의 모습(:active, base.css)을 보여 준다 */
}
