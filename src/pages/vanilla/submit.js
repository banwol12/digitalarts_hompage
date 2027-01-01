(function(){
  'use strict';
  var API = window.PortfolioAPI, app = document.getElementById('app');
  var MAX_IMG = 15 * 1024 * 1024, MAX_VID = 50 * 1024 * 1024;
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function errText(e){ return (e && (e.message || e.error_description || e.msg)) || String(e); }

  var CAT = { installation: '설치', mapping: '매핑', animation: '애니메이션', vfx: 'VFX', game: '게임' };   /* DB 에는 영어로 넣고 화면에는 한국어로 (portfolio.js 와 같다) */

  function field(label, name, value, opts){
    opts = opts || {};
    var inner;
    var rq = opts.req ? ' required aria-required="true"' : '';               /* 필수 항목을 스크린리더에도 알린다 (브라우저 기본 검사는 novalidate 로 계속 끔) */
    if (opts.select) inner = '<select name="' + name + '"' + rq + '>' + opts.select.map(function(o){ var ov = Array.isArray(o) ? o[0] : o, ol = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(ov) + '"' + (ov === value ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>';
    else if (opts.textarea) inner = '<textarea name="' + name + '"' + rq + ' rows="' + (opts.rows || 3) + '" placeholder="' + esc(opts.placeholder || '') + '">' + esc(value || '') + '</textarea>';
    else inner = '<input type="' + (opts.type || 'text') + '" name="' + name + '" value="' + esc(value || '') + '" placeholder="' + esc(opts.placeholder || '') + '"' + rq + (opts.attrs || '') + '>';
    return '<label class="field" data-f="' + name + '"><span class="name' + (opts.req ? ' req' : '') + '">' + esc(label) + '</span>' + inner + (opts.hint ? '<span class="hint">' + esc(opts.hint) + '</span>' : '') + '</label>';
  }
  function media(kind, req){
    var isVideo = kind === 'video';
    return '<div class="field" data-f="' + kind + '"><span class="name' + (req ? ' req' : '') + '">' + (isVideo ? '영상 파일 (mp4 · webm, 50MB 이하)' : '대표 이미지 (jpg · png · gif, 15MB 이하)') + '</span>' +
      '<div class="media"><div class="well" id="well-' + kind + '">' + (isVideo ? '영상 없음' : '이미지 없음') + '</div>' +
      '<div class="file"><input type="file" name="' + kind + '" accept="' + (isVideo ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/gif,image/webp,image/avif') + '">' +
      '<span class="hint">' + (isVideo ? '올리면 작품 상세에서 재생됩니다. 없으면 비워 두세요.' : '전시장과 목록, 작품 상세에 쓰입니다. 움직이는 GIF도 됩니다.') + '</span></div></div></div>';
  }

  function Form(){
    app.innerHTML = '<div class="intro"><p class="mono kicker">04 — Students</p><h1 class="h1">작품 게시</h1><p class="lead">디지털아트전공 학생이라면 누구나 작품을 올릴 수 있습니다.<br>전공에서 확인한 뒤 Students에 공개하고, 여쭤볼 것이 있으면 적어 주신 이메일로 연락드립니다.</p><p class="note">* 표시한 칸은 꼭 적어 주세요.</p></div>' +
      (API.mode === 'local' ? '<div class="mode">' + esc(API.label) + '</div>' : '') +
      '<form class="form" id="sf" novalidate>' +
      '<div class="grid2">' + field('작품 제목', 'title', '', { req: true }) + field('이름', 'student', '', { req: true }) + '</div>' +
      '<div class="grid2">' + field('이메일', 'email', '', { req: true, type: 'email', placeholder: 'name@seoularts.ac.kr', hint: '사이트에는 표시하지 않습니다.' }) + field('분야', 'category', API.CATS[0], { select: API.CATS.map(function(c){ return [c, CAT[c] || c]; }), req: true }) + '</div>' +
      '<div class="grid2">' + field('구분', 'zone', 'current', { select: [['current', '재학생'], ['alumni', '졸업생']], req: true }) + field('제작 연도', 'year', '', { placeholder: String(new Date().getFullYear()) }) + '</div>' +
      field('한 줄 소개', 'statement', '', { textarea: true, rows: 2, req: true, placeholder: '무엇을 말하는 작품인지 한 문장으로 적어 주세요.' }) +
      field('작품 설명', 'paragraphs', '', { textarea: true, rows: 7, hint: '작품 개요와 제작 과정, 결과를 적어 주세요. 문단은 빈 줄로 나눕니다.' }) +
      '<div class="grid2">' + field('도구', 'tools', '', { placeholder: 'TouchDesigner, Kinect', hint: '쉼표로 나눠 적어 주세요.' }) + field('전시 · 상영', 'exhibition', '', { placeholder: '졸업전시, 디지털아트페스티벌' }) + '</div>' +
      field('규격과 재료', 'dimensions', '', { textarea: true, rows: 2, placeholder: '혼합 매체, 450 × 320 × 1160 mm' }) +
      media('image', true) +
      field('전시장에 걸리는 비율', 'ratio', '16:10', { select: API.RATIOS, hint: '이미지를 고르면 가장 가까운 비율로 맞춰집니다.' }) +
      field('영상 링크 (YouTube · Vimeo)', 'video_url', '', { placeholder: 'https://', hint: '넣으면 작품 상세에서 재생됩니다.' }) +
      media('video', false) +
      field('전공에 전할 말', 'submitter_note', '', { textarea: true, rows: 2, placeholder: '공동 제작자, 참고 링크 등' }) +
      '<label class="check" data-f="agree"><input type="checkbox" name="agree"><span>제출한 작품과 이미지·영상이 디지털아트전공 홈페이지에 공개되는 데 동의합니다. 저작권은 제작자에게 있으며, 요청하면 내릴 수 있습니다.</span></label>' +
      '<div class="actions"><button class="btn solid" type="submit">제출하기</button><span class="msg" id="msg" role="alert"></span></div></form>';
    bind();
  }

  function bind(){
    var f = document.getElementById('sf'), msg = document.getElementById('msg');
    var files = { image: null, video: null };
    ['image', 'video'].forEach(function(kind){
      var isVideo = kind === 'video';
      var fi = f.elements[kind], well = document.getElementById('well-' + kind);
      fi.addEventListener('change', function(){
        var file = fi.files && fi.files[0]; files[kind] = null;
        if (!file) { well.textContent = isVideo ? '영상 없음' : '이미지 없음'; return; }
        if (file.size > (kind === 'video' ? MAX_VID : MAX_IMG)) { setBad(kind, '파일이 너무 큽니다.'); fi.value = ''; well.textContent = isVideo ? '영상 없음' : '이미지 없음'; return; }
        setBad(kind, '');
        files[kind] = file;
        var url = URL.createObjectURL(file);
        if (kind === 'video') well.innerHTML = '<video src="' + url + '" muted loop autoplay playsinline></video>';
        else {
          var im = new Image();
          im.onload = function(){ f.elements.ratio.value = API.closestRatio(im.naturalWidth, im.naturalHeight); };
          im.src = url; im.alt = ''; well.innerHTML = ''; well.appendChild(im);
        }
      });
    });
    /* 잘못된 칸: 그 칸 바로 아래에 까닭을 적는다 (전에는 맨 아래 단추 옆에만 떠서, 긴 폼에서는 어느 칸인지 찾아 올라가야 했다) */
    function setBad(name, text){
      var el = f.querySelector('[data-f="' + name + '"]'); if (!el) return; var t = el.querySelector('.bad');
      el.classList.toggle('is-bad', !!text);
      if (!text) { if (t) t.remove(); return; }
      if (!t) { t = document.createElement('span'); t.className = 'bad'; t.setAttribute('role', 'alert'); el.appendChild(t); } t.textContent = text;
    }
    function goTo(name){                                                              /* 그 칸으로 데려가 바로 고칠 수 있게 */
      var el = f.querySelector('[data-f="' + name + '"]'), i = el && el.querySelector('input,select,textarea'); if (!i) return;
      el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); i.focus({ preventScroll: true });
    }
    f.addEventListener('input', function(e){ var el = e.target.closest && e.target.closest('.is-bad'); if (el) setBad(el.getAttribute('data-f'), ''); });
    f.addEventListener('submit', function(e){
      e.preventDefault();
      var g = function(n){ return f.elements[n].value.trim(); };
      var bad = null;
      Array.prototype.forEach.call(f.querySelectorAll('.is-bad'), function(el){ setBad(el.getAttribute('data-f'), ''); }); msg.textContent = '';
      if (!g('title')) bad = ['title', '작품 제목을 적어 주세요.'];
      else if (!g('student')) bad = ['student', '이름을 적어 주세요.'];
      else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g('email'))) bad = ['email', '이메일 주소를 확인해 주세요.'];
      else if (!g('statement')) bad = ['statement', '작품을 한 문장으로 적어 주세요.'];
      else if (!files.image) bad = ['image', '대표 이미지를 골라 주세요.'];
      else if (!f.elements.agree.checked) bad = ['agree', '게시 동의에 체크해 주세요.'];
      if (bad) { setBad(bad[0], bad[1]); goTo(bad[0]); return; }

      var slug = 'sub-' + Date.now().toString(36);
      var videoUrl = g('video_url') || null;
      var row = { slug: slug, title: g('title'), student: g('student'), submitter_email: g('email'), submitter_note: g('submitter_note') || null,
        category: g('category'), zone: g('zone') || 'current', year: g('year'), tools: g('tools').split(',').map(function(s){ return s.trim(); }).filter(Boolean),
        dimensions: g('dimensions') || null,
        exhibition: g('exhibition') || null,
        video_url: videoUrl,
        statement: g('statement'), paragraphs: g('paragraphs').split(/\n\s*\n/).map(function(s){ return s.trim(); }).filter(Boolean),
        ratio: g('ratio'), image: null, video: null };
      var btn = f.querySelector('button[type=submit]'); btn.disabled = true; msg.className = 'msg'; msg.textContent = '이미지 올리는 중…';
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
        .then(function(saved){ Done(saved || row, skippedVideo); window.scrollTo(0, 0); })
        .catch(function(err){ btn.disabled = false; msg.className = 'msg err'; msg.textContent = '제출하지 못했습니다: ' + errText(err); });
    });
  }

  function Done(w, skippedVideo){
    app.innerHTML = '<div class="done"><h1 class="h1">제출되었습니다</h1>' +
      '<p class="lead">전공에서 확인한 뒤 Students에 공개합니다.<br>여쭤볼 것이 있으면 적어 주신 이메일로 연락드립니다.' + (skippedVideo ? '<br>미리보기 모드라 영상은 저장되지 않았습니다.' : '') + '</p>' +
      '<div class="card"><div class="well">' + (w.video && !/^https?:\/\/(www\.)?(youtu|vimeo|player\.vimeo)/i.test(w.video) ? '<video src="' + esc(w.video) + '" muted loop autoplay playsinline></video>' : w.image ? '<img src="' + esc(w.image) + '" alt="">' : '') + '</div>' +
      '<div class="t"><small><span>' + esc(CAT[w.category] || w.category) + '</span>' + (w.year ? ' · ' + esc(w.year) : '') + '</small><b>' + esc(w.title) + '</b><span>' + esc(w.student) + '</span><span>' + esc(w.statement) + '</span></div></div>' +
      '<div class="actions"><button class="btn ghost" type="button" id="again">다른 작품 올리기</button><a class="btn ghost" href="/portfolio.html#/">Students 보기 <svg class="i"><use href="#arrow-up-right"/></svg></a></div></div>';
    document.getElementById('again').addEventListener('click', Form);
  }

  Form();
})();
