(function(){
  'use strict';
  var API = window.PortfolioAPI, C = window.SITE_CONFIG || {}, app = document.getElementById('app');
  var SITE = ' · 서울예술대학교 디지털아트전공', MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, HANDLE = /^[a-z0-9][a-z0-9-]{2,29}$/, HTTP = /^https?:\/\/\S+$/i;
  var PIC = { max: 5 * 1024 * 1024, types: ['image/jpeg', 'image/png', 'image/webp'] };   /* 포트폴리오의 사진: 이름 옆에 작게 쓰이므로 작품 그림보다 작게 받는다 */
  var MAILBOX = ' autocomplete="email" autocapitalize="off" spellcheck="false"', LATER = '조교가 확인한 뒤 이용할 수 있습니다.', WAIT = '<p class="none" role="status">불러오는 중입니다.</p>';
  var NEW = '<span class="vh"> (새 창)</span>', BACK = '<a class="back tlink" href="#/"><svg class="i"><use href="#arrow-left"/></svg>내 페이지</a>';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function safeUrl(u){ return /^https?:\/\//i.test(u || '') ? esc(u) : '#'; }   /* 남이 적은 링크: javascript: 같은 주소는 막는다 */
  function all(root, sel){ return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function pad3(n){ return ('00' + n).slice(-3); }
  function day(iso){ var d = new Date(iso); return isNaN(d) ? '' : '<time datetime="' + esc(iso) + '">' + esc(d.toLocaleDateString('ko-KR')) + '</time>'; }
  function first(text){ return String(text || '').split('\n')[0]; }
  function none(text){ return '<p class="none">' + text + '</p>'; }
  function facts(list){ return '<dl class="facts">' + list.filter(function(x){ return x[1]; }).map(function(x){ return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>'; }
  function active(me){ return !!(me && me.member && me.member.status === 'active'); }
  function can(me, cap){ return me.caps.indexOf(cap) >= 0; }

  /* me: 지금 로그인한 사람 (API.me). join: 가입 설정. code: 메일의 코드를 기다리는 가입 { email, p }. flash · said: 다음 화면에 한 번 보일 알림과 오류. want: 로그인한 뒤 열 탭. out: 로그아웃 · 탈퇴하는 중 */
  var S = { me: null, join: null, code: null, flash: '', said: '', want: '', out: false, fresh: true };

  /* 가입 폼에 적던 것(비밀번호 빼고)은 이 탭에 적어 둔다 — 메일의 코드를 넣고 돌아와도 남게. 창을 닫으면 지워진다 */
  var DRAFT = 'da-join';
  function store(v){ try { if (v) sessionStorage.setItem(DRAFT, JSON.stringify(v)); else sessionStorage.removeItem(DRAFT); } catch (e) { /* 저장이 막혀도 적는 데는 지장이 없다 */ } }
  function stored(){ try { return JSON.parse(sessionStorage.getItem(DRAFT)) || {}; } catch (e) { return {}; } }
  var dirty = false;                                                             /* 포트폴리오를 고치다가 저장하지 않고 창을 닫으려 하면 한 번 묻는다 (submit.js 와 같다) */
  function leave(e){ e.preventDefault(); e.returnValue = ''; }
  function touched(v){ if (v !== dirty) { dirty = v; window[v ? 'addEventListener' : 'removeEventListener']('beforeunload', leave); } }

  /* ?next= : 로그인 · 가입이 끝난 뒤 돌아갈 곳. 이 사이트 안의 경로만 받는다 — 남의 사이트로 보내는 링크로 쓰이지 않게.
     // 로 시작하는 것을 거르고, 브라우저가 실제로 어디로 풀어 읽는지도 본다 (/\evil.example 은 //evil.example 로 읽힌다) */
  var NEXT = (function(){
    var n = new URLSearchParams(location.search).get('next') || '';
    if (!/^\/(?!\/)/.test(n)) return '';
    try { var u = new URL(n, location.origin); return u.origin === location.origin ? u.pathname + u.search + u.hash : ''; } catch (e) { return ''; }
  })();

  /* ── 화면을 바꿔 그린다: 하위 메뉴 · 라벨 · 제목은 어느 화면이나 같은 자리. 처음 열 때가 아니면 제목으로 초점을 옮긴다 (화면 읽기와 자판이 새 화면의 처음부터 시작하게) ── */
  function screen(title, head, body){
    app.innerHTML = window.studentsNav('account') + '<div class="intro"><p class="mono kicker">04 — Students</p>' + head + '</div>' +
      (API.mode === 'local' ? '<div class="mode">' + esc(API.label) + '</div>' : '') + (body || '') + '<p class="vh" id="live" role="status"></p>';
    C.markAccount(app); document.title = title + SITE; window.scrollTo(0, 0);
    var h = app.querySelector('h1'); if (h && !S.fresh) { h.tabIndex = -1; h.focus({ preventScroll: true }); } S.fresh = false;
  }
  function live(text){ var l = document.getElementById('live'); if (l) l.textContent = text; }   /* 눈에 보이는 변화를 화면 읽기에도 알린다 */
  function go(to){ if (location.hash === to) route(); else location.hash = to; }
  function swap(to){ history.replaceState(null, '', location.pathname + location.search + to); route(); }   /* 로그인 · 로그아웃처럼 돌아갈 수 없는 이동: 뒤로 가기에 남기지 않는다 */

  /* ── 폼: 칸 · 검사 · 알림 (작품 게시와 같은 방식 — submit.js · form.css) ── */
  var seq = 0;
  function field(label, name, value, o){
    o = o || {};
    var mx = ' maxlength="' + (o.max || (o.textarea ? 1000 : 200)) + '"', rq = o.req ? ' required aria-required="true"' : '', ph = o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '';
    var inner = o.textarea ? '<textarea name="' + name + '"' + rq + mx + ph + ' rows="' + (o.rows || 3) + '">' + esc(value) + '</textarea>'
      : '<input type="' + (o.type || 'text') + '" name="' + name + '" value="' + esc(value) + '"' + ph + rq + mx + (o.attrs || '') + '>';
    return '<label class="field" data-f="' + name + '"' + (o.only ? ' data-only="' + o.only + '"' : '') + '><span class="name' + (o.req ? ' req' : '') + '">' + esc(label) + '</span>' +
      (o.pre ? '<span class="at"><span class="pre">' + esc(o.pre) + '</span>' + inner + '</span>' : inner) + (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '') + (o.more || '') + '</label>';
  }
  function group(label, name, inner, o){                                         /* 칸 여럿을 한 이름으로 묶는다: 고르기 · 링크 · 사진 */
    o = o || {}; var id = 'g' + (++seq);
    return '<div class="field" data-f="' + name + '" role="' + (o.radio ? 'radiogroup" aria-required="true' : 'group') + '" aria-labelledby="' + id + '"><span class="name' + (o.radio ? ' req' : '') + '" id="' + id + '">' + esc(label) + '</span>' + inner + '</div>';
  }
  function radios(name, list, value){ return '<div class="opts">' + list.map(function(o){ return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (o[0] === value ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('') + '</div>'; }
  function tick(name, text, on, hint){ return '<label class="check" data-f="' + name + '"><input type="checkbox" name="' + name + '"' + (on ? ' checked' : '') + '><span>' + text + '</span>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</label>'; }
  function actions(label, more){ return '<div class="actions"><button class="btn solid" type="submit">' + label + '</button>' + (more || '') + '<span class="msg" role="status"></span></div>'; }
  function mail(v){ return !v ? '이메일을 적어 주세요.' : MAIL.test(v) ? '' : '이메일 주소를 확인해 주세요.'; }
  function pass(v){ return v.length >= 8 ? '' : '비밀번호는 8자 이상으로 정해 주세요.'; }
  function six(v){ return /^\d{6}$/.test(v) ? '' : '여섯 자리 숫자를 넣어 주세요.'; }
  function setBad(f, name, text){                                                /* 잘못된 칸 바로 아래에 까닭을 적는다 */
    var el = f.querySelector('[data-f="' + name + '"]'); if (!el) return; var t = el.querySelector('.bad'), i = el.querySelector('input,select,textarea');
    el.classList.toggle('is-bad', !!text); if (text) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
    if (!text) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement('span'); t.className = 'bad'; t.id = 'bad' + (++seq); el.appendChild(t); if (el.tagName !== 'LABEL') i.setAttribute('aria-describedby', t.id); } t.textContent = text;
  }
  function goTo(f, name){                                                        /* 그 칸으로 데려가 바로 고칠 수 있게 */
    var el = f.querySelector('[data-f="' + name + '"]'), i = el && el.querySelector('input,select,textarea'); if (!i) return;
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); i.focus({ preventScroll: true });
  }
  /* 단추 옆의 한 줄. how: 'busy' 기다리는 중(단추를 잠근다) · 'err' 실패 · 없으면 알림. 쉬고 있는 단추(data-rest: 다시 보내기)는 풀지 않는다 */
  function tell(f, text, how){
    var a = f.querySelector('.actions'), m = a.querySelector('.msg'), on = how === 'busy';
    a.classList.toggle('is-busy', on); f.setAttribute('aria-busy', on); all(a, 'button').forEach(function(b){ b.disabled = on || b.hasAttribute('data-rest'); });
    m.className = 'msg' + (how === 'err' ? ' err' : ''); m.setAttribute('role', how === 'err' ? 'alert' : 'status'); m.textContent = text || '';
  }
  /* 마우스를 누르고 있는 동안에는 칸 아래에 글을 더하지 않는다 — 줄이 밀려, 누르던 단추나 체크 칸에서 손이 벗어난다 (비밀번호를 짧게 적고 바로 동의 칸을 누를 때 그랬다). 손을 뗀 뒤에 적는다 */
  var held = false, late = [];
  document.addEventListener('pointerdown', function(){ held = true; }, true);
  ['pointerup', 'pointercancel'].forEach(function(n){ document.addEventListener(n, function(){ held = false; setTimeout(function(){ late.splice(0).forEach(function(run){ run(); }); }, 80); }, true); });
  /* 보낼 때: 고칠 곳을 한 번에 모두 보여 주고 첫 칸으로 데려간다. 다 맞으면 send. long: 긴 폼에서는 한 줄 칸의 엔터가 보내지 않고 다음 칸으로 간다 */
  function wire(f, CHECK, send, long){
    f.addEventListener('input', function(e){ var el = e.target.closest && e.target.closest('.is-bad'); if (el && e.target.type !== 'file') setBad(f, el.getAttribute('data-f'), ''); });
    f.addEventListener('focusout', function(e){                                     /* 적은 것이 맞지 않으면 그 칸을 떠날 때 알려 준다 (비워 둔 칸은 재촉하지 않고 보낼 때 한꺼번에) */
      var n = e.target.name, run = function(){ setBad(f, n, CHECK[n]()); }; if (!n || !CHECK[n] || /checkbox|radio|file/.test(e.target.type) || !e.target.value.trim()) return;
      if (held) late.push(run); else run();
    });
    if (long) f.addEventListener('keydown', function(e){                            /* 한글을 조합하는 중의 엔터는 그대로 둔다 */
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.target.tagName !== 'INPUT' || /checkbox|radio|file/.test(e.target.type)) return;
      e.preventDefault(); var L = Array.prototype.filter.call(f.elements, function(x){ return !x.disabled && !x.closest('[hidden]'); }), nx = L[L.indexOf(e.target) + 1]; if (nx) nx.focus();
    });
    f.addEventListener('submit', function(e){
      e.preventDefault(); if (f.getAttribute('aria-busy') === 'true') return;
      var bad = Object.keys(CHECK).filter(function(n){ var why = CHECK[n](); setBad(f, n, why); return why; });
      if (bad.length) { tell(f, '표시된 칸을 확인해 주세요.', 'err'); goTo(f, bad[0]); return; }
      send();
    });
  }
  function rest(b){ b.setAttribute('data-rest', ''); b.disabled = true; setTimeout(function(){ b.removeAttribute('data-rest'); b.disabled = b.closest('form').getAttribute('aria-busy') === 'true'; }, 60000); }   /* 다시 보내기: 누른 뒤 60초 동안 쉰다 */
  /* 되돌릴 수 없는 일(지우기 · 탈퇴): 한 번 누르면 그 자리에서 글이 '정말 …' 로 바뀌고, 5초 안에 한 번 더 눌러야 한다. 돌려주는 값: 두 번째로 눌렀는가 */
  function sure(b, was, ask){
    var back = function(){ b._t = 0; b.classList.remove('is-sure'); b.textContent = was; };
    if (b._t) { clearTimeout(b._t); back(); return true; }
    b.textContent = ask; b.classList.add('is-sure'); live(ask); b._t = setTimeout(back, 5000); return false;
  }
  /* 펼치는 줄: 단추인 줄 하나와 그 아래의 내용. 한 번에 하나만 펼친다. cells: 줄의 네 칸 (이름 · 곁말 · 상태 · 날짜) */
  function fold(id, cells, inner, cls){
    var pid = 'o' + (++seq);
    return '<div class="fold' + (cls || '') + '" data-id="' + esc(id) + '"><button type="button" class="row-item" aria-expanded="false" aria-controls="' + pid + '"><span class="t">' + cells[0] + '</span><span class="o">' + cells[1] + '</span><span class="p">' + cells[2] + '</span><span class="d">' + cells[3] + '</span></button>' +
      '<div class="open" id="' + pid + '" hidden>' + inner + '</div></div>';
  }
  function folds(rows, opened){
    rows.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('.fold > .row-item'), it = b && b.parentNode; if (!it) return;
      var was = it.classList.contains('is-open');
      all(rows, '.fold.is-open').forEach(function(x){ x.classList.remove('is-open'); x.firstChild.setAttribute('aria-expanded', 'false'); x.lastChild.hidden = true; });
      if (was) return;
      it.classList.add('is-open'); b.setAttribute('aria-expanded', 'true'); it.lastChild.hidden = false; if (opened) opened(it);
    });
  }

  /* ── 로그인 ── */
  function Login(){
    screen('로그인', '<h1 class="h1">로그인</h1>', '<form class="form slim" novalidate>' + field('이메일', 'email', '', { req: true, type: 'email', max: 120, attrs: MAILBOX }) +
      field('비밀번호', 'password', '', { req: true, type: 'password', attrs: ' autocomplete="current-password"' }) + actions('로그인') + '</form>' +
      '<p class="acts under"><a class="tlink" href="#/join">처음이신가요? 가입하기</a><a class="tlink" href="#/reset">비밀번호 찾기</a></p>');
    var f = app.querySelector('form'), g = function(n){ return f.elements[n].value.trim(); };
    wire(f, { email: function(){ return mail(g('email')); }, password: function(){ return f.elements.password.value ? '' : '비밀번호를 적어 주세요.'; } }, function(){
      tell(f, '확인하는 중입니다.', 'busy');
      API.auth.signIn(g('email'), f.elements.password.value).then(function(){ return enter(); }).then(null, function(err){
        if (err && err.needsCode) { S.code = { email: g('email') }; return go('#/code'); }   /* 가입하고 메일의 코드를 넣지 않은 계정 */
        tell(f, API.say(err), 'err');
      });
    });
  }
  /* 로그인이 끝난 뒤: 확인된 회원이고 돌아갈 곳(?next)이 있으면 그리로, 아니면 내 페이지 (상태에 맞는 화면은 route 가 고른다) */
  function enter(){
    return API.me().then(function(me){
      S.me = me; var to = S.want || '#/'; S.want = '';
      if (active(me) && NEXT) location.replace(NEXT); else swap(to);
    });
  }

  /* ── 가입과 본인 확인: 같은 폼. how 가 'join' 이면 이메일 · 비밀번호까지 (새 계정), 'check' 면 로그인한 사람의 본인 확인 (처음이거나, 신청 내용을 고쳐 다시 낼 때) ── */
  function Apply(how){
    var join = how === 'join', m = S.me && S.me.member, d = m || stored(), auto = S.join.auto, said = S.said, name = join ? '가입' : '본인 확인'; S.said = '';
    var tips = (auto.indexOf('roster') >= 0 ? '<span class="hint">학번과 이름이 전공 명단과 맞으면 바로 확인됩니다.</span>' : '') +
      (auto.indexOf('email') >= 0 ? '<span class="hint">학교 메일(<span>@' + esc(S.join.domains[0]) + '</span>)로 가입하면 바로 확인됩니다.</span>' : '');
    screen(name, (m ? BACK : '') + '<h1 class="h1">' + name + '</h1><p class="note">* 표시한 칸은 꼭 적어 주세요.</p>', '<form class="form" novalidate>' +
      group('어떤 분이신가요', 'kind', radios('kind', Object.keys(API.KINDS).map(function(k){ return [k, API.KINDS[k]]; }), API.KINDS[d.kind] ? d.kind : 'student'), { radio: true }) +
      '<div class="grid2">' + field('이름', 'name', d.name, { req: true, max: 40, attrs: ' autocomplete="name"', hint: '실명을 적습니다. 본인 확인에 씁니다.' }) +
      field('학번', 'student_no', d.student_no, { req: true, max: 20, only: 'student', attrs: ' inputmode="numeric" autocomplete="off"', more: tips || '<span class="hint">' + LATER + '</span>' }) +
      field('졸업 연도', 'grad_year', d.grad_year, { max: 4, only: 'alumni', attrs: ' inputmode="numeric" autocomplete="off"' }) + '</div>' +
      field('조교에게 전할 말', 'note', d.note, { textarea: true, max: 500, only: 'alumni faculty', hint: LATER }) +
      (join ? '<div class="grid2">' + field('이메일', 'email', d.email, { req: true, type: 'email', max: 120, attrs: MAILBOX }) + field('비밀번호', 'password', '', { req: true, type: 'password', attrs: ' autocomplete="new-password"', hint: '8자 이상' }) + '</div>' : '') +
      tick('agree', '이름과 학번을 본인 확인에 쓰는 데 동의합니다.') + actions(join ? '가입하기' : '신청하기') + '</form>' +
      (join || m ? '' : '<p class="acts under">' + (can(S.me, 'admin') ? '<a class="tlink" href="/admin.html">조교 화면</a>' : '') + '<button type="button" class="tlink" data-out>로그아웃</button><span class="msg" role="alert"></span></p>'));
    var f = app.querySelector('form'), g = function(n){ return f.elements[n].value.trim(); }, kind = function(){ return f.elements.kind.value; };
    function pick(){                                                              /* 고른 종류에 맞는 칸만 보인다. 가려진 칸에 적어 둔 것은 남는다 (다시 고르면 돌아온다) */
      var k = kind(); all(f, '[data-only]').forEach(function(el){ el.hidden = el.getAttribute('data-only').split(' ').indexOf(k) < 0; });
      f.elements.note.placeholder = k === 'alumni' ? '재학 때의 학번이나 지도 교수처럼 확인에 도움이 되는 것을 적어 주세요.' : '';
    }
    function asked(){ var k = kind(); return { kind: k, name: g('name'), student_no: k === 'student' ? g('student_no') : null, grad_year: k === 'alumni' ? g('grad_year') : null, note: k === 'student' ? null : g('note') }; }
    pick(); if (said) tell(f, said, 'err');
    f.addEventListener('change', pick);
    if (!m) f.addEventListener('input', function(){ store({ kind: kind(), name: g('name'), student_no: g('student_no'), grad_year: g('grad_year'), note: g('note'), email: join ? g('email') : d.email }); });
    var CHECK = {
      name: function(){ return g('name') ? '' : '이름을 적어 주세요.'; },
      student_no: function(){ return kind() !== 'student' || g('student_no') ? '' : '학번을 적어 주세요.'; },
      grad_year: function(){ return kind() !== 'alumni' || !g('grad_year') || /^(19|20)\d\d$/.test(g('grad_year')) ? '' : '연도는 네 자리 숫자로 적어 주세요.'; }
    };
    if (join) { CHECK.email = function(){ return mail(g('email')); }; CHECK.password = function(){ return pass(f.elements.password.value); }; }
    CHECK.agree = function(){ return f.elements.agree.checked ? '' : '동의에 체크해 주세요.'; };
    wire(f, CHECK, function(){
      var p = asked(); tell(f, '확인하는 중입니다.', 'busy');
      (join ? API.auth.signUp(g('email'), f.elements.password.value) : Promise.resolve({})).then(function(r){
        if (r && r.needsCode) { S.code = { email: g('email'), p: p }; return go('#/code'); }
        return apply(p, join);
      }).then(null, function(err){ tell(f, API.say(err), 'err'); if (join && (err.code === 'taken' || err.code === 'weak')) goTo(f, err.code === 'weak' ? 'password' : 'email'); });
    }, true);
  }
  /* 본인 확인을 보낸다. 바로 확인되면 내 페이지로(돌아갈 곳이 있으면 그리로), 아니면 확인 대기 화면.
     signed: 방금 계정을 만들었다 — 여기서 실패하면 계정은 이미 있으니 가입 폼으로 돌아가지 않고, 이메일 · 비밀번호가 없는 본인 확인 화면에서 까닭을 보여 준다 */
  function apply(p, signed){
    return API.join(p).then(function(me){
      S.me = me; S.code = null; store(null);
      if (active(me) && NEXT) return location.replace(NEXT);
      S.flash = active(me) ? '확인되었습니다. 포트폴리오를 채워 보세요.' : ''; swap('#/');
    }, function(err){
      if (!signed) throw err;
      return API.me().then(function(me){ if (!me) throw err; S.me = me; S.code = null; S.said = API.say(err); swap('#/'); });
    });
  }

  /* ── 메일로 받은 코드 (가입). 로그인하다가 온 사람(코드를 넣지 않고 나갔던 계정)은 확인한 뒤 본인 확인 화면으로 이어진다 ── */
  function Code(){
    var c = S.code;
    screen('메일 확인', '<h1 class="h1">메일을 확인해 주세요</h1><p class="lead"><span>' + esc(c.email) + '</span>로 보낸 여섯 자리 숫자를 넣어 주세요.</p>', '<form class="form slim" novalidate>' +
      field('코드', 'code', '', { req: true, max: 6, attrs: ' inputmode="numeric" autocomplete="one-time-code"' }) + actions('확인', '<button type="button" class="tlink">다시 보내기</button>') + '</form>');
    var f = app.querySelector('form'), g = function(){ return f.elements.code.value.trim(); };
    f.querySelector('.tlink').addEventListener('click', function(e){
      rest(e.currentTarget); API.auth.resendCode(c.email).then(function(){ tell(f, '다시 보냈습니다.'); }, function(err){ tell(f, API.say(err), 'err'); });
    });
    wire(f, { code: function(){ return six(g()); } }, function(){
      tell(f, '확인하는 중입니다.', 'busy');
      API.auth.verifyCode(c.email, g(), 'signup').then(function(){ return c.p ? apply(c.p, true) : enter(); }).then(null, function(err){ tell(f, API.say(err), 'err'); });
    });
  }

  /* ── 비밀번호 찾기: 이메일 → 메일의 코드와 새 비밀번호 ── */
  function Reset(){
    var to = '', done = false;                                                    /* done: 코드는 이미 맞았다 (코드는 한 번만 쓸 수 있으니, 비밀번호에서 막혔으면 다시 누를 때 비밀번호만 보낸다) */
    screen('비밀번호 찾기', '<h1 class="h1">비밀번호 찾기</h1>', '<form class="form slim" novalidate>' + field('이메일', 'email', '', { req: true, type: 'email', max: 120, attrs: MAILBOX }) + actions('코드 보내기') + '</form>');
    var f = app.querySelector('form');
    wire(f, { email: function(){ return mail(f.elements.email.value.trim()); } }, function(){
      to = f.elements.email.value.trim(); tell(f, '보내는 중입니다.', 'busy');
      API.auth.sendReset(to).then(Fresh, function(err){ tell(f, API.say(err), 'err'); });
    });
    function Fresh(){
      screen('비밀번호 찾기', '<h1 class="h1">비밀번호 찾기</h1><p class="lead"><span>' + esc(to) + '</span>로 보낸 여섯 자리 숫자를 넣어 주세요.</p>', '<form class="form slim" novalidate>' +
        field('코드', 'code', '', { req: true, max: 6, attrs: ' inputmode="numeric" autocomplete="one-time-code"' }) + field('새 비밀번호', 'password', '', { req: true, type: 'password', attrs: ' autocomplete="new-password"', hint: '8자 이상' }) +
        actions('바꾸기', '<button type="button" class="tlink">다시 보내기</button>') + '</form>');
      var f2 = app.querySelector('form'), pw = function(){ return f2.elements.password.value; };
      f2.querySelector('.tlink').addEventListener('click', function(e){
        rest(e.currentTarget); API.auth.sendReset(to).then(function(){ tell(f2, '다시 보냈습니다.'); }, function(err){ tell(f2, API.say(err), 'err'); });
      });
      wire(f2, { code: function(){ return done ? '' : six(f2.elements.code.value.trim()); }, password: function(){ return pass(pw()); } }, function(){
        tell(f2, '확인하는 중입니다.', 'busy');
        (done ? Promise.resolve() : API.auth.verifyCode(to, f2.elements.code.value.trim(), 'recovery').then(function(){ done = true; }))
          .then(function(){ return API.auth.setPassword(pw()); }).then(function(){ return enter(); }).then(null, function(err){ tell(f2, API.say(err), 'err'); if (done) goTo(f2, 'password'); });
      });
    }
  }

  /* ── 확인을 기다리는 동안 · 반려 · 이용 정지 ── */
  function Waiting(){
    var m = S.me.member;
    screen('내 페이지', '<h1 class="h1">확인을 기다리고 있습니다</h1><p class="lead">조교가 확인하면 작품 게시와 연락을 쓸 수 있습니다.</p>',
      facts([['종류', esc(API.KINDS[m.kind])], ['이름', esc(m.name)], ['학번', m.kind === 'student' ? esc(m.student_no) : ''], ['졸업 연도', m.kind === 'alumni' ? esc(m.grad_year) : '']]) +
      '<p class="acts under"><a class="tlink" href="#/apply">신청 내용 고치기</a><a class="tlink" href="#/portfolio">포트폴리오 미리 채우기</a><button type="button" class="tlink" data-out>로그아웃</button><span class="msg" role="alert"></span></p>');
  }
  function Rejected(){
    screen('내 페이지', '<h1 class="h1">확인되지 않았습니다</h1>' + (S.me.member.reason ? '<p class="lead">' + esc(S.me.member.reason) + '</p>' : ''),
      '<p class="acts"><a class="btn solid" href="#/apply">다시 신청하기</a><button type="button" class="tlink" data-out>로그아웃</button><span class="msg" role="alert"></span></p>');
  }
  function Suspended(){
    screen('내 페이지', '<h1 class="h1">이용이 정지되었습니다</h1>' + (S.me.member.reason ? '<p class="lead">' + esc(S.me.member.reason) + '</p>' : ''),
      '<p class="acts"><button type="button" class="btn ghost" data-out>로그아웃</button><span class="msg" role="alert"></span></p>');
  }
  app.addEventListener('click', function(e){                                      /* 로그아웃은 여러 화면에 있다 */
    var b = e.target.closest && e.target.closest('[data-out]'), msg = b && b.parentNode.querySelector('.msg'); if (!b) return;
    b.disabled = true; S.out = true;
    API.auth.signOut().then(function(){ S.out = false; S.me = null; touched(false); swap('#/login'); }, function(err){ S.out = false; b.disabled = false; msg.textContent = API.say(err); });
  });

  /* ── 내 페이지의 탭: 이 목록 하나가 정한다. 기능을 더하려면(공지 · 모임 …) 여기에 한 줄을 넣고 그리는 함수를 하나 짓는다.
     id: 주소 #/<id> (확인된 회원에게는 맨 앞 탭이 첫 화면 #/ 이다) · name: 탭의 이름 · show(me): 이 사람에게 보이는가 · render(el, me): el 안에 그린다.
     count(me): 이름 옆의 작은 수 (없어도 된다) · keep: 다른 탭에 다녀와도 적던 것이 남게, 한 번 그린 것을 그대로 둔다 ── */
  var SECTIONS = [
    { id: 'portfolio', name: '포트폴리오', show: function(me){ return !!me.profile; }, render: Portfolio, keep: true },
    { id: 'works', name: '작품', show: function(me){ return can(me, 'work'); }, render: Works },
    { id: 'inbox', name: '받은 연락', show: active, render: Inbox, count: function(me){ return me.unread; } },
    { id: 'suggest', name: '건의', show: function(me){ return can(me, 'suggest') || can(me, 'council') || can(me, 'faculty'); }, render: Suggest },
    { id: 'settings', name: '계정', show: function(){ return true; }, render: Settings }
  ];
  var kept = {};
  function who(){                                                                 /* 이름과 그 아래 한 줄. 확인 전에는 포트폴리오가 아직 공개되지 않으니 상태만 적는다 */
    var me = S.me, p = me.profile || me.member;
    return (active(me) ? '' : BACK) + '<h1 class="h1">' + esc(p.name) + '</h1><p class="work-by"><span>' + esc(API.KINDS[me.member.kind]) + '</span>' +
      (!active(me) ? '<span>확인 대기</span>' : (p.published ? '<a class="tlink" href="/portfolio.html#/by/' + esc(p.handle) + '">내 포트폴리오 보기</a>' : '') + (can(me, 'admin') ? '<a class="tlink" href="/admin.html">조교 화면</a>' : '')) + '</p>';
  }
  function counts(){ SECTIONS.forEach(function(s){ var el = s.count && app.querySelector('#tabs [data-id="' + s.id + '"] sup'); if (el) el.textContent = s.count(S.me) || ''; }); }
  function Page(id){
    var me = S.me, list = SECTIONS.filter(function(s){ return s.show(me); }), s = list.filter(function(x){ return x.id === id; })[0], sec = document.getElementById('sec');
    if (!sec) {                                                                   /* 틀은 한 번만 그린다: 탭을 오갈 때 초점과 보던 자리가 그대로 있게 */
      screen('내 페이지', '<div id="who">' + who() + '</div>', '<p class="said" role="status"></p><nav class="zones tabs" id="tabs" aria-label="내 페이지 메뉴">' +
        list.map(function(x){ return '<a data-id="' + x.id + '" href="#/' + (active(me) && x === list[0] ? '' : x.id) + '">' + x.name + (x.count ? '<sup></sup>' : '') + '</a>'; }).join('') + '</nav><div id="sec"></div>');
      sec = document.getElementById('sec'); kept = {}; counts();
      if (S.flash) { var note = app.querySelector('.said'), text = S.flash; S.flash = ''; setTimeout(function(){ note.textContent = text; }, 60); }   /* 그려진 뒤에 넣어야 화면 읽기가 읽는다 */
    }
    all(app, '#tabs a').forEach(function(a){ var on = a.getAttribute('data-id') === id; a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    var el = s.keep && kept[id]; sec.textContent = '';
    if (el) return sec.appendChild(el);
    el = document.createElement('section'); el.className = 'sec'; el.setAttribute('aria-label', s.name); sec.appendChild(el); if (s.keep) kept[id] = el;
    s.render(el, me);
  }

  /* ── 포트폴리오 탭: 공개 페이지(#/by/<주소>)에 보이는 것. 바뀐 칸만 보낸다 ── */
  function Portfolio(el, me){
    var p = me.profile, plus = p.kind !== 'student', pic = { file: null, url: p.avatar || null };   /* plus: 졸업생 · 교수·조교만 적는 칸 (일하는 곳 · 공개 이메일) */
    var KEYS = ['name', 'headline', 'fields', 'bio', 'links', 'avatar', 'handle', 'published', 'open'].concat(plus ? ['org', 'email'] : []);
    function link(l){ return '<div class="link"><input type="text" name="label" value="' + esc(l.label) + '" placeholder="이름" aria-label="링크 이름" maxlength="40"><input type="url" name="url" value="' + esc(l.url) + '" placeholder="https://" aria-label="링크 주소" maxlength="300" autocapitalize="off" spellcheck="false"><button type="button" class="tlink" data-cut>빼기</button></div>'; }
    function snap(v){                                                             /* 저장된 값을 폼에서 읽은 것과 같은 모양으로 (무엇이 바뀌었는지 견주려고) */
      var o = { name: v.name, headline: v.headline || '', bio: v.bio || '', handle: v.handle, published: !!v.published, open: !!v.open, avatar: v.avatar || null, fields: v.fields || [],
        links: (v.links || []).map(function(l){ return { label: l.label || '', url: l.url || '' }; }) };
      if (plus) { o.org = v.org || ''; o.email = v.email || null; } return o;
    }
    el.innerHTML = (active(me) ? '' : '<p class="note">확인이 끝나면 공개됩니다.</p>') + '<form class="form" novalidate>' +
      field('보이는 이름', 'name', p.name, { req: true, max: 40 }) +
      field('한 줄 소개', 'headline', p.headline, { max: 80, placeholder: '무엇을 만드는 사람인지 한 문장으로' }) +
      field('분야', 'fields', (p.fields || []).join(', '), { max: 140, placeholder: '인터랙션, 3D, 사운드', hint: '쉼표로 나눠 6개까지 적습니다.' }) +
      field('소개', 'bio', p.bio, { textarea: true, rows: 6, max: 2000 }) +
      (plus ? field('일하는 곳', 'org', p.org, { max: 60 }) : '') +
      group('링크', 'links', '<div class="links">' + (p.links || []).map(link).join('') + '</div><button type="button" class="tlink" data-add>링크 더하기</button>') +
      group('사진 (jpg · png, 5MB 이하)', 'avatar', '<div class="media pic"><div class="well"><div class="view"></div><span class="ask">사진 고르기</span><input type="file" name="avatar" aria-label="사진 고르기" accept="' + PIC.types.join(',') + '"></div>' +
        '<div class="file"><span class="hint">포트폴리오의 이름 옆에 작게 보입니다.</span><span class="got" hidden><span class="fn"></span><button type="button" class="tlink">빼기</button></span></div></div>') +
      field('주소', 'handle', p.handle, { req: true, max: 30, pre: '/portfolio#/by/', hint: '포트폴리오의 주소가 됩니다.', attrs: ' autocomplete="off" autocapitalize="off" spellcheck="false"' }) +
      (plus ? field('공개 이메일', 'email', p.email, { type: 'email', max: 120, attrs: MAILBOX, hint: '포트폴리오에 보입니다. 비워 두면 보이지 않습니다.' }) : '') +
      '<div class="checks">' + tick('published', '포트폴리오를 공개합니다', p.published) + tick('open', '연락을 받습니다', p.open) + '</div>' + actions('저장') + '</form>';
    var f = el.querySelector('form'), g = function(n){ return f.elements[n].value.trim(); }, was = snap(p);
    var list = f.querySelector('.links'), add = f.querySelector('[data-add]'), box = f.querySelector('[data-f="avatar"]'), fi = f.elements.avatar, well = fi.parentNode;
    function links(){ return all(list, '.link').map(function(r){ return { label: r.children[0].value.trim(), url: r.children[1].value.trim() }; }).filter(function(l){ return l.label || l.url; }); }
    function room(){ add.hidden = list.children.length >= 8; }
    function show(){                                                              /* 사진 칸: 새로 고른 파일이 있으면 그것을, 없으면 저장된 사진을 보여 준다 */
      var src = pic.file ? URL.createObjectURL(pic.file) : pic.url, view = box.querySelector('.view'), got = box.querySelector('.got');
      view.textContent = ''; box.classList.toggle('has', !!src); got.hidden = !src; got.querySelector('.fn').textContent = pic.file ? pic.file.name : '';
      if (src) { var im = document.createElement('img'); im.alt = ''; im.src = src; view.appendChild(im); }
    }
    function read(){
      var o = { name: g('name'), headline: g('headline'), bio: g('bio'), handle: g('handle').toLowerCase(), published: f.elements.published.checked, open: f.elements.open.checked, avatar: pic.url,
        fields: g('fields').split(',').map(function(s){ return s.trim(); }).filter(Boolean), links: links() };
      if (plus) { o.org = g('org'); o.email = g('email') || null; } return o;
    }
    room(); show();
    f.addEventListener('input', function(){ touched(true); });
    add.addEventListener('click', function(){ list.insertAdjacentHTML('beforeend', link({})); room(); touched(true); list.lastChild.firstChild.focus(); });
    list.addEventListener('click', function(e){ if (!e.target.hasAttribute('data-cut')) return; e.target.parentNode.remove(); room(); setBad(f, 'links', ''); touched(true); add.focus(); });
    fi.addEventListener('change', function(){
      var file = fi.files && fi.files[0], why = !file ? '' : PIC.types.indexOf(file.type) < 0 ? 'jpg · png 이미지를 골라 주세요.' : file.size > PIC.max ? '5MB 이하의 이미지를 골라 주세요.' : '';
      setBad(f, 'avatar', why); if (why || !file) { fi.value = ''; return; }          /* 맞지 않는 파일이면 지금 사진을 그대로 둔다 */
      pic = { file: file, url: null }; show(); touched(true);
    });
    ['dragenter', 'dragleave', 'drop'].forEach(function(n){ fi.addEventListener(n, function(){ well.classList.toggle('drag', n === 'dragenter'); }); });
    ['dragover', 'drop'].forEach(function(n){ f.addEventListener(n, function(e){ if (e.target !== fi) e.preventDefault(); }); });   /* 판 밖에 놓친 파일을 브라우저가 열어 버려 적던 글이 사라지지 않게 */
    box.querySelector('.got button').addEventListener('click', function(){ pic = { file: null, url: null }; fi.value = ''; setBad(f, 'avatar', ''); show(); touched(true); fi.focus({ preventScroll: true }); });
    wire(f, {
      name: function(){ return g('name') ? '' : '이름을 적어 주세요.'; },
      fields: function(){ var v = read().fields; return v.length <= 6 && v.every(function(x){ return x.length <= 20; }) ? '' : '분야는 6개까지, 하나에 20자까지 적습니다.'; },
      links: function(){ return links().every(function(l){ return l.label && HTTP.test(l.url); }) ? '' : '링크마다 이름과 https:// 로 시작하는 주소를 적어 주세요.'; },
      handle: function(){ return HANDLE.test(g('handle').toLowerCase()) ? '' : '소문자 · 숫자 · - 로 3~30자를 적어 주세요.'; },
      email: function(){ return !plus || !g('email') || MAIL.test(g('email')) ? '' : '이메일 주소를 확인해 주세요.'; }
    }, function(){
      tell(f, pic.file ? '사진을 올리는 중입니다.' : '저장하는 중입니다.', 'busy');
      (pic.file ? API.upload(pic.file, API.mediaPath(API.workFolder(), 'me', 'image', pic.file)).then(function(url){ pic = { file: null, url: url }; fi.value = ''; tell(f, '저장하는 중입니다.', 'busy'); }) : Promise.resolve()).then(function(){
        var next = read(), patch = {}; KEYS.forEach(function(k){ if (JSON.stringify(next[k]) !== JSON.stringify(was[k])) patch[k] = next[k]; });
        return Object.keys(patch).length ? API.saveProfile(patch) : me.profile;
      }).then(function(saved){
        me.profile = saved; was = snap(saved); pic = { file: null, url: saved.avatar || null }; show(); touched(false);
        document.getElementById('who').innerHTML = who(); tell(f, '저장했습니다.');
      }, function(err){
        if (err.code !== 'taken') return tell(f, API.say(err), 'err');
        tell(f, '표시된 칸을 확인해 주세요.', 'err'); setBad(f, 'handle', '이미 쓰는 주소입니다.'); goTo(f, 'handle');
      });
    }, true);
  }

  /* ── 작품 탭: 내가 게시한 작품과, 남이 게시한 작품 가운데 내 이름이 이어진 것 ── */
  function Works(el, me){
    el.innerHTML = '<p class="acts"><a class="btn solid" href="/submit.html">작품 게시하기</a><span class="msg" role="alert"></span></p><div class="rows">' + WAIT + '</div><div></div>';
    var rows = el.children[1], more = el.children[2], msg = el.querySelector('.msg'), mine = [], shared = [];
    function row(w, k){
      var st = w.status === 'pending' ? '검토 대기' : w.status === 'rejected' ? '반려' : w.published ? '공개' : '숨김', ok = st === '공개' || st === '숨김';
      return '<div class="row-item ops" data-id="' + esc(w.id) + '"><span class="n">' + pad3(k + 1) + '</span><span class="t">' + esc(w.title) + '</span><span class="m"><span>' + st + '</span></span><span class="do">' +
        (st === '공개' ? '<a class="tlink" href="/portfolio.html#/work/' + esc(w.slug) + '">보기</a>' : '') + '<a class="tlink" href="/submit.html?edit=' + encodeURIComponent(w.id) + '">고치기</a>' +
        (ok ? '<button type="button" class="tlink" data-do="show">' + (w.published ? '숨기기' : '공개하기') + '</button>' : '') + '<button type="button" class="tlink" data-do="del">지우기</button></span></div>';
    }
    function part(w, k){
      var c = (w.credits || []).filter(function(x){ return x && x.id === me.user.id; })[0] || {};
      return '<div class="row-item ops" data-id="' + esc(w.id) + '"><span class="n">' + pad3(k + 1) + '</span><span class="t">' + esc(w.title) + '</span><span class="m"><span>' + esc(c.role) + '</span></span><span class="do">' +
        '<a class="tlink" href="/portfolio.html#/work/' + esc(w.slug) + '">보기</a><button type="button" class="tlink" data-do="un">내 이름 빼기</button></span></div>';
    }
    function draw(at){                                                            /* at: 다시 그린 뒤 초점을 둘 곳 (누른 단추가 사라지므로) */
      rows.innerHTML = mine.map(row).join('') || none('아직 게시한 작품이 없습니다.');
      more.innerHTML = shared.length ? '<h2 class="sub">함께 만든 작품</h2><div class="rows">' + shared.map(part).join('') + '</div>' : '';
      if (at !== undefined) (el.querySelector(at) || el.querySelector('.btn')).focus({ preventScroll: true });
    }
    el.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('[data-do]'), it = b && b.closest('[data-id]'); if (!it) return;
      var id = it.getAttribute('data-id'), act = b.getAttribute('data-do'), here = '[data-id="' + id + '"] [data-do="show"]', w = mine.concat(shared).filter(function(x){ return x.id === id; })[0];
      var run = act === 'show' ? function(){ return API.saveMyWork(id, { published: !w.published }).then(function(s){ mine[mine.indexOf(w)] = s; }); }
        : act === 'del' ? sure(b, '지우기', '정말 지우기') && function(){ return API.deleteMyWork(id).then(function(){ mine.splice(mine.indexOf(w), 1); }); }
        : sure(b, '내 이름 빼기', '정말 빼기') && function(){ return API.uncredit(id).then(function(){ shared.splice(shared.indexOf(w), 1); }); };
      if (!run) return;
      msg.textContent = ''; b.disabled = true;
      run().then(function(){ draw(here); }, function(err){ b.disabled = false; msg.textContent = API.say(err); });
    });
    Promise.all([API.myWorks(), API.creditedWorks().then(null, function(){ return []; })]).then(function(r){ mine = r[0] || []; shared = r[1] || []; draw(); }, function(err){ rows.innerHTML = none(esc(API.say(err))); });
  }

  /* ── 받은 연락 탭: 줄을 누르면 그 아래로 펼쳐지고, 펼친 것은 읽은 것이 된다 ── */
  function Inbox(el, me){
    el.innerHTML = (me.profile.open ? '' : '<p class="acts off"><span>연락 받기가 꺼져 있습니다.</span><a class="tlink" href="#/">포트폴리오에서 켜기</a></p>') + '<div class="rows">' + WAIT + '</div><p class="msg" role="alert"></p>';
    var rows = el.querySelector('.rows'), msg = el.querySelector('.msg'), list = [], by = {}, RE = 'Re: 서울예술대학교 디지털아트전공 포트폴리오';
    function item(m){
      var w = by[m.work], to = MAIL.test(m.email || '') ? 'mailto:' + encodeURIComponent(m.email).replace(/%40/g, '@') + '?subject=' + encodeURIComponent(RE) : '';   /* 주소에 ? 나 & 를 섞어 받는 사람을 더 넣지 못하게 */
      return fold(m.id, [esc(m.name) + (m.read_at ? '' : '<span class="vh">읽지 않음</span>'), esc(m.org), esc(API.PURPOSES[m.purpose]), day(m.created_at)], facts([
        ['보낸 분', m.from ? '<a class="tlink" href="/portfolio.html#/by/' + esc(m.from.handle) + '">' + esc(m.name) + '</a>' : ''],
        ['소속 · 직함', '<span>' + esc(m.org) + '</span> · <span>' + esc(m.job) + '</span>'],
        ['이메일', to ? esc(m.email) : ''],
        ['작품', w ? '<a class="tlink" href="/portfolio.html#/work/' + esc(w.slug) + '"><span>' + esc(w.title) + '</span>' + (m.role ? ' — <span>' + esc(m.role) + '</span>' : '') + '</a>' : esc(m.role)],
        ['확인 주소', HTTP.test(m.proof || '') ? '<a class="tlink" href="' + safeUrl(m.proof) + '" target="_blank" rel="noopener noreferrer">' + esc(m.proof) + NEW + '</a>' : '']
      ]) + '<div class="prose"><p>' + esc(m.body) + '</p></div><p class="acts">' + (to ? '<a class="btn solid" href="' + esc(to) + '">이메일로 답하기</a>' : '') + '<button type="button" class="tlink" data-do="del">지우기</button></p>', m.read_at ? '' : ' is-new');
    }
    function draw(){ rows.innerHTML = list.map(item).join('') || none('아직 받은 연락이 없습니다.'); me.unread = list.filter(function(m){ return !m.read_at; }).length; counts(); }
    function find(it){ return list.filter(function(m){ return m.id === it.getAttribute('data-id'); })[0]; }
    folds(rows, function(it){
      var m = find(it); if (m.read_at) return;
      API.markRead(m.id).then(function(){ m.read_at = new Date().toISOString(); it.classList.remove('is-new'); var v = it.querySelector('.t .vh'); if (v) v.remove(); me.unread = Math.max(0, me.unread - 1); counts(); }, function(){ /* 읽음 표시를 못 했으면 다음에 펼칠 때 다시 한다 */ });
    });
    rows.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('[data-do]'), it = b && b.closest('.fold'); if (!it || !sure(b, '지우기', '정말 지우기')) return;
      var m = find(it); msg.textContent = ''; b.disabled = true;
      API.deleteMessage(m.id).then(function(){ list.splice(list.indexOf(m), 1); draw(); var nx = rows.querySelector('.row-item'); if (nx) nx.focus({ preventScroll: true }); }, function(err){ b.disabled = false; msg.textContent = API.say(err); });
    });
    Promise.all([API.inbox(), C.publicWorks('created_at.desc').then(null, function(){ return []; })]).then(function(r){
      list = r[0] || []; (r[1] || []).forEach(function(w){ by[w.slug] = w; }); draw();
    }, function(err){ rows.innerHTML = none(esc(API.say(err))); });
  }

  /* ── 건의 탭: 재학생은 보내고(학회 · 교수진), 학회 임원과 교수·조교는 받은 것에 답한다. 둘 다인 사람에게는 보내기가 위 ── */
  var SEAT = { council: '학회', faculty: '교수진' }, STATE = { 'new': '보냄', seen: '읽음', answered: '답변' };
  function Suggest(el, me){
    var send = can(me, 'suggest'), seat = can(me, 'council') || can(me, 'faculty');
    el.innerHTML = (send ? '<form class="form" novalidate>' + group('받는 곳', 'to_whom', radios('to_whom', Object.keys(SEAT).map(function(k){ return [k, SEAT[k]]; })), { radio: true }) +
      field('제목', 'title', '', { max: 80 }) + field('내용', 'body', '', { req: true, textarea: true, rows: 5, max: 4000 }) +
      tick('anonymous', '이름을 가리고 보냅니다', false, '받는 쪽에는 이름이 보이지 않습니다. 쓴 사람은 데이터베이스에만 남습니다.') + actions('보내기') + '</form><h2 class="sub">보낸 건의</h2><div class="rows">' + WAIT + '</div><p class="msg" role="alert"></p>' : '') +
      (seat ? '<h2 class="sub">받은 건의</h2><div class="rows">' + WAIT + '</div>' : '');
    var lists = all(el, '.rows');
    if (send) Sent(el.querySelector('form'), lists[0], el.querySelector('p.msg'));
    if (seat) Got(lists[send ? 1 : 0]);
  }
  function Sent(f, rows, msg){
    var list = [], g = function(n){ return f.elements[n].value.trim(); };
    function item(s){
      return fold(s.id, [esc(s.title || first(s.body)), SEAT[s.to_whom], STATE[s.status], day(s.created_at)], '<div class="prose"><p>' + esc(s.body) + '</p></div>' +
        (s.reply ? '<div class="reply"><h3 class="sub">답</h3><div class="prose"><p>' + esc(s.reply) + '</p></div></div>' : '') + '<p class="acts"><button type="button" class="tlink" data-do="del">지우기</button></p>');
    }
    function draw(){ rows.innerHTML = list.map(item).join('') || none('아직 보낸 건의가 없습니다.'); }
    wire(f, { to_whom: function(){ return f.elements.to_whom.value ? '' : '받는 곳을 골라 주세요.'; }, body: function(){ return g('body') ? '' : '내용을 적어 주세요.'; } }, function(){
      tell(f, '보내는 중입니다.', 'busy');
      API.suggest({ to_whom: f.elements.to_whom.value, title: g('title'), body: g('body'), anonymous: f.elements.anonymous.checked }).then(function(s){ f.reset(); list.unshift(s); draw(); tell(f, '보냈습니다.'); }, function(err){ tell(f, API.say(err), 'err'); });
    });
    folds(rows);
    rows.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('[data-do]'), it = b && b.closest('.fold'); if (!it || !sure(b, '지우기', '정말 지우기')) return;
      var s = list.filter(function(x){ return x.id === it.getAttribute('data-id'); })[0]; msg.textContent = ''; b.disabled = true;
      API.deleteSuggestion(s.id).then(function(){ list.splice(list.indexOf(s), 1); draw(); var nx = rows.querySelector('.row-item'); if (nx) nx.focus({ preventScroll: true }); }, function(err){ b.disabled = false; msg.textContent = API.say(err); });
    });
    API.mySuggestions().then(function(r){ list = r || []; draw(); }, function(err){ rows.innerHTML = none(esc(API.say(err))); });
  }
  function Got(rows){
    function item(s){
      var fresh = s.status === 'new';
      return fold(s.id, [esc(s.title || first(s.body)), s.author_name ? esc(s.author_name) : '이름 가림', fresh ? '읽지 않음' : STATE[s.status], day(s.created_at)], '<div class="prose"><p>' + esc(s.body) + '</p></div><form class="form" novalidate>' +
        field('답', 'reply', s.reply, { req: true, textarea: true, rows: 4, max: 4000 }) + actions('답하기', fresh ? '<button type="button" class="tlink">읽음으로 두기</button>' : '') + '</form>', fresh ? ' is-new' : '');
    }
    function mark(it, text){ it.classList.remove('is-new'); it.querySelector('.p').textContent = text; var b = it.querySelector('.actions .tlink'); if (b) b.remove(); }
    folds(rows);
    API.suggestionInbox().then(function(list){
      rows.innerHTML = (list || []).map(item).join('') || none('아직 받은 건의가 없습니다.');
      all(rows, '.fold').forEach(function(it){
        var f = it.querySelector('form'), id = it.getAttribute('data-id'), seen = f.querySelector('.tlink'), reply = function(){ return f.elements.reply.value.trim(); };
        if (seen) seen.addEventListener('click', function(){
          tell(f, '', 'busy'); API.answerSuggestion(id, { status: 'seen' }).then(function(){ tell(f, ''); mark(it, STATE.seen); f.elements.reply.focus({ preventScroll: true }); }, function(err){ tell(f, API.say(err), 'err'); });
        });
        wire(f, { reply: function(){ return reply() ? '' : '답을 적어 주세요.'; } }, function(){
          tell(f, '보내는 중입니다.', 'busy');
          API.answerSuggestion(id, { status: 'answered', reply: reply() }).then(function(){ mark(it, STATE.answered); tell(f, '답했습니다.'); }, function(err){ tell(f, API.say(err), 'err'); });
        });
      });
    }, function(err){ rows.innerHTML = none(esc(API.say(err))); });
  }

  /* ── 계정 탭: 비밀번호 · 로그아웃 · 탈퇴 ── */
  function Settings(el, me){
    el.innerHTML = '<form class="form slim" novalidate><div class="field"><span class="name">이메일</span><span class="val">' + esc(me.user.email) + '</span></div>' +
      field('새 비밀번호', 'password', '', { req: true, type: 'password', attrs: ' autocomplete="new-password"', hint: '8자 이상' }) + actions('바꾸기') + '</form>' +
      '<p class="acts out"><button type="button" class="btn ghost" data-out>로그아웃</button><span class="msg" role="alert"></span></p>' +
      '<div class="bye"><button type="button" class="tlink" aria-expanded="false" aria-controls="bye">탈퇴하기</button><div id="bye" hidden><p>포트폴리오와 작품, 받은 연락, 건의가 모두 지워집니다.</p>' +
      '<p class="acts"><button type="button" class="btn ghost">탈퇴</button><span class="msg" role="alert"></span></p></div></div>';
    var f = el.querySelector('form'), bye = el.querySelector('#bye'), ask = el.querySelector('.bye > .tlink'), quit = bye.querySelector('.btn');
    wire(f, { password: function(){ return pass(f.elements.password.value); } }, function(){
      tell(f, '확인하는 중입니다.', 'busy');
      API.auth.setPassword(f.elements.password.value).then(function(){ f.reset(); tell(f, '바꿨습니다.'); }, function(err){ tell(f, API.say(err), 'err'); });
    });
    ask.addEventListener('click', function(){ bye.hidden = !bye.hidden; ask.setAttribute('aria-expanded', !bye.hidden); });
    quit.addEventListener('click', function(){
      if (!sure(quit, '탈퇴', '정말 탈퇴')) return;
      quit.disabled = true; S.out = true;                                           /* 탈퇴하면 로그아웃도 된다: 그 소식에 로그인 화면으로 가지 않고 작품 페이지로 나간다 */
      API.leave().then(function(){ touched(false); store(null); location.href = '/portfolio.html'; }, function(err){ S.out = false; quit.disabled = false; bye.querySelector('.msg').textContent = API.say(err); });
    });
  }

  /* ── 옛 데이터베이스(회원 표가 아직 없음)와 못 읽었을 때 ── */
  function Legacy(){ screen('내 페이지', '<h1 class="h1">내 페이지</h1><p class="lead">회원 기능을 준비하고 있습니다.</p>', '<p class="acts"><a class="btn ghost" href="/portfolio.html">작품 보러 가기</a></p>'); }
  function Fail(err){
    console.error(err);
    screen('내 페이지', '<h1 class="h1">내 페이지</h1><p class="lead" role="alert">' + esc(API.say(err)) + '</p>', '<p class="acts"><button type="button" class="btn ghost">다시 불러오기</button></p>');
    app.querySelector('.acts .btn').addEventListener('click', boot);
  }

  /* ── 어느 화면인가: 로그인하지 않았으면 로그인 · 가입 · 비밀번호 찾기, 했으면 회원의 상태가 정한다.
     회원이 아님 → 본인 확인 / 확인 대기 · 반려 · 이용 정지 → 그 안내 (#/apply 는 신청 내용 고치기) / 확인됨 → 탭. 갈 수 없는 주소는 첫 화면으로 돌린다 ── */
  function route(){
    var me = S.me, m = me && me.member, st = m ? m.status : '', h = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (!me) {
      if (h === 'join') return Apply('join'); if (h === 'reset') return Reset(); if (h === 'code' && S.code) return Code();
      if (h !== 'login') { if (SECTIONS.some(function(s){ return s.id === h; })) S.want = '#/' + h; history.replaceState(null, '', location.pathname + location.search + '#/login'); }
      return Login();
    }
    var ids = st === 'active' || st === 'pending' ? SECTIONS.filter(function(s){ return s.show(me); }).map(function(s){ return s.id; }) : [], home = st === 'active' ? ids[0] : '';
    if (h === 'apply' ? st !== 'pending' && st !== 'rejected' : h && (ids.indexOf(h) < 0 || h === home)) return swap(h === 'reset' && ids.indexOf('settings') >= 0 ? '#/settings' : '#/');
    if (!m || h === 'apply') return Apply('check');
    if (st === 'active' || h) return Page(h || home);
    (st === 'pending' ? Waiting : st === 'rejected' ? Rejected : Suspended)();
  }
  function boot(){
    app.innerHTML = window.studentsNav('account') + '<div class="intro"><p class="mono kicker">04 — Students</p><p class="lead" role="status">불러오는 중입니다.</p></div>'; C.markAccount(app);
    API.ready().then(function(db){
      if (db === 'legacy') return Legacy();
      return Promise.all([API.me(), API.joinInfo()]).then(function(r){
        if (!S.join) API.auth.onChange(function(u){ if (!u && S.me && !S.out) { S.me = null; touched(false); swap('#/login'); } });   /* 다른 탭에서 로그아웃했거나 로그인이 풀렸을 때 */
        S.me = r[0]; S.join = r[1]; route();
      });
    }).then(null, Fail);
  }
  window.addEventListener('hashchange', function(){ if (S.join) route(); });
  boot();
})();
