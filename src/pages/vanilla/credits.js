(function(){
  'use strict';
  // 애니메이션 효과 (카드 부드러운 등장)
  var A = window.anime;                                                 /* anime.js 4 (src/lib/anime.js) — 예전 3 방식 anime({ targets }) 은 오류가 났다 */
  if (A && A.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var cards = document.querySelectorAll('.crew-card');
    if (cards.length) {
      A.animate(cards, {
        opacity: [0, 1],
        translateY: [16, 0],
        duration: 700,
        delay: A.stagger(120, { start: 100 }),
        ease: 'outCubic'
      });
    }
  }
})();
