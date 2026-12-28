(function(){
  'use strict';
  document.documentElement.classList.add('js');
  var STATIC = /[?&]static=1/.test(location.search);
  var reduce = STATIC || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PACE = 0.95;                                                /* 모든 연출 시간 배율 (09-28 사용자: 너무 빠르다 → 1.15, 10-06: 전체를 조금 빠르게 → 0.95). 로고 숨쉬기 주기는 따로 */
  var IK = 1.7;                                                    /* 첫 입장 시간 배율 (사용자 2026-09-28: 인트로가 너무 빠르다 → 1 에서 1.5, 다시 '정말 조금만 더' 1.7). 챕터 전환은 PACE */
  var introReduce = true;                                         /* 첫 입장 애니메이션 없음 (사용자 10-12): 로딩 로고가 커져 첫 화면 로고가 된다 (index.html) — STATIC 으로 되돌리면 예전 입장 */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';   /* 새로고침해도 항상 맨 위(00 챕터)에서 시작 */
  var pendingHash = /^#(c[0-4]|cu|fa)$/.test(location.hash) ? location.hash.slice(1) : null;
  if (location.hash && !STATIC) history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo(0, 0);
  var ONLY = STATIC ? (location.search.match(/[?&]only=(\w+)/) || [])[1] : null;   /* 검수용: ?static=1&only=1 (= c1) · only=cu · only=fa, 단계는 &step=2 */
  if (ONLY && /^\d$/.test(ONLY)) ONLY = 'c' + ONLY;
  document.documentElement.setAttribute('data-at', 'c0');                      /* 지금 챕터 (home.css: 첫 화면에서는 오른쪽 차례가 펼쳐진다) */
  if (STATIC) document.documentElement.classList.add('static');
  if (STATIC) document.documentElement.classList.remove('booting');
  /* 제목 줄 나누기: <br> 로 나뉜 줄마다 마스크(.ln)를 씌운다 — 챕터에 들어올 때 줄 단위로 밀려 올라온다. 00 의 전공명은 낱말 단위 */
  Array.prototype.forEach.call(document.querySelectorAll('.chapter .h2'), function(h){ h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map(function(t){ return '<span class="ln"><span>' + t.trim() + '</span></span>'; }).join(''); });
  (function(){ var sub = document.querySelector('.intro-sub'), tt = document.querySelector('.intro-title'); if (sub) sub.innerHTML = '<span class="ln"><span>' + sub.innerHTML + '</span></span>'; if (tt) tt.innerHTML = '<span class="ln">' + tt.textContent.trim().split(/\s+/).map(function(w){ return '<span>' + w + '</span>'; }).join(' ') + '</span>'; })();
  if (ONLY !== null && ONLY !== undefined) { var onlyEl = document.getElementById(ONLY); if (onlyEl) onlyEl.classList.add('only'); document.documentElement.classList.add('only-mode'); }

  /* ── 로고 픽셀 그리드 (32×34) — 원본 로고에서 추출 ── */
  var GRID = [
    "......................#.........",
    "............#####.....#.........",
    ".........############..#........",
    ".......###############.#........",
    "......################.#........",
    ".....#################.#..#.....",
    "....#############.####.#..#.....",
    "...##############.####.#..##....",
    "..###############..##..#.###....",
    ".################..#..##.###....",
    ".################..#..#..####.#.",
    ".##########.#####....##..####.#.",
    "###########..####....##.##.##.#.",
    "############.####...##..##.#..##",
    "############..##....##..##.#.###",
    "############..##....##..##.#.###",
    "############..##...###..##...###",
    "############..##..####...#...###",
    "########.###..#...####...#...###",
    "#######..##.......#####..##..###",
    "#######..##.......#####...#..###",
    ".######..##...##...####.....#.##",
    ".######..#...###...#####......#.",
    ".######..#...##.....####......#.",
    "..#####..##..##.....#####....##.",
    "..######..#...##.....#####...#..",
    "...###.#......##..#..#####..#...",
    "....##.........#..#....###..#...",
    ".....##.........#.##....#..#....",
    "......##...........###..........",
    ".......##..###......###.........",
    "...........###......####........",
    "...........####......###........",
    "............###................."
  ];

  /* ── 씬: 고정 캔버스 하나. 챕터마다 픽셀 배열(포메이션)이 바뀐다 ── */
  var canvas = document.getElementById('scene');
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.chapter'));
  /* 챕터는 번호가 아니라 이름(id)으로 찾는다 (리모델링 12-20: 교육과정·교수진 챕터를 사이에 끼워 넣어 순서가 바뀐다) */
  var IX = {}; chapters.forEach(function(el, i){ IX[el.id] = i; });
  var I1 = IX.c1, I3 = IX.c3;
  var boxes = [], N = 0, CX = 17, CY = 17, R = 17.7;
  GRID.forEach(function(row, r){
    for (var c = 0; c < row.length; c++) {
      if (row[c] !== '#') continue;
      var x = c + 0.5 - CX, y = r + 0.5 - CY, d = Math.sqrt(x*x + y*y);
      var bulge = Math.sqrt(Math.max(0, 1 - (d*d) / (R*R)));
      var ang = Math.random() * Math.PI * 2, mag = 24 + Math.random() * 30, seed = Math.random(), seed2 = Math.random();
      boxes.push({ gx: x, gy: y, h: 0.5 + 1.3 * bulge, r: r, c: c, seed: seed, seed2: seed2, sl: -1,
        cur: { x: Math.cos(ang) * mag, y: Math.sin(ang) * mag, z: (Math.random() - 0.5) * 40 },
        from: null, to: null, t0: 0, tw: 0, dur: 1,
        pp: 9.2 + Math.random() * 9.3, po: Math.random() * 18, bw: 0.36 + Math.random() * 0.52, pulse: 0,  /* 살아 있는 로고: 픽셀마다 제 주기로 숨쉬고 가끔 앞으로 튀어나온다 (2026-09-28 사용자: 자글자글하다 → 주기 35% 느리게) */
        tl: 0, sa: 0, ax: 0, ay: 0, az: 0 });                                                                            /* 착지 시각·착지 반동 크기·곡선 경로의 휘는 양 */
    }
  });
  N = boxes.length;
  /* 01 한눈에 보기 — 픽셀 판 (로고 플레이 12-28): 로고 칸 526개 가운데 510개가 30×17 판(16:9 화면)으로 다시 놓인다 — 화면을 이루는 픽셀이 곧 재료.
     위에서 아래로 30칸씩 끊어 한 줄, 줄 안에서는 왼쪽부터: 칸마다 로고에서의 위아래·좌우 차례를 지킨 채 가까운 자리로 간다. 남는 16칸(33칸마다 하나)은 제자리에서 꺼진다 (sl = -1) */
  var SCOLS = 30, SROWS = 17, SPITCH = 1.1;
  (function(){
    var keep = boxes.slice().sort(function(a, b){ return a.gy - b.gy || a.gx - b.gx; }).filter(function(b, j){ return j % 33 !== 16; });
    for (var r = 0; r < SROWS; r++) keep.slice(r * SCOLS, (r + 1) * SCOLS).sort(function(a, b){ return a.gx - b.gx || a.gy - b.gy; }).forEach(function(b, c){ b.sl = r * SCOLS + c; });
  })();

  /* 포메이션: 각 픽셀의 목표 위치(로고 단위). hide = 이 배열에서는 꺼지는 칸 (크기를 잴 때 뺀다) */
  var FORM = {
    logo:  function(b){ return { x: b.gx, y: b.gy, z: 0 }; },
    sheet: function(b){ return b.sl < 0 ? { x: b.gx, y: b.gy, z: 0, hide: true } : { x: (b.sl % SCOLS - (SCOLS - 1) / 2) * SPITCH, y: (Math.floor(b.sl / SCOLS) - (SROWS - 1) / 2) * SPITCH, z: 0 }; }
  };
  /* 챕터별 회전·동작 설정 (리뉴얼 12-25 · 로고 플레이 12-28). 위치와 크기는 frameFor() 가 그 챕터의 [data-logo] 상자를 재서 맞춘다.
     floor 무대 바닥(빛 웅덩이 · 비친 상) · word 바닥 글자 · turn 옆으로 돌아선 각(정면 ±20° 제한과 따로 더한다) · alpha 글 뒤로 물러난 세기 · ma 폰에서의 세기.
     로고 플레이의 상태 (01 의 단계마다 하나 — 아래 C1_STEPS): sheet 픽셀 판 · gobo 빛 띠 · wire 선 그림 ↔ 입체 · react 커서에 반응하는 물결 */
  var LOOK = {
    c0: { form: 'logo',  yaw: 0,    pitch: -0.08, sway: 0,    live: 1,   sMax: 1.0,  sMin: 0.2,  fit: 0.92, wall: -5.5, head: 1, floor: 1, word: 1 },   /* sway 0: 첫 챕터는 카메라가 전혀 돌지 않는다 (인트로 끝에 흔들림이 시작되는 게 회전처럼 보였다) */
    c1: { form: 'sheet', yaw: -0.28, pitch: -0.03, sway: 0.03, live: 0,  sMax: 1.1,  sMin: 0.2,  fit: 0.98, wall: -1.8, sheet: 1 },   /* 전공소개 첫 화면: 조형물이 풀려 픽셀 판이 된다 — 재료 */
    cu: { form: 'logo',  yaw: 0,    pitch: -0.06, sway: 0.04, live: 0.6, sMax: 1.0,  sMin: 0.2,  fit: 0.94, wall: -5.5, head: 1, floor: 1, turn: 0.62, ma: 0.28 },   /* 커리큘럼: 조형물이 왼쪽으로 물러나 옆으로 돌아선다 (시안 B) */
    c2: { form: 'logo',  yaw: -0.3, pitch: -0.06, sway: 0.05, live: 0,   sMax: 2.0,  sMin: 0.2,  fit: 1,    wall: -4, ma: 0.3 },   /* 진로: 화면 오른쪽에 크게 다가선 조형물 — 화면 밖으로 잘려 나간다 */
    c3: { form: 'logo',  yaw: 0.1,  pitch: -0.1,  sway: 0.15, live: 0.4, sMax: 1.0,  sMin: 0.18, fit: 0.92, wall: -5.5, head: 1, floor: 0.7, alpha: 0.26, ma: 0.2 },   /* Students: 무대 뒤편 — 조형물은 작품 뒤로 어둑하게 */
    fa: { form: 'logo',  yaw: 0.08, pitch: -0.08, sway: 0.12, live: 0.4, sMax: 1.7,  sMin: 0.18, fit: 1,    wall: -5.5, alpha: 0.8,  ma: 0.5 },   /* 교수진: 유리 명판 아홉 뒤에 선 조형물 */
    c4: { form: 'logo',  yaw: 0,    pitch: -0.05, sway: 0.18, live: 0.6, sMax: 1.0,  sMin: 0.18, fit: 0.9,  wall: -5.5 }   /* 입학: 세로 골 유리판에 걸쳐 선다 */
  };
  var CHAPTERS = chapters.map(function(el){ return LOOK[el.id] || LOOK.c3; });
  var VW = function(){ return document.documentElement.clientWidth || window.innerWidth; };
  var VH = function(){ return document.documentElement.clientHeight || window.innerHeight; };
  /* 그리는 도중엔 레이아웃을 읽지 않는다: 폰 배치 여부는 CSS 와 같은 기준(matchMedia 799px), 헤더 높이는 창 크기가 바뀔 때만 (resize 에서 비움) */
  var mqMob = window.matchMedia('(max-width: 799px)'), hdrC = 0;
  var MOBILE = function(){ return mqMob.matches; };
  var enterHook = null;                                                           /* 작품 카드가 늦게 도착했을 때 04 챕터의 입장 모션을 다시 (아래 loadFeaturedWorks 가 부른다) */
  var HDR = function(){ return hdrC || (hdrC = (document.querySelector('.site-header') || {}).offsetHeight || 64); };

  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d'), shownOp = '';
    /* 3D 씬 (three.js, src/lib/homeScene.js): 로고 칸마다 픽셀 큐브 여러 개 + 실제 조명·부드러운 그림자. 2D 캔버스는 쓰지 않는다 (숨김).
       WebGL2 가 안 되면(또는 ?flat2d=1) 예전 2D 큐브 렌더러가 그대로 돈다 */
    var canvas3d = document.getElementById('scene3d'), S3D = null, scLand = 0, LV = [0, 0, 1];
    if (canvas3d && window.__createHomeScene && !/[?&]flat2d=1/.test(location.search)) {
      try { S3D = window.__createHomeScene({ canvas: canvas3d, cells: boxes.map(function(b){ return { gx: b.gx, gy: b.gy, h: b.h }; }), small: mqMob.matches || window.matchMedia('(pointer: coarse)').matches }); }
      catch (e) { console.warn('3D scene unavailable — 2D fallback', e); S3D = null; }
    }
    if (!S3D && canvas3d) canvas3d.remove(); else if (S3D) canvas.style.display = 'none';
    var CFX = new Float32Array(N * 4), CM = new Float32Array(N * 2), CZ = new Float32Array(N), lastFrameT = 0;
    var HS = 0.5;                                                      /* 큐브 반폭: 0.47 이면 이웃 사이에 틈이 생겨 흰 격자 줄로 보였다 (사용자 2026-09-28) → 딱 붙게 */
    /* 프레임마다 다시 만들지 않는 버퍼: 꼭짓점·면 조명·정렬 순서·상자 기록 */
    var PX = new Float32Array(8), PY = new Float32Array(8), RX = new Float32Array(8), RY = new Float32Array(8), RZ = new Float32Array(8);
    var FNX = new Float32Array(6), FNY = new Float32Array(6), FNZ = new Float32Array(6), FR = new Float32Array(6), FG = new Float32Array(6), FB = new Float32Array(6);
    var RECS = [], ORDER; for (var ri0 = 0; ri0 < N; ri0++) RECS.push({ z: 0, a: 1, px: 0, py: 0, pz: 0, dep: 1, szf: 1 }); ORDER = new Uint16Array(N);
    var colCache = new Map();                                                     /* 색 문자열 캐시 (채널 64단계): 프레임마다 수천 개 문자열을 만들지 않는다 */
    function colStr(r, g2, b2){ var ri = (r + 2) >> 2, gi = (g2 + 2) >> 2, bi = (b2 + 2) >> 2; if (ri > 63) ri = 63; if (gi > 63) gi = 63; if (bi > 63) bi = 63; if (ri < 0) ri = 0; if (gi < 0) gi = 0; if (bi < 0) bi = 0; var key = (ri << 12) | (gi << 6) | bi; var st = colCache.get(key); if (!st) { st = 'rgb(' + (ri << 2) + ',' + (gi << 2) + ',' + (bi << 2) + ')'; colCache.set(key, st); } return st; }
    /* 큐브 꼭짓점 8개: k 비트 → (x,y,z) 부호. 면과 모서리는 꼭짓점 인덱스로 정의 */
    var CORN = []; for (var k = 0; k < 8; k++) CORN.push([(k & 1) ? 1 : -1, (k & 2) ? 1 : -1, (k & 4) ? 1 : -1]);
    var FACES = [ { n:[0,0,-1], v:[0,1,3,2] }, { n:[0,0,1], v:[4,5,7,6] }, { n:[1,0,0], v:[1,5,7,3] }, { n:[-1,0,0], v:[0,4,6,2] }, { n:[0,-1,0], v:[0,1,5,4] }, { n:[0,1,0], v:[2,3,7,6] } ];
    var EDGES = [[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[3,7],[2,6]];
    var L = [-0.42, -0.62, -0.66]; var ll = Math.sqrt(L[0]*L[0]+L[1]*L[1]+L[2]*L[2]); L = [L[0]/ll, L[1]/ll, L[2]/ll];
    var PAL_INK   = { dark:[24,26,30],  mid:[140,142,146], light:[243,243,243], sky:[243,243,243], fog:[0,0,0] };   /* sky = 빛 알갱이 색: 검정 위에선 흰빛, 흰 바탕에선 먹 (라임을 뺐다 — 사용자 12-21: 키컬러는 회색) */
    var PAL_PAPER = { dark:[8,8,10],    mid:[52,54,60],    light:[122,126,134], sky:[17,17,17],     fog:[247,247,245] };
    function mix(a, b, t){ return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]; }
    function rgb(c){ return 'rgb(' + (c[0]|0) + ',' + (c[1]|0) + ',' + (c[2]|0) + ')'; }
    function easeOut(p){ return 1 - Math.pow(1 - p, 3); }
    function easeInOut(p){ return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
    var introEase = (window.anime && window.anime.eases && typeof window.anime.eases.inOut === 'function') ? window.anime.eases.inOut(3) : easeInOut;   /* 인트로 모임 곡선 — anime.js */
    function easeOut4(p){ return 1 - Math.pow(1 - p, 4); }                    /* 챕터 전환: 스크롤과 동시에 바로 움직이고 부드럽게 멈춘다 */

    var W = 0, H = 0, DPR = 1, SHELL = 0;
    /* 캔버스 해상도: 기기 배율 그대로(폰 3배까지) 하나로 고정 — 전에는 움직일 때마다 1.5배로 낮췄다가 멈추면 되돌려
       전환의 시작·끝마다 캔버스를 새로 만들며 끊기고, 폰에선 움직이는 동안 흐릿했다. 화면이 아주 크면 4K 한 장(830만 화소)까지만,
       정말 버거운 기기에서만 govCap 으로 한 단계씩 낮춘다. 기기 배율은 매번 다시 읽는다 (브라우저 확대·다른 모니터) */
    var govCap = 3, PX_BUDGET = 8.3e6, fIv = [], fI = 0, cad = 16.7, fLast = 0, epN = 0, epLate = 0, ups = 0;
    function naturalDPR(){ return Math.min(window.devicePixelRatio || 1, S3D && S3D.tier < 2 ? 2 : 3, Math.sqrt(PX_BUDGET / (W * H))); }   /* 폰·약한 기기: 2D 캔버스(선·글씨)는 2배면 충분 — 3배 화면에서도 차이가 거의 없고 칠할 화소는 절반 아래 */
    function resize(){
      hdrC = 0; lastDraw = 0;                                                     /* 캔버스를 새로 만들면 비워지니 다음 프레임은 건너뛰지 않고 그린다 */
      var sc = canvas.parentNode.getBoundingClientRect();
      W = Math.max(1, Math.round(sc.width || VW())); H = Math.max(1, Math.round(sc.height || VH()));
      DPR = Math.min(govCap, naturalDPR());
      var cw = Math.round(W * DPR), ch = Math.round(H * DPR);
      if (!S3D && (canvas.width !== cw || canvas.height !== ch)) { canvas.width = cw; canvas.height = ch; }   /* 3D 가 그릴 땐 숨겨 둔 2D 캔버스를 키우지 않는다 */
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      if (S3D) S3D.resize(W, H, Math.min(DPR, [1.25, 1.6, 2][S3D.tier], Math.sqrt([2.1e6, 2.4e6, 4.2e6][S3D.tier] / (W * H))));   /* 3D 해상도: 등급별 상한 (큐브는 MSAA 라 1.6배도 거의 같아 보인다) */
      var sh = document.querySelector('.chapter .shell');
      if (sh) { var cs = getComputedStyle(sh); SHELL = sh.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0); }
      if (!sh || SHELL < 200) SHELL = W;
    }
    /* 프레임 감시: 절전 모드·임베드 화면처럼 초당 30장으로 묶인 건 느린 게 아니다 (전에는 이걸 과부하로 읽어 해상도를 1.25배까지 영영 낮췄다).
       화면의 박자(cad) = 최근 15장 간격 중 셋째로 짧은 것 — 절전 모드가 도중에 켜져도 0.5초면 따라간다.
       늦은 프레임 = 박자(최소 60Hz 한 칸)의 1.6배, 또는 박자와 상관없이 40ms(25장) 를 넘는 것. 고르게 초당 30장이면 끊김이 아니니 두고, 그보다 느리면 낮춘다.
       매 장 그리는 구간(전환·인트로·흐름·놀이)이 끝날 때나 120장마다 한 번 판단한다: 1/4 넘게 늦었으면 한 단계(×0.75) 낮추고,
       거의 안 늦었으면 한 단계 되돌린다 (되돌리기는 세 번까지). 긴 인트로는 20장 중 절반 넘게 늦으면 바로 낮춘다 */
    function setCap(v){ govCap = Math.max(1, Math.min(3, v)); resize(); }
    function watchFrames(now, full){
      var dt = now - fLast; fLast = now;
      if (epN && (!full || epN >= 120)) {
        if (epN >= 20) { if (epLate * 4 > epN && DPR > 1.01) setCap(DPR * 0.75); else if (epLate * 4 > epN && S3D && !S3D.isLite()) S3D.lite(); else if (epLate * 20 < epN && ups < 3 && DPR < naturalDPR() - 0.01) { ups++; setCap(DPR / 0.75); } }
        epN = epLate = 0;
      }
      if (!(dt > 0 && dt < 250) || now - start < 800) return;
      if (fIv.length < 15) fIv.push(dt); else { fIv[fI] = dt; fI = (fI + 1) % 15; }
      var a1 = 1e9, a2 = 1e9, a3 = 1e9; for (var k = 0; k < fIv.length; k++) { var v = fIv[k]; if (v < a1) { a3 = a2; a2 = a1; a1 = v; } else if (v < a2) { a3 = a2; a2 = v; } else if (v < a3) a3 = v; }
      if (fIv.length >= 5) cad = a3;
      if (!full) return;
      epN++; if (dt > Math.min(40, Math.max(16.7, cad) * 1.6)) epLate++;
      if (!introDone && epN >= 20 && epLate * 2 > epN && DPR > 1.01) { setCap(DPR * 0.75); epN = epLate = 0; }
    }
    resize();                                                                   /* 창 크기 변경은 아래 한 곳에서 (resize + 배치 다시) */

    /* 포메이션을 주어진 회전·크기로 투영했을 때의 화면상 경계 상자 (중심 0,0 기준 px) */
    function projectBBox(form, sc, yaw, pitch){
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var F = Math.min(W, H) * 1.45, D = 72, fn = FORM[form];
      var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
      for (var k = 0; k < N; k++) {
        var t = fn(boxes[k], k); if (t.hide) continue; var px = t.x * sc, py = t.y * sc, pz = t.z * sc;
        var ax = px * cy + pz * sy, az = -px * sy + pz * cy, ay = py * cp - az * sp, az2 = py * sp + az * cp;
        var s2 = F / (az2 + D), X = ax * s2, Y = ay * s2, r = HS * sc * s2 * 1.8;
        if (X - r < minx) minx = X - r; if (X + r > maxx) maxx = X + r; if (Y - r < miny) miny = Y - r; if (Y + r > maxy) maxy = Y + r;
      }
      return { x0: minx, x1: maxx, y0: miny, y1: maxy };
    }
    /* 글 맞춤 (사용자 10-12: 기종마다 따로 맞추지 말고 화면 비율·크기에 맞춰): 단계 챕터(01·03)의 글 묶음을 남는 높이에 맞게 CSS zoom 으로 줄인다.
       폰은 위쪽 로고 자리(헤더 아래의 34%)를 먼저 떼어 두고 남는 높이에, 데스크톱은 글이 화면보다 길 때만. 폰 글은 80% 밑으로 줄이지 않고 그래도 넘치면 로고 자리를 내준다.
       로고 자리가 글 묶음 안에 있는 화면(01 한눈에 보기: 유리판 줄이 곧 로고 자리)은 묶음 전체를 화면 높이에 맞춘다.
       원래 크기(zoom 1)에서 잰 높이로 정한다 — 줄인 채로 재면 줄이 길어진 만큼 단계마다 배율이 조금씩 달라졌다 */
    function fitText(sec, hd){
      var st = sec.querySelector('.stack'); if (!st) return;
      st.style.zoom = '';
      var T = st.getBoundingClientRect().height, z, lb = sec.querySelector('.lbox'), own = !lb || getComputedStyle(lb).display === 'none';
      if (own) z = Math.min(1, Math.max(0.7, (H - hd - (MOBILE() ? 20 : 40)) / T));
      else if (MOBILE()) { var room = H - hd - 34; z = Math.min(1, Math.max((room - 0.34 * (H - hd)) / T, Math.min(0.8, (room - 60) / T))); }
      else z = Math.min(1, Math.max(0.7, (H - hd - 48) / T));
      st.style.zoom = z < 0.995 ? z.toFixed(3) : '';
    }
    /* 로고 자리 (리뉴얼 12-25): 그 챕터의 [data-logo] 상자 — 접힌 패널 안의 것과 크기가 없는 것은 건너뛴다. data-gx · data-gy 는 상자를 그 비율만큼 넓힌다 (음수면 좁힌다).
       들어오는 중인 글(패널 · reveal)의 움직임(transform)은 빼고 잰다 = 다 들어온 뒤의 자리. 좌표는 그 챕터(단계 챕터는 붙어 있는 무대)의 왼쪽 위 기준 = 화면 좌표 */
    function logoBox(sec){
      var st = sec.querySelector('.stage') || sec, sr = st.getBoundingClientRect(), els = sec.querySelectorAll('[data-logo]');
      for (var k = 0; k < els.length; k++) {
        var el = els[k], pn = el.closest('.panel'); if (pn && !pn.classList.contains('on')) continue;
        var r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue;
        var ox = 0, oy = 0;
        for (var p = el; p && p !== st; p = p.parentElement) { var tf = getComputedStyle(p).transform, m = tf && tf !== 'none' ? /matrix\(([^)]+)\)/.exec(tf) : null; if (m) { m = m[1].split(','); ox += parseFloat(m[4]) || 0; oy += parseFloat(m[5]) || 0; } }
        var gm = MOBILE() && el.hasAttribute('data-gy-m') ? 'data-gy-m' : 'data-gy';                                /* 폰 배치에서만 다른 비율 (data-gy-m) */
        var gx = (parseFloat(el.getAttribute('data-gx')) || 0) * r.width, gy = (parseFloat(el.getAttribute(gm)) || 0) * r.height;
        return { x0: r.left - sr.left - ox - gx, x1: r.right - sr.left - ox + gx, y0: r.top - sr.top - oy - gy, y1: r.bottom - sr.top - oy + gy };
      }
      return null;
    }
    function frameFor(i){
      var c = CHAPTERS[i] || CHAPTERS[0], sec = chapters[i], hd = HDR();
      if (sec.classList.contains('steps')) fitText(sec, hd);
      var box = logoBox(sec) || { x0: 0, x1: W, y0: hd, y1: H };
      var sMax = MOBILE() ? Math.min(1.4, c.sMax * 1.6) : c.sMax, fit = MOBILE() ? Math.min(1, c.fit + 0.06) : c.fit, yw = c.yaw + (c.turn || 0);
      var bw = Math.max(40, box.x1 - box.x0), bh = Math.max(40, box.y1 - box.y0), sc = sMax;
      for (var it = 0; it < 2; it++) { var bb = projectBBox(c.form, sc, yw, c.pitch); var k2 = Math.min(bw * fit / (bb.x1 - bb.x0), bh * fit / (bb.y1 - bb.y0)); sc = Math.max(c.sMin, Math.min(sMax, sc * k2)); }
      var bbF = projectBBox(c.form, sc, yw, c.pitch);
      return { s: sc, cx: (box.x0 + box.x1) / 2 - (bbF.x0 + bbF.x1) / 2, cy: (box.y0 + box.y1) / 2 - (bbF.y0 + bbF.y1) / 2 };
    }

    var f0 = frameFor(0), c0 = CHAPTERS[0];
    var g = { cx: f0.cx, cy: f0.cy, s: f0.s, yaw: c0.yaw, pitch: c0.pitch, sway: c0.sway, mode: 1, live: c0.live, alpha: 1, flat: 0, wall: c0.wall, head: c0.head || 0, floor: c0.floor || 0, word: c0.word || 0, turn: 0, gobo: 0, wire: 0, react: 0, sheet: 0 };
    var gFrom = null, gTo = null, gT0 = 0, gDur = 0.9;
    var active = 0, start = performance.now();

    var grid = null, flightEnd = 0;                                                               /* 첫 입장 픽셀 격자 — setFormation(0, true) 보다 먼저 있어야 한다 */
    function buildGrid(fr, c, now){
      /* 첫 입장: 검은 화면 전체를 덮는 규칙적인 픽셀 격자 — 평소엔 느끼지 못하는 화면의 해상도 (사용자 요청 2026-09-28: 먼지 같은 입자가 아니라 화면을 이루는 픽셀).
         가운데부터 바깥으로 켜지며 살짝 앞으로 나오고, 잠깐 그대로 멈춰 보인 뒤 가운데로 빨려 들어가 로고가 된다.
         로고 픽셀 530개는 '로고를 화면 크기로 늘린 자리'의 칸에서 출발하고, 나머지 칸은 모이기 시작하는 순간 제자리에서 꺼진다
         (전에는 나머지 칸도 로고 쪽으로 끌려오며 흐려져, 모이는 로고 둘레에 잔상처럼 남았다 — 2026-09-28 사용자 요청으로 제거) */
      var P = Math.max(MOBILE() ? 6 : 8, Math.sqrt(W * H / 20000)), cols = Math.floor(W / P), rows = Math.floor(H / P), n = cols * rows;
      var x0 = (W - (cols - 1) * P) / 2, y0 = (H - (rows - 1) * P) / 2, F = Math.min(W, H) * 1.45, D = 72, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), unit = fr.s * F / D;
      var G = { n: n, SQ: P * 0.7, SQA: Math.min(P * 0.7, 0.94 * unit * 0.42), sx: new Float32Array(n), sy: new Float32Array(n), tx: new Float32Array(n), ty: new Float32Array(n), tw: new Float32Array(n), t0: new Float32Array(n), du: new Float32Array(n), al: new Float32Array(n) };
      /* 모이는 방식 (사용자 2026-09-28: 모이는 모션이 어색하다 → 화면의 작은 픽셀이 모두 로고 픽셀로 모여 로고가 되게):
         칸마다 '로고를 화면 크기로 늘린 지도'에서 자기 자리에 가장 가까운 로고 픽셀을 맡아, 그 픽셀 안의 한 점으로 날아간다.
         로고 픽셀(큐브)은 맡은 칸들이 도착하는 만큼 차오른다. 출발 순서는 anime.js 격자 stagger(가운데부터), 곡선은 anime.js eases.inOut(3) */
      var LW = 32, LH = GRID.length, near = new Int16Array(LW * LH);
      for (var lr = 0; lr < LH; lr++) for (var lc = 0; lc < LW; lc++) {
        var bestK = 0, bestD = 1e9;
        for (var bk = 0; bk < N; bk++) { var ddc = boxes[bk].c - lc, ddr = boxes[bk].r - lr, dd = ddc * ddc + ddr * ddr; if (dd < bestD) { bestD = dd; bestK = bk; } }
        near[lr * LW + lc] = bestK;
      }
      var AN = window.anime, st = AN && AN.stagger ? AN.stagger(1, { grid: [cols, rows], from: 'center' }) : null, SL = { length: n }, stMax = Math.sqrt(((cols - 1) / 2) * ((cols - 1) / 2) + ((rows - 1) / 2) * ((rows - 1) / 2)) || 1;
      var tA = new Float32Array(N).fill(1e9), tB = new Float32Array(N);
      G.qb = []; for (var q = 0; q < 8; q++) G.qb.push(new Float32Array(3 * n)); G.qn = new Int32Array(8);   /* 불투명도 8단계 그리기 버퍼 — 한 번만 만든다 (전에는 매 프레임 배열 9개를 새로 만들어 GC 가 돌았다) */
      for (var j = 0; j < n; j++) {
        var X = x0 + (j % cols) * P, Y = y0 + Math.floor(j / cols) * P;
        var yr = Y - fr.cy, wy = yr * D / (cp * F - yr * sp), wx = (X - fr.cx) * (wy * sp + D) / F;      /* 화면 좌표 → 로고 좌표 (챕터 0 카메라의 역투영: 격자가 화면에 정확히 반듯하게) */
        var ux = (X - W / 2) / (W * 0.48), uy = (Y - H / 2) / (H * 0.48), rN = Math.min(1, Math.sqrt(ux * ux + uy * uy) / 1.42);
        G.sx[j] = wx / fr.s; G.sy[j] = wy / fr.s;
        var mc = Math.max(0, Math.min(LW - 1, Math.round(ux * R + CX - 0.5))), mr = Math.max(0, Math.min(LH - 1, Math.round(uy * R + CY - 0.5))), mk = near[mr * LW + mc], mb = boxes[mk];
        G.tx[j] = mb.gx + (Math.random() - 0.5) * 0.7; G.ty[j] = mb.gy + (Math.random() - 0.5) * 0.7;   /* 맡은 로고 픽셀 안의 한 점 */
        var sN = st ? Math.min(1, st(null, j, SL) / stMax) : rN;                    /* 가운데에서 떨어진 정도 (anime.js 격자 stagger) */
        /* 첫 입장 전체를 2초 안에 (사용자 2026-09-28: 체감 3초 → 1.8–2초로). 인트로만 초 단위로 — 챕터 전환은 PACE 그대로.
           전: 켜짐 0.2–0.8 · 멈춤 1초 · 모임 1.8–4.1 · 제목 4.8–6.4초 → 이제: 켜짐 0.04–0.34 · 모임 0.66–1.6 · 제목·헤더 1.3–1.9초 */
        G.tw[j] = now + (0.04 + 0.26 * rN + Math.random() * 0.04) * IK;          /* 켜짐: 가운데 → 바깥 */
        G.t0[j] = now + (0.66 + 0.2 * sN + Math.random() * 0.03) * IK;           /* 잠깐 멈춰 보인 뒤 가운데 칸부터 출발 */
        G.du[j] = (0.55 + 0.4 * rN) * IK;                                         /* 먼 칸일수록 오래 난다 — 로고는 가운데부터 차오른다 */
        var arr = G.t0[j] + G.du[j]; if (arr < tA[mk]) tA[mk] = arr; if (arr > tB[mk]) tB[mk] = arr;
        G.al[j] = 0.4 + Math.random() * 0.08;                            /* 밝기 차이는 좁게 */
      }
      for (var k = 0; k < N; k++) {                                              /* 로고 픽셀은 제자리에서, 맡은 칸이 처음 닿을 때부터 마지막이 닿고 조금 뒤까지 차오른다 */
        var b = boxes[k]; if (tA[k] > 1e8) { tA[k] = now + 1.2 * IK; tB[k] = tA[k]; }
        b.cur = { x: b.gx, y: b.gy, z: 0 }; b.tw = tA[k]; b.t0 = tA[k]; b.dur = (tB[k] - tA[k]) + 0.25 * IK; b.tl = b.t0 + b.dur;
      }
      grid = G;
    }
    function setFormation(i, initial, instant){
      var c = CHAPTERS[i] || CHAPTERS[0], fr = frameFor(i), now = (performance.now() - start) / 1000, fn = FORM[c.form];
      /* 첫 진입: 화면 전체 격자에 숨어 있던 픽셀들 — 가운데부터 바깥으로 켜진 뒤 로고 칸만 로고 자리로 모인다 (나머지 칸은 제자리에서 꺼짐) */
      /* 전환 순서: 로고가 화면에서 옮겨 가는 쪽의 앞 픽셀부터 떠난다 (제자리 변형이면 가운데부터). 한꺼번에가 아니라 물결처럼 */
      var shx = fr.cx - g.cx, shy = fr.cy - g.cy, shl = Math.sqrt(shx * shx + shy * shy), dvx = shl > 40 ? shx / shl : 0, dvy = shl > 40 ? shy / shl : 0;
      var keys = [], kMin = 1e9, kMax = -1e9;
      for (var k0 = 0; k0 < N; k0++) { var c0b = boxes[k0].cur, kv = (dvx || dvy) ? -(c0b.x * dvx + c0b.y * dvy) : Math.sqrt(c0b.x * c0b.x + c0b.y * c0b.y); keys.push(kv); if (kv < kMin) kMin = kv; if (kv > kMax) kMax = kv; }
      if (initial && !introReduce && !S3D) buildGrid(fr, c, now);
      if (instant) grid = null;
      for (var k = 0; k < N; k++) {
        var b = boxes[k], t = fn(b, k), fd;
        if (initial) {
          fd = Math.sqrt((b.cur.x - t.x) * (b.cur.x - t.x) + (b.cur.y - t.y) * (b.cur.y - t.y));   /* 출발 칸·시각은 buildGrid 가 정해 두었다 */
          b.sa = 0;                                                         /* 착지 반동 없음 (사용자 2026-09-28: 모일 때 피드백 효과가 짜친다) */
        } else {
          /* 챕터 전환 (사용자 2026-09-28: 스크롤보다 반 박자 늦게 딸려온다 → 물결 간격 0.32→0.12초, 비행 0.8–1.25→0.55–0.85초, 느린 출발 없이 바로 움직이는 곡선) */
          fd = Math.sqrt((b.cur.x - t.x) * (b.cur.x - t.x) + (b.cur.y - t.y) * (b.cur.y - t.y));
          b.t0 = now + ((kMax > kMin ? (keys[k] - kMin) / (kMax - kMin) : 0) * 0.12 + Math.random() * 0.04) * PACE;
          b.dur = (0.55 + Math.min(0.3, fd * 0.02)) * PACE;
          b.tl = b.t0 + b.dur;
          b.sa = fd > 1.5 ? 0.3 : 0;                                      /* 멀리서 온 픽셀만 착지 반동 */
        }
        /* 곡선 경로: 이동 방향에 수직으로 살짝 휘고(방향은 픽셀마다 무작위), 가운데쯤 화면 쪽으로 떠오른다 — 직선 이동보다 떼 지어 나는 느낌 */
        var side = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.65), mvx = t.x - b.cur.x, mvy = t.y - b.cur.y, bend = initial ? 0.05 : 0.1;
        b.ax = -mvy * bend * side; b.ay = mvx * bend * side; b.az = initial ? 0 : -Math.min(4, fd * 0.08);   /* 인트로는 날아오며 앞으로 부풀지 않는다 */
        b.from = { x: b.cur.x, y: b.cur.y, z: b.cur.z }; b.to = t;
        b.back = !!initial;
        if ((initial ? introReduce : reduce) || instant) { b.cur = { x: t.x, y: t.y, z: t.z }; b.t0 = now - 10; b.tw = now - 10; b.tl = now - 10; b.sa = 0; b.ax = b.ay = b.az = 0; }
        if (b.tl + 0.5 * PACE > flightEnd) flightEnd = b.tl + 0.5 * PACE;
      }
      gFrom = {}; for (var gk0 in g) gFrom[gk0] = g[gk0];
      gTo = { cx: fr.cx, cy: fr.cy, s: fr.s, yaw: c.yaw, pitch: c.pitch, sway: c.sway, mode: chapters[i].getAttribute('data-mode') === 'ink' ? 1 : 0, live: c.live || 0, alpha: MOBILE() && c.ma !== undefined ? c.ma : c.alpha === undefined ? 1 : c.alpha, flat: c.flat || 0, wall: c.wall, head: c.head || 0, floor: c.floor || 0, word: c.word || 0, turn: c.turn || 0, gobo: c.gobo || 0, wire: c.wire || 0, react: c.react || 0, sheet: c.sheet || 0 };
      var dyaw = gTo.yaw - gFrom.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); gFrom.yaw = gTo.yaw - dyaw;
      gT0 = now; gDur = (initial || reduce || instant) ? 0.01 : 0.8 * PACE;                     /* 카메라(위치·크기·각도): 스크롤과 함께 바로 출발 */
      if (initial && !introReduce) { gFrom.yaw = c.yaw; gFrom.pitch = c.pitch; gFrom.sway = 0; gFrom.s = fr.s; gT0 = now + 0.6 * IK; gDur = 1.2 * IK; }   /* 카메라 회전 없음 (사용자 요청): 처음부터 정면, 흔들림만 서서히 */
      if (S3D) {
        /* 3D: 칸 목표와 출발 지연을 넘기면 큐브들이 힘으로 날아간다. 첫 입장은 모래 줄기 (화면 왼쪽 밖 → 왼쪽부터 쌓임) */
        var tp = new Float32Array(N * 3), td = new Float32Array(N), snap3 = (initial ? introReduce : reduce) || !!instant;
        for (var k3 = 0; k3 < N; k3++) { var b3 = boxes[k3]; tp[k3 * 3] = b3.to.x; tp[k3 * 3 + 1] = b3.to.y; tp[k3 * 3 + 2] = b3.to.z; td[k3] = initial ? 0 : Math.max(0, b3.t0 - now); }
        S3D.setTargets(tp, td, now, snap3 || initial);
        if (initial) {
          for (var k4 = 0; k4 < N; k4++) { var b4 = boxes[k4]; b4.cur = { x: b4.to.x, y: b4.to.y, z: b4.to.z }; b4.from = null; b4.tl = now - 10; }   /* 다음 전환의 출발 차례 계산용 */
          if (!introReduce) scLand = S3D.intro(now).land;                     /* 로고가 불타오른 뒤 은빛 띠에 픽셀로 바뀐다 */
        }
      }
    }
    var introDone = false, INTRO_T = 1.55 * IK, sceneT = 0, introAt = 0, extT = 1e9;   /* extT: 첫 화면 로고가 납작한 2D 에서 입체로 솟기 시작하는 시각 (그 전엔 로딩 로고와 똑같은 2D) */
    /* ── 01 ③ 반응 (로고 플레이 12-28): 조형물 표면이 수면처럼 반응한다 — 로고 격자(둘레 두 칸 여유)의 높이장을 파동 방정식으로 푼다 (1/60초 걸음).
       커서가 올라간 자리는 볼록 솟아 따라오고, 움직이면 물결이 뒤따르고, 누르면 고리가 퍼진다. 커서가 조형물 밖이거나 터치 기기면 물방울이 가끔 떨어진다.
       높이만큼 칸의 앞면이 나오고(뒤는 제자리 — 기둥처럼 늘어난다) 살짝 밝아진다 (renderSC). 동작 줄이기에서는 멈춘 한 장면 ── */
    var WW = 36, WH = 38, WU = new Float32Array(WW * WH), WV = new Float32Array(WW * WH), wv = { on: false, acc: 0, next: 0, n: 0, tap: -1 };
    function waveDrop(x, y, imp){
      for (var yy = Math.max(1, Math.round(y) - 5); yy < Math.min(WH - 1, Math.round(y) + 6); yy++) for (var xx = Math.max(1, Math.round(x) - 5); xx < Math.min(WW - 1, Math.round(x) + 6); xx++) WV[yy * WW + xx] += imp * Math.exp(-((xx - x) * (xx - x) + (yy - y) * (yy - y)) / 4.5);
    }
    function waveStep(h, sx, sy, on){
      var x, y, i, f, d2, w;
      for (y = 1; y < WH - 1; y++) for (x = 1; x < WW - 1; x++) {
        i = y * WW + x; f = 60 * (WU[i - 1] + WU[i + 1] + WU[i - WW] + WU[i + WW] - 4 * WU[i]) - 5 * WU[i] - 2.4 * WV[i];   /* 퍼지는 힘 · 제자리로 돌아가는 힘 · 잦아듦 (물결이 한두 번 일고 가라앉게) */
        if (on) { d2 = (x - sx) * (x - sx) + (y - sy) * (y - sy); if (d2 < 52) { w = Math.exp(-d2 / 9.5); f += (3.4 * w - WU[i]) * 90 * w; } }   /* 커서 아래: 볼록한 모양으로 끌어 올린다 */
        WV[i] += f * h;
      }
      for (i = 0; i < WU.length; i++) WU[i] += WV[i] * h;
    }
    function waveStill(){ for (var y = 0; y < WH; y++) for (var x = 0; x < WW; x++) { var d = Math.sqrt((x - 23) * (x - 23) + (y - 15) * (y - 15)); WU[y * WW + x] = 2.9 * Math.exp(-d * d / 9) + 0.7 * Math.cos(d * 0.85 - 1.2) * Math.exp(-d / 6) * Math.min(1, d / 3); } }
    function waveRun(t, dt, pt){                                                     /* pt: 커서가 가리키는 로고 좌표 (조형물 위가 아니면 null) */
      if (!wv.on) { wv.on = true; wv.acc = 0; wv.next = t + 0.5; wv.tap = t; if (reduce) waveStill(); }
      if (reduce) return;
      var sx = pt ? pt.x + 18.5 : 0, sy = pt ? pt.y + 18.5 : 0, n, k;
      if (!pt && t >= wv.next) { var b = boxes[Math.floor(hs(++wv.n * 1.618 + 0.37) * N)]; waveDrop(b.c + 2, b.r + 2, 19); wv.next = t + 1.9 + hs(wv.n * 2.31) * 1.2; }   /* 물방울: 로고의 아무 칸에 1.9–3.1초마다 — 커서가 없을 때도 살아 있다는 것만 알리게 잔잔히 */
      if (pt) wv.next = t + 1.6;
      wv.acc += dt; n = Math.min(4, Math.floor(wv.acc * 60)); wv.acc -= n / 60; if (wv.acc > 0.05) wv.acc = 0;
      for (k = 0; k < n; k++) waveStep(1 / 60, sx, sy, !!pt);
    }
    /* ── 무대 바닥 글자 (리뉴얼 12-25 · 시안 B): 전공명 락업(작은 SEOUL INSTITUTE OF THE ARTS + 큰 DIGITAL ARTS, 두 줄 — 한 줄로 합치지 않는다)을 캔버스에 그려 3D 바닥에 눕힌다.
       자리와 크기는 첫 화면의 .wordmark(3D 가 그릴 땐 보이지 않는 자리 표시)를 따른다: 가운데 x · 아래 끝 y(= 객석 쪽 끝) · 큰 글자 너비. 좁은 화면에서는 DIGITAL / ARTS 로 나눈다 ── */
    var WORD = { x: 0, y: 0, w: 1, kw: 1, asp: 8, lines: 0, ok: false, mc: null }, KEYV = [1, 1, 1], STG = { k: 0, word: 0, wx: 0, wy: 0, ww: 1, squash: 0.5, y: 20, refl: 2.2 };   /* squash: 바닥에 누운 글자가 선 글자 높이의 몇 배로 보이는지 (시안 B 처럼 납작하게) */
    function wordFont(px){ return '600 ' + px + 'px Geist, "Pretendard", "Helvetica Neue", Arial, sans-serif'; }
    function drawWord(two){
      var B = S3D.tier ? 230 : 150, cv = document.createElement('canvas'), c = cv.getContext('2d'), lines = two ? ['DIGITAL', 'ARTS'] : ['DIGITAL ARTS'], LS = 'letterSpacing' in c;
      c.font = wordFont(B); if (LS) c.letterSpacing = (B * 0.01) + 'px';                 /* 큰 글자 자간 +0.01em (사용자 10-26: 좁아 보이지 않게) */
      var ws = lines.map(function(tx){ return c.measureText(tx).width; }), mw = Math.max.apply(null, ws), cap = c.measureText('DIGITAL').actualBoundingBoxAscent || B * 0.71;
      var lh = cap * 1.2, padX = Math.ceil(B * 0.03), top = Math.ceil(B * 0.03);
      cv.width = Math.ceil(mw + padX * 2); cv.height = Math.ceil(top + cap + (lines.length - 1) * lh + 3);
      c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      c.font = wordFont(B); if (LS) c.letterSpacing = (B * 0.01) + 'px';
      lines.forEach(function(tx, j){ c.fillText(tx, (cv.width - ws[j]) / 2, cv.height - 3 - (lines.length - 1 - j) * lh); });
      S3D.setWord(cv); WORD.kw = cv.width / mw; WORD.asp = cv.width / cv.height; WORD.ok = true;   /* 작은 줄(SEOUL INSTITUTE OF THE ARTS)은 눕히면 읽히지 않아 화면 글자로 바닥 글자 바로 위에 세워 둔다 (home.css .intro-sub) */
    }
    function measureWord(){
      var wm = chapters[0].querySelector('.wordmark'), tt = wm && wm.querySelector('.intro-title'); if (!S3D || !tt) return;
      var sr = chapters[0].getBoundingClientRect(), r = wm.getBoundingClientRect(), fs = parseFloat(getComputedStyle(tt).fontSize) || 80, mc = WORD.mc || (WORD.mc = document.createElement('canvas').getContext('2d'));
      mc.font = wordFont(100);
      var k = fs / 100 * 1.01, w1 = mc.measureText('DIGITAL ARTS').width * k, two = w1 > r.width + 2, w = two ? Math.max(mc.measureText('DIGITAL').width, mc.measureText('ARTS').width) * k : w1;
      WORD.x = r.left - sr.left + r.width / 2; WORD.y = r.bottom - sr.top; WORD.w = Math.min(w, r.width);
      if (!WORD.ok || WORD.lines !== (two ? 2 : 1)) { WORD.lines = two ? 2 : 1; drawWord(two); document.documentElement.classList.add('stage3d'); }
      wm.style.setProperty('--wh', (WORD.w * WORD.kw / WORD.asp * STG.squash).toFixed(1) + 'px');   /* 눕힌 글자가 화면에서 차지하는 높이 — 작은 줄이 그 바로 위에 선다 */
    }
    /* ── 유리판 (리뉴얼 12-25 · 시안 C): [data-glass] 가 놓인 자리와 보이는 정도(자기 · 조상 reveal · 패널의 opacity 곱)를 프레임마다 읽어 3D 캔버스에 넘긴다 — 그 뒤의 조형물이 실제로 꺾여 보인다.
       지금 챕터와 그 앞뒤 챕터의 것 중 화면에 걸친 것만. clear = 두꺼운 맑은 판(가로로 볼록) · frost = 글이 놓이는 흐린 판(샌드블라스트) · flute = 세로 골. 판마다 data-veil(유리 기운) · data-gap(조형물까지 거리) · data-blur(흐림 px)로 조절.
       3D 가 안 되면 html.no-glass — home.css 가 옅은 판을 대신 깐다 ── */
    var GEL = [], GST = { n: 0, rect: new Float32Array(64), par: new Float32Array(64), par2: new Float32Array(64), par3: new Float32Array(64) }, GPV = new Float32Array(80), glassT = -1e9;
    if (S3D) Array.prototype.forEach.call(document.querySelectorAll('[data-glass]'), function(el){
      var cs = [], p, sec = el.closest('.chapter'), kind = el.getAttribute('data-glass'), fl = kind === 'flute', fr = kind === 'frost', bl = el.getAttribute('data-blur');
      for (p = el; p && p !== sec; p = p.parentElement) if (p === el || p.classList.contains('reveal') || p.classList.contains('panel')) cs.push(getComputedStyle(p));
      GEL.push({ el: el, cs: cs, fl: fl, fr: fr, sec: sec ? IX[sec.id] : 0, veil: parseFloat(el.getAttribute('data-veil')) || (fl ? 0.26 : fr ? 0.3 : 0.05), gap: parseFloat(el.getAttribute('data-gap')) || (fl ? 6 : 12), blur: bl !== null ? parseFloat(bl) || 0 : fl ? 1.2 : fr ? 13 : 2.2 });
    });
    else document.documentElement.classList.add('no-glass');
    function glassCollect(t){
      var n = 0, R = GST.rect, Pa = GST.par, Q = GST.par2, P3 = GST.par3, mob = MOBILE(), o, k, j, ch;
      for (k = 0; k < GEL.length && n < S3D.maxGlass; k++) {
        var ge = GEL[k]; if (Math.abs(ge.sec - active) > 1) continue;
        var r = ge.el.getBoundingClientRect(); if (r.width < 6 || r.height < 6 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
        var a = 1; for (j = 0; j < ge.cs.length && a > 0.01; j++) a *= parseFloat(ge.cs[j].opacity);
        if (!(a > 0.01)) continue;
        o = n * 4; R[o] = r.left; R[o + 1] = r.top; R[o + 2] = r.width; R[o + 3] = r.height;
        Pa[o] = ge.fl ? 1 : 0; Pa[o + 1] = Math.min(1, a); Pa[o + 2] = 3; Pa[o + 3] = ge.fl ? (mob ? 13 : 21) : ge.fr ? 0.14 : 0.26;   /* 종류 · 보이는 정도 · 모서리 둥글기(px) · 골 너비(px) 또는 볼록한 정도 */
        P3[o] = ge.blur * (mob ? 0.75 : 1);                                                                          /* 흐림 반경(px) */
        Q[o] = ge.fl ? 2 : 2.6; Q[o + 1] = ge.gap; Q[o + 2] = ge.veil; Q[o + 3] = mob ? 7 : 10;                         /* 두께 · 조형물까지 거리 · 유리 기운 · 테두리 깎은 폭(px) */
        n++;
      }
      ch = n !== GST.n;                                                              /* 판이 움직이거나 나타나는 동안은 매 장 그린다 (글과 유리가 어긋나 보이지 않게) */
      for (k = 0; k < n; k++) { o = k * 4; if (Math.abs(R[o] - GPV[k * 5]) > 0.05 || Math.abs(R[o + 1] - GPV[k * 5 + 1]) > 0.05 || Math.abs(R[o + 2] - GPV[k * 5 + 2]) > 0.05 || Math.abs(R[o + 3] - GPV[k * 5 + 3]) > 0.05 || Math.abs(Pa[o + 1] - GPV[k * 5 + 4]) > 0.004) ch = true; GPV[k * 5] = R[o]; GPV[k * 5 + 1] = R[o + 1]; GPV[k * 5 + 2] = R[o + 2]; GPV[k * 5 + 3] = R[o + 3]; GPV[k * 5 + 4] = Pa[o + 1]; }
      if (ch) glassT = t;
      GST.n = n;
    }

    var PERF = /[?&]perf=1/.test(location.search), perfLog = [], lastDraw = 0;
    if (PERF) window.__perf = perfLog;
    function render(now){
      if (!canvas.isConnected) { if (S3D) { S3D.dispose(); S3D = null; } return; }   /* 다른 페이지로 가면 멈춘다 */
      var p0 = PERF ? performance.now() : 0;
      if (gld) glideStep(now);                                                       /* 화면 넘기기(스크롤)도 이 박자에서 — 유리판 자리를 읽기 전에 옮겨야 글과 유리가 한 장도 어긋나지 않는다 */
      var t = (now - start) / 1000; sceneT = t;
      var busy = !!(gFrom && gTo) || !introDone || t < flightEnd;
      var liveK = introDone ? Math.min(1, (t - introAt) / 1.5) : 0;
      /* 그리는 간격: 조용할 때(첫 화면과 01 밖에서 전환·인트로가 없고 숨쉬기만)는 초당 30장, 그 밖엔 60장 안팎 — 화면 박자(cad)의 정수배로 건너뛴다.
         반 박자 여유를 둬 60·90·100·120·144Hz 어디서나 고르고, 절전 모드 30Hz 에선 매 장 그린다 (전에는 한 장 건너 한 장이라 15장이 됐다) */
      var calm = !STATIC && !busy && active !== 0 && active !== I1 && !gld && t - glassT > 0.4;   /* 첫 화면 · 01 의 로고 플레이 · 유리판이 움직이는 동안은 60장 */
      watchFrames(now, !calm);
      var skipK = Math.max(1, Math.floor((calm ? 33.3 : 16.7) / cad + 0.1));
      if (now - lastDraw < (skipK - 0.5) * cad) { requestAnimationFrame(render); return; }
      lastDraw = now;
      if (gFrom && gTo) { var gp = Math.max(0, Math.min(1, (t - gT0) / gDur)), ge = easeOut4(gp); for (var key in gTo) g[key] = gFrom[key] + (gTo[key] - gFrom[key]) * ge; if (gp >= 1) gFrom = gTo = null; }
      var D = 72, F = Math.min(W, H) * 1.45, S = g.s, OX = g.cx, OY = g.cy;
      var yaw = g.yaw + Math.sin(t * 0.22) * g.sway;
      yaw = Math.max(-0.35, Math.min(0.35, yaw)) + g.turn;            /* 정면 기준 ±20° 를 넘지 않는다 · 커리큘럼(무대)에서만 옆으로 돌아선다 (turn) */
      var pitch = g.pitch + Math.sin(t * 0.17) * g.sway * 0.35;
      if (g.react > 0.01 && (!reduce || ptr.qa)) {                                   /* 01 ③ 반응: 조형물이 커서 쪽으로 아주 조금 고개를 돌린다 (부드럽게 따라온다) */
        var lon = introDone && ptr.m && !ptr.out, lU = S * F / D * 22, lk = reduce ? 1 : 1 - Math.exp(-Math.min(0.05, Math.max(0, t - (lastFrameT || t))) * 3.5);
        lean.x += ((lon ? Math.max(-1, Math.min(1, (ptr.x - OX) / lU)) : 0) - lean.x) * lk; lean.y += ((lon ? Math.max(-1, Math.min(1, (ptr.y - OY) / lU)) : 0) - lean.y) * lk;
        yaw += lean.x * 0.13 * g.react; pitch -= lean.y * 0.08 * g.react;
      }
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      /* 광원이 아주 천천히 돌고, 부드러운 빛 띠가 표면을 스친다 */
      var lx0 = -0.42 + Math.sin(t * 0.21) * 0.28, ly0 = -0.62 + Math.cos(t * 0.17) * 0.12, lz0 = -0.66; var lnorm = Math.sqrt(lx0*lx0 + ly0*ly0 + lz0*lz0); L = [lx0 / lnorm, ly0 / lnorm, lz0 / lnorm];
      /* 반투명 워터마크 챕터: 로고는 불투명하게 그리고 투명도는 캔버스 자체(CSS opacity)에 준다 — 겹침 얼룩이 없고 합성은 브라우저가 공짜로 한다.
         (전에는 오프스크린 캔버스에 그린 뒤 화면 전체를 매 프레임 다시 합성해 데스크톱에서 프레임이 떨어졌다. 그 캔버스 한 장 몫의 메모리도 뺐다) */
      var op = S3D || g.alpha >= 0.999 ? '' : g.alpha.toFixed(3); if (op !== shownOp) { shownOp = op; canvas.style.opacity = op; }   /* 3D 는 조형물 세기(fade)를 셰이더에 넘긴다 — 유리가 그 화면을 꺾어 읽을 수 있게 */
      if (S3D) renderSC(t, yaw, pitch, F, D, S, OX, OY); else {
      /* 예전 2D 큐브 렌더러 (WebGL2 가 안 될 때): 배열과 회전만 따른다 — 빛 띠 · 선 그림 · 물결은 3D 에서만 */
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
      var sweepA = 0.8, sweepPos = Math.sin(t * 0.16) * 26, sweepC = Math.cos(sweepA), sweepS = Math.sin(sweepA);
      var pal = { dark: mix(PAL_PAPER.dark, PAL_INK.dark, g.mode), mid: mix(PAL_PAPER.mid, PAL_INK.mid, g.mode), light: mix(PAL_PAPER.light, PAL_INK.light, g.mode), sky: mix(PAL_PAPER.sky, PAL_INK.sky, g.mode), fog: mix(PAL_PAPER.fog, PAL_INK.fog, g.mode) };
      /* 프레임 상수: 면 6개의 회전된 법선과 조명은 모든 상자에 같다 → 한 번만 계산 (전에는 상자마다 6번, 3,000번 넘게 반복) */
      for (var f0 = 0; f0 < 6; f0++) {
        var fnn = FACES[f0].n, fnx1 = fnn[0] * cy + fnn[2] * sy, fnz1 = -fnn[0] * sy + fnn[2] * cy, fny2 = fnn[1] * cp - fnz1 * sp, fnz2 = fnn[1] * sp + fnz1 * cp;
        FNX[f0] = fnx1; FNY[f0] = fny2; FNZ[f0] = fnz2;
        var flam = Math.max(0, fnx1 * L[0] + fny2 * L[1] + fnz2 * L[2]);
        var fc = mix(pal.dark, pal.mid, Math.min(1, 0.25 + flam * 0.9)); fc = mix(fc, pal.light, Math.pow(flam, 3) * 0.75); fc = mix(fc, pal.light, Math.max(0, -fny2) * 0.12);
        FR[f0] = fc[0]; FG[f0] = fc[1]; FB[f0] = fc[2];
      }
      if (g.flat > 0.001) for (var f1 = 1; f1 < 6; f1++) { FR[f1] += (FR[0] - FR[f1]) * g.flat; FG[f1] += (FG[0] - FG[f1]) * g.flat; FB[f1] += (FB[0] - FB[f1]) * g.flat; }   /* 단색 챕터(01): 모든 면을 앞면 색 하나로 — 그라데이션 없음 (사용자 2026-09-28) */
      if (grid) {
        /* 격자: 불투명도 8단계로 묶어 경로 8개로 한 번에 채운다 (2만 칸도 가볍게). 색은 로고 큐브 앞면과 같게 — 로고 픽셀이 떠날 때 이음새가 없도록 */
        var Gd = grid, gb = Gd.qb, gn = Gd.qn, gq; gn.fill(0);
        var gcol = colStr(FR[0] + (pal.fog[0] - FR[0]) * 0.135, FG[0] + (pal.fog[1] - FG[0]) * 0.135, FB[0] + (pal.fog[2] - FB[0]) * 0.135), gk = D / F;
        var gInK = 1 / (0.2 * IK), gPopK = 1 / (0.35 * IK), gFadeK = 1 / (0.25 * IK), gLeft = 0, EZ = introEase;   /* 켜짐 0.2 · 튀어나옴 0.35 · 도착 뒤 스며듦 0.25초 (×IK) */
        for (var gj = 0; gj < Gd.n; gj++) {
          if (t < Gd.tw[gj]) { gLeft++; continue; }
          var gpp = (t - Gd.t0[gj]) / Gd.du[gj], ga = Gd.al[gj] * Math.min(1, (t - Gd.tw[gj]) * gInK), gxx = Gd.sx[gj], gyy = Gd.sy[gj], gzz = 0, gs = Gd.SQ, still = gpp <= 0;
          if (still) { var gap = Math.min(1, (t - Gd.tw[gj]) * gPopK); gzz = 5 * (1 - gap) * (1 - gap); }   /* 켜지며 화면 안쪽에서 살짝 앞으로 */
          else if (gpp < 1) { var gee = EZ(gpp); gxx += (Gd.tx[gj] - gxx) * gee; gyy += (Gd.ty[gj] - gyy) * gee; gs += (Gd.SQA - gs) * gee; ga += (0.85 - ga) * gee; }   /* 맡은 로고 픽셀로 날아가며 작아지고 밝아진다 */
          else { var gfo = (t - Gd.t0[gj] - Gd.du[gj]) * gFadeK; if (gfo >= 1) continue; gxx = Gd.tx[gj]; gyy = Gd.ty[gj]; gs = Gd.SQA; ga = 0.85 * (1 - gfo); }   /* 닿으면 차오르는 로고 픽셀 속으로 스며든다 */
          gLeft++;
          if (ga < 0.015) continue;
          var gwx = gxx * S, gwy = gyy * S, gwz = gzz * S, gax = gwx * cy + gwz * sy, gaz = -gwx * sy + gwz * cy, gay = gwy * cp - gaz * sp, gsc = F / (gwy * sp + gaz * cp + D), ghs = gs * gsc * gk / 2;
          var gX = OX + gax * gsc - ghs, gY = OY + gay * gsc - ghs; if (still) { gX = Math.round(gX * DPR) / DPR; gY = Math.round(gY * DPR) / DPR; }   /* 멈춰 있는 격자는 기기 픽셀에 맞춰 또렷하게 */
          var gi = Math.min(7, ga * 16 | 0), go = gn[gi], gbuf = gb[gi]; gbuf[go] = gX; gbuf[go + 1] = gY; gbuf[go + 2] = ghs * 2; gn[gi] = go + 3;
        }
        ctx.fillStyle = gcol;
        for (gq = 0; gq < 8; gq++) {
          var garr = gb[gq], glen = gn[gq]; if (!glen) continue;
          ctx.globalAlpha = (gq + 0.5) / 16; ctx.beginPath();
          for (var gr = 0; gr < glen; gr += 3) ctx.rect(garr[gr], garr[gr + 1], garr[gr + 2], garr[gr + 2]);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (!gLeft) grid = null;                                                  /* 다 꺼지면 바로 놓아준다 (인트로 끝까지 2만 칸을 헛돌지 않게) */
      }


      var nVis = 0, hasLive = g.live > 0.01;
      for (var i = 0; i < N; i++) {
        var b = boxes[i];
        var p = Math.max(0, Math.min(1, (t - b.t0) / b.dur));
        if (b.from && b.to) { var e = b.back ? easeInOut(p) : easeOut4(p), arc = Math.sin(Math.PI * e); b.cur.x = b.from.x + (b.to.x - b.from.x) * e + b.ax * arc; b.cur.y = b.from.y + (b.to.y - b.from.y) * e + b.ay * arc; b.cur.z = b.from.z + (b.to.z - b.from.z) * e + b.az * arc; }
        var alpha = 1, dep = 1, szf = 1, lx = 0, ly = 0, lz = 0;
        if (b.sl < 0 && g.sheet > 0.5) continue;                                                   /* 픽셀 판: 남는 칸은 꺼진다 */
        if (b.back && t < b.t0 + b.dur) {
          if (t < b.t0) continue;                                                              /* 맡은 칸이 닿기 전엔 비어 있다 */
          var ep = easeOut(p);
          alpha = ep; szf = 0.85 + 0.15 * ep; dep = 0.03 + 0.97 * ep;                           /* 도착하는 칸만큼 차오르며 납작한 픽셀 → 로고 두께의 큐브 */
        }
        var sq = (t - b.tl) / (0.5 * PACE);                                                       /* 착지: 제자리에 닿는 순간 화면 쪽으로 살짝 밀려 나왔다가 자리 잡는다 */
        if (b.sa && sq > 0 && sq < 1) lz -= b.sa * Math.sin(Math.PI * sq) * (1 - sq);
        b.pulse = 0;
        if (hasLive) {
          /* 살아 있는 로고: 전에는 위치에 따라 이어지는 물결(sin(gx·0.3+gy·0.18))이 로고 절반을 한 덩어리로 부풀렸다.
             이제는 픽셀마다 제 빠르기로 숨쉬고, 6–12초에 한 번 제 차례에 앞으로 톡 튀어나온다 — 로고 전체에 고르게 흩어진다 */
          var lv = g.live; lz += Math.sin(t * b.bw + b.seed * 6.283) * 0.025 * lv; lx += Math.sin(t * 0.455 + b.seed2 * 6.283) * 0.018 * lv; ly += Math.cos(t * 0.52 + b.seed * 6.283) * 0.018 * lv;
          var ph = ((t + b.po) % b.pp) / b.pp;
          if (ph < 0.1) { var bump = Math.sin(Math.PI * ph / 0.1); b.pulse = bump * bump * lv * liveK; lz -= b.pulse * 0.3; }   /* 숨쉬기·튀어나옴 깊이를 줄여 이웃 면이 계단처럼 갈라지지 않게 */
        }
        var px = (b.cur.x + lx) * S, py = (b.cur.y + ly) * S, pz = (b.cur.z + lz) * S;
        var z1 = -px * sy + pz * cy; var z2 = py * sp + z1 * cp;
        var rc = RECS[i]; rc.z = z2; rc.a = alpha; rc.px = px; rc.py = py; rc.pz = pz; rc.dep = dep; rc.szf = szf;
        ORDER[nVis++] = i;
      }
      var ordArr = ORDER.subarray(0, nVis); ordArr.sort(function(a, b2){ return RECS[b2].z - RECS[a].z; });
      var margin = 60, fogA = pal.fog[0], fogB = pal.fog[1], fogC = pal.fog[2], liA = pal.light[0], liB = pal.light[1], liC = pal.light[2], skA = pal.sky[0], skB = pal.sky[1], skC = pal.sky[2];
      /* 한 덩어리 로고 (사용자 2026-09-28: 큐브 사이로 흰 줄이 비쳐 격자처럼 네모네모하다): 큐브를 그리기 전에 모든 큐브의 앞면을
         4% 넓혀 한 색으로 먼저 깐다. 이음새·안티에일리어싱 틈으로 배경 대신 이 색이 비쳐 줄이 사라진다 (차오르는 중인 큐브는 제외) */
      ctx.beginPath(); var ulN = 0;
      for (var u2 = 0; u2 < nVis; u2++) {
        var ur = RECS[ordArr[u2]], ub = boxes[ordArr[u2]]; if (ur.a < 0.99) continue;
        var uhs = HS * S * ur.szf * 1.04, uvz = ur.pz - ub.h * S * ur.dep;
        for (var uq = 0; uq < 4; uq++) {
          var uc = uq === 0 ? 0 : uq === 1 ? 1 : uq === 2 ? 3 : 2, uvx = ur.px + (uc & 1 ? uhs : -uhs), uvy = ur.py + (uc & 2 ? uhs : -uhs);
          var uax = uvx * cy + uvz * sy, uaz = -uvx * sy + uvz * cy, uay = uvy * cp - uaz * sp, usc = F / (uvy * sp + uaz * cp + D);
          if (uq) ctx.lineTo(OX + uax * usc, OY + uay * usc); else ctx.moveTo(OX + uax * usc, OY + uay * usc);
        }
        ctx.closePath(); ulN++;
      }
      if (ulN) { var ulF = 0.135 * (1 - g.flat); ctx.fillStyle = colStr(FR[0] + (fogA - FR[0]) * ulF, FG[0] + (fogB - FG[0]) * ulF, FB[0] + (fogC - FB[0]) * ulF); ctx.globalAlpha = 1; ctx.fill(); }   /* 워터마크 챕터의 반투명은 캔버스 opacity 가 맡는다 */
      var lastStyle = null;
      for (var k2 = 0; k2 < nVis; k2++) {
        var it = RECS[ordArr[k2]], bx = boxes[ordArr[k2]], hz = bx.h * S * it.dep, hs = HS * S * it.szf;
        var cx0 = it.px * cy + it.pz * sy, cz0 = -it.px * sy + it.pz * cy, cy0 = it.py * cp - cz0 * sp, cz1 = it.py * sp + cz0 * cp;
        var scC = F / (cz1 + D), X = OX + cx0 * scC, Y = OY + cy0 * scC, sz = hs * scC;
        if (X < -margin || X > W + margin || Y < -margin || Y > H + margin) continue;              /* 화면 밖은 그리지 않는다 */
        {
          /* 꼭짓점 8개 회전·투영 (재사용 버퍼) */
          for (var q = 0; q < 8; q++) {
            var v = CORN[q], vx = it.px + v[0] * hs, vy = it.py + v[1] * hs, vz = it.pz + v[2] * hz;
            var ax = vx * cy + vz * sy, az = -vx * sy + vz * cy, ay = vy * cp - az * sp, az2 = vy * sp + az * cp;
            var sc = F / (az2 + D); PX[q] = OX + ax * sc; PY[q] = OY + ay * sc; RX[q] = ax; RY[q] = ay; RZ[q] = az2;
          }
          /* 상자 단위 색 보정: 안개(깊이)·빛 띠·살아있는 반짝임 */
          var fog = Math.max(0, Math.min(1, (cz1 + 18) / 40)) * 0.3 * (1 - g.flat);   /* 단색 챕터는 깊이 안개·빛 띠도 없음 */
          var sd = (bx.cur.x * sweepC + bx.cur.y * sweepS) - sweepPos; var band = Math.exp(-sd * sd / 26) * 0.09 * (1 - g.flat); if (band < 0.01) band = 0;   /* 빛 띠는 약하게 (한쪽만 밝아 보이지 않게) */
          var flk = bx.pulse * 0.3; if (flk < 0.01) flk = 0;                                    /* 튀어나온 픽셀만 살짝 밝게 */
          ctx.globalAlpha = it.a;
          for (var f = 0; f < 6; f++) {
            var fv = FACES[f].v, i0 = fv[0], i1 = fv[1], i2 = fv[2], i3 = fv[3];
            var fcx = (RX[i0] + RX[i1] + RX[i2] + RX[i3]) * 0.25, fcy = (RY[i0] + RY[i1] + RY[i2] + RY[i3]) * 0.25, fcz = (RZ[i0] + RZ[i1] + RZ[i2] + RZ[i3]) * 0.25;
            if (FNX[f] * fcx + FNY[f] * fcy + FNZ[f] * (fcz + D) >= 0) continue;                    /* 뒷면 제거 */
            var r = FR[f], gg = FG[f], bb = FB[f];
            if (fog > 0) { r += (fogA - r) * fog; gg += (fogB - gg) * fog; bb += (fogC - bb) * fog; }
            if (band > 0) { r += (liA - r) * band; gg += (liB - gg) * band; bb += (liC - bb) * band; }
            if (flk > 0) { r += (liA - r) * flk; gg += (liB - gg) * flk; bb += (liC - bb) * flk; }
            var st = colStr(r, gg, bb); if (st !== lastStyle) { ctx.fillStyle = st; lastStyle = st; }
            /* 면을 0.35px 만큼 바깥으로 넓혀 이음새를 지운다 (전에는 면마다 stroke 를 한 번 더 그렸다) */
            var mx = (PX[i0] + PX[i1] + PX[i2] + PX[i3]) * 0.25, my = (PY[i0] + PY[i1] + PY[i2] + PY[i3]) * 0.25;
            ctx.beginPath();
            for (var vq = 0; vq < 4; vq++) { var vi = fv[vq], ex = PX[vi] - mx, ey = PY[vi] - my, el = Math.max(2, Math.sqrt(ex * ex + ey * ey)), kk = 1 + 0.5 / el; if (vq) ctx.lineTo(mx + ex * kk, my + ey * kk); else ctx.moveTo(mx + ex * kk, my + ey * kk); }
            ctx.closePath(); ctx.fill();
          }
        }
      }
      }
      ctx.globalAlpha = 1;
      if (PERF) { perfLog.push(+(performance.now() - p0).toFixed(2)); if (perfLog.length > 600) perfLog.shift(); }   /* 검수용: 최근 600 프레임의 그리기 비용(ms) */
      if (!introDone && t > INTRO_T) introFinish();
      requestAnimationFrame(render);
    }
    /* 커서·누른 곳 (00 무대: 커서 아래 픽셀이 밀려 나온다 · 01 ③ 반응: 물결) */
    var ptr = { x: -1e4, y: -1e4, t: -1e9, m: false, out: true, qa: false }, taps = [];
    window.addEventListener('pointermove', function(e){ ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); ptr.m = e.pointerType === 'mouse'; ptr.out = false; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function(){ ptr.out = true; });   /* 마우스가 창 밖으로 나가면 밀려 나온 픽셀이 돌아간다 */
    window.addEventListener('blur', function(){ ptr.out = true; });
    window.addEventListener('pointerdown', function(e){ ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); taps.push({ x: e.clientX, y: e.clientY, t: sceneT }); if (taps.length > 4) taps.shift(); }, { passive: true });
    function hs(x){ x = Math.sin(x * 12.9898) * 43758.5453; return x - Math.floor(x); }
    var SFX = new Float32Array(N * 4), SVF = new Float32Array(N * 4), SCM = new Float32Array(N * 2), SVM = new Float32Array(N * 2), SZ = new Float32Array(N), SVZ = new Float32Array(N);   /* 스프링으로 따라가는 칸 값 */
    function sstep(a, b, x){ x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    var GB = [0, 0, 9, 0.06, 0.32], WR = [0, 0, 2.2, 0.25], lean = { x: 0, y: 0 };   /* 빛 띠 [세기, 흘러간 거리, 한 벌 너비(칸), 가장자리 번짐, 기운 각] · 선 그림 [세기, 경계 자리(칸), 경계 폭, 기운 정도] — homeScene.js */
    function unproj(x, y, yaw, pitch, F, D, S, OX, OY){                              /* 화면 좌표 → 조형물 평면(z = 0) 위의 로고 좌표 (투영의 역산) */
      var hcy = Math.cos(yaw), hsy = Math.sin(yaw), hcp = Math.cos(pitch), hsp = Math.sin(pitch), ha = (x - OX) / F, hb = (y - OY) / F;
      var h11 = hcy + ha * hsy * hcp, h12 = -ha * hsp, h21 = hsy * hsp + hb * hsy * hcp, h22 = hcp - hb * hsp, hdet = h11 * h22 - h12 * h21;
      return Math.abs(hdet) > 1e-4 ? { x: (ha * h22 - h12 * hb) * D / hdet / S, y: (h11 * hb - h21 * ha) * D / hdet / S } : null;
    }
    /* 3D 한 장 그리기. 칸마다 값 넷 — 앞으로 나온 거리(dz, 음수 = 객석 쪽) · 작아짐(shr) · 밝기(tn) · 높이 늘이기(zs: 앞면은 두고 뒤로) — 을 정해 스프링에 태워 넘긴다.
       로고 플레이 (12-28): 조형물 하나가 상태만 바꾼다 — 장식 글씨 · 폭발 · 코드 글자 없이, 화면마다 움직임 하나 (사용자 12-28: AI 티 나고 촌스럽다 → 세련되고 심플하게) */
    function renderSC(t, yaw, pitch, F, D, S, OX, OY){
      var FRONT = 1.35, sdt = Math.min(0.05, Math.max(0, t - (lastFrameT || t)));       /* FRONT: 앞면이 놓이는 깊이 (칸 반두께의 평균쯤) */
      var shk = g.sheet, wrk = g.wire, rk = g.react, gbk = g.gobo, over = introDone && (ptr.m ? !ptr.out : performance.now() - ptr.t < 2500), hov = null, i, k, d, q, u;
      if (active === 0 && over && (!reduce || ptr.qa)) hov = unproj(ptr.x, ptr.y, yaw, pitch, F, D, S, OX, OY);   /* 00 무대 (시안 B): 커서가 가리키는 로고 칸. 마우스는 올려 둔 동안 내내, 터치는 누른 뒤 2.5초 */
      if (rk > 0.01) {                                                                /* ③ 반응: 커서가 조형물 위에 있으면 그 자리, 누른 곳엔 고리 */
        var pt = over && ptr.m ? unproj(ptr.x, ptr.y, yaw, pitch, F, D, S, OX, OY) : null; if (pt && (Math.abs(pt.x) > 19 || Math.abs(pt.y) > 20)) pt = null;
        if (!wv.on) waveRun(t, 0, null);
        for (k = 0; k < taps.length; k++) if (taps[k].t > wv.tap) { wv.tap = taps[k].t; var tp = unproj(taps[k].x, taps[k].y, yaw, pitch, F, D, S, OX, OY); if (tp && !reduce) { waveDrop(tp.x + 18.5, tp.y + 18.5, -55); wv.next = t + 1.6; } }
        waveRun(t, sdt, pt);
      } else if (wv.on) { WU.fill(0); WV.fill(0); wv.on = false; }
      var split = reduce ? -1 : Math.sin(t * 0.3) * 11 - 1;                             /* ② 형태: 선 그림과 입체의 경계가 천천히 오간다 */
      for (i = 0; i < N; i++) {
        var b = boxes[i], p = Math.max(0, Math.min(1, (t - b.t0) / b.dur)), dz = 0, tn = 0, shr = 0, zs = 0;
        if (b.from && b.to) { var e = easeOut4(p), arc = Math.sin(Math.PI * e); b.cur.x = b.from.x + (b.to.x - b.from.x) * e + b.ax * arc; b.cur.y = b.from.y + (b.to.y - b.from.y) * e + b.ay * arc; b.cur.z = b.from.z + (b.to.z - b.from.z) * e + b.az * arc; }
        /* 앞면은 한 평면으로 맞춘다: 칸 두께(가운데가 두꺼운 돔)만큼 앞면이 조금씩 어긋나 있으면, 이웃 칸 사이 단차가 1px 도 안 되는 토막 선으로 보여 면이 자글자글하다
           (실제 그래픽 카드로 확인, 12-28). 두께 차이는 뒤쪽에만 남아 가장자리는 얇고 가운데는 두껍다. ② 는 종이 위에 세우므로 두께까지 하나로(2 × FRONT) 맞춰 뒤가 종이에 닿게 한다 */
        dz = (b.h - FRONT) * (1 + wrk) * (1 - shk); zs = (FRONT / b.h - 1) * wrk * (1 - shk);
        if (shk > 0.001) {                                                            /* 재료 — 픽셀 판: 칸 두께를 하나로 맞춘 판(앞면 0.5 · 두께 1) 위로 너울 하나가 비스듬히 지나간다. 남는 칸은 꺼진다 */
          if (b.sl < 0) shr = shk;
          else { q = 0.5 + 0.5 * Math.sin((b.sl % SCOLS) * 0.3 + Math.floor(b.sl / SCOLS) * 0.2 - t * 0.85); q = 1.8 * q * q * q; dz += (b.h - 0.5 - q) * shk; zs += ((1 + q) / (2 * b.h) - 1) * shk; tn += 0.03 * q * shk; }
        }
        if (wrk > 0.001) {                                                            /* ② 형태: 막 입체가 된 자리(경계 바로 왼쪽)가 조금 더 솟았다 가라앉는다 — 솟는 순간이 보이게 */
          d = split - b.gx + WR[3] * b.gy - 3.2; q = 1.1 * Math.exp(-d * d / 7) * wrk; dz -= q; zs += q / (2 * b.h); tn += 0.05 * q;
        }
        if (rk > 0.001) {                                                             /* ③ 반응: 물결 높이만큼 */
          u = WU[(b.r + 2) * WW + b.c + 2] * rk; u = u > 0.07 ? u - 0.07 : u < -0.07 ? u + 0.07 : 0;   /* 잔물결은 버린다 — 칸마다 미세하게 어긋나면 면 가득 가는 줄이 진다 */
          if (u > 4.5) u = 4.5; if (u < -1.5 * b.h) u = -1.5 * b.h;
          dz -= u; zs += u / (2 * b.h); tn += Math.max(-0.08, Math.min(0.16, u * 0.035));
        }
        if (hov) {                                                                    /* 00 무대: 커서 아래 픽셀이 객석 쪽으로 밀려 나온다 — 앞면만 나오고 뒤는 제자리 (기둥처럼 늘어난다). 스프링이 받아 부드럽게 따라온다 */
          d = (b.gx - hov.x) * (b.gx - hov.x) + (b.gy - hov.y) * (b.gy - hov.y);
          if (d < 72) { q = 1 - d / 72; q = 5 * q * q; dz -= q; zs += q / (2 * b.h); tn += 0.045 * q; }
        }
        CFX[i * 4] = 0; CFX[i * 4 + 1] = 0; CFX[i * 4 + 2] = dz; CFX[i * 4 + 3] = 0;
        CM[i * 2] = shr; CM[i * 2 + 1] = tn; CZ[i] = zs;
      }
      /* 빛 (옛 좌표 → three: y·z 뒤집기): 평소엔 왼쪽 위에서 천천히 돈다 · 00 은 카메라에 달린 조명(g.head) · 빛 띠는 왼쪽 위 앞의 프로젝터에서 ·
         선 그림과 픽셀 판은 더 비스듬히 — 솟은 높이가 그림자로 읽힌다 */
      var hd = g.head;
      LV[0] = L[0]; LV[1] = -L[1]; LV[2] = -L[2];
      LV[0] += (-0.27 - LV[0]) * hd; LV[1] += (0.38 - LV[1]) * hd; LV[2] += (0.88 - LV[2]) * hd;   /* 카메라에 달린 조명: 렌즈 약간 위·왼쪽 */
      LV[0] += (-0.58 - LV[0]) * gbk; LV[1] += (0.42 - LV[1]) * gbk; LV[2] += (0.7 - LV[2]) * gbk;
      LV[0] += (-0.56 - LV[0]) * wrk; LV[1] += (0.6 - LV[1]) * wrk; LV[2] += (0.57 - LV[2]) * wrk;
      LV[0] += (-0.4 - LV[0]) * shk; LV[1] += (0.5 - LV[1]) * shk; LV[2] += (0.77 - LV[2]) * shk;
      /* 칸 연출 값은 스프링으로 따라간다 (사용자 10-26: 단계가 바뀔 때 뚝뚝 끊김) — 목표가 갑자기 바뀌어도 속도를 이어 받아 부드럽게, 위치·크기는 살짝 넘쳤다 자리 잡는다(ζ 0.8) */
      if (reduce || !sdt) { SFX.set(CFX); SCM.set(CM); SZ.set(CZ); } else for (var sst = Math.ceil(sdt * 60 - 1e-3), sk = 0, sdt0 = sdt; sk < sst; sk++) {   /* 1/60초 이하로 쪼개서: 느린 기기(한 장 30ms 넘게)에선 한 번에 계산하면 스프링이 불안정해져 값이 튀고 화면이 검게 변했다 */
        sdt = sdt0 / sst;
        var w1 = 19, w2 = 30, a1 = w1 * w1 * sdt, b1 = 2 * 0.8 * w1 * sdt, a2 = w2 * w2 * sdt, b2 = 2 * w2 * sdt;
        for (var si = 0; si < N * 4; si++) { SVF[si] += a1 * (CFX[si] - SFX[si]) - b1 * SVF[si]; SFX[si] += SVF[si] * sdt; }
        for (var sz = 0; sz < N; sz++) { SVZ[sz] += a1 * (CZ[sz] - SZ[sz]) - b1 * SVZ[sz]; SZ[sz] = Math.max(-0.97, SZ[sz] + SVZ[sz] * sdt); }   /* 높이 늘이기도 같은 스프링 (-1 아래로 가면 칸이 뒤집힌다) */
        for (var sj = 0; sj < N * 2; sj++) { var ws = sj & 1; SVM[sj] += (ws ? a2 : a1) * (CM[sj] - SCM[sj]) - (ws ? b2 : b1) * SVM[sj]; SCM[sj] += SVM[sj] * sdt; if (!ws) SCM[sj] = Math.min(1, Math.max(0, SCM[sj])); }   /* 밝기는 넘치지 않게 더 빠르게 · 크기는 0–1 안에서만 (넘치면 큐브가 뒤집힌다) */
      }
      /* 무대 바닥은 입장이 끝나며 서서히 켜지고(조명이 들어오듯), 빛 알갱이는 검정 위에선 흰빛 · 흰 바탕에선 먹. 유리판 자리는 지금 화면에서 읽는다 */
      var stIn = !introDone ? 0 : reduce ? 1 : sstep(0, 1.3, t - introAt);
      KEYV[0] = KEYV[1] = KEYV[2] = 0.03 + 0.97 * g.mode;
      STG.k = g.floor * stIn; STG.word = WORD.ok ? g.word : 0; STG.wx = WORD.x; STG.wy = WORD.y; STG.ww = WORD.w * WORD.kw;
      glassCollect(t);
      GB[0] = gbk; GB[1] = reduce ? 3.3 : (t * 1.9) % (64 * GB[2]); WR[0] = wrk; WR[1] = split;
      S3D.render({ t: t, dt: lastFrameT ? t - lastFrameT : 1 / 60, cx: OX, cy: OY, s: S, yaw: yaw, pitch: pitch, mode: g.mode, flat: g.flat, wall: g.wall, F: F, D: D, ext: extT,
        cellFx: SFX, cellM: SCM, cellZ: SZ, light: LV, head: g.head, fade: g.alpha, key: KEYV, stage: STG, glass: GST, gobo: gbk > 0.002 ? GB : null, wire: wrk > 0.002 ? WR : null });
      lastFrameT = t;
    }
    /* 첫 입장 둘레 (사용자 10-26: 디지털 픽셀 모션처럼): 누른 자리에서 칸이 차오르는 동안 헤더(브랜드 → 메뉴 → 버튼) · 오른쪽 번호 줄 · 가운데 제목이
       글자마다 무작위 글자로 깨졌다가 왼쪽부터 제 글자로 맞춰지고(디코딩), 덩어리는 칸 단위로 끊어지며 드러난다(계단 이징 — 부드러운 미끄러짐 대신). 타이밍은 motion */
    var STEP = function(n){ return function(p){ return Math.min(1, Math.floor(p * n + 1e-6) / n); }; };
    function decode(el, delay, dur){                                                 /* 글자 디코딩: 한글은 한글로, 영문·숫자는 영문·숫자로 섞어 폭이 덜 흔들리게. 끝나면 원래 글자 그대로 */
      var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n; while ((n = tw.nextNode())) if (n.nodeValue.trim()) nodes.push([n, n.nodeValue]);
      var LAT = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=', HAN = '가나다라마바사아자차카타파하', pick = function(c){ return /[가-힣]/.test(c) ? HAN[Math.floor(Math.random() * HAN.length)] : /[A-Za-z0-9]/.test(c) ? LAT[Math.floor(Math.random() * LAT.length)] : c; };
      var t0 = performance.now() + delay * 1000, last = 0;
      (function tick(now){
        var u = (now - t0) / (dur * 1000), done = u >= 1;
        if (now - last > 45 || done) { last = now; nodes.forEach(function(pr){ var src = pr[1], out = ''; for (var ci = 0; ci < src.length; ci++) out += u * 1.25 - ci / Math.max(1, src.length) > 0.25 ? src[ci] : pick(src[ci]); pr[0].nodeValue = u < 0 ? src.replace(/\S/g, ' ') : out; }); }
        if (!done) requestAnimationFrame(tick); else nodes.forEach(function(pr){ pr[0].nodeValue = pr[1]; });
      })(performance.now());
    }
    function introMotion(){
      var M = STATIC || reduce ? null : window.motion; if (!M) return;
      var q = function(sel){ return Array.prototype.slice.call(document.querySelectorAll(sel)); }, brand = q('.site-header .brand'), nav = q('.site-nav a'), act = q('.hdr-actions > *'), rail = q('.progress > *');
      brand.concat(nav, act, rail).forEach(function(el){ el.style.opacity = '0'; });
      document.documentElement.classList.add('mo-in');
      var pop = function(els, d){ M.animate(els, { opacity: [0, 1] }, { duration: 0.18, ease: STEP(3), delay: d }); };   /* 깜박이듯 세 계단으로 켜진다 */
      pop(brand, 0.08); decode(brand[0], 0.08, 0.5);
      pop(nav, M.stagger(0.05, { startDelay: 0.16 })); nav.forEach(function(el, k){ decode(el, 0.16 + k * 0.05, 0.38); });
      pop(act, M.stagger(0.07, { startDelay: 0.34 })); act.forEach(function(el, k){ decode(el, 0.34 + k * 0.07, 0.36); });
      var cta = act[act.length - 1]; if (cta) M.animate(cta, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: 0.4, ease: STEP(8), delay: 0.4 }).then(function(){ cta.style.clipPath = ''; });   /* 버튼: 칸 단위로 왼쪽부터 칠해진다 */
      pop(rail, M.stagger(0.04, { startDelay: 0.26 })); rail.forEach(function(el, k){ decode(el, 0.26 + k * 0.04, 0.3); });
      revealWordmark();
    }
    function introFinish(){
      if (introDone) return;
      introDone = true; introAt = sceneT; revealWordmark(); document.documentElement.classList.remove('booting');
      window.removeEventListener('wheel', lockWheel); window.removeEventListener('keydown', lockKeys);   /* 이제부터 스크롤은 브라우저가 알아서 (JS 를 기다리지 않는다) */
      if (pendingHash !== null) { var ph = pendingHash; pendingHash = null; setTimeout(function(){ goTo(IX[ph]); }, 450); }   /* #c3 같은 주소로 들어와도 인트로를 본 뒤에 그 챕터로 */
    }
    /* 인트로가 끝나기 전에는 휠·키보드·터치로 넘어갈 수 없다 */
    var lockWheel = function(e){ if (!introDone && e.cancelable) e.preventDefault(); }, lockKeys = function(e){ if (!introDone && [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'End', 'Home'].indexOf(e.key) >= 0) e.preventDefault(); };
    window.addEventListener('wheel', lockWheel, { passive: false });
    window.addEventListener('keydown', lockKeys);
    /* 시작: 로딩 로고가 다 차면 (index.html 의 __boot) 그때부터 입장 시계가 돈다 — 3D 씬은 이미 위에서 만들어 두었다 (셰이더 준비가 로딩 안에 들어간다) */
    function begin(){
      start = performance.now();
      measureWord();
      if (STATIC) setFormation(active, false, true); else setFormation(0, true);   /* 검수 화면(?static=1)은 입장 없이 다 자리 잡은 모습으로 */
      if (S3D && scLand) INTRO_T = scLand;                                    /* 3D: 모래가 대부분 내려앉을 때 제목·헤더가 올라온다 */   /* 1.3초: 제목·헤더가 올라오기 시작 (바깥 로고 픽셀이 닿는 1.6초와 겹쳐 1.9초에 모두 끝난다) */
      var B = window.__boot, fz = frameFor(0), u = fz.s * Math.min(W, H) * 1.45 / 72;
      if (B && !STATIC) B.to = { x: fz.cx - 1.0 * u, y: fz.cy + 0.52 * u, w: 33.1 * u };   /* 로딩 테두리(원본 AI 심볼)가 옮겨 갈 자리 = 첫 화면 로고 — 화면에서 픽셀 로고와 가장 많이 겹치는 위치·크기를 실측해 맞춤 */
      /* 첫 입장 (사용자 10-26): 로딩 화면이 원본 로고 테두리를 그려 놓고 기다리는 동안 픽셀은 숨겨 두고, 누르면 누른 자리에서 퍼지는 원을 따라
         칸이 톡톡 나타난 뒤(index.html 이 같은 빠르기로 테두리를 지운다) 가운데부터 입체로 솟는다. 테두리 입장이 아니면 바로 솟는다 (사용자 10-12) */
      var CASC = 0.016, edge = !STATIC && !!(B && B.edge && S3D && !B.shown);
      if (edge) { S3D.hide(); B.casc = u / CASC; }
      var shown = function(){
        var now = (performance.now() - start) / 1000, mx = 0;
        introMotion();
        if (edge) {
          var cx = B.click ? (B.click.x - fz.cx) / u : 0, cy = B.click ? (B.click.y - fz.cy) / u : 0, dl = new Float32Array(N), md = 1;
          for (var k = 0; k < N; k++) { dl[k] = Math.sqrt((boxes[k].gx - cx) * (boxes[k].gx - cx) + (boxes[k].gy - cy) * (boxes[k].gy - cy)); if (dl[k] > md) md = dl[k]; }
          CASC = 0.46 / md; B.casc = u / CASC;                                          /* 누른 자리에서 가장 먼 칸까지 0.5초 (사용자 10-26: 촤라락을 조금 더 길게) — 테두리를 지우는 원도 같은 빠르기 */
          for (k = 0; k < N && !reduce; k++) { dl[k] = dl[k] * CASC + Math.random() * 0.04; if (dl[k] > mx) mx = dl[k]; }
          S3D.cascade(now, dl);
        }
        extT = reduce ? -1e9 : now + (edge ? mx + 0.3 : 0.05);
        if (edge && !reduce) setTimeout(introFinish, (mx + 0.15) * 1000); else introFinish();
      };
      if (introReduce) { if (B && B.reveal) B.reveal(shown); else shown(); } else setTimeout(introFinish, 3000 * IK);   /* 탭이 가려져 프레임이 멈춰도 3초 뒤엔 풀린다 */
      requestAnimationFrame(render);
    }
    if (window.__boot) window.__boot.done(begin); else begin();

    /* ── 모션 (anime.js 4.5): 제목은 줄마다 마스크 안에서 밀려 올라오고, 목록의 선은 왼쪽에서 그어지고, 나머지 글은 조용히 자리를 잡는다.
       아래로 갈 땐 아래에서, 되돌아갈 땐 위에서 들어온다. 떠나는 챕터는 0.24초 만에 사라진다.
       anime.js 를 못 불러오면(차단·오프라인) 예전 CSS 전환이 그대로 쓰인다 ── */
    var AM = function(){ var A = STATIC ? null : window.anime; if (A) { document.documentElement.classList.add('am'); A.engine.speed = 1 / PACE; } return A; };   /* .am: CSS 전환을 끄고 anime.js 가 맡는다 */
    function all(root, sel){ return Array.prototype.slice.call(root.querySelectorAll(sel)); }
    function ordOf(el){ var r = el.closest('.reveal') || el; return parseFloat(r.style.getPropertyValue('--i')) || 0; }
    function motionExit(i){
      var A = AM(), sec = chapters[i]; if (!A || !sec) return;
      var r = all(sec, '.reveal'); if (!r.length) return;
      A.utils.remove(r); A.animate(r, { opacity: 0, duration: 160, ease: 'out(2)' });
      all(sec, '.kicker').forEach(function(el){ if (el.dataset.t) el.textContent = el.dataset.t; });   /* 뒤섞이던 도중에 떠나도 글자는 원래대로 */
    }
    function motionEnter(i, dir){
      var A = AM(), sec = chapters[i]; if (!A || !sec || i === 0) return;
      var R = all(sec, '.reveal'), lines = all(sec, '.reveal .ln > span'), rules = all(sec, '.set, .set li, .tools .col'), media = all(sec, '.card .media'), thumbs = all(sec, '.card .media canvas, .card .media img, .card .media video');
      var holders = R.filter(function(el){ return el.querySelector('.ln') || el.matches('.set, .tools, .set li, .card'); });
      var fades = R.filter(function(el){ return holders.indexOf(el) < 0; });
      holders.forEach(function(el){
        var kids = el.matches('.set') ? all(el, 'li > *') : el.matches('.tools') ? all(el, '.col > *') : el.matches('.set li') ? Array.prototype.slice.call(el.children) : el.matches('.card') ? all(el, ':scope > :not(.media)') : all(el, '.btn');
        fades = fades.concat(kids.filter(function(k){ return !k.querySelector('.ln'); }));   /* 줄로 쪼갠 제목은 줄 애니메이션이 맡는다 */
      });
      A.utils.remove(R.concat(lines, rules, media, thumbs, fades));
      if (reduce) {                                                                     /* 동작 줄이기: 움직임 없이 짧은 페이드만 */
        A.utils.set(lines.concat(fades), { y: 0 }); A.utils.set(rules, { '--rule': 1 }); A.utils.set(media, { clipPath: 'inset(0% 0% 0% 0%)' });
        A.utils.set(R, { opacity: 0 }); A.animate(R, { opacity: 1, duration: 280, delay: A.stagger(40) }); return;
      }
      var at = function(el, extra){ return ordOf(el) * 55 + (extra || 0); };   /* 스크롤에 붙어 오도록 (전 40+80·순서) */
      A.utils.set(holders, { opacity: 1, y: 0 });
      /* 제목 줄: 마스크 안에서 0.8초, 줄마다 0.07초 간격 */
      lines.forEach(function(el){
        var k = Array.prototype.indexOf.call(el.parentNode.parentNode.children, el.parentNode);
        A.utils.set(el, { y: dir > 0 ? '108%' : '-108%' });
        A.animate(el, { y: '0%', duration: 800, ease: 'out(4)', delay: at(el, 70 * k) });
      });
      /* 선: 왼쪽에서 오른쪽으로 그어진다 */
      rules.forEach(function(el){
        var k = (el.matches('.tools .col') || (el.matches('.set li') && !el.classList.contains('reveal'))) ? Array.prototype.indexOf.call(el.parentNode.children, el) + 1 : 0;
        A.utils.set(el, { '--rule': 0 });
        A.animate(el, { '--rule': 1, duration: 650, ease: 'out(3)', delay: at(el, 55 * k) });
      });
      /* 작품 이미지: 가려진 판이 걷히듯 열리고, 안쪽은 살짝 당겨졌다 풀린다 */
      media.forEach(function(el){
        A.utils.set(el, { clipPath: dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' });
        A.animate(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 800, ease: 'out(4)', delay: at(el) });
      });
      thumbs.forEach(function(el){ A.utils.set(el, { scale: 1.14 }); A.animate(el, { scale: 1, duration: 1100, ease: 'out(3)', delay: at(el) }); });
      /* 나머지 글: 제목보다 조금 늦게, 짧은 거리만 */
      fades.forEach(function(el){
        var li = el.closest('.set li'), k = li && !li.classList.contains('reveal') ? Array.prototype.indexOf.call(li.parentNode.children, li) : 0;
        A.utils.set(el, { opacity: 0, y: 10 * dir });
        A.animate(el, { opacity: 1, y: 0, duration: 600, ease: 'out(3)', delay: at(el, 80 + 45 * k) });
      });
      /* 라벨: 고정폭 글자가 잠깐 뒤섞였다가 제자리 (코드를 재료로 쓰는 전공이라는 표시) */
      all(sec, '.kicker').forEach(function(el){ el.dataset.t = el.dataset.t || el.textContent; A.animate(el, { innerHTML: A.scrambleText({ text: el.dataset.t, chars: 'uppercase' }), delay: at(el) }); });
    }
    var wmShown = false;
    function revealWordmark(){
      if (wmShown) return; wmShown = true;
      var A = AM(), M = STATIC || reduce ? null : window.motion; chapters[0].classList.add('is-ready');
      if (M) {                                                                        /* 제목: 줄마다 칸 단위로 왼쪽부터 드러나며(계단) 글자가 깨졌다 맞춰진다 */
        var ml = all(chapters[0], '.wordmark .ln > span');
        ml.forEach(function(el, k){ decode(el, 0.12 + k * 0.12, k ? 0.62 : 0.45); });
        M.animate(ml, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: 0.5, ease: STEP(12), delay: M.stagger(0.12, { startDelay: 0.1 }) })
          .then(function(){ ml.forEach(function(el){ el.style.clipPath = ''; }); chapters[0].classList.add('wm-done'); });
        return;
      }
      if (!A || introReduce) return;
      var wl = all(chapters[0], '.wordmark .ln > span');
      A.utils.set(wl, { y: '140%' });                                               /* 가림 영역(.ln 아래 여백)보다 확실히 아래에서 출발 — Safari 에서 글자 윗부분이 제목 밑에 줄처럼 보였다 */
      A.animate(wl, { y: '0%', duration: Math.round(500 * IK / PACE), ease: 'out(4)', delay: A.stagger(Math.round(50 * IK / PACE)),
        onComplete: function(){ wl.forEach(function(el){ el.style.transform = ''; }); chapters[0].classList.add('wm-done'); } });   /* 다 올라오면 가림막을 풀어 그 자리를 다시 그린다 (남은 조각 지우기) */   /* 실제 0.5초·0.05초 간격 (엔진 속도가 1/PACE) — 인트로 1.9초 안에 */
    }
    /* 헤더 메뉴 밑줄: 현재 챕터 메뉴 밑으로 스프링처럼 옮겨 간다 (00 에서는 숨김) */
    var navInd = document.querySelector('.nav-ind');
    function moveInd(i, instant){
      if (!navInd || !navInd.parentNode.offsetParent) return;
      var a = Array.prototype.filter.call(document.querySelectorAll('.site-nav a[data-ch]'), linkOn)[0], A = AM(), hidden = parseFloat(getComputedStyle(navInd).opacity) < 0.05;
      if (!A) { navInd.style.opacity = a ? 1 : 0; if (a) { navInd.style.transform = 'translateX(' + a.offsetLeft + 'px)'; navInd.style.width = a.offsetWidth + 'px'; } return; }
      A.utils.remove(navInd);
      if (a && (instant || reduce || hidden)) A.utils.set(navInd, { x: a.offsetLeft, width: a.offsetWidth });   /* 숨어 있다가 나타날 땐 제자리에서 */
      if (instant || reduce) { A.utils.set(navInd, { opacity: a ? 1 : 0 }); return; }
      A.animate(navInd, a ? { x: a.offsetLeft, width: a.offsetWidth, opacity: { to: 1, duration: 260, ease: 'out(2)' }, ease: A.spring({ bounce: 0.18, duration: 560 }) } : { opacity: 0, duration: 200, ease: 'out(2)' });
    }

    /* ── 챕터 활성화: 뷰포트 중심선이 들어 있는 챕터 ── */
    var body = document.body, links = document.querySelectorAll('[data-ch]'), seenEnd = false;
    /* 메뉴 강조: 01 은 '전공소개'(첫 화면)와 '교육과정'(① 단계부터)을 나눠 켠다 — 번호 줄(00–04)은 챕터만 본다 */
    function linkOn(a){ return IX[a.getAttribute('data-ch')] === active; }
    function syncLinks(){
      links.forEach(function(a){ var on = linkOn(a); a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); if (on && a.parentNode && a.parentNode.classList.contains('subnav')) { var pn = a.parentNode; pn.scrollTo({ left: a.offsetLeft - pn.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' }); } });
    }
    var rail = document.querySelector('.progress'), railSub = document.querySelectorAll('.rail-sub a');
    function railOn(){                                                               /* 01 세부 인덱스: 01 에 있을 때만 펼치고, 보고 있는 단계를 켠다 */
      if (!rail) return;
      rail.classList.toggle('sub-open', active === I1);
      railSub.forEach(function(a){ a.classList.toggle('on', active === I1 && +a.getAttribute('data-k') === c1step); });
    }
    function activate(i){
      if (i === active && chapters[i].classList.contains('is-active')) return;
      var prev = active;
      active = i;
      if (i === chapters.length - 1) seenEnd = true; else if (i > prev || i === 0) seenEnd = false;   /* 끝까지 봤는지 */
      chapters.forEach(function(s, k){ s.classList.toggle('is-active', k === i); if (PAGED) s.inert = k !== i; });
      syncLinks(); railOn();
      body.classList.toggle('cs-inverse', chapters[i].getAttribute('data-mode') === 'ink');
      document.documentElement.setAttribute('data-at', chapters[i].id);
      setFormation(i, false);
      if (prev !== i) motionExit(prev);
      motionEnter(i, i >= prev ? 1 : -1);
      moveInd(i);
    }
    body.classList.add('cs-inverse'); document.documentElement.classList.remove('cs-inverse');
    chapters[0].classList.add('is-active');
    var TOUCH = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
    var PAGED = TOUCH && !ONLY;
    var ticking = false;
    function pick(){
      ticking = false;
      if (ONLY || PAGED) return;
      var mid = window.scrollY + VH() * 0.5, idx = 0;
      for (var k = 0; k < chapters.length; k++) { if (mid >= chapters[k].offsetTop) idx = k; }
      activate(idx);
    }
    window.addEventListener('scroll', function(){ if (!ticking) { ticking = true; requestAnimationFrame(pick); } }, { passive: true });

    /* ── 스크롤 단계: 01 전공소개 — 한 화면 스크롤마다 글 패널 하나, 조형물은 그 단계의 상태로 (로고 플레이 12-28: 하나의 조형물, 네 가지 상태).
       재료(픽셀 판) → ① 빛: 어두운 무대, 빛 띠가 조형물과 바닥을 훑는다 → ② 형태: 종이 위의 선 그림이 입체로 솟는다 → ③ 반응: 커서를 따라 물결친다 → ④ 작품: 무대에 놓인 조형물 (빛과 반응을 함께).
       ink = 그 단계만 검은 무대 (챕터의 data-mode 를 단계마다 바꾼다 — 글 색 · 바탕 · 머리줄이 따라 바뀐다). 새 패널의 글은 한 줄씩 짧게 들어온다 (anime.js) ── */
    var C1 = CHAPTERS[I1], c1El = chapters[I1], c1step = -1;
    var C1_STEPS = [C1,
      { form: 'logo', yaw: -0.2,  pitch: -0.05, sway: 0.03, live: 0,   sMax: 1.0, sMin: 0.2, fit: 0.98, wall: -5.5, floor: 1, gobo: 1, ink: 1 },
      { form: 'logo', yaw: -0.33, pitch: -0.3,  sway: 0.04, live: 0,   sMax: 1.0, sMin: 0.2, fit: 0.9,  wall: 0, wire: 1 },
      { form: 'logo', yaw: 0,     pitch: -0.04, sway: 0,    live: 0,   sMax: 1.0, sMin: 0.2, fit: 0.9,  wall: -3.2, react: 1 },
      { form: 'logo', yaw: 0.14,  pitch: -0.06, sway: 0.05, live: 0,   sMax: 1.0, sMin: 0.2, fit: 0.98, wall: -5.5, floor: 1, gobo: 0.35, react: 0.6, ink: 1 }];
    function stepper(i, looks, onStep){
      var el = chapters[i], ps = el.querySelectorAll('.panel'), ds = el.querySelectorAll('.dots li'), n = ps.length, cur = -1;
      function set(k){
        if (k === cur) return;
        var A = cur >= 0 && !reduce && !paging ? AM() : null, dir = k > cur ? 1 : -1; cur = k; el.setAttribute('data-step', k);
        Array.prototype.forEach.call(ps, function(p, j){ p.classList.toggle('on', j === k); p.inert = j !== k; });
        Array.prototype.forEach.call(ds, function(d, j){ d.classList.toggle('on', j === k); });
        if (A && active === i) { var kids = Array.prototype.slice.call(ps[k].children); A.utils.remove(kids); A.utils.set(kids, { opacity: 0, y: 14 * dir }); A.animate(kids, { opacity: 1, y: 0, duration: 520, ease: 'out(3)', delay: A.stagger(45, { start: 60 }) }); }
        if (onStep) onStep(k);
        if (looks) { CHAPTERS[i] = looks[k]; if (active === i && introDone) setFormation(i, false); }
      }
      function pickS(){
        var p = PAGED ? el.scrollTop / Math.max(1, el.clientHeight) : (window.scrollY - el.offsetTop) / VH();
        set(Math.max(0, Math.min(n - 1, Math.round(p))));
      }
      set(0);
      window.addEventListener('scroll', pickS, { passive: true });
      el.addEventListener('scroll', pickS, { passive: true });                       /* 터치: 단계 챕터는 안에서 스크롤 */
      el.querySelectorAll('[data-go]').forEach(function(btn){ btn.addEventListener('click', function(){
        var k = +btn.getAttribute('data-go'), how = reduce ? 'auto' : 'smooth';
        if (PAGED) el.scrollTo({ top: k * el.clientHeight, behavior: how }); else window.scrollTo({ top: el.offsetTop + k * VH(), behavior: how });
      }); });
    }
    stepper(I1, C1_STEPS, function(k){
      c1step = k; railOn();
      c1El.setAttribute('data-mode', C1_STEPS[k].ink ? 'ink' : 'paper');
      if (active === I1) body.classList.toggle('cs-inverse', !!C1_STEPS[k].ink);
    });
    /* ── 터치 기기: 스와이프를 감지하는 순간 다음/이전 챕터로 부드럽게 이동 (한 번에 한 챕터) ── */
    var paging = false, mainEl = document.querySelector('main');
    function goTo(i){
      i = Math.max(0, Math.min(chapters.length - 1, i));
      if (!introDone || paging || i === active) return;
      paging = true;
      if (PAGED) {
        chapters[active].scrollTop = 0;
        if (i < active && !seenEnd && chapters[i].classList.contains('steps')) chapters[i].scrollTop = chapters[i].scrollHeight;   /* 거꾸로 들어가면 본 마지막 단계부터 */
        mainEl.style.transform = 'translateY(' + (-i * 100) + '%)';
        activate(i);
        setTimeout(function(){ paging = false; }, reduce ? 20 : 640);
        return;
      }
      glide(chapters[i].offsetTop, Math.min(950, 520 + 90 * Math.abs(i - active)));
    }
    /* 메뉴·번호 줄: 그 챕터의 처음으로 ('교육과정'[data-sub] 은 01 의 ① 단계로) — 이미 그 챕터 안이어도 처음(또는 그 단계)으로 */
    function goStep(i, k){
      if (!introDone) return;
      var sec = chapters[i];
      if (PAGED) {
        var go = function(){ sec.scrollTo({ top: k * sec.clientHeight, behavior: reduce ? 'auto' : 'smooth' }); };
        if (i !== active) { goTo(i); if (k) setTimeout(go, reduce ? 30 : 660); } else go();
        return;
      }
      if (!paging) glide(sec.offsetTop + k * VH(), Math.min(950, 520 + 90 * Math.abs(i - active)));
    }
    document.querySelectorAll('a[href^="#"]').forEach(function(a){ a.addEventListener('click', function(e){
      var n = IX[a.getAttribute('href').slice(1)];
      if (n !== undefined && chapters[n]) { e.preventDefault(); goStep(n, a.hasAttribute('data-k') ? +a.getAttribute('data-k') : a.hasAttribute('data-sub') ? 1 : 0); }
    }); });
    /* 데스크톱: 창 스크롤을 부드럽게 to 까지 — 굴리자마자 움직이고 천천히 멈춘다 (out 4차). 스크롤 자리는 render() 가 프레임마다 옮긴다 (유리판 자리 읽기와 같은 박자) */
    var gld = null;
    function glide(to, ms){
      paging = true; document.documentElement.style.scrollSnapType = 'none';         /* 가는 동안 브라우저 스냅이 끌어당기지 않게 */
      gld = { from: window.scrollY, to: to, t0: performance.now(), ms: reduce ? 1 : ms * PACE };
    }
    function glideStep(now){
      var p = Math.min(1, Math.max(0, (now - gld.t0) / gld.ms)), e = 1 - Math.pow(1 - p, 4);
      window.scrollTo(0, gld.from + (gld.to - gld.from) * e);
      if (p >= 1) { var to = gld.to; gld = null; window.scrollTo(0, to); document.documentElement.style.scrollSnapType = ''; paging = false; pick(); }
    }
    if (PAGED) {
      document.documentElement.classList.add('touch-paging');
      window.scrollTo(0, 0);
      window.addEventListener('resize', function(){ mainEl.style.transform = 'translateY(' + (-active * 100) + '%)'; });
      var ty = null, tx = null, tSkip = false, tFired = false, tAxis = '';
      document.addEventListener('touchstart', function(e){
        var t = e.touches[0]; ty = t.clientY; tx = t.clientX; tFired = false; tAxis = '';
        var el = e.target && e.target.nodeType === 1 ? e.target : (e.target ? e.target.parentElement : null);
        tSkip = !!(el && el.closest && el.closest('input, textarea, select'));   /* 카드 줄(.cards)도 세로로 밀면 넘어간다 (사용자 10-12: 폰 03 에서 안 내려갔다 — 화면 대부분이 카드였다) */
      }, { passive: true });
      document.addEventListener('touchmove', function(e){
        if (ty === null || tSkip) return;
        if (!introDone) { if (e.cancelable) e.preventDefault(); return; }
        var t = e.touches[0], dy = t.clientY - ty, dx = t.clientX - tx;
        if (!tAxis && Math.max(Math.abs(dx), Math.abs(dy)) > 8) tAxis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
        if (tAxis === 'x') return;                                                 /* 가로 제스처(카드 넘기기)는 끝까지 그대로 둔다 */
        var sec = chapters[active], steps = sec.classList.contains('steps');
        if (steps && e.cancelable) e.preventDefault();                              /* 단계 챕터는 브라우저 스크롤 없이 (첫 움직임부터 막아야 스크롤이 시작되지 않는다) */
        if (!tAxis) return;
        if (dy < 0 && active !== chapters.length - 1) seenEnd = false;
        if (steps) {                                                                /* 단계 챕터: 스와이프 한 번에 한 단계 (사용자 10-12: 폰에서 안 내려간다 — 브라우저 스크롤+스냅은 짧게 밀면 제자리로 튕겼다) */
          if (tFired || Math.abs(dy) <= 24) return;
          tFired = true;
          var sh = sec.clientHeight, sk = Math.round(sec.scrollTop / sh), sn = sec.querySelectorAll('.panel').length;
          var to = dy < 0 ? sk + 1 : seenEnd ? (sk > 0 ? 0 : -1) : sk - 1;          /* 끝(04)까지 본 뒤 거꾸로는 그 챕터 처음으로 */
          if (to < 0 || to >= sn) goTo(active + (dy < 0 ? 1 : -1)); else sec.scrollTo({ top: to * sh, behavior: reduce ? 'auto' : 'smooth' });
          return;
        }
        if (!tFired && sec.scrollHeight > sec.clientHeight + 2) {                  /* 화면보다 긴 챕터: 안에서 먼저 스크롤, 끝에 닿으면 페이징 */
          var atTop = sec.scrollTop <= 0, atBottom = sec.scrollTop + sec.clientHeight >= sec.scrollHeight - 2;
          if ((dy < 0 && !atBottom) || (dy > 0 && !atTop)) return;
        }
        if (e.cancelable) e.preventDefault();
        if (!tFired && Math.abs(dy) > 24) { tFired = true; goTo(active + (dy < 0 ? 1 : -1)); }
      }, { passive: false });
      var tEnd = function(){ ty = null; tx = null; tFired = false; tSkip = false; tAxis = ''; };
      document.addEventListener('touchend', tEnd, { passive: true });
      document.addEventListener('touchcancel', tEnd, { passive: true });
      if (STATIC) window.__paging = { goTo: goTo };
    }
    /* ── 데스크톱 휠: 한 번 굴리면 한 화면 (사용자 10-26: 불친절 — 브라우저 스냅은 화면 반 넘게 굴리지 않으면 제자리로 튕겼다. 마우스 한 칸·트랙패드 살짝도 넘어가게).
       한 번 굴림(트랙패드 관성 포함)에 한 번만 — 0.2초 쉬었거나 방향을 바꿨거나, 관성 중에 다시 세게 밀면 다음 것.
       끝(04)까지 본 뒤 거꾸로는 단계를 되짚지 않고 챕터 단위로 (사용자 10-12): 챕터 중간이면 그 챕터 처음, 처음이면 앞 챕터 처음 ── */
    if (!PAGED && !ONLY) {
      var wq = { last: 0, fired: 0, dir: 0, acc: 0, prev: 0, armed: true };
      var stops = function(){                                                      /* 멈출 자리: 챕터마다 한 화면씩 (01 은 단계 수만큼) */
        var T = [], vh = VH();
        chapters.forEach(function(c){ var t = c.offsetTop, e = t + c.offsetHeight - vh; for (var y = t; y < e + vh - 4; y += vh) T.push(Math.min(y, e)); });
        return T;
      };
      window.addEventListener('wheel', function(e){
        if (!introDone || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        e.preventDefault();
        var now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? VH() : 1), ad = Math.abs(d), dir = d > 0 ? 1 : -1;
        if (now - wq.last > 200 || dir !== wq.dir) { wq.acc = 0; wq.armed = true; wq.dir = dir; }
        else if (!wq.armed && ((now - wq.fired > 900 && ad >= 40) || (now - wq.fired > 450 && ad > 14 && ad > wq.prev * 1.6))) wq.armed = true;   /* 관성은 줄어들기만 한다 — 다시 커지면 손가락으로 또 민 것 */
        wq.last = now; wq.prev = ad; wq.acc += ad;
        if (!wq.armed || (wq.acc < 12 && Math.abs(e.wheelDeltaY || 0) < 120)) return;   /* 트랙패드 살짝 스친 건 무시, 마우스 한 칸(120)은 바로 */
        wq.armed = false;
        if (page(dir)) wq.fired = now;
      }, { passive: false });
      window.addEventListener('keydown', function(e){                               /* 화살표·PageUp/Down·스페이스도 휠과 똑같이 한 화면씩 */
        var k = e.key, dir = k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey) ? 1 : k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey) ? -1 : 0;
        if (!dir || !introDone || e.altKey || e.metaKey || e.ctrlKey || (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) || (k === ' ' && e.target.closest && e.target.closest('button, a'))) return;
        e.preventDefault(); page(dir);
      });
    }
    function page(dir){
      if (paging) return false;
      if (dir > 0 && active !== chapters.length - 1) seenEnd = false;
      var y = window.scrollY, to = null, T = stops(), k;
      if (dir > 0) { for (k = 0; k < T.length; k++) if (T[k] > y + 4) { to = T[k]; break; } }
      else if (seenEnd) { var top = chapters[active].offsetTop; to = y > top + 4 ? top : chapters[Math.max(0, active - 1)].offsetTop; }
      else { for (k = T.length - 1; k >= 0; k--) if (T[k] < y - 4) { to = T[k]; break; } }
      if (to === null || Math.abs(to - y) < 2) return false;
      glide(to, 700); return true;
    }
    window.addEventListener('resize', function(){ resize(); measureWord(); setFormation(active, false, true); pick(); moveInd(active, true); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ resize(); measureWord(); if (active !== 0) setFormation(active, false, true); });
    if (S3D && document.fonts && document.fonts.load) Promise.all([document.fonts.load('600 100px Geist'), document.fonts.load('500 20px "Geist Mono"')]).then(function(){ WORD.ok = false; measureWord(); }, function(){});   /* 바닥 글자는 글꼴이 준비되면 다시 그린다 */
    enterHook = function(){ if (active === I3) motionEnter(I3, 1); };
    pick();
    if (/[?&]debug=1/.test(location.search)) window.__play = { boxes: boxes, isDone: function(){ return introDone; }, frameFor: frameFor, g: g, CH: CHAPTERS, bb: projectBBox, WH: function(){ return [W, H, HDR()]; } };   /* 검수용 */
    if (STATIC) { window.__scene = { g: g, boxes: boxes, frameFor: frameFor, state: function(){ return { active: active, W: W, H: H, SHELL: SHELL, g: g }; }, glass: function(){ return { n: GST.n, rect: Array.prototype.slice.call(GST.rect, 0, GST.n * 4).map(Math.round), par: Array.prototype.slice.call(GST.par, 0, GST.n * 4), par2: Array.prototype.slice.call(GST.par2, 0, GST.n * 4) }; }, word: WORD }; var hq = location.search.match(/[?&]hover=(\d+),(\d+)/); if (hq) { ptr.x = +hq[1]; ptr.y = +hq[2]; ptr.m = ptr.qa = true; ptr.out = false; }   /* 검수용: 첫 화면에서 커서를 올린 모습 */ setTimeout(function(){ resize(); measureWord(); if (ONLY) { activate(IX[ONLY] || 0); var sq = (location.search.match(/[?&]step=(\d)/) || [])[1]; if (sq) window.scrollTo(0, chapters[active].offsetTop + (+sq) * VH()); } else { pick(); } setFormation(active, false, true); render(performance.now()); }, 400); }
  }

  /* ── 작품 카드 미디어: 잉크 위 뉴트럴 픽셀 필드 (이미지 자리표시) ── */
  function drawThumb(cv){
    if (!cv || cv.__drawn) return;
    cv.__drawn = true;
    var seed = parseInt(cv.getAttribute('data-seed'), 10) || 1;
    var rnd = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var Wc = 320, Hc = 180; cv.width = Wc * 2; cv.height = Hc * 2;
    var g2 = cv.getContext('2d'); if (!g2) return;
    g2.scale(2, 2);
    g2.fillStyle = '#000'; g2.fillRect(0, 0, Wc, Hc);
    var cols = 20, rows = 11, cw = Wc / cols, chh = Hc / rows;
    var ccx = 6 + rnd() * 8, ccy = 3 + rnd() * 5, rr = 3.5 + rnd() * 3, stripes = 2 + Math.floor(rnd() * 4), ang = rnd() * Math.PI;
    var pal = ['rgba(243,243,243,0.25)', 'rgba(243,243,243,0.45)', 'rgba(243,243,243,0.70)', 'rgba(243,243,243,1)'];
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var dx = c + 0.5 - ccx, dy = r + 0.5 - ccy, d = Math.sqrt(dx*dx + dy*dy);
      var band = Math.sin((dx * Math.cos(ang) + dy * Math.sin(ang)) * stripes * 0.9 + d * 0.5);
      var on = d < rr ? band > -0.35 : (d < rr + 3 && band > 0.55 && rnd() > 0.35);
      if (!on) continue;
      var shade = Math.max(0, Math.min(3, Math.floor((1 - d / (rr + 3)) * 3 + rnd() * 1.2)));
      g2.fillStyle = pal[shade]; g2.fillRect(c * cw + 0.5, r * chh + 0.5, cw - 1, chh - 1);
    }
  }
  document.querySelectorAll('canvas.thumb').forEach(drawThumb);

  /* ── 04 챕터 학생 작품: 승인·공개된 작품만 (Supabase). 하나도 없으면 카드 자리에 빈 상태 문구 — 가짜 작품으로 채우지 않는다 ── */
  function loadFeaturedWorks(){
    var cardsContainer = document.querySelector('.chapter.works .cards');
    if (!cardsContainer) return;
    var emptyEl = document.querySelector('.chapter.works .works-empty');
    var C = window.SITE_CONFIG || {};

    function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function showEmpty(){
      cardsContainer.innerHTML = '';
      cardsContainer.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      if (enterHook) enterHook();
    }
    function applyWorks(list){
      if (!list || !list.length) { showEmpty(); return; }
      var items = list.slice(0, 3);
      cardsContainer.hidden = false;
      if (emptyEl) emptyEl.hidden = true;
      cardsContainer.innerHTML = items.map(function(w, idx){
        var category = (w.category || w.meta || 'Artwork').toUpperCase();
        var catYear = category + (w.year ? ' · ' + w.year : '');
        var title = w.title || '(제목 없음)';
        var student = (w.student || '').replace(/\s*[·•,]\s*/g, ' · ');   /* 이름 사이: 'A·B' → 'A · B' (붙어 보였다) */
        var href = w.slug ? 'portfolio.html#/work/' + encodeURIComponent(w.slug) : 'portfolio.html#/works';
        var mediaHtml = w.image ? '<img src="' + esc(w.image) + '" alt="' + esc(title) + '" loading="lazy">'
          : w.video ? '<video src="' + esc(w.video) + '" muted loop autoplay playsinline></video>'
          : '<canvas class="thumb" data-seed="' + (w.seed || ((idx + 1) * 7 + 3)) + '" aria-hidden="true"></canvas>';
        return '<a class="card reveal" style="--i:' + (idx + 2) + '" href="' + href + '">' +
          '<div class="media">' + mediaHtml + '</div>' +
          '<span class="cs-caption">' + esc(catYear) + '</span>' +
          '<span class="title">' + esc(title) + '</span>' +
          '<span class="cs-caption">' + esc(student) + '</span>' +
          '</a>';
      }).join('');
      cardsContainer.querySelectorAll('canvas.thumb').forEach(drawThumb);
      if (enterHook) enterHook();
    }

    if (!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && typeof fetch === 'function')) {
      /* 백엔드 연결 전 미리보기: 이 브라우저에 저장한 승인 작품만 */
      try { applyWorks(JSON.parse(localStorage.getItem('pf-works') || '[]').filter(function(r){ return r.published && r.status === 'approved'; })); } catch(e){ showEmpty(); }
      return;
    }
    /* 포트폴리오 페이지가 남긴 지난번 응답이 있으면 먼저 그린다 (같은 조건: 승인·공개 작품) */
    try { var cached = JSON.parse(localStorage.getItem('pf-cache') || 'null'); if (cached && cached.w && cached.w.length) applyWorks(cached.w); } catch(e){}
    var base = C.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/';
    var h = { apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY };
    fetch(base + 'works?select=*&published=eq.true&status=eq.approved&order=sort.asc,created_at.desc&limit=3', { headers: h })
      .then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function(data){ applyWorks(Array.isArray(data) ? data : []); })
      .catch(function(err){
        console.warn('Featured works fetch failed:', err);
        if (!cardsContainer.children.length) showEmpty();
      });
  }

  loadFeaturedWorks();

  /* 한글이 든 라벨·버튼·캡션에 .ko — 본문 서체 · 좁은 자간 (home.css). 언어를 바꾸거나 작품 카드처럼 글이 새로 그려지면 다음 프레임에 다시 (10-26 글꼴 정리) */
  var KO_SEL = '.cs-label,.cs-caption,.site-nav a,.subnav a,.btn,.tag', HG = /[가-힣]/, koQ = 0;
  function tagKo(){ koQ = 0; document.querySelectorAll(KO_SEL).forEach(function(el){ el.classList.toggle('ko', HG.test(el.textContent)); }); }
  tagKo();
  new MutationObserver(function(){ if (!koQ) koQ = requestAnimationFrame(tagKo); }).observe(document.body, { subtree: true, childList: true, characterData: true });
})();
