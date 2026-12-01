// Ρυθμίσεις του site (evros-mreja.com — NORMA S.A., Βουλγαρία/Βαλκάνια). Το κοινό πρότυπο είναι στα υπόλοιπα αρχεία του _build/.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(path.join(here, "data", f), "utf8"));
const mapQuery = "NORMA S.A. 7th km Didymoteicho Alexandroupoli Evros Greece";

export default {
  id: "evros-mreja",
  brand: "NORMA S.A.",
  legal: { bg: "СТОИЛУДИС ЙОАНИС А.Б.Е.Е.", en: "STOILOUDIS IOANNIS S.A." },
  founded: 1976,
  langs: ["bg", "en"], defaultLang: "bg",
  ogLocale: { bg: "bg_BG", en: "en_US" },
  finalUrl: "https://www.evros-mreja.com",
  demoUrl: "https://evros-mreja.workers.dev",
  contact: { phone: "+359 896 600 975", phoneTel: "+359896600975", phoneIntl: "+359896600975", phoneDigits: "359896600975", email: "vasilis.apostolov@gmail.com" },
  address: {
    street: { bg: "7-ми км Дидимотихо – Александруполи", en: "7th km Didymoteicho – Alexandroupoli" },
    region: { bg: "Еврос", en: "Evros" },
    country: { bg: "Гърция", en: "Greece", code: "GR" },
  },
  mapQuery, mapsUrl: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(mapQuery),
  areaServed: ["GR", "BG"],
  // geo / openingHours / address.postalCode: ΛΕΙΠΟΥΝ (δεν επινοούνται) — προστίθενται εδώ όταν δοθούν.
  social: [
    { type: "facebook", href: "https://www.facebook.com/share/17xY3fURaH/" },
    { type: "instagram", href: "https://www.instagram.com/normasagr/" },
    { type: "youtube", href: "https://www.youtube.com/@NORMASAEVROSWIRES" },
    { type: "linkedin", href: "https://www.linkedin.com/in/normawire" },
  ],
  slugs: { products: { bg: "produkti", en: "products" }, privacy: { bg: "poveritelnost", en: "privacy" } },
  privacyUpdated: "01.12.2026",
  fallbackSubject: { bg: "Запитване от сайта", en: "Enquiry from the website" },
  fallbackIntro: { bg: "Здравейте, пиша ви от сайта:", en: "Hello, I am writing from your website:" },
  slides: [{ video: true }, { img: "hero-building" }, { img: "fencing-real-1" }, { img: "norma-panel-3" }, { img: "product-01" }],
  gallery: ["fencing-real-1", "norma-panel-3", "gates-painted-1", "fencing-real-4", "product-01", "norma-panel-5", "fencing-real-2", "diktyota-1", "gates-painted-3", "pontarista-2", "fencing-real-5", "panel-galvanized-3"],
  homeCards: [{ code: "02" }, { code: "04" }, { code: "06" }, { code: "01" }, { code: "14" }, { code: "12" }],
  productsData: { bg: J("products.bg.json"), en: J("products.en.json") },
  anchors: J("anchors.json"),
  timeline: {
    bg: [
      { when: "1976", title: "Основаване", text: "NORMA е основана като завод с основен предмет на дейност производството на оградни мрежи." },
      { when: "Инвестиции", title: "Растеж чрез инвестиции", text: "Поредица от инвестиции извежда компанията на първо място в бранша на телените изделия в Гърция." },
      { when: "Последните 5 години", title: "Износ и партньорства", text: "Навлизаме на международния пазар — продуктите ни достигат клиенти из цяла България и Балканите." },
      { when: "Напред", goal: true, title: "Еталон в бранша", text: "Продължаваме да инвестираме в модерно оборудване и в качеството, за да останем еталон на гръцкия и международния пазар." },
    ],
    en: [
      { when: "1976", title: "Founded", text: "NORMA starts as a factory specialising in the production of fencing wire mesh." },
      { when: "Investments", title: "Growth through investment", text: "A series of investments brings the company to the leading position in the wire industry in Greece." },
      { when: "Last 5 years", title: "Exports and partnerships", text: "We enter the international market — our products reach customers across Bulgaria and the Balkans." },
      { when: "Ahead", goal: true, title: "A reference point in the industry", text: "We keep investing in modern equipment and in quality, to remain a reference point in the Greek and international markets." },
    ],
  },
  meta: {
    home: {
      bg: { title: "NORMA S.A. – телени мрежи и огради от Еврос, Гърция", desc: "Производител на телени мрежи, оградни панели, бодлива тел и габиони от Еврос, Гърция, от 1976 г. Доставки в България и на Балканите. Поискайте оферта." },
      en: { title: "NORMA S.A. – wire mesh & fencing from Evros, Greece", desc: "Manufacturer of wire mesh, fence panels, barbed wire and gabions from Evros, Greece, since 1976. Supplying Bulgaria and the Balkans. Request a quote today." },
    },
    products: {
      bg: { title: "Продукти – телени мрежи, панели, колове | NORMA S.A.", h1: "Продукти и размери", lead: "16 категории: заварени и плетени мрежи, NORMA Panel, бодлива тел, колове и изграждане на огради. Вижте размерите и поискайте оферта.", desc: "16 категории: заварени и плетени мрежи, NORMA Panel, бодлива тел, кордон, колове и габиони. Вижте размери и дебелини и поискайте оферта от NORMA S.A." },
      en: { title: "Products – wire mesh, panels, posts | NORMA S.A.", h1: "Products and sizes", lead: "16 categories: welded and chain-link mesh, NORMA Panel, barbed wire, posts and fencing construction. See the sizes and request a quote.", desc: "16 categories: welded and chain-link mesh, NORMA Panel, barbed wire, posts and gabions. See sizes and thicknesses, then request a quote from NORMA S.A." },
    },
    privacy: {
      bg: { title: "Политика за поверителност – NORMA S.A.", desc: "Как NORMA S.A. обработва личните данни от формата за контакт, какви бисквитки използва сайтът и какви права имате според ОРЗД. Прочетете повече." },
      en: { title: "Privacy policy – NORMA S.A.", desc: "How NORMA S.A. handles personal data from the contact form, which cookies this website uses and what rights you have under the GDPR. Read more." },
    },
  },
};
