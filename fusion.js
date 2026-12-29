// Fusión a tres bandas de los datos del panel: base (lo último sincronizado), local y remoto.
// La usan el iPhone y el PC. Si los dos cambiaron el mismo dato, gana el del aparato que sincroniza.
(function (raiz) {
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const canon = x => Array.isArray(x) ? x.map(canon) : obj(x) ? Object.fromEntries(Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => [k, canon(x[k])])) : x;
  const igual = (a, b) => a === b || JSON.stringify(canon(a)) === JSON.stringify(canon(b));
  const conId = l => Array.isArray(l) && l.every(x => obj(x) && x.id != null);
  const ENTEROS = new Set(['run']);   // el cronómetro va entero: mezclar sus campos no tiene sentido

  function fusion(b, l, r, clave) {
    if (igual(l, r)) return l;
    if (igual(b, l)) return r;
    if (igual(b, r)) return l;
    if (ENTEROS.has(clave)) return l;
    if (obj(l) && obj(r)) {
      const o = {}, base = obj(b) ? b : {};
      for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
        const v = fusion(base[k], l[k], r[k], k);
        if (v !== undefined) o[k] = v;
      }
      return o;
    }
    if (conId(l) && conId(r)) {
      const mapa = x => new Map((conId(x) ? x : []).map(i => [i.id, i]));
      const mb = mapa(b), ml = mapa(l), mr = mapa(r), res = [];
      for (const id of new Set([...ml.keys(), ...mr.keys()])) {
        const x = mb.get(id), y = ml.get(id), z = mr.get(id);
        if (y !== undefined && z !== undefined) res.push(fusion(x, y, z));
        // Solo está en un lado: es nuevo, o se borró en el otro. Si además se había cambiado, se conserva.
        else if (x === undefined || !igual(x, y === undefined ? z : y)) res.push(y === undefined ? z : y);
      }
      return res;
    }
    if (Array.isArray(l) && Array.isArray(r) && Array.isArray(b) && l.length === r.length && l.length === b.length && l.every(obj))
      return l.map((x, i) => fusion(b[i], x, r[i]));
    return l !== undefined ? l : r;
  }

  const api = { fusion, igual };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.FUSION = api;
})(typeof globalThis === 'object' ? globalThis : this);
