(function(){
  'use strict';
  var API = window.PortfolioAPI, C = window.SITE_CONFIG, app = document.getElementById('app');
  var MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, HTTP = /^https?:\/\/\S+$/i;                 /* 데이터베이스가 받는 모양과 같다 (portfolioApi.js 의 messageArgs) */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LEAD = '작품을 보고 함께 일하고 싶은 학생에게 글을 남기는 곳입니다.';
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var DRAFT = 'da-contact', WORDS = ['name', 'org', 'job', 'email', 'proof', 'purpose', 'body'];   /* 적던 글(② ③)은 이 탭에 두었다가 새로 고치거나 사람을 찾으러 다녀와도 이어 쓴다. 받는 사람은 주소(?to=&work=)에 남는다 */
  function store(v){ try { if (v) sessionStorage.setItem(DRAFT, JSON.stringify(v)); else sessionStorage.removeItem(DRAFT); } catch (e) { /* 저장이 막혀도 적는 데는 지장이 없다 */ } }
  function stored(){ try { return JSON.parse(sessionStorage.getItem(DRAFT)) || {}; } catch (e) { return {}; } }

  /* 읽어 온 것: 공개된 포트폴리오 · 작품 · 로그인한 사람(me) · 가입 설정(cfg). 고른 것: 받는 사람(to)과 보고 온 작품(work).
     mode 는 ①의 모습: card 작품 · 역할 · 사람이 정해져 왔다 / person 사람만 정해져 왔다 / pick 고르는 중 / shut 연락을 받지 않는 주소로 왔다 */
  var people = [], works = [], byId = {}, byHandle = {}, bySlug = {}, me = null, member = false, cfg = {}, to = null, work = null, mode = 'pick';
  function open(p){ return !!(p && p.open); }
  function credit(w, p){ return (w.credits || []).filter(function(c){ return c && c.id === p.id; })[0]; }
  function inWork(w, p){ return !!credit(w, p) || w.owner === p.id; }
  function roleOf(w, p){ var c = w && p && credit(w, p); return (c && c.role) || ''; }
  function crew(w){ var seen = {}; return (w.credits || []).map(function(c){ return c && byId[c.id]; }).filter(function(p){ return open(p) && !(me && p.id === me.user.id) && !seen[p.id] && (seen[p.id] = true); }); }   /* 그 작품을 만든 사람들 가운데 연락을 받는 사람 (나는 뺀다) */
  function self(){ return !!(me && to && to.id === me.user.id); }
  function pick(){ mode = 'pick'; if (work && !crew(work).length) work = null; if (!work || crew(work).indexOf(to) < 0) to = null; if (work && !to && crew(work).length === 1) to = crew(work)[0]; }   /* 고르는 화면에서는 작품이 먼저다: 그 작품에 없는 사람은 놓고, 받는 사람이 하나뿐이면 바로 고른다 */
  function sync(){                                                                    /* 고른 것을 주소에 적는다 (새로 고쳐도 남게). 받지 않는 주소로 왔을 때는 다시 고를 때까지 그대로 둔다 */
    var q = new URLSearchParams(location.search), a = document.getElementById('signin'), s;
    if (mode !== 'shut') {
      q.delete('to'); q.delete('work'); if (to) q.set('to', to.handle); if (work) q.set('work', work.slug);
      s = q.toString(); history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
    }
    if (a) a.href = '/account?next=' + encodeURIComponent(location.pathname + location.search);   /* 로그인하고 나면 고른 사람 그대로 이 페이지로 돌아온다 */
  }

  /* 작품 그림. 그림이 없으면 작품 페이지와 같은 픽셀 무늬를 그린다 (portfolio.js 의 media — 무늬의 씨앗이 목록에서의 자리라, 그때만 그 순서를 한 번 읽는다) */
  var order = null;
  function seedOf(w){ return (order || (order = C.publicWorks('created_at.asc').then(function(rows){ return rows.map(function(r){ return r.slug; }); }, function(){ return []; }))).then(function(a){ return Math.max(0, a.indexOf(w.slug)) * 7 + 3; }); }
  function thumb(w){
    if (w.image) { var im = document.createElement('img'); im.src = w.image; im.alt = ''; im.decoding = 'async'; return im; }
    var cv = document.createElement('canvas'), W = 640, H = 360; cv.width = W; cv.height = H; cv.setAttribute('aria-hidden', 'true');
    seedOf(w).then(function(seed){
      var g = cv.getContext('2d'), rnd = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      var cols = Math.round(W / 14), rows = Math.round(H / 14), cw = W / cols, ch = H / rows;
      var ccx = cols * (0.3 + rnd() * 0.4), ccy = rows * (0.3 + rnd() * 0.4), rr = Math.min(cols, rows) * (0.4 + rnd() * 0.22), stripes = 2 + Math.floor(rnd() * 4), ang = rnd() * Math.PI;
      var pal = ['rgba(244,244,242,.22)', 'rgba(244,244,242,.42)', 'rgba(244,244,242,.68)', 'rgba(244,244,242,.95)'];
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var dx = c + 0.5 - ccx, dy = r + 0.5 - ccy, d = Math.sqrt(dx * dx + dy * dy), band = Math.sin((dx * Math.cos(ang) + dy * Math.sin(ang)) * stripes * 0.9 + d * 0.5);
        if (!(d < rr ? band > -0.35 : (d < rr + 3 && band > 0.55 && rnd() > 0.35))) continue;
        g.fillStyle = pal[Math.max(0, Math.min(3, Math.floor((1 - d / (rr + 3)) * 3 + rnd() * 1.2)))]; g.fillRect(c * cw + 0.5, r * ch + 0.5, cw - 1, ch - 1);
      }
    });
    return cv;
  }

  function frame(lead, rest){
    app.innerHTML = window.studentsNav('') + '<div class="intro"><p class="mono kicker">04 — Students</p><h1 class="h1">연락하기</h1><p class="lead">' + lead + '</p></div>' + rest;
    C.markAccount(document);
  }
  function field(label, name, o){
    var at = ' name="' + name + '"' + (o.req ? ' required aria-required="true"' : '') + ' maxlength="' + o.max + '" placeholder="' + (o.placeholder || '') + '"';   /* 길이는 데이터베이스가 받는 만큼 (supabase/schema.sql 의 messages). 브라우저 기본 검사는 novalidate 로 끄고 직접 알린다 */
    return '<label class="field" data-f="' + name + '"><span class="name' + (o.req ? ' req' : '') + '">' + label + '</span>' +
      (o.rows ? '<textarea' + at + ' rows="' + o.rows + '"></textarea>' : '<input type="' + (o.type || 'text') + '"' + at + (o.attrs || '') + '>') + (o.hint ? '<span class="hint">' + o.hint + '</span>' : '') + '</label>';
  }

  function Form(){
    var guest = !member, PLAIN = ' autocapitalize="off" spellcheck="false"';       /* guest: 방문자와 확인 전 회원 — 자격 확인 칸을 채운다. 확인된 회원은 가입한 이름으로 보낸다 */
    frame(LEAD, (API.mode === 'local' ? '<div class="mode">' + esc(API.label) + '</div>' : '') + '<form class="form steps" id="cf" novalidate>' +
      '<section class="step" aria-labelledby="s1"><h2 class="sub" id="s1">01 누구에게</h2><div class="who" id="who" data-f="to"></div></section>' +
      '<section class="step" aria-labelledby="s2"><h2 class="sub" id="s2">02 보내는 분 · 자격 확인</h2><div>' + (guest
        ? '<div class="grid2">' + field('이름', 'name', { req: true, max: 40, attrs: ' autocomplete="name"' }) + field('소속', 'org', { req: true, max: 60, placeholder: '회사 · 기관 이름', attrs: ' autocomplete="organization"' }) + '</div>' +
          '<div class="grid2">' + field('직함 · 하는 일', 'job', { req: true, max: 60, placeholder: '예: 아트 디렉터, 채용 담당', attrs: ' autocomplete="organization-title"' }) +
            field('이메일', 'email', { req: true, type: 'email', max: 120, hint: '답장을 받을 주소입니다.', attrs: ' autocomplete="email"' + PLAIN }) + '</div>' +
          field('확인할 수 있는 주소', 'proof', { type: 'url', max: 300, placeholder: 'https://', hint: '회사 홈페이지나 프로필처럼 소속을 확인할 수 있는 곳. 없으면 비워 둡니다.', attrs: ' inputmode="url" autocomplete="url"' + PLAIN }) +
          '<div class="tail"><p>적은 내용은 받는 학생에게만 보입니다.</p>' + (me ? '' : '<p>재학생 · 졸업생이신가요? <a class="tlink" id="signin" href="/account">로그인</a></p>') + '</div>'
        : '<p class="as"><span>' + esc(API.KINDS[me.member.kind]) + '</span> <b>' + esc(me.profile.name) + '</b> 님의 이름으로 보냅니다.</p>') + '</div></section>' +
      '<section class="step" aria-labelledby="s3"><h2 class="sub" id="s3">03 용건</h2><div>' +
        '<div class="field" data-f="purpose" role="radiogroup" aria-labelledby="ask" aria-required="true"><span class="name req" id="ask">어떤 일인가요</span><div class="radios">' +
          Object.keys(API.PURPOSES).map(function(k){ return '<label><input type="radio" name="purpose" value="' + k + '"><span>' + esc(API.PURPOSES[k]) + '</span></label>'; }).join('') + '</div></div>' +
        field('내용', 'body', { req: true, rows: 6, max: 4000, placeholder: '어떤 작품을 어떻게 보셨는지, 무엇을 제안하고 싶은지 적어 주세요.' }) +
        (guest ? '<label class="check" data-f="agree"><input type="checkbox" name="agree" required aria-required="true"><span class="req">적은 내용을 받는 분에게 전달하는 데 동의합니다.</span></label>' : '') +
        (guest && cfg.screen ? '<p class="note">전공 조교가 먼저 확인한 뒤 전달합니다.</p>' : '') + '</div></section>' +
      '<div class="vh" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>' +   /* 사람 눈에는 없는 칸: 여기에 글을 넣는 것은 폼을 훑는 프로그램뿐이다 */
      '<div class="actions"><button class="btn solid" type="submit">보내기</button><span class="msg" id="msg" role="status"></span></div></form>');

    var f = document.getElementById('cf'), box = document.getElementById('who'), msg = document.getElementById('msg'), btn = f.querySelector('button[type=submit]'), had = stored();
    WORDS.forEach(function(n){ if (f.elements[n] && had[n]) f.elements[n].value = had[n]; });
    var g = function(n){ var i = f.elements[n]; return i ? i.value.trim() : ''; };
    function say(text, err){ msg.setAttribute('role', err ? 'alert' : 'status'); msg.className = 'msg' + (err ? ' err' : ''); msg.textContent = text; }
    function busy(on){ btn.disabled = on; f.setAttribute('aria-busy', on); btn.parentNode.classList.toggle('is-busy', on); }

    /* ── ① 누구에게 ── */
    function opt(w, text){ return '<option value="' + esc(w.slug) + '"' + (w === work ? ' selected' : '') + '>' + esc(text) + '</option>'; }
    function Who(){
      var ask = '<label class="field"><span class="name">어느 작품을 보고 연락하시나요</span><select name="work"', list;
      setBad('to', '');
      if (mode === 'shut') box.innerHTML = '<p>지금은 연락을 받지 않는 분입니다.</p><button type="button" class="tlink" data-pick>다시 고르기</button>';
      else if (mode === 'pick') {
        list = works.filter(function(w){ return crew(w).length; });
        box.innerHTML = (list.length ? ask + ' required aria-required="true"><option value="">작품을 골라 주세요</option>' + list.map(function(w){ return opt(w, w.title + (w.student ? ' — ' + w.student : '')); }).join('') + '</select></label><div id="crew"></div>' : '<p>연락할 수 있는 작품이 아직 없습니다.</p>') +
          '<a class="tlink" href="/portfolio.html#/people">사람들에서 찾기</a>';
        Crew();
      } else {
        list = mode === 'person' ? works.filter(function(w){ return inWork(w, to); }) : [];
        box.innerHTML = '<div id="card"></div>' + (list.length ? ask + '><option value="">작품을 정하지 않음</option>' + list.map(function(w){ return opt(w, w.title); }).join('') + '</select></label>' : '');
        Card();
      }
    }
    function Card(){                                                                  /* 한 줄 요약: 작품 그림 · 제목 · 이름 · 그 작품에서 맡은 역할 */
      var el = document.getElementById('card'), role = roleOf(work, to);
      el.className = 'pickcard' + (work ? ' pic' : '');
      el.innerHTML = (work ? '<div class="well"></div>' : '') + '<div class="t">' + (work ? '<small>' + esc(work.title) + '</small>' : '') + '<b>' + esc(to.name) + '</b>' + (role ? '<span>' + esc(role) + '</span>' : '') + '</div>' +
        '<button type="button" class="tlink" data-pick aria-label="받는 분 바꾸기">바꾸기</button>';
      if (work) el.firstChild.appendChild(thumb(work));
      setBad('to', self() ? '자신에게는 보낼 수 없습니다.' : '');
    }
    function Crew(){
      var el = document.getElementById('crew'), list = work ? crew(work) : []; if (!el) return;
      el.innerHTML = list.length ? '<div class="field" role="radiogroup" aria-labelledby="whom"><span class="name" id="whom">받는 분</span><div class="radios col">' + list.map(function(p){
        var role = roleOf(work, p); return '<label><input type="radio" name="to" value="' + esc(p.handle) + '"' + (p === to ? ' checked' : '') + '><span><b>' + esc(p.name) + '</b>' + (role ? ' <span>' + esc(role) + '</span>' : '') + '</span></label>';
      }).join('') + '</div></div>' : '';
    }
    f.addEventListener('click', function(e){
      if (!(e.target.closest && e.target.closest('[data-pick]'))) return;
      pick(); Who(); sync(); var i = f.elements.work || box.querySelector('a'); i.focus();
    });
    f.addEventListener('change', function(e){
      var n = e.target.name;
      if (n === 'work') { work = bySlug[e.target.value] || null; if (mode === 'pick') { pick(); Crew(); } else Card(); }
      else if (n === 'to') to = byHandle[e.target.value] || null;
      else return;
      sync();
    });

    /* ── 검사: 틀린 칸 바로 아래에 까닭을 적는다 (submit.js 와 같은 방식) ── */
    function setBad(name, text){
      var el = f.querySelector('[data-f="' + name + '"]'); if (!el) return; var t = el.querySelector('.bad'), i = el.querySelector('input,select,textarea');
      el.classList.toggle('is-bad', !!text); if (i) { if (text) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); }
      if (!text) { if (t) t.remove(); return; }
      if (!t) { t = document.createElement('span'); t.className = 'bad'; t.id = 'bad-' + name; el.appendChild(t); if (el.tagName !== 'LABEL' && i) i.setAttribute('aria-describedby', t.id); } t.textContent = text;
    }
    function goTo(name){                                                              /* 그 칸으로 데려가 바로 고칠 수 있게 */
      var el = f.querySelector('[data-f="' + name + '"]'), i = el && (el.querySelector('[type=radio]') || el.querySelector('input,select,textarea,button')); if (!i) return;
      el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); i.focus({ preventScroll: true });
    }
    var CHECK = {                                                                     /* 칸마다 무엇이 잘못됐는지 ('' = 괜찮다). 화면에 놓인 순서. 확인된 회원에게는 ②의 칸과 동의가 없다 */
      to: function(){ return !to ? '받는 분을 골라 주세요.' : self() ? '자신에게는 보낼 수 없습니다.' : ''; },
      name: function(){ return g('name') ? '' : '이름을 적어 주세요.'; },
      org: function(){ return g('org') ? '' : '소속을 적어 주세요.'; },
      job: function(){ return g('job') ? '' : '직함이나 하는 일을 적어 주세요.'; },
      email: function(){ return !g('email') ? '이메일을 적어 주세요.' : MAIL.test(g('email')) ? '' : '이메일 주소를 확인해 주세요.'; },
      proof: function(){ return !g('proof') || HTTP.test(g('proof')) ? '' : 'https:// 로 시작하는 주소를 넣어 주세요.'; },
      purpose: function(){ return g('purpose') ? '' : '어떤 일인지 골라 주세요.'; },
      body: function(){ return g('body') ? '' : '내용을 적어 주세요.'; },
      agree: function(){ return f.elements.agree.checked ? '' : '전달 동의에 체크해 주세요.'; }
    };
    f.addEventListener('input', function(e){
      var el = e.target.closest && e.target.closest('.is-bad'); if (el) setBad(el.getAttribute('data-f'), '');
      if (WORDS.indexOf(e.target.name) < 0) return;
      var v = stored(); WORDS.forEach(function(n){ if (f.elements[n]) v[n] = f.elements[n].value; }); store(v);   /* 회원으로 볼 때 없는 칸(②)은 전에 적은 것을 지우지 않는다 */
    });
    /* 적은 것이 맞지 않으면 그 칸을 떠날 때 바로 알려 준다 (비워 둔 칸은 재촉하지 않고 보낼 때 한꺼번에).
       보내기 단추를 누르느라 떠난 것이면 두고 본다: 까닭이 한 줄 끼어들면 단추가 밀려 내려가 누른 것이 빗나간다 */
    f.addEventListener('focusout', function(e){ var n = e.target.name; if (/^(name|org|job|email|proof)$/.test(n) && g(n) && e.relatedTarget !== btn) setBad(n, CHECK[n]()); });
    /* 한 줄 칸의 엔터: 덜 적은 폼을 보내지 않고 다음 칸으로 (한글을 조합하는 중의 엔터는 그대로 둔다) */
    f.addEventListener('keydown', function(e){
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox') return;
      e.preventDefault(); if (e.target.type === 'radio') return; var L = Array.prototype.slice.call(f.elements), nx = L[L.indexOf(e.target) + 1]; if (nx) nx.focus();
    });
    Array.prototype.forEach.call(f.querySelectorAll('label.field input'), function(i){ i.setAttribute('enterkeyhint', 'next'); });
    f.addEventListener('submit', function(e){
      e.preventDefault(); if (btn.disabled) return;
      var bad = Object.keys(CHECK).filter(function(n){ var why = f.querySelector('[data-f="' + n + '"]') ? CHECK[n]() : ''; setBad(n, why); return why; });   /* 고칠 곳을 한 번에 모두 보여 주고 첫 칸으로 데려간다 */
      say('');
      if (bad.length) { say('표시된 칸을 확인해 주세요.', true); goTo(bad[0]); return; }
      var sent = { to: to, work: work, guest: guest, screen: guest && cfg.screen };
      if (f.elements.website.value) { store(null); Done(sent); return; }             /* 숨긴 칸에 글이 있으면 보내지 않고 보낸 것처럼 끝낸다 */
      busy(true); say('보내는 중입니다.');
      API.contact({ to: to.id, name: g('name'), org: g('org'), job: g('job'), email: g('email'), proof: g('proof'), purpose: g('purpose'), body: g('body'), work: work ? work.slug : null, role: roleOf(work, to) || null })
        .then(function(){ store(null); Done(sent); }, function(err){ busy(false); say(API.say(err), true); });
    });
    Who(); sync();
  }

  function Done(s){
    app.innerHTML = window.studentsNav('') + '<div class="done"><h1 class="h1" tabindex="-1">보냈습니다.</h1>' +
      '<p class="lead">' + (s.screen ? '조교가 확인한 뒤 전달됩니다.' : '<b>' + esc(s.to.name) + '</b> 님에게 전달됩니다.') + (s.guest ? '<br>답장은 적어 주신 이메일로 옵니다.' : '') + '</p>' +
      '<div class="actions">' + (s.work ? '<a class="btn solid" href="/portfolio.html#/work/' + esc(s.work.slug) + '">작품으로 돌아가기</a>' : '<a class="btn solid" href="/portfolio.html#/by/' + esc(s.to.handle) + '">포트폴리오로 돌아가기</a>') +
      '<a class="tlink" href="/portfolio.html#/works">다른 작품 보기</a></div></div>';
    C.markAccount(document); document.title = '보냈습니다 · 서울예술대학교 디지털아트전공';
    window.scrollTo(0, 0); app.querySelector('h1').focus({ preventScroll: true });
  }

  /* ── 데이터: 회원 표가 없는 옛 데이터베이스(legacy)면 준비 중이라는 한 화면만. 사람 · 작품은 묻는 동안 함께 읽어 둔다 ── */
  function load(){
    frame(LEAD, '<p class="note" role="status">불러오는 중입니다.</p>');
    var got = Promise.all([C.publicPeople(), C.publicWorks('created_at.desc'), API.me().then(null, function(){ return null; }), API.joinInfo()]);
    got.then(null, function(){});                                                    /* 옛 데이터베이스면 이 답은 쓰지 않는다 */
    API.ready().then(function(db){
      if (db === 'legacy') return frame('회원 기능을 준비하고 있습니다.', '<a class="btn ghost" href="/portfolio.html">작품 보러 가기</a>');
      return got.then(function(r){
        people = r[0] || []; works = r[1] || []; me = r[2]; cfg = r[3] || {}; member = !!(me && me.member && me.member.status === 'active' && me.profile);
        people.forEach(function(p){ byId[p.id] = p; byHandle[p.handle] = p; }); works.forEach(function(w){ bySlug[w.slug] = w; });
        var q = new URLSearchParams(location.search), h = (q.get('to') || '').toLowerCase(), p = byHandle[h], w = bySlug[q.get('work')] || null;
        if (h && !open(p)) { mode = 'shut'; work = w; }                              /* 보고 온 작품은 기억해 둔다: 다시 고를 때 그 작품의 다른 사람들이 먼저 나온다 */
        else if (p) { to = p; work = w && inWork(w, p) ? w : null; mode = work ? 'card' : 'person'; }
        else { work = w; pick(); }
        Form();
      });
    }).then(null, function(err){
      frame(LEAD, '<p class="msg err" role="alert">' + esc(API.say(err)) + '</p><button type="button" class="btn ghost" id="again">다시 불러오기</button>');
      document.getElementById('again').addEventListener('click', load);
    });
  }
  load();
})();
