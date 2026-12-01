/* Πρότυπο Site: κοινό app.js (vanilla, χωρίς εξαρτήσεις). Τα κείμενα έρχονται από window.PS. */
(function () {
  "use strict";
  var PS = window.PS || {};
  var T = PS.ui || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var finePointer = matchMedia("(hover:hover) and (pointer:fine)").matches;
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var noMotion = function () { return root.classList.contains("no-motion"); };

  /* ---------- Μενού κινητού ---------- */
  var header = $(".ps-header"), burger = $(".ps-burger");
  if (burger && header) {
    burger.addEventListener("click", function () {
      var open = header.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? T.menuClose : T.menuOpen);
    });
    $$(".ps-nav a", header).forEach(function (a) { a.addEventListener("click", function () { header.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { header.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); } });
  }

  /* ---------- Φόντο σελίδας: slideshow (βίντεο + φωτογραφίες) πίσω από όλες τις ενότητες ---------- */
  var bgCtl = (function () {
    var wrap = $(".ps-pagebg"); if (!wrap) return null;
    var sl = $$(".ps-pagebg__slide", wrap), v = $("video", wrap), i = 0, t = null, paused = false;
    var isVid = function () { return v && sl[i] && sl[i].contains(v); };
    var playing = function () { return !paused && !noMotion() && !document.hidden; };
    var playVid = function () { if (!v) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    var delay = function () { return isVid() && isFinite(v.duration) && v.duration > 0 ? Math.max(6000, Math.round((v.duration - v.currentTime) * 1000) + 300) : 7000; };
    var schedule = function () { if (t) { clearTimeout(t); t = null; } if (playing() && sl.length > 1) t = setTimeout(function () { show(i + 1); schedule(); }, delay()); };
    var show = function (n) {
      sl[i].classList.remove("is-active"); i = (n + sl.length) % sl.length; sl[i].classList.add("is-active");
      if (isVid()) { try { v.currentTime = 0; } catch (e) {} if (playing()) playVid(); }
      else if (v) setTimeout(function () { if (!isVid()) v.pause(); }, 2000);
    };
    var sync = function () { if (v) { if (playing() && isVid()) playVid(); else v.pause(); } schedule(); };
    if (v && !isFinite(v.duration)) v.addEventListener("loadedmetadata", schedule, { once: true });
    document.addEventListener("visibilitychange", sync);
    sync();
    return { setUser: function (p) { paused = p; sync(); }, sync: sync };
  })();

  /* ---------- Hero slideshow ---------- */
  var hero = $(".ps-hero");
  if (hero) {
    var slides = $$(".ps-hero__slide", hero), dots = $$(".ps-dot", hero), pauseBtn = $(".ps-pause", hero), vid = $("video", hero);
    var idx = 0, timer = null, userPaused = false;
    var show = function (n) {
      slides[idx].classList.remove("is-active"); dots[idx] && dots[idx].removeAttribute("aria-current");
      idx = (n + slides.length) % slides.length;
      slides[idx].classList.add("is-active"); dots[idx] && dots[idx].setAttribute("aria-current", "true");
    };
    var stop = function () { if (timer) { clearTimeout(timer); timer = null; } };
    var delayFor = function () {
      var s = slides[idx];
      if (vid && s && s.contains(vid) && isFinite(vid.duration) && vid.duration > 0) return Math.max(6000, Math.round((vid.duration - vid.currentTime) * 1000) + 300);
      return 6000;
    };
    var tick = function () { show(idx + 1); if (vid && slides[idx].contains(vid)) { try { vid.currentTime = 0; } catch (e) {} } timer = setTimeout(tick, delayFor()); };
    var start = function () { stop(); if (!userPaused && !noMotion()) timer = setTimeout(tick, delayFor()); };
    var setPaused = function (p) {
      userPaused = p;
      if (pauseBtn) { pauseBtn.textContent = p ? "▶" : "❚❚"; pauseBtn.setAttribute("aria-label", p ? T.play : T.pause); pauseBtn.setAttribute("aria-pressed", String(p)); }
      if (bgCtl) bgCtl.setUser(p);
      if (vid) { if (p) vid.pause(); else if (!noMotion()) { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); } }
      start();
    };
    dots.forEach(function (d, n) { d.addEventListener("click", function () { show(n); start(); }); });
    if (pauseBtn) pauseBtn.addEventListener("click", function () { setPaused(!userPaused); });
    hero.addEventListener("focusin", stop); hero.addEventListener("focusout", start);
    if (finePointer) {
      hero.addEventListener("mousemove", function (e) {
        if (noMotion()) return;
        var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        hero.style.setProperty("--px", (-x * 22).toFixed(1) + "px"); hero.style.setProperty("--py", (-y * 14).toFixed(1) + "px");
      });
    }
    if (vid && !isFinite(vid.duration)) vid.addEventListener("loadedmetadata", start, { once: true });
    start();
    if (noMotion() && vid) vid.pause();
  }

  /* ---------- Εμφάνιση με scroll + μετρητές ---------- */
  var countUp = function (el) {
    var target = parseFloat(el.getAttribute("data-count")), suffix = el.getAttribute("data-suffix") || "", sep = el.getAttribute("data-sep") || "";
    if (isNaN(target)) return;
    if (noMotion()) { el.textContent = fmt(target) + suffix; return; }
    var t0 = null, dur = 1400;
    function fmt(v) { v = Math.round(v); return sep ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(v); }
    function step(ts) { if (!t0) t0 = ts; var p = Math.min((ts - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(target * e) + suffix; if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        x.target.classList.add("is-in");
        $$("[data-count]", x.target).concat(x.target.hasAttribute("data-count") ? [x.target] : []).forEach(countUp);
        io.unobserve(x.target);
      });
    }, { threshold: .15 });
    $$(".ps-reveal").forEach(function (el) { io.observe(el); });
  } else { $$(".ps-reveal").forEach(function (el) { el.classList.add("is-in"); }); $$("[data-count]").forEach(countUp); }

  /* ---------- 3D κλίση καρτών (μόνο ποντίκι) ---------- */
  if (finePointer) {
    $$(".ps-tilt").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        if (noMotion()) return;
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.transform = "perspective(800px) rotateY(" + ((x - .5) * 10).toFixed(2) + "deg) rotateX(" + ((.5 - y) * 10).toFixed(2) + "deg) translateZ(0)";
        c.style.setProperty("--mx", (x * 100) + "%"); c.style.setProperty("--my", (y * 100) + "%"); c.classList.add("is-tilting");
      });
      c.addEventListener("pointerleave", function () { c.style.transform = ""; c.classList.remove("is-tilting"); });
    });
  }

  /* ---------- 3D νόμισμα: σύρσιμο ---------- */
  var coin = $(".ps-coin");
  if (coin) {
    var drag = false, sx = 0, rot = 0, base = 0;
    coin.addEventListener("pointerdown", function (e) {
      drag = true; sx = e.clientX; var m = getComputedStyle(coin).transform, a = 0;
      if (m && m !== "none") { var v = m.match(/matrix3d?\(([^)]+)\)/); if (v) { var n = v[1].split(",").map(parseFloat); a = Math.atan2(n.length > 6 ? n[8] : 0, n.length > 6 ? n[10] : n[0]) * 180 / Math.PI; } }
      base = a; coin.classList.add("is-drag"); coin.style.transform = "rotateY(" + base + "deg)"; coin.setPointerCapture(e.pointerId);
    });
    coin.addEventListener("pointermove", function (e) { if (!drag) return; rot = base + (e.clientX - sx) * .8; coin.style.transform = "rotateY(" + rot + "deg)"; });
    var end = function () { if (!drag) return; drag = false; coin.classList.remove("is-drag"); coin.style.transform = ""; };
    coin.addEventListener("pointerup", end); coin.addEventListener("pointercancel", end);
  }

  /* ---------- Lightbox (gallery + προϊόντα) ---------- */
  var lb = $(".ps-lightbox"), lbList = [], lbI = 0;
  if (lb) {
    var lbImg = $("img", lb), lbCap = $(".ps-lightbox__cap", lb);
    var lbShow = function (i) {
      lbI = (i + lbList.length) % lbList.length; var it = lbList[lbI];
      lbImg.src = it.src; lbImg.alt = it.alt || ""; lbCap.textContent = it.alt || "";
      $(".lb-prev", lb).hidden = $(".lb-next", lb).hidden = lbList.length < 2;
    };
    var lbOpen = function (list, i) { lbList = list; lbShow(i); if (!lb.open) { if (lb.showModal) lb.showModal(); else lb.setAttribute("open", ""); } };
    window.PSLightbox = lbOpen;
    $(".lb-close", lb).addEventListener("click", function () { lb.close(); });
    $(".lb-prev", lb).addEventListener("click", function () { lbShow(lbI - 1); });
    $(".lb-next", lb).addEventListener("click", function () { lbShow(lbI + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") lbShow(lbI - 1); if (e.key === "ArrowRight") lbShow(lbI + 1); });
    var tx = null;
    lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) { if (tx === null) return; var d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) lbShow(lbI + (d < 0 ? 1 : -1)); tx = null; });
    var g = $$("[data-lb-group='gallery'] .ps-gallery__item");
    var gList = g.map(function (b) { return { src: b.getAttribute("data-full"), alt: $("img", b).alt }; });
    g.forEach(function (b, i) { b.addEventListener("click", function () { lbOpen(gList, i); }); });
  }

  /* ---------- Κατάλογος προϊόντων ---------- */
  $$(".ps-cat").forEach(function (cat) {
    var main = $(".ps-cat__main", cat), btns = $$(".ps-cat__thumbs button", cat);
    var list = btns.map(function (b) { return { src: b.getAttribute("data-full"), alt: $("img", b).alt, thumb: b.getAttribute("data-mid") }; });
    var cur = 0;
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () {
        cur = i; main.src = b.getAttribute("data-full"); main.alt = $("img", b).alt;
        btns.forEach(function (x) { x.removeAttribute("aria-current"); }); b.setAttribute("aria-current", "true");
      });
    });
    var mb = $(".ps-cat__main-btn", cat);
    if (mb) mb.addEventListener("click", function () { if (window.PSLightbox) window.PSLightbox(list, cur); });
  });
  var cats = $$(".ps-cat"), navLinks = $$(".ps-catnav a");
  var selectCat = function (id, push) {
    var found = false;
    cats.forEach(function (c) { var on = c.id === id; c.hidden = !on; if (on) found = true; });
    if (!found) return false;
    navLinks.forEach(function (a) { if (a.getAttribute("data-target") === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    if (push && history.replaceState) history.replaceState(null, "", "#" + id);
    return true;
  };
  navLinks.forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault(); selectCat(a.getAttribute("data-target"), true);
      if (window.matchMedia("(max-width:900px)").matches) { var t = document.getElementById(a.getAttribute("data-target")); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
  });
  $$(".ps-copylink").forEach(function (btn) {
    var label = $("span", btn), tm = null;
    btn.addEventListener("click", function () {
      var id = btn.closest(".ps-cat").id, url = location.origin + location.pathname + "#" + id;
      var done = function () { label.textContent = btn.getAttribute("data-copied"); btn.classList.add("is-done"); clearTimeout(tm); tm = setTimeout(function () { label.textContent = btn.getAttribute("data-label"); btn.classList.remove("is-done"); }, 2200); };
      var fallback = function () { var ta = document.createElement("textarea"); ta.value = url; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta); done(); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
    });
    btn.setAttribute("aria-live", "polite");
  });
  $$(".ps-variants details").forEach(function (d) {
    d.addEventListener("toggle", function () { if (d.open) $$("details", d.parentNode).forEach(function (o) { if (o !== d) o.open = false; }); });
  });
  var chips = $$(".ps-chip[data-group]");
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      var g = c.getAttribute("data-group"), n = 0, first = null, curVisible = false;
      chips.forEach(function (x) { x.setAttribute("aria-pressed", String(x === c)); });
      $$(".ps-catnav li").forEach(function (li) {
        var show = g === "all" || li.getAttribute("data-group") === g; li.hidden = !show;
        if (show) { n++; var a = $("a", li); if (!first) first = a.getAttribute("data-target"); if (a.getAttribute("aria-current") === "true") curVisible = true; }
      });
      if (!curVisible && first) selectCat(first, true);
      var cnt = $(".ps-count"); if (cnt) cnt.textContent = n + " " + T.categories;
    });
  });
  if (cats.length) { if (!(location.hash && selectCat(decodeURIComponent(location.hash.slice(1)), false))) selectCat(cats[0].id, false); }
  window.addEventListener("hashchange", function () { if (cats.length && location.hash) selectCat(decodeURIComponent(location.hash.slice(1)), false); });

  /* ---------- Cookies + χάρτης ---------- */
  var cbox = $(".ps-cookies");
  var consent = store.get("ps-consent");
  var loadMap = function () {
    var m = $(".ps-map[data-src]"); if (!m || m.querySelector("iframe")) return;
    var f = document.createElement("iframe");
    f.src = m.getAttribute("data-src"); f.loading = "lazy"; f.referrerPolicy = "no-referrer-when-downgrade"; f.title = m.getAttribute("data-title") || T.mapTitle;
    m.innerHTML = ""; m.appendChild(f);
  };
  var saveConsent = function (third) { store.set("ps-consent", { necessary: true, third: !!third, ts: Date.now() }); consent = store.get("ps-consent"); if (cbox) cbox.classList.remove("is-open"); if (third) loadMap(); };
  if (cbox) {
    var chk = $("input[name=third]", cbox);
    var openCookies = function () { if (chk) chk.checked = !!(consent && consent.third); cbox.classList.add("is-open"); var f = $("button", cbox); f && f.focus(); };
    if (!consent) cbox.classList.add("is-open");
    $("[data-cookie=necessary]", cbox).addEventListener("click", function () { saveConsent(false); });
    $("[data-cookie=save]", cbox).addEventListener("click", function () { saveConsent(chk && chk.checked); });
    $("[data-cookie=all]", cbox).addEventListener("click", function () { saveConsent(true); });
    $$("[data-cookie-open]").forEach(function (b) { b.addEventListener("click", openCookies); });
  }
  if (consent && consent.third) loadMap();
  var showMap = $("[data-map-show]");
  if (showMap) showMap.addEventListener("click", function () { saveConsent(true); });

  /* ---------- Φόρμα επικοινωνίας ---------- */
  var form = $(".ps-form");
  if (form) {
    var msg = $(".ps-form__msg", form), fb = $(".ps-fallback", form), btn = $("button[type=submit]", form);
    var buildFallback = function (d) {
      var text = (T.fbIntro || "") + "\n" + d.name + " — " + d.contact + "\n" + d.message;
      var links = [];
      if (PS.contact) {
        links.push('<a class="ps-btn ps-btn--secondary" href="mailto:' + PS.contact.email + "?subject=" + encodeURIComponent(PS.contact.subject) + "&body=" + encodeURIComponent(text) + '">' + T.viaEmail + "</a>");
        if (PS.contact.phoneDigits) links.push('<a class="ps-btn ps-btn--secondary" href="viber://chat?number=' + encodeURIComponent(PS.contact.phoneIntl) + "&draft=" + encodeURIComponent(text) + '">' + T.viaViber + "</a>");
        if (PS.contact.phoneDigits) links.push('<a class="ps-btn ps-btn--secondary" href="https://wa.me/' + PS.contact.phoneDigits + "?text=" + encodeURIComponent(text) + '" rel="noopener">' + T.viaWhatsapp + "</a>");
      }
      fb.innerHTML = links.join(""); fb.classList.add("is-on");
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = { name: form.name.value.trim(), contact: form.contact.value.trim(), message: form.message.value.trim(), website: form.website.value, lang: PS.lang };
      msg.className = "ps-form__msg"; fb.classList.remove("is-on");
      if (!d.name || !d.contact || !d.message || !form.consent.checked) { msg.textContent = T.formReq; msg.classList.add("err"); return; }
      if (d.website) return;
      buildFallback(d);
      msg.textContent = T.formMailto || ""; msg.classList.add("ok");
      var m = $(".ps-fallback a", form); if (m) window.location.href = m.href;
    });
  }

  /* ---------- Ανθρωπάκι προσβασιμότητας ---------- */
  var KEY = "ps-a11y";
  var fab = $(".ps-a11y-fab"), panel = $(".ps-a11y-panel");
  var st = store.get(KEY) || {};
  var apply = function () {
    var c = root.classList;
    ["a11y-f1", "a11y-f2", "a11y-f3"].forEach(function (x) { c.remove(x); });
    if (st.font) c.add("a11y-f" + st.font);
    c.toggle("a11y-gray", !!st.gray); c.toggle("a11y-links", !!st.links); c.toggle("a11y-readable", !!st.readable);
    c.toggle("a11y-spacing", !!st.spacing); c.toggle("a11y-cursor", !!st.cursor); c.toggle("no-motion", !!st.motion);
    if (st.contrast) root.setAttribute("data-theme", "contrast"); else if (st.dark) root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
    $$(".ps-theme-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(!!st.dark)); });
    if (panel) {
      $$("[data-a11y]", panel).forEach(function (b) { var k = b.getAttribute("data-a11y"); if (k !== "reset") b.setAttribute("aria-pressed", String(!!st[k])); });
      $$("[data-font]", panel).forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-font") === (st.font || 0))); });
    }
    var v = $(".ps-hero video"); if (v) { if (st.motion) v.pause(); }
    if (bgCtl) bgCtl.sync();
  };
  if (fab && panel) {
    fab.addEventListener("click", function () { var o = panel.classList.toggle("is-open"); fab.setAttribute("aria-expanded", String(o)); });
    $(".x", panel).addEventListener("click", function () { panel.classList.remove("is-open"); fab.setAttribute("aria-expanded", "false"); fab.focus(); });
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { panel.classList.remove("is-open"); fab.setAttribute("aria-expanded", "false"); fab.focus(); } });
    $$("[data-a11y]", panel).forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-a11y");
        if (k === "reset") st = {}; else { st[k] = !st[k]; if (k === "dark" && st.dark) st.contrast = false; if (k === "contrast" && st.contrast) st.dark = false; }
        store.set(KEY, st); apply();
        if (k === "motion" && !st.motion) { var v = $(".ps-hero video"); if (v && v.play) v.play().catch(function () {}); }
      });
    });
    $$("[data-font]", panel).forEach(function (b) { b.addEventListener("click", function () { st.font = +b.getAttribute("data-font") || 0; store.set(KEY, st); apply(); }); });
  }
  $$(".ps-theme-btn").forEach(function (b) {
    b.addEventListener("click", function () { st.dark = !st.dark; if (st.dark) st.contrast = false; store.set(KEY, st); apply(); });
  });
  apply();
})();
