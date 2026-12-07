/* Документы сайта (политика, согласие, правила): подставляем реквизиты
   владельца из текстов сайта (панель → «Реквизиты и документы»).
   Пока поле пустое, в тексте остаётся заметная пометка «заполнить». */
(function () {
  'use strict';
  var S = typeof SITE !== 'undefined' ? SITE : {};
  function t(v) { return String(v == null ? '' : v).trim(); }
  Array.prototype.forEach.call(document.querySelectorAll('[data-op]'), function (n) {
    var k = n.getAttribute('data-op'), v = t(S[k]), row = n.closest('p');
    if (v) { n.textContent = v; n.classList.remove('op--empty'); if (row) row.hidden = false; }
    else if (k === 'opAddress' && row) row.hidden = true;   // адреса нет — строку не показываем
  });
  var mail = t(S.opEmail);
  Array.prototype.forEach.call(document.querySelectorAll('a[data-op-mail]'), function (a) {
    if (/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(mail)) a.href = 'mailto:' + mail; else a.removeAttribute('href');
  });
  var brand = t(S.brand);
  if (brand) Array.prototype.forEach.call(document.querySelectorAll('[data-s="brand"]'), function (n) { n.textContent = brand; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-host]'), function (n) {
    if (location.host && !/^(127\.|localhost)/.test(location.host)) n.textContent = location.host;
  });
})();
