// Τοπικός server για έλεγχο: node _build/dev-server.mjs [port]  (μιμείται τα καθαρά URL του Worker)
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."); const PORT = +process.argv[2] || 8787;
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp4": "video/mp4", ".webm": "video/webm", ".xml": "application/xml", ".txt": "text/plain" };
const cfgText = fs.readFileSync(path.join(ROOT, "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, ""); const cfg = JSON.parse(cfgText);
const L = cfg.vars.LANGS.split(","), DEF = cfg.vars.DEFAULT_LANG;
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); let f;
  if (/^\/(_private|_build|worker|\.git)/.test(p) || /\.md$/.test(p)) return nf(res, p);
  if (p === "/") { res.writeHead(302, { location: `/${DEF}/` }); return res.end(); }
  if (!/\.[a-z0-9]+$/i.test(p)) f = p.endsWith("/") ? p + "index.html" : L.includes(p.slice(1)) ? p + "/index.html" : p + ".html"; else f = p;
  const file = path.join(ROOT, f);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return nf(res, p);
  const ext = path.extname(file); const stat = fs.statSync(file); const range = req.headers.range;
  if (range && /video|mp4|webm/.test(types[ext] || "")) { const m = /bytes=(\d+)-(\d*)/.exec(range); const s = +m[1], e = m[2] ? +m[2] : stat.size - 1; res.writeHead(206, { "content-type": types[ext], "content-range": `bytes ${s}-${e}/${stat.size}`, "accept-ranges": "bytes", "content-length": e - s + 1 }); return fs.createReadStream(file, { start: s, end: e }).pipe(res); }
  res.writeHead(200, { "content-type": types[ext] || "application/octet-stream", "content-length": stat.size, "accept-ranges": "bytes" }); fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log("http://localhost:" + PORT));
function nf(res, p) { const l = L.find((x) => p.startsWith(`/${x}/`)); const f = path.join(ROOT, l ? `${l}/404.html` : "404.html"); res.writeHead(404, { "content-type": "text/html; charset=utf-8" }); res.end(fs.readFileSync(f)); }
