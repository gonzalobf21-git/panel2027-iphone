// Lo primero que se carga: si algo de la página falla, queda apuntado (el registro le quita cualquier texto) y la app sabe si no llega a abrirse.
(() => {
  let n = 0; const di = (m, s, grave = false) => { if (/^ResizeObserver loop/.test(m) || n++ > 40 || !window.api || !api.fallo) return; api.fallo({ m: String(m || 'Error').slice(0, 2000), s: String(s || '').slice(0, 4000), grave }).catch(() => {}); };
  addEventListener('error', e => { const t = e.target; if (t && t !== window && t.tagName) return di('No carga ' + t.tagName.toLowerCase(), '', t.tagName === 'SCRIPT'); di(e.message, (e.error && e.error.stack) || `${e.filename}:${e.lineno}:${e.colno}`, !window.empieza); }, true);   // un error antes de empezar no la deja abrirse
  addEventListener('unhandledrejection', e => { const r = e.reason; di(`${r && r.name || 'Promesa'}: ${r && r.message || r}`, r && r.stack); });
})();
