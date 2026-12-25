/* يعرض الإعلانات المُدارة من جدول جوجل في صفحتي المنح والرئيسية.
   ضع في ENDPOINT رابط تطبيق الويب (ينتهي بـ /exec). */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycby5u2OwAtLkgVcch69SWLmAOBshxzRXZLhcGSdC0_ponj9_mJuLb4OJXfq3giYZQtVwdg/exec';
  if (ENDPOINT.indexOf('https://') !== 0) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // يعزل الكلمات اللاتينية والأرقام حتى لا ينعكس ترتيبها داخل النص العربي
  function ltr(h) {
    return h.replace(/(<[^>]+>)|(&[a-z#0-9]+;)|([A-Za-z0-9](?:[A-Za-z0-9%:.\/–+\- ]*[A-Za-z0-9%])?)/g, function (m, tag, ent, run) {
      return run ? '<bdi dir="ltr">' + run + '</bdi>' : m;
    });
  }
  function safeKey(k) { return String(k).replace(/[^\w-]/g, ''); }

  function inline(s) {
    s = esc(s);
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|[\w.\/-]+\.(?:html|pdf)(?:#[\w-]+)?)\)/g, function (_, t, u) {
      var ext = u.indexOf('http') === 0;
      return '<a class="doc-link" href="' + u + '"' + (ext ? ' rel="noopener" target="_blank"' : '') + '>' + t + '</a>';
    });
    return ltr(s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'));
  }

  // نص بسيط -> HTML: # قسم، ## عنوان فرعي، - قائمة، !موعد بالأحمر، فقرة عادية
  function bodyToHtml(txt) {
    var out = [], list = '';
    function end() { if (list) { out.push('</' + list + '>'); list = ''; } }
    function open(t) { if (list !== t) { end(); out.push('<' + t + '>'); list = t; } }
    String(txt || '').split(/\r?\n/).forEach(function (l) {
      l = l.trim();
      if (!l) { end(); return; }
      var m;
      if ((m = l.match(/^!\[([^\]]*)\]\(((?:https:\/\/|assets\/)[^\s)]+)\)$/))) { end(); out.push('<figure style="margin:14px 0;text-align:center"><img src="' + esc(m[2]) + '" alt="' + esc(m[1]) + '" loading="lazy" style="max-width:100%;height:auto;border-radius:8px"></figure>'); }
      else if ((m = l.match(/^##\s+(.*)/))) { end(); out.push('<h4 class="sub-h">' + inline(m[1]) + '</h4>'); }
      else if ((m = l.match(/^#\s+(.*)/))) { end(); out.push('<h3 class="block">' + inline(m[1]) + '</h3>'); }
      else if ((m = l.match(/^[-•]\s+(.*)/))) { open('ul'); out.push('<li>' + inline(m[1]) + '</li>'); }
      else if ((m = l.match(/^\d+[.)]\s+(.*)/))) { open('ol'); out.push('<li>' + inline(m[1]) + '</li>'); }
      else if (l.charAt(0) === '!') { end(); out.push('<p class="deadline-box" style="color:#b3232b;font-weight:700">' + inline(l.slice(1).trim()) + '</p>'); }
      else { end(); out.push('<p>' + inline(l) + '</p>'); }
    });
    end();
    return out.join('\n');
  }

  function isClosed(it) { return !!it.close && Date.parse(it.close) <= Date.now(); }

  function coverHtml(it) {
    return /^(https:\/\/|assets\/)\S+$/.test(it.cover || '') ? '<figure style="margin:0 0 14px;text-align:center"><img src="' + esc(it.cover) + '" alt="" loading="lazy" style="max-width:100%;height:auto;border-radius:8px"></figure>' : '';
  }

  function annHtml(it) {
    var k = safeKey(it.key), closed = isClosed(it);
    return '<details class="announcement' + (closed ? ' closed' : '') + '" id="' + k + '" data-key="' + k + '"' +
      (it.close ? ' data-close="' + esc(it.close) + '"' : '') + '><summary>' +
      (it.date ? '<span class="ann-date">نشر بتاريخ ' + esc(it.date) + '</span>' : '') +
      '<span class="ann-logo" aria-hidden="true"></span>' +
      (closed ? '<span class="ann-closed">انتهى التقديم</span>' : '') +
      (it.badge ? '<span class="ann-badge">' + ltr(esc(it.badge)) + '</span>' : '') +
      '<div class="ann-title">' + ltr(esc(it.title)) + '</div><span class="ann-btn" aria-hidden="true"></span></summary>' +
      '<div class="ann-body">' + coverHtml(it) + bodyToHtml(it.body) + '</div></details>';
  }

  function cardHtml(it) {
    return '<a class="news-card" ' + (it.close ? 'data-close="' + esc(it.close) + '" ' : '') +
      'href="scholarships.html#' + safeKey(it.key) + '">' +
      (/^(https:\/\/|assets\/)\S+$/.test(it.cover || '')
        ? '<div class="n-cover has-img"><img src="' + esc(it.cover) + '" alt="" loading="lazy">'
        : '<div class="n-cover"><span class="n-flag"><img src="assets/logo.png" alt="" loading="lazy"></span>') +
      (it.close ? '<span class="n-open">مفتوح للتقديم</span>' : '') + '</div><div class="n-body">' +
      '<div class="n-meta"><span class="n-cat">منح وبعثات</span><span class="n-date">' + esc(it.date) + '</span></div>' +
      '<h3>' + ltr(esc(it.title)) + '</h3>' + (it.summary ? '<p>' + ltr(esc(it.summary)) + '</p>' : '') +
      '<span class="n-more">اقرأ التفاصيل ←</span></div></a>';
  }

  function run(items) {
    items = items.slice().reverse();
    var onSch = location.pathname.indexOf('scholarships') > -1;
    if (onSch) {
      var intro = document.querySelector('.page-intro');
      if (!intro) return;
      items.forEach(function (it) {
        var k = safeKey(it.key);
        document.querySelectorAll('details.announcement[data-key="' + k + '"], details.announcement#' + k).forEach(function (el) { el.remove(); });
      });
      var html = items.map(annHtml).join('');
      if (!html) return;
      intro.insertAdjacentHTML('afterend', '<div id="dyn-announcements">' + html + '</div>');
      var k = decodeURIComponent(location.hash.replace('#', ''));
      var el = k && document.querySelector('details.announcement[data-key="' + safeKey(k) + '"]');
      if (el) { el.open = true; setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150); }
    } else {
      var grid = document.querySelector('.news-grid');
      if (!grid) return;
      items.forEach(function (it) {
        document.querySelectorAll('a[href$="#' + safeKey(it.key) + '"]').forEach(function (el) {
          if (el.classList.contains('news-card') || el.classList.contains('hero-news')) el.remove();
        });
      });
      var cards = items.filter(function (it) { return it.home !== false && !isClosed(it); }).map(cardHtml).join('');
      if (cards) grid.insertAdjacentHTML('afterbegin', cards);
    }
  }

  fetch(ENDPOINT, { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) { if (d && d.ok && d.items && d.items.length) run(d.items); })
    .catch(function () { /* عند أي خلل تبقى الإعلانات الثابتة ظاهرة كما هي */ });
})();
