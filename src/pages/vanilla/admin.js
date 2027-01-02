(function(){
  'use strict';
  var API = window.PortfolioAPI, D = window.PORTFOLIO_DATA || {};
  var app = document.getElementById('app'), nav = document.getElementById('nav'), toastEl = document.getElementById('toast');
  var CATS = API.CATS, RATIOS = API.RATIOS, KINDS = API.KINDS, PURPOSES = API.PURPOSES;
  var MAX_IMG = 15 * 1024 * 1024, MAX_VID = 50 * 1024 * 1024;
  var TABS = [['works', '작품'], ['members', '회원'], ['screen', '연락 확인'], ['suggest', '건의'], ['site', '설정']];
  var STATE = { rejected: '반려', suspended: '이용 정지' }, HOW = { roster: '명단', email: '학교 메일', staff: '조교' };   /* 확인됨이 아닌 회원의 상태 · 확인된 길 */
  var WHOM = { council: '학회', faculty: '교수진' }, SEEN = { 'new': '읽지 않음', seen: '읽음', answered: '답변' };
  var SETUP = '데이터베이스에 회원 설정이 아직 없습니다. 저장소 README 의 \'백엔드 할 일\'을 먼저 해 주세요.';

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function safeUrl(u){ return /^https?:\/\//i.test(u || '') ? esc(u) : '#'; }       /* 방문자가 적은 주소: http · https 만 링크가 된다 */
  function pad(n){ return ('00' + n).slice(-3); }
  function lines(v){ return String(v || '').split('\n').map(function(s){ return s.trim(); }).filter(Boolean); }
  function toast(m){ toastEl.textContent = m; toastEl.classList.add('is-on'); clearTimeout(toast.t); toast.t = setTimeout(function(){ toastEl.classList.remove('is-on'); }, 2400); }
  function errText(e){ return (e && (e.message || e.error_description || e.msg)) || String(e); }
  function statusOf(w){ return w.status || 'approved'; }
  function day(v){ var d = new Date(v); return isNaN(d) ? '' : '<time datetime="' + esc(v) + '">' + esc(d.toLocaleDateString('ko-KR')) + '</time>'; }
  function fact(name, html, wide){ return '<div' + (wide ? ' class="wide"' : '') + '><dt>' + name + '</dt><dd>' + html + '</dd></div>'; }
  function focus(sel){ var el = app.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
  function byId(rows, id){ for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i]; return null; }
  function word(map, k){ return esc(Object.prototype.hasOwnProperty.call(map, k) ? map[k] : k); }   /* 데이터베이스의 값(kind · status …)을 화면의 말로. 모르는 값은 그대로 보인다 */
  function pub(handle){ return !!handle && S.people.indexOf(handle) >= 0; }          /* 공개된 포트폴리오인가: 그때만 링크를 건다 */

  var S = { user: null, guest: null, works: [], site: {}, sel: null, draft: null, tab: 'works', loaded: false,
    ready: '', fail: null, members: [], queue: [], sugg: [], roster: 0, people: [], kind: 'all', q: '', whom: 'council', open: null, ask: null };   /* ready: 회원 표가 있는가 ('members' · 'legacy'). open: 펼친 줄. ask: 까닭을 적는 칸이 열린 회원 */

  /* 로그인은 Supabase 계정(이메일·비밀번호)으로 하고, 관리자인지는 데이터베이스의 admins 표가 정한다.
     실제로 막는 것은 이 화면이 아니라 데이터베이스의 규칙이다 (supabase/schema.sql) */
  function enter(user){                                                            /* 관리자면 들여보낸다. 아니면 로그인은 그대로 두고 조교가 아니라고만 알린다 (같은 계정으로 내 페이지를 쓰는 회원일 수 있다). 결과: 들어갔는지 */
    return API.isAdmin().then(function(yes){
      S.user = yes ? user : null; S.guest = yes ? null : user; render();
      if (yes) load(); return yes;
    });
  }
  function leave(){ S.user = S.guest = null; S.loaded = false; S.works = []; S.members = []; S.queue = []; S.sugg = []; S.ready = ''; S.fail = S.sel = S.draft = S.open = S.ask = null; render(); focus('h1'); }
  app.innerHTML = '<div class="empty">확인 중…</div>';
  API.auth.getUser().then(function(u){ return u && enter(u); }).then(function(ok){ if (!ok) render(); }, render);
  API.auth.onChange(function(u){ if (!u && (S.user || S.guest)) leave(); });        /* 로그아웃 단추 · 다른 탭에서 로그아웃 · 로그인이 풀림 */

  /* ── 데이터 ── */
  function load(){
    return Promise.all([API.listWorks({ all: true }), API.getSite(), S.ready ? null : more()]).then(function(r){
      S.works = r[0] || []; S.site = r[1] || {}; S.loaded = true;
      if (S.sel && S.sel !== 'new' && !S.works.some(function(w){ return w.id === S.sel; })) S.sel = null;
      render();
    }).catch(function(e){ S.loaded = true; render(); toast('불러오기 실패: ' + errText(e)); });
  }
  function more(){                                                                 /* 회원 · 확인할 연락 · 건의 · 명단. 회원 표가 없는 데이터베이스(legacy)에서는 읽지 않고, 못 읽어도 작품 탭은 돈다 */
    S.fail = null;
    return API.ready().then(function(kind){
      if (kind !== 'members') { S.ready = kind; return null; }
      return Promise.all([API.listMembers(), API.screenQueue(), API.suggestionInbox(), API.rosterCount(), API.people()]).then(function(r){
        S.members = r[0] || []; S.queue = r[1] || []; S.sugg = r[2] || []; S.roster = r[3] || 0; S.ready = kind;
        S.people = (r[4] || []).map(function(p){ return p.handle; });
      });
    }).then(null, function(e){ S.fail = e; });
  }
  var FRESH = { members: ['members', 'listMembers'], screen: ['queue', 'screenQueue'], suggest: ['sugg', 'suggestionInbox'] };
  function refresh(){                                                              /* 탭을 열 때 그 목록을 다시 읽는다 (화면을 열어 둔 사이에 들어온 가입 · 연락 · 건의). 달라졌을 때만 다시 그린다 */
    var f = FRESH[S.tab], tab = S.tab; if (!f || S.ready !== 'members') return;
    API[f[1]]().then(function(rows){
      if (JSON.stringify(rows) === JSON.stringify(S[f[0]])) return;
      var pane = document.getElementById('pane'), at = document.activeElement, tabbed = at && at.hasAttribute('data-tab');
      S[f[0]] = rows || []; if (S.tab !== tab || S.ask || (pane && pane.contains(at))) return;   /* 목록 안에서 무언가 하는 중이면 그대로 둔다 (다음에 그릴 때 함께 바뀐다) */
      render(); if (tabbed) focus('.tabs .is-on');
    }, function(){ /* 못 읽었으면 보던 것을 그대로 둔다 */ });
  }
  function current(){ if (S.sel === 'new') return S.draft; for (var i = 0; i < S.works.length; i++) if (S.works[i].id === S.sel) return S.works[i]; return null; }
  function siteVal(key){ return S.site[key] != null ? S.site[key] : D[key]; }
  function join(){                                                                 /* 가입 설정 (site 의 join 줄). 없는 값은 schema.sql 이 넣는 기본값으로 */
    var j = S.site.join || {};
    return { auto: Array.isArray(j.auto) ? j.auto : ['roster'], domains: Array.isArray(j.domains) && j.domains.length ? j.domains : ['student.seoularts.ac.kr'], review: !!j.review, screen: !!j.screen };
  }
  function approved(){ return S.works.filter(function(w){ return statusOf(w) === 'approved'; }); }
  function autoSlug(){ var base = 'work-' + pad(approved().length + 1); var taken = S.works.some(function(w){ return w.slug === base; }); return taken ? base + '-' + Date.now().toString(36) : base; }

  /* ── 화면 ── */
  function render(){
    var u = S.user || S.guest;
    nav.innerHTML = (S.user ? '<a href="portfolio.html" target="_blank" rel="noopener">사이트 보기 ↗</a><a href="submit.html" target="_blank" rel="noopener">게시 페이지 ↗</a>' : '<a href="portfolio.html">사이트 보기 ↗</a>') +
      (u ? '<span class="who">' + esc(u.email || 'admin') + '</span><button type="button" id="logout">로그아웃</button>' : '');
    var lo = document.getElementById('logout'); if (lo) lo.addEventListener('click', function(){ API.auth.signOut().catch(function(){ toast('로그아웃하지 못했습니다. 인터넷 연결을 확인해 주세요.'); }); });
    if (S.guest) return Guest();
    if (!S.user) return Login();
    if (!S.loaded) { app.innerHTML = '<div class="empty">불러오는 중…</div>'; return; }
    Dash();
  }

  function Login(){
    app.innerHTML =
      '<form class="login" id="login" autocomplete="on"><div><div class="label">admin</div><h1 style="margin-top:6px" tabindex="-1">포트폴리오 관리</h1></div>' +
      '<label class="field"><span class="label">이메일</span><input type="email" name="email" required autocomplete="username" autocapitalize="off" spellcheck="false"></label>' +
      '<label class="field"><span class="label">비밀번호</span><input type="password" name="password" required autocomplete="current-password"></label>' +
      '<div class="msg" id="lmsg" role="alert"></div><div><button class="btn primary" type="submit">로그인</button></div></form>';
    var f = document.getElementById('login'), m = document.getElementById('lmsg'), btn = f.querySelector('button');
    function no(why){ m.className = 'msg err'; m.textContent = why; btn.disabled = false; }
    f.addEventListener('submit', function(e){
      e.preventDefault();
      m.className = 'msg'; m.textContent = '확인 중…'; btn.disabled = true;
      API.auth.signIn(f.elements.email.value.trim(), f.elements.password.value).then(enter).then(null, function(err){ no(whyNot(err)); });   /* 조교가 아닌 계정이면 enter 가 아래 Guest 화면을 그린다 */
    });
  }
  function Guest(){                                                                /* 조교가 아닌 회원이 로그인한 채로 왔다: 로그아웃시키지 않고 갈 곳을 알려 준다 */
    app.innerHTML = '<div class="login"><div><div class="label">admin</div><h1 style="margin-top:6px" tabindex="-1">포트폴리오 관리</h1></div>' +
      '<div class="msg" role="alert">관리자로 등록된 계정이 아닙니다.</div><div><a class="btn primary" href="/account">내 페이지</a></div></div>';
    focus('h1');
  }
  function whyNot(e){                                                              /* 로그인이 안 된 까닭을 사람 말로. 조교가 Supabase 에서 손봐야 하는 것은 어디를 볼지까지, 그 밖은 API 의 문장 그대로 */
    return e.needsCode ? '이메일 확인이 끝나지 않은 계정입니다. Supabase 의 Users 에서 확인해 주세요.'
      : e.detail === 'email_provider_disabled' ? 'Supabase 에서 이메일 로그인이 꺼져 있습니다. Sign In / Providers 에서 Email 을 켜 주세요.'
      : e.code === 'setup' ? '데이터베이스에 관리자 설정이 아직 없습니다. supabase/schema.sql 을 먼저 실행해 주세요.'
      : API.say(e);
  }

  function rowHtml(w, n){
    var st = statusOf(w);
    return '<div class="row ' + esc(st) + (w.id === S.sel ? ' is-sel' : '') + (st === 'approved' && !w.published ? ' draft' : '') + '" data-id="' + esc(w.id) + '" title="' + esc(w.slug) + '" tabindex="0" role="button">' +
      '<span class="n">' + (st === 'approved' ? pad(n) : st === 'pending' ? '대기' : '반려') + '</span>' +
      '<span class="t"><span>' + esc(w.title || '(제목 없음)') + '</span><small>' + esc(w.student || '') + (w.student ? ' · ' : '') + esc(w.category || '') + (w.zone === 'alumni' ? ' · 졸업생' : '') + (st === 'approved' && !w.published ? ' · 비공개' : '') + (w.owner ? ' · <span>회원 게시</span>' : '') + '</small></span>' +
      (st === 'approved' ? '<span class="ops"><button type="button" data-move="-1" title="위로" aria-label="위로">▲</button><button type="button" data-move="1" title="아래로" aria-label="아래로">▼</button></span>' : '<span></span>') + '</div>';
  }
  function WorkList(){
    var pending = S.works.filter(function(w){ return statusOf(w) === 'pending'; }), ok = approved(), rejected = S.works.filter(function(w){ return statusOf(w) === 'rejected'; });
    return '<div class="list"><div class="head"><span class="label">works</span><button class="btn" type="button" id="add">+ 새 작품</button></div>' +
      (pending.length ? '<div class="group"><div class="gh"><span class="label hot">검토 대기 · ' + pending.length + '</span><span class="label">게시 페이지에서 들어온 작품</span></div>' + pending.map(function(w){ return rowHtml(w, 0); }).join('') + '</div>' : '') +
      '<div class="group"><div class="gh"><span class="label">게시 목록 · ' + ok.length + '</span><span class="label">▲▼ 순서 = 번호</span></div>' +
      (ok.length ? ok.map(function(w, i){ return rowHtml(w, i + 1); }).join('') : '<div class="empty">아직 게시된 작품이 없습니다. 새 작품을 추가하거나 대기 작품을 승인하면 사이트에 여기 목록이 보입니다.</div>') + '</div>' +
      (rejected.length ? '<div class="group"><div class="gh"><span class="label">반려 · ' + rejected.length + '</span></div>' + rejected.map(function(w){ return rowHtml(w, 0); }).join('') + '</div>' : '') +
      '</div>';
  }
  var PANE = { members: Members, screen: Screen, suggest: Suggest, site: SiteForm };
  function Dash(){
    var wait = { works: S.works.filter(function(w){ return statusOf(w) === 'pending'; }).length, members: S.members.filter(function(m){ return m.status === 'pending'; }).length,
      screen: S.queue.length, suggest: S.sugg.filter(function(s){ return s.status === 'new'; }).length };   /* 탭 옆의 수: 조교의 손을 기다리는 것이 있는 곳 */
    app.innerHTML = (API.mode === 'local' ? '<div class="mode">' + esc(API.label) + '</div>' : '') +
      '<div class="tabs">' + TABS.map(function(t){ return '<button type="button" data-tab="' + t[0] + '"' + (S.tab === t[0] ? ' class="is-on" aria-current="true"' : '') + '><span>' + t[1] + '</span>' + (wait[t[0]] ? '<sup>' + wait[t[0]] + '</sup>' : '') + '</button>'; }).join('') + '</div>' +
      (S.tab === 'works' ? '<div class="dash">' + WorkList() + '<div>' + WorkForm() + '</div></div>' : '<div class="pane" id="pane" tabindex="-1">' + PANE[S.tab]() + '</div>');

    Array.prototype.forEach.call(app.querySelectorAll('[data-tab]'), function(b){
      b.addEventListener('click', function(){ S.tab = b.getAttribute('data-tab'); S.open = S.ask = null; render(); focus('.tabs .is-on'); refresh(); });
    });
    if (S.tab !== 'works') { bindPane(); if (S.tab === 'site') bindSite(); return; }
    document.getElementById('add').addEventListener('click', function(){
      S.draft = { title: '', student: '', category: CATS[0], zone: 'current', year: '', tools: [], slug: '', statement: '', dimensions: '', exhibition: '', video_url: '', paragraphs: [], ratio: '16:10', image: '', video: '', credits: [], published: true, status: 'approved' };
      S.sel = 'new'; render();
    });
    Array.prototype.forEach.call(app.querySelectorAll('.row'), function(row){
      row.addEventListener('click', function(e){
        var mv = e.target.getAttribute && e.target.getAttribute('data-move');
        if (mv) { move(row.getAttribute('data-id'), parseInt(mv, 10)); return; }
        S.sel = row.getAttribute('data-id'); render();
      });
      row.addEventListener('keydown', function(e){ if ((e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); row.click(); } });
    });
    bindWork();
  }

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
  function field(label, name, value, opts){
    opts = opts || {};
    var inner;
    if (opts.select) inner = '<select name="' + name + '">' + opts.select.map(function(o){ var ov = Array.isArray(o) ? o[0] : o, ol = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(ov) + '"' + (ov === value ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>';   /* 선택지: 문자열 또는 [값, 보이는 글] */
    else if (opts.textarea) inner = '<textarea name="' + name + '" rows="' + (opts.rows || 3) + '" placeholder="' + esc(opts.placeholder || '') + '">' + esc(value) + '</textarea>';
    else inner = '<input type="text" name="' + name + '" value="' + esc(value) + '" placeholder="' + esc(opts.placeholder || '') + '">';
    return '<label class="field"><span class="label">' + esc(label) + '</span>' + inner + (opts.hint ? '<span class="hint">' + esc(opts.hint) + '</span>' : '') + '</label>';
  }
  function preview(kind, url){
    if (!url) return kind === 'video' ? '' : 'no image';
    if (kind === 'video') {
      var embed = getEmbedInfo(url);
      if (embed) return '<iframe src="' + esc(embed.embedUrl) + '" style="width:100%;height:100%;border:0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
      return '<video src="' + esc(url) + '" muted loop autoplay playsinline></video>';
    }
    return '<img src="' + esc(url) + '" alt="">';
  }
  function mediaBlock(kind, url){
    var isVideo = kind === 'video';
    return '<div class="field"><span class="label">' + (isVideo ? 'video · 영상 (선택, mp4 · webm, 50MB 이하)' : 'image · 대표 이미지 (jpg · png · gif, 15MB 이하)') + '</span><div class="media"><div class="well" id="well-' + kind + '">' + preview(kind, url) + '</div>' +
      '<div class="file"><input type="file" name="' + kind + 'File" accept="' + (isVideo ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/gif,image/webp,image/avif') + '">' +
      '<input type="text" name="' + kind + '" value="' + esc(url || '') + '" placeholder="또는 주소를 직접 입력" style="background:none;border:0;border-bottom:1px solid var(--b24);padding:6px 0;outline:0;border-radius:0;width:100%">' +
      (url ? '<button class="btn" type="button" data-clear="' + kind + '">지우기</button>' : '') + '</div></div>' +
      '<span class="hint">' + (isVideo ? '선택사항입니다. 등록 시 포트폴리오 상세 페이지에서 영상 플레이어로 재생되며, 없으면 비워둡니다.' : '첫 화면 궤도의 타일과 목록의 미리보기에 쓰입니다. GIF 도 됩니다.') + '</span></div>';
  }

  /* 만든 사람들: 한 줄이 한 사람 "이름 | 맡은 역할". 조교가 넣는 값은 데이터베이스가 다듬지 않으므로(works_guard 는 회원의 쓰기만 본다) 여기서 같은 한도를 본다 */
  function creditText(list){ return (list || []).filter(function(c){ return c && c.name; }).map(function(c){ return c.name + (c.role ? ' | ' + c.role : ''); }).join('\n'); }
  function creditNames(text){ return lines(text).map(function(l){ return l.split('|')[0].trim(); }).filter(Boolean); }
  function credits(text, old){
    var had = (old || []).slice(), out = lines(text).map(function(l){
      var i = l.indexOf('|'), name = (i < 0 ? l : l.slice(0, i)).trim(), role = i < 0 ? '' : l.slice(i + 1).trim(), id = null;
      if (!name || name.length > 40 || role.length > 60) throw new Error('만든 사람들은 줄마다 이름(40자까지) | 맡은 역할(60자까지)로 적어 주세요.');
      for (var k = 0; k < had.length; k++) if (had[k] && had[k].id && had[k].name === name) { id = had[k].id; had[k] = null; break; }   /* 포트폴리오와 이어져 있던 사람은 이름이 그대로면 이어 둔다 */
      return { name: name, role: role, id: id };
    });
    if (out.length > 12) throw new Error('만든 사람들은 12명까지 적을 수 있습니다.');
    return out;
  }

  function WorkForm(){
    var w = current();
    if (!w) return '<div class="empty">왼쪽 목록에서 작품을 고르거나 "새 작품"을 누르세요. 게시 페이지로 들어온 작품은 "검토 대기"에 모입니다.</div>';
    var isNew = S.sel === 'new', st = statusOf(w);
    return '<form class="form" id="wf">' +
      '<div class="label">' + (isNew ? 'new work' : (st === 'pending' ? 'pending · ' : st === 'rejected' ? 'rejected · ' : 'work · ') + esc(w.slug)) + '</div>' +
      (st !== 'approved' || w.submitter_email ? '<div class="submitter"><span class="label">' + (st === 'pending' ? '검토 대기 · 게시 페이지에서 제출됨' : st === 'rejected' ? '반려됨' : '게시 페이지에서 제출됨') + '</span>' +
        (w.submitter_email ? '<span>제출자 이메일 · <a href="mailto:' + esc(w.submitter_email) + '">' + esc(w.submitter_email) + '</a></span>' : '') +
        (w.submitter_note ? '<span style="color:var(--b70)">' + esc(w.submitter_note) + '</span>' : '') +
        (w.created_at ? '<span class="label" style="color:var(--b45)">' + esc(String(w.created_at).slice(0, 10)) + '</span>' : '') + '</div>' : '') +
      (S.ready === 'members'                                                          /* 만든 사람들 칸은 그 칸이 있는 데이터베이스에서만 (없는 곳에서는 저장할 때 조용히 빠진다) */
        ? field('title · 작품 제목', 'title', w.title) +
          field('credits · 만든 사람들', 'credits', creditText(w.credits), { textarea: true, rows: 3, placeholder: '김하나 | 기획 · 연출', hint: '한 줄에 한 사람씩 이름 | 맡은 역할 (12명까지)' }) +
          field('student · 참여자', 'student', w.student, { hint: '만든 사람들이 비었을 때만 적습니다. 적혀 있으면 그 이름으로 저절로 이어집니다.' })
        : '<div class="grid2">' + field('title · 작품 제목', 'title', w.title) + field('student · 학생 이름', 'student', w.student) + '</div>') +
      '<div class="grid2">' + field('category · 분야', 'category', w.category, { select: CATS }) + field('year · 연도', 'year', w.year, { placeholder: '2026' }) + '</div>' +
      field('zone · 구분', 'zone', w.zone || 'current', { select: [['current', '재학생'], ['alumni', '졸업생']], hint: 'works 페이지에서 재학생·졸업생 탭으로 나뉘어 보입니다' }) +
      '<div class="grid2">' + field('tools · 도구', 'tools', (w.tools || []).join(', '), { placeholder: 'TouchDesigner, Kinect', hint: '쉼표로 구분' }) + field('slug · 주소', 'slug', w.slug, { placeholder: autoSlug(), hint: '영문·숫자·하이픈. 비우면 자동' }) + '</div>' +
      field('statement · 한 줄 설명 (컨셉)', 'statement', w.statement, { textarea: true, rows: 2, hint: '상세 페이지 ABOUT 상단 대표 문구' }) +
      field('dimensions · 규격 및 재료', 'dimensions', w.dimensions || '', { textarea: true, rows: 2, placeholder: '혼합 매체, 450 × 320 × 1160 mm 등', hint: '크기, 규격, 재료, 상영 시간 (선택)' }) +
      field('exhibition · 전시·상영 정보', 'exhibition', w.exhibition || '', { placeholder: '2025 졸업전시, 아카이브 기획전 등', hint: '전시 또는 상영 이력 (선택)' }) +
      field('paragraphs · 본문', 'paragraphs', (w.paragraphs || []).join('\n\n'), { textarea: true, rows: 7, hint: '문단은 빈 줄로 구분 (작품 개요 · 제작 과정 · 결과)' }) +
      field('ratio · 첫 화면 타일 화면비', 'ratio', w.ratio || '16:10', { select: RATIOS }) +
      mediaBlock('image', w.image) +
      field('video_url · 영상 링크 (YouTube · Vimeo)', 'video_url', w.video_url || (getEmbedInfo(w.video) ? w.video : ''), { placeholder: 'https://www.youtube.com/watch?v=... 또는 https://vimeo.com/...', hint: '유튜브나 비메오 링크를 넣으면 상세 페이지에 플레이어로 임베드됩니다.' }) +
      mediaBlock('video', w.video) +
      (st === 'approved' ? '<label class="check"><input type="checkbox" name="published"' + (w.published ? ' checked' : '') + '> 공개 (끄면 사이트에서 숨김)</label>' : '') +
      '<div class="actions">' +
      (st === 'pending' ? '<button class="btn key" type="button" id="approve">승인 · 게시</button><button class="btn" type="submit">수정만 저장</button><button class="btn danger" type="button" id="reject">반려</button>'
        : st === 'rejected' ? '<button class="btn key" type="button" id="approve">다시 승인 · 게시</button><button class="btn" type="submit">저장</button>'
        : '<button class="btn primary" type="submit">저장</button>' + (isNew ? '' : '<a class="btn" href="portfolio.html#/work/' + encodeURIComponent(w.slug) + '" target="_blank" rel="noopener">미리보기 ↗</a>')) +
      '<span class="sp"></span>' + (isNew ? '<button class="btn" type="button" id="cancel">취소</button>' : '<button class="btn danger" type="button" id="del">삭제</button>') + '</div>' +
      '<div class="msg" id="wmsg" role="alert"></div></form>';
  }
  function readForm(f){
    var w = current() || {}, g = function(n){ return f.elements[n].value.trim(); };
    var slug = g('slug') || autoSlug();
    if (!/^[a-z0-9-]+$/i.test(slug)) throw new Error('slug 는 영문·숫자·하이픈만 됩니다.');
    var made = f.elements.credits ? credits(g('credits'), w.credits) : null;
    var videoUrl = g('video_url') || null;
    var videoVal = g('video') || (videoUrl && !(f.elements.videoFile && f.elements.videoFile.files && f.elements.videoFile.files[0]) ? videoUrl : null);
    var row = { slug: slug.toLowerCase(), title: g('title'), student: g('student'), category: g('category'), zone: g('zone') || 'current', year: g('year'),
      tools: g('tools').split(',').map(function(s){ return s.trim(); }).filter(Boolean),
      dimensions: g('dimensions') || null,
      exhibition: g('exhibition') || null,
      statement: g('statement'),
      video_url: videoUrl,
      paragraphs: g('paragraphs').split(/\n\s*\n/).map(function(s){ return s.trim(); }).filter(Boolean),
      ratio: g('ratio'), image: g('image') || null, video: videoVal, status: statusOf(w),
      published: f.elements.published ? f.elements.published.checked : !!w.published };
    if (made) { row.credits = made; if (made.length) row.student = made.map(function(c){ return c.name; }).join(' · '); }   /* 전시장 이름표(student)는 만든 사람들의 이름을 이은 것 */
    if (w.submitter_email) row.submitter_email = w.submitter_email;
    if (w.submitter_note) row.submitter_note = w.submitter_note;
    if (S.sel === 'new') row.sort = approved().length + 1; else { row.id = S.sel; row.sort = w.sort || 0; }
    return row;
  }
  function bindWork(){
    var f = document.getElementById('wf'); if (!f) return;
    var msg = document.getElementById('wmsg');
    var setBusy = function(b){ Array.prototype.forEach.call(f.querySelectorAll('button'), function(x){ x.disabled = b; }); };
    var fail = function(prefix){ return function(err){ msg.className = 'msg err'; msg.textContent = prefix + ': ' + errText(err); setBusy(false); }; };
    ['image', 'video'].forEach(function(kind){
      var fi = f.elements[kind + 'File'], url = f.elements[kind], well = document.getElementById('well-' + kind);
      fi.addEventListener('change', function(){
        var file = fi.files && fi.files[0]; if (!file) return;
        if (file.size > (kind === 'video' ? MAX_VID : MAX_IMG)) { msg.className = 'msg err'; msg.textContent = '파일이 너무 큽니다.'; fi.value = ''; return; }
        msg.className = 'msg'; msg.textContent = '업로드 중…'; setBusy(true);
        API.upload(file, API.mediaPath('works', f.elements.slug.value.trim() || autoSlug(), kind, file)).then(function(publicUrl){
          url.value = publicUrl; msg.textContent = '업로드했습니다. 저장을 눌러 반영하세요.'; well.innerHTML = preview(kind, publicUrl);
        }).catch(function(e){ msg.className = 'msg err'; msg.textContent = '업로드 실패: ' + errText(e); }).then(function(){ setBusy(false); fi.value = ''; });
      });
      url.addEventListener('change', function(){ well.innerHTML = preview(kind, url.value.trim()); });
      url.addEventListener('input', function(){ well.innerHTML = preview(kind, url.value.trim()); });
    });
    var vu = f.elements.video_url;
    if (vu) {
      vu.addEventListener('input', function(){
        if (!f.elements.video.value.trim() && vu.value.trim()) {
          document.getElementById('well-video').innerHTML = preview('video', vu.value.trim());
        }
      });
    }
    var cr = f.elements.credits, who = f.elements.student;
    if (cr) {                                                                         /* 만든 사람들을 적는 동안 참여자 칸이 그 이름으로 따라간다 (저장되는 값을 미리 보여 준다) */
      var tie = function(){ var n = creditNames(cr.value); who.readOnly = !!n.length; if (n.length) who.value = n.join(' · '); };
      cr.addEventListener('input', tie); tie();
    }
    Array.prototype.forEach.call(f.querySelectorAll('[data-clear]'), function(b){ b.addEventListener('click', function(){ var k = b.getAttribute('data-clear'); f.elements[k].value = ''; document.getElementById('well-' + k).textContent = k === 'video' ? '' : 'no image'; b.remove(); }); });
    function save(mutate, done){
      var row; try { row = readForm(f); } catch (e) { msg.className = 'msg err'; msg.textContent = e.message; return; }
      if (mutate) mutate(row);
      msg.className = 'msg'; msg.textContent = '저장 중…'; setBusy(true);
      API.saveWork(row).then(function(saved){ S.sel = (saved && saved.id) || row.id || null; S.draft = null; toast(done || '저장했습니다'); return load(); }).catch(fail('저장 실패'));
    }
    f.addEventListener('submit', function(e){ e.preventDefault(); save(null); });
    var ap = document.getElementById('approve'), rj = document.getElementById('reject'), del = document.getElementById('del'), cancel = document.getElementById('cancel');
    if (ap) ap.addEventListener('click', function(){ save(function(row){ row.status = 'approved'; row.published = true; row.sort = approved().reduce(function(m, w){ return Math.max(m, w.sort || 0); }, 0) + 1; }, '승인해서 게시했습니다'); });
    if (rj) rj.addEventListener('click', function(){ if (!window.confirm('이 작품을 반려할까요? 목록의 "반려"에 남고 사이트에는 나오지 않습니다.')) return; save(function(row){ row.status = 'rejected'; row.published = false; }, '반려했습니다'); });
    if (cancel) cancel.addEventListener('click', function(){ S.sel = null; S.draft = null; render(); });
    if (del) del.addEventListener('click', function(){
      var w = current(); if (!w) return;
      if (!window.confirm('"' + (w.title || w.slug) + '" 을(를) 삭제할까요? 되돌릴 수 없습니다.')) return;
      setBusy(true);
      API.deleteWork(w.id).then(function(){ S.sel = null; toast('삭제했습니다'); return load(); }).catch(fail('삭제 실패'));
    });
  }
  function move(id, dir){
    var order = approved(), i = -1; order.forEach(function(w, k){ if (w.id === id) i = k; });
    var j = i + dir; if (i < 0 || j < 0 || j >= order.length) return;
    var t = order[i]; order[i] = order[j]; order[j] = t;
    API.reorder(order.map(function(w){ return { id: w.id, slug: w.slug }; })).then(load).catch(function(e){ toast('순서 변경 실패: ' + errText(e)); });
  }

  /* ── 회원 · 연락 확인 · 건의: 선 하나로 나눈 줄. 손볼 것이 있는 줄은 펼쳐 두고, 나머지는 눌러서 펼친다 (한 번에 하나) ── */
  function none(){                                                                 /* 회원 표가 없거나 못 읽었을 때, 목록 자리에 한 줄 */
    return S.fail ? '<div class="note" role="alert">' + esc(API.say(S.fail)) + '</div><div><button type="button" class="btn" data-do="again">다시 불러오기</button></div>'
      : S.ready === 'members' ? '' : '<div class="note">' + esc(SETUP) + '</div>';
  }
  function seg(key, list){ return '<div class="seg">' + list.map(function(o){ return '<button type="button" data-do="seg" data-k="' + key + '" data-v="' + o[0] + '"' + (S[key] === o[0] ? ' class="is-on" aria-current="true"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
  function why(status, label, go){                                                 /* 반려 · 정지: 까닭 한 줄을 적고 한 번 더 누른다 */
    return '<form class="why" data-why="' + status + '"><label class="field"><span class="label">' + label + '</span><input type="text" name="reason" maxlength="500" autocomplete="off"><span class="hint">본인에게 보입니다. 비워 두어도 됩니다.</span></label>' +
      '<div class="ops"><button type="submit" class="btn danger">' + go + '</button><button type="button" class="btn" data-do="cancel">취소</button><span class="msg" role="alert"></span></div></form>';
  }
  function no(m){ return m.kind === 'student' ? m.student_no : m.kind === 'alumni' ? m.grad_year : ''; }   /* 재학생은 학번, 졸업생은 졸업 연도 */

  function waitItem(m){
    return '<div class="item" data-id="' + esc(m.id) + '"><div class="ihead"><span class="t">' + esc(m.name) + '</span><span class="m"><span>' + word(KINDS, m.kind) + '</span>' + (no(m) ? '<span>' + esc(no(m)) + '</span>' : '') + '<span>' + esc(m.email) + '</span>' + day(m.created_at) + '</span></div>' +
      '<div class="ibody">' + (m.note ? '<p class="say">' + esc(m.note) + '</p>' : '') +
      (S.ask === m.id ? why('rejected', '반려하는 까닭', '반려') : '<div class="ops"><button type="button" class="btn key" data-do="ok">승인</button><button type="button" class="btn danger" data-do="ask">반려</button><span class="msg" role="alert"></span></div>') + '</div></div>';
  }
  function memberItem(m){
    var on = S.open === m.id, st = m.status, live = st === 'active';
    var body = !on ? '' : '<div class="ibody"><dl class="facts">' + fact('이메일', esc(m.email)) + fact('가입', day(m.created_at)) + (m.how ? fact('확인된 길', word(HOW, m.how)) : '') + (m.reason ? fact('까닭', esc(m.reason)) : '') + '</dl>' +
      (m.note ? '<p class="say">' + esc(m.note) + '</p>' : '') +
      (st === 'rejected' ? '' : '<div class="set"><label class="field"><span class="label">종류</span><select name="kind">' + Object.keys(KINDS).map(function(k){ return '<option value="' + k + '"' + (k === m.kind ? ' selected' : '') + '>' + esc(KINDS[k]) + '</option>'; }).join('') + '</select></label>' +
        '<button type="button" class="btn" data-do="kind" hidden>바꾸기</button>' +
        (m.kind === 'student' || (m.roles || []).indexOf('council') >= 0 ? '<label class="check"><input type="checkbox" name="council"' + ((m.roles || []).indexOf('council') >= 0 ? ' checked' : '') + '><span>학회 임원</span></label>' : '') + '</div>') +   /* 졸업한 임원의 표시를 끌 수 있게, 켜져 있으면 재학생이 아니어도 보인다 */
      (S.ask === m.id ? why('suspended', '정지하는 까닭', '정지') : '<div class="ops">' +
        (live && pub(m.handle) ? '<a class="btn" href="/portfolio.html#/by/' + encodeURIComponent(m.handle) + '" target="_blank" rel="noopener"><span>포트폴리오</span> ↗</a>' : '') +
        (live ? '<button type="button" class="btn danger" data-do="ask">정지</button>' : st === 'suspended' ? '<button type="button" class="btn" data-do="ok">정지 풀기</button>' : '<button type="button" class="btn key" data-do="ok">승인</button>') +
        '<span class="msg" role="alert"></span></div>') + '</div>';
    return '<div class="item' + (on ? ' is-open' : '') + (live ? '' : ' off') + '" data-id="' + esc(m.id) + '"><button type="button" class="ihead" data-do="open" aria-expanded="' + on + '"><span class="t">' + esc(m.name) + '</span>' +
      '<span class="m"><span>' + word(KINDS, m.kind) + '</span>' + (no(m) ? '<span>' + esc(no(m)) + '</span>' : '') + (live ? '' : '<span class="st">' + word(STATE, st) + '</span>') + '</span></button>' + body + '</div>';
  }
  function memberRows(){
    var q = S.q.trim().toLowerCase(), rows = S.members.filter(function(m){
      return m.status !== 'pending' && (S.kind === 'all' || m.kind === S.kind) && (!q || String(m.name || '').toLowerCase().indexOf(q) >= 0 || String(m.student_no || '').toLowerCase().indexOf(q) >= 0);
    });
    return rows.length ? rows.map(memberItem).join('') : '<div class="note">' + (q || S.kind !== 'all' ? '찾는 회원이 없습니다.' : '아직 확인된 회원이 없습니다.') + '</div>';
  }
  function Members(){
    var wait = S.members.filter(function(m){ return m.status === 'pending'; });
    return none() || (wait.length ? '<div class="group"><div class="gh"><span class="label hot"><span>확인 대기</span> · <span>' + wait.length + '</span></span></div>' + wait.map(waitItem).join('') + '</div>' : '') +
      '<div class="group"><div class="gh"><span class="label">회원</span></div><div class="bar">' + seg('kind', [['all', '전체']].concat(Object.keys(KINDS).map(function(k){ return [k, KINDS[k]]; }))) +
      '<input class="find" type="search" id="q" value="' + esc(S.q) + '" placeholder="이름 찾기" aria-label="이름 찾기" autocomplete="off" spellcheck="false"></div><div id="list">' + memberRows() + '</div></div>';
  }

  function queueItem(m){
    var w = m.work && S.works.filter(function(x){ return x.slug === m.work; })[0], to = m.to || {};
    return '<div class="item" data-id="' + esc(m.id) + '"><div class="ihead"><span class="t">' + esc(m.name) + '</span><span class="m"><span>' + word(PURPOSES, m.purpose) + '</span>' + day(m.created_at) + '</span></div>' +
      '<div class="ibody"><dl class="facts">' +
      (to.name ? fact('받는 사람', pub(to.handle) ? '<a href="/portfolio.html#/by/' + encodeURIComponent(to.handle) + '" target="_blank" rel="noopener">' + esc(to.name) + '</a>' : esc(to.name)) : '') +
      fact('소속', esc(m.org)) + fact('직함 · 하는 일', esc(m.job)) + fact('이메일', '<a href="mailto:' + esc(m.email) + '">' + esc(m.email) + '</a>') +
      (m.proof ? fact('확인할 수 있는 주소', safeUrl(m.proof) === '#' ? esc(m.proof) : '<a href="' + safeUrl(m.proof) + '" target="_blank" rel="noopener noreferrer">' + esc(m.proof) + '</a>') : '') +
      (m.work ? fact('작품', (w ? '<a href="/portfolio.html#/work/' + encodeURIComponent(m.work) + '" target="_blank" rel="noopener">' + esc(w.title || m.work) + '</a>' : esc(m.work)) + (m.role ? ' — <span>' + esc(m.role) + '</span>' : ''), true) : '') + '</dl>' +
      '<p class="say">' + esc(m.body) + '</p>' +
      '<div class="ops"><button type="button" class="btn key" data-do="pass">전달</button><button type="button" class="btn danger" data-do="block">막기</button><span class="msg" role="alert"></span></div></div></div>';
  }
  function Screen(){
    return none() || (S.queue.length ? '<div class="group">' + S.queue.map(queueItem).join('') + '</div>'
      : '<div class="note"><p>확인할 연락이 없습니다.</p>' + (join().screen ? '' : '<p>지금은 연락이 바로 전달됩니다. 설정에서 바꿀 수 있습니다.</p>') + '</div>');
  }

  function suggItem(s){
    var on = S.open === s.id;
    return '<div class="item' + (on ? ' is-open' : '') + (s.status === 'new' ? ' fresh' : '') + '" data-id="' + esc(s.id) + '"><button type="button" class="ihead" data-do="open" aria-expanded="' + on + '"><span class="t">' + esc(s.title || lines(s.body)[0] || '') + '</span>' +
      '<span class="m"><span>' + (s.author_name ? esc(s.author_name) : '이름 가림') + '</span><span class="st">' + word(SEEN, s.status) + '</span>' + day(s.created_at) + '</span></button>' +
      (on ? '<div class="ibody"><p class="say">' + esc(s.body) + '</p><form class="why" data-answer><label class="field"><span class="label">답</span><textarea name="reply" rows="4" maxlength="4000">' + esc(s.reply || '') + '</textarea></label>' +
        '<div class="ops"><button type="submit" class="btn primary">답하기</button>' + (s.status === 'new' ? '<button type="button" class="btn" data-do="seen">읽음으로 두기</button>' : '') + '<span class="msg" role="alert"></span></div></form></div>' : '') + '</div>';
  }
  function suggRows(){ var rows = S.sugg.filter(function(s){ return s.to_whom === S.whom; }); return rows.length ? rows.map(suggItem).join('') : '<div class="note">아직 받은 건의가 없습니다.</div>'; }
  function Suggest(){ return none() || '<div class="group"><div class="bar">' + seg('whom', [['council', WHOM.council], ['faculty', WHOM.faculty]]) + '</div><div id="list">' + suggRows() + '</div></div>'; }

  function redraw(id){                                                             /* 목록만 다시 그린다 (찾는 글을 적는 동안 초점이 그 칸에 남게). id: 그 줄의 머리로 초점을 돌려준다 */
    var l = document.getElementById('list'); if (!l) return render();
    l.innerHTML = S.tab === 'members' ? memberRows() : suggRows();
    var it = id && Array.prototype.filter.call(l.querySelectorAll('.item'), function(x){ return x.getAttribute('data-id') === id; })[0]; if (it) it.querySelector('.ihead').focus({ preventScroll: true });
  }
  function bindPane(){
    var pane = document.getElementById('pane'), q = document.getElementById('q');
    function busy(it, on){ Array.prototype.forEach.call(it.querySelectorAll('button,input,select,textarea'), function(x){ x.disabled = on; }); }
    function run(it, job, done, after, undo){                                        /* 한 줄의 일: 하는 동안 그 줄의 단추를 잠그고, 안 되면 그 줄에 까닭을 적는다 */
      var m = it.querySelector('.msg'); busy(it, true); if (m) { m.className = 'msg'; m.textContent = ''; }
      job.then(function(r){ S.ask = null; after(r); toast(done); render(); focus('#pane'); }, function(err){ busy(it, false); if (undo) undo(); if (m) { m.className = 'msg err'; m.textContent = API.say(err); } else toast(API.say(err)); });
    }
    function put(m){ S.members = S.members.map(function(x){ return x.id === m.id ? m : x; }); }
    if (q) q.addEventListener('input', function(){ S.q = q.value; redraw(); });
    pane.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('[data-do]'); if (!b) return;
      var how = b.getAttribute('data-do'), it = b.closest('.item'), id = it && it.getAttribute('data-id'), m = id && byId(S.members, id);
      if (how === 'again') { S.ready = ''; S.loaded = false; render(); load(); }
      else if (how === 'seg') { S[b.getAttribute('data-k')] = b.getAttribute('data-v'); S.open = S.ask = null; render(); focus('.seg .is-on'); }
      else if (how === 'open') { S.open = S.open === id ? null : id; S.ask = null; redraw(id); }
      else if (how === 'ask') { S.ask = id; render(); focus('.why input'); }
      else if (how === 'cancel') { S.ask = null; render(); focus('#pane'); }
      else if (how === 'ok') run(it, API.setMember(id, { status: 'active', reason: '' }), m && m.status === 'suspended' ? '정지를 풀었습니다' : '승인했습니다', put);
      else if (how === 'kind') run(it, API.setMember(id, { kind: it.querySelector('select').value }), '바꿨습니다', put);
      else if (how === 'pass') run(it, API.screenMessage(id, true), '전달했습니다', function(){ S.queue = S.queue.filter(function(x){ return x.id !== id; }); });
      else if (how === 'block') { if (window.confirm('이 연락을 막을까요? 받는 사람에게 전달되지 않습니다.')) run(it, API.screenMessage(id, false), '막았습니다', function(){ S.queue = S.queue.filter(function(x){ return x.id !== id; }); }); }
      else if (how === 'seen') run(it, API.answerSuggestion(id, { status: 'seen' }), '읽음으로 두었습니다', function(){ byId(S.sugg, id).status = 'seen'; });
    });
    pane.addEventListener('change', function(e){
      var it = e.target.closest('.item'), id = it && it.getAttribute('data-id'), m = id && byId(S.members, id); if (!m) return;
      if (e.target.name === 'kind') it.querySelector('[data-do="kind"]').hidden = e.target.value === m.kind;   /* 종류는 고른 뒤 단추를 눌러야 바뀐다: 자판으로 목록을 지나가는 동안 저장되지 않게 */
      if (e.target.name === 'council') run(it, API.setMember(id, { roles: e.target.checked ? ['council'] : [] }), '바꿨습니다', put, function(){ e.target.checked = !e.target.checked; });
    });
    pane.addEventListener('submit', function(e){
      var f = e.target, it = f.closest('.item'), id = it && it.getAttribute('data-id'); if (!id || !f.classList.contains('why')) return;
      e.preventDefault();
      var to = f.getAttribute('data-why'), reply = f.elements.reply && f.elements.reply.value.trim(), m = f.querySelector('.msg');
      if (to) return run(it, API.setMember(id, { status: to, reason: f.elements.reason.value }), to === 'rejected' ? '반려했습니다' : '정지했습니다', put);
      if (!reply) { m.className = 'msg err'; m.textContent = '답을 적어 주세요.'; return f.elements.reply.focus(); }
      run(it, API.answerSuggestion(id, { status: 'answered', reply: reply }), '답했습니다', function(){ var s = byId(S.sugg, id); s.status = 'answered'; s.reply = reply; s.replied_at = new Date().toISOString(); });
    });
  }

  /* ── 설정: 사이트 문구, 그리고 회원 (재학생 확인 방법 · 명단 · 조교가 먼저 보는 것) ── */
  function SiteForm(){
    var j = join(), on = function(v){ return v ? ' checked' : ''; };
    return '<form class="form" id="sf"><div class="label">site</div>' +
      field('statement · 목록 페이지 첫 문장', 'statement', (siteVal('statement') || []).join('\n'), { textarea: true, rows: 2, hint: '줄바꿈이 그대로 줄 나눔이 됩니다' }) +
      '<div class="label sec">회원</div>' +
      (none() || '<div class="set col" role="group" aria-labelledby="how"><span class="label" id="how">재학생 확인 방법</span>' +
        '<label class="check"><input type="checkbox" name="roster"' + on(j.auto.indexOf('roster') >= 0) + '><span>학번과 이름을 명단과 대조</span></label>' +
        '<label class="check"><input type="checkbox" name="email"' + on(j.auto.indexOf('email') >= 0) + '><span>학교 메일로 확인</span></label>' +
        '<span class="hint" id="allask" hidden>모든 재학생 가입을 조교가 승인합니다.</span></div>' +
        '<label class="field" id="dom" hidden><span class="label">학교 메일 주소</span><input type="text" name="domains" value="' + esc(j.domains.join(', ')) + '" placeholder="student.seoularts.ac.kr" autocapitalize="off" spellcheck="false"><span class="hint">쉼표로 구분</span></label>' +
        '<div class="field"><label class="label" for="lines">재학생 명단</label><span class="count"><span>지금</span> <b id="rn">' + esc(S.roster) + '</b><span>명</span></span>' +
        '<span class="warn" id="rwarn" hidden>명단이 비어 있어 모든 재학생 가입이 확인 대기로 들어옵니다.</span>' +
        '<textarea name="lines" id="lines" rows="5" placeholder="줄마다 학번과 이름을 적습니다. 예: 2412345 김하나" autocapitalize="off" spellcheck="false"></textarea>' +
        '<span class="hint">학번과 이름은 알아볼 수 없는 값으로 바뀌어 저장됩니다. 올린 목록으로 통째로 바뀝니다.</span>' +
        '<div class="ops"><button type="button" class="btn" id="setroster">명단 바꾸기</button><span class="msg" id="rmsg" role="status"></span></div></div>' +
        '<div class="set col"><label class="check"><input type="checkbox" name="review"' + on(j.review) + '><span>회원이 올린 작품을 조교가 확인한 뒤 공개</span></label>' +
        '<label class="check"><input type="checkbox" name="screen"' + on(j.screen) + '><span>방문자가 보낸 연락을 조교가 먼저 확인</span></label></div>') +
      '<div class="actions"><button class="btn primary" type="submit">저장</button></div><div class="msg" id="smsg" role="alert"></div></form>';
  }
  function bindSite(){
    var f = document.getElementById('sf'), msg = document.getElementById('smsg'), el = f.elements, rb = document.getElementById('setroster'), rm = document.getElementById('rmsg');
    function show(){                                                                /* 켠 방법에 따라 보이는 것: 학교 메일 주소 칸 · 둘 다 껐을 때의 안내 · 빈 명단 경고 */
      document.getElementById('dom').hidden = !el.email.checked;
      document.getElementById('allask').hidden = el.roster.checked || el.email.checked;
      document.getElementById('rwarn').hidden = !el.roster.checked || S.roster > 0;
    }
    if (rb) {
      show(); el.roster.addEventListener('change', show); el.email.addEventListener('change', show);
      rb.addEventListener('click', function(){
        var rows = lines(el.lines.value);
        if (!rows.length && !window.confirm('명단을 비울까요? 재학생 가입이 모두 확인 대기로 들어옵니다.')) return;
        rm.className = 'msg'; rm.textContent = '바꾸는 중…'; rb.disabled = true;
        API.setRoster(rows).then(function(r){
          S.roster = r.total || 0; el.lines.value = ''; document.getElementById('rn').textContent = S.roster; show();   /* 학번과 이름이 화면에 남지 않게 칸을 비운다 */
          rm.innerHTML = '<span>명단을 바꿨습니다.</span> <span>전체</span> <b>' + esc(r.total) + '</b> · <span>새로</span> <b>' + esc(r.added) + '</b> · <span>빠짐</span> <b>' + esc(r.removed) + '</b>';
        }, function(err){ rm.className = 'msg err'; rm.textContent = API.say(err); }).then(function(){ rb.disabled = false; });
      });
    }
    f.addEventListener('submit', function(e){
      e.preventDefault();
      var g = function(n){ return f.elements[n].value.trim(); };
      var map = { statement: lines(g('statement')) };                                 /* 화면에 쓰이는 것만 남겼다 (번갈아 뜨던 문장·주소·이메일 칸은 이제 쓰이는 곳이 없다) */
      if (rb) map.join = { auto: ['roster', 'email'].filter(function(k){ return el[k].checked; }), domains: g('domains').split(/[\s,]+/).map(function(d){ return d.replace(/^@/, '').toLowerCase(); }).filter(Boolean), review: el.review.checked, screen: el.screen.checked };
      msg.className = 'msg'; msg.textContent = '저장 중…';
      API.saveSite(map).then(function(){ toast('저장했습니다'); return load(); }).catch(function(err){ msg.className = 'msg err'; msg.textContent = '저장 실패: ' + errText(err); });
    });
  }
})();
