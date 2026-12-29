// Compara un calendario leído de un enlace o un .ics con lo que ya hay y calcula solo las diferencias.
const ENLACE = (() => {
  // Google guarda el UID original en base32hex, con «_» delante: así se reconocen las clases exportadas desde Google.
  const A = '0123456789abcdefghijklmnopqrstuv';
  function realUid(uid) {
    const m = /^_([0-9a-v]+)(?:@.*)?$/.exec(uid || ''); if (!m) return uid || '';
    let b = 0, n = 0, o = '';
    for (const c of m[1]) { b = (b << 5 | A.indexOf(c)) & 0xffff; n += 5; if (n >= 8) { n -= 8; o += String.fromCharCode(b >> n & 255); } }
    return /^[\x20-\x7e]{6,}$/.test(o) ? o : uid;
  }
  const FIELDS = ['title', 'location', 'notes', 'allDay', 'start', 'end', 'rrule', 'recId', 'exdates', 'ovr'];
  const norm = (e, k) => { const v = e[k]; return Array.isArray(v) || k === 'exdates' || k === 'ovr' ? JSON.stringify([...new Set(v || [])].sort()) : k === 'recId' ? String(v ?? '') : typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : v ?? ''; };
  const same = (a, b) => FIELDS.every(k => norm(a, k) === norm(b, k));
  const last = e => e.rrule ? Infinity : e.end;
  // have: eventos actuales del calendario; got: los del enlace.
  // Los eventos sin uid los creó el usuario en la app: nunca se tocan.
  function diff(have, got, now) {
    const mine = have.filter(e => e.uid), left = new Set(mine), pair = new Map();
    const by = key => { const m = new Map(); for (const e of left) { const k = key(e); if (!m.has(k)) m.set(k, []); m.get(k).push(e); } for (const p of got) { if (pair.has(p)) continue; const l = m.get(key(p)); const e = l && l.shift(); if (e) { pair.set(p, e); left.delete(e); } } };
    by(e => realUid(e.uid) + '|' + (e.recId ?? '') + '|' + e.start);       // mismo evento
    by(e => realUid(e.uid) + '|' + (e.recId ?? ''));                        // mismo evento, movido
    by(e => [norm(e, 'title'), e.start, e.end, norm(e, 'location')].join('|'));   // la UJI cambió el identificador
    const add = [], change = [], relabel = []; let equal = 0;
    for (const p of got) {
      const e = pair.get(p);
      if (!e) add.push(p);
      else if (same(e, p)) { equal++; if (realUid(e.uid) !== realUid(p.uid)) relabel.push([e, p]); }
      else change.push([e, p]);
    }
    // Algunos enlaces solo publican de hoy en adelante: lo ya pasado y anterior a lo primero que traen se conserva.
    const first = got.reduce((m, p) => Math.min(m, p.start), Infinity);
    const remove = [...left].filter(e => !(last(e) <= now && last(e) <= first));
    const up = l => l.filter(e => last(e) > now).length, before = up(mine), after = up(got);
    return { add, change, remove, relabel, equal, matched: pair.size, before: mine.length, suspicious: before > 10 && after < before / 2, upcoming: [before, after] };
  }
  const COPY = ['title', 'location', 'notes', 'allDay', 'start', 'end', 'rrule', 'exdates', 'ovr', 'recId', 'tzid', 'alarms', 'uid'];
  function apply(S, calId, d, uid) {
    const put = (e, p) => COPY.forEach(k => { e[k] = p[k]; });
    d.change.forEach(([e, p]) => put(e, p)); d.relabel.forEach(([e, p]) => { e.uid = p.uid; });
    if (d.remove.length) { const no = new Set(d.remove); S.events = S.events.filter(e => !no.has(e)); }
    d.add.forEach(p => S.events.push({ ...p, id: uid(), calId }));
    return d.add.length + d.change.length + d.remove.length;
  }
  const n = (k, a, b) => k ? k + ' ' + (k === 1 ? a : b) : '';
  const say = d => [n(d.add.length, 'nuevo', 'nuevos'), n(d.change.length, 'cambiado', 'cambiados'), n(d.remove.length, 'eliminado', 'eliminados')].filter(Boolean).join(', ') || 'sin cambios';
  // Un archivo cortado o vacío nunca debe sustituir a lo que ya hay.
  function check(text) {
    const t = String(text).trim();
    if (!t) throw new Error('El servidor devolvió una respuesta vacía.');
    if (!/^\uFEFF?BEGIN:VCALENDAR/i.test(t)) throw new Error('La respuesta no es un calendario iCal.');
    const c = re => (t.match(re) || []).length;
    if (!/END:VCALENDAR$/i.test(t) || c(/^BEGIN:VEVENT\s*$/gim) !== c(/^END:VEVENT\s*$/gim)) throw new Error('El calendario llegó incompleto.');
    return t;
  }
  return { diff, apply, say, check, realUid };
})();
if (typeof module !== 'undefined') module.exports = ENLACE;
