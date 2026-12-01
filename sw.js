/* Service worker da Doce Mix (app instalável).
 * - Páginas: rede primeiro (preço e estoque sempre atuais); sem internet, usa a última versão salva ou a página offline.
 * - Arquivos do build (/_next/static) e imagens: cache primeiro (nomes versionados / mudam pouco).
 * - Nunca guarda: /api/ (carrinho, pedidos, conta, painel), /admin e /carrinho. */
const VERSAO = "docemix-v1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(["/", OFFLINE, "/marca/logo.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/^\/(api|admin|carrinho|conta)(\/|$)/.test(url.pathname)) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((r) => {
          if (r.ok) {
            const copia = r.clone();
            caches.open(VERSAO).then((c) => c.put(req, copia));
          }
          return r;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match(OFFLINE))),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || /\.(webp|png|jpg|jpeg|svg|woff2)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (r) =>
          r ||
          fetch(req).then((resp) => {
            if (resp.ok) {
              const copia = resp.clone();
              caches.open(VERSAO).then((c) => c.put(req, copia));
            }
            return resp;
          }),
      ),
    );
  }
});
