/* ==========================================================================
   ПАНЕЛЬ «РАБОТА ПРОСТО»: Google Таблица для заявок (04.12.2026).
   Клиент копирует код Apps Script отсюда (ключ подставляет сервер), ставит
   его в свою таблицу, вставляет адрес веб-приложения — api.php шлёт
   проверочную строку и запоминает адрес в .rabota-private/.gsheet-url.
   Дальше каждая заявка с сайта (форма и окно перед анкетой) уходит в
   таблицу новой строкой. Стартует, как и заявки, по panel:unlocked.
   ========================================================================== */
(function () {
  'use strict';
  var API = 'api.php';
  function $(s) { return document.querySelector(s); }
  if (!$('#gs-form')) return;

  var TEMPLATE = "/**\n * \u00ab\u0420\u0430\u0431\u043e\u0442\u0430 \u043f\u0440\u043e\u0441\u0442\u043e\u00bb \u2192 Google \u0422\u0430\u0431\u043b\u0438\u0446\u0430. \u041a\u0430\u0436\u0434\u0430\u044f \u0437\u0430\u044f\u0432\u043a\u0430 \u0441 \u0441\u0430\u0439\u0442\u0430 \u2014 \u043d\u043e\u0432\u043e\u0439 \u0441\u0442\u0440\u043e\u043a\u043e\u0439.\n * \u0421\u0442\u0430\u0432\u0438\u0442\u0441\u044f \u0432 \u0442\u0430\u0431\u043b\u0438\u0446\u0443: \u0420\u0430\u0441\u0448\u0438\u0440\u0435\u043d\u0438\u044f \u2192 Apps Script \u2192 \u0432\u0441\u0442\u0430\u0432\u0438\u0442\u044c \u044d\u0442\u043e\u0442 \u043a\u043e\u0434 \u0446\u0435\u043b\u0438\u043a\u043e\u043c.\n * KEY \u0434\u043e\u043b\u0436\u0435\u043d \u0441\u043e\u0432\u043f\u0430\u0434\u0430\u0442\u044c \u0441 GSHEET_KEY \u0432 api.php \u0441\u0430\u0439\u0442\u0430.\n */\nconst KEY = 'YEDyrYy-npA42cRJlnUQhBYF';\n\nfunction doPost(e) {\n  var d = {};\n  try { d = JSON.parse(e.postData.contents); } catch (err) { d = e.parameter || {}; }\n  if (d.key !== KEY) return reply({ ok: false, error: 'bad key' });\n\n  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];\n  if (sh.getLastRow() === 0) {\n    sh.appendRow(['\u0414\u0430\u0442\u0430 (\u041c\u0421\u041a)', '\u0418\u043c\u044f', '\u0422\u0435\u043b\u0435\u0444\u043e\u043d', 'Telegram', '\u041a\u0430\u043a\u0430\u044f \u0440\u0430\u0431\u043e\u0442\u0430', '\u0413\u043e\u0440\u043e\u0434 \u0438 \u043a\u043e\u043c\u043c\u0435\u043d\u0442\u0430\u0440\u0438\u0439', '\u0421\u0430\u0439\u0442']);\n    sh.setFrozenRows(1);\n    sh.getRange(1, 1, 1, 7).setFontWeight('bold');\n  }\n  /* \u00ab=\u00bb, \u00ab+\u00bb, \u00ab-\u00bb, \u00ab@\u00bb \u0432 \u043d\u0430\u0447\u0430\u043b\u0435 \u0442\u0430\u0431\u043b\u0438\u0446\u0430 \u0441\u0447\u0438\u0442\u0430\u0435\u0442 \u0444\u043e\u0440\u043c\u0443\u043b\u043e\u0439 \u2014 \u0441\u0442\u0430\u0432\u0438\u043c \u0430\u043f\u043e\u0441\u0442\u0440\u043e\u0444. */\n  var safe = function (v) { v = String(v == null ? '' : v); return /^[=+\\-@]/.test(v) ? \"'\" + v : v; };\n  sh.appendRow([d.date, d.name, d.phone, d.tg, d.product, d.message, d.site].map(safe));\n  return reply({ ok: true });\n}\n\nfunction doGet() { return reply({ ok: true, info: '\u0420\u0430\u0431\u043e\u0442\u0430 \u043f\u0440\u043e\u0441\u0442\u043e: \u0442\u0430\u0431\u043b\u0438\u0446\u0430 \u0437\u0430\u044f\u0432\u043e\u043a \u043f\u043e\u0434\u043a\u043b\u044e\u0447\u0435\u043d\u0430' }); }\n\nfunction reply(o) {\n  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);\n}\n";
  var KEY = '';
  var P = function () { return window.PANEL || {}; };
  function announce(text) { if (typeof P().announce === 'function') P().announce(text); }
  function say(msg, tone) {
    var s = $('#gs-status'); s.textContent = msg || ''; s.setAttribute('data-tone', tone || '');
    if (msg) announce(msg);
  }
  function fieldErr(msg) {
    var i = $('#gs-url'), b = $('#gs-url-err');
    if (msg) { i.setAttribute('aria-invalid', 'true'); b.textContent = 'Ошибка: ' + msg; }
    else { i.removeAttribute('aria-invalid'); b.textContent = ''; }
  }
  function setBusy(btn, on) { if (on) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled'); }
  function busy(btn) { return btn.getAttribute('aria-disabled') === 'true'; }

  function api(payload, ms) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms || 25000);
    return fetch(API, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ action: 'gsheet' }, payload || {})),
      credentials: 'same-origin', signal: ctrl.signal
    }).then(function (res) {
      var isJson = (res.headers.get('content-type') || '').indexOf('application/json') !== -1;
      if (!isJson) return { status: res.status, ok: false, data: {}, notApi: true };
      return res.json().catch(function () { return {}; }).then(function (d) { return { status: res.status, ok: res.ok && !!d.ok, data: d }; });
    }).finally(function () { clearTimeout(timer); });
  }
  function lost(res) {
    if (!res || res.status !== 401) return false;
    if (typeof P().lock === 'function') P().lock('сессия истекла — войдите заново, всё на месте.'); else location.reload();
    return true;
  }

  var state = { url: '', locked: false };
  function render() {
    var on = !!state.url;
    $('#gs-state').textContent = on
      ? 'Таблица подключена: заявки уходят в неё новой строкой.' + (state.locked ? ' Адрес задан разработчиком в api.php.' : '')
      : 'Таблица не подключена — заявки видно здесь, в списке, и в Telegram-боте, если он подключён.';
    $('#gs-test').hidden = !on;
    $('#gs-off').hidden = !on || state.locked;
    $('#gs-connect').textContent = on ? 'Подключить другую таблицу' : 'Подключить';
    if (on && !$('#gs-url').value) $('#gs-url').value = state.url;
  }
  function offline(msg) {
    $('#gs-state').textContent = msg;
    ['#gs-connect', '#gs-copy'].forEach(function (s) { setBusy($(s), true); });
  }

  function load() {
    return api(null, 15000).then(function (res) {
      if (res.notApi) { offline('На превью сервера нет — таблица подключается на боевом сайте, в этой же панели.'); return; }
      if (lost(res)) return;
      if (!res.ok) { offline((res.data && res.data.error) || 'Сервер не ответил. Обновите страницу.'); return; }
      KEY = res.data.key || '';
      state.url = res.data.url || ''; state.locked = !!res.data.locked;
      ['#gs-connect', '#gs-copy'].forEach(function (s) { setBusy($(s), false); });
      if (res.data.curl === false) offline('На этом хостинге отключён cURL — таблицу подключить нельзя. Заявки всё равно сохраняются в списке.');
      else render();
    }).catch(function () { offline('Сервер не ответил. Обновите страницу.'); });
  }

  /* Код скрипта: в буфер, а если браузер не дал — показываем поле, откуда скопировать руками. */
  $('#gs-copy').addEventListener('click', function () {
    var btn = this;
    if (busy(btn) || !KEY) { say('Код появится после входа в панель на боевом сайте.', 'info'); return; }
    var code = TEMPLATE.replace(/const KEY = '[^']*';/, "const KEY = '" + KEY + "';");
    var manual = function () {
      $('#gs-code').value = code; $('#gs-code-wrap').hidden = false;
      $('#gs-code').focus(); $('#gs-code').select();
      say('Не получилось скопировать автоматически. Код выделен в поле — нажмите Ctrl+C (на Mac — Cmd+C).', 'info');
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(code).then(function () {
        say('Код скопирован. Вставьте его в редактор Apps Script вместо всего, что там было.', 'ok');
      }, manual);
    } else manual();
  });

  $('#gs-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('#gs-connect');
    /* на превью без PHP кнопка выключена — объясняем почему, а не молчим */
    if (busy(btn)) { if (!KEY) say($('#gs-state').textContent, 'info'); return; }
    var u = $('#gs-url').value.trim();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(u)) {
      fieldErr('нужна ссылка вида https://script.google.com/macros/s/…/exec — её показывает Google после нового развертывания.');
      $('#gs-url').focus(); say(''); announce($('#gs-url-err').textContent);
      return;
    }
    fieldErr(''); setBusy(btn, true);
    say('Отправляем проверочную строку в таблицу…', 'info');
    api({ url: u }, 30000).then(function (res) {
      if (lost(res)) return;
      if (!res.ok) {
        var m = (res.data && res.data.error) || 'Сервер не ответил. Попробуйте ещё раз.';
        if (res.data && res.data.field === 'url') { fieldErr(m); $('#gs-url').focus(); say(''); announce($('#gs-url-err').textContent); } else say(m, 'bad');
        return;
      }
      state.url = res.data.url || u; state.locked = !!res.data.locked;
      render();
      say('Готово: таблица подключена, в ней появилась проверочная строка. Теперь каждая заявка будет падать туда.', 'ok');
    }).catch(function () { say('Сервер не ответил. Попробуйте ещё раз.', 'bad'); })
      .then(function () { setBusy(btn, false); });
  });

  $('#gs-test').addEventListener('click', function () {
    var btn = this; if (busy(btn)) return; setBusy(btn, true);
    say('Отправляем проверочную строку…', 'info');
    api({ test: true }, 30000).then(function (res) {
      if (lost(res)) return;
      say(res.ok ? 'Строка ушла — проверьте таблицу.' : ((res.data && res.data.error) || 'Таблица не ответила.'), res.ok ? 'ok' : 'bad');
    }).catch(function () { say('Сервер не ответил.', 'bad'); }).then(function () { setBusy(btn, false); });
  });

  $('#gs-off').addEventListener('click', function () {
    var btn = this; if (busy(btn)) return; setBusy(btn, true);
    api({ url: '' }).then(function (res) {
      if (lost(res)) return;
      if (!res.ok) { say((res.data && res.data.error) || 'Не получилось отключить.', 'bad'); return; }
      state.url = ''; $('#gs-url').value = ''; render();
      $('#gs-url').focus();
      say('Таблица отключена: новые заявки туда больше не уходят. Сама таблица и строки в ней остались.', 'ok');
    }).catch(function () { say('Сервер не ответил.', 'bad'); }).then(function () { setBusy(btn, false); });
  });

  if (document.getElementById('gate')) document.addEventListener('panel:unlocked', load);
  else load();
})();
