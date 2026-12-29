// アプリ本体だけをキャッシュする。音源はキャッシュしない(端末のファイルから読み込む)。
const CACHE = "rehearsal-mixer-v108";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./lame.min.js", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];
// GitHub Pagesは「10分間は取り直さなくてよい」と返す。その古い控えを使わないよう、サーバーに毎回確かめる(変わっていなければ中身は送られない)。
const fresh = url => fetch(url, { cache: "no-cache" });
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => fresh(u).then(r => { if (!r.ok) throw new Error(u + " " + r.status); return c.put(u, r); })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// キャッシュを先に返し、裏で最新を取り直す(オフラインでも開ける。更新は次に開いたときに反映)
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fresh(req.url).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    return res || (req.mode === "navigate" ? c.match("./index.html") : Response.error());
  }));
});
