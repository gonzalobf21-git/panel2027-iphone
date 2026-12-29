// Funciona sin conexión: primero la red (para tener la versión nueva) y, si no hay, la copia guardada.
const CACHE = 'panel2027';
const ARCHIVOS = ["./", "app.css", "dav.js", "enlace.js", "fallo.js", "fuentes/InterVariable.woff2", "fusion.js", "icono-180.png", "icono-512.png", "ics.js", "index.html", "js/ajustes.js", "js/anio-datos.js", "js/anio.js", "js/ayuda.js", "js/busca.js", "js/buscador.js", "js/calendario.js", "js/captura.js", "js/comp.js", "js/componentes.js", "js/crear.js", "js/cuerpo.js", "js/datos.js", "js/editor.js", "js/ejemplo.js", "js/enfoque.js", "js/estudios-datos.js", "js/estudios.js", "js/fuera.js", "js/hoy.js", "js/iconos.js", "js/interprete.js", "js/main.js", "js/mapas-datos.js", "js/mapas.js", "js/notas-datos.js", "js/notas.js", "js/novedades.js", "js/nucleo.js", "js/nutricion.js", "js/planear.js", "js/planificador.js", "js/primero.js", "js/seguro.js", "js/util.js", "manifest.webmanifest", "movil.css", "puente.js", "sincro.js", "tokens.css"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
