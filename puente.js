// En el PC la interfaz habla con Electron a través de window.api. En el iPhone lo hace este archivo.
/* global SINCRO, FUSION */
(() => {
  const K = 'panel2027.', lee = k => { try { return JSON.parse(localStorage.getItem(K + k)); } catch { return null; } };
  const pon = (k, v) => localStorage.setItem(K + k, JSON.stringify(v));
  const nada = async () => null, no = async () => { throw new Error('Esto solo se puede hacer en el PC.'); };
  let vista = null;   // lo que la pantalla tiene delante: puede ir por detrás de lo recibido
  let avisar = () => {}, sucio = false, reloj = null, ocupado = false;

  window.api = {
    movil: true,
    panel: {
      load: async () => ({ datos: (vista = lee('panel')), ajustes: lee('ajustes') || { tema: 'dark' }, version: 'iPhone', nueva: false }),
      save: async d => { pon('panel', vista ? FUSION.fusion(vista, d, lee('panel')) : d); vista = structuredClone(d); programa(3000); return true; },   // no pisa lo que llegó del PC sin verse aún
      volcar: async () => true, lista: nada,
      ajuste: async (k, v) => { pon('ajustes', { ...(lee('ajustes') || {}), [k]: v }); return true; },
      alCambiar: f => { avisar = f; }
    },
    load: async () => lee('calendario'),
    save: async () => true, backup: async () => true,
    feed: { valid: no, test: no, set: nada, get: no, forget: nada },
    dav: { status: nada, connect: no, forget: nada, request: no },
    openIcs: async () => [],
    copias: { lista: async () => ({ lista: [], carpeta: '' }), ver: nada, hacer: no, restaurar: no, carpeta: nada, abrir: nada },
    apuntes: { propon: async () => [], elegir: nada, abrir: no },
    notas: { versiones: async () => [], version: nada, quita: nada, md: no, pdf: no },
    copiar: async t => { await navigator.clipboard.writeText(t); return true; },
    fallo: async x => console.error(x), diagnostico: async () => '', seguro: { reintenta: async () => location.reload() },
    enlace: async u => { if (/^https:\/\//i.test(u)) window.open(u, '_blank', 'noopener'); },
    estudio: nada, alOrdenar: () => {},
    atajos: { estado: nada, poner: nada, escucha: nada, captura: nada },
    escritorio: { estado: nada, poner: nada }
  };

  /* ---------- Sincronización ---------- */
  // El código de conexión es la dirección del script con ?clave=…  Se guarda solo en este iPhone.
  function destino(texto) {
    const u = new URL(String(texto).trim());
    if (u.protocol !== 'https:' || u.hostname !== 'script.google.com' || !u.pathname.endsWith('/exec') || !u.searchParams.get('clave')) throw new Error('No es un código de conexión de Panel 2027.');
    return u;
  }
  async function pide(cuerpo) {
    const u = destino(lee('conexion')), clave = u.searchParams.get('clave');
    // Sin cabeceras propias: así el navegador no hace la consulta previa, que Apps Script no contesta
    const r = await fetch(u.origin + u.pathname, { method: 'POST', body: JSON.stringify({ ...cuerpo, clave }), redirect: 'follow' });
    return r.json();
  }
  const almacen = { local: () => lee('panel'), ponLocal: d => pon('panel', d), base: () => lee('base'), ponBase: d => pon('base', d) };

  function estado(texto, mal) {
    const e = document.getElementById('nube'); if (!e) return;
    e.textContent = texto; e.classList.toggle('mal', !!mal); e.hidden = false;
    clearTimeout(e.t); if (!mal) e.t = setTimeout(() => { e.hidden = true; }, 2500);
  }
  function programa(ms) { sucio = true; clearTimeout(reloj); reloj = setTimeout(sincroniza, ms); }
  async function sincroniza() {
    if (ocupado || !lee('conexion')) return;
    ocupado = true; sucio = false;
    try {
      const antes = JSON.stringify(lee('calendario'));
      const r = await SINCRO.sincroniza({ almacen, pide, principal: false });
      if (r.estado === 'esperando') return estado('Falta sincronizar primero desde el PC', true);
      if (r.calendario) pon('calendario', r.calendario);
      pon('ultima', Date.now());
      // Con datos nuevos se vuelve a cargar, pero nunca mientras escribes
      if (r.cambia || JSON.stringify(r.calendario || null) !== antes) return recarga();
      estado('Sincronizado');
      if (r.estado === 'pendiente') programa(3000);
    } catch (e) {
      estado(navigator.onLine ? e.message : 'Sin conexión: se sincronizará después', true); sucio = true;
    } finally { ocupado = false; }
  }
  function recarga() {
    const a = document.activeElement;
    if (document.querySelector('dialog[open]') || a && (a.matches('input,textarea,select') || a.isContentEditable)) return setTimeout(recarga, 4000);
    location.reload();
  }

  function pideCodigo() {
    const d = document.createElement('form'); d.id = 'conectar';
    d.innerHTML = '<h1>Conecta tu iPhone</h1><p>Pega el código de conexión.</p><input type="url" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Código de conexión" required><p class="mal" role="alert"></p><button>Conectar</button>';
    d.onsubmit = ev => {
      ev.preventDefault();
      try { pon('conexion', destino(d.querySelector('input').value).href); d.remove(); estado('Sincronizando…'); sincroniza(); }
      catch (e) { d.querySelector('.mal').textContent = e.message; }
    };
    document.body.append(d);
  }

  addEventListener('DOMContentLoaded', () => {
    const n = document.createElement('button'); n.id = 'nube'; n.type = 'button'; n.hidden = true; n.onclick = () => sincroniza(); document.body.append(n);
    if (!lee('conexion')) pideCodigo(); else sincroniza();
    navigator.storage?.persist?.();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sincroniza(); else if (sucio) sincroniza(); });
  addEventListener('online', () => sincroniza());
  setInterval(() => { if (!document.hidden) sincroniza(); }, 60000);
  window.avisaPanel = x => avisar(x);
})();
