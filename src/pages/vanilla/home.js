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
  /* 픽셀 판이 휘어 미디어 월이 된다: 판의 x 를 원호 위로 옮긴다 (k 0 평평 – 1 = 양 끝이 63°씩 관객 쪽으로). z 는 옛 좌표(음수 = 객석 쪽), 벽의 깊이 가운데가 0 근처에 오게 */
  function arcAt(x, k){ var A = 1.1 * k, R = SCOLS * SPITCH / 2 / Math.max(A, 1e-3), a = x / R, z0 = R * (1 - Math.cos(A)) * 0.42; return { x: R * Math.sin(a), z: z0 - R * (1 - Math.cos(a)), a: a, R: R, zc: R - z0 }; }
  /* 챕터별 회전·동작 설정 (리뉴얼 12-25 · 로고 플레이 12-28). 위치와 크기는 frameFor() 가 그 챕터의 [data-logo] 상자를 재서 맞춘다.
     floor 무대 바닥(빛 웅덩이 · 비친 상) · word 바닥 글자 · turn 옆으로 돌아선 각(정면 ±20° 제한과 따로 더한다) · alpha 글 뒤로 물러난 세기 · ma 폰에서의 세기.
     spin 제자리에서 돌린 각 · fy 바닥까지의 거리(칸, 기본 20).
     로고 플레이의 상태 (01 의 단계마다 하나 — 아래 C1_STEPS): code 코드가 큐브로, 알갱이로 풀려 로고가 된다 · sheet 픽셀 판 · bend 판이 휘어 관객을 감싸는 정도 · media 영상 · land 선 그림이 솟아 된 땅 · tiles 커서를 바라보는 조각 · fest 디지털아트페스티벌: 로고가 전시실 벽에 걸리고, 물러나면 로고 모양의 전시장이 된다.
     02 부터: grow 학년마다 알갱이가 흘러와 로고가 자란다 · none 로고 없이 글만 (교수진) · cast 로고가 깊은 상자가 되고, 그 속에 진로마다의 세계가 산다 · seed 마지막 픽셀 하나 */
  var LOOK = {
    c0: { form: 'logo',  yaw: 0,    pitch: -0.08, sway: 0,    live: 1,   sMax: 1.0,  sMin: 0.2,  fit: 0.92, wall: -5.5, head: 1, floor: 1, word: 1 },   /* sway 0: 첫 챕터는 카메라가 전혀 돌지 않는다 (인트로 끝에 흔들림이 시작되는 게 회전처럼 보였다) */
    c1: { form: 'logo',  yaw: -0.32, pitch: -0.1, sway: 0.03, live: 0,  sMax: 1.05, sMin: 0.2,  fit: 0.9,  wall: -1.05, code: 1 },   /* 전공소개 첫 화면: 이 장면을 실제로 돌리는 코드가 한 글자씩 찍히고, 그 글자의 픽셀이 큐브로 일어나 알갱이로 풀렸다가 로고로 모인다 — 코드가 곧 재료 */
    cu: { form: 'logo',  yaw: 0,    pitch: -0.06, sway: 0.04, live: 0.6, sMax: 1.0,  sMin: 0.2,  fit: 0.94, wall: -5.5, head: 1, floor: 1, turn: 0.5, ma: 0.34, grow: 1 },   /* 커리큘럼: 조형물이 왼쪽으로 물러나 옆으로 돌아선다 (시안 B). 학년마다 알갱이가 바닥을 흘러와 로고가 아래부터 불꽃처럼 자라고, 3학년에 완성된다 */
    c2: { form: 'logo',  yaw: 0,    pitch: 0,     sway: 0,    live: 0,   sMax: 2.0,  sMin: 0.2,  fit: 1,    wall: -4.95, ma: 0.24, cast: 1 },   /* 진로: 화면 오른쪽에 크게 다가선 로고 — 화면 밖으로 잘려 나간다. 정면으로 서야 로고의 칸이 상자의 뚜껑과 꼭 겹친다 (아래 castRun) */
    c3: { form: 'logo',  yaw: 0.1,  pitch: -0.1,  sway: 0.15, live: 0.4, sMax: 1.0,  sMin: 0.18, fit: 0.92, wall: -5.5, head: 1, floor: 0.7, alpha: 0.26, ma: 0.2 },   /* Students: 무대 뒤편 — 조형물은 작품 뒤로 어둑하게 */
    fa: { form: 'logo',  yaw: 0,    pitch: 0,     sway: 0,    live: 0,   sMax: 1.0,  sMin: 0.18, fit: 1,    wall: -5.5, alpha: 0, none: 1 },   /* 교수진: 로고 없이 글만 (사용자 2027-01-01: "로고플레이 빼고 담백하게") */
    c4: { form: 'logo',  yaw: 0,    pitch: -0.05, sway: 0.18, live: 0.6, sMax: 1.0,  sMin: 0.18, fit: 0.9,  wall: -5.5, seed: 1 }   /* 입학: "당신으로부터." 의 마침표가 떨어져 나와 로고의 마지막 빈칸을 채우고, 거기서부터 물결이 번진다 */
  };
  var CHAPTERS = chapters.map(function(el){ return LOOK[el.id] || LOOK.c3; });
  var VW = function(){ return document.documentElement.clientWidth || window.innerWidth; };
  var VH = function(){ return document.documentElement.clientHeight || window.innerHeight; };
  /* 그리는 도중엔 레이아웃을 읽지 않는다: 배치는 CSS 와 같은 기준(base.css 머리말의 '폰' 과 '낮은 창' — 글자까지 꼭 같아야 한다)을 matchMedia 로, 헤더 높이는 창 크기가 바뀔 때만 (resize 에서 비움) */
  var mqMob = window.matchMedia('(max-width:799px) and (min-height:481px), (max-width:519px)'), mqLow = window.matchMedia('(min-width:520px) and (max-height:480px)'), hdrC = 0;
  var MOBILE = function(){ return mqMob.matches; }, TABS = function(){ return mqMob.matches || mqLow.matches; };   /* TABS: 학년 · 진로가 탭이 되고 교수진의 상세가 화면을 채우는 배치 (폰과 낮은 창) */
  var enterHook = null;                                                           /* 작품 카드가 늦게 도착했을 때 04 챕터의 입장 모션을 다시 (아래 loadFeaturedWorks 가 부른다) */
  var HDR = function(){ return hdrC || (hdrC = (document.querySelector('.site-header') || {}).offsetHeight || 64); };

  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d'), shownOp = '';
    /* 3D 씬 (three.js, src/lib/homeScene.js): 로고 칸마다 픽셀 큐브 여러 개 + 실제 조명·부드러운 그림자. 2D 캔버스는 쓰지 않는다 (숨김).
       WebGL2 가 안 되면(또는 ?flat2d=1) 예전 2D 큐브 렌더러가 그대로 돈다 */
    var canvas3d = document.getElementById('scene3d'), S3D = null, scLand = 0, LV = [0, 0, 1];
    var TAB = { get: function(k){ try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function(k, v){ try { sessionStorage.setItem(k, v); } catch (e) {} } };   /* 이 탭에서만 기억하는 것: home-at 보던 화면 · home-again 입장 없이 다시 열기 · home-lost 3D 가 끊긴 때 · home-flat 3D 없이 */
    if (canvas3d && window.__createHomeScene && !/[?&]flat2d=1/.test(location.search) && !TAB.get('home-flat')) {
      try { S3D = window.__createHomeScene({ canvas: canvas3d, cells: boxes.map(function(b){ return { gx: b.gx, gy: b.gy, h: b.h }; }), small: mqMob.matches || window.matchMedia('(pointer: coarse)').matches }); }
      catch (e) { console.warn('3D scene unavailable — 2D fallback', e); S3D = null; }
      /* 기기가 그래픽 자원을 거둬 가면 (폰에서 다른 앱을 오래 쓰다 돌아왔을 때 등) 칸들의 자리까지 사라져 로고가 점 하나로 남는다 → 다시 볼 때 보던 화면 그대로 새로 연다. 1분 안에 또 끊기면 기기가 버거운 것이니 3D 없이 */
      if (S3D && !STATIC) canvas3d.addEventListener('webglcontextlost', function(){
        var again = function(){
          if (document.hidden || !canvas3d.isConnected) return;
          document.removeEventListener('visibilitychange', again);
          if (Date.now() - (+TAB.get('home-lost') || 0) < 6e4) TAB.set('home-flat', '1');
          TAB.set('home-lost', Date.now()); if (introDone) TAB.set('home-again', '1');
          location.reload();
        };
        document.addEventListener('visibilitychange', again); setTimeout(again, 200);
      });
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
    var govCap = 3, PX_BUDGET = 8.3e6, cost = 0, fIv = [], fI = 0, cad = 16.7, fLast = 0, epN = 0, epLate = 0, ups = 0;
    function naturalDPR(){ return Math.min(window.devicePixelRatio || 1, S3D && S3D.tier < 2 ? 2 : 3, Math.sqrt(PX_BUDGET / (W * H))); }   /* 폰·약한 기기: 2D 캔버스(선·글씨)는 2배면 충분 — 3배 화면에서도 차이가 거의 없고 칠할 화소는 절반 아래 */
    function resize(){
      hdrC = 0; lastDraw = 0; blank = false;                                                     /* 캔버스를 새로 만들면 비워지니 다음 프레임은 건너뛰지 않고 그린다 */
      var sc = canvas.parentNode.getBoundingClientRect();
      W = Math.max(1, Math.round(sc.width || VW())); H = Math.max(1, Math.round(sc.height || VH()));
      DPR = Math.min(govCap, naturalDPR());
      var cw = Math.round(W * DPR), ch = Math.round(H * DPR);
      if (!S3D && (canvas.width !== cw || canvas.height !== ch)) { canvas.width = cw; canvas.height = ch; }   /* 3D 가 그릴 땐 숨겨 둔 2D 캔버스를 키우지 않는다 */
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      if (S3D) S3D.resize(W, H, Math.min(DPR, S3D.res[0], Math.sqrt(S3D.res[1] / (W * H))));   /* 3D 해상도: 기기 등급별 상한 (homeScene.js 의 res) */
      var sh = document.querySelector('.chapter .shell');
      if (sh) { var cs = getComputedStyle(sh); SHELL = sh.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0); }
      if (!sh || SHELL < 200) SHELL = W;
    }
    /* 프레임 감시: 절전 모드·임베드 화면처럼 초당 30장으로 묶인 건 느린 게 아니다 (전에는 이걸 과부하로 읽어 해상도를 1.25배까지 영영 낮췄다).
       화면의 박자(cad) = 최근 15장 간격 중 셋째로 짧은 것 — 절전 모드가 도중에 켜져도 0.5초면 따라간다.
       늦은 프레임 = 박자(최소 60Hz 한 칸)의 1.6배, 또는 박자와 상관없이 40ms(25장) 를 넘는 것 가운데, 정말 우리가 그리느라 늦은 것만: 직전 장을 계산하는 데 10ms 넘게 썼거나 그래픽 칩이 아직 그리고 있을 때.
       (브라우저가 창을 뒤로 보내거나 다른 앱 안에 띄워 박자를 늦추면 8 · 33 · 8 · 33ms 로 오는데, 이걸 과부하로 읽어 좋은 맥에서도 절반 해상도까지 내려가 로고가 뭉개져 보였다 — 사용자 12-29 "해상도가 너무 깨져")
       매 장 그리는 구간(전환·인트로·흐름·놀이)이 끝날 때나 120장마다 한 번 판단한다: 1/4 넘게 늦었으면 한 단계(×0.75) 낮추고,
       거의 안 늦었으면 한 단계 되돌린다 (되돌리기는 세 번까지). 긴 인트로는 20장 중 절반 넘게 늦으면 바로 낮춘다 */
    function setCap(v){ govCap = Math.max(1, Math.min(3, v)); resize(); }
    function watchFrames(now, full){
      var dt = now - fLast; fLast = now;
      if (epN && (!full || epN >= 120)) {
        if (epN >= 20) { if (epLate * 4 > epN && DPR > 1.01) setCap(DPR * 0.75); else if (epLate * 4 > epN && S3D && !S3D.isLite()) S3D.lite(); else if (epLate * 20 < epN && ups < 3 && DPR < naturalDPR() - 0.01) { ups++; setCap(DPR / 0.75); } }
        epN = epLate = 0;
      }
      var late = dt > Math.min(40, Math.max(16.7, cad) * 1.6) && (cost > 10 || !S3D || S3D.pending());
      if (!(dt > 0 && dt < (late ? 2000 : 250)) || now - start < 800) return;          /* 0.25초 넘게 빈 것은 창이 가려졌던 것 — 정말 그리느라 그만큼 걸린 때만 센다 */
      if (fIv.length < 15) fIv.push(dt); else { fIv[fI] = dt; fI = (fI + 1) % 15; }
      var a1 = 1e9, a2 = 1e9, a3 = 1e9; for (var k = 0; k < fIv.length; k++) { var v = fIv[k]; if (v < a1) { a3 = a2; a2 = a1; a1 = v; } else if (v < a2) { a3 = a2; a2 = v; } else if (v < a3) a3 = v; }
      if (fIv.length >= 5) cad = a3;
      if (!full) return;
      epN++; if (late) epLate++;
      if (!introDone && epN >= 20 && epLate * 2 > epN && DPR > 1.01) { setCap(DPR * 0.75); epN = epLate = 0; }
    }
    resize();                                                                   /* 창 크기 변경은 아래 한 곳에서 (resize + 배치 다시) */

    /* 포메이션을 주어진 회전·크기로 투영했을 때의 화면상 경계 상자 (중심 0,0 기준 px) */
    function projectBBox(c, sc){
      var yaw = c.yaw + (c.turn || 0), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cz = Math.cos(c.spin || 0), sz = Math.sin(c.spin || 0);
      var F = Math.min(W, H) * 1.45, D = 72, fn = FORM[c.form];
      var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
      for (var k = 0; k < N; k++) {
        var t = fn(boxes[k], k); if (t.hide) continue; var bx = t.x, by = t.y, bz = t.z, ar = c.bend ? arcAt(bx, c.bend) : null;
        if (ar) { bx = ar.x; bz = ar.z; }
        for (var top = 0; top < (c.land ? 2 : 1); top++) {
          var hz = bz - top * 4.2 * (boxes[k].h - 0.5), px = (bx * cz + by * sz) * sc, py = (by * cz - bx * sz) * sc, pz = hz * sc;
          var ax = px * cy + pz * sy, az = -px * sy + pz * cy, ay = py * cp - az * sp, az2 = py * sp + az * cp;
          var s2 = F / (az2 + D), X = ax * s2, Y = ay * s2, r = HS * sc * s2 * 1.8;
          if (X - r < minx) minx = X - r; if (X + r > maxx) maxx = X + r; if (Y - r < miny) miny = Y - r; if (Y + r > maxy) maxy = Y + r;
        }
      }
      return { x0: minx, x1: maxx, y0: miny, y1: maxy };
    }
    /* 로고의 앞면이 화면에서 실제로 차지하는 상자 (칸 526개의 앞면 네 귀퉁이). 앞면은 모두 한 평면(1.35칸 앞)에 있다 — renderSC 의 FRONT */
    function faceBox(fr, c){
      var F = Math.min(W, H) * 1.45, D = 72, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (var k = 0; k < N; k++) for (var q = 0; q < 4; q++) {
        var x = (boxes[k].gx + (q & 1 ? 0.5 : -0.5)) * fr.s, y = (boxes[k].gy + (q & 2 ? 0.5 : -0.5)) * fr.s, z = -1.35 * fr.s, s2 = F / (y * sp + z * cp + D), X = fr.cx + x * s2, Y = fr.cy + (y * cp - z * sp) * s2;
        if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
      }
      return { x0: x0, x1: x1, y0: y0, y1: y1 };
    }
    /* 글 맞춤 (사용자 10-12: 기종마다 따로 맞추지 말고 화면 비율·크기에 맞춰): 단계 챕터(01·03)의 글 묶음을 남는 높이에 맞게 CSS zoom 으로 줄인다.
       폰은 위쪽 로고 자리(헤더 아래의 34%)를 먼저 떼어 두고 남는 높이에, 데스크톱은 글이 화면보다 길 때만. 폰 글은 80% 밑으로 줄이지 않고 그래도 넘치면 로고 자리를 내준다.
       로고 자리가 글 묶음 안에 있는 화면은 묶음 전체를 화면 높이에 맞춘다.
       원래 크기(zoom 1)에서 잰 높이로 정한다 — 줄인 채로 재면 줄이 길어진 만큼 단계마다 배율이 조금씩 달라졌다.
       읽는 글이 11px 보다 작아지게는 줄이지 않는다 (작은 글은 --z 로 도로 키운다, home.css). 글자를 크게 해 둔 기기에서는 그만큼 더 줄일 수 있다 */
    function fitText(sec, hd){
      var st = sec.querySelector('.stack'); if (!st) return;
      st.style.zoom = ''; st.style.removeProperty('--z');
      var low = 11.2 / (parseFloat(getComputedStyle(st).fontSize) || 14);
      var T = st.getBoundingClientRect().height, z, lb = sec.querySelector('.lbox'), own = !lb || getComputedStyle(lb).display === 'none';
      if (own) z = Math.min(1, Math.max(low, (H - hd - (MOBILE() ? 20 : 40)) / T));
      else if (MOBILE()) { var room = H - hd - 34; z = Math.min(1, Math.max((room - 0.34 * (H - hd)) / T, Math.min(low, (room - 60) / T))); }
      else z = Math.min(1, Math.max(low, (H - hd - 48) / T));
      if (z < 0.995) { st.style.zoom = z.toFixed(3); st.style.setProperty('--z', z.toFixed(3)); }
    }
    /* 로고 자리 (리뉴얼 12-25): 그 챕터의 [data-logo] 상자 — 접힌 패널 안의 것과 크기가 없는 것은 건너뛴다. data-gx · data-gy 는 상자를 그 비율만큼 넓힌다 (음수면 좁힌다).
       들어오는 중인 글(패널 · reveal)의 움직임(transform)은 빼고 잰다 = 다 들어온 뒤의 자리. 좌표는 그 챕터(단계 챕터는 붙어 있는 무대)의 왼쪽 위 기준 = 화면 좌표 */
    function drift(el, st){                                                          /* el 이 지금 제자리에서 얼마나 밀려 있나 (st 안쪽의 transform 을 모두 더한다) */
      var ox = 0, oy = 0;
      for (var p = el; p && p !== st; p = p.parentElement) { var tf = getComputedStyle(p).transform, m = tf && tf !== 'none' ? /matrix\(([^)]+)\)/.exec(tf) : null; if (m) { m = m[1].split(','); ox += parseFloat(m[4]) || 0; oy += parseFloat(m[5]) || 0; } }
      return [ox, oy];
    }
    function logoBox(sec){
      var st = sec.querySelector('.stage') || sec, sr = st.getBoundingClientRect(), els = sec.querySelectorAll('[data-logo]');
      for (var k = 0; k < els.length; k++) {
        var el = els[k], pn = el.closest('.panel'); if (pn && !pn.classList.contains('on')) continue;
        var r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue;
        var o = drift(el, st), ox = o[0], oy = o[1], gm = MOBILE() && el.hasAttribute('data-gy-m') ? 'data-gy-m' : 'data-gy';                                /* 폰 배치에서만 다른 비율 (data-gy-m) */
        var gx = (parseFloat(el.getAttribute('data-gx')) || 0) * r.width, gy = (parseFloat(el.getAttribute(gm)) || 0) * r.height;
        return { x0: r.left - sr.left - ox - gx, x1: r.right - sr.left - ox + gx, y0: r.top - sr.top - oy - gy, y1: r.bottom - sr.top - oy + gy };
      }
      return null;
    }
    function frameFor(i){
      var c = CHAPTERS[i] || CHAPTERS[0], sec = chapters[i], hd = HDR();
      if (sec.classList.contains('steps')) fitText(sec, hd);
      if (c.fest && HAL) return hallFrame(sec, Math.min(W, H) * 1.45, 72);
      if (c.none) return { s: g.s, cx: g.cx, cy: g.cy };                               /* 로고가 없는 화면: 있던 자리 그대로 */
      var box = logoBox(sec) || { x0: 0, x1: W, y0: hd, y1: H };
      var sMax = MOBILE() ? Math.min(1.4, c.sMax * 1.6) : c.sMax, fit = MOBILE() ? Math.min(1, c.fit + 0.06) : c.fit;
      var bw = Math.max(40, box.x1 - box.x0), bh = Math.max(40, box.y1 - box.y0), sc = sMax;
      for (var it = 0; it < 2; it++) { var bb = projectBBox(c, sc); var k2 = Math.min(bw * fit / (bb.x1 - bb.x0), bh * fit / (bb.y1 - bb.y0)); sc = Math.max(c.sMin, Math.min(sMax, sc * k2)); }
      var bbF = projectBBox(c, sc);
      return { s: sc, cx: (box.x0 + box.x1) / 2 - (bbF.x0 + bbF.x1) / 2, cy: (box.y0 + box.y1) / 2 - (bbF.y0 + bbF.y1) / 2 };
    }

    /* 06 입학: 문장 끝의 마침표가 찍힌 자리와 크기 (화면 좌표) — 마지막 픽셀이 여기서 떠난다 */
    var DOT = { x: 0, y: 0, d: 6 };
    function dotAt(sec){
      var ls = sec.querySelectorAll('.h2 .ln > span'), el = ls[ls.length - 1], nd = el && el.firstChild, n = nd && nd.nodeValue ? nd.nodeValue.length : 0; if (!n) return;
      var rg = document.createRange(); rg.setStart(nd, n - 1); rg.setEnd(nd, n);
      var r = rg.getBoundingClientRect(), sr = sec.getBoundingClientRect(), o = drift(el, sec);
      DOT.x = r.left + r.width / 2 - sr.left - o[0]; DOT.y = r.top + r.height * 0.747 - sr.top - o[1]; DOT.d = parseFloat(getComputedStyle(el).fontSize) * 0.13;
    }

    var f0 = frameFor(0), c0 = CHAPTERS[0];
    var g = { cx: f0.cx, cy: f0.cy, s: f0.s, yaw: c0.yaw, pitch: c0.pitch, sway: c0.sway, mode: 1, live: c0.live, alpha: 1, flat: 0, wall: c0.wall, head: c0.head || 0, floor: c0.floor || 0, word: c0.word || 0, turn: 0, spin: 0, fy: 20, sheet: 0, code: 0, bend: 0, media: 0, land: 0, tiles: 0, fest: 0, grow: 0, cast: 0, seed: 0 };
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
    var POSE = ['cx', 'cy', 's', 'yaw', 'pitch', 'sway', 'turn', 'spin', 'wall', 'head', 'code', 'grow', 'seed'];
    function setFormation(i, initial, instant){
      var c = CHAPTERS[i] || CHAPTERS[0], fr = frameFor(i), now = (performance.now() - start) / 1000, fn = FORM[c.form];
      if (c.seed) dotAt(chapters[i]);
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
      gTo = { cx: fr.cx, cy: fr.cy, s: fr.s, yaw: c.yaw, pitch: c.pitch, sway: c.sway, mode: chapters[i].getAttribute('data-mode') === 'ink' || (c.fest && S3D) ? 1 : 0, live: c.live || 0, alpha: MOBILE() && c.ma !== undefined && !chapters[i].classList.contains('tabs') ? c.ma : c.alpha === undefined ? 1 : c.alpha, flat: c.flat || 0, wall: c.wall, head: c.head || 0, floor: c.floor || 0, word: c.word || 0, turn: c.turn || 0, spin: c.spin || 0, fy: c.fy || 20, sheet: c.sheet || 0, code: c.code || 0, bend: c.bend || 0, media: c.media || 0, land: c.land || 0, tiles: c.tiles || 0, fest: c.fest || 0, grow: c.grow || 0, cast: c.cast || 0, seed: c.seed || 0 };
      /* 로고가 없는 화면(교수진)을 오갈 때는 날아다니지 않는다: 있던 자리에서 사라지고, 나타날 때는 다음 화면의 제자리에서 바로 */
      POSE.forEach(function(k){ if (c.none) gTo[k] = gFrom[k]; else if (gFrom.alpha < 0.01) gFrom[k] = gTo[k]; });
      var dyaw = gTo.yaw - gFrom.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); gFrom.yaw = gTo.yaw - dyaw;
      gT0 = now; gDur = (initial || reduce || instant) ? 0.01 : (c.none ? 0.3 : 0.8) * PACE;                     /* 카메라(위치·크기·각도): 스크롤과 함께 바로 출발 */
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
    var reaim = null, introDone = false, HOLD = 0, hovT = 0, INTRO_T = 1.55 * IK, sceneT = 0, introAt = 0, extT = 1e9;   /* extT: 첫 화면 로고가 납작한 2D 에서 입체로 솟기 시작하는 시각 (그 전엔 로딩 로고와 똑같은 2D) */
    /* ── 01 의 로고 플레이 (12-28): 단계에 들어선 때(lookT)부터 흐르는 시간으로 움직인다. 검수: ?ph=초 로 멈춘 시각을 고른다 ── */
    var lookT = -1e3, PH = (/[?&]ph=([\d.]+)/.exec(location.search) || [])[1];
    /* ③ 반응의 물결: 로고를 넉넉히 덮는 물(40×42칸)에 실제 파동을 푼다. 빛이 움직이면 뱃길처럼 물결이 갈라지고, 누르면 크게 번진다. m = 빛이 지나간 자리의 기억 (천천히 식는다) */
    var PW = 40, PL = 42, POOL = { h: new Float32Array(PW * PL), v: new Float32Array(PW * PL), m: new Float32Array(PW * PL), x: 0, y: 0, acc: 0, tap: null };
    function poolRun(dt, x, y){
      var P = POOL, h = P.h, v = P.v, m = P.m, st = 1 / 120, i, r, c, gx, gy, d, q, sp;
      P.acc = Math.min(P.acc + dt, 0.1); sp = Math.min(1, Math.sqrt((x - P.x) * (x - P.x) + (y - P.y) * (y - P.y)) / Math.max(dt, 1e-3) / 26); P.x = x; P.y = y;
      while (P.acc >= st) {
        P.acc -= st; gx = x + 20.5; gy = y + 20.5;                                   /* 로고 좌표 → 물의 칸 (칸 c 의 gx 는 c + 0.5 - 17) */
        for (r = Math.max(1, Math.floor(gy) - 4); r < Math.min(PL - 1, Math.floor(gy) + 6); r++) for (c = Math.max(1, Math.floor(gx) - 4); c < Math.min(PW - 1, Math.floor(gx) + 6); c++) {
          d = (c - gx) * (c - gx) + (r - gy) * (r - gy); i = r * PW + c; v[i] += sp * 90 * st * Math.exp(-d / 3.4); q = Math.exp(-d / 5); if (q > m[i]) m[i] = q;
        }
        if (P.tap) { for (r = 1; r < PL - 1; r++) for (c = 1; c < PW - 1; c++) { d = (c - P.tap.x - 20.5) * (c - P.tap.x - 20.5) + (r - P.tap.y - 20.5) * (r - P.tap.y - 20.5); if (d < 60) h[r * PW + c] += P.tap.k * Math.exp(-d / 7); } P.tap = null; }
        for (r = 1; r < PL - 1; r++) for (c = 1, i = r * PW + 1; c < PW - 1; c++, i++) v[i] += (430 * (h[i - 1] + h[i + 1] + h[i - PW] + h[i + PW] - 4 * h[i]) - 2.6 * h[i]) * st;
        for (i = 0; i < h.length; i++) { v[i] *= 1 - 1.5 * st; h[i] += v[i] * st; m[i] *= 1 - 0.95 * st; }
        for (r = 0; r < PL; r++) { h[r * PW] *= 0.9; h[r * PW + 1] *= 0.96; h[r * PW + PW - 1] *= 0.9; h[r * PW + PW - 2] *= 0.96; } for (c = 0; c < PW; c++) { h[c] *= 0.9; h[PW + c] *= 0.96; h[(PL - 1) * PW + c] *= 0.9; h[(PL - 2) * PW + c] *= 0.96; }   /* 가장자리에서는 되튀지 않고 빠져나간다 */
      }
    }
    /* 자유 상자 (homeScene.js 의 SWARM): 자리는 three 좌표(y 위 · z 객석 쪽), 단위는 로고 칸 */
    var SWA = S3D ? S3D.swarm : null, SWQ = { n: 0, world: 1, bevel: 0.3, mirror: 0 };
    function putW(x, y, z, sx, sy, sz, tone, glow, q){                               /* 무대 좌표 */
      var j = SWQ.n * 4; if (SWQ.n >= SWA.max) return; SWQ.n++;
      SWA.pos[j] = x; SWA.pos[j + 1] = y; SWA.pos[j + 2] = z; SWA.pos[j + 3] = tone; SWA.size[j] = sx; SWA.size[j + 1] = sy; SWA.size[j + 2] = sz; SWA.size[j + 3] = glow; SWA.rot[j] = q[0]; SWA.rot[j + 1] = q[1]; SWA.rot[j + 2] = q[2]; SWA.rot[j + 3] = q[3];
    }
    function put(x, y, z, sx, sy, sz, tone, glow){ var w = qrot(QM, x, y, z); putW(w[0], w[1], w[2], sx, sy, sz, tone, glow, QM); }   /* 조형물 좌표 — 조형물과 함께 돈다 */
    function qmul(a, b){ return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
    function qrot(q, x, y, z){ var tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); return [x + q[3] * tx + q[1] * tz - q[2] * ty, y + q[3] * ty + q[2] * tx - q[0] * tz, z + q[3] * tz + q[0] * ty - q[1] * tx]; }
    function qmodel(yaw, pitch, spin){ var a = pitch / 2, b = -yaw / 2, c = spin / 2; return qmul(qmul([Math.sin(a), 0, 0, Math.cos(a)], [0, Math.sin(b), 0, Math.cos(b)]), [0, 0, Math.sin(c), Math.cos(c)]); }   /* 조형물의 회전 (homeScene.js 의 model 과 같은 차례) */
    /* 커리큘럼: 로고가 불꽃처럼 아래에서 위로 자란다 — 칸마다 차례를 매겨(높이 + 굽이치는 결) 학년 셋으로 똑같이 나눈다. 칸마다 알갱이 여덟(데스크톱) · 넷(폰) */
    var GR = [];
    if (S3D) (function(){
      var o = boxes.map(function(b, i){ return [(17 - b.gy) + 3.2 * Math.sin(b.gx * 0.33 + 1.2) + 1.8 * Math.sin(b.gx * 0.8 + b.gy * 0.2), i]; }).sort(function(a, b){ return a[0] - b[0]; }), q = SWA.max / N;
      o.forEach(function(e, j){ var b = boxes[e[1]], u = j * 3 / N, y = Math.min(2, Math.floor(u)); b.yr = y;
        for (var k = 0; k < q; k++) GR.push({ b: b, i: e[1], y: y, d: Math.min(1, Math.max(0, (u - y) * 0.86 + 0.14 * hs(e[1] * 7.7 + k * 3.1))), ox: (k & 1 ? 0.25 : -0.25), oy: (k & 2 ? 0.25 : -0.25), z: k >> 2, a: hs(e[1] + k * 17.3) * 2 - 1, c: hs(e[1] * 3.3 + k * 5.9) * 2 - 1, w: hs(e[1] * 1.9 + k * 11.7) }); });
    })();
    /* 재료 (01 첫 화면, 12-29): 화면에 찍히는 여섯 줄은 이 장면을 실제로 돌리는 코드다 — 프레임마다 부르는 아래 play 의 속을 그대로 읽어 와(toString) 5 × 9 픽셀 글자로 새긴다. 적힌 일이 적힌 차례로 일어난다: 글자의 픽셀 px 마다
       찍히고(type) → 큐브로 일어나고(cube) → 알갱이로 풀려(particle) → 로고가 된다(logo). 줄마다 하는 일은 아래 Px.prototype 에 있다. play 를 고치면 화면의 글자도 따라 바뀐다 (GLY 에 없는 글자는 빈칸, 크기는 가장 긴 줄에 맞춘다) */
    var px, code = [];
    function play(t){
      for (px of code) {
        px.type(t);
        px.cube(t);
        px.particle(t);
        px.logo(t);
      }
    }
    /* 글자의 픽셀 하나가 큐브 하나로 일어나고, 그 큐브가 알갱이 예닐곱(폰은 서넛)으로 풀려 로고의 칸을 채운다. 알갱이는 모두 한 방향으로 CTURN 만큼 감겨 들어간다: 글자 픽셀과, 그만큼 돌아간 자리의 칸을 짝짓는다 (방사형으로 잘라 안쪽부터 바깥으로) — 줄글이 소용돌이의 결이 된다.
       CHS 글자가 찍히는 때와 커서 자리 · CFT 칸마다 알갱이가 다 앉는 때 · CFC 다 앉은 칸 · CHV 커서로 휘저은 정도 */
    var TYPE = [0.4, 0.9], RISE = [1.7, 0.4, 0.35], LOOSE = [2.5, 0.3, 0.4], FLY = [2.7, 0.6, 1.25], CODE_END = 4.7, CODE_REST = [9.5, 1.5, 1.6], CODE_T = 0, SRCH = 9;   /* [시작, 픽셀마다의 시차, 하나가 걸리는 시간](초) · 다 모인 때 · [머무는 시간, 거꾸로 푸는 빠르기, 코드로 머무는 시간] */
    var CPX = 0.36, CTURN = 2.6, CHS = [], CFT = new Float64Array(N), CFC = new Uint8Array(N), CHV = new Float32Array(N), CBX = null, GRAIN = SWA && SWA.max / N > 4 ? [0.3, 1.175] : [0.4, 2.35];
    var GLY = { a: '00e1fhf', b: 'gguhhhu', c: '00ehghe', d: '11fhhhf', e: '00ehvge', f: '68u8888', g: '00fhhhf1e', h: 'ggmphhh', i: '40c444e', j: '2062222ic', k: 'ggikoki', l: 'c44444e', m: '00qllll', n: '00mphhh', o: '00ehhhe', p: '00uhhhugg', q: '00fhhhf11', r: '00mpggg', s: '00fge1u', t: '88u8896',
      u: '00hhhjd', v: '00hhha4', w: '00hhlla', x: '00ha4ah', y: '00hhhhf1e', z: '00v248v', '(': '2488842', ')': '8422248', '{': '3448443', '}': 'o44244o', '.': '0000004', ',': '00000448', ';': '00400448' };   /* 픽셀 한 줄 = 32진수 한 글자. 위 일곱 줄 + 아래로 내려오는 두 줄 */
    function Px(x, y, k, ink, up, go){ this.x = x; this.y = y; this.k = k; this.ink = ink; this.up = up; this.go = go; this.a = Math.atan2(y, x); this.r = Math.sqrt(x * x + y * y); this.gr = []; }   /* 자리 · 찍히는 차례 · 먹의 짙기 · 일어나는 때 · 풀리는 때 · 알갱이 */
    if (S3D) (function(){
      var rows = play.toString().split('\n').slice(1, -1), ind = (rows[0] || '').search(/\S/), per = SWA.max / N, LP = 16, S = 48, PI2 = Math.PI * 2, byA = function(a, b){ return a.a - b.a; }, byR = function(a, b){ return a.r - b.r; }, W = 0, H = (rows.length - 1) * LP + 7, tt = 0, ps = [], rc, rp, cs, s;
      function at(w){ for (var r = 0; r < rows.length; r++) if (rows[r].indexOf('.' + w + '(') > 0) return r; return 0; }   /* 그 일이 적힌 줄 */
      rows = rows.map(function(l){ l = l.slice(ind); W = Math.max(W, l.length * 6 - 1); return l; }); CPX = Math.min(36 / W, 32 / H); rc = at('cube'); rp = at('particle');
      rows.forEach(function(l, r){
        for (var c = 0, x, y, m, X, Y; c < l.length; c++) {
          if (!(m = GLY[l[c]])) continue; tt++; CHS.push([tt, (c * 6 + 8.5 - W / 2) * CPX, (H / 2 - r * LP - 4) * CPX]);
          for (y = 0; y < m.length; y++) for (x = 0; x < 5; x++) if (parseInt(m[y], 32) >> (4 - x) & 1) {
            X = (c * 6 + x + 0.5 - W / 2) * CPX; Y = (H / 2 - r * LP - y - 0.5) * CPX;
            ps.push(new Px(X, Y, tt, /[a-z]/.test(l[c]) && l.substr(c - 1, 3) !== '(t)' ? -0.93 : -0.55, RISE[0] + RISE[1] * (0.25 * Math.abs(r - rc) + 0.25 * (X / CPX / W + 0.5)), LOOSE[0] + LOOSE[1] * (0.25 * Math.abs(r - rp) + 0.25 * (X / CPX / W + 0.5))));
          }
        }
        tt += 1.5;                                                                    /* 줄을 바꾸는 사이 */
      });
      if (!tt) return;
      CHS.t = tt; code = ps; ps = ps.slice().sort(byA);
      cs = boxes.map(function(b, i){ var a = Math.atan2(-b.gy, b.gx) + CTURN; return { i: i, a: a > Math.PI ? a - PI2 : a, r: Math.sqrt(b.gx * b.gx + b.gy * b.gy) }; }).sort(byA);
      for (s = 0; s < S; s++) (function(A, B){
        for (var J = B.length * per, k = 0, p, i, q, b, x, y, a; k < J; k++) {
          p = A[Math.floor(k * A.length / J)]; i = B[Math.floor(k / per)].i; q = k % per; b = boxes[i]; x = b.gx + (q & 1 ? 0.25 : -0.25); y = -b.gy + (q & 2 ? 0.25 : -0.25);
          a = Math.atan2(y, x) - p.a + CTURN; a -= PI2 * Math.round(a / PI2);          /* 짝지은 자리로 가장 가깝게 도는 각 — 거기에 다 같이 도는 각을 더한다 */
          q = { i: i, da: a - CTURN, dr: Math.sqrt(x * x + y * y) - p.r, oz: per > 4 ? (q >> 2 ? -0.4125 : 0.7625) : 0.175, f: hs(i + q * 17.3) * PI2, t0: FLY[0] + FLY[1] * p.r / 22 + hs(i * 1.9 + q * 11.7) * 0.06, dur: FLY[2] * (0.93 + 0.14 * hs(i * 3.3 + q * 5.9)), u: 0, x: 0, y: 0, z: 0, s: 0 };
          p.gr.push(q); CFT[i] = Math.max(CFT[i], q.t0 + q.dur);
        }
      })(ps.slice(Math.round(s * ps.length / S), Math.round((s + 1) * ps.length / S)).sort(byR), cs.slice(Math.round(s * N / S), Math.round((s + 1) * N / S)).sort(byR));
    })();
    var FLOW1 = 1.7, FLOW2 = 1.75, YT = [0, 0, 0], CF = new Uint8Array(N);                       /* 알갱이가 출발하는 데 걸리는 시간 · 하나가 흘러와 앉기까지 · 학년마다 흐른 시간(초) · 다 채워진 칸 (알갱이 대신 로고의 칸을 그린다) */
    /* 글과 조형물을 잇는다: 학년 · 진로에 커서를 올리면(폰은 누르면) 조형물이 그 상태를 보여 주고, 저절로 넘어갈 때는 지금 것에 .on 이 붙는다 (home.css). pointerenter 가 아니라 pointermove: 화면이 넘어가며 멈춘 커서 밑을 스쳐 가는 항목에 반응하지 않게 */
    /* 폰에서는 두 목록이 탭이 된다 (.tabs, home.css): 조형물이 위쪽 무대를 쓰고, 지금 것(.now)의 내용만 그 아래에 보인다. 손으로 누른 것은 이 화면을 떠날 때까지 붙잡아 둔다 — 읽는 동안 글이 저절로 바뀌지 않게 (전에는 학년은 12초, 진로는 6초 뒤에 다음으로 넘어갔다) */
    var PICK = { cu: -1, c2: -1, t: 0 }, LISTS = { cu: [], c2: [] }, HEADS = { cu: [], c2: [] }, CAST = { now: -1, i: 0, s: 0, pick: -1, to: -1, at: 0 };
    ['cu', 'c2'].forEach(function(id){ var sec = document.getElementById(id); LISTS[id] = sec ? Array.prototype.slice.call(sec.querySelectorAll('.yr, .jobs li')) : [];
      if (sec && S3D) { sec.classList.add('tabs'); LISTS[id][0].classList.add('now'); if (id === 'c2') sec.style.setProperty('--span', S3D.castSpan + 's'); }
      LISTS[id].forEach(function(el, k){
        var hd = el.querySelector('.yr-h, .jk'), take = function(t){ PICK.t = t; PICK[id] = k; el.parentNode.classList.add('pick'); }; HEADS[id].push(hd);
        ['pointermove', 'pointerdown'].forEach(function(ev){ el.addEventListener(ev, function(e){ take(e.pointerType === 'mouse' && !TABS() ? 0 : performance.now()); }); });   /* PICK.t: 눌러서 고른 때 (0 = 커서를 올려 둔 것) */
        el.addEventListener('pointerleave', function(e){ if (e.pointerType === 'mouse' && !TABS()) unpick(id); });
        if (hd) hd.addEventListener('keydown', function(e){ if (TABS() && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); take(performance.now()); } });
        if (hd) hd.addEventListener('click', function(){ if (TABS()) take(performance.now()); });     /* 화면 읽기의 두 번 두드리기는 click 만 보낸다 */
      }); });
    function tabRoles(){ ['cu', 'c2'].forEach(function(id){ HEADS[id].forEach(function(h, k){ if (!h) return; if (S3D && TABS()) { h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-pressed', LISTS[id][k].classList.contains('now')); } else ['role', 'tabindex', 'aria-pressed'].forEach(function(a){ h.removeAttribute(a); }); }); }); }   /* 탭일 때만 단추 노릇을 한다 (넓은 화면에서는 모두 펼쳐져 있다) */
    tabRoles();
    /* 05 교수진: 처음에는 이름 목록뿐. 이름을 누르면 목록이 왼쪽으로 좁아지고 그 자리에 상세(담당 과목 · 이력 · 학력 · 작품)가 놓인다. 폰은 목록이 물러나고 상세가 화면을 채운다. 닫기 · Esc · 같은 이름을 한 번 더 · 다른 화면으로 넘어가면 닫힌다 (on 열린 분, -1 = 없음) */
    var FAC = { on: -1 }, FSEC = document.getElementById('fa'), FBTN = FSEC ? Array.prototype.slice.call(FSEC.querySelectorAll('.fac button')) : [], FCARD = FSEC ? Array.prototype.slice.call(FSEC.querySelectorAll('.pf')) : [], FSCR = FSEC && FSEC.querySelector('.pfs');
    function facOpen(k){
      if (k === FAC.on) return;
      var was = FAC.on; FAC.on = k; FSEC.classList.toggle('open', k >= 0);
      FBTN.forEach(function(b, j){ b.setAttribute('aria-expanded', j === k ? 'true' : 'false'); });
      FCARD.forEach(function(c, j){ c.classList.toggle('on', j === k); c.inert = j !== k; });
      if (k >= 0 && FSCR) { FSCR.scrollTop = 0; facFit(); }
      var A = reduce ? null : AM(); if (!A || k < 0) return;
      var ln = all(FCARD[k], '.pf-h > *, .pf-f, .pf-d > div'); A.utils.remove(ln); A.utils.set(ln, { opacity: 0, y: was < 0 ? 12 : 0 });   /* 처음 열 때는 아래에서 살짝 떠오르고, 다른 분으로 바꿀 때는 글만 바뀐다 */
      A.animate(ln, { opacity: 1, y: 0, duration: was < 0 ? 560 : 280, ease: 'out(3)', delay: A.stagger(was < 0 ? 50 : 14, { start: was >= 0 ? 20 : TABS() ? 90 : 260 }) });   /* 데스크톱에서 처음 열 때는 목록이 좁아지며 자리를 비운 다음에 */
    }
    if (FSEC) {
      FBTN.forEach(function(b, k){
        b.addEventListener('click', function(){ facOpen(FAC.on === k ? -1 : k); if (FAC.on >= 0 && TABS()) { var x = FCARD[k].querySelector('.pf-x'); if (x) x.focus({ preventScroll: true }); } });
      });
      FSEC.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('.pf-x')) facClose(); });
      window.addEventListener('keydown', function(e){ if (e.key === 'Escape' && FAC.on >= 0) facClose(); });
      FSCR.addEventListener('scroll', facMore, { passive: true }); window.addEventListener('resize', facFit);
    }
    function facFit(){                                                                /* 데스크톱: 상세는 이름 줄 아래로 화면 끝까지 쓴다. 아홉 분 모두 들어갈 만큼 넉넉하면 조금 내려, 이름은 화면 제목과 · 분야는 소개 글과 · 첫 줄은 목록의 첫 줄과 나란히 놓는다 */
      if (!FSCR || FAC.on < 0) return;
      var w = FSCR.parentNode, st = w.parentNode, c = FCARD[FAC.on], m = 0, q = 0;
      w.style.setProperty('--dn', TABS() ? '0px' : Math.max(0, Math.round(FSEC.getBoundingClientRect().bottom - st.getBoundingClientRect().bottom - 14)) + 'px'); w.style.setProperty('--push', '0px');
      if (!TABS()) { FCARD.forEach(function(e){ m = Math.max(m, e.scrollHeight); }); q = FSEC.querySelector('.fac').getBoundingClientRect().top - FSCR.getBoundingClientRect().top - (c.querySelector('.pf-d').offsetTop - c.offsetTop); if (q > 0 && m + q <= FSCR.clientHeight) w.style.setProperty('--push', q.toFixed(2) + 'px'); }
      facMore();
    }
    function facMore(){ if (FSCR) FSCR.classList.toggle('more', FAC.on >= 0 && FSCR.scrollHeight - FSCR.clientHeight - FSCR.scrollTop > 8); }
    function facClose(){ var k = FAC.on; if (k < 0) return; facOpen(-1); if (FBTN[k]) FBTN[k].focus({ preventScroll: true }); }
    function unpick(id){ PICK[id] = -1; if (LISTS[id].length) LISTS[id][0].parentNode.classList.remove('pick'); }
    function mark(id, a, b){ LISTS[id].forEach(function(el, k){ var v = k >= a && k <= b, w = k === Math.max(0, b); if (el.classList.contains('on') !== v) el.classList.toggle('on', v); if (el.classList.contains('now') !== w) { el.classList.toggle('now', w); if (HEADS[id][k] && HEADS[id][k].hasAttribute('role')) HEADS[id][k].setAttribute('aria-pressed', w); } }); }
    /* 픽셀 하나 (01 ③ 에서는 관객, 06 에서는 당신): 자리는 로고 윤곽의 왼쪽 끝 모서리 — 이 하나가 채워져야 윤곽이 완성된다 (넓은 면 가운데에 두면 눈처럼 보였다). PZ = ③ 에서 로고 앞에 떠 있는 거리(칸) */
    var PZ = 8.5, PIX = (function(){ var b0 = 0; boxes.forEach(function(b, i){ var c = boxes[b0]; if (b.gx < c.gx || (b.gx === c.gx && b.gy < c.gy)) b0 = i; }); return b0; })();
    /* ③ 반응: 조각들이 바라보는 빛. 커서를 부드럽게 따라가고, 커서가 없으면 저 혼자 천천히 둘러보다 4.4초마다 수면을 톡 두드린다. dip = 빛이 수면으로 내려온 정도 */
    var eye = { x: 0, y: 0, dip: 0, hit: -1e3, k: -1 }, FLM = 0;
    boxes.forEach(function(b){ b.pi = Math.round(b.gy + 20.5) * PW + Math.round(b.gx + 20.5); });
    function eyeRun(t, dt, pt, hold){
      if (pt && (Math.abs(pt.x) > 23 || Math.abs(pt.y) > 22)) pt = null;                 /* 커서가 조형물에서 멀면(글을 읽는 중) 없는 것으로 친다 — 조각들이 한쪽으로 바짝 누워 로고가 사라져 보인다 */
      if (hold && !pt) { eye.x = 5; eye.y = -5; return; }                                /* 움직임 줄이기 */
      var tx = pt ? pt.x : 11 * Math.sin(t * 0.62) + 2.5 * Math.sin(t * 1.31 + 1), ty = pt ? pt.y : 8.5 * Math.sin(t * 0.87 + 0.8), k = 1 - Math.exp(-dt * (pt ? 9 : 2.6)), q = t % 4.4, n = Math.floor(t / 4.4), d = 0;
      eye.x += (tx - eye.x) * k; eye.y += (ty - eye.y) * k;
      if (pt) { if (ptr.tap) { POOL.tap = { x: pt.x, y: pt.y, k: 10 }; eye.hit = t; } eye.k = n; }
      else { d = Math.exp(-(q - 3.5) * (q - 3.5) / 0.03); if (q > 3.56 && eye.k !== n) { eye.k = n; POOL.tap = { x: eye.x, y: eye.y, k: 8 }; } }
      ptr.tap = 0; eye.dip = Math.max(d, Math.exp(-(t - eye.hit) * 6));
      poolRun(dt, eye.x, eye.y);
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
    if (!S3D) document.documentElement.classList.add('no-3d');                       /* 3D 가 안 되는 기기: 조형물이 켜 주던 표시(커리큘럼의 네모)를 처음부터 켜 둔다 (home.css) */

    var PERF = /[?&]perf=1/.test(location.search), perfLog = [], lastDraw = 0, blank = false;
    if (PERF) window.__perf = perfLog;
    function render(now){
      if (!canvas.isConnected) { if (S3D) { S3D.dispose(); S3D = null; } return; }   /* 다른 페이지로 가면 멈춘다 */
      var p0 = performance.now();
      if (gld) glideStep(now);                                                       /* 화면 넘기기(스크롤)도 이 박자에서 — 글과 조형물이 한 장도 어긋나지 않게 */
      var t = (now - start) / 1000; sceneT = t;
      var busy = !!(gFrom && gTo) || !introDone || t < flightEnd;
      var liveK = introDone ? Math.min(1, (t - introAt) / 1.5) : 0;
      /* 그리는 간격: 조용할 때(첫 화면과 01 밖에서 전환·인트로가 없고 숨쉬기만)는 초당 30장, 그 밖엔 60장 안팎 — 화면 박자(cad)의 정수배로 건너뛴다.
         반 박자 여유를 둬 60·90·100·120·144Hz 어디서나 고르고, 절전 모드 30Hz 에선 매 장 그린다 (전에는 한 장 건너 한 장이라 15장이 됐다) */
      var calm = !STATIC && !busy && active !== 0 && active !== I1 && !LIVE && !gld;   /* 첫 화면 · 01 의 로고 플레이 · 조형물이 움직이는 동안(LIVE)은 60장 */
      watchFrames(now, !calm);
      var skipK = Math.max(1, Math.floor((calm ? 33.3 : 16.7) / cad + 0.1));
      if (now - lastDraw < (skipK - 0.5) * cad) { requestAnimationFrame(render); return; }
      lastDraw = now;
      if (gFrom && gTo) { var gp = Math.max(0, Math.min(1, (t - gT0) / gDur)), ge = easeOut4(gp); for (var key in gTo) g[key] = gFrom[key] + (gTo[key] - gFrom[key]) * ge; if (gp >= 1) gFrom = gTo = null; }
      if (CHAPTERS[active].none && !busy && g.alpha < 0.001 && !CST.on && !HST.on) { if (blank) { requestAnimationFrame(render); return; } blank = true; } else blank = false;   /* 로고가 없는 화면: 다 사라진 뒤에는 그리지 않고 쉰다 */
      var D = 72, F = Math.min(W, H) * 1.45, S = g.s, OX = g.cx, OY = g.cy;
      var yaw = g.yaw + Math.sin(t * 0.22) * g.sway;
      yaw = Math.max(-0.35, Math.min(0.35, yaw)) + g.turn;            /* 정면 기준 ±20° 를 넘지 않는다 · 커리큘럼(무대)에서만 옆으로 돌아선다 (turn) */
      var pitch = g.pitch + Math.sin(t * 0.17) * g.sway * 0.35;
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      /* 광원이 아주 천천히 돌고, 부드러운 빛 띠가 표면을 스친다 */
      var lx0 = -0.42 + Math.sin(t * 0.21) * 0.28, ly0 = -0.62 + Math.cos(t * 0.17) * 0.12, lz0 = -0.66; var lnorm = Math.sqrt(lx0*lx0 + ly0*ly0 + lz0*lz0); L = [lx0 / lnorm, ly0 / lnorm, lz0 / lnorm];
      /* 반투명 워터마크 챕터: 로고는 불투명하게 그리고 투명도는 캔버스 자체(CSS opacity)에 준다 — 겹침 얼룩이 없고 합성은 브라우저가 공짜로 한다.
         (전에는 오프스크린 캔버스에 그린 뒤 화면 전체를 매 프레임 다시 합성해 데스크톱에서 프레임이 떨어졌다. 그 캔버스 한 장 몫의 메모리도 뺐다) */
      var op = S3D || g.alpha >= 0.999 ? '' : g.alpha.toFixed(3); if (op !== shownOp) { shownOp = op; canvas.style.opacity = op; }   /* 3D 는 조형물 세기(fade)를 셰이더에 넘긴다 */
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
      cost = performance.now() - p0; if (PERF) { perfLog.push(+cost.toFixed(2)); if (perfLog.length > 600) perfLog.shift(); }   /* 검수용: 최근 600 프레임의 그리기 비용(ms) */
      if (!introDone && !HOLD && t > INTRO_T) introFinish();
      requestAnimationFrame(render);
    }
    /* 커서·누른 곳 (00 무대: 커서 아래 픽셀이 밀려 나온다 · 01 ③ 반응: 조각들이 커서를 바라본다) */
    var ptr = { x: -1e4, y: -1e4, t: -1e9, m: false, out: true, qa: false, tap: 0 };   /* tap: 방금 눌렀음 (다음 장면에서 한 번 쓰고 지운다) */
    window.addEventListener('pointermove', function(e){ ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); ptr.m = e.pointerType === 'mouse'; ptr.out = false; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function(){ ptr.out = true; });   /* 마우스가 창 밖으로 나가면 밀려 나온 픽셀이 돌아간다 */
    window.addEventListener('blur', function(){ ptr.out = true; });
    window.addEventListener('pointerdown', function(e){ ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); ptr.tap = 1; }, { passive: true });
    function hs(x){ x = Math.sin(x * 12.9898) * 43758.5453; return x - Math.floor(x); }
    var SFX = new Float32Array(N * 4), SVF = new Float32Array(N * 4), SCM = new Float32Array(N * 2), SVM = new Float32Array(N * 2), SZ = new Float32Array(N), SVZ = new Float32Array(N);   /* 스프링으로 따라가는 칸 값 */
    function sstep(a, b, x){ x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    var WR = [0, 60, 3, 0.35], MD = [0, 99, 1, 0], ARC = [0, 0, 0, 0], SLAB = [SCOLS * SPITCH / 2 - 0.12, SROWS * SPITCH / 2 - 0.12, -0.5, 0], PT = [0, 0, 0, 0], CR = new Float32Array(N * 4), SR = new Float32Array(N * 4), SVR = new Float32Array(N * 4);   /* 선 그림 → 땅 [–, 경계 자리(칸), 경계 폭, 기운 정도] · 영상 [흐른 시간, 로고가 켜진 높이, 칸 간격, –] · 휜 벽 [반지름, 축 z, 아래 끝, 벽의 빛이 바닥에 번지는 정도] · 판의 뒤판 · 빛나는 픽셀 · 칸 기울기와 땅 — homeScene.js */
    function unproj(x, y, yaw, pitch, F, D, S, OX, OY){                              /* 화면 좌표 → 조형물 평면(z = 0) 위의 로고 좌표 (투영의 역산) */
      var hcy = Math.cos(yaw), hsy = Math.sin(yaw), hcp = Math.cos(pitch), hsp = Math.sin(pitch), ha = (x - OX) / F, hb = (y - OY) / F;
      var h11 = hcy + ha * hsy * hcp, h12 = -ha * hsp, h21 = hsy * hsp + hb * hsy * hcp, h22 = hcp - hb * hsp, hdet = h11 * h22 - h12 * h21;
      return Math.abs(hdet) > 1e-4 ? { x: (ha * h22 - h12 * hb) * D / hdet / S, y: (h11 * hb - h21 * ha) * D / hdet / S } : null;
    }
    /* ── 장면마다의 움직임 (셋째 판, 12-28): 화면 하나에 생각 하나. 값은 모두 '들어선 뒤 흐른 시간'(lt)에서 나온다 ── */
    var LIVE = false, QM = [0, 0, 0, 1];
    var CASTQ = (/[?&]cast=([0-3])/.exec(location.search) || [])[1];   /* CASTQ 검수용: 진로 하나만 붙잡아 본다 (?cast=0..3&ph=초) */
    function stackTop(i){ return chapters[i].querySelector('.stack').getBoundingClientRect().top - chapters[i].getBoundingClientRect().top; }   /* 폰: 글이 시작하는 높이 = 조형물 무대의 아래 끝 */
    function lin(a, b, x){ return x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); }
    /* 커리큘럼: 학년의 알갱이가 바닥 어디에서 떠오르는지 — 그 학년 글 바로 아래, 무대 앞쪽 (폰은 글이 조형물 아래에 있으니 그 바로 위, 학년마다 왼쪽 · 가운데 · 오른쪽). 화면 좌표 → 바닥 좌표 (homeScene.js 의 바닥과 같은 식) */
    var CT = Math.cos(0.2), ST = Math.sin(0.2), SRC = [];
    function springs(F, D, S, OX, OY){
      var sr = chapters[IX.cu].getBoundingClientRect(), top = stackTop(IX.cu) - 16;
      SRC = LISTS.cu.map(function(el, k){
        var r = (HEADS.cu[k] || el).getBoundingClientRect(), m = MOBILE(), x = m ? W * (0.2 + 0.3 * k) : r.left - sr.left + r.width * 0.42, y = m ? top : H * 0.93;
        var v = ((y - OY) * D - F * STG.y * S) / (F * ST + (y - OY) * CT), k1 = (D - v * CT) / F;
        return { x: (x - OX) * k1 / S, w: (m ? W * 0.12 : r.width * 0.36) * k1 / S, v: v / S };
      });
    }
    /* 03 진로 — 떠 있던 로고가 그대로 깊은 상자가 된다. 그 안의 세계 넷(모양 · 빛 · 셈)은 homeCast.js 가 맡고, 여기서는 언제 무엇이 보일지만 정한다.
       조각들이 제자리에 서면 같은 자리 · 같은 색의 뚜껑이 넘겨받고, 뚜껑의 칸들이 몸통 한가운데에서부터 가라앉으며 속이 드러난다. 진로마다 하얀 모형으로 시작해, 불이 꺼지면 그 세계가 살아난다:
       기획 · 연출 — 도면의 벽이 서고, 빛 하나가 문을 지나 방마다 불을 켠다 · 그래픽 · 영상 — 하얀 도시 위로 한 줄이 지나가면 완성된 밤 장면이 된다 · 인터랙션 · 테크 — 판을 기울이면 공이 구르고, 닿은 바닥이 켜진다 (커서가 있으면 그쪽으로 기운다) · 미디어아트 — 로고 모양으로 오려 낸 판이 깊은 곳까지 겹겹이 펼쳐지고, 빛의 고리가 박자마다 깊은 곳에서 올라온다.
       떠날 때는 불이 먼저 꺼지고 바닥이 도로 차올라, 민짜 로고를 조각들에게 돌려준다. 앞면은 눈이 어디로 가든 화면의 제자리라서 로고는 늘 반듯하고, 눈이 비껴난 만큼 속의 벽이 보인다.
       on 상자가 보이는 중 · mix 아직 조각이 보이는 정도(자리를 바꾸는 잠깐 겹쳐 스민다) · open 뚜껑이 내려간 정도 · q 지금 든 진로(없으면 -1) · u 그 진로의 시계 · o 물러나기 시작한 뒤 흐른 시간(아니면 -1) · x, y 눈이 로고 가운데에서 비껴난 거리(칸) · rx, ry 기울인 판 */
    var CST = { on: false, mix: 1, open: 0, q: -1, u: 0, o: -1, x: 0, y: 0, rx: 0, ry: 0, key: '', st: { k: 1, cx: 0, cy: 0, vx: 0, vy: 0, f: 1, rx: 0, ry: 0, shade: 1, fade: 1, cubes: 0, view: [1, 1], q: -1, tau: 0, out: -1, open: 0, t: 0 } };
    var CAST0 = 0.3, SWAP = 0.15, LIDT = 0.75, SHUT = 0.42, EYES = [[-14, 16], [-16, 30], [-14, 20], [-8.5, -7.5]], STILLS = [5.2, 4.6, 4.2, 2.7];   /* 뚜껑이 넘겨받는 때 · 그때 조각이 스며 사라지는 시간 · 열리는 시간 · 닫히는 시간(초) · 진로마다 눈의 자리(왼쪽 아래에서 비스듬히 — 건물이 위로 서 보이고, 안쪽 벽이 드러난다. 미디어아트는 몸통 한가운데에서 곧장 들여다본다) · 움직임 줄이기에서 보여 줄 때 */
    function castRun(t, lt, dt, still, over, F, D, S, OX, OY, yaw, pitch){
      var C = S3D.cast, V = CST.st, inn = gTo ? !!gTo.cast : g.cast > 0.5, qa = PH !== undefined, k = F * S / (D - S * C.front), q, a, b, e, p = null;
      /* 지금 차례인 진로: 저절로 돌아가고, 커서를 올린 진로는 붙잡아 둔다. 커서를 떼면 거기서부터 다시 차례대로. 상자 쪽으로 가며 스쳐 지나간 항목에는 반응하지 않는다 (0.12초 넘게 머물러야 고른 것) */
      if (PICK.c2 !== CAST.to) { CAST.to = PICK.c2; CAST.at = t; } if (CAST.to < 0 || still || PICK.t || t - CAST.at > 0.12) CAST.pick = CAST.to;
      if (inn && active === IX.c2) {
        if (qa || lt < 0.35) { CAST.i = 0; CAST.s = 0.35; } else if (CAST.pick >= 0) { CAST.i = CAST.pick; CAST.s = lt; }
        q = CASTQ ? +CASTQ : CAST.pick >= 0 ? CAST.pick : still ? 0 : lt < 0.35 ? -1 : (CAST.i + Math.floor((lt - CAST.s) / C.span)) % 4;
        if (q !== CAST.now) { CAST.now = q; LISTS.c2[0].parentNode.classList.add('run'); mark('c2', q, q); }
      }
      if (qa || still) {                                                              /* 멈춘 한 장: 그 시각의 모습을 바로 만든다 */
        CST.on = inn && lt >= CAST0; CST.mix = 1 - lin(CAST0, CAST0 + SWAP, lt); CST.open = lin(CAST0 + 0.06, CAST0 + 0.06 + LIDT, lt); CST.q = CAST.now; CST.o = -1; a = still ? STILLS[CST.q] : CASTQ ? lt : (lt - 0.35) % C.span - C.away;
        if (CASTQ) { CST.on = CST.open = 1; CST.mix = 0; } else if (a < 0) { CST.q = lt < 0.35 + C.span ? -1 : (CST.q + 3) % 4; CST.o = a + C.away; a += C.span; }
        CST.u = a; if (CST.key !== CST.q + '/' + a) { CST.key = CST.q + '/' + a; if (CST.q >= 0) C.settle(CST.q, a); }
      } else {
        if (inn && !CST.on && lt > CAST0 && !HST.on) { CST.on = true; CST.mix = 1; CST.open = 0; CST.q = CST.o = -1; CST.x = CST.y = CST.rx = CST.ry = 0; }
        if (CST.on) { CST.mix = inn || CST.open > 0.1 ? Math.max(0, CST.mix - dt / SWAP) : Math.min(1, CST.mix + dt / SWAP); CST.open = !inn ? Math.max(0, CST.open - dt / SHUT) : CST.mix < 0.6 ? Math.min(1, CST.open + dt / LIDT) : CST.open; }
        if (CST.q >= 0 && CST.o < 0 && (!inn || CAST.now !== CST.q)) CST.o = 0;
        if (CST.o >= 0 && (CST.o += dt) > C.away) CST.q = CST.o = -1;
        if (CST.q < 0 && inn && CAST.now >= 0 && CST.open > (CAST.now === 3 ? 0.999 : 0.62)) { CST.q = CAST.now; CST.u = 0; C.start(CST.q); } else if (CST.q >= 0) CST.u += dt;
        if (!inn && CST.open <= 0 && CST.mix >= 1) CST.on = false;                                    /* 다 닫혔다: 이제부터는 조각들이 다시 로고 */
      }
      if (!CST.on) return;
      /* 눈: 진로마다 정해 둔 자리로 천천히. 커서를 움직이면 조금 따라가고, 없으면 저 혼자 느리게 떠다닌다 */
      q = CST.q >= 0 ? CST.q : Math.max(0, CAST.now); e = qa || still ? 1 : 1 - Math.exp(-dt * (inn ? 3.2 : 9)); a = over && inn ? (ptr.x / W - 0.5) * 7 : still ? 0 : 1.6 * Math.sin((qa ? lt : t) * 0.31); b = over && inn ? (ptr.y / H - 0.5) * 6 : still ? 0 : 1.2 * Math.sin((qa ? lt : t) * 0.23 + 1);
      if (q === 3 && over && inn) { b = b * 0.4; a = a * 0.4; e = 1 - sstep(0, 8, Math.max(Math.abs(ptr.x - OX) / k - 16, Math.abs(ptr.y - OY) / k - 17)); a += e * Math.max(-5, Math.min(5, ((ptr.x - OX) / k - EYES[3][0]) * 0.3)); b += e * Math.max(-5, Math.min(5, ((ptr.y - OY) / k - EYES[3][1]) * 0.3)); e = 1 - Math.exp(-dt * 3.2); }   /* 로고에 커서를 올리면 깊은 곳이 커서 쪽으로 비낀다 */
      CST.x += ((inn ? EYES[q][0] + a : 0) - CST.x) * e; CST.y += ((inn ? EYES[q][1] + b : 0) - CST.y) * e;
      if (over && inn && CST.q > 1) { e = F / k; a = CST.q === 2 ? (e + 3.5) / e : 1; p = { x: CST.x + ((ptr.x - OX) / k - CST.x) * a, y: CST.y + ((ptr.y - OY) / k - CST.y) * a }; if (Math.abs(p.x) > 17.5 || Math.abs(p.y) > 18.5) p = null; }   /* 커서가 가리키는 자리: 공이 구르는 바닥 · 겹겹의 판의 앞면 (로고 좌표, 아래로 갈수록 y 가 크다) */
      a = b = 0;
      if (CST.q === 2) {                                                              /* 판을 기울인다 */
        e = CST.o < 0 ? sstep(0.6, 1.1, CST.u) : 0; q = p ? [0.2 * Math.max(-1, Math.min(1, p.x / 13)) * e, 0.2 * Math.max(-1, Math.min(1, p.y / 13)) * e] : CST.o < 0 ? C.lean(CST.u) : [0, 0]; e = qa || still ? 1 : 1 - Math.exp(-dt * (CST.o < 0 ? 7 : 12)); CST.ry += (q[0] - CST.ry) * e; CST.rx += (q[1] - CST.rx) * e;
        if (!qa && !still && dt) C.tilt(dt, CST.ry, CST.rx, CST.u);
      } else { CST.rx *= Math.exp(-dt * 12); CST.ry *= Math.exp(-dt * 12); }
      if (CST.q === 3 && p && ptr.tap && CST.u > 1.2 && CST.o < 0) C.flash(CST.u);    /* 누르면 빛의 고리가 하나 더 올라온다 */
      ptr.tap = 0;
      V.k = k; V.cx = OX - k; V.cy = OY; V.f = F; V.vx = OX + CST.x * k; V.vy = OY + CST.y * k; V.rx = pitch + CST.rx; V.ry = -yaw + CST.ry; V.cubes = a = CST.mix; V.fade = a < 1 ? g.alpha * (1 - a) / (1 - g.alpha * a) : 0; V.shade = 1 - g.mode; V.view[0] = W; V.view[1] = H;
      V.q = CST.q; V.tau = CST.u; V.out = CST.o; V.open = CST.open; V.t = qa ? lt : still ? 6 : t % 3600;
    }

    /* 01 ④ 창작 스튜디오 — 디지털아트페스티벌의 전시장 (방과 작품은 homeHall.js). 연도도 주제도 적지 않으니 해가 바뀌어도 고칠 것이 없다.
       방금 보던 로고가 실은 전시실 한 칸의 벽에 걸린 작품이었다: 조각들이 반듯이 서며 켜지고 → 그 방에 불이 들고 → 뒤로 물러나면 옆방, 또 옆방 — 방마다 작품이 하나씩 돌아가는 방 백 개가 모여 로고 모양의 전시장이다. 그 뒤로는 작품만 움직이고, 커서를 움직이면 눈이 따라가 방 안이 비껴 보인다.
       모든 것은 이야기 시계 T 하나로 정해진다 (HT: 조각이 벽의 로고로 바뀌는 때 · 뒤로 물러나는 시간 · 폰에서는 짧게). 떠날 때는 그 시계를 빠르게 되감아 같은 방으로 걸어 들어가고, 그 방의 어둠이 다음 화면의 검은 바탕이 된다. 흰 화면에서 오갈 때는 종이에서 방이 하나씩 솟고 가라앉는다 (up. 둘 다 글자리가 있는 왼쪽부터).
       다 물러나면 글에 적힌 다섯 갈래(인스톨레이션 · 게임 …)를 하나씩 짚어 간다: 그 갈래의 방만 불이 남는다. 낱말이나 방에 커서를 올리면 그 갈래가 켜진다 (kind 지금 짚는 갈래 · kw 갈래마다의 불빛).
       on 보이는 중 · out 떠나는 중 · ink 검은 화면에서 왔다(간다) · z 물러난 정도(0 방 안 – 1 제자리) · flat 조각이 반듯이 선 정도 · dim 앞 화면의 바닥이 꺼진 정도 · done 조각 대신 벽의 로고가 보인다 · rest 제자리 */
    var HAL = S3D ? S3D.hall : null, HR = 0, HT = [0.42, 2.1, 1.75], HST = { on: false, out: false, veil: false, ink: false, T: 0, T0: 0, lt: 0, up: 1, up0: 1, z: 1, flat: 0, dim: 0, done: false, fr: null, rest: null, ex: 0, ey: 0, kind: -1, kw: [1, 1, 1, 1, 1], over: -1, hi: HAL ? new Float32Array(HAL.count) : null, far: HAL ? HAL.box.map(function(b){ return Math.sqrt((b[0] - HAL.box[HR][0]) * (b[0] - HAL.box[HR][0]) + (b[1] - HAL.box[HR][1]) * (b[1] - HAL.box[HR][1])); }) : null, st: { k: 1, cx: 0, cy: 0, vx: 0, vy: 0, f: 1, rx: 0, ry: 0, day: 1, shade: 1, t: 0, view: [1, 1], bare: false } };
    var KINDS = HAL ? Array.prototype.slice.call(document.querySelectorAll('#c1 .kinds i')) : [];
    KINDS.forEach(function(el, k){ el.addEventListener('pointerenter', function(){ HST.over = k; }); el.addEventListener('pointerleave', function(){ HST.over = -1; }); });
    function hallFrame(sec, F, D){                                                    /* 전시장의 제자리는 [data-logo] 상자에 꽉 차게. 로고의 칸은 ③ 에서 보던 그 자리 그대로 */
      var b = logoBox(sec) || { x0: W * 0.45, x1: W * 0.93, y0: H * 0.1, y1: H * 0.9 }, u = Math.min((b.x1 - b.x0) / 32, (b.y1 - b.y0) / 34), q = HST.fr; HST.rest = { k: u, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 };
      if (g && g.tiles > 0.5) q = HST.fr = { W: W, H: H, s: g.s, cx: g.cx, cy: g.cy };
      return q && q.W === W && q.H === H ? q : { s: u * 0.86 * D / F, cx: HST.rest.cx + u * 0.86, cy: HST.rest.cy };
    }
    function hallRun(t, lt, dt, still, over, F, D, S, OX, OY){
      var inn = gTo ? !!gTo.fest : g.fest > 0.5, d = HAL.dyn, R = HST.rest, V = HST.st, mb = MOBILE(), T1 = HT[0] + HT[mb ? 2 : 1], T, i, k, e, q, a, b, off = 1, dark = 1, on = -1;
      if (PH !== undefined) { HST.on = HST.ink = true; HST.out = false; HST.T0 = 0; HST.up0 = 1; }
      else if (inn && (!HST.on || HST.out)) {                                           /* 들어온다 (떠나던 길이면 그 자리에서 되돌아온다) */
        if (!HST.on) { HST.ink = !!gFrom && gFrom.mode > 0.5; HST.T = HST.ink && !still ? 0 : T1; HST.up = HST.ink || still ? 1 : 0; HST.hi.fill(0); }
        HST.on = true; HST.out = false; HST.T0 = HST.T; HST.up0 = HST.up;
      } else if (!inn && (!HST.out || lt < HST.lt)) {                                   /* 떠난다. 메뉴로 멀리 건너뛰면 사이의 화면들을 지나며 행선지가 바뀐다 → 아직 제자리면 새 행선지에 맞춰, 하던 데서부터 */
        if (!HST.out && HST.T < 0.2) HST.on = false;                                  /* 메뉴로 건너뛰며 스쳐 지나갈 뿐이다: 아직 아무것도 보이지 않았으니 없던 일로 (첫 화면에서 진로로 가면 1초 가까이 화면이 검었다) */
        if (!HST.out || HST.z > 0.9) HST.ink = gTo ? gTo.mode > 0.5 : g.mode > 0.5;
        HST.out = true; HST.T0 = Math.min(HST.T, T1); HST.up0 = HST.up;
      }
      HST.lt = lt;
      if (!HST.out) { T = still ? T1 + 9 : HST.T0 + lt; HST.up = Math.min(1, HST.up0 + lt / 1.1); }
      else if (HST.ink) { T = lt < 0.5 ? HT[0] + (HST.T0 - HT[0]) * (1 - Math.pow(lin(0, 0.5, lt), 1.3)) : HT[0] * (1 - sstep(0.5, 0.86, lt)); if (HST.T0 < HT[0]) T = Math.min(T, HST.T0); dark = 1 - sstep(0, 0.28, lt); if (gTo && !gTo.tiles) off = 1 - sstep(0.12, 0.36, lt); if (lt > 0.88) HST.on = false; }   /* 떠날 때는 다른 방과 바깥의 불이 먼저 꺼지고, 벽의 로고만 남아 다음 화면의 로고 자리로 간다 */
      else { T = HST.T0; HST.up = HST.up0 * (1 - lin(0, 0.5, lt)); if (lt > 0.52) HST.on = false; }
      HST.T = T; q = lin(HT[0], T1, T); var z = HST.z = 1 - Math.pow(1 - Math.pow(q, 1.8), 3.2);
      HST.flat = sstep(0, 0.3, T); HST.dim = sstep(0, 0.28, T); HST.done = HST.ink ? T >= HT[0] : HST.out ? lt < 0.3 : lt > 0.3; V.bare = HST.done;
      if (HST.veil) { q = document.documentElement.classList; if (T > (mb ? 1.15 : 0.62) || HST.out) q.remove('dusk'); if (z > (mb ? 0.86 : 0.48) || HST.out) q.remove('veiled'); if (z > 0.94 || HST.out) { HST.veil = false; q.add('cut'); q.remove('passing'); void document.documentElement.offsetWidth; q.remove('cut'); } }
      /* 눈: 방 안에서는 벽의 로고가 지금 로고의 칸과 꼭 겹치는 자리 → 곧장 뒤로 물러나 제자리로. 가까울 때는 한 걸음이 크므로 배율을 지수로 잇는다. 건물의 왼쪽 끝은 조금 먼저 제자리를 찾아 글자리를 비운다 */
      var f = 2.1 * Math.min(W, H), u = F * S / D, x = OX - u, y = OY, vx = x + (W / 2 - x) * 0.35, vy = y + (H / 2 - y) * 0.3, A = HAL.facing(HR, x, y, u, vx, vy, f);
      k = V.k = Math.exp(Math.log(A.k) + (Math.log(R.k) - Math.log(A.k)) * z); q = Math.max(0, (k - R.k) / (A.k - R.k)); e = R.cx - 16 * R.k; V.cx = e + (A.cx - 16 * A.k - e) * Math.pow(q, mb ? 1 : 1.35) + 16 * k; V.cy = R.cy + (A.cy - R.cy) * q;
      a = over && !HST.out; e = a ? (ptr.x / W - 0.5) * 15 : 2.8 * Math.sin((PH !== undefined ? lt : t) * 0.24); q = a ? (0.5 - ptr.y / H) * 10 : 1.7 * Math.sin((PH !== undefined ? lt : t) * 0.17 + 1);
      if (still && !a) e = q = 0; if (PH !== undefined) { HST.ex = e; HST.ey = q; } else { HST.ex += (e - HST.ex) * (1 - Math.exp(-dt * 3)); HST.ey += (q - HST.ey) * (1 - Math.exp(-dt * 3)); }
      V.vx = vx + (R.cx + R.k * (HST.ex - 6) - vx) * z; V.vy = vy + (R.cy - R.k * (HST.ey + 2) - vy) * z; V.f = f; a = sstep(0.3, 1, z); V.ry = -0.09 * a; V.rx = 0.03 * a;
      V.day = sstep(0.02, 0.30, z) * dark; V.shade = sstep(0.25, 0.75, z) * Math.min(1, HST.up * 1.4); V.t = PH !== undefined ? lt : still ? 6 : t % 3600; V.view[0] = W; V.view[1] = H;
      if (over && !HST.out && z > 0.9) on = HAL.pick(ptr.x, ptr.y);
      q = T - T1 - 0.8; e = HST.out || still || q < 0 ? -1 : HST.over >= 0 ? HST.over : on >= 0 ? HAL.kind[HAL.rooms[on][4]] : q % 17 < 12.5 ? Math.floor(q % 17 / 2.5) : -1;
      if (e !== HST.kind) { HST.kind = e; KINDS.forEach(function(el, k){ el.classList.toggle('on', k === HST.kind); }); }
      for (k = 0; k < 5; k++) { a = e < 0 || (on >= 0 && HST.over < 0) ? 1 : k === e ? 2 : 0; HST.kw[k] = PH !== undefined ? a : HST.kw[k] + (a - HST.kw[k]) * (1 - Math.exp(-dt * 4.5)); }
      for (i = 0; i < HAL.count; i++) {
        e = HST.up >= 1 ? 1 : easeOut4(lin(0, 1, HST.up * 1.7 - 0.7 * (HST.out ? 16 - HAL.box[i][0] : HAL.box[i][0] + 16) / 32)); q = HST.hi[i] += ((i === on ? 1 : 0) - HST.hi[i]) * (1 - Math.exp(-dt * 8));
        a = (i === HR ? sstep(0.26, 0.9, T) : sstep(0, 0.55, T - 0.6 - HST.far[i] * 0.016) * dark) * off * sstep(0.3, 1, e) ; b = HST.kw[HAL.kind[HAL.rooms[i][4]]]; a *= b > 1 ? 1 + 0.15 * (b - 1) : 0.42 + 0.58 * b; b = Math.max(0, b - 1); k = i * 4;
        d[k] = (e - 1) * 6.3 + Math.max(0.9 * q, 1.7 * b * b * (3 - 2 * b)); d[k + 1] = a * (1 + 0.5 * q); d[k + 2] = (i === HR ? sstep(0.2, 0.38, T) * off * e * Math.min(1, 0.42 + 0.58 * HST.kw[2]) : a) * (1 + 0.3 * q); d[k + 3] = 0.55 * q;
      }
    }

    /* 3D 한 장 그리기. 칸마다 값 — 옮긴 거리(dx·dy·dz, dz 음수 = 객석 쪽) · 영상(md) · 작아짐(shr, 음수면 커짐) · 밝기(tn) · 높이 늘이기(zs: 앞면은 두고 뒤로) · 기울기(rx·ry) · 땅(ld) — 을 정해 스프링에 태워 넘긴다.
       크기 q 인 칸의 앞면을 zf, 두께를 th 로 두려면 dz = h·q - zf, zs = th / (2h·q) - 1 (h = 칸 반두께).
       로고 플레이 (12-28 셋째 판): 같은 칸 526개로 화면마다 다른 이야기를 한다 — 장식 글씨 · 폭발 · 계기판 없이 모양과 움직임만으로 그 일이 읽히게 */
    function renderSC(t, yaw, pitch, F, D, S, OX, OY){
      var FRONT = 1.35, sdt = Math.min(0.05, Math.max(0, t - (lastFrameT || t))), spin = g.spin;   /* FRONT: 앞면이 놓이는 깊이 (칸 반두께의 평균쯤) */
      var shk = g.sheet, cdk = gTo && !gTo.code ? sstep(0.3, 1, g.code) : g.code, bnk = g.bend, mdk = g.media, ldk = g.land, tik = g.tiles, fk = g.fest, grk = g.grow, sdk = g.seed, over = introDone && (ptr.m ? !ptr.out : performance.now() - ptr.t < 2500) && (!reduce || ptr.qa), i, k, a, d, q;
      var lt = PH !== undefined ? +PH : reduce ? 1e3 : t - lookT;                      /* 이 장면에 들어선 뒤 흐른 시간 */
      var still = reduce && PH === undefined;                                          /* 움직임 줄이기: 다 이루어진 모습으로 멈춘다 */
      SWQ.n = 0; SWQ.world = 1; SWQ.bevel = 0.3; SWQ.mirror = 0;
      QM = qmodel(yaw, pitch, spin);
      var cur = over ? unproj(ptr.x, ptr.y, yaw, pitch, F, D, S, OX, OY) : null, hov = active === 0 && (ptr.qa || ptr.t > hovT) ? cur : null;   /* 커서가 가리키는 로고 칸. 입장하려고 누른 자리는 세지 않는다 (커서를 다시 움직인 다음부터) — 입장이 끝나자마자 그 둘레가 불룩해져 로고가 커지는 것처럼 보였다. 마우스는 올려 둔 동안 내내, 터치는 누른 뒤 2.5초 */
      var near = hov && Math.abs(hov.x) < 24 && Math.abs(hov.y) < 24;                    /* 첫 화면의 불길: 로고(픽셀 불꽃)를 따라 넓은 물결 하나가 아래에서 위로 천천히 타오른다 — 마루의 픽셀은 솟고 밝아진다. 커서를 올리면 잦아들고 커서를 따른다 */
      FLM += ((active === 0 && !reduce && introDone ? sstep(0.6, 2.6, t - introAt) * (near ? 0.25 : 1) : 0) - FLM) * (1 - Math.exp(-sdt * 4));
      /* 01 재료: 코드 → 큐브 → 알갱이 → 로고. 다 모인 로고는 커서가 닿은 곳만 다시 알갱이로 풀린다 */
      if (cdk > 0.002 && SWA) codeRun(cdk, lt, cur, still, sdt);
      /* 01 ③ 반응: 빛(관객)이 움직이면 물결이 갈라지고, 누르면 그 자리에서 크게 번진다 */
      if (tik > 0.01) {
        if (PH !== undefined && !POOL.ran) for (POOL.ran = 1, a = Math.max(0, lt - 6); a < lt; a += 1 / 60) eyeRun(a, 1 / 60, null); else if (PH === undefined || cur) eyeRun(t, sdt, cur, still);
      }
      /* 01 ② 세계: 처음엔 선 그림뿐 → 왼쪽부터 땅이 솟아오른다 → 그 뒤로는 오른쪽 일부가 천천히 선으로 돌아갔다 다시 솟는다 */
      if (ldk > 0.02) WR[1] = still ? 5 : lt < 3.4 ? -24 + 48 * sstep(0.25, 3.4, lt) : 24 - 19 * (0.5 - 0.5 * Math.cos(Math.max(0, lt - 6) * 0.42)); else WR[1] = 60;
      /* 01 ④ 창작 스튜디오 — 디지털아트페스티벌의 전시장. 첫 화면이 쉬는 동안 작품과 상자의 셰이더를 한 장에 하나씩 미리 준비해 둔다 (처음 들어설 때 멈칫하지 않게) */
      if (fk > 0.001 || HST.on) hallRun(t, lt, sdt, still, over, F, D, S, OX, OY); else if ((HOLD === 1 || introDone && t - introAt > 2.6) && !gTo && !CST.on && !HAL.warm()) S3D.cast.warm();
      /* 03 진로: 로고가 깊은 상자가 된다 */
      if (g.cast > 0.01 || CST.on) castRun(t, lt, sdt, still, over, F, D, S, OX, OY, yaw, pitch); else if (CAST.now !== -1) { CAST.now = -1; mark('c2', -1, -1); }
      /* 02 커리큘럼: 학년마다 알갱이가 바닥을 따라 흘러와 로고가 아래부터 자란다. 3학년에 완성되어 머물다가, 21초마다 처음부터. 학년에 커서를 올리면 그 학년까지 자란 모습 */
      LIVE = CST.on && !still;
      if (grk > 0.002 && SWA) {
        var full = FLOW1 + FLOW2 * 1.15; q = lt % 21;
        for (k = 0; k < 3; k++) {
          a = PICK.cu >= 0 ? (k <= PICK.cu ? full : 0) : still ? full : q > 19 ? 0 : Math.max(0, Math.min(full, q - 0.5 - 3.1 * k)); d = a - YT[k];
          YT[k] = still || PH !== undefined ? a : YT[k] + Math.max(-2.8 * sdt, Math.min(1.7 * sdt, d)); if (Math.abs(d) > 1e-4) LIVE = true;
        }
        if (active === IX.cu) mark('cu', 0, PICK.cu >= 0 ? PICK.cu : YT[2] > 0.5 ? 2 : YT[1] > 0.5 ? 1 : YT[0] > 0.3 ? 0 : -1);
        if (!SRC.length || active === IX.cu) springs(F, D, S, OX, OY);
        growRun(grk);
        SWQ.mirror = (MOBILE() ? 0.17 : 0.3) * grk;   /* 폰은 비친 상 위에 글이 놓여 옅게 */ SWQ.bevel = 0.22;
      } else YT[0] = YT[1] = YT[2] = 0;                                                /* 다시 들어올 때는 늘 1학년부터 */
      /* 06 입학: 문장 끝의 마침표(= 당신)가 떨어져 나와 포물선을 그리며 로고의 빈칸에 박힌다 → 거기서부터 물결이 번진다 (4.6초마다) */
      var sdp = still || (gTo && gTo.seed < 0.5) ? 1 : easeInOut(Math.max(0, Math.min(1, (lt - 0.95) / 1.65))), dot = sdk > 0.001 && sdp < 1 ? unproj(DOT.x, DOT.y, yaw, pitch, F, D, S, OX, OY) : null, rip = still ? 1e3 : lt < 2.6 ? -1e3 : ((lt - 2.6) % 4.6) * 15;
      var AR = bnk > 0.002 ? arcAt(0, bnk) : null;
      for (i = 0; i < N; i++) {
        var b = boxes[i], p = Math.max(0, Math.min(1, (t - b.t0) / b.dur)), dx = 0, dy = 0, dz = 0, tn = 0, shr = 0, zs = 0, md = 0, rx = 0, ry = 0, ld = ldk;
        if (b.from && b.to) { var e = easeOut4(p), arc = Math.sin(Math.PI * e); b.cur.x = b.from.x + (b.to.x - b.from.x) * e + b.ax * arc; b.cur.y = b.from.y + (b.to.y - b.from.y) * e + b.ay * arc; b.cur.z = b.from.z + (b.to.z - b.from.z) * e + b.az * arc; }
        /* 앞면은 한 평면으로 맞춘다: 칸 두께(가운데가 두꺼운 돔)만큼 앞면이 조금씩 어긋나 있으면, 이웃 칸 사이 단차가 1px 도 안 되는 토막 선으로 보여 면이 자글자글하다
           (실제 그래픽 카드로 확인, 12-28). 두께 차이는 뒤쪽에만 남아 가장자리는 얇고 가운데는 두껍다. 땅은 z = 0(종이) 에서 솟는다 */
        dz += (b.h - FRONT) * (1 - ld) * (1 - shk);
        if (cdk > 0.001) { shr = Math.max(shr, Math.min(1, cdk * 4) * (1 - CFC[i])); zs += (2.35 / (2 * b.h) - 1 - zs) * cdk; }   /* 01 재료: 알갱이가 다 앉은 칸부터 로고의 칸이 넘겨받는다. 두께는 종이에 닿을 만큼 */
        if (shk > 0.001) {                                                            /* 01 ① 공간: 칸 두께를 하나로 맞춘 판(앞면 0.5 · 두께 1)이 관객을 감싸듯 휘고, 그 위로 영상이 켜진다. 남는 칸은 꺼진다 */
          if (b.sl < 0) shr = Math.max(shr, shk);
          else {
            dz += (b.h - 0.5) * shk; zs += (1 / (2 * b.h) - 1) * shk; d = (b.sl % SCOLS - (SCOLS - 1) / 2) * SPITCH;
            if (AR) { q = d / AR.R; dx += AR.R * Math.sin(q) - d; dz += (AR.R - AR.zc) - AR.R * (1 - Math.cos(q)); ry = -q; }
            if (mdk > 0.001) md = mdk * sstep(0, 5, (lt - 0.2) * 30 - Math.abs(d));    /* 화면은 가운데부터 양옆으로 켜진다 */
          }
        }
        if (tik > 0.001) {                                                            /* 01 ③ 반응: 얇은 조각이 되어 저마다 빛을 바라본다. 물결의 높이만큼 솟고, 물결의 기울기만큼 더 눕고, 빛이 지나간 자리는 잠시 밝게 남는다 */
          k = b.pi; var P0 = POOL.h, wh = P0[k], vx = eye.x - b.gx, vy = b.gy - eye.y, vz; d = vx * vx + vy * vy; vz = PZ + 0.3 * Math.sqrt(d);
          ry = (Math.atan2(vx, vz) - Math.max(-0.8, Math.min(0.8, (P0[k + 1] - P0[k - 1]) * 0.55))) * tik; rx = (-Math.atan2(vy, Math.sqrt(vx * vx + vz * vz)) - Math.max(-0.8, Math.min(0.8, (P0[k + PW] - P0[k - PW]) * 0.55))) * tik;
          shr = 0.1 * tik; q = 0.2 / (0.9 * b.h) - 1; zs += (q - zs) * tik; dz += (b.h * 0.9 - 0.2 - wh * 3.2 - (b.h - FRONT)) * tik;
          tn += (-0.6 + 0.82 * Math.exp(-d / 120) + 0.5 * POOL.m[k] + Math.max(-0.16, Math.min(1.3, wh * 1.5))) * tik * (0.35 + 0.65 * g.mode);
        }
        if (HAL && HST.on) {                                                          /* 01 ④: ③ 의 조각들이 반듯이 서며 켜져, 전시실 벽에 걸린 로고와 꼭 겹친다. 겹친 다음에는 벽의 로고가 넘겨받는다 */
          if (HST.done) shr = 1; else if (!HST.ink) shr = Math.max(shr, HST.out ? 1 - sstep(0.3, 0.52, lt) : sstep(0, 0.28, lt));
          else if ((a = HST.flat) > 0.001) { dx -= dx * a; dy -= dy * a; dz += (b.h - dz) * a; zs += (0.05 / b.h - 1 - zs) * a; shr -= shr * a; rx -= rx * a; ry -= ry * a; tn += (1.45 - tn) * a; }
        }
        if (grk > 0.001) { shr = Math.max(shr, sstep(0.5, 0.9, grk) * (1 - CF[i])); zs += (1 / b.h - 1 - zs) * grk; }   /* 02: 알갱이가 쌓아 올리고, 다 채워진 칸부터 로고의 칸이 넘겨받는다 */
        if (sdk > 0.001) {                                                            /* 06: 물결은 마지막 픽셀에서 시작해 멀어질수록 잦아든다 */
          if (i === PIX) {                                                            /* 글이 다 들어올 때까지는 숨어 있다가, 마침표와 같은 크기로 떠나 제 크기로 자라며 난다 */
            dz -= 0.5 * sdk;
            if (dot) {                                                                /* 글자를 가리지 않게 제목 오른쪽 위로 떠올랐다가(em = 제목 글자 크기) 로고의 앞을 지나 왼쪽 끝으로 내려앉는 곡선 */
              d = 1 - 0.9 * S / D; dot.x *= d; dot.y *= d;                            /* 조각은 그림판보다 0.9칸 앞에 있다 */
              q = 1 - sdp; a = DOT.d / 0.13 * D / (F * S); d = 3 * q * q * sdp; k = 3 * q * sdp * sdp;
              dx += (dot.x - b.gx) * (q * q * q + d) + 2.5 * a * d + 16 * k; dy += (dot.y - b.gy) * (q * q * q + d) - 4.2 * a * d - 9 * k; dz -= 15 * Math.sin(Math.PI * sdp);
              shr = Math.max(shr, lt < 0.85 ? Math.min(1, sdk * 8) : Math.max(0, 1 - 0.13 * a) * (1 - sstep(0, 0.35, sdp)));
              zs += (0.5 * (1 - shr) / b.h - 1 - zs) * Math.min(1, q * 4); rx = -0.5 * Math.sin(Math.PI * sdp); ry = -1.4 * rx;   /* 작을 때는 두께도 그만큼 얇게. 나는 동안만 비스듬히 기울었다가 반듯하게 앉는다 (칸에는 뒷면이 없어 한 바퀴 돌리면 속이 빈다) */
            }
          }
          else { d = Math.sqrt((b.gx - boxes[PIX].gx) * (b.gx - boxes[PIX].gx) + (b.gy - boxes[PIX].gy) * (b.gy - boxes[PIX].gy)); q = (d - rip) / 2.8; q = q * q < 9 ? Math.exp(-q * q - d / 13) * sdk : 0; dz -= 1.9 * q; zs += 0.95 * q / b.h; tn += 0.34 * q; }
        }
        if (FLM > 0.002) { q = 0.5 + 0.5 * Math.sin(b.gy * 0.2 + 0.8 * Math.sin(b.gx * 0.17 + t * 0.2) + t * 0.95); q = q * q * q * FLM; dz -= 3.6 * q; zs += 1.8 * q / b.h; tn += 0.44 * q - 0.1 * FLM; }
        if (hov) {                                                                    /* 00 무대: 커서 아래 픽셀이 객석 쪽으로 밀려 나온다 — 앞면만 나오고 뒤는 제자리 (기둥처럼 늘어난다). 스프링이 받아 부드럽게 따라온다 */
          d = (b.gx - hov.x) * (b.gx - hov.x) + (b.gy - hov.y) * (b.gy - hov.y);
          if (d < 72) { q = 1 - d / 72; q = 5 * q * q; dz -= q; zs += q / (2 * b.h); tn += 0.045 * q; }
        }
        if (i === PIX && (a = gTo && gTo.fest ? sstep(0.3, 1, tik) : tik) > 0.001) {                                               /* 로고에서 빠져나온 픽셀 하나 = 관객. 스스로 빛나며 커서를 따라다니고, 나머지는 모두 이 픽셀을 바라본다. 누르면 수면을 톡 친다 */
          dx += (eye.x - b.gx - dx) * a; dy += (eye.y - b.gy - dy) * a; dz += (-PZ * (1 - 0.74 * eye.dip) - dz) * a; rx -= rx * a; ry -= ry * a; shr += (-0.3 - shr) * a; zs += (0.5 / b.h - 1 - zs) * a; tn -= tn * a;
        }
        if (CST.on) { dx = dy = tn = shr = zs = md = rx = ry = ld = 0; dz = b.h - FRONT; }   /* 03: 상자와 자리를 바꾸는 동안의 조각은 언제나 민짜 로고. 상자가 돌려준 다음에야 다음 화면의 모습으로 풀린다 */
        CFX[i * 4] = dx; CFX[i * 4 + 1] = dy; CFX[i * 4 + 2] = dz; CFX[i * 4 + 3] = md;
        CM[i * 2] = shr; CM[i * 2 + 1] = tn; CZ[i] = zs; CR[i * 4] = rx; CR[i * 4 + 1] = ry; CR[i * 4 + 2] = ld; CR[i * 4 + 3] = i === PIX ? Math.max(tik, sdk) : 0;
      }
      /* 빛 (옛 좌표 → three: y·z 뒤집기): 평소엔 왼쪽 위에서 천천히 돈다 · 00 과 ③ 은 카메라에 달린 조명(g.head) · 재료에는 더 비스듬히 — 솟은 높이가 그림자로 읽힌다 ·
         ② 땅에는 해가 뜬다: 땅을 기준으로 낮게 떠서 왼쪽 뒤에서 오른쪽으로 천천히 옮겨 가며 긴 그림자를 쓸고 간다 · ④ 는 왼쪽 위 */
      var hd = g.head, side = cdk;
      LV[0] = L[0]; LV[1] = -L[1]; LV[2] = -L[2];
      LV[0] += (-0.27 - LV[0]) * hd; LV[1] += (0.38 - LV[1]) * hd; LV[2] += (0.88 - LV[2]) * hd;   /* 카메라에 달린 조명: 렌즈 약간 위·왼쪽 */
      LV[0] += (-0.4 - LV[0]) * shk; LV[1] += (0.5 - LV[1]) * shk; LV[2] += (0.77 - LV[2]) * shk;
      LV[0] += (-0.56 - LV[0]) * side; LV[1] += (0.58 - LV[1]) * side; LV[2] += (0.6 - LV[2]) * side;
      if (ldk > 0.001) {
        var az = -1.3 + 0.4 * Math.sin((still ? 0 : t) * 0.23), el = 0.52, sx = Math.cos(el) * Math.sin(az), sv = Math.cos(el) * Math.cos(az), sn = Math.sin(el), lc = Math.cos(pitch), ls = Math.sin(pitch);
        LV[0] += (sx - LV[0]) * ldk; LV[1] += (sv * lc - sn * ls - LV[1]) * ldk; LV[2] += (sv * ls + sn * lc - LV[2]) * ldk;
      }
      LV[0] += (-0.463 - LV[0]) * fk; LV[1] += (0.552 - LV[1]) * fk; LV[2] += (0.694 - LV[2]) * fk;
      /* 칸 연출 값은 스프링으로 따라간다 (사용자 10-26: 단계가 바뀔 때 뚝뚝 끊김) — 목표가 갑자기 바뀌어도 속도를 이어 받아 부드럽게, 위치·크기는 살짝 넘쳤다 자리 잡는다(ζ 0.8) */
      var sdt0 = sdt;
      if (reduce || !sdt) { SFX.set(CFX); SCM.set(CM); SZ.set(CZ); SR.set(CR); } else for (var sst = Math.ceil(sdt * 60 - 1e-3), sk = 0; sk < sst; sk++) {   /* 1/60초 이하로 쪼개서: 느린 기기(한 장 30ms 넘게)에선 한 번에 계산하면 스프링이 불안정해져 값이 튀고 화면이 검게 변했다 */
        sdt = sdt0 / sst;
        var w1 = 19, w2 = 30, a1 = w1 * w1 * sdt, b1 = 2 * 0.8 * w1 * sdt, a2 = w2 * w2 * sdt, b2 = 2 * w2 * sdt, a3 = 13 * 13 * sdt, b3 = 2 * 0.72 * 13 * sdt;
        for (var si = 0; si < N * 4; si++) { SVF[si] += a1 * (CFX[si] - SFX[si]) - b1 * SVF[si]; SFX[si] += SVF[si] * sdt; SVR[si] += a3 * (CR[si] - SR[si]) - b3 * SVR[si]; SR[si] += SVR[si] * sdt; }
        for (var sz = 0; sz < N; sz++) { SVZ[sz] += a1 * (CZ[sz] - SZ[sz]) - b1 * SVZ[sz]; SZ[sz] = Math.max(-0.97, SZ[sz] + SVZ[sz] * sdt); }   /* 높이 늘이기도 같은 스프링 (-1 아래로 가면 칸이 뒤집힌다) */
        for (var sj = 0; sj < N * 2; sj++) { var ws = sj & 1; SVM[sj] += (ws ? a2 : a1) * (CM[sj] - SCM[sj]) - (ws ? b2 : b1) * SVM[sj]; SCM[sj] += SVM[sj] * sdt; if (!ws) SCM[sj] = Math.min(1, Math.max(-40, SCM[sj])); }   /* 밝기는 넘치지 않게 더 빠르게 · 크기는 0 아래로 가지 않게 (넘치면 큐브가 뒤집힌다) */
      }
      /* 전시실 벽의 로고 · 진로의 뚜껑과 자리를 바꾸는 조각은 스프링을 거치지 않는다 (어긋나면 두 겹으로 보인다) */
      a = Math.max(HST.on && HST.ink ? HST.flat : 0, (HST.on && HST.done) || CST.on ? 1 : 0);
      if (a > 0.001) for (i = 0; i < N * 4; i++) { SFX[i] += (CFX[i] - SFX[i]) * a; SR[i] += (CR[i] - SR[i]) * a; SVF[i] *= 1 - a; SVR[i] *= 1 - a; if (i < N * 2) { SCM[i] += (CM[i] - SCM[i]) * a; SVM[i] *= 1 - a; } if (i < N) { SZ[i] += (CZ[i] - SZ[i]) * a; SVZ[i] *= 1 - a; } }
      /* 무대 바닥은 입장이 끝나며 서서히 켜지고(조명이 들어오듯), 빛 알갱이는 검정 위에선 흰빛 · 흰 바탕에선 먹 */
      var stIn = !introDone ? 0 : reduce ? 1 : sstep(0, 1.3, t - introAt);
      KEYV[0] = KEYV[1] = KEYV[2] = 0.004 + 0.996 * g.mode;
      STG.k = g.floor * stIn * (HST.on ? 1 - HST.dim : 1); STG.word = WORD.ok ? g.word : 0; STG.y = g.fy; STG.refl = (active === I1 && MOBILE() ? 1.1 : 2.2) * (1 - grk); STG.wx = WORD.x; STG.wy = WORD.y; STG.ww = WORD.w * WORD.kw;   /* 02 의 비친 상은 알갱이를 뒤집어 직접 그린다 (homeScene.js MIRROR) */
      MD[0] = reduce ? 2.4 : t % 1200; MD[1] = -10 + Math.max(0, lt - 0.6) * 10; MD[2] = shk > 0.5 ? SPITCH : 1;
      if (AR) { ARC[0] = AR.R; ARC[1] = AR.zc; ARC[2] = -SROWS * SPITCH / 2; ARC[3] = mdk * sstep(0.4, 1.8, lt); }
      SLAB[3] = AR ? 0 : sstep(0.9, 1, shk) * sstep(0, 0.5, t - flightEnd + 0.7); PT[0] = eye.x; PT[1] = -eye.y; PT[2] = PZ * (1 - 0.74 * eye.dip); PT[3] = tik;
      S3D.render({ t: t, dt: lastFrameT ? t - lastFrameT : 1 / 60, cx: OX, cy: OY, s: S, yaw: yaw, pitch: pitch, mode: g.mode, flat: g.flat, wall: g.wall, F: F, D: D, ext: extT, snapLight: STATIC,
        cellFx: SFX, cellM: SCM, cellZ: SZ, cellR: SR, spin: spin, light: LV, head: g.head, fade: g.alpha, key: KEYV, stage: STG, wire: WR, media: MD, arc: AR ? ARC : null, slab: SLAB, pt: tik > 0.002 ? PT : null, amb: 0.35 + 0.4 * ldk + 0.1 * cdk,
        swarm: SWA && SWQ.n ? SWQ : null, hall: HST.on ? HST.st : null, cast: CST.on ? CST.st : null, search: cdk > 0.002 ? SRCH : 9, crisp: cdk > 0.6 || fk > 0.2 || g.cast > 0.2 });
      S3D.mark();
      lastFrameT = t;
    }
    /* 01 재료: 화면에 적힌 네 줄이 하는 일 (t = 이 이야기의 시각, 초). 한 줄을 지우면 그 일도 화면에서 사라진다 */
    function codeBox(x, y, z, sx, sy, sz, tn){ var X = CBX[0], Y = CBX[1], Z = CBX[2], k = CBX[3]; putW(X[0] * x + Y[0] * y + Z[0] * z, X[1] * x + Y[1] * y + Z[1] * z, X[2] * x + Y[2] * y + Z[2] * z, sx * k, sy * k, sz * k, tn, 0, QM); }
    Px.prototype.type = function(t){                  /* 종이에 납작한 먹으로 찍힌다 */
      if ((t - TYPE[0]) / TYPE[1] * CHS.t >= this.k && t <= this.up) codeBox(this.x, this.y, -0.98, CPX, CPX, 0.04, this.ink);
    };
    Px.prototype.cube = function(t){                  /* 그 자리에서 큐브로 일어선다 */
      if (t <= this.up || t > this.go) return;
      var a = sstep(0, 1, (t - this.up) / RISE[2]), s = CPX * (1 - 0.18 * a), h = 0.04 + (s - 0.04) * a;
      codeBox(this.x, this.y, -1 + h / 2 + 1.3 * a, s, s, h, this.ink + (-0.4 - this.ink) * a);
    };
    Px.prototype.particle = function(t){              /* 큐브가 알갱이로 바스라지고, 가운데부터 다 같이 한 방향으로 감긴다 */
      if (t <= this.go) return;
      for (var k = 0, c = 0.82 * CPX, z = 0.3 + c / 2, w = sstep(0, 1, (t - this.go) / LOOSE[2]), q, u, e, h, f, r, a, l; k < this.gr.length; k++) {
        q = this.gr[k]; if (t >= CFT[q.i] && SCM[q.i * 2] < 0.02) { q.u = 0; continue; }          /* 이미 로고가 된 칸 */
        u = q.u = Math.max(0, Math.min(1, (t - q.t0) / q.dur)); e = sstep(0.05, 0.96, u); h = Math.sin(Math.PI * u); l = w * (1 - sstep(0.4, 1, u)); f = q.f + 2.2 * u;
        r = this.r + q.dr * (q.dr < 0 ? sstep(0, 0.6, u) : e) + h * 0.6 * Math.sin(this.a * 2 + 1); a = this.a + q.da * e;
        q.x = r * Math.cos(a) + l * 0.24 * Math.cos(f); q.y = r * Math.sin(a) + l * 0.24 * Math.sin(f); q.z = z + (q.oz - z) * e + l * 0.8 * Math.sin(f * 3) + h * (2 + 6 * Math.max(0, 1 - r / 17));
        q.s = c + (0.2 - c) * w; q.s += (GRAIN[0] - q.s) * sstep(0.15, 0.6, u);
        if (u < 0.72) codeBox(q.x, q.y, q.z, q.s, q.s, q.s, -0.4 * (1 - sstep(0.45, 1, u)));
      }
    };
    Px.prototype.logo = function(t){                  /* 로고의 칸에 앉는다. 알갱이가 다 앉은 칸은 로고의 큐브가 된다 */
      if (t > this.go) for (var k = 0, q, a, s; k < this.gr.length; k++) {
        q = this.gr[k]; if (t >= CFT[q.i]) CFC[q.i] = 1; if (q.u < 0.72) continue;
        a = sstep(0.72, 1, q.u); s = q.s + (0.5 - q.s) * a; codeBox(q.x, q.y, q.z, s, s, s + (GRAIN[1] - s) * a, -0.4 * (1 - sstep(0.45, 1, q.u)));
      }
    };
    /* 그 이야기를 돌린다. 다 모이면 한동안 머물다가 거꾸로 풀려 다시 코드가 되고, 처음처럼 또 모인다. 커서로 휘저으면 그 둘레만 알갱이로 떠올랐다가, 멈추면 도로 앉는다 */
    function codeRun(ck, lt, cur, still, sdt){
      var T0 = RISE[0] - 0.05, T = still ? CODE_END : lt, bl = 1, i, k, q, b, s, v, a;
      if (gTo && !gTo.code) T = CODE_T;                                                /* 다른 화면으로 떠나는 동안에는 그 순간에 멈춘 채 물러난다 */
      else if (!still && lt > CODE_END && PH === undefined) {                          /* 되풀이 */
        a = (CODE_END - T0) / CODE_REST[1]; q = (lt - CODE_END) % (CODE_REST[0] + a + CODE_REST[2] + CODE_END - T0) - CODE_REST[0];
        T = q < 0 ? CODE_END : q < a ? CODE_END - q * CODE_REST[1] : Math.max(T0, T0 + q - a - CODE_REST[2]); if (q > a) bl = (q - a) % 1 < 0.55 ? 1 : 0;
      }
      CODE_T = T; SRCH = still ? 9 : 3.4 + 5.6 * sstep(FLY[0], FLY[0] + 0.5, T);           /* 그림자를 찾는 둘레: 종이에 붙어 있는 동안은 좁게 */
      CBX = [qrot(QM, 1, 0, 0), qrot(QM, 0, 1, 0), qrot(QM, 0, 0, 1), sstep(0.2, 0.7, ck)];
      CFC.fill(code.length ? 0 : 1); play(T);
      var stir = cur ? Math.exp(-Math.max(0, performance.now() - ptr.t - 150) / 500) : 0;
      for (i = 0; i < N; i++) {
        b = boxes[i]; v = 0;
        if (stir > 0.01) { v = (b.gx - cur.x) * (b.gx - cur.x) + (b.gy - cur.y) * (b.gy - cur.y); v = v < 60 ? stir * sstep(0, 1, 1.25 * (1 - v / 60)) : 0; }
        CHV[i] += (v - CHV[i]) * (1 - Math.exp(-sdt * (v > CHV[i] ? 10 : 4))); v = CHV[i] < 0.004 ? CHV[i] = 0 : CHV[i];
        if (!CFC[i] || !v || SCM[i * 2] >= 0.02) continue;
        s = 0.5 - 0.17 * sstep(0, 0.5, v);                                            /* 휘저은 자리에서는 다 찬 칸의 겉면이 알갱이 넷으로 갈라져 봉긋이 떠오른다 */
        for (k = 0; k < 4; k++) codeBox(b.gx + (k & 1 ? 0.25 : -0.25), -b.gy + (k & 2 ? 0.25 : -0.25), 1.33 - s / 2 + v * v * (3.4 + 1.2 * hs(i * 3.3 + k * 5.9)), s, s, s, 0);
      }
      if (CHS.t && !still && T > TYPE[0] - 0.1 && T < RISE[0] + 0.12 && bl) {                       /* 글자를 찍는 네모 커서 */
        a = (T - TYPE[0]) / TYPE[1] * CHS.t; for (k = 0, q = [0, CHS[0][1] - 6 * CPX, CHS[0][2]]; k < CHS.length && CHS[k][0] <= a; k++) q = CHS[k];
        s = 1 - sstep(RISE[0] - 0.08, RISE[0] + 0.12, T); if (s > 0.02) codeBox(q[1], q[2], -0.96, CPX * 5 * s, CPX * 9, 0.04, -0.93);
      }
    }
    /* 02 커리큘럼: 알갱이마다 — 글 아래 바닥에서 떠올라 → 바닥을 따라 조형물 발치로 흘러가 → 부드럽게 감아 오르며 제자리에 앉는다 */
    function growRun(gk){
      var per = SWA.max / N, gs = sstep(0.12, 0.5, gk), fy = STG.y, j, k, q, u, h, r, f, s, w, p, z, v, m = SRC, us = [];
      for (j = 0; j < GR.length; j += per) {
        for (k = 0, f = 1; k < per; k++) { q = GR[j + k]; u = us[k] = Math.max(0, Math.min(1, (YT[q.y] - q.d * FLOW1) / (FLOW2 * (0.85 + 0.3 * q.w)))); if (u < f) f = u; }
        CF[q.i] = f >= 1 ? 1 : 0;
        if (f >= 1 && SCM[q.i * 2] < 0.02) { w = qrot(QM, q.b.gx, -q.b.gy, 0.35); putW(w[0], w[1], w[2], gs, gs, 2 * gs, 0, -1, QM); continue; }   /* 다 찬 칸: 바닥에 비친 상만 (glow -1 — 칸은 로고가 그린다) */
        for (k = 0; k < per; k++) {
          q = GR[j + k]; u = us[k]; if (u <= 0) continue;
          s = (0.38 + 0.12 * sstep(0.8, 1, u)) * lin(0, 0.12, u) * gs; if (s < 0.01) continue;
          w = qrot(QM, q.b.gx + q.ox, -q.b.gy + q.oy, per > 4 ? 0.85 - q.z : 0.35);
          if (u < 1) {
            /* 먼저 바닥을 따라 발치까지 미끄러지고(h), 그 끝에서 휘어 오른다(r) */
            h = sstep(0, 0.76, u); r = sstep(0.46, 1, u); f = Math.sin(Math.PI * r); p = m[q.y]; v = p.v + q.c * 1.3; v += (w[2] / CT + 2.5 - v) * h;
            z = v * CT; z += (w[2] - z) * r + f * (3.2 + 2.4 * q.c); p = p.x + p.w * q.a; p += (w[0] - p) * h + f * q.a * 3.4 + Math.sin(u * 5 + q.w * 6) * (1 - r) * 0.7 * h; h = -fy - v * ST + 0.3; w = [p, h + (w[1] - h) * r, z];
          }
          z = sstep(0.75, 1, u); putW(w[0], w[1], w[2], s, s, s + ((per > 4 ? 1 : 1.9) * gs - s) * z, 0.5 * (1 - z), 0, QM);
        }
      }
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
      introDone = true; HOLD = 0; introAt = sceneT; hovT = performance.now(); revealWordmark(); document.documentElement.classList.remove('booting');
      window.removeEventListener('wheel', lockWheel); window.removeEventListener('keydown', lockKeys);   /* 이제부터 스크롤은 브라우저가 알아서 (JS 를 기다리지 않는다) */
      if (pendingHash !== null) { var ph = pendingHash; pendingHash = null; setTimeout(function(){ goTo(IX[ph]); }, 450); }   /* #c3 같은 주소로 들어와도 인트로를 본 뒤에 그 챕터로 */
    }
    /* 돌아온 길 (작품 페이지의 로고나 뒤로 가기 — 어디로 갈지는 index.html 의 __boot.back): 입장도 날아다님도 없이, 막 뒤에서 그 화면을 제자리에 놓고 열 프레임 그린 다음 막만 걷는다 */
    function comeBack(B, i){
      B.hold = performance.now() + 2500; pendingHash = null; extT = -1e9;
      introFinish();
      if (PAGED) { mainEl.style.transition = 'none'; mainEl.style.transform = 'translateY(' + (-i * 100) + '%)'; activate(i); }
      else { window.scrollTo(0, chapters[i].offsetTop); pick(); }
      setFormation(i, false, true); moveInd(i, true);
      var n = 0; (function drawn(){ if (++n < 10) return requestAnimationFrame(drawn); mainEl.style.transition = ''; B.hold = 0; })();
    }
    if (!STATIC) window.addEventListener('pagehide', function(){ if (introDone) TAB.set('home-at', chapters[active].id); });   /* 떠날 때 보던 화면을 적어 둔다 (이 탭에서만) */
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
      var B = window.__boot, CASC = 0.016, fz, u;
      if (B && B.back && !STATIC && IX[B.back] !== undefined) { comeBack(B, IX[B.back]); requestAnimationFrame(render); return; }
      reaim = function(){
        fz = frameFor(0); u = fz.s * Math.min(W, H) * 1.45 / 72; if (!B || STATIC) return;
        var fb = faceBox(fz, CHAPTERS[0]); B.to = { x: (fb.x0 + fb.x1) / 2, y: (fb.y0 + fb.y1) / 2, w: fb.x1 - fb.x0 - 1.25 }; if (B.redo) B.redo();   /* 로딩 테두리(원본 AI 심볼)가 옮겨 갈 자리 = 첫 화면 픽셀 로고의 앞면이 차지하는 상자 (선 굵기 1.25px 은 뺀다). 전에는 가장 많이 겹치는 크기로 맞춰 테두리가 3% 컸고, 지워지는 순간 로고가 줄어든 것처럼 보였다 (사용자 2027-01-01) */
      };
      reaim();
      /* 첫 입장 (사용자 10-26): 로딩 화면이 원본 로고 테두리를 그려 놓고 기다리는 동안 픽셀은 숨겨 두고, 누르면 누른 자리에서 퍼지는 원을 따라
         칸이 톡톡 나타난 뒤(index.html 이 같은 빠르기로 테두리를 지운다) 가운데부터 입체로 솟는다. 테두리 입장이 아니면 바로 솟는다 (사용자 10-12) */
      var edge = !STATIC && !!(B && B.edge && S3D && !B.shown);
      if (edge) { HOLD = 1; S3D.hide(); B.casc = u / CASC; }                          /* HOLD 1: 누르기를 기다리는 중 · 2: 눌러서 칸이 차오르는 중 (introFinish 가 푼다). 그동안은 시간이 흘러도 입장이 끝난 것이 아니다 — 전에는 2.6초 넘게 기다리면 막 뒤에서 혼자 끝나, 휠로 시작하면 첫 화면을 건너뛰고 바닥의 빛도 켜지는 과정 없이 나왔다 */
      var shown = function(){
        var now = (performance.now() - start) / 1000, mx = 0;
        introMotion();
        if (edge) {
          HOLD = 2;
          var cx = B.click ? (B.click.x - fz.cx) / u : 0, cy = B.click ? (B.click.y - fz.cy) / u : 0, dl = new Float32Array(N), md = 1;
          for (var k = 0; k < N; k++) { dl[k] = Math.sqrt((boxes[k].gx - cx) * (boxes[k].gx - cx) + (boxes[k].gy - cy) * (boxes[k].gy - cy)); if (dl[k] > md) md = dl[k]; }
          CASC = 0.46 / md; B.casc = u / CASC;                                          /* 누른 자리에서 가장 먼 칸까지 0.5초 (사용자 10-26: 촤라락을 조금 더 길게) — 테두리를 지우는 원도 같은 빠르기 */
          for (k = 0; k < N; k++) { dl[k] = reduce ? 0 : dl[k] * CASC + Math.random() * 0.04; if (dl[k] > mx) mx = dl[k]; }   /* 동작 줄이기: 한 번에 (전에는 거리를 초로 읽어 로고가 가운데부터 16초에 걸쳐 나타났다) */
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
    function AM(){ var A = STATIC ? null : window.anime; if (A) { document.documentElement.classList.add('am'); A.engine.speed = 1 / PACE; } return A; }   /* .am: CSS 전환을 끄고 anime.js 가 맡는다. 선언식으로 둔다 — 위의 begin 이 그 자리에서 바로 돌면(다른 페이지에서 돌아올 때 등) 이 줄보다 먼저 불린다 */
    function all(root, sel){ return Array.prototype.slice.call(root.querySelectorAll(sel)); }
    function ordOf(el){ var r = el.closest('.reveal') || el; return parseFloat(r.style.getPropertyValue('--i')) || 0; }
    function motionExit(i){
      var A = AM(), sec = chapters[i]; if (!A || !sec) return;
      var r = all(sec, '.reveal'); if (!r.length) return;
      A.utils.remove(r); A.animate(r, { opacity: 0, duration: 160, ease: 'out(2)' });
      all(sec, '.kicker').forEach(function(el){ if (el.dataset.t) el.textContent = el.dataset.t; });   /* 뒤섞이던 도중에 떠나도 글자는 원래대로 */
    }
    function holdFor(c){ return c && c.fest && HAL && g && g.mode > 0.5 ? MOBILE() ? 1500 : 1150 : 0; }                /* 01 ④ 로 검은 화면에서 넘어올 때: 전시장이 글자리에서 물러난 뒤에 글이 들어온다 (ms) */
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
      var hold = holdFor(CHAPTERS[i]), at = function(el, extra){ return hold + ordOf(el) * 55 + (extra || 0); };   /* 스크롤에 붙어 오도록 (전 40+80·순서) */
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
    /* 카테고리의 밝은 칸: 지금 화면의 이름 밑으로 미끄러져 간다, 되튀지 않게 (첫 화면에서는 숨김). 데스크톱은 가운데 메뉴(.site-nav), 폰은 둘째 줄(.subnav) — 보이는 쪽만 */
    function moveInd(i, instant){
      all(document, '.nav-ind').forEach(function(ind){
        var nav = ind.parentNode; if (!nav.offsetParent) return;
        var a = all(nav, 'a[data-ch]').filter(linkOn)[0], A = AM(), hidden = parseFloat(getComputedStyle(ind).opacity) < 0.05, q = a && a.getBoundingClientRect(), x = a ? q.left - nav.getBoundingClientRect().left + nav.scrollLeft : 0, w = a ? q.width : 0;   /* offsetLeft 는 정수로 반올림돼 레티나에서 한 칸 어긋난다 */
        if (!A) { ind.style.opacity = a ? 1 : 0; if (a) { ind.style.transform = 'translateX(' + x + 'px)'; ind.style.width = w + 'px'; } return; }
        A.utils.remove(ind);
        if (a && (instant || reduce || hidden)) A.utils.set(ind, { x: x, width: w });   /* 숨어 있다가 나타날 땐 제자리에서 */
        if (instant || reduce) { A.utils.set(ind, { opacity: a ? 1 : 0 }); return; }
        A.animate(ind, a ? { x: x, width: w, opacity: { to: 1, duration: 260, ease: 'out(2)' }, ease: A.spring({ bounce: 0, duration: 420 }) } : { opacity: 0, duration: 200, ease: 'out(2)' });
      });
    }

    /* ── 챕터 활성화: 뷰포트 중심선이 들어 있는 챕터 ── */
    var body = document.body, links = document.querySelectorAll('[data-ch]'), seenEnd = false;
    function linkOn(a){ return IX[a.getAttribute('data-ch')] === active; }
    function syncLinks(){
      links.forEach(function(a){ var on = linkOn(a); a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); if (on && a.parentNode && a.parentNode.classList.contains('subnav')) { var pn = a.parentNode; pn.scrollTo({ left: a.offsetLeft - pn.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' }); } });
    }
    var rail = document.querySelector('.progress'), railSub = document.querySelectorAll('.rail-sub a');
    function railOn(){                                                               /* 01 세부 인덱스: 01 에 있을 때만 펼치고, 보고 있는 단계를 켠다 */
      if (!rail) return;
      rail.classList.toggle('sub-open', active === I1);
      var hl = !!HAL && active === I1 && c1step === 4, rc = document.documentElement.classList;   /* hall: 전시장이 화면을 덮은 사이에 바탕이 흰 벽이 된다 · veiled: 검은 화면에서 막 넘어와 아직 방 안이다 → 글은 기다린다 · passing: 전시장이 오른쪽 차례 뒤를 지나는 동안 → 뒤의 밝기를 뒤집어 읽히게 · dusk: 어두운 방이 머리 뒤를 지나는 동안 → 머리는 검은 바탕의 색 (home.css) */
      if (hl !== rc.contains('hall')) { rc.toggle('hall', hl); HST.veil = hl && introDone && !reduce && g.mode > 0.5; rc.toggle('veiled', HST.veil); rc.toggle('passing', HST.veil); rc.toggle('dusk', HST.veil); }
      railSub.forEach(function(a){ a.classList.toggle('on', active === I1 && +a.getAttribute('data-k') === c1step); });
    }
    function activate(i){
      if (i === active && chapters[i].classList.contains('is-active')) return;
      var prev = active;
      active = i; lookT = sceneT;
      if (i === chapters.length - 1) seenEnd = true; else if (i > prev || i === 0) seenEnd = false;   /* 끝까지 봤는지 */
      chapters.forEach(function(s, k){ s.classList.toggle('is-active', k === i); if (PAGED) s.inert = k !== i; });
      syncLinks(); railOn();
      tint(chapters[i].getAttribute('data-mode') === 'ink');
      document.documentElement.setAttribute('data-at', chapters[i].id);
      if (FAC.on >= 0 && i !== IX.fa) facOpen(-1);
      if (prev !== i && i !== IX.fa && document.activeElement && FSEC && FSEC.contains(document.activeElement)) document.activeElement.blur();   /* 이름을 누른 뒤 자판으로 넘길 때 남는 테두리 */
      setFormation(i, false);
      if (prev !== i) { PICK.t = 0; unpick('cu'); unpick('c2'); motionExit(prev); }
      motionEnter(i, i >= prev ? 1 : -1);
      moveInd(i);
    }
    var metaTint = document.querySelector('meta[name="theme-color"]');
    function tint(ink){ body.classList.toggle('cs-inverse', ink); if (metaTint) metaTint.content = ink ? '#000000' : '#f7f7f5'; }   /* 폰 브라우저의 위아래 띠도 화면의 바탕과 같은 색으로 — 흰 화면 위에 검은 띠가 남지 않게 */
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

    /* ── 스크롤 단계: 01 전공소개 — 한 화면 스크롤마다 글 패널 하나, 조형물은 그 분야의 모습으로 (로고 플레이 12-28: 같은 픽셀이 분야마다 다른 것이 된다).
       재료: 덩어리 하나가 쪼개져 로고가 된다 → ① 공간: 휜 미디어 월에 로고가 영상으로 뜬다 → ② 세계: 종이 위의 선 그림이 산맥으로 솟는다 → ③ 반응: 조각마다 커서를 바라보고 물결친다 → ④ 창작 스튜디오: 로고 모양의 전시장 — 방금 보던 로고가 전시실 한 칸의 벽에 걸린 작품이었고, 물러나면 방 백 개마다 작품이 하나씩 돌아간다.
       ink = 그 단계만 검은 무대 (챕터의 data-mode 를 단계마다 바꾼다 — 글 색 · 바탕 · 머리줄이 따라 바뀐다). 새 패널의 글은 한 줄씩 짧게 들어온다 (anime.js) ── */
    var C1 = CHAPTERS[I1], c1El = chapters[I1], c1step = -1;
    var C1_STEPS = [C1,
      { form: 'sheet', yaw: -0.16, pitch: 0.2,   sway: 0.02, live: 0, sMax: 1.3, sMin: 0.2, fit: 1,    wall: -5.5, sheet: 1, bend: 1, media: 1, floor: 1, fy: 10.1, ink: 1 },   /* 공간: 판이 휘어 미디어 월이 되고 영상이 바닥에 거울처럼 비친다. pitch = 바닥이 기운 각 (벽이 바닥에 곧게 선다) */
      { form: 'logo',  yaw: 0,     pitch: -0.86, sway: 0,    live: 0, sMax: 1.2, sMin: 0.2, fit: 1,    wall: 0, land: 1, spin: 0.3 },                                       /* 세계: 종이에 그린 로고가 땅으로 솟는다 — 비스듬히 내려다본다 */
      { form: 'logo',  yaw: 0,     pitch: -0.02, sway: 0,    live: 0, sMax: 1.0, sMin: 0.2, fit: 0.94, wall: -5.5, tiles: 1, floor: 1, ink: 1 },                            /* 반응: 조각 하나하나가 커서를 바라보고, 지나간 자리마다 물결이 인다 */
      { form: 'logo',  yaw: 0,     pitch: 0,     sway: 0,    live: 0, sMax: 1.1, sMin: 0.2, fit: 1,    wall: -5.5, fest: 1 }];                                                  /* 창작 스튜디오: 디지털아트페스티벌의 전시장 (hallRun). 바탕은 흰 벽이지만 로고의 칸은 어두운 전시실 벽의 흰 칸이다 */
    function stepper(i, looks, onStep){
      var el = chapters[i], ps = el.querySelectorAll('.panel'), ds = el.querySelectorAll('.dots li'), n = ps.length, cur = -1;
      function set(k){
        if (k === cur) return;
        var A = cur >= 0 && !reduce && !paging ? AM() : null, dir = k > cur ? 1 : -1; cur = k; el.setAttribute('data-step', k);
        Array.prototype.forEach.call(ps, function(p, j){ p.classList.toggle('on', j === k); p.inert = j !== k; });
        Array.prototype.forEach.call(ds, function(d, j){ d.classList.toggle('on', j === k); var b = d.firstElementChild; if (b) { if (j === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } });
        if (A && active === i) { var kids = Array.prototype.slice.call(ps[k].children); A.utils.remove(kids); A.utils.set(kids, { opacity: 0, y: 14 * dir }); A.animate(kids, { opacity: 1, y: 0, duration: 520, ease: 'out(3)', delay: A.stagger(45, { start: 60 + holdFor(looks && looks[k]) }) }); }
        if (onStep) onStep(k);
        lookT = sceneT;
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
        if (btn.closest('.panel')) setTimeout(function(){ if (cur === k) { ps[k].tabIndex = -1; ps[k].focus({ preventScroll: true }); } }, reduce ? 80 : 900);   /* 누른 단추가 있던 글은 물러나니, 초점도 새 글로 옮긴다 (화면 읽기가 길을 잃지 않게) */
      }); });
    }
    stepper(I1, C1_STEPS, function(k){
      c1step = k; railOn();
      c1El.setAttribute('data-mode', C1_STEPS[k].ink ? 'ink' : 'paper');
      if (active === I1) tint(!!C1_STEPS[k].ink);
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
    /* 한 장씩 넘기는 기기(PAGED)의 한 걸음 — 손가락 · 휠 · 자판이 함께 쓴다. 단계 챕터는 단계 하나, 끝에서는 다음 챕터. 거꾸로는 끝(④)까지 본 뒤면 그 챕터 처음으로 */
    function turn(dir){
      var sec = chapters[active];
      if (dir > 0 && active !== chapters.length - 1) seenEnd = false;
      if (!sec.classList.contains('steps')) { if (paging) return false; goTo(active + dir); return true; }
      var sh = sec.clientHeight, sk = Math.round(sec.scrollTop / sh), to = dir > 0 ? sk + 1 : seenEnd ? (sk > 0 ? 0 : -1) : sk - 1;
      if (to < 0 || to >= sec.querySelectorAll('.panel').length) goTo(active + dir); else sec.scrollTo({ top: to * sh, behavior: reduce ? 'auto' : 'smooth' });
      return true;
    }
    function innerRoom(dy){ var c = chapters[active]; return PAGED && !c.classList.contains('steps') && c.scrollHeight > c.clientHeight + 2 && (dy > 0 ? c.scrollTop + c.clientHeight < c.scrollHeight - 2 : c.scrollTop > 0); }   /* 화면보다 긴 챕터: 그쪽으로 아직 굴러갈 자리가 있나 */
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
      if (n !== undefined && chapters[n]) {
        e.preventDefault(); goStep(n, a.hasAttribute('data-k') ? +a.getAttribute('data-k') : a.hasAttribute('data-sub') ? 1 : 0);
        if (e.detail === 0 && introDone) { chapters[n].tabIndex = -1; chapters[n].focus({ preventScroll: true }); }   /* 키보드로 눌렀으면 초점도 그 화면으로 — 다음 탭이 그 화면의 첫 단추로 간다 */
      }
    }); });
    /* 데스크톱: 창 스크롤을 부드럽게 to 까지 — 굴리자마자 움직이고 천천히 멈춘다 (out 4차). 스크롤 자리는 render() 가 프레임마다 옮긴다 (조형물과 같은 박자) */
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
      window.addEventListener('resize', function(){ mainEl.style.transform = 'translateY(' + (-active * 100) + '%)'; if (active === I1) c1El.scrollTop = c1step * c1El.clientHeight; });   /* 폰을 돌려도 보던 단계 그대로 */
      var ty = null, tx = null, tSkip = false, tFired = false, tIn = false, tAxis = '';
      document.addEventListener('touchstart', function(e){
        if (e.touches.length > 1) { tSkip = true; return; }                          /* 두 손가락은 확대 — 브라우저에 맡긴다 (전에는 막혀서 글을 키워 볼 수 없었다) */
        var t = e.touches[0]; ty = t.clientY; tx = t.clientX; tFired = tIn = false; tAxis = '';
        var el = e.target && e.target.nodeType === 1 ? e.target : (e.target ? e.target.parentElement : null);
        tSkip = !!(el && el.closest && el.closest('input, textarea, select'));   /* 카드 줄(.cards)도 세로로 밀면 넘어간다 (사용자 10-12: 폰 03 에서 안 내려갔다 — 화면 대부분이 카드였다) */
      }, { passive: true });
      document.addEventListener('touchmove', function(e){
        if (ty === null || tSkip || e.touches.length > 1 || (window.visualViewport && visualViewport.scale > 1.02)) return;   /* 키워 놓고 둘러보는 동안에는 넘어가지 않는다 */
        if (!introDone) { if (e.cancelable) e.preventDefault(); return; }
        var t = e.touches[0], dy = t.clientY - ty, dx = t.clientX - tx;
        if (!tAxis && Math.max(Math.abs(dx), Math.abs(dy)) > 8) tAxis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
        if (tAxis === 'x') return;                                                 /* 가로 제스처(카드 넘기기)는 끝까지 그대로 둔다 */
        if (FAC.on >= 0) {                                                          /* 교수진 상세가 열려 있는 동안: 글이 넘치면 그 안에서 먼저 굴러간다 (한 번 굴러간 손짓은 끝까지 그 안에) */
          if (tIn || facScrolls(e.target, -dy)) { tIn = true; return; }
          if (TABS()) {                                                             /* 폰: 맨 위에서 아래로 끌면 닫힌다. 화면은 넘어가지 않는다 */
            if (e.cancelable) e.preventDefault();
            if (!tFired && dy > 40) { tFired = true; facClose(); }
            return;
          }
        }
        if (!dy && !tFired && (innerRoom(1) || innerRoom(-1))) return;              /* 화면보다 긴 챕터: 아직 방향을 모르는 첫 떨림을 막으면 아이폰은 그 손짓 내내 굴려 주지 않는다 */
        if (tIn || (!tFired && innerRoom(-dy))) { tIn = true; return; }             /* 화면보다 긴 챕터: 안에서 먼저 굴러간다. 한 번 굴러간 손짓으로는 넘어가지 않는다 */
        if (e.cancelable) e.preventDefault();                                       /* 첫 움직임부터 막아야 브라우저가 스크롤을 시작하지 않는다 */
        if (!tAxis || tFired || Math.abs(dy) <= 24) return;                         /* 스와이프 한 번에 한 걸음 (사용자 10-12: 폰에서 안 내려간다 — 브라우저 스크롤+스냅은 짧게 밀면 제자리로 튕겼다) */
        tFired = true; turn(dy < 0 ? 1 : -1);
      }, { passive: false });
      var tEnd = function(){ ty = null; tx = null; tFired = false; tSkip = false; tAxis = ''; };
      document.addEventListener('touchend', tEnd, { passive: true });
      document.addEventListener('touchcancel', tEnd, { passive: true });
      if (STATIC) window.__paging = { goTo: goTo };
    }
    /* ── 휠과 자판: 한 번 굴리면 한 화면 (사용자 10-26: 불친절 — 브라우저 스냅은 화면 반 넘게 굴리지 않으면 제자리로 튕겼다. 마우스 한 칸·트랙패드 살짝도 넘어가게).
       한 번 굴림(트랙패드 관성 포함)에 한 번만 — 0.2초 쉬었거나 방향을 바꿨거나, 관성 중에 다시 세게 밀면 다음 것.
       끝(04)까지 본 뒤 거꾸로는 단계를 되짚지 않고 챕터 단위로 (사용자 10-12): 챕터 중간이면 그 챕터 처음, 처음이면 앞 챕터 처음.
       손가락으로 쓰는 기기에도 듣게 한다 (2027-01-02): 화면을 만질 수 있는 노트북과 트랙패드 · 키보드를 붙인 아이패드는 휠과 화살표로 첫 화면을 벗어나지 못했다 ── */
    if (!ONLY) {
      var wq = { last: 0, fired: 0, dir: 0, acc: 0, prev: 0, armed: true };
      var stops = function(){                                                      /* 멈출 자리: 챕터마다 한 화면씩 (01 은 단계 수만큼) */
        var T = [], vh = VH();
        chapters.forEach(function(c){ var t = c.offsetTop, e = t + c.offsetHeight - vh; for (var y = t; y < e + vh - 4; y += vh) T.push(Math.min(y, e)); });
        return T;
      };
      window.addEventListener('wheel', function(e){
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        var now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? VH() : 1), ad = Math.abs(d), dir = d > 0 ? 1 : -1;
        if (!introDone) { wq.last = wq.fired = now; wq.prev = ad; wq.dir = dir; wq.armed = false; return; }   /* 굴려서 입장한 그 굴림(관성까지)으로는 첫 화면을 넘기지 않는다 */
        if (facScrolls(e.target, e.deltaY)) return;
        if (innerRoom(e.deltaY)) { wq.last = wq.fired = now; wq.prev = ad; wq.dir = dir; wq.acc = 0; wq.armed = false; return; }   /* 안에서 굴러가는 동안. 끝에 닿은 그 굴림으로는 넘어가지 않는다 */
        e.preventDefault();
        if (now - wq.last > 200 || dir !== wq.dir) { wq.acc = 0; wq.armed = true; wq.dir = dir; }
        else if (!wq.armed && ((now - wq.fired > 900 && ad >= 40) || (now - wq.fired > 450 && ad > 14 && ad > wq.prev * 1.6))) wq.armed = true;   /* 관성은 줄어들기만 한다 — 다시 커지면 손가락으로 또 민 것 */
        wq.last = now; wq.prev = ad; wq.acc += ad;
        if (!wq.armed || (wq.acc < 12 && Math.abs(e.wheelDeltaY || 0) < 120)) return;   /* 트랙패드 살짝 스친 건 무시, 마우스 한 칸(120)은 바로 */
        wq.armed = false;
        if (PAGED ? turn(dir) : page(dir)) wq.fired = now;
      }, { passive: false });
      window.addEventListener('keydown', function(e){                               /* 화살표·PageUp/Down·스페이스도 휠과 똑같이 한 화면씩 */
        var k = e.key, dir = k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey) ? 1 : k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey) ? -1 : 0;
        if (PAGED && introDone && (k === 'Home' || k === 'End') && !(e.target.closest && e.target.closest('input, textarea, select'))) { e.preventDefault(); goTo(k === 'Home' ? 0 : chapters.length - 1); return; }   /* 한 장씩 넘기는 기기에는 굴러갈 페이지가 없어 브라우저가 해 주지 못한다 */
        if (!dir || !introDone || e.altKey || e.metaKey || e.ctrlKey || (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) || (k === ' ' && e.target.closest && e.target.closest('button, a'))) return;
        if (FAC.on >= 0 && TABS() && FSCR) { e.preventDefault(); FSCR.scrollBy({ top: dir * FSCR.clientHeight * 0.8, behavior: reduce ? 'auto' : 'smooth' }); return; }   /* 상세가 화면을 채우고 있으면 그 글을 굴린다 */
        e.preventDefault(); if (innerRoom(dir)) chapters[active].scrollBy({ top: dir * chapters[active].clientHeight * 0.8, behavior: reduce ? 'auto' : 'smooth' }); else if (PAGED) turn(dir); else page(dir);
      });
    }
    function facScrolls(el, dy){                                                    /* 교수진 상세의 글이 그쪽으로 더 남아 있나 */
      return FAC.on >= 0 && el && el.closest && el.closest('.pfs') === FSCR && FSCR.scrollHeight > FSCR.clientHeight + 2 && (dy > 0 ? FSCR.scrollTop + FSCR.clientHeight < FSCR.scrollHeight - 1 : FSCR.scrollTop > 0);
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
    window.addEventListener('resize', function(){ resize(); measureWord(); tabRoles(); setFormation(active, false, true); if (HOLD === 1) reaim(); pick(); moveInd(active, true); });   /* 누르기를 기다리는 동안 창 크기가 바뀌면 (폰을 돌리거나 전체 화면) 테두리도 새 자리로 — 안 그러면 누르는 순간 로고가 튄다 */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ resize(); measureWord(); if (active !== 0) { setFormation(active, false, true); moveInd(active, true); } });
    if (S3D && document.fonts && document.fonts.load) Promise.all([document.fonts.load('600 100px Geist'), document.fonts.load('500 20px "Geist Mono"')]).then(function(){ WORD.ok = false; measureWord(); }, function(){});   /* 바닥 글자는 글꼴이 준비되면 다시 그린다 */
    enterHook = function(){ if (active === I3) motionEnter(I3, 1); };
    pick();
    if (/[?&]debug=1/.test(location.search)) window.__play = { boxes: boxes, isDone: function(){ return introDone; }, frameFor: frameFor, g: g, CH: CHAPTERS, bb: projectBBox, WH: function(){ return [W, H, HDR()]; } };   /* 검수용 */
    if (STATIC) { window.__scene = { look: function(ph, cast){ PH = ph; CASTQ = cast; CST.key = ''; CAST.now = eye.k = -1; eye.hit = -1e3; POOL.ran = 0; POOL.h.fill(0); POOL.v.fill(0); POOL.m.fill(0); return lastFrameT; }, at: function(){ return lastFrameT; }, g: g, boxes: boxes, frameFor: frameFor, state: function(){ return { active: active, W: W, H: H, SHELL: SHELL, g: g }; }, fac: function(k){ facOpen(k); setFormation(active, false, true); }, word: WORD }; var hq = location.search.match(/[?&]hover=(\d+),(\d+)/); if (hq) { ptr.x = +hq[1]; ptr.y = +hq[2]; ptr.m = ptr.qa = true; ptr.out = false; }   /* 검수용: 첫 화면에서 커서를 올린 모습 */ setTimeout(function(){ resize(); measureWord(); if (ONLY) { activate(IX[ONLY] || 0); var sq = (location.search.match(/[?&]step=(\d)/) || [])[1]; if (sq) window.scrollTo(0, chapters[active].offsetTop + (+sq) * VH()); } else { pick(); } setFormation(active, false, true); render(performance.now()); }, 400); }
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
    function showEmpty(fail){
      if (emptyEl && fail && !emptyEl.querySelector('button')) {                      /* DB 가 잠들었거나 끊긴 것을 '작품이 없다'고 말하지 않는다. 바로 다시 해 볼 수 있게 */
        emptyEl.innerHTML = '<span>작품을 불러오지 못했습니다.</span><button type="button" class="btn ghost">다시 불러오기</button>';
        emptyEl.querySelector('button').addEventListener('click', function(){ this.disabled = true; loadFeaturedWorks(); });
      } else if (emptyEl && fail) emptyEl.querySelector('button').disabled = false;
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
        var category = { installation: '설치', mapping: '매핑', animation: '애니메이션', vfx: 'VFX', game: '게임' }[String(w.category || '').toLowerCase()] || w.category || '';   /* 작품 페이지와 같은 이름으로 (portfolio.js 의 CAT) */
        var title = w.title || '(제목 없음)';
        var student = (w.student || '').replace(/\s*[·•,]\s*/g, ' · ');   /* 이름 사이: 'A·B' → 'A · B' (붙어 보였다) */
        var href = w.slug ? 'portfolio.html#/work/' + encodeURIComponent(w.slug) : 'portfolio.html#/works';
        var mediaHtml = w.image ? '<img src="' + esc(w.image) + '" alt="' + esc(title) + '" loading="lazy">'
          : w.video ? '<video src="' + esc(w.video) + '" muted loop playsinline' + (reduce ? ' preload="metadata"' : ' autoplay') + ' aria-hidden="true"></video>'
          : '<canvas class="thumb" data-seed="' + (w.seed || ((idx + 1) * 7 + 3)) + '" aria-hidden="true"></canvas>';
        return '<a class="card reveal" style="--i:' + (idx + 2) + '" href="' + href + '">' +
          '<div class="media">' + mediaHtml + '</div>' +
          '<span class="cs-caption ko">' + (category ? '<span>' + esc(category) + '</span>' : '') + (category && w.year ? ' · ' : '') + esc(w.year) + '</span>' +
          '<span class="title">' + esc(title) + '</span>' +
          '<span class="cs-caption ko">' + esc(student) + '</span>' +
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
        if (!cardsContainer.children.length) showEmpty(true);
      });
  }

  loadFeaturedWorks();
})();
