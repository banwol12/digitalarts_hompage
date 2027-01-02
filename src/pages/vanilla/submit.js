(function(){
  'use strict';
  var API = window.PortfolioAPI, app = document.getElementById('app');
  var MAX = { image: 15 * 1024 * 1024, video: 50 * 1024 * 1024 }, TYPES = { image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'], video: ['video/mp4', 'video/webm'] };
  var MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, CLIP = /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)[\w-]{11}|vimeo\.com\/(?:video\/)?\d+/i;   /* 작품 상세가 재생할 수 있는 링크 (portfolio.js 의 getEmbedInfo 와 같다) */
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var DRAFT = 'submit-draft', dirty = false;                                     /* 적던 글은 이 탭에 적어 두었다가(사진과 영상은 못 적는다) 새로고침하거나 다녀와도 이어 쓴다. 창을 닫으면 지워진다 (학교 컴퓨터에 이름과 메일이 남지 않게) */
  function store(v){ try { if (v) sessionStorage.setItem(DRAFT, JSON.stringify(v)); else sessionStorage.removeItem(DRAFT); } catch (e) { /* 저장이 막혀도 적는 데는 지장이 없다 */ } }
  function stored(){ try { return JSON.parse(sessionStorage.getItem(DRAFT)); } catch (e) { return null; } }
  function leave(e){ e.preventDefault(); e.returnValue = ''; }                   /* 보내지 않고 창을 닫으려 하면 한 번 묻는다 */
  function touched(v){ if (v !== dirty) { dirty = v; window[v ? 'addEventListener' : 'removeEventListener']('beforeunload', leave); } }

  var CAT = { installation: '설치', mapping: '매핑', animation: '애니메이션', vfx: 'VFX', game: '게임' };   /* DB 에는 영어로 넣고 화면에는 한국어로 (portfolio.js 와 같다) */

  function field(label, name, value, opts){
    opts = opts || {};
    var inner;
    var mx = ' maxlength="' + (opts.max || (opts.textarea ? 1000 : 200)) + '"';                /* 데이터베이스가 받는 길이 안에서 (supabase/schema.sql 의 제출 규칙) */
    var rq = opts.req ? ' required aria-required="true"' : '';               /* 필수 항목을 스크린리더에도 알린다 (브라우저 기본 검사는 novalidate 로 계속 끔) */
    if (opts.select) inner = '<select name="' + name + '"' + rq + '>' + opts.select.map(function(o){ var ov = Array.isArray(o) ? o[0] : o, ol = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(ov) + '"' + (ov === value ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>';
    else if (opts.textarea) inner = '<textarea name="' + name + '"' + rq + mx + ' rows="' + (opts.rows || 3) + '" placeholder="' + esc(opts.placeholder || '') + '">' + esc(value || '') + '</textarea>';
    else inner = '<input type="' + (opts.type || 'text') + '" name="' + name + '" value="' + esc(value || '') + '" placeholder="' + esc(opts.placeholder || '') + '"' + rq + mx + (opts.attrs || '') + '>';
    return '<label class="field" data-f="' + name + '"><span class="name' + (opts.req ? ' req' : '') + '">' + esc(label) + '</span>' + inner + (opts.hint ? '<span class="hint">' + esc(opts.hint) + '</span>' : '') + '</label>';
  }
  function media(kind, req){
    var isVideo = kind === 'video';
    return '<div class="field" data-f="' + kind + '"><span class="name' + (req ? ' req' : '') + '">' + (isVideo ? '영상 파일 (mp4 · webm, 50MB 이하)' : '대표 이미지 (jpg · png · gif, 15MB 이하)') + '</span>' +
      '<div class="media"><div class="well"><div class="view"></div><span class="ask">' + (isVideo ? '영상 고르기' : '이미지 고르기') + '<small>끌어다 놓아도 됩니다</small></span>' +   /* 투명한 파일 칸이 판 전체를 덮는다: 누르기 · 끌어다 놓기 · 자판 · 화면 읽기를 브라우저가 맡는다 */
      '<input type="file" name="' + kind + '" aria-label="' + (isVideo ? '영상 고르기' : '이미지 고르기') + '" accept="' + TYPES[kind].join(',') + '"></div>' +
      '<div class="file"><span class="hint">' + (isVideo ? '올리면 작품 상세에서 재생됩니다. 없으면 비워 두세요.' : '전시장과 목록, 작품 상세에 쓰입니다. 움직이는 GIF도 됩니다.') + '</span><span class="got" hidden><span class="fn"></span><button type="button" class="tlink">빼기</button></span></div></div></div>';
  }

  function Form(keep){                                                             /* keep: 이어서 다른 작품을 올릴 때 다시 묻지 않을 것 (이름 · 메일 · 구분) */
    app.innerHTML = '<div class="intro"><p class="mono kicker">04 — Students</p><h1 class="h1">작품 게시</h1><p class="lead">디지털아트전공 학생이라면 누구나 작품을 올릴 수 있습니다.<br>전공에서 확인한 뒤 Students에 공개하고, 여쭤볼 것이 있으면 적어 주신 이메일로 연락드립니다.</p><p class="note">* 표시한 칸은 꼭 적어 주세요.</p></div>' +
      (API.mode === 'local' ? '<div class="mode">' + esc(API.label) + '</div>' : '') +
      '<form class="form" id="sf" novalidate>' +
      '<div class="grid2">' + field('작품 제목', 'title', '', { req: true }) + field('이름', 'student', '', { req: true, attrs: ' autocomplete="name"' }) + '</div>' +
      '<div class="grid2">' + field('이메일', 'email', '', { req: true, type: 'email', attrs: ' autocomplete="email" autocapitalize="off" spellcheck="false"', placeholder: 'name@seoularts.ac.kr', hint: '사이트에는 표시하지 않습니다.' }) + field('분야', 'category', API.CATS[0], { select: API.CATS.map(function(c){ return [c, CAT[c] || c]; }), req: true }) + '</div>' +
      '<div class="grid2">' + field('구분', 'zone', 'current', { select: [['current', '재학생'], ['alumni', '졸업생']], req: true }) + field('제작 연도', 'year', '', { max: 4, attrs: ' inputmode="numeric" autocomplete="off"', placeholder: String(new Date().getFullYear()) }) + '</div>' +
      field('한 줄 소개', 'statement', '', { textarea: true, rows: 2, req: true, placeholder: '무엇을 말하는 작품인지 한 문장으로 적어 주세요.' }) +
      field('작품 설명', 'paragraphs', '', { textarea: true, rows: 7, max: 20000, hint: '작품 개요와 제작 과정, 결과를 적어 주세요. 문단은 빈 줄로 나눕니다.' }) +
      '<div class="grid2">' + field('도구', 'tools', '', { placeholder: 'TouchDesigner, Kinect', hint: '쉼표로 나눠 적어 주세요.' }) + field('전시 · 상영', 'exhibition', '', { placeholder: '졸업전시, 디지털아트페스티벌' }) + '</div>' +
      field('규격과 재료', 'dimensions', '', { textarea: true, rows: 2, placeholder: '혼합 매체, 450 × 320 × 1160 mm' }) +
      media('image', true) +
      field('전시장에 걸리는 비율', 'ratio', '16:10', { select: API.RATIOS, hint: '이미지를 고르면 가장 가까운 비율로 맞춰집니다.' }) +
      field('영상 링크 (YouTube · Vimeo)', 'video_url', '', { max: 500, attrs: ' inputmode="url" autocapitalize="off" spellcheck="false" autocomplete="off"', placeholder: 'https://', hint: '넣으면 작품 상세에서 재생됩니다.' }) +
      media('video', false) +
      field('전공에 전할 말', 'submitter_note', '', { textarea: true, rows: 2, placeholder: '공동 제작자, 참고 링크 등' }) +
      '<label class="check" data-f="agree"><input type="checkbox" name="agree"><span>제출한 작품과 이미지·영상이 디지털아트전공 홈페이지에 공개되는 데 동의합니다. 저작권은 제작자에게 있으며, 요청하면 내릴 수 있습니다.</span></label>' +
      '<div class="actions"><button class="btn solid" type="submit">제출하기</button><span class="msg" id="msg" role="alert"></span></div></form>';
    bind(keep || stored());
  }

  function bind(had){
    var f = document.getElementById('sf'), msg = document.getElementById('msg'), reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var files = { image: null, video: null };
    var WORDS = ['title', 'student', 'email', 'category', 'zone', 'year', 'statement', 'paragraphs', 'tools', 'exhibition', 'dimensions', 'ratio', 'video_url', 'submitter_note'];
    if (had) WORDS.forEach(function(n){ if (had[n]) f.elements[n].value = had[n]; });
    /* 사진과 영상: 고르기 · 끌어다 놓기 · 붙여 넣기 */
    function setFile(kind, file){
      var el = f.querySelector('[data-f="' + kind + '"]'), view = el.querySelector('.view'), got = el.querySelector('.got'), why = '';
      if (file && TYPES[kind].indexOf(file.type) < 0) why = kind === 'video' ? 'mp4 · webm 영상을 골라 주세요. 다른 형식은 YouTube나 Vimeo 링크로 넣어 주세요.' : 'jpg · png · gif 이미지를 골라 주세요.';
      else if (file && file.size > MAX[kind]) why = kind === 'video' ? '50MB 이하의 영상을 골라 주세요. 더 길면 YouTube나 Vimeo 링크로 넣어 주세요.' : '15MB 이하의 이미지를 골라 주세요.';
      setBad(kind, why); if (why) file = null;
      files[kind] = file || null; if (!file) f.elements[kind].value = '';
      view.innerHTML = ''; el.classList.toggle('has', !!file); got.hidden = !file; got.querySelector('.fn').textContent = file ? file.name : '';
      if (!file) return;
      touched(true);
      var m = document.createElement(kind === 'video' ? 'video' : 'img'), url = URL.createObjectURL(file);
      if (kind === 'video') { m.muted = m.loop = m.playsInline = true; m.autoplay = !reduce; } else { m.alt = ''; m.onload = function(){ f.elements.ratio.value = API.closestRatio(m.naturalWidth, m.naturalHeight); }; }
      m.src = url; view.appendChild(m);
    }
    ['image', 'video'].forEach(function(kind){
      var fi = f.elements[kind], well = fi.parentNode, drag = function(on){ return function(){ well.classList.toggle('drag', on); }; };
      fi.addEventListener('change', function(){ setFile(kind, fi.files && fi.files[0]); });
      fi.addEventListener('dragenter', drag(true)); fi.addEventListener('dragleave', drag(false)); fi.addEventListener('drop', drag(false));
      f.querySelector('[data-f="' + kind + '"] .got button').addEventListener('click', function(){ setFile(kind, null); fi.focus({ preventScroll: true }); });
    });
    ['dragover', 'drop'].forEach(function(n){ f.addEventListener(n, function(e){ if (!(e.target.type === 'file')) e.preventDefault(); }); });   /* 판 밖에 놓친 파일을 브라우저가 열어 버려 적던 글이 사라지지 않게 */
    f.addEventListener('paste', function(e){ var im = Array.prototype.filter.call((e.clipboardData || {}).files || [], function(x){ return /^image\//.test(x.type); })[0]; if (im) { e.preventDefault(); setFile('image', im); } });
    /* 잘못된 칸: 그 칸 바로 아래에 까닭을 적는다 (전에는 맨 아래 단추 옆에만 떠서, 긴 폼에서는 어느 칸인지 찾아 올라가야 했다) */
    function setBad(name, text){
      var el = f.querySelector('[data-f="' + name + '"]'); if (!el) return; var t = el.querySelector('.bad'), i = el.querySelector('input,select,textarea');
      el.classList.toggle('is-bad', !!text); if (text) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
      if (!text) { if (t) t.remove(); return; }
      if (!t) { t = document.createElement('span'); t.className = 'bad'; t.id = 'bad-' + name; el.appendChild(t); if (el.tagName !== 'LABEL') i.setAttribute('aria-describedby', t.id); } t.textContent = text;
    }
    function goTo(name){                                                              /* 그 칸으로 데려가 바로 고칠 수 있게 */
      var el = f.querySelector('[data-f="' + name + '"]'), i = el && el.querySelector('input,select,textarea'); if (!i) return;
      el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); i.focus({ preventScroll: true });
    }
    var g = function(n){ return f.elements[n].value.trim(); };
    var CHECK = {                                                                     /* 칸마다 무엇이 잘못됐는지 ('' = 괜찮다). 화면에 놓인 순서 */
      title: function(){ return g('title') ? '' : '작품 제목을 적어 주세요.'; },
      student: function(){ return g('student') ? '' : '이름을 적어 주세요.'; },
      email: function(){ return !g('email') ? '이메일을 적어 주세요.' : MAIL.test(g('email')) ? '' : '이메일 주소를 확인해 주세요.'; },
      year: function(){ return !g('year') || /^(19|20)\d\d$/.test(g('year')) ? '' : '연도는 네 자리 숫자로 적어 주세요.'; },
      statement: function(){ return g('statement') ? '' : '작품을 한 문장으로 적어 주세요.'; },
      image: function(){ return files.image ? '' : '대표 이미지를 골라 주세요.'; },
      video_url: function(){ return !g('video_url') || CLIP.test(g('video_url')) ? '' : 'YouTube나 Vimeo 주소를 넣어 주세요.'; },
      agree: function(){ return f.elements.agree.checked ? '' : '게시 동의에 체크해 주세요.'; }
    };
    f.addEventListener('input', function(e){
      var el = e.target.closest && e.target.closest('.is-bad'); if (el && e.target.type !== 'file') setBad(el.getAttribute('data-f'), '');
      if (WORDS.indexOf(e.target.name) < 0) return;
      var v = {}; WORDS.forEach(function(n){ v[n] = f.elements[n].value; }); store(v); touched(true);
    });
    /* 적은 것이 맞지 않으면 그 칸을 떠날 때 바로 알려 준다 (비워 둔 칸은 재촉하지 않고 제출할 때 한꺼번에) */
    f.addEventListener('focusout', function(e){ var n = e.target.name; if (n && n !== 'image' && n !== 'agree' && CHECK[n] && g(n)) setBad(n, CHECK[n]()); });
    /* 한 줄 칸의 엔터: 덜 적은 폼을 보내지 않고 다음 칸으로 (한글을 조합하는 중의 엔터는 그대로 둔다) */
    f.addEventListener('keydown', function(e){
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.target.tagName !== 'INPUT' || /checkbox|file/.test(e.target.type)) return;
      e.preventDefault(); var L = Array.prototype.slice.call(f.elements), nx = L[L.indexOf(e.target) + 1]; if (nx) nx.focus();
    });
    Array.prototype.forEach.call(f.querySelectorAll('input:not([type=file]):not([type=checkbox])'), function(i){ i.setAttribute('enterkeyhint', 'next'); });
    f.addEventListener('submit', function(e){
      e.preventDefault();
      var bad = Object.keys(CHECK).filter(function(n){ var why = CHECK[n](); setBad(n, why); return why; });   /* 고칠 곳을 한 번에 모두 보여 주고 첫 칸으로 데려간다 (전에는 하나 고치면 다음 것이 나왔다) */
      msg.className = 'msg'; msg.textContent = '';
      if (bad.length) { msg.className = 'msg err'; msg.textContent = '표시된 칸을 확인해 주세요.'; goTo(bad[0]); return; }

      var slug = 'sub-' + Date.now().toString(36);
      var videoUrl = g('video_url') || null;
      var row = { slug: slug, title: g('title'), student: g('student'), submitter_email: g('email'), submitter_note: g('submitter_note') || null,
        category: g('category'), zone: g('zone') || 'current', year: g('year'), tools: g('tools').split(',').map(function(s){ return s.trim(); }).filter(Boolean),
        dimensions: g('dimensions') || null,
        exhibition: g('exhibition') || null,
        video_url: videoUrl,
        statement: g('statement'), paragraphs: g('paragraphs').split(/\n\s*\n/).map(function(s){ return s.trim(); }).filter(Boolean),
        ratio: g('ratio'), image: null, video: null };
      var btn = f.querySelector('button[type=submit]'); msg.className = 'msg'; msg.textContent = '이미지 올리는 중…';
      var busy = function(on){ btn.disabled = on; f.setAttribute('aria-busy', on); f.classList.toggle('is-busy', on); }; busy(true);
      var skippedVideo = false;
      API.upload(files.image, API.mediaPath('submissions', slug, 'image', files.image)).then(function(url){
        row.image = url;
        if (!files.video) {
          if (videoUrl) row.video = videoUrl;
          return null;
        }
        msg.textContent = '영상 올리는 중…';
        return API.upload(files.video, API.mediaPath('submissions', slug, 'video', files.video)).then(function(v){ row.video = v; }, function(err){ if (API.mode === 'local') { skippedVideo = true; return null; } throw err; });
      }).then(function(){ msg.textContent = '제출하는 중…'; return API.submitWork(row); })
        .then(function(saved){ touched(false); store(null); Done(saved || row, skippedVideo, { student: row.student, email: row.submitter_email, zone: row.zone }); window.scrollTo(0, 0); })
        .catch(function(err){ console.error(err); busy(false); msg.className = 'msg err'; msg.textContent = API.mode === 'local' && err && err.message ? err.message : '제출하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요. 적은 내용은 그대로 있습니다.'; });
    });
  }

  function Done(w, skippedVideo, keep){
    app.innerHTML = '<div class="done"><h1 class="h1" tabindex="-1">제출되었습니다</h1>' +
      '<p class="lead">전공에서 확인한 뒤 Students에 공개합니다.<br>여쭤볼 것이 있으면 적어 주신 이메일로 연락드립니다.' + (skippedVideo ? '<br>미리보기 모드라 영상은 저장되지 않았습니다.' : '') + '</p>' +
      '<div class="card"><div class="well">' + (w.video && !/^https?:\/\/(www\.)?(youtu|vimeo|player\.vimeo)/i.test(w.video) ? '<video src="' + esc(w.video) + '" muted loop autoplay playsinline></video>' : w.image ? '<img src="' + esc(w.image) + '" alt="">' : '') + '</div>' +
      '<div class="t"><small><span>' + esc(CAT[w.category] || w.category) + '</span>' + (w.year ? ' · ' + esc(w.year) : '') + '</small><b>' + esc(w.title) + '</b><span>' + esc(w.student) + '</span><span>' + esc(w.statement) + '</span></div></div>' +
      '<div class="actions"><button class="btn ghost" type="button" id="again">다른 작품 올리기</button><a class="btn ghost" href="/portfolio.html#/">Students 보기 <svg class="i"><use href="#arrow-up-right"/></svg></a></div></div>';
    app.querySelector('h1').focus({ preventScroll: true });
    document.getElementById('again').addEventListener('click', function(){ Form(keep); window.scrollTo(0, 0); });
  }

  Form();
})();
