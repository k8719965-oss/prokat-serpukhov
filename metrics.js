/* PROCAT.TECH — единый счётчик Яндекс.Метрики для всех страниц.
   Подключение: <script src="/metrics.js" defer></script> перед </head>.
   В index.html счётчик уже встроен — там этот файл НЕ подключать. */
(function () {
  "use strict";
  if (window.__procatMetrika) return;
  window.__procatMetrika = true;

  var COUNTER_ID = 113257365;
  var SRC = "https://mc.yandex.ru/metrika/tag.js";

  for (var j = 0; j < document.scripts.length; j++) {
    if (document.scripts[j].src === SRC) return;
  }

  (function (m, e, t, r, i, k, a) {
    m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
    m[i].l = 1 * new Date();
    k = e.createElement(t);
    a = e.getElementsByTagName(t)[0];
    k.async = 1;
    k.src = r;
    a.parentNode.insertBefore(k, a);
  })(window, document, "script", SRC, "ym");

  window.ym(COUNTER_ID, "init", {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    webvisor: true,
    ecommerce: "dataLayer"
  });

  /* Отмечаем ключевые действия посетителя параметрами визита:
     клик по телефону, переход в WhatsApp и отправка заявки. */
  function send(action, label) {
    try {
      if (typeof window.ym === "function") {
        window.ym(COUNTER_ID, "params", { action: action, label: label || "", page: location.pathname });
      }
    } catch (e) {}
  }

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.indexOf("tel:") === 0) send("phone_click", href);
    else if (href.indexOf("wa.me") !== -1 || href.indexOf("whatsapp") !== -1) send("whatsapp_click", href);
  }, true);

  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (f && f.id === "reqForm") send("request_submit", location.pathname);
  }, true);
})();
