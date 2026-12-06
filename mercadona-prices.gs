/**
 * SoupLife · Mercadona prices
 *
 * A small Google Apps Script web app. When the SoupLife app asks, it reads the
 * product catalogue of Mercadona's online shop (tienda.mercadona.es) for your
 * postcode and sends back names, pack sizes and prices.
 *
 * Mercadona has no official API. This asks for the same public data that their
 * own shop website loads in your browser. If they change it, prices stop
 * loading but the rest of SoupLife keeps working.
 *
 * SET UP (once, on a computer)
 *   1. script.google.com → New project → paste this whole file → Save.
 *   2. Run the "test" function once (▶ Run). Google asks for permission to
 *      "connect to an external service": that is this script calling Mercadona.
 *   3. Deploy → New deployment → ⚙ Web app
 *        Execute as:      Me
 *        Who has access:  Anyone
 *      Deploy, then copy the Web app URL (it ends in /exec).
 *   4. In SoupLife: Menu → Mercadona prices → paste the URL and your postcode.
 *
 * The script stores nothing about you. It keeps a copy of the catalogue for a
 * few hours so a second request (another phone, a refresh) comes back fast.
 */

var SHOP = "https://tienda.mercadona.es/api";
var KEY = "";            // optional: put a secret word here and the same word in the app
var CACHE_HOURS = 6;
var BATCH = 12;          // category pages fetched at the same time

var FIELDS = ["id", "name", "packaging", "cat", "unit_price", "bulk_price", "reference_price",
  "reference_format", "selling_method", "min_bunch", "increment_bunch", "thumb",
  "price_decreased", "unit_size", "size_format"];

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (KEY && p.key !== KEY) return reply({ ok: false, error: "Wrong or missing key." });
    if (p.action === "ping") return reply({ ok: true, pong: true });

    var pc = String(p.pc || "").trim();
    var wh = String(p.wh || "").trim().toLowerCase();
    if (!wh) {
      if (!/^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(pc)) return reply({ ok: false, error: "Send a 5-digit Spanish postcode." });
      wh = warehouseFor(pc);
    }
    if (!/^[a-z0-9]{2,16}$/.test(wh)) return reply({ ok: false, error: "Unexpected warehouse code: " + wh });

    var cat = (p.fresh ? null : cached(wh)) || fetchCatalogue(wh);
    cat.ok = true;
    cat.pc = pc;
    return reply(cat);
  } catch (err) {
    return reply({ ok: false, error: String((err && err.message) || err) });
  }
}

/* Run this from the editor to check everything works (and to grant access). */
function test() {
  var out = JSON.parse(doGet({ parameter: { pc: "46001", fresh: "1" } }).getContent());
  Logger.log(out.ok
    ? out.count + " products from warehouse " + out.wh + (out.missing ? " (" + out.missing + " categories failed)" : "")
    : "Problem: " + out.error);
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* Mercadona's shop picks a warehouse (and so a price list) from the postcode. */
function warehouseFor(pc) {
  var res = UrlFetchApp.fetch(SHOP + "/postal-codes/actions/change-pc/", {
    method: "put",
    contentType: "application/json",
    payload: JSON.stringify({ new_postal_code: pc }),
    muteHttpExceptions: true,
    followRedirects: false
  });
  var h = res.getHeaders() || {};
  for (var k in h) {
    if (String(k).toLowerCase() === "x-customer-wh" && h[k]) return String(h[k]).trim().toLowerCase();
  }
  throw new Error("Mercadona didn't recognise postcode " + pc + " (HTTP " + res.getResponseCode() +
    "). It may be outside their online delivery area — try a nearby city's postcode.");
}

function getJson(url) {
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { Accept: "application/json" } });
  if (res.getResponseCode() !== 200) throw new Error("Mercadona answered " + res.getResponseCode() + " for " + url);
  return JSON.parse(res.getContentText());
}

function fetchCatalogue(wh) {
  var q = "?lang=es&wh=" + encodeURIComponent(wh);
  var tree = getJson(SHOP + "/categories/" + q);
  var subs = [];
  (tree.results || []).forEach(function (top) {
    (top.categories || []).forEach(function (sub) {
      if (sub.published === false) return;
      subs.push({ id: sub.id, top: top.name, name: sub.name });
    });
  });
  if (!subs.length) throw new Error("Mercadona's category list came back empty.");

  var cats = [], catIdx = {}, products = [], seen = {}, failed = [];
  function catIndex(a, b, c) {
    var k = a + "|" + b + "|" + c;
    if (!(k in catIdx)) { catIdx[k] = cats.length; cats.push([a, b, c]); }
    return catIdx[k];
  }
  function take(list, sub, leafName) {
    (list || []).forEach(function (p) {
      if (!p || p.id == null || seen[p.id] || p.published === false) return;
      seen[p.id] = 1;
      products.push(compact(p, catIndex(sub.top, sub.name, leafName || "")));
    });
  }
  function ingest(sub, data) {
    take(data.products, sub, "");
    (data.categories || []).forEach(function (leaf) { take(leaf.products, sub, leaf.name); });
  }

  for (var i = 0; i < subs.length; i += BATCH) {
    var group = subs.slice(i, i + BATCH);
    var resps = UrlFetchApp.fetchAll(group.map(function (s) {
      return { url: SHOP + "/categories/" + s.id + "/" + q, muteHttpExceptions: true, headers: { Accept: "application/json" } };
    }));
    resps.forEach(function (r, j) {
      if (r.getResponseCode() === 200) {
        try { ingest(group[j], JSON.parse(r.getContentText())); return; } catch (e) { /* retried below */ }
      }
      failed.push(group[j]);
    });
    Utilities.sleep(300);
  }
  var missing = 0;
  failed.forEach(function (s) {        // one slower retry for anything that failed
    Utilities.sleep(800);
    try { ingest(s, getJson(SHOP + "/categories/" + s.id + "/" + q)); } catch (e) { missing++; }
  });
  if (!products.length) throw new Error("No products came back from Mercadona.");

  var out = { wh: wh, fetched: new Date().toISOString(), count: products.length, missing: missing,
    fields: FIELDS, cats: cats, products: products };
  store(wh, out);
  return out;
}

function num(v) {
  var n = parseFloat(String(v == null ? "" : v).replace(",", "."));
  return isFinite(n) ? n : 0;
}

/* One product as a short array; FIELDS names the positions. */
function compact(p, ci) {
  var pi = p.price_instructions || {};
  var th = typeof p.thumbnail === "string" ? p.thumbnail
    : (p.thumbnail && (p.thumbnail.thumbnail || p.thumbnail.regular)) || "";
  var m = String(th).match(/imgix\.net\/images\/([^?#]+)/);
  return [
    String(p.id), String(p.display_name || ""), String(p.packaging || ""), ci,
    num(pi.unit_price), num(pi.bulk_price), num(pi.reference_price), String(pi.reference_format || ""),
    pi.selling_method === 1 ? 1 : 0, num(pi.min_bunch_amount), num(pi.increment_bunch_amount),
    m && m[1].length < 120 ? m[1] : "", pi.price_decreased ? 1 : 0, num(pi.unit_size), String(pi.size_format || "")
  ];
}

/* ---- a few hours of caching, split into pieces small enough for CacheService ---- */
var CHUNK = 50000;
function store(wh, obj) {
  try {
    var s = JSON.stringify(obj), n = Math.ceil(s.length / CHUNK), parts = {};
    if (n > 200) return;
    for (var i = 0; i < n; i++) parts["cat_" + wh + "_" + i] = s.substr(i * CHUNK, CHUNK);
    parts["cat_" + wh + "_n"] = String(n);
    CacheService.getScriptCache().putAll(parts, CACHE_HOURS * 3600);
  } catch (e) { /* caching is optional */ }
}
function cached(wh) {
  try {
    var c = CacheService.getScriptCache(), n = parseInt(c.get("cat_" + wh + "_n"), 10);
    if (!n) return null;
    var keys = [];
    for (var i = 0; i < n; i++) keys.push("cat_" + wh + "_" + i);
    var got = c.getAll(keys), s = "";
    for (var j = 0; j < n; j++) {
      if (got[keys[j]] == null) return null;
      s += got[keys[j]];
    }
    return JSON.parse(s);
  } catch (e) { return null; }
}
