// Arranque seguro: no usa nada del resto de la app, por si el fallo está ahí. Ofrece volver a intentarlo o recuperar una copia.
(() => {
  const $ = i => document.getElementById(i), main = $('main'), MOT = { diaria: 'copia del día', actualizacion: 'antes de actualizar', restauracion: 'antes de restaurar', manual: 'hecha a mano' };
  const e = (t, p = {}, ...h) => { const x = document.createElement(t); for (const k in p) k === 'c' ? x.className = p[k] : k === 'onclick' ? x.onclick = p[k] : x.setAttribute(k, p[k]); x.append(...h); return x; }, b = (t, c, f) => e('button', { c: 'btn ' + c, type: 'button', onclick: f }, t);
  const di = t => { $('seg-d').textContent = t; }, cuando = t => new Date(t).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const lista = e('div', { c: 'rescate-l', role: 'list', 'aria-label': 'Copias de seguridad' });
  main.append(e('section', { c: 'tar rescate' }, e('h1', {}, 'Panel 2027 no ha podido abrirse'), e('p', { c: 'sec' }, 'Lo he intentado varias veces seguidas y ha fallado. Tus datos siguen en este PC: no se ha borrado nada.'),
    e('div', { c: 'acc' }, b('Volver a intentarlo', 'pri', () => { di('Abriendo…'); api.seguro.reintenta(); }), b('Copiar diagnóstico', '', async () => { try { await api.copiar(await api.diagnostico()); di('Copiado. No lleva textos, enlaces ni contraseñas.'); } catch { di('No se ha podido copiar.'); } })),
    e('h2', {}, '¿Vuelve a fallar? Prueba con una copia'), e('p', { c: 'sec' }, 'Antes de cambiar nada se guarda lo que hay ahora, así que se puede deshacer.'), lista, e('div', { c: 'acc' }, b('Abrir la carpeta de las copias', 'fan', () => api.copias.abrir())), e('p', { id: 'seg-d', role: 'status', c: 'sec' })));
  (async () => {
    let l = []; try { l = (await api.copias.lista()).lista.slice(0, 6); } catch {} if (!l.length) lista.append(e('p', { c: 'sec' }, 'Todavía no hay ninguna copia.'));
    for (const c of l) { let r; try { r = (await api.copias.ver(c.id))?.recuento; } catch {} if (!r) continue; let seguro = false;
      const q = b('Recuperar', 'p', async () => { if (!seguro) { seguro = true; q.textContent = 'Sí, recuperar esta'; q.classList.add('pri'); return; } q.disabled = true; di('Recuperando…'); try { await api.copias.restaurar(c.id); } catch { q.disabled = false; di('Esta copia no se puede leer. Prueba con otra.'); } });
      lista.append(e('div', { c: 'fila alta', role: 'listitem' }, e('span', { c: 'g' }, e('b', {}, cuando(c.fecha)), e('span', { c: 'ter' }, ` ${MOT[c.motivo] || ''}. ${r.dias} días, ${r.notas} notas y ${r.eventos} eventos`)), q)); }
  })(); main.querySelector('button').focus();
})();
