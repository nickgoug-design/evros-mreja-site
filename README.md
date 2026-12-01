# NORMA S.A. — evros-mreja.com

Στατικό site (BG/EN) βασισμένο στο «Πρότυπο Site». Hosting: **Cloudflare Workers (static assets)**.

## Δομή
- `_build/` — generator (`build.mjs`), περιεχόμενο (`site.config.mjs`, `ui.mjs`, `photos.mjs`, `data/`), CSS/JS πηγές.
- `worker/index.js` — redirects γλώσσας, clean URLs, headers, `/api/contact`.
- `bg/`, `en/`, `assets/`, `photos/`, `media/` — παραγόμενα αρχεία (committed).

## Build
```
npm run build          # DEMO (noindex, Disallow: /)
npm run build:final    # SITE_URL=https://www.evros-mreja.com DEMO=0
npm run dev            # τοπικός server στο :8787
```

## Deploy
`npx wrangler deploy` (ή σύνδεση του repo στο Cloudflare Workers Builds).
Φόρμα επικοινωνίας: Cloudflare `send_email` binding — επαλήθευσε το `MAIL_TO` στο Email Routing και όρισε `MAIL_FROM` σε domain του λογαριασμού. Χωρίς ρύθμιση το API επιστρέφει 503 και η φόρμα δείχνει τα εναλλακτικά κουμπιά.

## Πριν την παραγωγή
- Έλεγχος επωνυμίας, κειμένου πολιτικής απορρήτου και χάρτη (Business Profile).
- Επιβεβαίωση του βήματος «Μπροστά/Στόχος» στο χρονολόγιο.
- Λείπουν ώρες λειτουργίας, geo, ΤΚ (δεν έχουν δηλωθεί).
- `npm run build:final`, μετά Search Console + sitemap.
