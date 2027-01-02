(function(start){ if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); })(function(){   /* anime.js(defer) 가 실행된 뒤에 시작 */
  'use strict';
  var D = window.PORTFOLIO_DATA || { works: [] };
  var app = document.getElementById('app');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mqPhone = window.matchMedia('(max-width:799px) and (min-height:481px), (max-width:519px)');   /* 폰 배치 (base.css 머리말의 기준과 글자까지 같게) */
  var Q = new URLSearchParams(location.search), STATIC = Q.get('static') === '1';   /* 검수용: ?static=1 → 진입 화면 생략·한 프레임만, &ang=라디안, &hot=타일번호 */
  var raf = 0;
  var AN = function(){ return STATIC ? null : window.anime; };                    /* anime.js 4.5 — 못 불러오면 null, 그땐 예전처럼 즉시 바뀐다 */
  function all(root, sel){ return Array.prototype.slice.call(root.querySelectorAll(sel)); }

  function getEmbedInfo(url){
    if (!url || typeof url !== 'string') return null;
    var u = url.trim(), m = u.match(/src=["']([^"']+)["']/i);
    if (m) u = m[1];
    var yt = u.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
    if (yt) return { type: 'youtube', embedUrl: 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?rel=0&modestbranding=1' };
    var vm = u.match(/vimeo\.com\/(?:video\/)?([0-9]+)(?:\/([a-zA-Z0-9]+))?/i);
    if (vm) return { type: 'vimeo', embedUrl: 'https://player.vimeo.com/video/' + vm[1] + (vm[2] ? '?h=' + vm[2] : '') };
    return null;
  }

  /* 자리표시 썸네일: 검정 위 밝은 픽셀 필드 (work.video → mp4/webm, work.image → jpg/gif 가 있으면 그것을 우선) */
  function media(work, w, h){
    if (work.video && !getEmbedInfo(work.video)) { var v = document.createElement('video'); v.src = work.video + (reduce && !work.image && !/#/.test(work.video) ? '#t=0.1' : ''); v.muted = true; v.loop = true; v.autoplay = !reduce; if (reduce) v.preload = 'metadata'; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); if (work.image) v.poster = work.image; return v; }
    if (work.image) { var im = document.createElement('img'); im.src = work.image; im.alt = work.title; im.loading = 'lazy'; im.decoding = 'async'; return im; }
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.width = w * 2; cv.height = h * 2; var g = cv.getContext('2d'); g.scale(2, 2);
    var seed = work.seed || 1; var rnd = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    var cols = Math.max(8, Math.round(w / 14)), rows = Math.max(6, Math.round(h / 14)), cw = w / cols, ch = h / rows;
    var ccx = cols * (0.3 + rnd() * 0.4), ccy = rows * (0.3 + rnd() * 0.4), rr = Math.min(cols, rows) * (0.4 + rnd() * 0.22), stripes = 2 + Math.floor(rnd() * 4), ang = rnd() * Math.PI;
    var pal = ['rgba(244,244,242,.22)', 'rgba(244,244,242,.42)', 'rgba(244,244,242,.68)', 'rgba(244,244,242,.95)'];
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var dx = c + 0.5 - ccx, dy = r + 0.5 - ccy, d = Math.sqrt(dx*dx + dy*dy);
      var band = Math.sin((dx * Math.cos(ang) + dy * Math.sin(ang)) * stripes * 0.9 + d * 0.5);
      var on = d < rr ? band > -0.35 : (d < rr + 3 && band > 0.55 && rnd() > 0.35);
      if (!on) continue;
      var shade = Math.max(0, Math.min(3, Math.floor((1 - d / (rr + 3)) * 3 + rnd() * 1.2)));
      g.fillStyle = pal[shade]; g.fillRect(c * cw + 0.5, r * ch + 0.5, cw - 1, ch - 1);
    }
    return cv;
  }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function safeUrl(u){ return /^https?:\/\//i.test(u || '') ? esc(u) : '#'; }   /* 관리자 입력 링크: javascript: 같은 주소는 막는다 */
  function frame(work, cls, caption, index, protect){
    var f = document.createElement('figure'); f.className = 'frame' + (cls ? ' ' + cls : '');
    var well = document.createElement('div'); well.className = 'well' + (protect ? ' protect' : '');
    well.appendChild(media(work, cls === 'r219' ? 840 : cls === 'r45' ? 400 : 640, cls === 'r219' ? 360 : cls === 'r45' ? 500 : 360)); f.appendChild(well);
    if (caption || index) { var fc = document.createElement('figcaption'); fc.innerHTML = '<span>' + esc(caption || '') + '</span><span>' + esc(index || '') + '</span>'; f.appendChild(fc); }
    return f;
  }
  function fit(f, w){ var m = f.querySelector('img,video'); if (m && w.ratio) m.style.aspectRatio = 'auto ' + w.ratio[0] + ' / ' + w.ratio[1]; return f; }   /* 그림은 자르지 않고 제 비율로. 오기 전에는 적힌 비율로 자리를 잡아 둔다 */
  /* 분야는 DB 에 영어로 들어 있다 (submit.js 의 CATS) → 화면에는 한국어로 (영어판은 i18n-en.js) */
  var CAT = { all: '전체', installation: '설치', mapping: '매핑', animation: '애니메이션', vfx: 'VFX', game: '게임' };
  function cat(c){ return esc(CAT[String(c).toLowerCase()] || c || ''); }
  function rowItem(w){ return '<a class="row-item" href="#/work/' + esc(w.slug) + '"><span class="n">' + w.n + '</span><span class="t">' + esc(w.title) + '</span><span class="m"><span>' + esc(w.student) + '</span><span>' + cat(w.meta) + '</span></span></a>'; }
  function lines(v){ return String(v || '').split('\n').map(function(t){ return t.trim(); }).filter(Boolean).map(esc).join('\n'); }
  function pad3(n){ return ('00' + n).slice(-3); }
  function tab(on, href, text, n){ return '<a class="' + (on ? 'is-active" aria-current="true' : '') + '" href="' + href + '">' + text + (n === undefined ? '' : '<sup>' + n + '</sup>') + '</a>'; }
  function snav(on){ return window.studentsNav ? window.studentsNav(on, true) : ''; }   /* Students 하위 메뉴 (chrome.js). 전시장과 상세에는 두지 않는다 */

  /* 사람들 (공개된 포트폴리오). 작품의 만든 사람들(credits 의 id)과 주소(#/by/<handle>)로 찾는다 — 주소에서 온 글자가 열쇠라서 물려받은 것(constructor …)이 없는 빈 객체에 담는다.
     회원 표가 없는 옛 데이터베이스에서는 늘 비어 있다: 작품 상세에는 이름만 나오고 사람들 탭은 비었다고 알려 준다 */
  var KIND = (window.PortfolioAPI || {}).KINDS || { student: '재학생', alumni: '졸업생', faculty: '교수·조교' };
  var MAIL = /^[^@\s?&#%]+@[^@\s?&#%]+\.[^@\s?&#%]+$/;                               /* mailto: 에 제목이나 받는 사람을 덧붙인 주소는 받지 않는다 */
  var byId = Object.create(null), byHandle = Object.create(null);
  function setPeople(list){
    D.people = (Array.isArray(list) ? list : []).filter(function(p){ return p && p.id && p.handle; });
    byId = Object.create(null); byHandle = Object.create(null);
    D.people.forEach(function(p){ byId[p.id] = p; byHandle[p.handle] = p; });
  }
  setPeople(D.people);
  /* 한 사람의 작품: 만든 사람들에 올라 있거나 직접 올린 것. 그 작품에서 맡은 역할을 함께 돌려준다.
     새것부터 — 줄에 보이는 것이 제작 연도라 연도가 늦은 것이 위, 같은 해면 나중에 올린 것이 위 (목록은 올린 순서로 온다) */
  function worksOf(p){
    return D.works.map(function(w, i){
      var c = (w.credits || []).filter(function(x){ return x && x.id === p.id; })[0];
      return c || w.owner === p.id ? { w: w, role: c && c.role || '', y: parseInt(w.year, 10) || 0, i: i } : null;
    }).filter(Boolean).sort(function(a, b){ return b.y - a.y || b.i - a.i; });
  }

  /* ── 홈: 전시장 (2026-12-27 — 사용자: 첫 입장 화면의 느낌은 살리되, 3D 갤러리처럼 작품이 걸려 있게)
     검은 원형 전시장. 둥근 벽에 작품이 줄로 걸려 있고, 바닥에 비치고, 바닥에는 로고와 Students 가 누워 있다 (홈 첫 화면의 무대와 같은 문법).
     벽은 예전 궤도처럼 천천히 흐르고, 휠·터치가 속도와 방향을 바꾼다 (조작은 그대로). 좌우 화살표는 한 칸씩, 탭으로 고른 작품은 가운데로 온다.
     실제 원근(CSS 3D)으로 그린다. 방은 열두 모 기둥이고 칸(bay) 하나가 벽 조각 한 장이다. 세로 벽이 수평 바닥에 비친 상은 같은 면을 바닥 아래로 이어 붙인 것이므로,
     칸마다 벽 조각을 뒤집은 사본(.g-mirror)을 바로 아래에 붙여 비친 상으로 쓴다. 프레임마다 바뀌는 값은 보이는 칸의 회전(transform)뿐이라 합성 단계에서만 움직인다 */
  var TAU = Math.PI * 2;
  var spin = { vel: 0, ang: 0, last: 0, rest: 0, dir: 1, to: null, step: 0, per: TAU };    /* ang: 벽이 흐른 각 (+ = 왼쪽으로 흐른다 = 다음 작품이 오른쪽에서 들어온다). dir: 손대지 않을 때 흐르는 방향. to: 가운데로 데려올 목표 각. step: 칸 사이 각. per: 작품이 한 번씩 다 지나가는 각 */
  var relayout = null;                                                            /* 창 크기가 바뀌면 전시장 치수를 다시 잰다 (홈 화면일 때만) */
  function nearAng(t){ var p = spin.per, d = (t - spin.ang) % p; if (d > p / 2) d -= p; if (d < -p / 2) d += p; return spin.ang + d; }   /* 같은 자리를 가리키는 각 중 지금 각에서 가장 가까운 값 */
  /* 바닥에 비칠 사본: 그림은 같은 주소를 한 번 더 쓰고, 자리표시 캔버스는 베껴 그리고, 영상은 작은 캔버스에 프레임을 옮겨 그린다 (영상을 두 번 틀지 않는다) */
  function mirrorOf(m, ar){
    if (m.tagName === 'IMG') { var im = document.createElement('img'); im.src = m.src; im.alt = ''; im.decoding = 'async'; return im; }
    var c = document.createElement('canvas');
    if (m.tagName === 'CANVAS') { c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0); return c; }
    c.width = 256; c.height = Math.max(2, Math.round(256 / ar)); c._v = m; return c;
  }
  function none(){ return D.state === 'wait' ? '작품을 불러오는 중입니다.' : D.state === 'fail' ? '작품을 불러오지 못했습니다.' : '아직 공개된 학생 작품이 없습니다. 작품이 승인되면 이곳에 소개됩니다.'; }   /* 걸 작품이 없을 때의 한 줄 */
  function again(){ return D.state === 'fail' ? '<button type="button" class="btn ghost" data-again>다시 불러오기</button>' : ''; }
  function Home(){
    cancelAnimationFrame(raf);
    document.body.classList.add('is-home');
    app.innerHTML = '<section class="home gal" id="home"><div class="g-stage"><div class="g-cam"><div class="g-ring" id="gring"></div></div>' +
      '<div class="g-cam"><h1 class="g-floor"><svg aria-hidden="true"><use href="#logo"/></svg><span>Students</span></h1></div></div>' +
      (D.works.length ? '' : '<div class="g-empty" role="status"><p>' + none() + '</p>' + again() + '</div>') +
      '<div class="g-bar shell" id="gbar"><span class="g-links"><a class="tlink" href="#/works">작품</a><a class="tlink" href="#/people">사람들</a></span>' + (D.works.length > 1 ? '<span class="g-steps"><button type="button" data-step="-1" aria-label="이전 작품"><svg class="i"><use href="#arrow-left"/></svg></button><button type="button" data-step="1" aria-label="다음 작품"><svg class="i"><use href="#arrow-right"/></svg></button></span>' : '<span></span>') + '<a class="tlink" data-acct href="/account">로그인</a></div></section>';
    var home = document.getElementById('home'), ring = document.getElementById('gring');
    var stage = home.querySelector('.g-stage'), cams = all(home, '.g-cam'), floor = home.querySelector('.g-floor');
    var STEP = TAU / 12;                                                    /* 칸 사이 각. 방은 늘 열두 모 기둥이고, 작품은 그 벽을 따라 흐른다 — 작품이 몇 점이든 같은 구도 */
    var works = D.works.slice(0, 15), real = works.length;
    if (real && real < 6) { var one = works, rep = Math.ceil(6 / real); works = []; while (rep--) works = works.concat(one); }   /* 작품이 적으면 되풀이해 보이는 벽을 채운다 (사용자 2026-09-28: DB 작품이 3개뿐이라 휑했다) */
    var N = works.length, PER = N * STEP, bays = [];                                   /* PER: 작품이 한 번씩 다 지나가는 각. 화면 밖(옆·뒤)에서 이어 붙으므로 한 바퀴(360°)와 달라도 된다 */
    var ratios = [[16, 10], [4, 5], [3, 2], [1, 1], [16, 9], [4, 5], [16, 10], [5, 4]];   /* 작품마다 다른 화면비 (data 의 ratio:[w,h] 로 덮어쓸 수 있음) */
    spin.step = STEP; spin.per = PER || TAU; spin.to = null; spin.look = false;
    all(home, '[data-step]').forEach(function(b){ b.addEventListener('click', function(){ stepBy(+b.getAttribute('data-step')); }); });
    works.forEach(function(w, i){
      var r = (w.ratio && w.ratio.length === 2) ? w.ratio : ratios[i % ratios.length], ar = r[0] / r[1];
      var m = media(w, 560, Math.round(560 / ar)); if (m.tagName === 'IMG') m.loading = 'eager';   /* 아직 안 보이는 칸의 그림도 미리 받아 둔다 — 흘러 들어올 때 비어 있지 않게 */
      var bay = document.createElement('div'); bay.className = 'g-bay';
      bay.innerHTML = '<div class="g-wall"><i class="g-wash"></i><a class="g-work" href="#/work/' + esc(w.slug) + '"><span class="g-pic"></span><span class="g-label"><b>' + esc(w.n || '') + '</b><span>' + esc(w.title || '') + '</span>' + (w.student ? '<i>' + esc(w.student) + '</i>' : '') + '</span></a></div>' +
        '<div class="g-mirror" aria-hidden="true"><i class="g-wash"></i><span class="g-work"><span class="g-pic"></span></span></div>';
      var a = bay.querySelector('a.g-work'), mm = mirrorOf(m, ar);
      a.setAttribute('aria-label', w.title + (w.student ? ' — ' + w.student : '')); if (i >= real) { a.setAttribute('aria-hidden', 'true'); a.tabIndex = -1; }   /* 되풀이한 칸은 화면 읽기·탭 이동에서 뺀다 */
      a.querySelector('.g-pic').appendChild(m); bay.querySelector('.g-mirror .g-pic').appendChild(mm);
      var b = { el: bay, a: a, ma: bay.querySelector('.g-mirror .g-work'), ar: ar, kw: ar >= 1.4 ? 0.8 : ar >= 1 ? 0.62 : 0.52, i: i, v: m.tagName === 'VIDEO' ? m : null, mc: mm._v ? mm : null, on: null, tr: '', op: '' };
      a.addEventListener('mouseenter', function(){ home.classList.add('is-hot'); bay.classList.add('hot'); spin.look = true; });      /* look: 작품을 보고 있는 동안에는 벽이 저절로 흐르지 않는다 — 누르려는 작품이 커서 밑에서 달아나지 않게 */
      a.addEventListener('mouseleave', function(){ home.classList.remove('is-hot'); bay.classList.remove('hot'); spin.look = false; });
      a.addEventListener('focus', function(){ if (a.matches && a.matches(':focus-visible')) { spin.to = nearAng(i * STEP); spin.look = true; } });   /* 탭으로 옮겨 가면 그 작품이 가운데로 온다 */
      a.addEventListener('blur', function(){ spin.look = false; });
      ring.appendChild(bay); bays.push(b);
    });
    /* 치수: 화면 px 로 정하고 맞은편 벽의 배율(S0)로 나눠 세계 px 로 바꾼다. 눈은 방 가운데에서 DC 만큼 물러서 맞은편 벽을 본다 */
    var G = {};
    function layout(){
      var W = window.innerWidth, H = window.innerHeight, small = mqPhone.matches;
      var S0 = 0.8, P = H * (small ? 1.05 : 1.2);                                      /* S0: 맞은편(가장 먼) 칸이 그려지는 배율 — 그림에는 영향이 없고 층의 해상도만 정한다 (가까운 옆 칸이 흐려지지 않을 만큼만 크게). P: 원근 거리 — 작을수록 광각 */
      var sbw = small ? W * 0.84 : Math.max(300, Math.min(W * 0.29, H * 0.52));   /* 맞은편 칸의 화면상 너비 */
      var bw = sbw / S0, Rr = bw / (2 * Math.tan(STEP / 2)), DC = P / S0 - Rr, ks = small ? 1.12 : 1;      /* ks: 좁은 화면에서는 작품이 칸을 더 채운다 (옆 작품이 화면 끝에 살짝 걸리게) */
      var hcap = Math.min(H * (small ? 0.36 : 0.31), sbw * 0.65), gap = small ? 34 : 40;   /* 맞은편 벽에서 잰 값(화면 px): 작품 높이의 한도 · 작품 아래 이름표가 들어갈 틈 */
      var yc = H * (small ? 0.39 : 0.44), yf = yc + hcap / 2 + gap;                    /* 작품 가운데 · 바닥선이 화면에 놓이는 자리 */
      var hc = (yf - yc) / S0, E = hc / 0.97, y0 = yc - (E - hc) * S0, wallH = (yf - H * 0.04) / S0;   /* hc: 작품 가운데 높이. E: 눈높이 (작품 가운데보다 살짝 위). y0: 화면에서 눈높이가 놓이는 자리. wallH: 벽 높이 (화면 위 끝까지) */
      G = { W: W, H: H, one: small, P: P, R: Rr, D: DC, Rc: Rr / Math.cos(STEP / 2), tz: ') translateZ(' + (-Rr).toFixed(1) + 'px)' };
      stage.style.perspective = P.toFixed(1) + 'px'; stage.style.perspectiveOrigin = '50% ' + y0.toFixed(1) + 'px';
      cams.forEach(function(c){ c.style.top = y0.toFixed(1) + 'px'; c.style.transform = 'translateZ(' + (P - DC).toFixed(1) + 'px)'; });
      ring.style.transform = 'translateY(' + E.toFixed(1) + 'px)';                     /* 벽과 비친 상이 만나는 줄 = 바닥 */
      home.style.setProperty('--lf', (12 / S0).toFixed(2) + 'px');                     /* 벽에 붙은 글자: 맞은편 벽에서 12px 로 보이게 */
      bays.forEach(function(b){
        var wh = Math.min(bw * Math.min(0.92, b.kw * ks) / b.ar, hcap / S0), ww = wh * b.ar, top = wallH - hc - wh / 2;
        b.el.style.left = (-bw / 2).toFixed(1) + 'px'; b.el.style.top = (-wallH).toFixed(1) + 'px'; b.el.style.width = bw.toFixed(1) + 'px'; b.el.style.height = (wallH * 2).toFixed(1) + 'px';
        b.el.style.setProperty('--wy', (top + wh * 0.36).toFixed(1) + 'px'); b.el.style.setProperty('--wire', top.toFixed(1) + 'px');
        [b.a, b.ma].forEach(function(el){ el.style.width = ww.toFixed(1) + 'px'; el.style.marginLeft = (-ww / 2).toFixed(1) + 'px'; el.style.top = top.toFixed(1) + 'px'; el.firstChild.style.height = wh.toFixed(1) + 'px'; });
        b.on = null; b.tr = '';
      });
      /* 바닥 글자 (홈 첫 화면의 눕힌 전공명과 같은 문법): 객석 쪽 끝이 화면 아래 yn 자리에 오고, 그 끝의 화면상 너비가 wn 이 되게 눕힌다 */
      var yn = Math.min(H * (small ? 0.86 : 0.905), H - 58), wn = small ? W * 0.62 : Math.min(W * 0.44, H * 0.74), zn = E * P / (yn - y0);
      floor.style.fontSize = '100px'; var nat = floor.offsetWidth || 620, FK = 2.4;         /* FK: 바닥 글자는 눈에 가까워 확대되어 보이므로, 그만큼 크게 그려 두고 줄여 놓는다 (확대되어 흐려지지 않게) */
      floor.style.fontSize = (100 * FK * (wn * zn / P) / nat).toFixed(2) + 'px';
      floor.style.transform = 'translate3d(0,' + E.toFixed(1) + 'px,' + (DC - zn).toFixed(1) + 'px) rotateX(90deg) scale(' + (1 / FK).toFixed(4) + ') translate(-50%,-100%)';
    }
    layout(); relayout = layout;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if (relayout === layout) layout(); });   /* 글꼴이 늦게 오면 바닥 글자의 너비가 달라진다 */
    spin.last = performance.now(); spin.rest = spin.last + 1500;                       /* rest: 가운데에 멈춘 때 (첫 작품은 조명이 켜지는 동안을 더 준다) */
    if (STATIC) { spin.ang = parseFloat(Q.get('ang') || '0') || 0; var hi = parseInt(Q.get('hot') || '-1', 10); if (bays[hi]) { bays[hi].el.classList.add('hot'); home.classList.add('is-hot'); } }
    /* 첫 등장: 조명이 맞은편 가운데부터 양옆으로 켜지고(lit), 벽이 조금 흘러 들어와 멈춘다(k) */
    var ent = { k: 1, lit: 1 }, A0 = AN(), tick = 0;
    if (A0 && !reduce) {
      ent.k = 0; ent.lit = 0; floor.style.opacity = '0';
      A0.animate(ent, { k: 1, duration: 2400, ease: 'out(4)', delay: 120 });
      A0.animate(ent, { lit: 1, duration: 1900, ease: 'linear', delay: 120 });
    }
    function frameFn(now){
      var dt = Math.min(0.05, (now - spin.last) / 1000); spin.last = now; tick++;
      var one = G.one, base = (reduce || STATIC || one || spin.look || spin.hand) ? 0 : (TAU / 150) * spin.dir;   /* 손대지 않으면 12.5초에 한 칸 */
      /* 좁은 화면에는 작품이 하나만 들어온다 → 흐르게 두면 반씩 잘린 두 점을 보는 때가 많아서, 한 점씩 가운데 세우고 4초 뒤 다음으로 (밀면 가까운 작품에서 멈춘다). 한 번이라도 직접 넘겼으면 그 뒤로는 저절로 넘어가지 않는다 */
      if (one && !STATIC && spin.to === null && tY === null && Math.abs(spin.vel) < 0.5) {
        var at = spin.ang / STEP, near1 = Math.round(at + (Math.abs(spin.vel) > 0.08 ? 0.3 * (spin.vel > 0 ? 1 : -1) : 0));
        if (Math.abs(at - near1) > 0.002) spin.to = near1 * STEP; else if (!reduce && !spin.hand && !spin.look && now - spin.rest > 4000) spin.to = (near1 + spin.dir) * STEP;
      }
      if (reduce && spin.to !== null) { spin.ang = spin.to; spin.to = null; spin.vel = 0; spin.rest = now; }      /* 동작 줄이기: 미끄러지지 않고 바로 그 작품 */
      if (spin.to !== null) { var dd = spin.to - spin.ang, om = 4.4; spin.vel += (om * om * dd - 2 * om * spin.vel) * dt; spin.ang += spin.vel * dt; if (Math.abs(dd) < 0.001 && Math.abs(spin.vel) < 0.004) { spin.ang = spin.to; spin.to = null; spin.vel = 0; spin.rest = now; } }   /* 되튀지 않는 용수철 */
      else { spin.ang += (base + spin.vel) * dt; spin.vel *= Math.pow(0.25, dt); }    /* 휠·터치로 얻은 속도는 2초쯤에 걸쳐 사라진다 */
      var ang = spin.ang - (1 - ent.k) * 0.55 * spin.dir, lt = ent.lit * 1.9, hw = G.W / 2 + 4, near = G.P * 0.08;
      bays.forEach(function(b){
        var a = ang - b.i * STEP; a -= PER * Math.round(a / PER);                       /* 이 칸이 맞은편 가운데에서 얼마나 돌아가 있는지 (−PER/2 … PER/2). + 는 왼쪽 */
        /* 이 칸의 두 모서리가 화면 어디에 떨어지는지 — 눈앞에 있고 화면에 걸치는 칸만 켠다. 안 보이는 칸의 영상은 멈춘다 */
        var z1 = G.D + G.Rc * Math.cos(a - STEP / 2), z2 = G.D + G.Rc * Math.cos(a + STEP / 2);
        var vis = Math.abs(a) < 2.2 && z1 > near && z2 > near && G.R + G.D * Math.cos(a) > 0;
        if (vis) { var x1 = -G.Rc * Math.sin(a - STEP / 2) * G.P / z1, x2 = -G.Rc * Math.sin(a + STEP / 2) * G.P / z2; vis = Math.min(x1, x2) < hw && Math.max(x1, x2) > -hw; }
        if (vis !== b.on) {
          b.on = vis; b.el.style.visibility = vis ? 'visible' : 'hidden';
          if (b.v && !reduce) { if (vis) { var pr0 = b.v.play(); if (pr0 && pr0.catch) pr0.catch(function(){}); } else b.v.pause(); }
        }
        if (!vis) return;
        var tr = 'rotateY(' + a.toFixed(5) + 'rad' + G.tz; if (tr !== b.tr) { b.tr = tr; b.el.style.transform = tr; }
        var op = ''; if (ent.lit < 1) { var o = Math.max(0, Math.min(1, (lt - 0.24 * Math.abs(a) / STEP) / 0.75)); op = (o * o * (3 - 2 * o)).toFixed(3); }
        if (op !== b.op) { b.op = op; b.el.style.opacity = op; }
        if (b.mc && tick % 3 === 0 && b.v.readyState >= 2) { try { b.mc.getContext('2d').drawImage(b.v, 0, 0, b.mc.width, b.mc.height); } catch (e) {} }
      });
      if (ent.lit < 1) floor.style.opacity = Math.max(0, Math.min(1, (lt - 0.6) / 1.1)).toFixed(3); else if (floor.style.opacity) floor.style.opacity = '';
      if (!STATIC) raf = requestAnimationFrame(frameFn);
    }
    if (STATIC) frameFn(spin.last + 16); else raf = requestAnimationFrame(frameFn);
  }
  window.addEventListener('resize', function(){ if (relayout && document.body.classList.contains('is-home')) relayout(); });
  /* 휠: 아래로 굴리면 벽이 왼쪽으로 흐르고(다음 작품이 들어온다), 위로 굴리면 반대로. 터치: 쓸어 넘긴 방향으로. 마지막으로 민 방향이 그 뒤의 느린 흐름 방향이 된다 */
  function push(v){ spin.to = null; spin.vel = Math.max(-1.6, Math.min(1.6, spin.vel + v)); spin.hand = mqPhone.matches; if (Math.abs(v) > 0.003) spin.dir = v > 0 ? 1 : -1; }   /* hand: 손으로 골라 세운 작품에 머문다 (컴퓨터에서 굴리면 다시 흐른다) */
  function stepBy(n){ spin.to = (Math.round((spin.to !== null ? spin.to : spin.ang) / spin.step) + n) * spin.step; spin.dir = n; spin.hand = true; }   /* 한 칸씩: 아래의 화살표 단추와 자판의 좌우 화살표 (+ = 다음 작품) */
  function onWall(){ return document.body.classList.contains('is-home'); }
  window.addEventListener('wheel', function(e){
    if (!onWall() || e.ctrlKey) return;                                             /* ctrlKey: 트랙패드의 두 손가락 확대 — 브라우저에 맡긴다 */
    e.preventDefault(); var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; push((e.deltaMode === 1 ? d * 16 : d) * 0.0016);   /* 벽은 옆으로 흐르니 옆으로 미는 손짓도 받는다 */
  }, { passive: false });
  /* 손가락: 넓은 화면에서는 미는 대로 흐르고, 한 점씩 보는 폰에서는 작품이 손가락을 따라오다가 놓으면 다음 작품에 선다 (한 번에 한 점 — 전에는 조금 세게 밀면 두 점씩 지나갔다). 두 손가락은 확대 */
  var tY = null, tX = null, tD = 0, tI = 0;
  window.addEventListener('touchstart', function(e){ if (e.touches.length > 1) { tY = null; return; } var t = e.touches[0]; tY = t.clientY; tX = t.clientX; tD = 0; tI = Math.round((spin.to !== null ? spin.to : spin.ang) / (spin.step || 1)); }, { passive: true });
  window.addEventListener('touchmove', function(e){
    if (!onWall() || tY === null || (window.visualViewport && visualViewport.scale > 1.02)) return;
    var t = e.touches[0], d = tY - t.clientY + tX - t.clientX; tY = t.clientY; tX = t.clientX; e.preventDefault();
    if (!mqPhone.matches) return push(d * 0.008);
    tD += d; spin.to = null; spin.vel = 0; spin.hand = true; spin.ang += d / (window.innerWidth * 0.84) * spin.step;
  }, { passive: false });
  ['touchend', 'touchcancel'].forEach(function(n){ window.addEventListener(n, function(){
    if (tY !== null && onWall() && mqPhone.matches && Math.abs(tD) > 4) { var k = Math.abs(tD) > 24 ? (tD > 0 ? 1 : -1) : 0; spin.to = (tI + k) * spin.step; if (k) spin.dir = k; }
    tY = null;
  }, { passive: true }); });
  window.addEventListener('keydown', function(e){
    if (!onWall() || !spin.step || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    stepBy(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault();
  });

  /* 목록 옆 미리보기: 새 작품을 위에 겹쳐 흐림에서 또렷하게 (0.32초), 다 나타나면 아래 것을 치운다. 작품 목록과 사람들이 함께 쓴다 */
  function peeker(pv){
    return function(w){
      if (!w) { pv.classList.remove('is-on'); pv.removeAttribute('data-slug'); return; }   /* 보여 줄 작품이 없으면 비운다 (아직 작품이 없는 사람) */
      if (pv.getAttribute('data-slug') === w.slug) return; pv.setAttribute('data-slug', w.slug);
      var f = fit(frame(w, 'peek'), w), old = all(pv, ':scope > .frame'), A = AN();
      if (!pv.classList.contains('is-on')) { old.forEach(function(o){ pv.removeChild(o); }); old = []; }   /* 비워 둔 동안 남아 있던 것은 보이지 않으니 그냥 치운다 */
      pv.appendChild(f); pv.classList.add('is-on');
      if (!old.length) return;
      var drop = function(){ old.forEach(function(o){ if (o.parentNode) o.parentNode.removeChild(o); }); };
      if (!A || reduce) return drop();
      A.animate(old, { opacity: 0, duration: 260, ease: 'out(2)' });                 /* 비율이 다른 그림이 아래로 비어져 나오지 않게 */
      A.animate(f, { opacity: [0, 1], filter: ['blur(8px)', 'blur(0px)'], scale: [1.015, 1], duration: 320, ease: 'out(3)', onComplete: function(){ drop(); f.removeAttribute('style'); } });
    };
  }

  /* ── works: 큰 프레임 세로 스택 ── */
  /* works: 재학생 | 졸업생 두 구역 (사용자 2026-09-30). 주소 #/works/<current|alumni>/<분야> — 예전 #/works/<분야> 는 재학생으로 */
  var ZONES = [['current', '재학생'], ['alumni', '졸업생']];
  function Works(a, b){
    cancelAnimationFrame(raf); document.body.classList.remove('is-home');
    var isZ = a === 'current' || a === 'alumni', zone = isZ ? a : 'current', filter = (isZ ? b : a) || 'all';
    var pool = D.works.filter(function(w){ return (w.zone || 'current') === zone; });
    var metas = ['all'].concat(pool.map(function(w){ return w.meta; }).filter(function(m, i, a2){ return a2.indexOf(m) === i; }));
    var list = pool.filter(function(w){ return filter === 'all' || w.meta === filter; });
    app.innerHTML = '<section class="page shell">' + snav('works') + '<p class="mono kicker">04 — Students</p><div class="head"><h1 class="h1">' + (D.statement || []).map(function(t){ return '<span class="ln"><span>' + esc(t) + '</span></span>'; }).join('') + '</h1><div class="acts"><a class="btn ghost" href="/submit.html">작품 게시하기 <svg class="i"><use href="#arrow-up-right"/></svg></a></div></div>' +
      '<div class="pick"><nav class="zones" aria-label="구분">' + ZONES.map(function(z){ return tab(z[0] === zone, '#/works/' + z[0], z[1], D.works.length || !D.state ? D.works.filter(function(w){ return (w.zone || 'current') === z[0]; }).length : undefined); }).join('') + '</nav>' +
      (metas.length > 2 ? '<nav class="filters" aria-label="분야">' + metas.map(function(m){ return tab(m === filter, '#/works/' + zone + '/' + esc(m), cat(m)); }).join('') + '</nav>' : '') + '</div>' +   /* 분야가 하나뿐이면 고를 것이 없다 */
      '<div class="works-grid"><div class="rows" id="rows">' + list.map(rowItem).join('') + (list.length ? '' : '<p class="none">' + (D.state === 'wait' || D.state === 'fail' ? none() + again() : pool.length ? '이 분야의 작품이 아직 없습니다.' : (zone === 'alumni' ? '졸업생' : '재학생') + ' 작품이 아직 없습니다.') + '</p>') + '</div><div class="preview" id="preview"></div></div></section>';
    var peek = peeker(document.getElementById('preview'));
    peek(list[0]);                                                                    /* 처음부터 첫 작품을 보여 준다 */
    Array.prototype.forEach.call(document.querySelectorAll('#rows .row-item'), function(a){
      var show = function(){ peek(D.works.filter(function(x){ return '#/work/' + x.slug === a.getAttribute('href'); })[0]); };
      a.addEventListener('mouseenter', show); a.addEventListener('focus', show);   /* 키보드로 옮겨 다녀도 미리보기 */
    });
  }

  /* ── 상세 ── */
  function Work(slug){
    cancelAnimationFrame(raf); document.body.classList.remove('is-home');
    var w = D.works.filter(function(x){ return x.slug === slug; })[0]; if (!w) { Works(); return; }   /* 내려간 작품의 주소면 목록으로 (전에는 첫 작품이 대신 나왔다) */
    document.title = w.title + (w.student ? ' — ' + w.student : '');
    var more = D.works.filter(function(x){ return x.slug !== w.slug; }).slice(0, 3);
    var embed = getEmbedInfo(w.video_url || w.video);
    var hasVideo = Boolean(embed || (w.video && !getEmbedInfo(w.video)));
    var facts = [['규격과 재료', lines(w.dimensions)], ['도구', (w.tools || []).map(esc).join(', ')], ['전시', lines(w.exhibition)]].filter(function(f){ return f[1]; });
    var text = (w.statement ? '<h3>' + esc(w.statement) + '</h3>' : '') + (w.paragraphs || []).map(function(p){ return '<p>' + esc(p) + '</p>'; }).join('');
    var about = text ? '<section class="section"><h2 class="sub">작품 소개</h2><div class="prose">' + text + '</div></section>' : '';
    var clip = hasVideo ? '<section class="section"><h2 class="sub">영상</h2><div id="second"></div></section>' : '';
    var info = facts.length ? '<section class="section"><h2 class="sub">작품 정보</h2><dl class="facts">' + facts.map(function(f){ return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl></section>' : '';
    /* 만든 사람들: 이름 · 맡은 역할 · 연락하기 — 연락으로 이어지는 길이 여기서 시작한다. 포트폴리오가 공개된 사람은 이름이 그리로 가고, 연락을 받는 사람에게만 연락하기가 붙는다.
       만든 사람들이 적히지 않은 옛 작품에는 이 구역이 없다 (제목 아래의 이름뿐) */
    var crew = (w.credits || []).map(function(c){
      var p = c && c.id && byId[c.id]; if (!p && !(c && c.name)) return '';
      var role = '<span class="role">' + esc(c.role || '') + '</span>';
      return p ? '<li><a class="who hit" href="#/by/' + esc(p.handle) + '">' + esc(p.name) + '</a>' + role + (p.open ? '<a class="tlink" href="/contact?to=' + encodeURIComponent(p.handle) + '&amp;work=' + encodeURIComponent(w.slug) + '">연락하기</a>' : '') + '</li>'
        : '<li><span class="who">' + esc(c.name) + '</span>' + role + '</li>';
    }).join('');
    var by = crew ? '<section class="section"><h2 class="sub">만든 사람들</h2><ul class="crew">' + crew + '</ul></section>' : '';
    var beside = Boolean(w.image && w.ratio && w.ratio[1] >= w.ratio[0] && (about || by || info));   /* 세로·정사각 작품은 넓은 화면에서 오른쪽이 비므로 글을 그 옆에 둔다 */
    app.innerHTML = '<section class="page shell"><a class="back tlink" href="' + esc(lastList || '#/works' + (w.zone === 'alumni' ? '/alumni' : '')) + '"><svg class="i"><use href="#arrow-left"/></svg>작품 목록</a>' +
      '<div class="work-head"><h1 class="h1"><span class="ln"><span>' + esc(w.title) + '</span></span></h1><p class="work-by"><span>' + esc(w.student) + '</span>' + (w.meta ? ' · <span>' + cat(w.meta) + '</span>' : '') + (w.year ? ' · ' + esc(w.year) : '') + '</p></div>' +
      (beside ? '<div class="beside"><div id="hero"></div><div>' + about + by + info + '</div></div>' + clip : '<div id="hero"></div>' + about + by + clip + info) +
      (more.length ? '<section class="more"><h2 class="sub">다른 작품</h2><div class="rows">' + more.map(rowItem).join('') + '</div></section>' : '') + '</section>';
    var heroWork = w.image ? Object.assign({}, w, { video: null }) : w;
    document.getElementById('hero').appendChild(fit(frame(heroWork, 'full'), w));
    if (embed) {
      var secEl = document.getElementById('second');
      if (secEl) {
        var fig = document.createElement('figure'); fig.className = 'frame';
        fig.innerHTML = '<div class="well" style="aspect-ratio:16/9;position:relative;background:#000;overflow:hidden">' +
          '<iframe src="' + esc(embed.embedUrl) + '" title="' + esc(w.title) + '" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>' +
          '</div>';
        secEl.appendChild(fig);
      }
    } else if (w.video) {
      /* 올린 영상: 브라우저의 재생 단추로 틀고 소리를 켠다 (전에는 눌러도 아무 일 없는 play · sound · full screen 글자만 있었다) */
      var second = frame(Object.assign({}, w, { image: null }), 'clip'), v2 = second.querySelector('video');
      if (v2) { v2.controls = true; v2.loop = false; v2.autoplay = false; v2.removeAttribute('autoplay'); v2.muted = false; v2.removeAttribute('muted'); v2.preload = 'metadata'; if (!/#/.test(v2.src)) v2.src += '#t=0.1'; }   /* #t: 아이폰도 첫 장면을 보여 주게 (대표 그림은 바로 위에 있으니 또 깔지 않는다) */
      var secEl = document.getElementById('second');
      if (secEl) secEl.appendChild(second);
    }
  }

  /* ── 사람들: 공개된 포트폴리오의 목록. 재학생 | 졸업생 — 주소 #/people/<student|alumni>. 교수·조교의 포트폴리오는 이 목록에 넣지 않는다 (교수진은 홈의 05 화면에 있다) ── */
  var FOLK = [['student', '재학생'], ['alumni', '졸업생']];
  function People(a){
    cancelAnimationFrame(raf); document.body.classList.remove('is-home');
    document.title = '사람들 · 서울예술대학교 디지털아트전공';
    var only = function(k){ return D.people.filter(function(p){ return p.kind === k; }); };
    var kind = a === 'student' || a === 'alumni' ? a : only('student').length || !only('alumni').length ? 'student' : 'alumni';   /* 재학생이 없고 졸업생만 있으면 졸업생부터 */
    var list = only(kind), known = D.people.length || !D.state;
    var row = function(p, i){
      return '<a class="row-item" href="#/by/' + esc(p.handle) + '"><span class="n">' + pad3(i + 1) + '</span><span class="t">' + esc(p.name) + '</span><span class="m"><span>' + esc(p.headline || (p.fields || []).join(' · ')) + '</span>' + (kind === 'alumni' && p.org ? '<span>' + esc(p.org) + '</span>' : '') + '</span></a>';
    };
    var empty = !D.people.length && D.state === 'wait' ? '불러오는 중입니다.' : !D.people.length && D.state === 'fail' ? '불러오지 못했습니다.' + again() : '아직 공개된 포트폴리오가 없습니다.<a class="btn ghost" href="/account">포트폴리오 만들기</a>';
    app.innerHTML = '<section class="page shell">' + snav('people') + '<p class="mono kicker">04 — Students</p><div class="head"><h1 class="h1"><span class="ln"><span>사람들</span></span></h1></div>' +
      '<div class="pick"><nav class="zones" aria-label="구분">' + FOLK.map(function(k){ return tab(k[0] === kind, '#/people/' + k[0], k[1], known ? only(k[0]).length : undefined); }).join('') + '</nav></div>' +
      '<div class="works-grid"><div class="rows people" id="rows">' + list.map(row).join('') + (list.length ? '' : '<p class="none">' + empty + '</p>') + '</div><div class="preview" id="preview"></div></div></section>';
    var peek = peeker(document.getElementById('preview')), show = function(p){ var first = p && worksOf(p)[0]; peek(first && first.w); };   /* 미리보기는 그 사람의 첫 작품 */
    show(list[0]);
    all(app, '#rows .row-item').forEach(function(el, i){
      var f = function(){ show(list[i]); };
      el.addEventListener('mouseenter', f); el.addEventListener('focus', f);
    });
  }

  /* ── 포트폴리오: 한 사람 — 소개 · 작품과 그 작품에서 맡은 역할 · 연락하기. 주소 #/by/<handle> ── */
  function Person(handle){
    var p = byHandle[handle]; if (!p) { People(); return; }                        /* 없는 주소이거나 공개를 끈 사람이면 사람들로 */
    cancelAnimationFrame(raf); document.body.classList.remove('is-home');
    document.title = p.name + ' · 포트폴리오';
    var mine = worksOf(p), pic = /^(https?:\/\/|data:image\/)/i.test(p.avatar || '') ? esc(p.avatar) : '';   /* data: 는 미리보기 모드에서 올린 사진 */
    var tags = [KIND[p.kind], p.kind !== 'student' && p.org].concat(p.fields || []).filter(Boolean);
    var links = (p.links || []).filter(function(l){ return l && /^https?:\/\//i.test(l.url || ''); }).map(function(l){
      return '<a class="tlink" href="' + safeUrl(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label || l.url.replace(/^https?:\/\/(www\.)?/i, '').replace(/[\/?#].*$/, '')) + '<svg class="i"><use href="#arrow-up-right"/></svg><span class="vh"> (새 창)</span></a>';
    }).join('') + (MAIL.test(p.email || '') ? '<a class="tlink" href="mailto:' + esc(p.email) + '">이메일</a>' : '');
    var bio = String(p.bio || '').split('\n').map(function(t){ return t.trim(); }).filter(Boolean).map(function(t){ return '<p>' + esc(t) + '</p>'; }).join('');
    app.innerHTML = '<section class="page shell"><a class="back tlink" href="' + esc(lastFolk || '#/people' + (p.kind === 'student' || p.kind === 'alumni' ? '/' + p.kind : '')) + '"><svg class="i"><use href="#arrow-left"/></svg>사람들</a>' +
      '<div class="work-head"><div class="by-name">' + (pic ? '<img class="avatar" src="' + pic + '" alt="" width="64" height="64">' : '') + '<h1 class="h1"><span class="ln"><span>' + esc(p.name) + '</span></span></h1></div>' +
      '<p class="work-by">' + tags.map(function(t){ return '<span>' + esc(t) + '</span>'; }).join(' · ') + '</p>' + (p.headline ? '<p class="lead">' + esc(p.headline) + '</p>' : '') + '</div>' +
      '<div class="acts by-acts">' + (p.open ? '<a class="btn solid" href="/contact?to=' + encodeURIComponent(p.handle) + '">연락하기</a>' : '<span class="closed">지금은 연락을 받지 않습니다.</span>') + links + '</div>' +
      (bio ? '<section class="section"><h2 class="sub">소개</h2><div class="prose">' + bio + '</div></section>' : '') +
      '<section class="section"><h2 class="sub">작품</h2><div class="rows by-works">' + mine.map(function(x, i){
        return '<a class="row-item" href="#/work/' + esc(x.w.slug) + '"><span class="n">' + pad3(i + 1) + '</span><span class="t">' + esc(x.w.title) + '</span><span class="m"><span>' + esc(x.role) + '</span><span>' + esc(x.w.year) + '</span></span></a>';
      }).join('') + (mine.length ? '' : '<p class="none">아직 게시한 작품이 없습니다.</p>') + '</div></section></section>';
  }

  /* ── 화면 전환 (anime.js): 제목은 줄마다 마스크 안에서 올라오고, 목록은 선이 그어지며 한 줄씩, 큰 이미지는 가려진 판이 걷히듯 열린다 ── */
  function enterPage(){
    var A = AN(); if (!A || reduce) return;
    var lines = all(app, '.page .ln > span'), rows = all(app, '.row-item'), wells = all(app, '#hero .well, .preview .well'), fades = all(app, '.page > .kicker, .head .acts, .pick, .back, .work-by, .work-head .lead, .avatar, .by-acts');
    if (lines.length) { A.utils.set(lines, { y: '108%' }); A.animate(lines, { y: '0%', duration: 1100, ease: 'out(4)', delay: A.stagger(90, { start: 60 }) }); }   /* 전시장(홈)에는 이런 줄이 없다 — 빈 대상으로 부르면 anime 가 경고를 낸다 */
    if (fades.length) { A.utils.set(fades, { opacity: 0, y: 8 }); A.animate(fades, { opacity: 1, y: 0, duration: 700, ease: 'out(3)', delay: A.stagger(60, { start: 200 }) }); }
    rows.forEach(function(r, k){                                                        /* 끝나면 인라인 값을 모두 지워 CSS 의 .86·hover 가 다시 먹게 (cleanInlineStyles 는 시작 전 값으로 되돌려서 못 씀) */
      r.style.transition = 'none'; A.utils.set(r, { opacity: 0, y: 10, '--rule': 0 });
      A.animate(r, { opacity: 0.86, y: 0, '--rule': 1, duration: 800, ease: 'out(3)', delay: 260 + 35 * k, onComplete: function(){ r.removeAttribute('style'); } });
    });
    wells.forEach(function(w){
      var m = w.firstElementChild;
      A.utils.set(w, { clipPath: 'inset(100% 0% 0% 0%)' });
      A.animate(w, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1100, ease: 'inOut(3)', delay: 180 });
      if (m) { A.utils.set(m, { scale: 1.12 }); A.animate(m, { scale: 1, duration: 1600, ease: 'out(3)', delay: 180 }); }
    });
  }
  var routed = false, TITLE = document.title;
  /* 목록 ↔ 작품: 돌아오면 보던 자리에서 이어 본다 (뒤로 가기와 '작품 목록'). 다른 링크로 가면 맨 위부터 */
  var at = null, spot = {}, fresh = false, lastList = '', lastFolk = '', ask = function(){};   /* lastFolk: 보던 사람들 탭 ('사람들' 로 돌아갈 곳) */
  window.addEventListener('scroll', function(){ if (at === location.hash) spot[at] = window.scrollY; }, { passive: true });
  app.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) fresh = !a.classList.contains('back');
    if (e.target.closest && e.target.closest('[data-again]')) { D.state = 'wait'; route(); ask(); }
  });
  function route(){
    var h = location.hash.replace(/^#\/?/, ''), parts = h.split('/'), name = parts[0] || 'home', A = AN();
    var show = function(){
      document.title = TITLE;
      if (name === 'works') { lastList = location.hash; Works(parts[1], parts[2]); } else if (name === 'work') Work(parts[1]);
      else if (name === 'people') { lastFolk = location.hash; People(parts[1]); } else if (name === 'by') Person(parts[1]); else Home();
      if (window.SITE_CONFIG && window.SITE_CONFIG.markAccount) window.SITE_CONFIG.markAccount(app);   /* 하위 메뉴와 전시장 아래 줄의 끝: 로그인했으면 '내 페이지' */
      var y = fresh ? 0 : spot[location.hash] || 0, moved = at !== null && at !== location.hash; at = location.hash; fresh = false;
      window.scrollTo(0, y); enterPage();
      var h1 = moved && app.querySelector('h1'); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }   /* 화면 읽기와 자판이 새 화면의 처음부터 시작하게 */
    };
    if (A && !reduce && routed) { A.utils.remove(app); A.animate(app, { opacity: 0, duration: 160, ease: 'out(2)', onComplete: function(){ show(); A.utils.set(app, { opacity: 1 }); } }); }
    else show();
    routed = true;
  }
  /* ── 데이터: config.js 에 Supabase 연결이 있으면 관리자 페이지(admin.html)에서 저장한 작품·사이트 정보를 쓰고,
     연결이 없거나 아직 작품이 없으면 그렇다고 알려 준다 (D.state: wait 기다리는 중 · fail 못 읽음) ── */
  function applyRemote(rows, site, people){
    if (Array.isArray(rows)) D.works = rows.map(function(r, i){
      var rt = String(r.ratio || '16:10').split(':').map(Number);
      return { n: pad3(i + 1), id: r.id || null, owner: r.owner || null, credits: Array.isArray(r.credits) ? r.credits : [], slug: r.slug, title: r.title || '', student: r.student || '', zone: r.zone === 'alumni' ? 'alumni' : 'current', meta: r.category || 'installation', year: r.year || '', tools: r.tools || [],
        statement: r.statement || '', dimensions: r.dimensions || '', exhibition: r.exhibition || '', video_url: r.video_url || '', paragraphs: r.paragraphs || [], seed: i * 7 + 3, ratio: (rt.length === 2 && rt[0] > 0 && rt[1] > 0) ? rt : null, image: r.image || '', video: r.video || '' };
    });
    setPeople(people);
    (site || []).forEach(function(row){ if (row.value != null && row.value !== '' && !(Array.isArray(row.value) && !row.value.length)) D[row.key] = row.value; });
  }
  function loadRemote(done){
    var C = window.SITE_CONFIG || {};
    if (STATIC) return done();
    var folk = function(){ return Promise.resolve().then(function(){ return C.publicPeople ? C.publicPeople() : null; }).then(null, function(){ return null; }); };   /* 사람들을 못 읽어도 작품은 보여 준다 (null: 못 읽음) */
    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY || typeof fetch !== 'function') {
      /* 백엔드 연결 전 · 미리보기 모드: 이 브라우저(localStorage)에 저장한 작품과 사람들이 있으면 그것을 보여준다. 무엇을 공개로 볼지는 siteGlobals.js 의 publicWorks · publicPeople 이 정한다 (데이터베이스의 규칙과 같게) */
      var ls = {}; try { ls = JSON.parse(localStorage.getItem('pf-site') || '{}') || {}; } catch (e) {}
      (C.LOCAL && C.publicWorks ? Promise.all([C.publicWorks('created_at.asc'), folk()]) : Promise.resolve([[], null])).then(function(res){
        applyRemote(res[0], Object.keys(ls).map(function(k){ return { key: k, value: ls[k] }; }), res[1]);
      }).then(done, done);                                                            /* 못 읽어도 화면은 연다 */
      return;
    }
    var started = false, start = function(){ if (!started) { started = true; done(); } };
    /* 지난번 받은 작품을 이 브라우저에 두었다가 바로 그린다 — DB 응답을 기다리는 빈 화면 없이 곧장 궤도가 펼쳐진다. 새로 받은 게 다를 때만 다시 그린다 */
    var cached = null; try { cached = JSON.parse(localStorage.getItem('pf-cache') || 'null'); } catch (e) {}
    if (cached && cached.w && cached.w.length) { applyRemote(cached.w, cached.s, cached.p); start(); }
    if (!started) D.state = 'wait';
    var late = setTimeout(start, 4000);                                             /* 4초 안에 안 오면 먼저 열고(불러오는 중), 오면 다시 그린다 */
    (ask = function(){ Promise.all([
      C.publicWorks('created_at.asc'),
      fetch(C.SUPABASE_URL + '/rest/v1/site?select=key,value', { headers: C.KEY_HEADERS }).then(function(r){ return r.ok ? r.json() : []; }),
      folk()
    ]).then(function(res){
      clearTimeout(late); D.state = '';
      var ppl = res[2] || (cached && cached.p) || [];                                 /* 사람들만 못 읽었으면 지난번에 받은 것을 그대로 둔다 */
      var fresh2 = JSON.stringify({ w: res[0], s: res[1], p: ppl }), same = cached && JSON.stringify({ w: cached.w, s: cached.s, p: cached.p || [] }) === fresh2;
      try { localStorage.setItem('pf-cache', fresh2); } catch (e) {}
      if (same) return start();
      applyRemote(res[0], res[1], ppl); if (started) route(); else start();
    }, function(){ clearTimeout(late); D.state = 'fail'; if (!started) start(); else if (!D.works.length) route(); }); })();
  }
  loadRemote(function(){ window.addEventListener('hashchange', route); route(); });
});
