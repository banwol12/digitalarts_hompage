(function(start){ if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); })(function(){   /* anime.js(defer) 가 실행된 뒤에 시작 */
  'use strict';
  var D = window.PORTFOLIO_DATA || { works: [], taglines: [], contact: {} };
  var app = document.getElementById('app');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var Q = new URLSearchParams(location.search), STATIC = Q.get('static') === '1';   /* 검수용: ?static=1 → 진입 화면 생략·한 프레임만, &ang=라디안, &hot=타일번호 */
  var raf = 0;
  var AN = function(){ return STATIC ? null : window.anime; };                    /* anime.js 4.5 — 못 불러오면 null, 그땐 예전처럼 즉시 바뀐다 */
  var fresh = false; try { fresh = !sessionStorage.getItem('pf-entered'); } catch (e) {}   /* 이번 세션 첫 방문: 진입 화면이 걷힌 뒤에 궤도가 펼쳐진다 */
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

  /* 자리표시 썸네일: 검정 위 본색 픽셀 필드 (work.video → mp4/webm, work.image → jpg/gif 가 있으면 그것을 우선) */
  function media(work, w, h){
    if (work.video && !getEmbedInfo(work.video)) { var v = document.createElement('video'); v.src = work.video; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); if (work.image) v.poster = work.image; return v; }
    if (work.image) { var im = document.createElement('img'); im.src = work.image; im.alt = work.title; im.loading = 'lazy'; im.decoding = 'async'; return im; }
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.width = w * 2; cv.height = h * 2; var g = cv.getContext('2d'); g.scale(2, 2);
    var seed = work.seed || 1; var rnd = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    var cols = Math.max(8, Math.round(w / 14)), rows = Math.max(6, Math.round(h / 14)), cw = w / cols, ch = h / rows;
    var ccx = cols * (0.3 + rnd() * 0.4), ccy = rows * (0.3 + rnd() * 0.4), rr = Math.min(cols, rows) * (0.4 + rnd() * 0.22), stripes = 2 + Math.floor(rnd() * 4), ang = rnd() * Math.PI;
    var pal = ['rgba(233,234,228,.22)', 'rgba(233,234,228,.42)', 'rgba(233,234,228,.68)', 'rgba(233,234,228,.95)'];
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
  function rowItem(w){ return '<a class="row-item" href="#/work/' + esc(w.slug) + '"><span class="n">' + w.n + '</span><span class="t">' + esc(w.title) + '</span><span class="m">' + esc(w.student) + ' · ' + esc(w.meta) + '</span></a>'; }
  function marquee(items, big, rev){ var run = items.concat(items, items).map(function(t){ return '<span>' + esc(t) + '</span>'; }).join(''); return '<div class="marquee' + (big ? ' big' : '') + (rev ? ' rev' : '') + '"><div class="track">' + run + '</div></div>'; }
  function footer(){
    var C = D.contact || {};
    return '<footer class="ftr"><div class="big"><span class="ln"><span>DIGITAL</span> <span>ARTS</span></span></div><div class="cols">' +
      '<div class="caption">' + (C.address || []).map(esc).join('<br>') + '</div>' +
      '<div class="caption">for the screen<br>and beyond</div>' +
      '<div><div class="label">work with us</div><div style="margin-top:7px;display:grid;gap:7px;justify-items:start">' + (C.email && C.email.indexOf('@') > 0 ? '<a class="btn" href="mailto:' + esc(C.email) + '">' + esc(C.email) + '</a>' : '') + '<a class="btn" href="submit.html">submit a work ↗</a></div></div>' +
      '<div style="display:grid;gap:7px;justify-items:start"><a class="btn" href="' + safeUrl(C.instagram) + '">instagram</a><a class="btn" href="' + safeUrl(C.youtube) + '">youtube</a><a class="btn" href="credits.html">credits ↗</a></div>' +
      '</div><div class="bottom micro"><span>© seoul institute of the arts · digital arts ' + new Date().getFullYear() + '</span><div style="display:flex;gap:18px"><a class="micro" href="credits.html">credits</a><a class="micro" href="index.html">back to main site</a></div></div></footer>';
  }

  /* ── 홈: 전시장 (2026-12-27 — 사용자: 첫 입장 화면의 느낌은 살리되, 3D 갤러리처럼 작품이 걸려 있게)
     검은 원형 전시장. 둥근 벽에 작품이 줄로 걸려 있고, 바닥에 비치고, 바닥에는 로고와 Students 가 누워 있다 (홈 첫 화면의 무대와 같은 문법).
     벽은 예전 궤도처럼 천천히 흐르고, 휠·터치가 속도와 방향을 바꾼다 (조작은 그대로). 좌우 화살표는 한 칸씩, 탭으로 고른 작품은 가운데로 온다.
     실제 원근(CSS 3D)으로 그린다. 방은 열두 모 기둥이고 칸(bay) 하나가 벽 조각 한 장이다. 세로 벽이 수평 바닥에 비친 상은 같은 면을 바닥 아래로 이어 붙인 것이므로,
     칸마다 벽 조각을 뒤집은 사본(.g-mirror)을 바로 아래에 붙여 비친 상으로 쓴다. 프레임마다 바뀌는 값은 보이는 칸의 회전(transform)뿐이라 합성 단계에서만 움직인다 */
  var TAU = Math.PI * 2;
  var spin = { vel: 0, ang: 0, last: 0, dir: 1, to: null, step: 0, per: TAU };    /* ang: 벽이 흐른 각 (+ = 왼쪽으로 흐른다 = 다음 작품이 오른쪽에서 들어온다). dir: 손대지 않을 때 흐르는 방향. to: 가운데로 데려올 목표 각. step: 칸 사이 각. per: 작품이 한 번씩 다 지나가는 각 */
  var SCRAMBLE = '0123456789/·—ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var relayout = null, homeShown = false;                                                            /* 창 크기가 바뀌면 전시장 치수를 다시 잰다 (홈 화면일 때만) */
  function nearAng(t){ var p = spin.per, d = (t - spin.ang) % p; if (d > p / 2) d -= p; if (d < -p / 2) d += p; return spin.ang + d; }   /* 같은 자리를 가리키는 각 중 지금 각에서 가장 가까운 값 */
  /* 바닥에 비칠 사본: 그림은 같은 주소를 한 번 더 쓰고, 자리표시 캔버스는 베껴 그리고, 영상은 작은 캔버스에 프레임을 옮겨 그린다 (영상을 두 번 틀지 않는다) */
  function mirrorOf(m, ar){
    if (m.tagName === 'IMG') { var im = document.createElement('img'); im.src = m.src; im.alt = ''; im.decoding = 'async'; return im; }
    var c = document.createElement('canvas');
    if (m.tagName === 'CANVAS') { c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0); return c; }
    c.width = 256; c.height = Math.max(2, Math.round(256 / ar)); c._v = m; return c;
  }
  function none(){ return D.state === 'wait' ? '작품을 불러오는 중입니다.' : D.state === 'fail' ? '작품을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.' : '아직 공개된 학생 작품이 없습니다. 작품이 승인되면 이곳에 소개됩니다.'; }   /* 걸 작품이 없을 때의 한 줄 */
  function Home(){
    cancelAnimationFrame(raf);
    document.body.classList.add('is-home');
    app.innerHTML = '<section class="home gal" id="home"><div class="g-stage"><div class="g-cam"><div class="g-ring" id="gring"></div></div>' +
      '<div class="g-cam"><h1 class="g-floor"><svg aria-hidden="true"><use href="#logo"/></svg><span>Students</span></h1></div></div>' +
      (D.works.length ? '' : '<p class="g-empty" role="status"><span>' + none() + '</span> <a href="submit.html">작품 게시하기 ↗</a></p>') +
      '<div class="foot micro"><span class="l" id="tagline"></span><span class="c">' + esc(D.strapline || '') + '</span><span class="r">seoul institute of the arts · digital arts</span></div></section>';
    var home = document.getElementById('home'), ring = document.getElementById('gring'), tagEl = document.getElementById('tagline');
    var stage = home.querySelector('.g-stage'), cams = all(home, '.g-cam'), floor = home.querySelector('.g-floor');
    var STEP = TAU / 12;                                                    /* 칸 사이 각. 방은 늘 열두 모 기둥이고, 작품은 그 벽을 따라 흐른다 — 작품이 몇 점이든 같은 구도 */
    var works = D.works.slice(0, 15), real = works.length;
    if (real && real < 6) { var one = works, rep = Math.ceil(6 / real); works = []; while (rep--) works = works.concat(one); }   /* 작품이 적으면 되풀이해 보이는 벽을 채운다 (사용자 2026-09-28: DB 작품이 3개뿐이라 휑했다) */
    var N = works.length, PER = N * STEP, bays = [];                                   /* PER: 작품이 한 번씩 다 지나가는 각. 화면 밖(옆·뒤)에서 이어 붙으므로 한 바퀴(360°)와 달라도 된다 */
    var ratios = [[16, 10], [4, 5], [3, 2], [1, 1], [16, 9], [4, 5], [16, 10], [5, 4]];   /* 작품마다 다른 화면비 (data 의 ratio:[w,h] 로 덮어쓸 수 있음) */
    spin.step = STEP; spin.per = PER || TAU; spin.to = null;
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
      a.addEventListener('mouseenter', function(){ home.classList.add('is-hot'); bay.classList.add('hot'); });
      a.addEventListener('mouseleave', function(){ home.classList.remove('is-hot'); bay.classList.remove('hot'); });
      a.addEventListener('focus', function(){ if (a.matches && a.matches(':focus-visible')) { spin.to = nearAng(i * STEP); spin.vel = 0; } });   /* 탭으로 옮겨 가면 그 작품이 가운데로 온다 */
      ring.appendChild(bay); bays.push(b);
    });
    /* 치수: 화면 px 로 정하고 맞은편 벽의 배율(S0)로 나눠 세계 px 로 바꾼다. 눈은 방 가운데에서 DC 만큼 물러서 맞은편 벽을 본다 */
    var G = {};
    function layout(){
      var W = window.innerWidth, H = window.innerHeight, small = W < 768;
      var S0 = 0.8, P = H * (small ? 1.05 : 1.2);                                      /* S0: 맞은편(가장 먼) 칸이 그려지는 배율 — 그림에는 영향이 없고 층의 해상도만 정한다 (가까운 옆 칸이 흐려지지 않을 만큼만 크게). P: 원근 거리 — 작을수록 광각 */
      var sbw = small ? W * 0.84 : Math.max(300, Math.min(W * 0.29, H * 0.52));   /* 맞은편 칸의 화면상 너비 */
      var bw = sbw / S0, Rr = bw / (2 * Math.tan(STEP / 2)), DC = P / S0 - Rr, ks = small ? 1.12 : 1;      /* ks: 좁은 화면에서는 작품이 칸을 더 채운다 (옆 작품이 화면 끝에 살짝 걸리게) */
      var hcap = Math.min(H * (small ? 0.36 : 0.31), sbw * 0.65), gap = small ? 34 : 40;   /* 맞은편 벽에서 잰 값(화면 px): 작품 높이의 한도 · 작품 아래 이름표가 들어갈 틈 */
      var yc = H * (small ? 0.39 : 0.44), yf = yc + hcap / 2 + gap;                    /* 작품 가운데 · 바닥선이 화면에 놓이는 자리 */
      var hc = (yf - yc) / S0, E = hc / 0.97, y0 = yc - (E - hc) * S0, wallH = (yf - H * 0.04) / S0;   /* hc: 작품 가운데 높이. E: 눈높이 (작품 가운데보다 살짝 위). y0: 화면에서 눈높이가 놓이는 자리. wallH: 벽 높이 (화면 위 끝까지) */
      G = { W: W, H: H, P: P, R: Rr, D: DC, Rc: Rr / Math.cos(STEP / 2), tz: ') translateZ(' + (-Rr).toFixed(1) + 'px)' };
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
      var yn = H * (small ? 0.86 : 0.905), wn = small ? W * 0.62 : Math.min(W * 0.44, H * 0.74), zn = E * P / (yn - y0);
      floor.style.fontSize = '100px'; var nat = floor.offsetWidth || 620, FK = 2.4;         /* FK: 바닥 글자는 눈에 가까워 확대되어 보이므로, 그만큼 크게 그려 두고 줄여 놓는다 (확대되어 흐려지지 않게) */
      floor.style.fontSize = (100 * FK * (wn * zn / P) / nat).toFixed(2) + 'px';
      floor.style.transform = 'translate3d(0,' + E.toFixed(1) + 'px,' + (DC - zn).toFixed(1) + 'px) rotateX(90deg) scale(' + (1 / FK).toFixed(4) + ') translate(-50%,-100%)';
    }
    layout(); relayout = layout;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if (relayout === layout) layout(); });   /* 글꼴이 늦게 오면 바닥 글자의 너비가 달라진다 */
    var tags = (D.taglines || []).map(function(t){ return String(t).toLowerCase(); }), tagI = -1, tagT = -1e9;
    if (!tags.length) tags = [String(D.strapline || '').toLowerCase()];
    spin.last = performance.now();
    if (STATIC) { spin.ang = parseFloat(Q.get('ang') || '0') || 0; var hi = parseInt(Q.get('hot') || '-1', 10); if (bays[hi]) { bays[hi].el.classList.add('hot'); home.classList.add('is-hot'); } }
    /* 첫 등장: 조명이 맞은편 가운데부터 양옆으로 켜지고(lit), 벽이 조금 흘러 들어와 멈춘다(k) */
    var ent = { k: 1, lit: 1 }, A0 = AN(), tick = 0;
    if (A0 && !reduce) {
      ent.k = 0; ent.lit = 0; floor.style.opacity = '0';
      var wait = fresh && !homeShown ? 1500 : 120;                                    /* 이번 세션 첫 방문이면 진입 화면이 걷힐 때에 맞춘다 */
      A0.animate(ent, { k: 1, duration: 2400, ease: 'out(4)', delay: wait });
      A0.animate(ent, { lit: 1, duration: 1900, ease: 'linear', delay: wait });
    }
    homeShown = true;
    function frameFn(now){
      var dt = Math.min(0.05, (now - spin.last) / 1000); spin.last = now; tick++;
      var base = (reduce || STATIC) ? 0 : (TAU / 150) * spin.dir;                       /* 손대지 않으면 12.5초에 한 칸 */
      if (spin.to !== null) { var dd = spin.to - spin.ang; spin.ang += dd * Math.min(1, dt * 5); spin.vel = 0; if (Math.abs(dd) < 0.0008) { spin.ang = spin.to; spin.to = null; } }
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
          if (b.v) { if (vis) { var pr0 = b.v.play(); if (pr0 && pr0.catch) pr0.catch(function(){}); } else b.v.pause(); }
        }
        if (!vis) return;
        var tr = 'rotateY(' + a.toFixed(5) + 'rad' + G.tz; if (tr !== b.tr) { b.tr = tr; b.el.style.transform = tr; }
        var op = ''; if (ent.lit < 1) { var o = Math.max(0, Math.min(1, (lt - 0.24 * Math.abs(a) / STEP) / 0.75)); op = (o * o * (3 - 2 * o)).toFixed(3); }
        if (op !== b.op) { b.op = op; b.el.style.opacity = op; }
        if (b.mc && tick % 3 === 0 && b.v.readyState >= 2) { try { b.mc.getContext('2d').drawImage(b.v, 0, 0, b.mc.width, b.mc.height); } catch (e) {} }
      });
      if (ent.lit < 1) floor.style.opacity = Math.max(0, Math.min(1, (lt - 0.6) / 1.1)).toFixed(3); else if (floor.style.opacity) floor.style.opacity = '';
      /* 왼쪽 아래 태그라인: 6초마다 다음 문장으로, 글자가 흩어졌다가 자리 잡는다 */
      if (now - tagT > 6000) { tagI = (tagI + 1) % tags.length; tagT = now; }
      var txt = tags[tagI], pr = (reduce || STATIC) ? 1 : Math.min(1, (now - tagT) / 900), n = Math.floor(pr * txt.length), out = '';
      for (var i = 0; i < txt.length; i++) out += (i < n || txt[i] === ' ') ? txt[i] : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)].toLowerCase();
      if (pr < 1 || tagEl.textContent !== txt) tagEl.textContent = out;
      if (!STATIC) raf = requestAnimationFrame(frameFn);
    }
    if (STATIC) frameFn(spin.last + 16); else raf = requestAnimationFrame(frameFn);
  }
  window.addEventListener('resize', function(){ if (relayout && document.body.classList.contains('is-home')) relayout(); });
  /* 휠: 아래로 굴리면 벽이 왼쪽으로 흐르고(다음 작품이 들어온다), 위로 굴리면 반대로. 터치: 쓸어 넘긴 방향으로. 마지막으로 민 방향이 그 뒤의 느린 흐름 방향이 된다 */
  function push(v){ spin.to = null; spin.vel = Math.max(-1.6, Math.min(1.6, spin.vel + v)); if (Math.abs(v) > 0.003) spin.dir = v > 0 ? 1 : -1; }
  window.addEventListener('wheel', function(e){ if (!document.body.classList.contains('is-home')) return; e.preventDefault(); push((e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0016); }, { passive: false });
  var tY = null, tX = null;
  window.addEventListener('touchstart', function(e){ var t = e.touches[0]; tY = t.clientY; tX = t.clientX; }, { passive: true });
  window.addEventListener('touchmove', function(e){ if (!document.body.classList.contains('is-home') || tY === null) return; var t = e.touches[0]; var dy = tY - t.clientY, dx = tX - t.clientX; tY = t.clientY; tX = t.clientX; e.preventDefault(); push((dy + dx) * 0.008); }, { passive: false });
  window.addEventListener('touchend', function(){ tY = null; }, { passive: true });
  /* 좌우 화살표: 한 칸씩 (오른쪽 = 다음 작품) */
  window.addEventListener('keydown', function(e){
    if (!document.body.classList.contains('is-home') || !spin.step || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    spin.to = (Math.round((spin.to !== null ? spin.to : spin.ang) / spin.step) + (e.key === 'ArrowRight' ? 1 : -1)) * spin.step; spin.vel = 0; e.preventDefault();
  });

  /* ── works: 큰 프레임 세로 스택 ── */
  /* works: 재학생 | 졸업생 두 구역 (사용자 2026-09-30). 주소 #/works/<current|alumni>/<분야> — 예전 #/works/<분야> 는 재학생으로 */
  var ZONES = [['current', '재학생'], ['alumni', '졸업생']];
  function Works(a, b){
    cancelAnimationFrame(raf); document.body.classList.remove('is-home');
    var isZ = a === 'current' || a === 'alumni', zone = isZ ? a : 'current', filter = (isZ ? b : a) || 'all';
    var pool = D.works.filter(function(w){ return (w.zone || 'current') === zone; });
    var metas = ['all'].concat(pool.map(function(w){ return w.meta; }).filter(function(m, i, a2){ return a2.indexOf(m) === i; }));
    var list = pool.filter(function(w){ return filter === 'all' || w.meta === filter; });
    var zoneTabs = '<nav class="zones" aria-label="구분">' + ZONES.map(function(z){ var n = D.works.filter(function(w){ return (w.zone || 'current') === z[0]; }).length; return '<a class="' + (z[0] === zone ? 'is-active" aria-current="true' : '') + '" href="#/works/' + z[0] + '">' + z[1] + '<sup>' + n + '</sup></a>'; }).join('') + '</nav>';
    app.innerHTML = '<section class="page"><h1 class="display" style="max-width:30ch">' + (D.statement || []).map(function(t){ return '<span class="ln"><span>' + esc(t) + '</span></span>'; }).join('') + '</h1>' +
      '<p class="micro" style="margin:12px 0 0"><a href="submit.html" style="border-bottom:1px solid var(--border-hairline)">학생 작품 게시하기 ↗</a></p>' +
      zoneTabs + '<div class="filters">' + metas.map(function(m){ return '<a class="' + (m === filter ? 'is-active" aria-current="true' : '') + '" href="#/works/' + zone + '/' + esc(m) + '">' + esc(m) + '</a>'; }).join('') + '</div>' +
      '<div class="works-grid"><div class="rows" id="rows">' + list.map(rowItem).join('') + (list.length ? '' : '<p class="body">' + (D.state === 'wait' || D.state === 'fail' ? none() : pool.length ? '이 분야의 작품이 아직 없습니다.' : (zone === 'alumni' ? '졸업생' : '재학생') + ' 작품이 아직 없습니다.') + '</p>') + '</div><div class="preview" id="preview"></div></div></section>' + footer();
    var pv = document.getElementById('preview');
    /* 미리보기: 새 작품을 위에 겹쳐 흐림에서 또렷하게 (0.32초), 다 나타나면 아래 것을 치운다 */
    function peek(w){
      if (!w || pv.getAttribute('data-slug') === w.slug) return; pv.setAttribute('data-slug', w.slug);
      var f = frame(w, 'r45', w.title, w.n), old = all(pv, ':scope > .frame'), A = AN(); pv.appendChild(f); pv.classList.add('is-on');
      if (!old.length) return;
      var drop = function(){ old.forEach(function(o){ if (o.parentNode) o.parentNode.removeChild(o); }); };
      if (!A || reduce) return drop();
      A.animate(f, { opacity: [0, 1], filter: ['blur(8px)', 'blur(0px)'], scale: [1.015, 1], duration: 320, ease: 'out(3)', onComplete: function(){ drop(); f.removeAttribute('style'); } });
    }
    peek(list[0]);                                                                    /* 처음부터 첫 작품을 보여 준다 */
    Array.prototype.forEach.call(document.querySelectorAll('#rows .row-item'), function(a){
      var show = function(){ peek(D.works.filter(function(x){ return '#/work/' + x.slug === a.getAttribute('href'); })[0]); };
      a.addEventListener('mouseenter', show); a.addEventListener('focus', show);   /* 키보드로 옮겨 다녀도 미리보기 */
    });
  }

  /* ── 상세 ── */
  function Work(slug){
    cancelAnimationFrame(raf); document.body.classList.remove('is-home');
    var w = D.works.filter(function(x){ return x.slug === slug; })[0] || D.works[0]; if (!w) { Works(); return; }
    var more = D.works.filter(function(x){ return x.slug !== w.slug; }).slice(0, 3);
    var embed = getEmbedInfo(w.video_url || w.video);
    var hasVideo = Boolean(embed || (w.video && !getEmbedInfo(w.video)));
    app.innerHTML = '<section class="page tight"><a class="navlink back" href="#/works">← works</a>' +
      '<div class="work-head"><span class="label">' + esc(w.n) + '</span><h1 class="work-title"><span class="ln"><span>' + esc(w.title) + '</span></span></h1></div><div id="hero"></div>' +
      '<section class="section"><div class="label">about</div><div class="prose">' + (w.statement ? '<h2 class="display">' + esc(w.statement) + '</h2>' : '') + (w.paragraphs || []).map(function(p){ return '<p class="body">' + esc(p) + '</p>'; }).join('') + '</div></section>' +
      (hasVideo ? '<section style="margin-top:var(--space-8x)" id="second"></section>' : '') +
      '<section class="section"><div class="label">credits</div><div class="credits">' +
        '<div class="credit"><div class="label">student</div><ul><li>' + esc(w.student) + '</li></ul></div>' +
        '<div class="credit"><div class="label">discipline</div><ul><li>' + esc(w.meta) + '</li></ul></div>' +
        '<div class="credit"><div class="label">year</div><ul><li>' + esc(w.year) + '</li></ul></div>' +
        (w.dimensions ? '<div class="credit"><div class="label">dimensions</div><ul>' + String(w.dimensions).split('\n').map(function(s){ return s.trim(); }).filter(Boolean).map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' : '') +
        '<div class="credit"><div class="label">tools</div><ul>' + (w.tools || []).map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
        (w.exhibition ? '<div class="credit"><div class="label">exhibition</div><ul>' + String(w.exhibition).split('\n').map(function(s){ return s.trim(); }).filter(Boolean).map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' : '') +
      '</div></section>' +
      '<section style="margin-top:var(--space-8x)"><div class="label">more to discover</div><div class="rows">' + more.map(rowItem).join('') + '</div></section></section>' + footer();
    var heroWork = w.image ? Object.assign({}, w, { video: null }) : w;
    var fr = frame(heroWork, 'full', w.title, w.n), im = fr.querySelector('img'); if (im && w.ratio) im.style.aspectRatio = 'auto ' + w.ratio[0] + ' / ' + w.ratio[1];   /* 그림은 자르지 않고 제 비율로 (.frame.full). 오기 전에는 적힌 비율로 자리를 잡아 둔다 */
    document.getElementById('hero').appendChild(fr);
    if (embed) {
      var secEl = document.getElementById('second');
      if (secEl) {
        var fig = document.createElement('figure'); fig.className = 'frame';
        fig.innerHTML = '<div class="well" style="aspect-ratio:16/9;position:relative;background:#000;overflow:hidden">' +
          '<iframe src="' + esc(embed.embedUrl) + '" title="' + esc(w.title) + '" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>' +
          '</div><figcaption><span>' + esc(embed.type.toUpperCase() + ' · ' + w.title) + '</span><span>VIDEO</span></figcaption>';
        secEl.appendChild(fig);
      }
    } else if (w.video) {
      var second = frame(Object.assign({}, w, { image: null }), 'r219', '', '', true);
      second.querySelector('.well').insertAdjacentHTML('beforeend', '<div class="player"><span class="pill">play</span><span class="grp"><span class="pill">sound : off</span><span class="pill">full screen</span></span></div>');
      var secEl = document.getElementById('second');
      if (secEl) secEl.appendChild(second);
    }
  }

  /* ── 화면 전환 (anime.js): 제목은 줄마다 마스크 안에서 올라오고, 목록은 선이 그어지며 한 줄씩, 큰 이미지는 가려진 판이 걷히듯 열린다 ── */
  function enterPage(){
    var A = AN(); if (!A || reduce) return;
    var lines = all(app, '.page .ln > span'), rows = all(app, '.row-item'), wells = all(app, '#hero .well, .preview .well'), fades = all(app, '.page > .micro, .filters, .back, .work-head .label');
    if (lines.length) { A.utils.set(lines, { y: '108%' }); A.animate(lines, { y: '0%', duration: 1100, ease: 'out(4)', delay: A.stagger(90, { start: 60 }) }); }   /* 전시장(홈)에는 이런 줄이 없다 — 빈 대상으로 부르면 anime 가 경고를 낸다 */
    if (fades.length) { A.utils.set(fades, { opacity: 0, y: 8 }); A.animate(fades, { opacity: 1, y: 0, duration: 700, ease: 'out(3)', delay: A.stagger(60, { start: 200 }) }); }
    rows.forEach(function(r, k){                                                        /* 끝나면 인라인 값을 모두 지워 CSS 의 .78·hover 가 다시 먹게 (cleanInlineStyles 는 시작 전 값으로 되돌려서 못 씀) */
      r.style.transition = 'none'; A.utils.set(r, { opacity: 0, y: 10, '--rule': 0 });
      A.animate(r, { opacity: 0.78, y: 0, '--rule': 1, duration: 800, ease: 'out(3)', delay: 260 + 35 * k, onComplete: function(){ r.removeAttribute('style'); } });
    });
    wells.forEach(function(w){
      var m = w.firstElementChild;
      A.utils.set(w, { clipPath: 'inset(100% 0% 0% 0%)' });
      A.animate(w, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1100, ease: 'inOut(3)', delay: 180 });
      if (m) { A.utils.set(m, { scale: 1.12 }); A.animate(m, { scale: 1, duration: 1600, ease: 'out(3)', delay: 180 }); }
    });
    var big = all(app, '.ftr .big .ln > span');
    if (big.length && 'IntersectionObserver' in window) {
      A.utils.set(big, { y: '108%' });
      var io = new IntersectionObserver(function(es){ if (!es[0].isIntersecting) return; io.disconnect(); A.animate(big, { y: '0%', duration: 1200, ease: 'out(4)', delay: A.stagger(110) }); }, { threshold: 0.4 });
      io.observe(big[0].parentNode);
    }
  }
  var routed = false;
  function route(){
    var h = location.hash.replace(/^#\/?/, ''), parts = h.split('/'), name = parts[0] || 'home', A = AN();
    var show = function(){
      if (name === 'works') Works(parts[1], parts[2]); else if (name === 'work') Work(parts[1]); else Home();
      var c = document.querySelector('.hdr .center a'); if (c) c.classList.toggle('is-active', name === 'works' || name === 'work');
      window.scrollTo(0, 0); enterPage();
    };
    if (A && !reduce && routed) { A.utils.remove(app); A.animate(app, { opacity: 0, duration: 160, ease: 'out(2)', onComplete: function(){ show(); A.utils.set(app, { opacity: 1 }); } }); }
    else show();
    routed = true;
  }
  /* ── 데이터: config.js 에 Supabase 연결이 있으면 관리자 페이지(admin.html)에서 저장한 작품·사이트 정보를 쓰고,
     연결이 없거나 아직 작품이 없으면 그렇다고 알려 준다 (D.state: wait 기다리는 중 · fail 못 읽음) ── */
  function pad3(n){ return ('00' + n).slice(-3); }
  function applyRemote(rows, site){
    if (rows && rows.length) D.works = rows.map(function(r, i){
      var rt = String(r.ratio || '16:10').split(':').map(Number);
      return { n: pad3(i + 1), slug: r.slug, title: r.title || '', student: r.student || '', zone: r.zone === 'alumni' ? 'alumni' : 'current', meta: r.category || 'installation', year: r.year || '', tools: r.tools || [],
        statement: r.statement || '', dimensions: r.dimensions || '', exhibition: r.exhibition || '', video_url: r.video_url || '', paragraphs: r.paragraphs || [], seed: i * 7 + 3, ratio: (rt.length === 2 && rt[0] > 0 && rt[1] > 0) ? rt : null, image: r.image || '', video: r.video || '' };
    });
    (site || []).forEach(function(row){ if (row.value != null && row.value !== '' && !(Array.isArray(row.value) && !row.value.length)) D[row.key] = row.value; });
  }
  function loadRemote(done){
    var C = window.SITE_CONFIG || {};
    if (STATIC) return done();
    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY || typeof fetch !== 'function') {
      /* 백엔드 연결 전: 게시 페이지·관리자 미리보기 모드가 이 브라우저(localStorage)에 저장한 작품이 있으면 그것을 보여준다 */
      try { var lw = JSON.parse(localStorage.getItem('pf-works') || '[]').filter(function(r){ return r.published && r.status === 'approved'; }).sort(function(a, b){ return (a.sort || 0) - (b.sort || 0); });
        var ls = JSON.parse(localStorage.getItem('pf-site') || '{}'); applyRemote(lw, Object.keys(ls).map(function(k){ return { key: k, value: ls[k] }; })); } catch (e) {}
      return done();
    }
    var h = { apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY }, base = C.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/';
    var started = false, start = function(){ if (!started) { started = true; done(); } };
    /* 지난번 받은 작품을 이 브라우저에 두었다가 바로 그린다 — DB 응답을 기다리는 빈 화면 없이 곧장 궤도가 펼쳐진다. 새로 받은 게 다를 때만 다시 그린다 */
    var cached = null; try { cached = JSON.parse(localStorage.getItem('pf-cache') || 'null'); } catch (e) {}
    if (cached && cached.w && cached.w.length) { applyRemote(cached.w, cached.s); start(); }
    if (!started) D.state = 'wait';
    var late = setTimeout(start, 4000);                                             /* 4초 안에 안 오면 먼저 열고(불러오는 중), 오면 다시 그린다 */
    var json = function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
    Promise.all([
      fetch(base + 'works?select=*&published=eq.true&status=eq.approved&order=sort.asc,created_at.asc', { headers: h }).then(json),
      fetch(base + 'site?select=key,value', { headers: h }).then(function(r){ return r.ok ? r.json() : []; })
    ]).then(function(res){
      clearTimeout(late); D.state = '';
      var fresh2 = JSON.stringify({ w: res[0], s: res[1] }), same = cached && JSON.stringify({ w: cached.w, s: cached.s }) === fresh2;
      try { localStorage.setItem('pf-cache', fresh2); } catch (e) {}
      if (same) return start();
      applyRemote(res[0], res[1]); if (started) route(); else start();
    }, function(){ clearTimeout(late); D.state = 'fail'; if (!started) start(); else if (!D.works.length) route(); });
  }
  loadRemote(function(){ window.addEventListener('hashchange', route); route(); });

  /* ── 진입: 퍼센트 카운터 → 페이드 (세션당 한 번) ── */
  var entry = document.getElementById('entry'), pct = document.getElementById('pct');
  if (D.strapline) document.getElementById('strap').textContent = D.strapline;
  var seen = !fresh, AE = AN();
  if (reduce || seen || STATIC) entry.classList.add('is-done');
  if (STATIC) entry.style.display = 'none';
  else if (AE && !seen && !reduce) {                                                   /* 숫자가 가속·감속하며 차오르고, 판이 위로 걷힌다 */
    var cnt = { v: 0 };
    AE.animate(cnt, { v: 100, duration: 1100, ease: 'inOut(2)', onUpdate: function(){ pct.textContent = Math.round(cnt.v) + '%'; },
      onComplete: function(){ entry.style.transition = 'none'; AE.animate(entry, { clipPath: ['inset(0% 0% 0% 0%)', 'inset(0% 0% 100% 0%)'], duration: 850, ease: 'inOut(4)', delay: 120, onComplete: function(){ entry.classList.add('is-done'); } }); } });
    try { sessionStorage.setItem('pf-entered', '1'); } catch (e) {}
  }
  else {
    var e0 = performance.now();
    (function tick(now){ var p = Math.min(1, (now - e0) / 900); pct.textContent = Math.round(p * 100) + '%'; if (p < 1) requestAnimationFrame(tick); else setTimeout(function(){ entry.classList.add('is-done'); }, 150); })(e0);
    try { sessionStorage.setItem('pf-entered', '1'); } catch (e) {}
  }
});
