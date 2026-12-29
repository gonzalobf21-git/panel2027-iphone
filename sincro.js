// Ciclo de sincronización con el script de Google. Lo usan el iPhone y el PC.
// Solo el PC puede crear el documento inicial: así un iPhone recién instalado nunca pisa los datos.
(function (raiz) {
  const { fusion, igual } = typeof module === 'object' && module.exports ? require('./fusion.js') : raiz.FUSION;

  // almacen: { local(), ponLocal(d), base(), ponBase(d) }   pide(cuerpo) -> respuesta del script
  async function sincroniza({ almacen, pide, principal }) {
    for (let intento = 0; intento < 4; intento++) {
      const r = await pide({ op: 'leer' });
      if (!r.ok) throw new Error(r.error || 'El script de Google ha rechazado la petición.');
      const local = almacen.local(), base = almacen.base();
      if (!r.panel && !principal) return { estado: 'esperando', calendario: r.calendario };
      let junto;
      if (!r.panel) junto = local;
      else if (!base) junto = principal && local ? fusion(undefined, local, r.panel) : r.panel;
      else junto = fusion(base, local, r.panel);
      if (!junto) return { estado: 'esperando', calendario: r.calendario };
      if (!r.panel || !igual(junto, r.panel)) {
        const w = await pide({ op: 'escribir', version: r.version, panel: junto });
        if (w.conflicto) continue;   // el otro aparato ha escrito entre medias: se vuelve a leer
        if (!w.ok) throw new Error(w.error || 'No se ha podido guardar en Google.');
      }
      // Lo escrito aquí mientras se sincronizaba no se pierde
      const ahora = almacen.local(), final = igual(ahora, local) ? junto : fusion(local, ahora, junto);
      const cambia = !igual(final, ahora);
      almacen.ponBase(junto);
      if (cambia) almacen.ponLocal(final);
      return { estado: igual(final, junto) ? 'al-dia' : 'pendiente', cambia, calendario: r.calendario };
    }
    throw new Error('Los dos aparatos están guardando a la vez. Se reintentará.');
  }

  const api = { sincroniza };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.SINCRO = api;
})(typeof globalThis === 'object' ? globalThis : this);
