/* ═══════════════════════════════════════════════════════════════════════
   «Работа просто» — тексты из панели, вакансии, фильтр по разделам, форма.

   Каталог объявлен глобальными const в data.js (на хостинге — через
   data.php, мимо кеша). const в window не попадает, поэтому проверяем
   typeof. На адресе index.html?draft=1 вместо боевого файла подставляется
   черновик из панели управления.

   С витрины сюда ведут ссылки вида …/#vac-<id> — такая вакансия
   подсвечивается и получает фокус.

   04.12.2026: фильтры «Кому подойдёт» (SITE.who + OFFERS[].for) вместе с
   разделами; перед анкетой партнёра — окно «Закрепим вакансию за вами»
   (контакт уходит заявкой в api.php); пометки «Реклама» больше нет.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var site   = typeof SITE       !== 'undefined' ? SITE       : null;
  var cats   = typeof CATEGORIES !== 'undefined' ? CATEGORIES : [];
  var offers = typeof OFFERS     !== 'undefined' ? OFFERS     : null;

  if (/[?&]draft/.test(location.search)) {
    try {
      var draftFile = localStorage.getItem('rabota_admin_draft:file');
      if (draftFile) {
        var d = new Function(draftFile + '\n;return { SITE: SITE, CATEGORIES: CATEGORIES, OFFERS: OFFERS };')();
        site = d.SITE || site; cats = d.CATEGORIES || cats; offers = d.OFFERS || offers;
      }
    } catch (e) { /* битый черновик — показываем боевой каталог */ }
  }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function t(v) { return String(v == null ? '' : v).trim(); }
  function norm(v) { return t(v).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' '); }
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; }
  function jobsWord(n) { return plural(n, 'вакансия', 'вакансии', 'вакансий'); }
  /* Настоящая ссылка — http(s) с доменом через точку: «https://» из пустого поля панели кнопкой не станет. */
  function okLink(u) { return /^https?:\/\/[^\/\s?#]+\.[^\/\s?#]{2,}/i.test(t(u)); }
  /* Своя вакансия без партнёрки: ссылка на Telegram (t.me/…) — кнопка ведёт в чат, пометки «Реклама» нет. */
  function isTgLink(u) { return /^https?:\/\/(t\.me|telegram\.me)\/[A-Za-z0-9_+]/i.test(t(u)); }
  function initials(s) {
    return t(s).split(/[\s,.-]+/).filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase() || '?';
  }
  function announce(el, text) { clearTimeout(el._t); el.textContent = ''; el._t = setTimeout(function () { el.textContent = text; }, 60); }

  /* ── тексты сайта из панели ───────────────────────────────────────── */

  var S = site || {};
  $$('[data-s]').forEach(function (n) {
    var k = n.getAttribute('data-s');
    if (!(k in S)) return;                       // поля нет в файле — остаётся текст из разметки
    var v = t(S[k]);
    if (k === 'heroAccent') { n.textContent = v; n.hidden = !v; return; }
    if (v) n.textContent = v;
  });
  if (t(S.pageTitle)) document.title = t(S.pageTitle);
  if (t(S.metaDescription)) { var md = $('meta[name="description"]'); if (md) md.setAttribute('content', t(S.metaDescription)); }

  /* Заметка «Осторожно»: пусто и заголовок, и текст — блока нет. */
  if ('warnTitle' in S && 'warnText' in S) $('#warn').hidden = !t(S.warnTitle) && !t(S.warnText);

  /* Вопросы: показываем, только когда есть и вопрос, и ответ. */
  $$('details[data-faq]').forEach(function (det) {
    var i = det.getAttribute('data-faq'), q = 'faq' + i + 'q', a = 'faq' + i + 'a';
    if (!(q in S)) return;
    var qv = t(S[q]), av = t(S[a]);
    det.hidden = !(qv && av);
    if (qv && av) { $('summary', det).textContent = qv; $('p', det).textContent = av; }
  });

  /* Подвал: реквизиты и контакты владельца (тексты сайта → «Реквизиты и документы»). */
  (function () {
    var req = [t(S.opName), t(S.opInn) ? 'ИНН ' + t(S.opInn) : '', t(S.opOgrn) ? (/^\d{15}$/.test(t(S.opOgrn)) ? 'ОГРНИП ' : 'ОГРН ') + t(S.opOgrn) : '']
      .filter(Boolean).join(' · ');
    var r = $('#ftr-req');
    if (r && req) { r.textContent = req; r.hidden = false; }
    var c = $('#ftr-contact'), parts = [];
    var mail = t(S.opEmail), phone = t(S.opPhone);
    if (/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(mail)) parts.push('<a href="mailto:' + esc(mail) + '">' + esc(mail) + '</a>');
    if (phone && phone.replace(/\D/g, '').length >= 10) parts.push('<a href="tel:+' + esc(phone.replace(/\D/g, '').replace(/^8(\d{10})$/, '7$1')) + '">' + esc(phone) + '</a>');
    if (c && parts.length) { c.innerHTML = parts.join(' · '); c.hidden = false; }
  })();

  /* Отзывы: показываем заполненные (имя и текст), блока нет — если ни одного. */
  (function () {
    var box = $('#revs'), sec = $('#reviews');
    if (!box || !sec || !('review1Name' in S)) return;
    var items = [];
    for (var i = 1; i <= 6; i++) {
      var name = t(S['review' + i + 'Name']), text = t(S['review' + i + 'Text']);
      if (!name || !text) continue;
      var stars = Math.max(0, Math.min(5, parseInt(t(S['review' + i + 'Stars']), 10) || 0));
      var meta = [t(S['review' + i + 'Role']), t(S['review' + i + 'City'])].filter(Boolean).join(' · ');
      var photo = t(S['review' + i + 'Photo']);
      var okPhoto = /^(https:\/\/|uploads\/|img\/)[^\s"'<>]+\.(jpe?g|png|webp|avif)$/i.test(photo);
      items.push('<li class="rev">' +
        (stars ? '<p class="rev__stars"><span aria-hidden="true">' + '★★★★★'.slice(0, stars) + '<i>' + '☆☆☆☆☆'.slice(stars) + '</i></span><span class="vh">Оценка ' + stars + ' из 5</span></p>' : '') +
        '<blockquote class="rev__text"><p>' + esc(text) + '</p></blockquote>' +
        '<div class="rev__who">' +
          (okPhoto ? '<img class="rev__ava" src="' + esc(photo) + '" alt="" width="56" height="56" loading="lazy" decoding="async">'
                   : '<span class="rev__ava rev__ava--txt" aria-hidden="true">' + esc(initials(name)) + '</span>') +
          '<p><b>' + esc(name) + '</b>' + (meta ? '<span>' + esc(meta) + '</span>' : '') + '</p>' +
        '</div></li>');
    }
    box.innerHTML = items.join('');
    sec.hidden = !items.length;
    /* На телефоне список листается вбок: тогда он должен получать фокус с клавиатуры. */
    var fit = function () {
      if (box.scrollWidth > box.clientWidth + 2) box.setAttribute('tabindex', '0'); else box.removeAttribute('tabindex');
    };
    if (items.length) { fit(); addEventListener('resize', fit, { passive: true }); }
  })();

  /* Telegram: ник, @ник или ссылка t.me — всё приводим к ссылке. */
  var tgNick = t(S.telegram).replace(/^@/, '').replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/[\/?#].*$/, '');
  var tgUrl = /^[A-Za-z0-9_]{4,32}$/.test(tgNick) ? 'https://t.me/' + tgNick : '';
  if (tgUrl) {
    var tgA = $('#tg-inline');
    tgA.href = tgUrl; tgA.target = '_blank'; tgA.rel = 'noopener';
    $('#tg-line').hidden = false;
  }

  /* ── вакансии ─────────────────────────────────────────────────────── */

  var list = $('#jobs-list');
  var status = $('#jobs-status');
  /* Окно перед анкетой: включено, пока у него есть заголовок (пусто в панели — сразу на анкету). */
  var gateEl = $('#gate');
  var gateOn = !!(gateEl && typeof gateEl.showModal === 'function' && (!('gateTitle' in S) || t(S.gateTitle)));

  if (!offers) {
    var fail = 'Не удалось загрузить вакансии. Обновите страницу или оставьте заявку ниже — подберём сами.';
    list.innerHTML = '<li class="state">' + fail + '</li>';
    $('#open-list').innerHTML = '<li class="state">' + fail + '</li>';
    return finishPage();
  }

  var catById = {};
  cats.forEach(function (c) { catById[c.id] = c; });

  var jobs = offers.filter(function (o) { return o && !o.hidden && t(o.title || o.partner); }).map(function (o, i) {
    var brand = t(o.brand) || t(o.partner);
    return {
      id: t(o.id) || ('v' + i),
      cat: t(o.cat),
      title: t(o.title) || t(o.partner),
      tag: t(o.tag),
      partner: t(o.partner),
      brand: brand,
      headline: t(o.headline),
      note: t(o.note),
      specs: (o.specs || []).filter(function (p) { return p && (t(p[0]) || t(p[1])); }),
      url: okLink(o.url) ? t(o.url) : '',
      cta: t(o.cta),
      logo: t(o.logo),
      tone: o.tone || {},
      for: (o.for || []).map(norm).filter(Boolean)
    };
  });
  var jobById = {};
  jobs.forEach(function (j) { jobById[j.id] = j; });

  /* Должность с уточнением: «Курьер у партнёров Яндекс Еды — Беларусь».
     Одинаковые должности без уточнения различаем компанией (для списка
     заголовков экранного диктора). */
  var titleCount = {};
  jobs.forEach(function (j) { var k = (j.title + '|' + j.tag).toLowerCase(); titleCount[k] = (titleCount[k] || 0) + 1; });
  function fullName(j) { return j.title + (j.tag ? ' — ' + j.tag : ''); }

  function logoHTML(j, size, cls) {
    if (j.logo) return '<img class="' + cls + '" src="' + esc(j.logo) + '" alt="" width="' + size + '" height="' + size + '" loading="lazy" decoding="async">';
    var bg = /^#[0-9a-f]{3,6}$/i.test(t(j.tone.bg)) ? t(j.tone.bg) : '#5B16EC';
    var ink = /^#[0-9a-f]{3,6}$/i.test(t(j.tone.ink)) ? t(j.tone.ink) : '#FFFFFF';
    return '<span class="' + cls + ' lg--text" aria-hidden="true" style="background:' + bg + ';color:' + ink + '">' + esc(initials(j.brand)) + '</span>';
  }

  function cardHTML(j) {
    var cat = catById[j.cat] || {};
    var tg = isTgLink(j.url);
    var own = !j.url;   // своя вакансия агентства: ссылки нет — отклик через заявку на этом сайте
    var cta = j.cta || (tg ? 'Откликнуться в Telegram' : t(cat.cta) || 'Откликнуться');
    var dup = titleCount[(j.title + '|' + j.tag).toLowerCase()] > 1;
    var specs = j.specs.map(function (p) {
      var k = t(p[0]), v = t(p[1]);
      return '<li>' + (k ? '<span class="facts__k">' + esc(k) + (v ? ':' : '') + '</span> ' : '') + esc(v) + '</li>';
    }).join('');
    /* Без noreferrer: партнёрка засчитывает переход по Referer. Видимое
       «Откликнуться» стоит в начале имени ссылки дословно, хвост — для
       списка ссылок диктора. */
    var foot = tg
      ? '<a class="btn" href="' + esc(j.url) + '" target="_blank" rel="noopener">' + esc(cta) +
          '<svg class="ext" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor"><path d="M21.4 4.1 2.9 11.3c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.4-1.5ZM8.4 14l9.3-5.9c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2z"/></svg>' +
          '<span class="vh">: ' + esc(fullName(j)) + ' (откроется в новой вкладке)</span></a>'
      : j.url
      ? '<a class="btn" href="' + esc(j.url) + '" target="_blank" rel="sponsored nofollow noopener" data-gate="' + esc(j.id) + '"' + (gateOn ? ' aria-haspopup="dialog"' : '') + '>' + esc(cta) +
          '<svg class="ext" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>' +
          '<span class="vh">: ' + esc(fullName(j)) + ', ' + esc(j.brand) + ' (анкета компании' + (gateOn ? '' : ' откроется в новой вкладке') + ')</span></a>' +
        '<p class="job__ad">Анкета на сайте компании</p>'
      : '<a class="btn" href="#lead" data-job="' + esc(fullName(j)) + '" data-cat="' + esc(j.cat) + '">' + esc(cta) +
          '<svg class="ext" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>' +
          '<span class="vh">: ' + esc(fullName(j)) + ' (перейти к заявке на этой странице)</span></a>' +
        '<p class="job__ad job__ad--own">Отклик напрямую в агентство, без посредников</p>';
    return '<li class="job' + (own ? ' job--own' : '') + '" id="vac-' + esc(j.id) + '" data-cat="' + esc(j.cat) + '" data-for="' + esc(j.for.join('|')) + '">' +
      '<div class="job__top">' + logoHTML(j, 44, 'lg') +
        '<div class="job__titles">' +
          '<h3>' + esc(j.title) + (j.tag ? '<span class="vh">,</span> <span class="job__tag">' + esc(j.tag) + '</span>' : '') +
            (dup ? '<span class="vh">, ' + esc(j.brand) + '</span>' : '') + '</h3>' +
          (j.partner && j.partner !== j.title ? '<p class="job__co">' + esc(j.partner) + '</p>' : '') +
        '</div></div>' +
      (j.headline ? '<p class="job__pay">' + esc(j.headline) + '</p>' : '') +
      (j.note ? '<p class="job__desc">' + esc(j.note) + '</p>' : '') +
      (specs ? '<ul class="facts" role="list">' + specs + '</ul>' : '') +
      '<div class="job__foot">' + foot + '</div>' +
    '</li>';
  }

  list.innerHTML = jobs.length ? jobs.map(cardHTML).join('')
    : '<li class="state">Скоро здесь появятся вакансии. Оставьте заявку — подберём.</li>';

  /* первый экран: число и пять первых вакансий */
  $('#open-num').textContent = jobs.length;
  $('#open-count').textContent = jobs.length + ' ' + plural(jobs.length, 'открытая вакансия', 'открытые вакансии', 'открытых вакансий');
  $('#open-list').innerHTML = jobs.slice(0, 5).map(function (j) {
    return '<li>' + logoHTML(j, 44, 'lg') + '<div><b>' + esc(fullName(j)) + '</b><span>' + esc(j.headline || j.brand) + '</span></div></li>';
  }).join('') || '<li class="state">Скоро здесь появятся вакансии.</li>';

  /* лента компаний */
  var brands = [];
  var seenBrand = {};
  jobs.forEach(function (j) { var k = j.brand.toLowerCase(); if (!seenBrand[k]) { seenBrand[k] = 1; brands.push(j); } });
  $('#brands').innerHTML = brands.map(function (j) { return '<li>' + logoHTML(j, 30, 'brands__lg') + esc(j.brand) + '</li>'; }).join('');
  $('#brands').hidden = !brands.length;
  /* на телефоне лента листается вбок — тогда до неё должна дотягиваться клавиатура */
  (function () {
    var box = $('#brands');
    var fit = function () { if (box.scrollWidth > box.clientWidth + 2) box.setAttribute('tabindex', '0'); else box.removeAttribute('tabindex'); };
    if (brands.length) { fit(); addEventListener('resize', fit, { passive: true }); }
  })();

  /* строка над списком: всего или «показано N из M» при фильтре */
  var upd = t(S.updated);
  function setMeta(n) {
    var all = n === jobs.length;
    $('#jobs-meta').textContent = !jobs.length ? '' : all
      ? jobs.length + ' ' + jobsWord(jobs.length) + (upd ? ' · обновлено ' + upd : '')
      : 'Показано ' + n + ' из ' + jobs.length;
  }
  setMeta(jobs.length);

  /* фильтры: только разделы, где есть вакансии; один раздел — фильтра нет */
  var counts = {};
  jobs.forEach(function (j) { counts[j.cat] = (counts[j.cat] || 0) + 1; });
  var shown = cats.filter(function (c) { return counts[c.id]; });
  var filters = $('#filters');
  var filter = 'all';
  var tagF = '';
  if (shown.length > 1) {
    filters.innerHTML = '<button class="fbtn" type="button" data-f="all" aria-pressed="true">Все <span>' + jobs.length + '</span></button>' +
      shown.map(function (c) {
        return '<button class="fbtn" type="button" data-f="' + esc(c.id) + '" aria-pressed="false">' + esc(c.label) + ' <span>' + counts[c.id] + '</span></button>';
      }).join('');
    filters.hidden = false;
  }

  /* «Кому подойдёт» — вторая строка фильтров: только пометки, которые есть хотя бы у одной вакансии */
  var tagCount = {};
  jobs.forEach(function (j) { j.for.forEach(function (x) { tagCount[x] = (tagCount[x] || 0) + 1; }); });
  var tagList = t(S.who).split(/\n+/).map(t).filter(function (w, i, a) { return w && tagCount[norm(w)] && a.indexOf(w) === i; });
  var tagLabel = {};
  if (tagList.length) {
    $('#tags').innerHTML = tagList.map(function (w) {
      tagLabel[norm(w)] = w;
      return '<button class="tbtn" type="button" data-t="' + esc(norm(w)) + '" aria-pressed="false">' + esc(w) + ' <span>' + tagCount[norm(w)] + '</span></button>';
    }).join('');
    $('#tags-box').hidden = false;
  }

  /* форма: «Какая работа интересует» — из разделов */
  var kind = $('#f-kind');
  var ownJobs = jobs.filter(function (j) { return !j.url; });
  var catOpts = shown.map(function (c) { return '<option>' + esc(c.label) + '</option>'; }).join('');
  if (ownJobs.length) {
    kind.innerHTML = '<option>Любая</option>' + (catOpts ? '<optgroup label="Разделы">' + catOpts + '</optgroup>' : '') +
      '<optgroup label="Вакансии агентства">' + ownJobs.map(function (j) { return '<option>' + esc(fullName(j)) + '</option>'; }).join('') + '</optgroup>';
  } else if (shown.length) kind.innerHTML = '<option>Любая</option>' + catOpts;

  /* Раздел и пометка работают вместе. f — раздел ('all' — все), tg — пометка ('' — любая). */
  function hasTag(j, tg) { return !tg || j.for.indexOf(tg) !== -1; }
  function applyFilter(f, speak, tg) {
    var prevTag = tagF;
    filter = f;
    if (tg !== undefined) tagF = tg;
    /* числа на кнопках — сколько будет показано, если нажать: раздел с учётом пометки и наоборот */
    $$('.fbtn').forEach(function (b) {
      var bf = b.getAttribute('data-f'), sp = $('span', b);
      if (sp) sp.textContent = jobs.filter(function (j) { return (bf === 'all' || j.cat === bf) && hasTag(j, tagF); }).length;
    });
    $$('.tbtn').forEach(function (b) {
      var bt = b.getAttribute('data-t'), sp = $('span', b);
      if (sp) sp.textContent = jobs.filter(function (j) { return (f === 'all' || j.cat === f) && hasTag(j, bt); }).length;
    });
    var n = 0;
    $$('.fbtn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === f)); });
    $$('.tbtn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-t') === tagF)); });
    $$('.job').forEach(function (j) {
      var on = (f === 'all' || j.getAttribute('data-cat') === f) &&
               (!tagF || ('|' + j.getAttribute('data-for') + '|').indexOf('|' + tagF + '|') !== -1);
      j.hidden = !on; if (on) n++;
    });
    var any = f !== 'all' || !!tagF;
    $('#jobs-reset').hidden = !any;
    $('#jobs-empty').hidden = !!n || !jobs.length;
    setMeta(n);
    if (speak) {
      var c = catById[f];
      var what = [c ? c.label : '', tagF ? tagLabel[tagF] : ''].filter(Boolean).join(', ');
      /* пометка выбирается одна: нажали другую — говорим, что прежняя снята */
      var swap = tg !== undefined && prevTag && tagF && prevTag !== tagF ? 'Вместо «' + tagLabel[prevTag] + '» — «' + tagLabel[tagF] + '». ' : '';
      announce(status, swap + (n
        ? (what ? what + ': ' + plural(n, 'показана', 'показаны', 'показано') + ' ' + n + ' ' + jobsWord(n) : 'Показаны все: ' + n + ' ' + jobsWord(n))
        : (what ? what + ': ' : '') + 'вакансий нет. Снимите один из фильтров.'));
    } else { clearTimeout(status._t); status.textContent = ''; }
  }
  function resetFilters(speak) { applyFilter('all', speak, ''); }

  /* ── переход с витрины: #vac-<id> ─────────────────────────────────── */

  var touched = false;
  ['keydown', 'wheel', 'touchstart', 'pointerdown'].forEach(function (ev) {
    addEventListener(ev, function () { touched = true; }, { once: true, passive: true, capture: true });
  });
  function showTarget(first) {
    var m = /^#vac-(.+)$/.exec(location.hash);
    $$('.job.is-target').forEach(function (j) { j.classList.remove('is-target'); });
    if (!m) return;
    var id = ''; try { id = decodeURIComponent(m[1]); } catch (e) { /* битый адрес */ }
    var card = id && document.getElementById('vac-' + id);
    var busy = first && (touched || document.activeElement !== document.body || scrollY > 40);
    if (!card) {
      if (busy) return;
      if (filter !== 'all' || tagF) resetFilters(false);
      var h = $('#jobs-h'); h.setAttribute('tabindex', '-1');
      $('#jobs').scrollIntoView({ block: 'start' }); h.focus({ preventScroll: true });
      h.addEventListener('blur', function () { h.removeAttribute('tabindex'); }, { once: true });
      announce(status, 'Эта вакансия уже закрыта. Показаны все открытые вакансии.');
      return;
    }
    var reset = card.hidden;
    if (reset) resetFilters(false);
    card.classList.add('is-target');
    var h3 = $('h3', card);
    if (busy) { announce(status, '«' + h3.textContent + '» — в разделе «Вакансии».'); return; }
    card.scrollIntoView({ block: 'center' });
    h3.setAttribute('tabindex', '-1'); h3.focus({ preventScroll: true });
    h3.addEventListener('blur', function () { h3.removeAttribute('tabindex'); }, { once: true });
    if (reset) announce(status, 'Фильтр сброшен: показаны все вакансии.');
  }
  addEventListener('hashchange', function () { showTarget(false); });
  showTarget(true);

  document.addEventListener('click', function (e) {
    var b = e.target.closest('.fbtn');
    if (b) { applyFilter(b.getAttribute('data-f'), true); return; }
    var tb = e.target.closest('.tbtn');
    if (tb) { var v = tb.getAttribute('data-t'); applyFilter(filter, true, tagF === v ? '' : v); return; }
    var rs = e.target.closest('#jobs-reset, #jobs-empty-reset');
    if (rs) {
      resetFilters(true);
      /* кнопка «Сбросить» исчезает — фокус переводим на «Все», чтобы он не упал в body */
      var all = $('.fbtn[data-f="all"]') || $('#jobs-h');
      if (all === $('#jobs-h')) all.setAttribute('tabindex', '-1');
      all.focus();
      return;
    }
    if (e.target.closest('a[href="#jobs"]') && (filter !== 'all' || tagF)) resetFilters(false);
  });
  document.addEventListener('focusin', function (e) {
    var b = e.target.closest && e.target.closest('.fbtn');
    if (!b) return;
    var box = b.parentElement, l = b.offsetLeft - 16, r = b.offsetLeft + b.offsetWidth + 16 - box.clientWidth;
    if (box.scrollLeft > l) box.scrollLeft = l; else if (box.scrollLeft < r) box.scrollLeft = r;
  });

  finishPage();

  /* ── шапка, ссылка пропуска, форма ────────────────────────────────── */

  function finishPage() {
    var hdr = $('#hdr');
    var onScroll = function () { hdr.classList.toggle('is-stuck', scrollY > 8); };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    document.addEventListener('click', function (e) {
      /* фокус на main только на время перехода — иначе клик по тексту уводит фокус в main */
      var skip = e.target.closest('.skip');
      if (skip) {
        var m = $('#main'); e.preventDefault();
        m.setAttribute('tabindex', '-1'); m.focus(); m.scrollIntoView();
        m.addEventListener('blur', function () { m.removeAttribute('tabindex'); }, { once: true });
        return;
      }
      /* вакансия агентства (без ссылки): выбираем её в заявке и ставим курсор в первое поле */
      var job = e.target.closest('a[data-job]');
      if (job) {
        e.preventDefault();
        var jn = job.getAttribute('data-job');
        var opt = $$('option', kind).filter(function (o) { return o.textContent === jn; })[0];
        if (opt) kind.value = opt.value;
        else {
          var c = catById[job.getAttribute('data-cat')];
          if (c) $$('option', kind).forEach(function (o) { if (o.textContent === c.label) kind.value = o.value; });
          var com = form.elements.comment, line = 'Вакансия: ' + jn;
          if (com.value.indexOf(line) === -1) com.value = com.value ? line + '\n' + com.value : line;
        }
        $('#lead').scrollIntoView({ block: 'start' });
        var need = ['name', 'contact', 'city'].filter(function (n) { return !t(form.elements[n].value); });
        form.elements[need[0] || 'name'].focus({ preventScroll: true });
        var left = { name: 'имя', contact: 'телефон или Telegram', city: 'город' };
        announce(fstatus, 'Вакансия «' + jn + '» добавлена в заявку.' +
          (need.length ? ' Осталось: ' + need.map(function (n) { return left[n]; }).join(', ') + '.' : ''));
      }
    });

    initForm();
    initGate();
  }

  /* ── окно «Закрепим вакансию за вами» перед анкетой партнёра ──────── */

  function initGate() {
    if (!gateOn) return;
    var dlg = gateEl, gform = $('#gate-form'), ask = $('#gate-ask'), done = $('#gate-done');
    var inp = $('#g-contact'), cons = $('#g-consent'), st = $('#gate-st'), dst = $('#gate-done-st');
    var cur = null, opener = null, sending = false;
    var preview = /\.github\.io$/i.test(location.hostname) || location.protocol === 'file:';
    var KEEP = 'rabota_gate_contact';

    function err(name, msg) {
      var el = name === 'contact' ? inp : cons, box = $('#e-g-' + name);
      if (msg) { el.setAttribute('aria-invalid', 'true'); box.textContent = msg; }
      else { el.removeAttribute('aria-invalid'); box.textContent = ''; }
      return !msg;
    }
    function isTg(v) { return /^@?[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v) || /t(elegram)?\.me\//i.test(v); }
    function isPhone(v) { return /^[+\d(][\d\s()+-]*$/.test(v) && v.replace(/\D/g, '').length >= 10; }
    function checkContact() { var v = t(inp.value); return err('contact', isTg(v) || isPhone(v) ? '' : 'Нужен телефон (+7 900 000-00-00) или ник в Telegram (@nickname).'); }
    function checkConsent() { return err('consent', cons.checked ? '' : 'Отметьте согласие — без него мы не можем сохранить контакт.'); }
    inp.addEventListener('input', function () { if (inp.getAttribute('aria-invalid')) checkContact(); });
    cons.addEventListener('change', function () { if (cons.getAttribute('aria-invalid')) checkConsent(); });

    function view(isDone) {
      ask.hidden = isDone; done.hidden = !isDone;
      dlg.setAttribute('aria-labelledby', isDone ? 'gate-done-h' : 'gate-h');
      dlg.setAttribute('aria-describedby', isDone ? 'gate-done-text' : 'gate-job gate-text');
    }

    function open(a, j) {
      cur = j; opener = a;
      $('#gate-job').innerHTML = logoHTML(j, 36, 'lg gate__lg') + '<span><b>' + esc(fullName(j)) + '</b><span class="vh">, </span>' + esc(j.brand) + '</span>';
      $('#gate-skip').href = j.url; $('#gate-again').href = j.url;
      view(false);
      st.textContent = ''; dst.textContent = ''; dst.removeAttribute('data-tone');
      err('contact', ''); err('consent', '');
      try { if (!t(inp.value)) inp.value = sessionStorage.getItem(KEEP) || ''; } catch (e) { /* приватный режим */ }
      dlg.showModal();
      inp.focus();
    }
    function close() { if (dlg.open) dlg.close(); }

    dlg.addEventListener('close', function () {
      /* фокус — туда, откуда открыли: на кнопку «Откликнуться» этой вакансии */
      if (opener && opener.isConnected) opener.focus();
      opener = null;
    });
    /* клик по затемнению вокруг окна закрывает его */
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    $('#gate-x').addEventListener('click', close);
    $('#gate-close').addEventListener('click', close);
    $('#gate-skip').addEventListener('click', function () { setTimeout(close, 0); });

    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-gate]');
      if (!a) return;
      /* клик с Ctrl/Cmd/Shift или средней кнопкой — человек сам решил открыть вкладку */
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var j = jobById[a.getAttribute('data-gate')];
      if (!j || !j.url) return;
      e.preventDefault();
      open(a, j);
    });

    gform.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending || !cur) return;
      var okC = checkContact(), okK = checkConsent();
      if (!okC || !okK) {
        (okC ? cons : inp).focus();
        announce(st, 'Проверьте: ' + [okC ? '' : 'телефон или Telegram', okK ? '' : 'согласие'].filter(Boolean).join(', ') + '.');
        return;
      }
      var contact = t(inp.value), job = cur;
      /* Анкету открываем сразу, в том же нажатии — иначе браузер заблокирует
         новую вкладку. Referer уходит (noopener ≠ noreferrer): партнёрка видит переход. */
      try { window.open(job.url, '_blank', 'noopener'); } catch (x) { /* ссылка «ещё раз» остаётся */ }
      try { sessionStorage.setItem(KEEP, contact); } catch (x) { /* приватный режим */ }
      view(true);
      $('#gate-done-h').focus();
      /* фокус на заголовке — читалка прочтёт только его; текст под ним проговариваем отдельно */
      var doneText = t($('#gate-done-text').textContent);
      if (preview) {
        dst.textContent = 'Это превью сайта: контакт не отправлен. Заявки начнут приходить после переноса на домен.';
        announce(st, doneText + ' ' + dst.textContent);
        return;
      }
      announce(st, doneText);
      var body = new FormData();
      body.set('name', '');
      body.set(isPhone(contact) && !isTg(contact) ? 'phone' : 'tg', contact);
      body.set('product', fullName(job) + ' · ' + job.brand);
      body.set('message', 'Ушёл на анкету компании «' + job.brand + '» через окно «Закрепим вакансию». Если компания не перезвонит — связаться.');
      body.set('consent', '1');
      body.set('site', '');
      sending = true;
      fetch('api.php?action=lead', { method: 'POST', body: body, credentials: 'same-origin' }).then(function (r) {
        if ((r.headers.get('content-type') || '').indexOf('application/json') === -1) throw new Error('not json');
        return r.json();
      }).then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || 'send');
      }).catch(function () {
        dst.textContent = 'Контакт до нас не дошёл. Если хотите, чтобы мы подстраховали, оставьте заявку в форме внизу страницы.';
        dst.setAttribute('data-tone', 'bad');
        announce(st, dst.textContent);
      }).then(function () { sending = false; });
    });
  }

  var form, fstatus;
  function initForm() {
    form = $('#lead-form');
    fstatus = $('#form-status');
    /* GitHub Pages и прочие хостинги без PHP: заявку отправить некуда — честно говорим об этом */
    var preview = /\.github\.io$/i.test(location.hostname) || location.protocol === 'file:';
    var btn = form.querySelector('button[type=submit]');
    if (preview) { $('#preview-note').hidden = false; btn.setAttribute('aria-describedby', 'preview-note'); }

    var LABEL = { name: 'имя', contact: 'телефон или Telegram', city: 'город', consent: 'согласие на обработку данных' };
    var isTg = function (v) { return /^@?[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v) || /t(elegram)?\.me\//i.test(v); };
    var isPhone = function (v) { return /^[+\d(][\d\s()+-]*$/.test(v) && v.replace(/\D/g, '').length >= 10; };
    var rules = {
      name: function (v) { return t(v).length >= 2 || 'Напишите имя — хотя бы 2 буквы.'; },
      contact: function (v) { v = t(v); return isTg(v) || isPhone(v) || 'Нужен телефон (+7 900 000-00-00) или ник в Telegram (@nickname).'; },
      city: function (v) { return t(v).length >= 2 || 'Напишите город и район.'; }
    };
    function check(name) {
      var el = form.elements[name];
      var res = name === 'consent' ? (el.checked || 'Без согласия отправить заявку не получится.') : rules[name](el.value);
      var err = $('#e-' + name);
      if (res === true) { el.removeAttribute('aria-invalid'); err.textContent = ''; return true; }
      el.setAttribute('aria-invalid', 'true'); err.textContent = res; return false;
    }
    ['name', 'contact', 'city'].forEach(function (n) {
      form.elements[n].addEventListener('input', function () { if (form.elements[n].getAttribute('aria-invalid')) check(n); });
    });
    form.elements.consent.addEventListener('change', function () { if (form.elements.consent.getAttribute('aria-invalid')) check('consent'); });

    function send(body, attempt) {
      return fetch('api.php?action=lead', { method: 'POST', body: body, credentials: 'same-origin' }).then(function (r) {
        if ((r.headers.get('content-type') || '').indexOf('application/json') === -1) {
          /* антибот хостинга отдаёт свою страницу с кодом 200 — пробуем ещё раз */
          if (!attempt) return new Promise(function (ok) { setTimeout(function () { ok(send(body, 1)); }, 1500); });
          throw new Error('not json');
        }
        return r.json();
      });
    }

    var sending = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      var bad = ['name', 'contact', 'city', 'consent'].filter(function (n) { return !check(n); });
      if (bad.length) {
        form.elements[bad[0]].focus();
        announce(fstatus, 'Проверьте: ' + bad.map(function (n) { return LABEL[n]; }).join(', ') + '.');
        return;
      }
      if (form.elements.site.value) return;   // бот
      if (preview) {
        announce(fstatus, 'Это превью: заявка не отправлена. Заявки начнут приходить после переноса сайта на домен.');
        return;
      }
      var contact = t(form.elements.contact.value);
      var body = new FormData();
      body.set('name', t(form.elements.name.value));
      body.set(isPhone(contact) && !isTg(contact) ? 'phone' : 'tg', contact);
      body.set('product', form.elements.kind.value || 'Любая');
      body.set('message', 'Город: ' + t(form.elements.city.value) + (t(form.elements.comment.value) ? '\n' + t(form.elements.comment.value) : ''));
      body.set('consent', '1');
      body.set('site', '');
      /* кнопку не выключаем — иначе фокус улетает со страницы; повторы гасит флаг */
      sending = true; btn.setAttribute('aria-disabled', 'true');
      announce(fstatus, 'Отправляем…');
      send(body, 0).then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || 'send');
        form.reset();
        announce(fstatus, t(S.leadDone) || 'Заявка отправлена. Свяжемся с вами, как только подберём вакансию.');
      }).catch(function (err) {
        var own = err && err.message && err.message !== 'send' && err.message !== 'not json' && !(err instanceof TypeError);
        announce(fstatus, own ? err.message : 'Не получилось отправить. Проверьте интернет и попробуйте ещё раз' + (tgUrl ? ' или напишите нам в Telegram' : '') + '.');
      }).then(function () { sending = false; btn.removeAttribute('aria-disabled'); });
    });
  }
})();
