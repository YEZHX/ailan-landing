/* Переключение языка, режимы доступности и мобильное меню. Без библиотек. */
(function () {
  "use strict";

  var root = document.documentElement;
  var dict = window.AILAN_I18N || {};
  var LANGS = ["kk", "ru", "en"];
  var KINDS = { text: "data-i18n", alt: "data-i18n-alt", title: "data-i18n-title", content: "data-i18n-content",
                src: "data-i18n-src" };
  var ru = { text: {}, alt: {}, title: {}, content: {}, src: {} };

  function each(selector, fn) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), fn);
  }

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) {
      return null;
    }
  }

  // Русский — исходный текст страницы: запоминаем его, чтобы возвращаться без перезагрузки.
  each("[data-i18n]", function (el) { ru.text[el.getAttribute(KINDS.text)] = el.textContent; });
  each("[data-i18n-alt]", function (el) { ru.alt[el.getAttribute(KINDS.alt)] = el.getAttribute("alt"); });
  each("[data-i18n-title]", function (el) { ru.title[el.getAttribute(KINDS.title)] = el.getAttribute("title"); });
  each("[data-i18n-content]", function (el) { ru.content[el.getAttribute(KINDS.content)] = el.getAttribute("content"); });
  // Снимки программы: у казахской страницы свои, английской программы нет — там русские.
  each("[data-i18n-src]", function (el) { ru.src[el.getAttribute(KINDS.src)] = el.getAttribute("src"); });

  function translate(lang, kind, key) {
    var own = lang !== "ru" && dict[lang] ? dict[lang][key] : undefined;
    if (own !== undefined) return own;
    // Для alt и title ключ может совпадать с текстовым (имя в карточке и подпись фото).
    return ru[kind][key] !== undefined ? ru[kind][key] : ru.text[key];
  }

  function setLang(lang) {
    if (LANGS.indexOf(lang) < 0) lang = "ru";
    each("[data-i18n]", function (el) { el.textContent = translate(lang, "text", el.getAttribute(KINDS.text)); });
    each("[data-i18n-alt]", function (el) { el.setAttribute("alt", translate(lang, "alt", el.getAttribute(KINDS.alt))); });
    each("[data-i18n-title]", function (el) {
      var v = translate(lang, "title", el.getAttribute(KINDS.title));
      el.setAttribute("title", v);
      el.setAttribute("aria-label", v);
    });
    each("[data-i18n-content]", function (el) { el.setAttribute("content", translate(lang, "content", el.getAttribute(KINDS.content))); });
    each("[data-i18n-src]", function (el) { el.setAttribute("src", translate(lang, "src", el.getAttribute(KINDS.src))); });
    each("[data-lang]", function (btn) { btn.setAttribute("aria-pressed", String(btn.getAttribute("data-lang") === lang)); });
    root.setAttribute("lang", lang);
    store("ailan.lang", lang);
    if (window.history && history.replaceState) {
      var url = new URL(window.location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(null, "", url);
    }
  }

  function initialLang() {
    var fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (LANGS.indexOf(fromUrl) >= 0) return fromUrl;
    var saved = store("ailan.lang");
    if (LANGS.indexOf(saved) >= 0) return saved;
    var prefs = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < prefs.length; i++) {
      var code = String(prefs[i]).toLowerCase();
      if (code.indexOf("kk") === 0 || code.indexOf("kz") === 0) return "kk";
      if (code.indexOf("ru") === 0) return "ru";
      if (code.indexOf("en") === 0) return "en";
    }
    return "ru";
  }

  each("[data-lang]", function (btn) {
    btn.addEventListener("click", function () { setLang(btn.getAttribute("data-lang")); });
  });

  // Режимы доступности: класс на <html> ставится ещё в <head>, здесь только кнопки.
  function bindToggle(id, cls, key) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(root.classList.contains(cls)));
    btn.addEventListener("click", function () {
      var on = root.classList.toggle(cls);
      btn.setAttribute("aria-pressed", String(on));
      store(key, on ? "1" : "0");
    });
  }
  bindToggle("toggle-large", "a11y-large", "ailan.large");
  bindToggle("toggle-contrast", "a11y-contrast", "ailan.contrast");

  // Мобильное меню
  var nav = document.getElementById("nav");
  var menuBtn = document.getElementById("menu-btn");
  function closeMenu() {
    nav.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
  if (nav && menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    each("#nav a", function (a) { a.addEventListener("click", closeMenu); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
  }

  setLang(initialLang());
})();

/* Анкета: свои кнопки на трёх языках, ответы — в Google-форму команды. Ответ формы непрозрачный (no-cors),
   поэтому «отправлено» = запрос ушёл без сетевой ошибки. Контакт уходит только с отмеченным согласием. */
(function () {
  "use strict";

  var form = document.getElementById("survey-form");
  if (!form) return;
  var URL_ = "https://docs.google.com/forms/d/e/1FAIpQLSd-sdmt8T6E2hCESi-fS8pDYK5tGCSyXEqsb0CZs5_23b5sHA/formResponse";
  var CONTACT = "entry.686004723";
  var SERVICE = "entry.2143185562";
  var done = document.getElementById("survey-done");
  var other = document.getElementById("q6-other");
  var send = form.querySelector("button[type=submit]");

  function flag(value) {
    try {
      if (value === undefined) return localStorage.getItem("ailan.survey");
      localStorage.setItem("ailan.survey", value);
    } catch (e) {
      return null;
    }
  }

  function show(name) {
    Array.prototype.forEach.call(form.querySelectorAll("[data-msg]"), function (p) {
      p.hidden = p.getAttribute("data-msg") !== name;
    });
  }

  function finished(on) {
    form.hidden = on;
    done.hidden = !on;
  }

  function syncOther() {
    var picked = form.querySelector("input[name=q6]:checked");
    other.hidden = !(picked && picked.value === "Другое");
  }

  function source() {
    var params = new URLSearchParams(window.location.search);
    var parts = [document.documentElement.lang];
    ["utm_source", "utm_medium", "utm_campaign"].forEach(function (k) {
      if (params.get(k)) parts.push(k + "=" + params.get(k));
    });
    try {
      var ref = document.referrer && new URL(document.referrer).hostname;
      if (ref && ref !== window.location.hostname) parts.push("ref=" + ref);
    } catch (e) { /* пустой или странный referrer — без него */ }
    return parts.join(" | ");
  }

  form.addEventListener("change", function (e) {
    if (e.target.name === "q6") syncOther();
    var fs = e.target.closest("fieldset");
    if (fs) fs.removeAttribute("aria-invalid");
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (form.elements.website.value) return;          // заполнил бот
    var data = new URLSearchParams();
    var missing = [];
    Array.prototype.forEach.call(form.querySelectorAll("fieldset[data-entry]"), function (fs) {
      var values = Array.prototype.map.call(fs.querySelectorAll("input:checked"), function (i) { return i.value; });
      var text = fs.querySelector("textarea");
      if (text) values = text.value.trim() ? [text.value.trim()] : [];
      var where = fs.querySelector("input[name=q6other]");
      if (where && where.value.trim() && values[0] === "Другое") values = ["Другое: " + where.value.trim()];
      if (fs.hasAttribute("data-required") && !values.length) missing.push(fs);
      if (values.length) data.append("entry." + fs.getAttribute("data-entry"), values.join("; "));
    });
    if (missing.length) {
      missing.forEach(function (fs) { fs.setAttribute("aria-invalid", "true"); });
      show("required");
      missing[0].querySelector("input").focus();
      return;
    }
    var contact = form.elements.contact.value.trim();
    if (contact && !form.elements.consent.checked) {
      show("consent");
      form.elements.consent.focus();
      return;
    }
    if (contact) data.append(CONTACT, contact);
    data.append(SERVICE, source());
    show("sending");
    send.disabled = true;
    fetch(URL_, { method: "POST", mode: "no-cors", body: data })
      .then(function () {
        flag("1");
        show(null);
        finished(true);
        done.focus();
      })
      .catch(function () { show("network"); })
      .then(function () { send.disabled = false; });
  });

  document.getElementById("survey-again").addEventListener("click", function () {
    form.reset();
    syncOther();
    finished(false);
    form.querySelector("input").focus();
  });

  if (flag() === "1") finished(true);
})();

/* Сцены «сказал — сделано»: карточка начинает играть, когда видна на экране, и каждые 9 с меняет человека.
   При «уменьшить движение» — первая сцена целиком, без смены. */
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  Array.prototype.forEach.call(document.querySelectorAll("[data-scene]"), function (scene) {
    var scripts = scene.querySelectorAll(".scene__script");
    var pager = scene.querySelectorAll(".scene__pager i");
    var current = 0;

    function show(k) {
      Array.prototype.forEach.call(scripts, function (s, i) {
        s.hidden = i !== k;
        s.classList.remove("is-playing");
        if (i === k) {
          void s.offsetWidth;                         // перезапуск анимации у той же сцены
          s.classList.add("is-playing");
        }
      });
      Array.prototype.forEach.call(pager, function (d, i) { d.classList.toggle("is-on", i === k); });
    }

    function start() {
      show(0);
      if (scripts.length < 2) return;
      window.setInterval(function () {
        current = (current + 1) % scripts.length;
        show(current);
      }, 9000);
    }

    if (reduce) return;
    if (!("IntersectionObserver" in window)) return start();
    var seen = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        seen.disconnect();
        start();
      }
    }, { threshold: 0.35 });
    seen.observe(scene);
  });
})();
