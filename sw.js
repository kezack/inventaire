// Hors ligne : le réseau d'abord, et la dernière version enregistrée si le réseau manque ou tarde.
// Le préfixe « inventaire- » évite de toucher au cache des autres sites de la même adresse (Catalogue, Recettes).
const CACHE = "inventaire-5";
const PHOTOS = "inventaire-photos";
const FICHIERS = ["./", "style.css", "app.js", "dessins.js", "scan/lecteur.js", "scan/zxing_reader.wasm", "manifest.webmanifest", "icons/apple-touch-icon.png", "icons/icon-192.png",
  "fonts/fonts.css", "fonts/cairo-latin.woff2", "fonts/baloo-latin.woff2"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("inventaire-") && k !== CACHE && k !== PHOTOS) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method === "GET" && /^images\.open\w+facts\.org$/.test(u.hostname)) return e.respondWith(photo(e.request));
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(repondre(e.request, e));
});

async function repondre(req, e) {
  const cache = await caches.open(CACHE);
  const reseau = fetch(req.url, { cache: "no-cache" }).then(async r => { if (r.ok) await cache.put(req.url, r.clone()); return r; });
  e.waitUntil(reseau.catch(() => {}));
  try {
    return await Promise.race([reseau, new Promise((_, non) => setTimeout(() => non(new Error("lent")), 4000))]);
  } catch {
    return await cache.match(req, { ignoreSearch: true }) || (req.mode === "navigate" && await cache.match("./")) || reseau;
  }
}

// Photos des produits : gardées une fois vues, pour s'afficher aussi hors ligne
async function photo(req) {
  const cache = await caches.open(PHOTOS), deja = await cache.match(req.url);
  if (deja) return deja;
  const r = await fetch(req.url, { mode: "cors", credentials: "omit" }).catch(() => fetch(req));
  if (r.ok) await cache.put(req.url, r.clone());
  return r;
}
