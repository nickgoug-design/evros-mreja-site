#!/usr/bin/env node
// Στατικός generator του Πρότυπου Site. Τρέχει: node _build/build.mjs
//   SITE_URL=https://www.example.gr DEMO=0 node _build/build.mjs   → τελικό domain (index + κανονικό robots)
//   (χωρίς μεταβλητές: demo με noindex και Disallow: /)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ui } from "./ui.mjs";
import cfg from "./site.config.mjs";
import { photoAlt } from "./photos.mjs";
import { translations } from "./data/translations.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..");
const DEMO = process.env.DEMO !== "0";
const SITE_URL = (process.env.SITE_URL || cfg.demoUrl || cfg.finalUrl).replace(/\/$/, "");
const V = process.env.ASSET_V || Date.now().toString(36);
const sizes = JSON.parse(fs.readFileSync(path.join(here, "data/sizes.json"), "utf8"));
const tokens = JSON.parse(fs.readFileSync(path.join(here, "data/tokens.json"), "utf8"));
const L = cfg.langs;
const warn = (...a) => console.warn("⚠", ...a);

/* ---------------- helpers ---------------- */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const write = (rel, data) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const route = (page, lang) => (page === "home" ? `/${lang}/` : `/${lang}/${cfg.slugs[page][lang]}`);
const fileOf = (page, lang) => (page === "home" ? `${lang}/index.html` : `${lang}/${cfg.slugs[page][lang]}.html`);
const abs = (p) => SITE_URL + p;
const img = (stem, w) => `/photos/${stem}-${w}.webp`;
const dim = (stem, w) => sizes[`${stem}-${w}`] || [w, Math.round(w * 0.75)];
const alt = (stem, lang) => (photoAlt[stem] && photoAlt[stem][lang]) || "";
const tr = (lang) => translations[lang] || translations[cfg.langs.find((l) => translations[l])];
const hreflangOf = (l) => (cfg.hreflang && cfg.hreflang[l]) || l;

const icons = {
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-1 .4-1.7 1.8-1.7h1.6V3.8c-.3 0-1.3-.1-2.4-.1-2.5 0-4.1 1.5-4.1 4.2v2.6H7.7v3.3h2.7V22z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.3-3.2a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-1.9 3.7-1.9 4 0 4.7 2.6 4.7 6V21h-4v-5c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.700V21h-4z"/></svg>',
  phone: '<svg class="ps-topbar__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  mail: '<svg class="ps-topbar__icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  man: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM4 8.5l.4-1.4C9 8.400 15 8.400 19.600 7.100L20 8.500c-1.800.5-3.600.8-5.500 1V13l1.800 7.400-1.900.5L12.800 15h-1.600l-1.600 5.900-1.900-.5L9.500 13V9.500C7.600 9.300 5.800 9 4 8.500z"/></svg>',
};
const socialLabel = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", linkedin: "LinkedIn" };
const socialLinks = (cls) => cfg.social.map((s) => `<a href="${esc(s.href)}" target="_blank" rel="noopener noreferrer" aria-label="${socialLabel[s.type]}">${icons[s.type]}</a>`).join("");

/* ---------------- CSS (tokens → :root, 3 θέματα) ---------------- */
function buildCss() {
  const light = [], dark = [], contrast = [];
  const contrastOverride = { "surface-000": "#ffffff", "surface-100": "#ffffff", "surface-200": "#ffffff", navy: "#000000", "accent-ink": "#005a2e", overlay: "rgba(0,0,0,.72)", "on-brand": "#ffffff", success: "#005a2e", error: "#8a0000", sky: "#6ec1e4" };
  const resolve = (v, theme) => (typeof v === "string" && v.startsWith("{") ? `var(--${v.slice(1, -1)})` : v);
  for (const t of tokens.color.tokens) {
    const v = t.value;
    if (typeof v === "string") { light.push(`--${t.name}:${resolve(v)}`); continue; }
    light.push(`--${t.name}:${v.light}`);
    if (v.dark) dark.push(`--${t.name}:${v.dark}`);
    const c = v.contrast ?? contrastOverride[t.name];
    if (c) contrast.push(`--${t.name}:${c}`);
  }
  for (const k of ["spacing", "radius", "shadow", "layout"]) for (const t of tokens[k].tokens) {
    const val = typeof t.value === "object" ? t.value.light : t.value;
    light.push(`--${t.name}:${val}`);
    if (k === "shadow" && t.value.dark) dark.push(`--${t.name}:${t.value.dark}`);
  }
  light.push(`--font-display:${tokens.type.families.display}`, `--font-sans:${tokens.type.families.sans}`);
  const fonts = [["Commissioner", "commissioner", 600, 700], ["Inter", "inter", 400, 600]].map(([fam, f, a, b]) =>
    [["latin", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"],
     ["latin-ext", "U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1EFF,U+2020,U+20A0-20AB,U+20AD-20CF,U+2113,U+2C60-2C7F,U+A720-A7FF"],
     ["greek", "U+0370-03FF"], ["cyrillic", "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116"]]
      .filter(([s]) => fs.existsSync(path.join(ROOT, `assets/fonts/${f}-${s}.woff2`)))
      .map(([s, r]) => `@font-face{font-family:"${fam}";font-style:normal;font-weight:${a} ${b === 700 ? 800 : 700};font-display:swap;src:url(/assets/fonts/${f}-${s}.woff2?v=${V}) format("woff2");unicode-range:${r}}`).join("")).join("");
  const bundle = fs.readFileSync(path.join(here, "css/bundle.css"), "utf8").replace(/@import url\([^)]*\);?/g, "").replace(/@media \(prefers-reduced-motion:\s*reduce\)\{[^{}]*(\{[^{}]*\}[^{}]*)*\}/g, "");
  const site = fs.readFileSync(path.join(here, "css/site.css"), "utf8");
  return `${fonts}\n:root{${light.join(";")};color-scheme:light}\nhtml[data-theme="dark"]{${dark.join(";")};color-scheme:dark}\nhtml[data-theme="contrast"]{${contrast.join(";")}}\n${bundle}\n${site}`;
}

/* ---------------- head ---------------- */
const initScript = `try{var d=document.documentElement,s=JSON.parse(localStorage.getItem("ps-a11y")||"null")||{},c=d.classList;d.classList.add("js");if(s.font)c.add("a11y-f"+s.font);if(s.gray)c.add("a11y-gray");if(s.links)c.add("a11y-links");if(s.readable)c.add("a11y-readable");if(s.spacing)c.add("a11y-spacing");if(s.cursor)c.add("a11y-cursor");if(s.motion)c.add("no-motion");if(s.contrast)d.setAttribute("data-theme","contrast");else if(s.dark)d.setAttribute("data-theme","dark")}catch(e){document.documentElement.classList.add("js")}`;

function head({ lang, page, title, desc, noindex, jsonld = [], preload = "" }) {
  const u = ui[lang];
  const alts = page && page !== "404" ? L.map((l) => `<link rel="alternate" hreflang="${hreflangOf(l)}" href="${abs(route(page, l))}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${abs(route(page, cfg.defaultLang))}">` : "";
  const canonical = page && page !== "404" ? `<link rel="canonical" href="${abs(route(page, lang))}">` : "";
  const robots = DEMO || noindex ? `<meta name="robots" content="noindex,nofollow">` : "";
  if (title.length > 60) warn(`title >60 (${title.length}) [${lang}/${page}] ${title}`);
  if (page !== "404" && (desc.length < 140 || desc.length > 160)) warn(`description ${desc.length} χαρ. [${lang}/${page}]`);
  return `<!doctype html>
<html lang="${u.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${robots}
${canonical}
${alts}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(cfg.brand)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${abs("/og.jpg")}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:locale" content="${cfg.ogLocale[lang]}">
${page && page !== "404" ? `<meta property="og:url" content="${abs(route(page, lang))}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#08263b">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/inter-${lang === "bg" ? "cyrillic" : lang === "el" ? "greek" : "latin"}.woff2?v=${V}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-latin.woff2?v=${V}" as="font" type="font/woff2" crossorigin>
${preload}
<script>${initScript}</script>
<link rel="stylesheet" href="/assets/style.css?v=${V}">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
</head>`;
}

/* ---------------- κοινά τμήματα ---------------- */
function topbar(lang) {
  const u = ui[lang], c = cfg.contact;
  return `<a class="ps-skip" href="#main">${esc(u.skip)}</a>
<div class="ps-topbar"><div class="ps-container">
  <div class="ps-topbar__info">
    ${cfg.hours?.[lang] ? `<span class="ps-topbar__item"><svg class="ps-topbar__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 6.5v5.8l3.8 2.2"/></svg><span>${esc(cfg.hours[lang])}</span></span>` : ""}
    <span class="ps-topbar__item">${icons.phone}<span>${esc(u.phone)}&nbsp; <a href="tel:${c.phoneTel}">${esc(c.phone)}</a></span></span>
    <span class="ps-topbar__item ps-topbar__item--mail">${icons.mail}<span><a href="mailto:${c.email}">${esc(c.email)}</a></span></span>
  </div>
  <div class="ps-topbar__social" role="group" aria-label="${esc(u.social)}"><button type="button" class="ps-theme-btn" data-a11y="dark" aria-pressed="false" aria-label="${esc(u.themeDark)}" title="${esc(u.themeDark)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg></button>${socialLinks()}</div>
</div></div>`;
}

function header(lang, page) {
  const u = ui[lang], home = route("home", lang), onHome = page === "home";
  const anchor = (h) => (onHome ? h : home + h);
  const links = [
    ["home", home], ["about", anchor("#about")], ["products", route("products", lang)], ["gallery", anchor("#gallery")], ["vision", anchor("#vision")], ["contact", anchor("#contact")],
  ];
  const langLinks = L.map((l) => `<a href="${route(page === "404" || page === "privacy-x" ? "home" : page, l)}" hreflang="${hreflangOf(l)}" lang="${l}" ${l === lang ? 'aria-current="true"' : ""} title="${esc(ui[l].langName)}">${ui[l].langShort}</a>`).join("");
  return `<header class="ps-header"><div class="ps-container">
  <a class="ps-logo" href="${home}" aria-label="${esc(cfg.brand)} — ${esc(u.home)}"><img class="ps-logo__img" src="/assets/logo-200.webp?v=${V}" srcset="/assets/logo-200.webp?v=${V} 1x, /assets/logo-400.webp?v=${V} 2x" width="100" height="100" alt=""><span class="ps-logo__text">${esc(cfg.brand)}</span></a>
  <nav class="ps-nav" id="nav" aria-label="${esc(u.mainNav)}">${links.map(([k, h]) => `<a href="${h}"${(k === "home" && onHome) || (k === "products" && page === "products") ? ' aria-current="page"' : ""}>${esc(u.nav[k])}</a>`).join("")}</nav>
  <span class="ps-lang" role="group" aria-label="${esc(u.langSwitch)}">${langLinks}</span>
  <a class="ps-btn ps-btn--primary ps-header__cta" href="${anchor("#contact")}">${esc(tr(lang).nav.cta)}</a>
  <button class="ps-burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="${esc(u.menuOpen)}">${icons.menu}</button>
</div></header>`;
}

function footer(lang) {
  const u = ui[lang], c = cfg.contact, a = cfg.address;
  return `<footer class="ps-footer"><div class="ps-container">
  <div class="ps-footer__grid">
    <div>
      <a class="ps-logo" href="${route("home", lang)}"><img class="ps-logo__img" src="/assets/logo-200.webp?v=${V}" width="72" height="72" alt="" loading="lazy"><span class="ps-logo__text" style="display:inline">${esc(cfg.brand)}</span></a>
      <address style="margin-top:var(--space-3)">${esc(cfg.legal[lang])}<br>${esc(a.street[lang])}<br>${esc(a.region[lang])}, ${esc(a.country[lang])}</address>
    </div>
    <div><h4>${esc(u.footerPages)}</h4><ul>
      <li><a href="${route("home", lang)}">${esc(u.nav.home)}</a></li><li><a href="${route("products", lang)}">${esc(u.nav.products)}</a></li>
      <li><a href="${route("home", lang)}#gallery">${esc(u.nav.gallery)}</a></li><li><a href="${route("home", lang)}#contact">${esc(u.nav.contact)}</a></li>
      <li><a href="${route("privacy", lang)}">${esc(u.privacy)}</a></li><li><button type="button" class="link" data-cookie-open>${esc(u.cookieSettings)}</button></li></ul></div>
    <div><h4>${esc(u.footerContact)}</h4><ul><li><a href="tel:${c.phoneTel}">${esc(c.phone)}</a></li><li><a href="mailto:${c.email}">${esc(c.email)}</a></li></ul></div>
    <div><h4>${esc(u.footerFollow)}</h4><div class="ps-socials" style="margin-top:0">${socialLinks()}</div></div>
  </div>
  <div class="ps-footer__bottom"><span>© ${new Date().getFullYear()} ${esc(cfg.legal[lang])}${/\.$/.test(cfg.legal[lang]) ? "" : "."} ${esc(u.rights)}</span><span>${L.map((l) => `<a href="${route(pageOfFooter, l)}" hreflang="${hreflangOf(l)}" lang="${l}">${ui[l].langShort}</a>`).join(" · ")}</span></div>
</div></footer>`;
}
let pageOfFooter = "home";

function widgets(lang, extra = "") {
  const u = ui[lang];
  const panel = `<button class="ps-a11y-fab" type="button" aria-expanded="false" aria-controls="a11y-panel" aria-label="${esc(u.a11yOpen)}">${icons.man}</button>
<section class="ps-a11y-panel" id="a11y-panel" aria-label="${esc(u.a11yTitle)}"><header><h2>${esc(u.a11yTitle)}</h2><button class="x" type="button" aria-label="${esc(u.a11yClose)}">×</button></header>
<div class="ps-a11y-grid">
  <div class="ps-a11y-font"><span>${esc(u.a11yFont)}</span><span class="lv" role="group" aria-label="${esc(u.a11yFont)}">${[0, 1, 2, 3].map((n) => `<button type="button" data-font="${n}" aria-label="${esc(u.a11yFontLevel)} ${n + 1}">${["A", "A+", "A++", "A+++"][n]}</button>`).join("")}</span></div>
  <button type="button" data-a11y="dark" aria-pressed="false">${esc(u.a11yDark)}</button>
  <button type="button" data-a11y="contrast" aria-pressed="false">${esc(u.a11yContrast)}</button>
  <button type="button" data-a11y="gray" aria-pressed="false">${esc(u.a11yGray)}</button>
  <button type="button" data-a11y="links" aria-pressed="false">${esc(u.a11yLinks)}</button>
  <button type="button" data-a11y="readable" aria-pressed="false">${esc(u.a11yReadable)}</button>
  <button type="button" data-a11y="spacing" aria-pressed="false">${esc(u.a11ySpacing)}</button>
  <button type="button" data-a11y="cursor" aria-pressed="false">${esc(u.a11yCursor)}</button>
  <button type="button" data-a11y="motion" aria-pressed="false">${esc(u.a11yMotion)}</button>
  <button type="button" class="ps-a11y-reset" data-a11y="reset">${esc(u.a11yReset)}</button>
</div></section>`;
  const cookies = `<section class="ps-cookies" role="dialog" aria-modal="false" aria-labelledby="ck-t"><h2 id="ck-t">${esc(u.cookiesTitle)}</h2><p>${esc(u.cookiesText)} <a href="${route("privacy", lang)}#cookies">${esc(u.cookiesMore)}</a></p>
<fieldset><label><input type="checkbox" checked disabled> ${esc(u.cookiesNeed)}</label><label><input type="checkbox" name="third"> ${esc(u.cookiesThird)}</label></fieldset>
<div class="ps-cookies__btns"><button type="button" class="ps-btn ps-btn--secondary" data-cookie="necessary">${esc(u.cookiesNecessary)}</button><button type="button" class="ps-btn ps-btn--secondary" data-cookie="save">${esc(u.cookiesSave)}</button><button type="button" class="ps-btn ps-btn--primary" data-cookie="all">${esc(u.cookiesAll)}</button></div></section>`;
  const lightbox = `<dialog class="ps-lightbox" aria-label="${esc(u.galleryTitle)}"><div class="ps-lightbox__inner"><img alt=""><div class="ps-lightbox__cap"></div>
<button type="button" class="lb-close" aria-label="${esc(u.lbClose)}">×</button><button type="button" class="lb-prev" aria-label="${esc(u.lbPrev)}">‹</button><button type="button" class="lb-next" aria-label="${esc(u.lbNext)}">›</button></div></dialog>`;
  const PS = { lang, ui: { menuOpen: u.menuOpen, menuClose: u.menuClose, pause: u.pause, play: u.play, categories: u.categories, mapTitle: u.mapTitle, formReq: u.formReq, formSending: u.formSending, formOk: u.formOk, formErr: u.formErr, viaEmail: u.viaEmail, viaViber: u.viaViber, viaWhatsapp: u.viaWhatsapp, fbIntro: cfg.fallbackIntro[lang] },
    contact: { email: cfg.contact.email, phoneIntl: cfg.contact.phoneIntl, phoneDigits: cfg.contact.phoneDigits, subject: cfg.fallbackSubject[lang] } };
  return `${lightbox}${panel}${cookies}<script>window.PS=${JSON.stringify(PS)}</script><script src="/assets/app.js?v=${V}" defer></script>`;
}

function pageBg() {
  const layers = cfg.slides.map((s, i) => {
    if (s.video) return `<div class="ps-pagebg__slide${i === 0 ? " is-active" : ""}"><video muted loop playsinline autoplay preload="metadata" poster="/media/hero-poster.webp?v=${V}" tabindex="-1">
<source src="/media/hero-mobile.mp4?v=${V}" type="video/mp4" media="(max-width:700px)"><source src="/media/hero.webm?v=${V}" type="video/webm"><source src="/media/hero.mp4?v=${V}" type="video/mp4"></video></div>`;
    return `<div class="ps-pagebg__slide${i === 0 ? " is-active" : ""}"><img src="${img(s.img, 600)}" srcset="${img(s.img, 600)} 600w, ${img(s.img, 1600)} 1600w" sizes="100vw" alt="" loading="lazy" decoding="async"></div>`;
  }).join("");
  return `<div class="ps-pagebg" aria-hidden="true">${layers}</div>`;
}

function page(lang, pg, { title, desc, jsonld, body, preload, noindex }) {
  pageOfFooter = pg === "404" ? "home" : pg;
  return `${head({ lang, page: pg, title, desc, jsonld, preload, noindex })}
<body>
${pageBg()}
${topbar(lang)}
${header(lang, pg)}
<main id="main" tabindex="-1">
${body}
</main>
${footer(lang)}
${widgets(lang)}
</body>
</html>
`;
}

/* ---------------- JSON-LD ---------------- */
function businessLd(lang) {
  const a = cfg.address, c = cfg.contact;
  const ld = {
    "@context": "https://schema.org", "@type": cfg.schemaType || "LocalBusiness", "@id": abs("/#business"),
    name: cfg.brand, legalName: cfg.legal[lang], url: abs(route("home", lang)), logo: abs("/assets/logo-400.webp"), image: abs("/og.jpg"),
    telephone: c.phoneIntl, email: c.email, foundingDate: String(cfg.founded), inLanguage: lang,
    description: cfg.meta.home[lang].desc,
    address: { "@type": "PostalAddress", streetAddress: a.street[lang], addressRegion: a.region[lang], addressCountry: a.country.code },
    hasMap: cfg.mapsUrl, sameAs: cfg.social.map((s) => s.href), areaServed: cfg.areaServed,
  };
  if (cfg.geo) ld.geo = { "@type": "GeoCoordinates", latitude: cfg.geo.lat, longitude: cfg.geo.lng };
  if (cfg.openingHours) ld.openingHoursSpecification = cfg.openingHours;
  if (a.postalCode) ld.address.postalCode = a.postalCode;
  return ld;
}
const breadcrumbLd = (lang, pg, name) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
  { "@type": "ListItem", position: 1, name: ui[lang].breadcrumbHome, item: abs(route("home", lang)) },
  { "@type": "ListItem", position: 2, name, item: abs(route(pg, lang)) }] });

/* ---------------- Αρχική ---------------- */
function homePage(lang) {
  const u = ui[lang], t = tr(lang), c = cfg.contact, a = cfg.address;
  const slides = cfg.slides.map((s, i) => {
    if (s.video) return `<div class="ps-hero__slide is-active" ${i ? 'aria-hidden="true"' : ""}><video class="ps-hero__media" autoplay muted loop playsinline preload="metadata" poster="/media/hero-poster.webp?v=${V}" width="1280" height="720" aria-hidden="true">
      <source src="/media/hero-mobile.mp4?v=${V}" type="video/mp4" media="(max-width:700px)"><source src="/media/hero.webm?v=${V}" type="video/webm"><source src="/media/hero.mp4?v=${V}" type="video/mp4"></video></div>`;
    const [w, h] = dim(s.img, 1600);
    return `<div class="ps-hero__slide" aria-hidden="true"><img class="ps-hero__media" src="${img(s.img, 1600)}" width="${w}" height="${h}" alt="${esc(alt(s.img, lang))}" loading="lazy" decoding="async"></div>`;
  }).join("");
  const dots = cfg.slides.map((_, i) => `<button class="ps-dot" type="button" ${i === 0 ? 'aria-current="true"' : ""} aria-label="${esc(u.slide)} ${i + 1}"></button>`).join("");
  const stat = (k) => `<div><strong>${esc(t.hero["stat" + k + "v"])}</strong><span>${esc(t.hero["stat" + k + "l"])}</span></div>`;
  const hero = `<section class="ps-hero" aria-roledescription="carousel" aria-label="${esc(u.heroLabel)}">
  ${slides}
  <div class="ps-hero__content"><div class="ps-container">
    <div class="ps-hero__coin"><div class="ps-coin-wrap"><div class="ps-coin" role="img" aria-label="${esc(cfg.brand)} — ${esc(u.coinBack)} ${cfg.founded}"><div class="ps-coin__face ps-coin__front"><img src="/assets/logo-200.webp?v=${V}" alt="" width="100" height="100"></div><div class="ps-coin__face ps-coin__back"><div>${esc(u.coinBack)}<b>${cfg.founded}</b></div></div></div><p class="ps-coin-hint">${esc(u.coinHint)}</p></div></div>
    <h1><span>${esc(t.hero.title1)}</span><span>${esc(t.hero.title2)}</span></h1>
    <p>${esc(t.hero.subtitle)}</p>
    <div class="ps-hero__actions"><a class="ps-btn ps-btn--primary" href="#about">${esc(t.hero.cta)}</a><a class="ps-btn ps-btn--on-media" href="${route("products", lang)}">${esc(u.heroCta2)}</a></div>
    <div class="ps-hero__stats">${stat(1)}${stat(2)}${stat(3)}</div>
  </div></div>
  <div class="ps-hero__controls"><button class="ps-pause" type="button" aria-label="${esc(u.pause)}" aria-pressed="false">❚❚</button>${dots}</div>
</section>`;

  const counters = [1, 2, 3, 4].map((n) => {
    const v = t.about["stat" + n + "v"], m = String(v).match(/^([\d.,]+)\s*(.*)$/);
    if (!m) return `<div class="ps-counter ps-reveal" style="--d:${n * .08}s"><strong>${esc(v)}</strong><span>${esc(t.about["stat" + n + "l"])}</span></div>`;
    const num = parseFloat(m[1].replace(/[.,]/g, "")), rest = m[2], sep = /[.,]\d{3}/.test(m[1]) ? m[1].match(/[.,]/)[0] : "";
    return `<div class="ps-counter ps-reveal" style="--d:${n * .08}s"><strong data-count="${num}" data-suffix="${esc(rest ? " " + rest : "")}" data-sep="${sep}">${esc(v)}</strong><span>${esc(t.about["stat" + n + "l"])}</span></div>`;
  }).join("");
  const about = `<section class="ps-section" id="about" aria-labelledby="about-h"><div class="ps-container">
  <div class="ps-about">
    <div class="ps-reveal"><p class="ps-eyebrow">${esc(u.aboutEyebrow)}</p><h2 class="ps-h2" id="about-h">${esc(t.about.titleA)} ${esc(t.about.titleB)}</h2><p class="ps-text">${esc(t.about.body)}</p>
      <div class="ps-actions"><a class="ps-btn ps-btn--primary" href="${route("products", lang)}">${esc(u.allProducts)}</a></div></div>
    <div class="ps-about__media ps-reveal" style="--d:.12s">
      <div class="ps-about__photo ps-tilt"><img src="${img("aboutPic", 600)}" width="${dim("aboutPic", 600)[0]}" height="${dim("aboutPic", 600)[1]}" alt="${esc(alt("aboutPic", lang))}" loading="lazy"></div>
    </div>
  </div>
  <div class="ps-counters">${counters}</div>
</div></section>`;

  const cats = cfg.productsData[lang];
  const ticker = `<div class="ps-ticker" aria-hidden="true"><div class="ps-ticker__track">${[...cats, ...cats].map((x) => `<span>${esc(x.title)}</span>`).join("")}</div></div>`;
  const cards = cfg.homeCards.map((cd, i) => {
    const cat = cats.find((x) => x.code === cd.code), it = t.products.items[String(i + 1).padStart(2, "0")] || {};
    const stem = cat.images[0], [w, h] = dim(stem, 600);
    return `<a class="ps-card ps-service ps-tilt ps-reveal" style="--d:${i * .07}s" href="${route("products", lang)}#${cfg.anchors[cd.code]}"><img class="ps-service__img" src="${img(stem, 600)}" width="${w}" height="${h}" alt="${esc(cat.title)}" loading="lazy"><div class="ps-service__body"><h3>${esc(it.title || cat.title)}</h3><p>${esc(it.desc || cat.desc)}</p><span class="ps-service__more">${esc(u.learnMore)} →</span></div></a>`;
  }).join("");
  const services = `<section class="ps-section ps-section--alt" id="products" aria-labelledby="srv-h"><div class="ps-container"><p class="ps-eyebrow">${esc(u.servicesEyebrow)}</p><h2 class="ps-h2" id="srv-h">${esc(u.servicesTitle)}</h2><div class="ps-grid">${cards}</div>
  <div class="ps-actions"><a class="ps-btn ps-btn--primary" href="${route("products", lang)}">${esc(t.products.viewAllBtn)}</a></div></div></section>`;

  const gItems = cfg.gallery.map((stem) => { const [w, h] = dim(stem, 600); return `<button type="button" class="ps-gallery__item" data-full="${img(stem, 1600)}" aria-label="${esc(u.galleryOpen)}: ${esc(alt(stem, lang))}"><img src="${img(stem, 600)}" width="${w}" height="${h}" alt="${esc(alt(stem, lang))}" loading="lazy" decoding="async"></button>`; }).join("");
  const gallery = `<section class="ps-section" id="gallery" aria-labelledby="gal-h"><div class="ps-container"><p class="ps-eyebrow">${esc(u.galleryEyebrow)}</p><h2 class="ps-h2" id="gal-h">${esc(u.galleryTitle)}</h2><div class="ps-gallery" data-lb-group="gallery">${gItems}</div></div></section>`;

  const pillars = [1, 2, 3, 4].map((n) => `<li><strong>${esc(t.vision["pillar" + n + "Title"])}</strong><span>${esc(t.vision["pillar" + n + "Body"])}</span></li>`).join("");
  const tl = cfg.timeline[lang].map((s) => `<li class="ps-reveal"><span class="ps-timeline__when">${esc(s.when)}</span>${s.goal ? `<span class="ps-timeline__tag">${esc(u.goalTag)}</span>` : ""}<h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join("");
  const vision = `<section class="ps-section ps-section--alt" id="vision" aria-labelledby="vis-h"><div class="ps-container"><div class="ps-vision">
  <div class="ps-reveal"><p class="ps-eyebrow">${esc(t.vision.kicker)}</p><h2 class="ps-h2" id="vis-h">${esc(t.vision.heading)}</h2><p class="ps-vision__quote" style="font-size:22px;line-height:32px">${esc(t.vision.body)}</p><ul class="ps-values">${pillars}</ul></div>
  <div><h3 class="ps-subtitle">${esc(u.timelineTitle)}</h3><ol class="ps-timeline">${tl}</ol></div></div></div></section>`;

  const mapQ = encodeURIComponent(cfg.mapQuery);
  const contact = `<section class="ps-section" id="contact" aria-labelledby="con-h"><div class="ps-container"><p class="ps-eyebrow">${esc(t.contact.kicker)}</p><h2 class="ps-h2" id="con-h">${esc(t.contact.heading)}</h2>
  <div class="ps-contact">
  <div>
    <ul class="ps-contact__list">
      <li class="ps-contact__item"><span class="ps-contact__label">${esc(u.address)}</span><span>${esc(a.street[lang])}, ${esc(a.region[lang])}, ${esc(a.country[lang])}</span></li>
      <li class="ps-contact__item"><span class="ps-contact__label">${esc(u.phone)}</span><a href="tel:${c.phoneTel}">${esc(c.phone)}</a></li>
      <li class="ps-contact__item"><span class="ps-contact__label">${esc(u.email)}</span><a href="mailto:${c.email}">${esc(c.email)}</a></li>
    </ul>
    <p>${esc(t.contact.ctaText)}</p>
    <div class="ps-contact__actions">
      <a class="ps-btn ps-btn--primary" href="mailto:${c.email}?subject=${encodeURIComponent(cfg.fallbackSubject[lang])}">${esc(u.viaEmail)}</a>
      <a class="ps-btn ps-btn--secondary" href="tel:${c.phoneTel}">${esc(u.callUs)}</a>
      ${c.phoneDigits ? `<a class="ps-btn ps-btn--secondary" href="viber://chat?number=${encodeURIComponent(c.phoneIntl)}">${esc(u.viaViber)}</a><a class="ps-btn ps-btn--secondary" href="https://wa.me/${c.phoneDigits}" rel="noopener">${esc(u.viaWhatsapp)}</a>` : ""}
    </div>
    <div class="ps-socials">${socialLinks()}</div>
  </div>
  <div>
    <div class="ps-map" data-src="https://www.google.com/maps?q=${mapQ}&output=embed" data-title="${esc(u.mapTitle)}: ${esc(cfg.brand)}"><div class="ps-map__ph"><p>${esc(u.mapConsent)}</p><button type="button" class="ps-btn ps-btn--primary" data-map-show>${esc(u.mapShow)}</button></div></div>
    <div class="ps-actions"><a class="ps-btn ps-btn--secondary" href="https://www.google.com/maps/dir/?api=1&destination=${mapQ}" target="_blank" rel="noopener">${esc(u.directions)}</a><a class="ps-btn ps-btn--secondary" href="tel:${c.phoneTel}">${esc(u.callUs)}</a></div>
  </div></div></div></section>`;

  return page(lang, "home", {
    title: cfg.meta.home[lang].title, desc: cfg.meta.home[lang].desc, jsonld: [businessLd(lang)],
    preload: `<link rel="preload" as="image" href="/media/hero-poster.webp?v=${V}" fetchpriority="high">`,
    body: hero + about + ticker + services + gallery + vision + contact,
  });
}

/* ---------------- Προϊόντα ---------------- */
function productsPage(lang) {
  const u = ui[lang], t = tr(lang), cats = cfg.productsData[lang], name = cfg.meta.products[lang].h1;
  const groups = ["all", "mesh", "security", "materials", "constructions", "equipment"].filter((g) => g === "all" || cats.some((c) => c.groupKey === g));
  const chips = groups.map((g) => `<button type="button" class="ps-chip" data-group="${g}" aria-pressed="${g === "all"}">${esc(u.groups[g])}</button>`).join("");
  const navItems = [];
  const items = cats.map((c) => {
    const imgs = c.images, [w, h] = dim(imgs[0], 600), id = cfg.anchors[c.code];
    const thumbs = imgs.length > 1 ? `<div class="ps-cat__thumbs">${imgs.map((s, i) => `<button type="button" data-full="${img(s, 1600)}" data-mid="${img(s, 600)}" ${i === 0 ? 'aria-current="true"' : ""} aria-label="${esc(u.photoOf)} ${i + 1}"><img src="${img(s, 160)}" width="${dim(s, 160)[0]}" height="${dim(s, 160)[1]}" alt="${esc(c.title)} — ${esc(u.photoOf)} ${i + 1}" loading="lazy"></button>`).join("")}</div>`
      : `<div class="ps-cat__thumbs" hidden><button type="button" data-full="${img(imgs[0], 1600)}" data-mid="${img(imgs[0], 600)}"><img src="${img(imgs[0], 160)}" alt="${esc(c.title)}"></button></div>`;
    const variants = c.variants.map((v) => `<details><summary><span>${esc(v.name.replace(/\s+/g, " "))}<small>${esc(v.subtitle)}</small></span></summary><dl>${v.specs.map(([k, val]) => `<dt>${esc(k)}</dt><dd>${esc(String(val).trim())}</dd>`).join("")}</dl></details>`).join("");
    const nav = `<li data-group="${c.groupKey}"><a href="#${id}" data-target="${id}"><img class="ps-catnav__img" src="${img(imgs[0], 600)}" alt="" loading="lazy" decoding="async"><span class="ps-catnav__code">${esc(c.code)}</span><span class="ps-catnav__title">${esc(c.title)}</span></a></li>`;
    navItems.push(nav);
    return `<article class="ps-card ps-cat" id="${id}" data-group="${c.groupKey}">
  <div class="ps-cat__photo"><button type="button" class="ps-cat__main-btn" aria-label="${esc(u.galleryOpen)}"><img class="ps-cat__main" src="${img(imgs[0], 1600)}" width="${w}" height="${h}" alt="${esc(c.title)} — ${esc(u.photoOf)} 1" loading="lazy"></button><button type="button" class="ps-copylink" data-copied="${esc(u.linkCopied)}" data-label="${esc(u.copyLink)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg><span>${esc(u.copyLink)}</span></button></div>
  ${thumbs}
  <div class="ps-cat__body"><p class="ps-cat__code">${esc(c.code)} · ${esc(u.groups[c.groupKey] || "")}</p><h2>${esc(c.title)}</h2><p class="ps-cat__tag">${esc(c.tagline || c.desc)}</p>
    ${c.tagline && c.desc ? `<p class="ps-text">${esc(c.desc)}</p>` : ""}
    <p class="ps-contact__label" style="margin:var(--space-4) 0 var(--space-2)">${esc(u.variantsLabel)}</p><div class="ps-variants">${variants}</div>
    <div class="ps-actions"><a class="ps-btn ps-btn--primary" href="${route("home", lang)}#contact">${esc(u.askQuote)}</a></div></div>
</article>`;
  }).join("");
  const body = `<section class="ps-pagehead"><div class="ps-container"><nav class="ps-crumbs" aria-label="breadcrumb"><ol><li><a href="${route("home", lang)}">${esc(u.breadcrumbHome)}</a></li><li aria-current="page">${esc(u.nav.products)}</li></ol></nav>
  <p class="ps-eyebrow">${esc(u.productsEyebrow)}</p><h1 class="ps-h1">${esc(name)}</h1><p class="ps-lead">${esc(cfg.meta.products[lang].lead)}</p></div></section>
<section class="ps-section" style="padding-top:var(--space-8)"><div class="ps-container"><div class="ps-filters" role="group" aria-label="${esc(u.productsEyebrow)}">${chips}<span class="ps-count" style="margin-left:var(--space-2);color:var(--ink-muted);font-size:14px">${cats.length} ${esc(u.categories)}</span></div><div class="ps-catalog"><nav class="ps-catnav" aria-label="${esc(u.nav.products)}"><ul>${navItems.join("")}</ul></nav><div class="ps-cats">${items}</div></div></div></section>`;
  return page(lang, "products", { title: cfg.meta.products[lang].title, desc: cfg.meta.products[lang].desc, jsonld: [breadcrumbLd(lang, "products", u.nav.products)], body });
}

/* ---------------- Απόρρητο, 404 ---------------- */
function privacyPage(lang) {
  const u = ui[lang], a = cfg.address, c = cfg.contact;
  const secs = u.privacy_sections({ legal: esc(cfg.legal[lang]), addressLine: esc(`${a.street[lang]}, ${a.region[lang]}, ${a.country[lang]}`), phone: esc(c.phone), phoneTel: c.phoneTel, email: esc(c.email) });
  const body = `<section class="ps-pagehead"><div class="ps-container"><nav class="ps-crumbs" aria-label="breadcrumb"><ol><li><a href="${route("home", lang)}">${esc(u.breadcrumbHome)}</a></li><li aria-current="page">${esc(u.privacy)}</li></ol></nav><h1 class="ps-h1">${esc(u.privacyTitle)}</h1></div></section>
<section class="ps-section" style="padding-top:var(--space-8)"><div class="ps-container ps-prose">${secs.map(([h, html]) => `<h2>${esc(h)}</h2>${html}`).join("")}<p style="color:var(--ink-muted);font-size:14px;margin-top:var(--space-8)">${esc(u.privacyUpdated)}: ${cfg.privacyUpdated}</p></div></section>`;
  return page(lang, "privacy", { title: cfg.meta.privacy[lang].title, desc: cfg.meta.privacy[lang].desc, jsonld: [breadcrumbLd(lang, "privacy", u.privacy)], body });
}
function notFoundPage(lang) {
  const u = ui[lang];
  return page(lang, "404", { title: `${u.notFoundTitle} – ${cfg.brand}`, desc: u.notFoundText, noindex: true, jsonld: [],
    body: `<section class="ps-notfound"><p class="ps-h1">404</p><h1 class="ps-h2" style="margin:0">${esc(u.notFoundTitle)}</h1><p>${esc(u.notFoundText)}</p><p><a class="ps-btn ps-btn--primary" href="${route("home", lang)}">${esc(u.notFoundBtn)}</a></p></section>` });
}

/* ---------------- Έξοδος ---------------- */
for (const lang of L) {
  write(fileOf("home", lang), homePage(lang));
  write(fileOf("products", lang), productsPage(lang));
  write(fileOf("privacy", lang), privacyPage(lang));
  write(`${lang}/404.html`, notFoundPage(lang));
}
// Ρίζα: σελίδα επιλογής γλώσσας (fallback όταν δεν τρέχει το Worker) + 404 γενικό
const rootLinks = L.map((l) => `<a class="ps-btn ps-btn--primary" href="${route("home", l)}" hreflang="${hreflangOf(l)}" lang="${l}">${esc(ui[l].langName)}</a>`).join(" ");
const rootHead = (title, robots) => `<!doctype html><html lang="${ui[cfg.defaultLang].htmlLang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>${robots}<link rel="canonical" href="${abs("/")}">${L.map((l) => `<link rel="alternate" hreflang="${hreflangOf(l)}" href="${abs(route("home", l))}">`).join("")}<link rel="alternate" hreflang="x-default" href="${abs(route("home", cfg.defaultLang))}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/style.css?v=${V}"></head>`;
write("index.html", `${rootHead(cfg.brand, DEMO ? '<meta name="robots" content="noindex,nofollow">' : "")}<body><main class="ps-notfound"><img src="/assets/logo-200.webp?v=${V}" width="100" height="100" alt="" style="margin:0 auto"><h1 class="ps-h2" style="margin:0">${esc(cfg.brand)}</h1><p>${rootLinks}</p></main></body></html>\n`);
write("404.html", `${rootHead("404 – " + cfg.brand, '<meta name="robots" content="noindex">')}<body><main class="ps-notfound"><p class="ps-h1">404</p><p>${rootLinks}</p></main></body></html>\n`);

write("assets/style.css", buildCss());
write("assets/app.js", fs.readFileSync(path.join(here, "js/app.js"), "utf8"));

/* sitemap + robots */
const pages = ["home", "products", "privacy"];
const urlset = pages.flatMap((pg) => L.map((l) => `  <url>\n    <loc>${abs(route(pg, l))}</loc>\n${L.map((x) => `    <xhtml:link rel="alternate" hreflang="${hreflangOf(x)}" href="${abs(route(pg, x))}"/>`).join("\n")}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(route(pg, cfg.defaultLang))}"/>\n    <changefreq>${pg === "home" ? "weekly" : "monthly"}</changefreq>\n    <priority>${pg === "home" ? "1.0" : pg === "products" ? "0.9" : "0.3"}</priority>\n  </url>`)).join("\n");
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urlset}\n</urlset>\n`);
write("robots.txt", DEMO ? "User-agent: *\nDisallow: /\n" : `User-agent: *\nAllow: /\n\nSitemap: ${abs("/sitemap.xml")}\n`);
console.log(`✔ build ${DEMO ? "DEMO" : "ΤΕΛΙΚΟ"} · ${SITE_URL} · ${L.join("/")} · v=${V}`);
