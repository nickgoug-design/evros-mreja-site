// Cloudflare Worker: καθαρά URL, γλώσσα στη ρίζα, 404 ανά γλώσσα, φόρμα επικοινωνίας (/api/contact).
// Ρυθμίσεις στο wrangler.jsonc (vars: LANGS, DEFAULT_LANG, MAIL_FROM, MAIL_TO). Κανένας κωδικός/token εδώ.
import { EmailMessage } from "cloudflare:email";

const BLOCK = /^\/(_private|_build|worker|node_modules|\.git|\.github)(\/|$)|\.(md|mjs|py|jsonc?|lock)$/i;
const SEC = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "x-frame-options": "SAMEORIGIN",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const langs = (env.LANGS || "en").split(",");
    const def = env.DEFAULT_LANG || langs[0];
    let p = url.pathname;

    if (p === "/api/contact") return contact(request, env, langs);
    if (BLOCK.test(p)) return notFound(env, url, langs, def);

    if (p === "/") {
      const accept = (request.headers.get("accept-language") || "").toLowerCase();
      const pick = langs.find((l) => accept.split(",").some((a) => a.trim().startsWith(l))) || def;
      return new Response(null, { status: 302, headers: { location: `/${pick}/`, vary: "Accept-Language", ...SEC } });
    }
    // /bg/produkti.html → /bg/produkti (301) · /bg/index.html → /bg/
    if (/\.html$/.test(p) && !/\/404\.html$/.test(p) && p !== "/index.html") {
      const clean = p.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
      return new Response(null, { status: 301, headers: { location: clean + url.search, ...SEC } });
    }
    let assetPath = p;
    if (!/\.[a-z0-9]+$/i.test(p)) assetPath = p.endsWith("/") ? p + "index.html" : langs.includes(p.slice(1)) ? p + "/index.html" : p + ".html";
    if (p !== "/" && langs.includes(p.slice(1))) return new Response(null, { status: 301, headers: { location: p + "/", ...SEC } });

    const res = await env.ASSETS.fetch(new Request(new URL(assetPath, url.origin), request));
    if (res.status === 404) return notFound(env, url, langs, def);
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(SEC)) h.set(k, v);
    h.set("cache-control", url.searchParams.has("v") ? "public, max-age=31536000, immutable" : /\.(html)$/.test(assetPath) ? "public, max-age=0, must-revalidate" : "public, max-age=3600");
    return new Response(res.body, { status: res.status, headers: h });
  },
};

async function notFound(env, url, langs, def) {
  const l = langs.find((x) => url.pathname.startsWith(`/${x}/`)) || null;
  const res = await env.ASSETS.fetch(new Request(new URL(l ? `/${l}/404.html` : "/404.html", url.origin)));
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(SEC)) h.set(k, v);
  h.set("cache-control", "no-store");
  return new Response(res.body, { status: 404, headers: h });
}

const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
const b64 = (s) => { const bytes = new TextEncoder().encode(s); let bin = ""; for (const b of bytes) bin += String.fromCharCode(b); return btoa(bin); };
const wrap = (s) => s.replace(/(.{76})/g, "$1\r\n");

async function contact(request, env, langs) {
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...SEC } });
  if (request.method !== "POST") return json({ ok: false }, 405);
  let d;
  try { d = await request.json(); } catch { return json({ ok: false }, 400); }
  if (d.website) return json({ ok: true }); // honeypot: προσποιούμαστε επιτυχία
  const name = clean(d.name, 120).replace(/[\r\n]+/g, " "), who = clean(d.contact, 160).replace(/[\r\n]+/g, " "), msg = clean(d.message, 3000);
  if (!name || !who || !msg) return json({ ok: false, error: "missing" }, 400);
  if (!env.SEND_EMAIL || !env.MAIL_FROM || !env.MAIL_TO) return json({ ok: false, error: "mail-not-configured" }, 503);
  const lang = langs.includes(d.lang) ? d.lang : langs[0];
  const subject = `[${env.SITE_NAME || "Website"}] ${name} (${lang})`;
  const body = `Όνομα / Name: ${name}\nΕπικοινωνία / Contact: ${who}\nΓλώσσα / Language: ${lang}\n\n${msg}\n`;
  const replyTo = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(who) ? `Reply-To: ${who}\r\n` : "";
  const host = (env.MAIL_FROM.split("@")[1] || "localhost");
  const raw = `From: ${env.SITE_NAME || "Website"} <${env.MAIL_FROM}>\r\nTo: ${env.MAIL_TO}\r\n${replyTo}Subject: =?UTF-8?B?${b64(subject)}?=\r\nMessage-ID: <${crypto.randomUUID()}@${host}>\r\nDate: ${new Date().toUTCString()}\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrap(b64(body))}\r\n`;
  try {
    await env.SEND_EMAIL.send(new EmailMessage(env.MAIL_FROM, env.MAIL_TO, raw));
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, error: "send-failed" }, 502);
  }
}
