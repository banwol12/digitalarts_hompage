import { loadSupabase } from './supabase';
import { installSiteGlobals, localSession } from './siteGlobals';
import { rosterKey } from './demoSeed';

/* ═══ 포트폴리오 데이터 계층 — 프론트엔드와 백엔드의 경계 ═══
   페이지 스크립트(작품 게시 · 계정 · 연락 · 관리자)는 오직 window.PortfolioAPI 만 호출합니다.
   - config.js 에 Supabase 연결이 있으면 `remote` 구현(Supabase)을 쓰고,
     없거나 미리보기(?demo=1)면 `local` 구현(이 브라우저의 localStorage)을 씁니다. 어느 쪽인지는 siteGlobals.js 가 정합니다.
   - 두 구현은 같은 함수 · 같은 모양 · 같은 규칙입니다. 누가 무엇을 할 수 있는지는 데이터베이스가 정하고(supabase/schema.sql), local 은 그것을 흉내 냅니다.
   - 읽고 쓰는 함수는 모두 Promise 를 돌려주고, 실패는 code 가 붙은 Error 로 거절합니다. API.say(err) 가 그 까닭을 한 문장으로 바꿉니다.
     (값을 바로 돌려주는 것은 say · closestRatio · mediaPath · newSlug · workFolder 뿐입니다.)
   - 백엔드를 다른 것으로 바꾸려면 아래 `remote` 객체의 함수들만 같은 계약으로 다시 구현하면 됩니다. */
function createPortfolioAPI(C){
  'use strict';
  var CATS = ['installation', 'mapping', 'animation', 'vfx', 'game'];
  var RATIOS = ['16:10', '16:9', '3:2', '5:4', '1:1', '4:5', '9:16'];
  var KINDS = { student: '재학생', alumni: '졸업생', faculty: '교수·조교' };
  var PURPOSES = { hire: '채용 · 인턴', collab: '협업 · 외주', show: '전시 · 상영', other: '그 밖' };
  var STATUS = ['pending', 'active', 'rejected', 'suspended'], SCHOOL = '서울예술대학교 디지털아트전공';
  var JOIN0 = { auto: ['roster'], domains: ['student.seoularts.ac.kr'], review: false, screen: false };   /* site 의 join 줄이 없을 때 (schema.sql 이 넣는 값과 같다) */

  /* ── 실패의 까닭 (code → 화면에 그대로 보이는 한 문장) ── */
  var SAY = {
    auth: '로그인이 필요합니다.',
    denied: '권한이 없습니다.',
    invalid: '입력한 내용을 확인해 주세요.',
    already: '이미 등록되어 있습니다.',
    busy: '요청이 많으니 잠시 뒤에 다시 해 주세요.',
    full: '올릴 수 있는 작품 수를 넘었습니다.',
    taken: '이미 쓰이고 있는 주소나 이메일입니다.',
    weak: '비밀번호를 더 길고 어렵게 정해 주세요.',
    badcode: '코드가 맞지 않거나 시간이 지났습니다.',
    creds: '이메일이나 비밀번호가 맞지 않습니다.',
    mail: '메일을 보내지 못했으니 잠시 뒤에 다시 해 주세요.',
    closed: '지금은 가입을 받지 않습니다.',
    setup: '회원 기능을 준비하고 있습니다.',
    net: '인터넷 연결을 확인하고 다시 해 주세요.',
    unknown: '처리하지 못했으니 잠시 뒤에 다시 해 주세요.'
  };
  var UNCONFIRMED = '이메일 확인이 끝나지 않았으니 메일로 받은 코드를 넣어 주세요.';   /* 가입하고 코드를 넣지 않은 채 로그인할 때 (code 는 auth, needsCode 가 붙는다) */
  function E(code, more){
    var e = new Error(SAY[code] || SAY.unknown); e.code = SAY[code] ? code : 'unknown'; e.api = true;
    if (more) Object.keys(more).forEach(function(k){ e[k] = more[k]; });
    if (e.say) e.message = e.say;                                                   /* say: 이 경우에만 쓰는 더 자세한 문장 */
    return e;
  }
  function say(err){ return (err && err.say) || SAY[typeof err === 'string' ? err : err && err.code] || SAY.unknown; }
  function need(ok){ if (!ok) throw E('invalid'); }

  /* Supabase(GoTrue · PostgREST · Storage)가 돌려준 오류를 위의 code 로 옮긴다. 데이터베이스 함수는 'da:<code>' 로 까닭을 알린다 (schema.sql) */
  var GO = { invalid_credentials: 'creds', email_not_confirmed: 'auth', phone_not_confirmed: 'auth', provider_email_needs_verification: 'auth',
    user_already_exists: 'taken', email_exists: 'taken', identity_already_exists: 'taken', weak_password: 'weak', otp_expired: 'badcode', flow_state_expired: 'badcode', flow_state_not_found: 'badcode',
    over_email_send_rate_limit: 'mail', email_address_not_authorized: 'mail', email_address_invalid: 'invalid', validation_failed: 'invalid', bad_json: 'invalid',
    signup_disabled: 'closed', email_provider_disabled: 'closed', provider_disabled: 'closed', otp_disabled: 'closed',
    over_request_rate_limit: 'busy', request_timeout: 'busy', conflict: 'busy', hook_timeout: 'busy', hook_timeout_after_retry: 'busy', user_banned: 'denied', not_admin: 'denied',
    no_authorization: 'auth', bad_jwt: 'auth', invalid_jwt: 'auth', session_not_found: 'auth', session_expired: 'auth', refresh_token_not_found: 'auth', refresh_token_already_used: 'auth', user_not_found: 'auth',
    reauthentication_needed: 'auth', reauthentication_not_valid: 'auth', insufficient_aal: 'auth' };
  var PG = { '42501': 'denied', '23505': 'taken', '23514': 'invalid', '23502': 'invalid', '23503': 'invalid', '22P02': 'invalid', '22001': 'invalid',
    PGRST202: 'setup', PGRST205: 'setup', PGRST204: 'setup', PGRST200: 'setup', '42P01': 'setup', '42883': 'setup', '42703': 'setup', PGRST301: 'auth', PGRST302: 'auth', PGRST303: 'auth', PGRST116: 'denied' };
  function toErr(e){
    if (e && e.api) return e;
    var raw = e || {}, c = String(raw.code || ''), name = String(raw.name || ''), st = +(raw.status || raw.statusCode) || 0;
    var msg = String(raw.message || raw.error_description || raw.msg || (typeof e === 'string' ? e : '')), da = /da:([a-z]+)/.exec(msg);
    var code = da ? da[1] : GO[c] || PG[c]
      || (name === 'AuthWeakPasswordError' ? 'weak' : name === 'AuthSessionMissingError' ? 'auth' : '')
      || (/error sending .*mail/i.test(msg) ? 'mail' : '')                            /* 확인 메일을 못 보내면 GoTrue 는 500 으로 답한다 (SMTP 설정 · 한도) */
      || (/failed to fetch|networkerror|load failed|network request failed|dynamically imported|importing a module/i.test(msg) || name === 'StorageUnknownError' || (name === 'AuthRetryableFetchError' && !st) ? 'net' : '')
      || (/row-level security|permission denied/i.test(msg) ? 'denied' : /already (exists|registered)|duplicate/i.test(msg) ? 'taken' : /invalid login credentials/i.test(msg) ? 'creds'
        : /email not confirmed/i.test(msg) ? 'auth' : /token has expired or is invalid/i.test(msg) ? 'badcode' : /email rate limit|security purposes/i.test(msg) ? 'mail'
        : /maximum allowed size|too large|mime type/i.test(msg) ? 'invalid' : /jwt/i.test(msg) ? 'auth' : '')
      || (st === 401 ? 'auth' : st === 403 ? 'denied' : st === 409 ? 'taken' : st === 413 || st === 415 || st === 422 ? 'invalid' : st === 429 ? 'busy' : st >= 500 ? 'net' : 'unknown');
    var more = { status: st || undefined, detail: c || name || undefined, cause: e };   /* status · detail: 원래의 HTTP 상태와 오류 이름 (살펴볼 때) */
    if (c === 'email_not_confirmed' || /email not confirmed/i.test(msg)) { more.needsCode = true; more.say = UNCONFIRMED; }
    return E(code, more);
  }
  /* 어느 함수든 Promise 로 답하고, 안에서 던진 것은 모두 code 가 붙은 Error 로 거절한다 */
  function P(fn){ return function(){ var a = arguments; return new Promise(function(res){ res(fn.apply(null, a)); }).then(null, function(e){ throw toErr(e); }); }; }

  function now(){ return new Date().toISOString(); }
  function rand(n){ var s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); }
  function uuid(){ return window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function(){ return (Math.random() * 16 | 0).toString(16); }); }
  function str(v){ return v == null ? '' : String(v).trim(); }
  function only(row, keys){ var o = {}; keys.forEach(function(k){ if (row && row[k] !== undefined) o[k] = row[k]; }); return o; }
  function nothing(){}
  /* 로그인 상태를 듣는 쪽(auth.onChange)은 하나씩 감싼다: 하나가 던져도 로그인 · 로그아웃은 끝나고 나머지도 듣는다 (전에는 세션이 이미 바뀐 뒤에 signIn · signOut 이 거절됐다). 오류는 감추지 않고 따로 알린다 */
  function guard(f){ return function(v){ try { f(v); } catch (e) { setTimeout(function(){ throw e; }); } }; }
  function bySort(a, b){ return (a.sort || 0) - (b.sort || 0) || String(a.created_at || '').localeCompare(String(b.created_at || '')); }
  function newest(a, b){ return String(b.created_at || '').localeCompare(String(a.created_at || '')); }
  function names(credits){ return (credits || []).map(function(c){ return c.name; }).join(' · '); }   /* works.student: 전시장 이름표가 쓰는 글자 */
  function readAsDataURL(file){ return new Promise(function(res, rej){ var r = new FileReader(); r.onload = function(){ res(r.result); }; r.onerror = function(){ rej(E('invalid', { say: '파일을 읽지 못했습니다' })); }; r.readAsDataURL(file); }); }
  function newSlug(){ return 'w-' + rand(10); }                                    /* 올리기 전에 파일 경로에 쓸 주소를 먼저 정한다. workFolder() 와 함께 Promise 가 아니라 글자를 바로 돌려준다 (경로에 이어 붙여 쓴다) */

  /* ── 입력 다듬기: 두 구현이 함께 쓴다 (같은 입력에 같은 code 가 나오게. 데이터베이스는 같은 것을 한 번 더 본다) ── */
  var MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, HTTP = /^https?:\/\/\S+$/i, HANDLE = /^[a-z0-9][a-z0-9-]{2,29}$/, SLUG = /^w-[a-z0-9]{6,20}$/;
  var CLIP = /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)[\w-]{11}|vimeo\.com\/(?:video\/)?\d+/i;   /* 작품 상세가 재생할 수 있는 링크 (portfolio.js 의 getEmbedInfo 와 같다) */
  var LINK = /^(https?:\/\/)?([a-z0-9-]+\.)?(youtube\.com|youtu\.be|vimeo\.com)\//i;   /* 데이터베이스가 받는 영상 링크 (schema.sql 의 works 규칙과 같은 식). CLIP 은 글 가운데에서도 맞아 다른 주소 안에 적힌 것까지 통과했다 */
  function clip(v){ return LINK.test(v) && CLIP.test(v); }
  var RESERVED = 'admin me new edit login join people works work by contact account submit students'.split(' ');   /* 주소(#/by/…)로 쓸 수 없는 말 */
  var PROFILE = ['handle', 'name', 'published', 'headline', 'bio', 'org', 'fields', 'links', 'avatar', 'open', 'email'];
  var WORK = ['title', 'category', 'year', 'tools', 'statement', 'paragraphs', 'dimensions', 'exhibition', 'ratio', 'image', 'video', 'video_url', 'credits'];
  var MSG = ['id', 'name', 'org', 'job', 'email', 'proof', 'purpose', 'body', 'work', 'role', 'read_at', 'created_at'];
  var SUG = ['id', 'to_whom', 'title', 'body', 'anonymous', 'status', 'reply', 'replied_at', 'created_at'];
  var mine = function(){ return false; };                                           /* 그 주소가 내가 올린 파일인가 (구현마다 다르다: 아래에서 정한다) */

  function joinCfg(v){
    v = v || {};
    return { auto: (Array.isArray(v.auto) ? v.auto : JOIN0.auto).filter(function(a){ return a === 'roster' || a === 'email'; }),
      domains: (Array.isArray(v.domains) && v.domains.length ? v.domains : JOIN0.domains).map(function(d){ return str(d).toLowerCase().replace(/^@/, ''); }).filter(Boolean),
      review: !!v.review, screen: !!v.screen };
  }
  function joinArgs(p){
    p = p || {};
    var o = { kind: str(p.kind), name: str(p.name), student_no: str(p.student_no) || null, grad_year: str(p.grad_year) || null, note: str(p.note) || null };
    need(KINDS[o.kind] && o.name && o.name.length <= 40 && (o.student_no || '').length <= 20 && (o.grad_year || '').length <= 4 && (o.note || '').length <= 500);
    need(o.kind !== 'student' || o.student_no);                                     /* 재학생은 학번으로 명단과 맞춰 본다 */
    return o;
  }
  function profileArgs(patch, kind){
    var o = only(patch, PROFILE);
    if ('handle' in o) { o.handle = str(o.handle).toLowerCase(); need(HANDLE.test(o.handle)); if (RESERVED.indexOf(o.handle) >= 0) throw E('taken'); }
    if ('name' in o) { o.name = str(o.name); need(o.name && o.name.length <= 40); }
    [['headline', 80], ['bio', 2000], ['org', 60]].forEach(function(f){ if (f[0] in o) { o[f[0]] = str(o[f[0]]); need(o[f[0]].length <= f[1]); } });
    if ('fields' in o) { need(Array.isArray(o.fields)); o.fields = o.fields.map(str).filter(Boolean); need(o.fields.length <= 6 && o.fields.every(function(f){ return f.length <= 20; })); }
    if ('links' in o) {
      need(Array.isArray(o.links)); o.links = o.links.map(function(l){ return { label: str(l && l.label), url: str(l && l.url) }; }).filter(function(l){ return l.url; });
      need(o.links.length <= 8 && o.links.every(function(l){ return HTTP.test(l.url); }) && JSON.stringify(o.links).length <= 2000);
    }
    if ('avatar' in o) o.avatar = str(o.avatar) || null;
    if ('published' in o) o.published = !!o.published;
    if ('open' in o) o.open = !!o.open;
    if ('email' in o) { o.email = kind === 'student' ? null : str(o.email) || null; need(!o.email || (MAIL.test(o.email) && o.email.length <= 120)); }   /* 재학생의 이메일은 싣지 않는다 */
    return o;
  }
  function creditList(v){
    need(Array.isArray(v) && v.length <= 12);
    return v.map(function(c){ c = c || {}; var o = { name: str(c.name), role: str(c.role), id: str(c.id) || null }; need(o.name && o.name.length <= 40 && o.role.length <= 60); return o; });
  }
  function size(o, keys){ return keys.reduce(function(n, k){ return n + (o[k] == null || /^data:/.test(o[k]) ? 0 : String(o[k]).length); }, 0); }
  function workArgs(row, keys, id, fresh){                                         /* id: 올리는 사람. fresh: 새 작품 (대표 이미지가 꼭 있어야 한다) */
    var o = only(row, keys);
    ['title', 'category', 'year', 'statement', 'ratio'].forEach(function(k){ if (k in o) o[k] = str(o[k]); });
    ['dimensions', 'exhibition', 'image', 'video', 'video_url'].forEach(function(k){ if (k in o) o[k] = str(o[k]) || null; });
    ['tools', 'paragraphs'].forEach(function(k){ if (k in o) { need(Array.isArray(o[k])); o[k] = o[k].map(str).filter(Boolean); } });
    if ('credits' in o) o.credits = creditList(o.credits);
    if ('published' in o) o.published = !!o.published;
    need(fresh ? o.image : !('image' in o) || o.image);
    need((!o.image || mine(o.image, id)) && (!o.video || mine(o.video, id) || clip(o.video)) && (!o.video_url || clip(o.video_url)));   /* 파일은 자기 폴더에 올린 것만, 영상은 YouTube · Vimeo 링크도. 영상 링크 칸도 같은 모양만 (데이터베이스는 다른 것을 '권한 없음'으로 거절한다) */
    need(size(o, ['title', 'category', 'year', 'ratio', 'image', 'video', 'video_url']) < 4000 && size(o, ['statement', 'dimensions', 'exhibition', 'tools', 'paragraphs']) < 30000);
    return o;
  }
  function messageArgs(p, member){                                                  /* member: 보내는 사람이 확인된 회원이면 신원 칸(보내는 분)을 보지 않는다 */
    p = p || {};
    var o = { to_id: str(p.to), name: str(p.name), org: str(p.org), job: str(p.job), email: str(p.email), proof: str(p.proof) || null, purpose: str(p.purpose), body: str(p.body), work: str(p.work) || null, role: str(p.role) || null };
    need(o.to_id && PURPOSES[o.purpose] && o.body && o.body.length <= 4000 && (o.work || '').length <= 60 && (o.role || '').length <= 60);
    if (!member) need(o.name && o.name.length <= 40 && o.org && o.org.length <= 60 && o.job && o.job.length <= 60 && MAIL.test(o.email) && o.email.length <= 120 && (!o.proof || (HTTP.test(o.proof) && o.proof.length <= 300)));
    return o;
  }
  function asMember(o, me){                                                         /* 회원이 보내는 연락의 신원은 가입 정보에서 온다 (messages_guard 가 하는 일) */
    need(o.to_id !== me.user.id);                                                   /* 자기 자신에게는 보내지 않는다 */
    o.name = me.profile.name; o.org = me.profile.org || SCHOOL; o.job = KINDS[me.member.kind]; o.email = me.member.email || me.user.email; o.proof = null;
    return o;
  }
  function suggestArgs(p){
    p = p || {}; var o = { to_whom: str(p.to_whom), title: str(p.title), body: str(p.body), anonymous: !!p.anonymous };
    need((o.to_whom === 'council' || o.to_whom === 'faculty') && o.title.length <= 80 && o.body && o.body.length <= 4000); return o;
  }
  function answerArgs(p){
    p = p || {}; var o = { status: str(p.status), reply: str(p.reply) || null };
    need(o.status === 'seen' || (o.status === 'answered' && o.reply && o.reply.length <= 4000)); if (o.status === 'seen') o.reply = null; return o;
  }
  function memberArgs(p){
    var o = only(p, ['status', 'kind', 'roles', 'reason']);
    need((!('status' in o) || STATUS.indexOf(o.status) >= 0) && (!('kind' in o) || KINDS[o.kind]) && (!('roles' in o) || Array.isArray(o.roles)));
    if ('roles' in o) { o.roles = o.roles.map(str).filter(function(r, k, a){ return r && a.indexOf(r) === k; }); need(o.roles.every(function(r){ return r === 'council'; })); }   /* 지금 있는 역할은 학회 임원 하나 (set_member 와 같다) */
    if ('reason' in o) { o.reason = str(o.reason) || null; need((o.reason || '').length <= 500); }
    return o;
  }
  function siteArgs(map){ map = Object.assign({}, map); if ('join' in map) map.join = joinCfg(map.join); return map; }
  function active(me){ return !!(me && me.member && me.member.status === 'active' && me.profile); }

  /* ── local: 미리보기 · 시연 (localStorage, 약 5MB). 데이터베이스의 규칙(schema.sql)을 그대로 흉내 낸다. 하루 한도만 뺐다 ── */
  var LS = { users: 'pf-users', session: 'pf-session', members: 'pf-members', profiles: 'pf-profiles', works: 'pf-works', messages: 'pf-messages', suggestions: 'pf-suggestions', roster: 'pf-roster', site: 'pf-site' };
  function get(k, d){ try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { throw E('full', { say: '이 브라우저의 저장 공간이 가득 찼습니다 (미리보기 모드는 약 5MB 까지). 이미지를 줄이거나 작품을 지워 주세요.' }); } }
  function idx(rows, id){ for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return i; return -1; }
  function rowOf(key, id){ var rows = get(key, []); return rows[idx(rows, id)] || null; }
  function session(){ return localSession(); }                                      /* 지금 로그인한 계정 { id, email }. 그 계정이 있을 때만 믿는다 (siteGlobals.js — 하위 메뉴의 signedIn() 과 같은 답이 나오게 한곳에서 본다) */
  function who(){ var u = session(); if (!u) throw E('auth'); return u; }
  function admin(u){ return !!u && /^admin@/i.test(u.email || ''); }                /* 미리보기의 조교: admin@ 으로 시작하는 계정 (회원 화면과 조교 화면을 따로 볼 수 있게) */
  function staff(){ var u = who(); if (!admin(u)) throw E('denied'); return u; }
  function kindOf(id){ var m = rowOf(LS.members, id); return m && m.status === 'active' ? m.kind : null; }   /* private.kind(): 확인된 회원일 때만 */
  function maker(u){ var k = kindOf(u.id); if (k !== 'student' && k !== 'alumni') throw E('denied'); return k; }
  function cfg(){ return joinCfg(get(LS.site, {}).join); }
  function capsOf(u, m){
    var c = [], on = m && m.status === 'active';
    if (on && (m.kind === 'student' || m.kind === 'alumni')) c.push('work');
    if (on && m.kind === 'student') c.push('suggest');
    if (on && (m.roles || []).indexOf('council') >= 0) c.push('council');
    if (on && m.kind === 'faculty') c.push('faculty');
    if (admin(u)) c.push('admin');
    return c;
  }
  function seats(u){ var c = capsOf(u, rowOf(LS.members, u.id)); return admin(u) ? ['council', 'faculty'] : c.filter(function(x){ return x === 'council' || x === 'faculty'; }); }   /* 받는 건의: 학회 임원 · 교수진 · 조교는 둘 다 */
  function meLocal(){
    var u = session(); if (!u) return null;
    var m = rowOf(LS.members, u.id);
    return { user: { id: u.id, email: u.email }, member: m, profile: rowOf(LS.profiles, u.id), caps: capsOf(u, m), admin: admin(u), join: cfg(),
      unread: get(LS.messages, []).filter(function(x){ return x.to_id === u.id && x.status === 'ok' && !x.read_at; }).length };
  }
  /* 작품은 늘 이 함수로 적는다. 홈과 작품 페이지는 pf-works 를 곧바로 읽어 published · approved 만 거르므로,
     주인이 확인된 회원이 아닌 동안(대기 · 반려 · 정지)에는 published 를 내려 두고(held) 다시 확인되면 올린다 — 데이터베이스에서는 읽기 규칙이 하는 일 */
  function putWorks(rows){
    var on = {}; get(LS.members, []).forEach(function(m){ on[m.id] = m.status === 'active'; });
    rows.forEach(function(w){
      if (!w.owner) return;
      if (!on[w.owner] && w.published) { w.published = false; w.held = true; } else if (on[w.owner] && w.held) { w.published = true; delete w.held; }
    });
    set(LS.works, rows);
  }
  function shown(w){ var o = Object.assign({}, w); if (o.held) o.published = true; delete o.held; return o; }   /* 주인과 조교에게는 데이터베이스의 값 그대로 */
  /* members 의 트리거: 포트폴리오의 kind · live 가 신분과 상태를 따라가고, 재학생이 되면 공개 이메일을 비운다 */
  function follow(m){
    var ps = get(LS.profiles, []), i = idx(ps, m.id);
    if (i >= 0) { ps[i].kind = m.kind; ps[i].live = m.status === 'active'; if (m.kind === 'student') ps[i].email = null; set(LS.profiles, ps); }
    putWorks(get(LS.works, []));
  }
  /* works_guard: 만든 사람들의 id 는 확인된 회원의 포트폴리오여야 하고, 주인이 빠져 있으면 맨 앞에 넣는다. 이름표(student)는 이름을 이은 것 */
  function finish(w, was){                                                         /* was: 고치기 전의 만든 사람들. 전부터 적혀 있던 사람은 그 뒤에 정지 · 탈퇴했어도 둔다 (역할을 고치거나 순서를 바꿀 수 있게). 새 작품에는 없다 */
    var ps = get(LS.profiles, []), c = w.credits || [];
    c.forEach(function(x){ var p = x.id && ps[idx(ps, x.id)]; need(!x.id || (p && p.live) || (was || []).some(function(o){ return o.id === x.id; })); });
    if (!c.some(function(x){ return x.id === w.owner; })) c.unshift({ name: (ps[idx(ps, w.owner)] || {}).name || '', role: '', id: w.owner });
    need(c.length <= 12);
    w.credits = c; w.student = names(c); return w;
  }
  function withHandle(m){ var p = rowOf(LS.profiles, m.id); return Object.assign({}, m, { handle: p ? p.handle : null }); }
  var listeners = [];
  function enter(u){ var s = { id: u.id, email: u.email }; set(LS.session, s); listeners.forEach(function(f){ f(s); }); return s; }
  function exit(){ try { localStorage.removeItem(LS.session); } catch (e) { /* 저장이 막혀 있으면 로그인도 없었다 */ } listeners.forEach(function(f){ f(null); }); }
  function account(email){ var us = get(LS.users, []); for (var i = 0; i < us.length; i++) if (us[i].email === email) return us[i]; return null; }

  var local = {
    mode: 'local',
    label: '미리보기 모드 · 이 브라우저에만 저장됩니다',
    ready: P(function(){ return 'members'; }),
    /* 아무 이메일 · 비밀번호로 가입하고 같은 것으로 로그인한다. admin@ 으로 시작하는 계정은 가입 없이 아무 비밀번호로 들어간다 */
    auth: {
      getUser: P(session),
      signIn: P(function(email, password){
        email = str(email).toLowerCase(); var u = account(email);
        if (/^admin@/.test(email)) { if (!u) { u = { id: uuid(), email: email, password: '', confirmed_at: now(), created_at: now() }; set(LS.users, get(LS.users, []).concat(u)); } return enter(u); }
        if (!u || u.password !== String(password)) throw E('creds', { status: 400 });   /* status: Supabase 와 같은 값 (옛 관리자 화면이 이것으로 까닭을 가른다) */
        if (!u.confirmed_at) throw E('auth', { status: 400, needsCode: true, say: UNCONFIRMED });
        return enter(u);
      }),
      signOut: P(exit),
      onChange: function(f){ listeners.push(guard(f)); },
      signUp: P(function(email, password){
        email = str(email).toLowerCase(); need(MAIL.test(email)); if (String(password == null ? '' : password).length < 6) throw E('weak');
        var us = get(LS.users, []), had = account(email), code = cfg().auto.indexOf('email') >= 0;   /* 학교 이메일로 확인하는 설정이면 메일의 코드를 넣어야 한다 (미리보기는 아무 6자리 숫자) */
        if (/^admin@/.test(email) || (had && had.confirmed_at)) throw E('taken');
        var u = { id: had ? had.id : uuid(), email: email, password: String(password), confirmed_at: code ? null : now(), created_at: now() };
        set(LS.users, us.filter(function(x){ return x.email !== email; }).concat(u)); if (!code) enter(u);
        return { needsCode: code };
      }),
      verifyCode: P(function(email, code){
        var us = get(LS.users, []), i = -1; email = str(email).toLowerCase(); us.forEach(function(x, k){ if (x.email === email) i = k; });
        if (i < 0 || !/^\d{6}$/.test(str(code))) throw E('badcode');
        if (!us[i].confirmed_at) { us[i].confirmed_at = now(); set(LS.users, us); }
        return enter(us[i]);
      }),
      resendCode: P(nothing),
      sendReset: P(nothing),
      setPassword: P(function(password){
        var u = who(), us = get(LS.users, []), i = idx(us, u.id); if (String(password == null ? '' : password).length < 6) throw E('weak');
        if (i >= 0 && !admin(u)) { us[i].password = String(password); set(LS.users, us); }
      })
    },
    isAdmin: P(function(){ return admin(session()); }),
    me: P(meLocal),
    joinInfo: P(cfg),
    join: P(function(p){
      var u = who(), o = joinArgs(p), ms = get(LS.members, []), i = idx(ms, u.id), old = ms[i], ro = get(LS.roster, []), ps = get(LS.profiles, []), c = cfg(), t = now(), how = null;
      if (old && (old.status === 'active' || old.status === 'suspended')) throw E('already');
      if (!old && ms.filter(function(m){ return m.status === 'pending'; }).length > 300) throw E('busy');
      ro.forEach(function(r){ if (r.used_by === u.id) r.used_by = null; });           /* 다시 낼 때: 전에 쓴 명단 줄을 놓고 새로 맞춰 본다 */
      if (o.kind === 'student') {
        var key = rosterKey(o.student_no, o.name), line = ro.filter(function(r){ return r.hash === key && !r.used_by; })[0], acc = account(u.email);
        if (c.auto.indexOf('roster') >= 0 && line) { line.used_by = u.id; how = 'roster'; }
        else if (c.auto.indexOf('email') >= 0 && acc && acc.confirmed_at && c.domains.indexOf(u.email.split('@').pop()) >= 0) how = 'email';
      }
      var m = Object.assign({ id: u.id, roles: [], created_at: t }, old, o, { status: how ? 'active' : 'pending', how: how, reason: null, email: u.email, decided_by: null, decided_at: how ? t : null, updated_at: t });
      if (old) ms[i] = m; else ms.push(m);
      if (idx(ps, u.id) < 0) {
        var handle; do { handle = 'u' + rand(9); } while (ps.some(function(x){ return x.handle === handle; }));
        ps.push({ id: u.id, handle: handle, name: o.name, kind: o.kind, live: !!how, published: o.kind !== 'faculty', headline: '', bio: '', org: '', fields: [], links: [], avatar: null, open: true, email: null, created_at: t, updated_at: t });
        set(LS.profiles, ps);
      }
      set(LS.members, ms); set(LS.roster, ro); follow(m);
      return meLocal();
    }),
    leave: P(function(){
      var u = who(), id = u.id, not = function(k){ return function(r){ return r[k] !== id; }; };
      if (!rowOf(LS.members, id)) throw E('denied');                                 /* 회원이 아닌 계정(조교)은 이 길로 지우지 않는다 */
      set(LS.members, get(LS.members, []).filter(not('id'))); set(LS.profiles, get(LS.profiles, []).filter(not('id')));
      putWorks(get(LS.works, []).filter(not('owner')));
      set(LS.messages, get(LS.messages, []).filter(not('to_id')).map(function(m){ if (m.from_id === id) m.from_id = null; return m; }));
      set(LS.suggestions, get(LS.suggestions, []).filter(not('author')));
      set(LS.roster, get(LS.roster, []).map(function(r){ if (r.used_by === id) r.used_by = null; return r; }));
      set(LS.users, get(LS.users, []).filter(not('id'))); exit();
    }),
    saveProfile: P(function(patch){
      var u = who(), ps = get(LS.profiles, []), i = idx(ps, u.id); if (i < 0) throw E('denied');
      var o = profileArgs(patch, ps[i].kind); need(!o.avatar || mine(o.avatar, u.id));
      if (o.handle &&ps.some(function(p){ return p.handle === o.handle && p.id !== u.id; })) throw E('taken');
      ps[i] = Object.assign({}, ps[i], o, { updated_at: now() }); set(LS.profiles, ps); return ps[i];
    }),
    people: P(function(){ return C.publicPeople(); }),

    myWorks: P(function(){ var u = who(); return get(LS.works, []).filter(function(w){ return w.owner === u.id; }).map(shown).sort(newest); }),
    creditedWorks: P(function(){ var u = who(); return C.publicWorks('created_at.desc').then(function(rows){ return rows.filter(function(w){ return w.owner !== u.id && (w.credits || []).some(function(c){ return c.id === u.id; }); }); }); }),
    uncredit: P(function(id){
      var u = who(), rows = get(LS.works, []), i = idx(rows, id); if (i < 0) return;   /* 없는 작품이어도 조용히 끝낸다: 숨긴 작품이 있는지 알아보는 데 쓰이지 않게 (uncredit 과 같다) */
      if (rows[i].owner === u.id) throw E('denied');
      var had = rows[i].credits || [], c = had.filter(function(x){ return x.id !== u.id; }); if (c.length === had.length) return;   /* 내 이름이 없으면 손대지 않는다 */
      rows[i].credits = c; rows[i].student = names(c); rows[i].updated_at = now(); putWorks(rows);
    }),
    postWork: P(function(row){
      var u = who(), k = maker(u), rows = get(LS.works, []), o = workArgs(row, WORK, u.id, true), slug = row.slug ? String(row.slug) : newSlug(), rv = cfg().review, t = now();
      need(SLUG.test(slug)); if (rows.some(function(w){ return w.slug === slug; })) throw E('taken');
      if (rows.filter(function(w){ return w.owner === u.id; }).length >= 60) throw E('full');
      var w = finish(Object.assign({ title: '', category: CATS[0], year: '', tools: [], statement: '', paragraphs: [], dimensions: null, exhibition: null, ratio: '16:10', video: null, video_url: null, credits: [] }, o,
        { id: uuid(), slug: slug, owner: u.id, sort: 0, status: rv ? 'pending' : 'approved', published: !rv, zone: k === 'alumni' ? 'alumni' : 'current', submitter_email: null, submitter_note: null, created_at: t, updated_at: t }));
      rows.push(w); putWorks(rows); return shown(w);
    }),
    saveMyWork: P(function(id, patch){
      var u = who(), rows = get(LS.works, []), i = idx(rows, id); if (i < 0 || rows[i].owner !== u.id) throw E('denied'); maker(u);
      patch = Object.assign({}, patch); if ((patch.image || '') === (rows[i].image || '')) delete patch.image;   /* 그대로 둔 그림은 다시 보지 않는다 (시연 작품은 그림이 없다) */
      var w = finish(Object.assign(shown(rows[i]), workArgs(patch, WORK.concat('published'), u.id), { updated_at: now() }), rows[i].credits);
      if (w.status !== 'approved') w.published = false;
      rows[i] = w; putWorks(rows); return shown(rows[i]);
    }),
    deleteMyWork: P(function(id){
      var u = who(), rows = get(LS.works, []), i = idx(rows, id); if (i < 0 || rows[i].owner !== u.id) throw E('denied'); maker(u);
      rows.splice(i, 1); putWorks(rows);
    }),
    newSlug: newSlug,
    workFolder: function(){ return 'members/' + ((session() || {}).id || '-'); },

    contact: P(function(p){
      var me = meLocal(), on = active(me), o = messageArgs(p, on), to = rowOf(LS.profiles, o.to_id);
      if (on) asMember(o, me);
      if (!to || !to.live || !to.open) throw E('denied');                            /* 연락을 받지 않는 사람 (private.reachable) */
      set(LS.messages, get(LS.messages, []).concat(Object.assign(o, { id: uuid(), from_id: on ? me.user.id : null, status: cfg().screen && !on ? 'pending' : 'ok', read_at: null, created_at: now() })));
    }),
    inbox: P(function(){
      var u = who(), ps = get(LS.profiles, []);
      return get(LS.messages, []).filter(function(m){ return m.to_id === u.id && m.status === 'ok'; }).sort(newest).map(function(m){
        var o = only(m, MSG), f = m.from_id && ps[idx(ps, m.from_id)]; o.from = f && f.live && f.published ? only(f, ['id', 'handle', 'name', 'kind']) : null; return o;
      });
    }),
    markRead: P(function(id){ var u = who(), ms = get(LS.messages, []), i = idx(ms, id); if (i >= 0 && ms[i].to_id === u.id && ms[i].status === 'ok' && !ms[i].read_at) { ms[i].read_at = now(); set(LS.messages, ms); } }),
    deleteMessage: P(function(id){ var u = who(); set(LS.messages, get(LS.messages, []).filter(function(m){ return !(m.id === id && m.to_id === u.id && m.status === 'ok'); })); }),

    suggest: P(function(p){
      var u = who(), o = suggestArgs(p); if (kindOf(u.id) !== 'student') throw E('denied');
      var row = Object.assign(o, { id: uuid(), author: u.id, status: 'new', reply: null, replied_at: null, created_at: now() });
      set(LS.suggestions, get(LS.suggestions, []).concat(row)); return only(row, SUG);
    }),
    mySuggestions: P(function(){ var u = who(); return get(LS.suggestions, []).filter(function(s){ return s.author === u.id; }).sort(newest).map(function(s){ return only(s, SUG); }); }),
    deleteSuggestion: P(function(id){ var u = who(); set(LS.suggestions, get(LS.suggestions, []).filter(function(s){ return !(s.id === id && s.author === u.id); })); }),
    suggestionInbox: P(function(){
      var u = who(), seat = seats(u), ms = get(LS.members, []);
      return get(LS.suggestions, []).filter(function(s){ return seat.indexOf(s.to_whom) >= 0; }).sort(newest).map(function(s){
        var o = only(s, ['id', 'to_whom', 'title', 'body', 'status', 'reply', 'replied_at', 'created_at']), a = ms[idx(ms, s.author)]; o.author_name = s.anonymous || !a ? null : a.name; return o;   /* 익명이면 이름을 가린다 */
      });
    }),
    answerSuggestion: P(function(id, p){
      var u = who(), o = answerArgs(p), rows = get(LS.suggestions, []), i = idx(rows, id); if (i < 0 || seats(u).indexOf(rows[i].to_whom) < 0) throw E('denied');
      rows[i].status = rows[i].status === 'answered' ? 'answered' : o.status;       /* 답한 것을 '읽음'으로 되돌리지 않는다 (answer_suggestion 과 같다) */
      if (o.reply) { rows[i].reply = o.reply; rows[i].replied_at = now(); }
      set(LS.suggestions, rows);
    }),

    listMembers: P(function(){ staff(); return get(LS.members, []).map(withHandle).sort(function(a, b){ return (b.status === 'pending') - (a.status === 'pending') || newest(a, b); }); }),
    setMember: P(function(id, p){
      var u = staff(), o = memberArgs(p), ms = get(LS.members, []), i = idx(ms, id), t = now(); need(i >= 0);
      var m = Object.assign({}, ms[i], o, { updated_at: t });
      if ('status' in o) { m.decided_by = u.id; m.decided_at = t; if (m.status === 'active') { m.how = m.how || 'staff'; if (!('reason' in o)) m.reason = null; } }   /* 승인하면 반려 · 정지 까닭을 지운다 (set_member 와 같다) */
      ms[i] = m; set(LS.members, ms); follow(m); return withHandle(m);
    }),
    setRoster: P(function(lines){
      staff(); need(Array.isArray(lines));
      var old = get(LS.roster, []), was = {}, next = [], seen = {}, added = 0; old.forEach(function(r){ was[r.hash] = r; });
      lines.forEach(function(line){
        var t = str(line).split(/[\s,]+/).filter(Boolean); if (t.length < 2 || !/[A-Za-z0-9]/.test(t[0])) return;   /* "학번 이름" — 빈칸 · 쉼표 · 탭으로 나눈다. 첫 칸에 영문자나 숫자가 없는 줄(제목 · 구분선)은 건너뛴다 (set_roster 와 같다) */
        var h = rosterKey(t[0], t.slice(1).join('')); if (seen[h]) return; seen[h] = 1;
        if (!was[h]) added++; next.push(was[h] || { hash: h, used_by: null, created_at: now() });   /* 이미 쓰인 줄은 누가 썼는지 지킨다 */
      });
      set(LS.roster, next); return { total: next.length, added: added, removed: old.filter(function(r){ return !seen[r.hash]; }).length };
    }),
    rosterCount: P(function(){ staff(); return get(LS.roster, []).length; }),
    screenQueue: P(function(){
      staff(); var ps = get(LS.profiles, []);
      return get(LS.messages, []).filter(function(m){ return m.status === 'pending'; }).sort(function(a, b){ return newest(b, a); }).map(function(m){ var p = ps[idx(ps, m.to_id)]; return Object.assign({}, m, { to: p ? { handle: p.handle, name: p.name } : null }); });
    }),
    screenMessage: P(function(id, ok){ staff(); var ms = get(LS.messages, []), i = idx(ms, id); need(i >= 0 && ms[i].status !== 'ok'); ms[i].status = ok ? 'ok' : 'blocked'; set(LS.messages, ms); }),

    listWorks: P(function(opts){
      if (!(opts && opts.all)) return C.publicWorks('created_at.asc');
      var u = session(); return get(LS.works, []).filter(function(w){ return admin(u) || (u && w.owner === u.id); }).map(shown).sort(bySort);   /* 조교는 전체, 회원은 자기 작품 (데이터베이스의 읽기 규칙) */
    }),
    getSite: P(function(){ return get(LS.site, {}); }),
    upload: P(function(file){
      if (/^video\//.test(file.type)) throw E('invalid', { say: '미리보기 모드에서는 영상을 저장할 수 없습니다 (백엔드 연결 후 가능)' });
      if (file.size > 1.5 * 1024 * 1024) throw E('invalid', { say: '미리보기 모드에서는 1.5MB 이하 이미지만 저장됩니다' });
      return readAsDataURL(file);
    }),
    submitWork: P(function(row){                                                     /* 옛 방식: 방문자 제출 (회원 표가 없는 데이터베이스에서만 쓰인다) */
      var rows = get(LS.works, []); row = Object.assign({}, row, { id: uuid(), status: 'pending', published: false, sort: 0, created_at: now(), updated_at: now() });
      rows.push(row); putWorks(rows); return row;
    }),
    saveWork: P(function(row){
      staff(); var rows = get(LS.works, []), i = idx(rows, row.id); row = Object.assign({}, row, { updated_at: now() });
      if (i < 0) { row.id = row.id || uuid(); row.created_at = row.created_at || now(); i = rows.push(row) - 1; } else rows[i] = Object.assign(shown(rows[i]), row);
      putWorks(rows); return shown(rows[i]);
    }),
    deleteWork: P(function(id){ staff(); putWorks(get(LS.works, []).filter(function(r){ return r.id !== id; })); }),
    reorder: P(function(rows){ staff(); var all = get(LS.works, []); rows.forEach(function(r, k){ var i = idx(all, r.id); if (i >= 0) all[i].sort = k + 1; }); putWorks(all); }),
    saveSite: P(function(map){ staff(); set(LS.site, Object.assign(get(LS.site, {}), siteArgs(map))); })
  };

  /* ── remote: Supabase (supabase-js v2, config.js 의 URL · anon key). 누가 무엇을 할 수 있는지는 데이터베이스의 규칙이 정한다 (supabase/schema.sql) ── */
  var sb = null, uid = null, joined = null, known = null;                           /* sb: 클라이언트를 받아 오는 약속. uid: 지금 로그인한 사람 (workFolder 가 쓴다). joined · known: 한 번 읽어 둔 가입 설정 · 회원 표가 있는지 */
  function client(){                                                               /* supabase.js 의 클라이언트 하나 (로그인 세션 공유). 처음 쓰일 때 받아 온다 */
    if (!sb) { sb = loadSupabase().then(function(c){ c.auth.onAuthStateChange(function(ev, s){ uid = s ? s.user.id : null; }); return c; }); sb.then(null, function(){ sb = null; }); }
    return sb;
  }
  function run(fn){ return client().then(fn).then(function(r){ if (r && r.error) throw r.error; return r ? r.data : r; }).then(null, function(e){ throw toErr(e); }); }
  function rpc(name, args){ return run(function(c){ return c.rpc(name, args); }); }
  function rest(path){ return fetch(C.SUPABASE_URL + '/rest/v1/' + path, { headers: C.KEY_HEADERS }); }   /* 방문자로 읽는 것은 supabase-js 없이 */
  function user(){                                                                 /* 로그인 흔적이 없으면 supabase-js 를 받지 않고 바로 답한다 */
    if (!C.signedIn()) return Promise.resolve(null);
    return run(function(c){ return c.auth.getSession(); }).then(function(d){ var u = d && d.session ? d.session.user : null; uid = u ? u.id : null; return u; });
  }
  function signed(){ return user().then(function(u){ if (!u) throw E('auth'); return u; }); }
  /* 조교만 보는 목록: 읽기 규칙은 남에게 오류 없이 줄을 가리기만 하므로 먼저 조교인지 묻는다 (local 과 같은 답 denied 가 나오게). 그렇다는 답은 이 화면 동안 기억한다 */
  var boss = {};
  function staffOnly(){
    return signed().then(function(u){
      var p = boss[u.id] || (boss[u.id] = rpc('is_admin'));
      p.then(function(ok){ if (!ok) delete boss[u.id]; }, function(){ delete boss[u.id]; });
      return p.then(function(ok){ if (!ok) throw E('denied'); });
    });
  }
  function meOf(u, m, join){ m = m || {}; return { user: { id: u.id, email: u.email }, member: m.member || null, profile: m.profile || null, caps: m.caps || [], unread: m.unread || 0, admin: !!m.admin, join: join }; }
  /* 나중에 더한 칸(video_url · owner …)이 아직 없는 데이터베이스(PGRST204)에는 그 칸을 빼고 다시 보낸다 — schema.sql 을 실행하기 전에도 조교의 저장과 옛 제출이 되게 */
  var LATER = ['video_url', 'dimensions', 'exhibition', 'zone', 'owner', 'credits'];
  function write(payload, send){
    return client().then(function(c){ return send(c, payload); }).then(function(r){
      if (!r.error) return r.data;
      var msg = String(r.error.message || ''), fb = Object.assign({}, payload), cut = false;
      if (r.error.code === 'PGRST204') LATER.forEach(function(col){ if (msg.indexOf(col) >= 0 && col in fb) { delete fb[col]; cut = true; } });
      if (cut) return write(fb, send);
      throw r.error;
    });
  }
  /* 다른 표의 줄을 붙인다 (보낸 회원 · 받는 사람 · 주소). 외래 키 이름으로 묶지 않고 id 로 한 번 더 읽는다 — 제약 이름이 달라져도 돌고, 내가 볼 수 없는 포트폴리오는 그냥 null 이 된다 */
  function attach(rows, key, as, cols){
    var ids = [], parts = [], sel = cols.split(','); rows.forEach(function(r){ if (r[key] && ids.indexOf(r[key]) < 0) ids.push(r[key]); });
    while (ids.length) parts.push(ids.splice(0, 80));                               /* 주소가 너무 길어지지 않게 여든 명씩 */
    return Promise.all(parts.map(function(part){ return run(function(c){ return c.from('profiles').select(['id'].concat(sel.filter(function(k){ return k !== 'id'; })).join(',')).in('id', part); }); })).then(function(got){
      var by = {}; got.forEach(function(ps){ (ps || []).forEach(function(p){ by[p.id] = p; }); });
      return rows.map(function(r){ r[as] = by[r[key]] ? only(by[r[key]], sel) : null; return r; });
    });
  }
  var remote = {
    mode: 'supabase',
    label: '',
    /* 데이터베이스에 회원 표가 있는가. 한 번 알아보고 기억한다 (있다는 답은 이 탭이 닫힐 때까지. 없다는 답은 이 화면에서만 — 곧 schema.sql 을 실행할 수 있다) */
    ready: P(function(){
      try { if (sessionStorage.getItem('pf-ready')) return 'members'; } catch (e) { /* 저장이 막혀 있으면 화면마다 묻는다 */ }
      if (!known) { known = rest('profiles?select=id&limit=1').then(function(r){
        if (r.ok) { try { sessionStorage.setItem('pf-ready', '1'); } catch (e) { /* 위와 같다 */ } return 'members'; }
        if (r.status === 404) return 'legacy';
        return r.json().then(null, function(){ return {}; }).then(function(b){ if (b.code === 'PGRST205' || b.code === '42P01') return 'legacy'; throw Object.assign(b, { status: r.status }); });
      }); known.then(null, function(){ known = null; }); }
      return known;
    }),
    auth: {
      getUser: P(user),
      signIn: P(function(email, password){ return run(function(c){ return c.auth.signInWithPassword({ email: str(email), password: password }); }).then(function(d){ uid = d.user.id; return d.user; }); }),
      /* 로그아웃 요청이 끊겨도 supabase-js 는 이 브라우저의 세션을 치우고 오류를 돌려준다: 로그인 흔적이 남아 있을 때만 실패로 알린다 (전에는 로그아웃된 화면에 '연결을 확인해 주세요' 가 떴다) */
      signOut: P(function(){ if (C.signedIn()) return run(function(c){ return c.auth.signOut(); }).then(nothing, function(e){ if (C.signedIn()) throw e; }); }),
      onChange: function(f){ var g = guard(f); client().then(function(c){ c.auth.onAuthStateChange(function(ev, s){ g(s ? s.user : null); }); }, nothing); },   /* supabase-js 도 듣는 쪽이 던지면 signIn · signOut 을 거절한다 */
      signUp: P(function(email, password){
        return run(function(c){ return c.auth.signUp({ email: str(email), password: password }); }).then(function(d){
          var u = d && d.user, s = d && d.session;
          if (u && !s && u.identities && !u.identities.length) throw E('taken');     /* 이메일 확인이 켜져 있으면 이미 가입한 주소에도 성공처럼 답한다 (identities 가 빈 가짜 사용자) — 메일은 가지 않는다 */
          if (s) uid = s.user.id;
          return { needsCode: !s };                                                /* 세션이 오지 않았으면 메일의 코드를 넣어야 로그인된다 */
        });
      }),
      verifyCode: P(function(email, code, kind){
        return run(function(c){ return c.auth.verifyOtp({ email: str(email), token: str(code), type: kind === 'recovery' ? 'recovery' : 'signup' }); })
          .then(function(d){ if (!d || !d.user) throw E('badcode'); uid = d.user.id; return d.user; }, function(e){ throw e.code === 'invalid' ? E('badcode', { status: e.status, detail: e.detail, cause: e.cause }) : e; });
      }),
      resendCode: P(function(email){ return run(function(c){ return c.auth.resend({ type: 'signup', email: str(email) }); }).then(nothing); }),
      sendReset: P(function(email){ return run(function(c){ return c.auth.resetPasswordForEmail(str(email)); }).then(nothing); }),
      setPassword: P(function(password){ return run(function(c){ return c.auth.updateUser({ password: password }); }).then(nothing, function(e){ if (e.detail !== 'same_password') throw e; }); })   /* 전과 같은 비밀번호: 바라던 대로 된 것이다 */
    },
    isAdmin: P(function(){ return C.signedIn() ? rpc('is_admin').then(function(v){ return !!v; }) : false; }),          /* 로그인한 계정이 admins 표에 있는지 */
    me: P(function(){
      return user().then(function(u){
        return u && Promise.all([rpc('me'), remote.joinInfo()]).then(function(r){ return meOf(u, r[0], r[1]); }, function(e){ if (e.code === 'auth') return null; throw e; });   /* 세션이 죽었으면 로그아웃한 것으로 본다 */
      });
    }),
    joinInfo: P(function(){
      if (!joined) { joined = rest('site?select=value&key=eq.join').then(function(r){ return r.ok ? r.json() : []; }).then(function(rows){ return rows[0] && rows[0].value; }); joined.then(null, function(){ joined = null; }); }
      return joined.then(joinCfg, function(){ return joinCfg(); });                   /* 안내에만 쓰므로 못 읽으면 기본값 */
    }),
    /* 입력은 누구인지를 본 다음에 본다 (join · suggest · answerSuggestion · setMember · setRoster): local 도 데이터베이스도 그 순서라, 로그아웃한 채 부르면 어느 쪽이든 auth 가 나온다 */
    join: P(function(p){ return signed().then(function(u){ var o = joinArgs(p); return Promise.all([rpc('join', { p: o }), remote.joinInfo()]).then(function(r){ return meOf(u, r[0], r[1]); }); }); }),
    leave: P(function(){
      return signed().then(function(){ return rpc('me'); }).then(function(m){ if (!m || !m.member) throw E('denied'); return rpc('leave'); })   /* 회원이 아닌 계정(조교)은 이 길로 지우지 않는다 */
        .then(function(){ return run(function(c){ return c.auth.signOut({ scope: 'local' }); }).then(nothing, nothing); });                     /* 계정이 지워졌을 수 있다: 이 브라우저의 세션만 치운다 */
    }),
    saveProfile: P(function(patch){
      var COLS = 'id,handle,name,kind,live,published,headline,bio,org,fields,links,avatar,open,email,created_at,updated_at';
      return signed().then(function(u){
        var kind = patch && patch.email ? rpc('me').then(function(m){ return m && m.member ? m.member.kind : null; }) : Promise.resolve(null);   /* 이메일을 실을 때만 신분을 알아본다 (재학생은 싣지 않는다) */
        return kind.then(function(k){
          var o = profileArgs(patch, k); need(!o.avatar || mine(o.avatar, u.id));
          return run(function(c){ var t = c.from('profiles'); return (Object.keys(o).length ? t.update(o).eq('id', u.id).select(COLS) : t.select(COLS).eq('id', u.id)).single(); });
        });
      });
    }),
    people: P(function(){ return C.publicPeople(); }),

    myWorks: P(function(){ return signed().then(function(u){ return run(function(c){ return c.from('works').select('*').eq('owner', u.id).order('created_at', { ascending: false }); }); }); }),
    creditedWorks: P(function(){ return signed().then(function(u){ return C.publicWorks('created_at.desc').then(function(rows){ return rows.filter(function(w){ return w.owner !== u.id && (w.credits || []).some(function(c){ return c && c.id === u.id; }); }); }); }); }),
    uncredit: P(function(id){ return signed().then(function(){ return rpc('uncredit', { p_work: id }); }).then(nothing); }),
    postWork: P(function(row){
      return signed().then(function(u){
        var o = workArgs(row, WORK, u.id, true), slug = row.slug ? String(row.slug) : newSlug(); need(SLUG.test(slug));
        return run(function(c){ return c.from('works').insert(Object.assign(o, { slug: slug, published: true })).select().single(); });   /* 주인 · 상태 · 구분 · 순서는 데이터베이스가 정한다 (works_guard) */
      });
    }),
    saveMyWork: P(function(id, patch){
      return signed().then(function(u){
        var o = workArgs(patch, WORK.concat('published'), u.id);
        return run(function(c){ return c.from('works').update(Object.assign(o, { updated_at: now() })).eq('id', id).eq('owner', u.id).select().single(); });
      });
    }),
    deleteMyWork: P(function(id){
      return signed().then(function(u){ return run(function(c){ return c.from('works').delete().eq('id', id).eq('owner', u.id).select('id'); }); }).then(function(rows){ if (!rows || !rows.length) throw E('denied'); });   /* 규칙에 걸리면 오류 없이 0줄이 지워진다 */
    }),
    newSlug: newSlug,
    workFolder: function(){ return 'members/' + (uid || '-'); },                       /* uid 는 로그인 · me() · getUser() 가 채운다 */

    contact: P(function(p){
      return remote.me().then(function(me){
        var on = active(me), o = messageArgs(p, on); if (on) asMember(o, me);        /* 회원의 신원은 데이터베이스가 다시 채운다. 같은 값을 보내 두면 규칙이 어느 쪽을 먼저 보든 통과한다 */
        return run(function(c){ return c.from('messages').insert(o); }).then(nothing);   /* 방문자는 넣기만 하고 읽지 못한다: 돌려받지 않는다 */
      });
    }),
    inbox: P(function(){
      return signed().then(function(u){ return run(function(c){ return c.from('messages').select(MSG.concat('from_id').join(',')).eq('to_id', u.id).eq('status', 'ok').order('created_at', { ascending: false }); }); })
        .then(function(rows){ return attach(rows || [], 'from_id', 'from', 'id,handle,name,kind'); }).then(function(rows){ return rows.map(function(r){ delete r.from_id; return r; }); });
    }),
    markRead: P(function(id){ return signed().then(function(u){ return run(function(c){ return c.from('messages').update({ read_at: now() }).eq('id', id).eq('to_id', u.id).is('read_at', null); }); }).then(nothing); }),
    deleteMessage: P(function(id){ return signed().then(function(u){ return run(function(c){ return c.from('messages').delete().eq('id', id).eq('to_id', u.id); }); }).then(nothing); }),

    suggest: P(function(p){ return signed().then(function(){ var o = suggestArgs(p); return run(function(c){ return c.from('suggestions').insert(o).select(SUG.join(',')).single(); }); }); }),
    mySuggestions: P(function(){ return signed().then(function(u){ return run(function(c){ return c.from('suggestions').select(SUG.join(',')).eq('author', u.id).order('created_at', { ascending: false }); }); }); }),
    deleteSuggestion: P(function(id){ return signed().then(function(u){ return run(function(c){ return c.from('suggestions').delete().eq('id', id).eq('author', u.id); }); }).then(nothing); }),
    suggestionInbox: P(function(){ return signed().then(function(){ return rpc('suggestion_inbox'); }).then(function(rows){ return rows || []; }, function(e){ if (e.code === 'denied') return []; throw e; }); }),   /* 받는 자리가 없는 사람에게는 빈 목록 */
    answerSuggestion: P(function(id, p){ return signed().then(function(){ var o = answerArgs(p); return rpc('answer_suggestion', { p_id: id, p_status: o.status, p_reply: o.reply }); }).then(nothing); }),

    listMembers: P(function(){
      return staffOnly().then(function(){ return run(function(c){ return c.from('members').select('*').order('created_at', { ascending: false }); }); })
        .then(function(rows){ return attach(rows || [], 'id', 'p', 'handle'); })
        .then(function(rows){ return rows.map(function(m){ m.handle = m.p ? m.p.handle : null; delete m.p; return m; }).sort(function(a, b){ return (b.status === 'pending') - (a.status === 'pending'); }); });   /* 확인 대기 먼저 (같은 것끼리는 새것부터 그대로) */
    }),
    setMember: P(function(id, p){                                                   /* 조교인지를 먼저 묻는다: 조교가 아닌 회원이 틀린 값을 보내도 local 처럼 denied 가 나오게 (답은 staffOnly 가 기억해 둔다) */
      return staffOnly().then(function(){ var o = memberArgs(p); return rpc('set_member', { p_id: id, p: o }); }).then(function(m){ need(m); return attach([m], 'id', 'p', 'handle'); }).then(function(rows){ var m = rows[0]; m.handle = m.p ? m.p.handle : null; delete m.p; return m; });
    }),
    setRoster: P(function(lines){ return staffOnly().then(function(){ need(Array.isArray(lines)); return rpc('set_roster', { p_lines: lines.map(str).filter(Boolean) }); }); }),
    rosterCount: P(function(){ return staffOnly().then(function(){ return client(); }).then(function(c){ return c.from('roster').select('hash', { count: 'exact' }).limit(1); }).then(function(r){ if (r.error) throw r.error; return r.count || 0; }); }),
    screenQueue: P(function(){
      return staffOnly().then(function(){ return run(function(c){ return c.from('messages').select('*').eq('status', 'pending').order('created_at', { ascending: true }); }); }).then(function(rows){ return attach(rows || [], 'to_id', 'to', 'handle,name'); });
    }),
    screenMessage: P(function(id, ok){ return signed().then(function(){ return rpc('screen_message', { p_id: id, p_ok: !!ok }); }).then(nothing); }),

    listWorks: P(function(opts){
      if (!(opts && opts.all)) return C.publicWorks('created_at.asc');
      return run(function(c){ return c.from('works').select('*').order('sort', { ascending: true }).order('created_at', { ascending: true }); });
    }),
    getSite: P(function(){ return run(function(c){ return c.from('site').select('key,value'); }).then(function(rows){ var m = {}; (rows || []).forEach(function(r){ m[r.key] = r.value; }); return m; }); }),
    upload: P(function(file, path){
      return client().then(function(c){ var b = c.storage.from('portfolio'); return b.upload(path, file, { contentType: file.type || undefined, cacheControl: '31536000' }).then(function(r){ if (r.error) throw r.error; return b.getPublicUrl(path).data.publicUrl; }); });
    }),
    submitWork: P(function(row){ return write(Object.assign({}, row, { status: 'pending', published: false, sort: 0 }), function(c, p){ return c.from('works').insert(p); }).then(function(){ return null; }); }),   /* 옛 방식: 방문자 제출 */
    saveWork: P(function(row){ return write(Object.assign({}, row, { updated_at: now() }), function(c, p){ return c.from('works').upsert(p).select().single(); }); }),
    deleteWork: P(function(id){ return run(function(c){ return c.from('works').delete().eq('id', id); }).then(nothing); }),
    reorder: P(function(rows){ return run(function(c){ return c.from('works').upsert(rows.map(function(r, k){ return { id: r.id, slug: r.slug, sort: k + 1 }; })); }).then(nothing); }),
    saveSite: P(function(map){ map = siteArgs(map); joined = null; return run(function(c){ return c.from('site').upsert(Object.keys(map).map(function(k){ return { key: k, value: map[k] }; })); }).then(nothing); })
  };

  var api = (C.SUPABASE_URL && C.SUPABASE_ANON_KEY) ? remote : local;
  /* 내가 올린 파일인가: 데이터베이스는 자기 폴더(members/<id>/)의 공개 주소만 받는다. 미리보기는 파일을 data URL 로 둔다 */
  mine = api === remote ? function(url, id){ return String(url).indexOf(C.SUPABASE_URL + '/storage/v1/object/public/portfolio/members/' + id + '/') === 0; } : function(url){ return /^data:/.test(url); };
  if (api === local) try {                                                          /* 옛 미리보기의 로그인(pf-user)을 새 자리(pf-session)로 옮긴다 */
    var old = get('pf-user', null);
    if (old) { localStorage.removeItem('pf-user'); if (old.email && !session()) { var em = String(old.email).toLowerCase(), acc = account(em) || { id: uuid(), email: em, password: '', confirmed_at: now(), created_at: now() }; if (!account(em)) set(LS.users, get(LS.users, []).concat(acc)); set(LS.session, { id: acc.id, email: em }); } }
  } catch (e) { /* 저장이 막혀 있으면 옮길 것도 없다 */ }
  api.CATS = CATS; api.RATIOS = RATIOS; api.KINDS = KINDS; api.PURPOSES = PURPOSES; api.say = say;
  /* 이미지 크기로 가장 가까운 타일 화면비 고르기 (게시 페이지에서 자동 선택) */
  api.closestRatio = function(w, h){ var best = RATIOS[0], bd = 1e9; RATIOS.forEach(function(r){ var p = r.split(':'); var d = Math.abs(Math.log((w / h) / (p[0] / p[1]))); if (d < bd) { bd = d; best = r; } }); return best; };
  api.mediaPath = function(prefix, slug, kind, file){ var ext = (String(file.name).split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'; return prefix + '/' + String(slug).toLowerCase() + '/' + kind + '-' + Date.now() + '.' + ext; };
  return api;
}

/* React 로 옮기며 portfolio-api.js 가 빠져 관리자 페이지가 멈추고(PortfolioAPI 없음) 작품 게시가 안 됐다 — 같은 계약을 되살린다.
   main.jsx 가 시작할 때 한 번, 그리고 몇몇 페이지가 열릴 때마다 부른다: 모드(SITE_CONFIG)가 그대로면 같은 API 를 둔다 (로그인 상태를 듣는 쪽이 끊기지 않게) */
let madeFor = null;
export function installPortfolioAPI() {
  installSiteGlobals();
  if (madeFor !== window.SITE_CONFIG || !window.PortfolioAPI) { madeFor = window.SITE_CONFIG; window.PortfolioAPI = createPortfolioAPI(madeFor); }
}
