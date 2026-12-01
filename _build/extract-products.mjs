// Μία φορά: βγάζει τα δεδομένα προϊόντων από το παλιό React αρχείο σε JSON (_build/data/products.<lang>.json).
// Χρήση: node extract-products.mjs <ProductCatalogue.jsx>
import fs from "node:fs";
const src = fs.readFileSync(process.argv[2], "utf8");
const re = /const categories(\w+) = \[/g;
let m; const starts = [];
while ((m = re.exec(src))) starts.push({ lang: m[1].toLowerCase(), i: m.index + m[0].length - 1 });
for (const s of starts) {
  let depth = 0, j = s.i;
  for (; j < src.length; j++) { const c = src[j]; if (c === "[") depth++; else if (c === "]") { depth--; if (depth === 0) break; } }
  const code = "return " + src.slice(s.i, j + 1);
  const asset = (p) => p.replace(/^\/images\//, "").replace(/\.\w+$/, "");
  const data = new Function("asset", code)(asset);
  fs.writeFileSync(`_build/data/products.${s.lang}.json`, JSON.stringify(data, null, 1));
  console.log(s.lang, data.length, "categories");
}
const a = src.match(/const categoryAnchors = (\{[\s\S]*?\});/);
if (a) { fs.writeFileSync("_build/data/anchors.json", JSON.stringify(new Function("return " + a[1])(), null, 1)); console.log("anchors"); }
