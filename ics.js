// Parser iCalendar + expansión de eventos recurrentes
const ICS = (() => {
  const DAY = 864e5;
  // La zona del PC puede cambiar con la app abierta (un viaje): se mira cada pocos segundos
  let zona = '', mirada = 0; const series = new Map();
  const aqui = () => { const t = Date.now(); if (Math.abs(t - mirada) > 3000) { mirada = t; const z = Intl.DateTimeFormat().resolvedOptions().timeZone; if (z !== zona) { zona = z; series.clear(); } } return zona; };
  // Un día no siempre dura 24 horas: lo que ocupa días enteros se cuenta en días de calendario
  const masDias = (t, n) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
  const fmtCache = {};
  function offset(t, tz) {
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
    const p = {}; f.formatToParts(new Date(t)).forEach(x => p[x.type] = x.value);
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(t / 1000) * 1000;
  }
  function zoned(y, mo, d, h, mi, s, tz) {
    const guess = Date.UTC(y, mo - 1, d, h, mi, s);
    try { let t = guess; for (let i = 0; i < 2; i++) t = guess - offset(t, tz); return t; }
    catch { return new Date(y, mo - 1, d, h, mi, s).getTime(); }
  }
  function parseDT(value, params) {
    const m = String(value).trim().match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/);
    if (!m) return null;
    const [, y, mo, d, h, mi, s, z] = m;
    if (h === undefined) return { ms: new Date(+y, +mo - 1, +d).getTime(), allDay: true };
    if (z) return { ms: Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s || 0)) };
    if (params && params.TZID) return { ms: zoned(+y, +mo, +d, +h, +mi, +(s || 0), params.TZID) };
    return { ms: new Date(+y, +mo - 1, +d, +h, +mi, +(s || 0)).getTime() };
  }
  function parseDur(v) {
    const m = String(v).match(/^(-)?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
    if (!m) return 0;
    const ms = ((+m[2] || 0) * 7 + (+m[3] || 0)) * DAY + (+m[4] || 0) * 36e5 + (+m[5] || 0) * 6e4 + (+m[6] || 0) * 1e3;
    return m[1] ? -ms : ms;
  }
  const unesc = s => String(s).replace(/\\([\\,;nN])/g, (_, c) => c === 'n' || c === 'N' ? '\n' : c);   // de una pasada: «C:\\notas» no lleva un salto de línea
  function splitProp(line) {
    let inQ = false, ci = -1;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') inQ = !inQ; else if (c === ':' && !inQ) { ci = i; break; }
    }
    if (ci < 0) return null;
    const parts = line.slice(0, ci).split(';');
    const name = parts.shift().toUpperCase();
    const params = {};
    parts.forEach(p => { const [k, ...v] = p.split('='); params[k.toUpperCase()] = v.join('=').replace(/"/g, ''); });
    return { name, params, value: line.slice(ci + 1) };
  }

  // Lo que la app no usa (enlace, invitados, disponibilidad…). Con `resto` se conserva tal cual para devolverlo al subir un cambio
  const PROPIAS = new Set(['UID', 'SUMMARY', 'LOCATION', 'DESCRIPTION', 'RRULE', 'DTSTART', 'DTEND', 'DURATION', 'RECURRENCE-ID', 'EXDATE', 'DTSTAMP', 'LAST-MODIFIED', 'BEGIN', 'END']);
  function parse(text, { resto = false } = {}) {
    const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
    let calName = '', cur = null, alarm = null; const raw = [];
    for (const line of lines) {
      if (line === 'BEGIN:VEVENT') { cur = { ex: [], alarms: [], x: [] }; alarm = null; continue; }
      if (cur && line === 'BEGIN:VALARM') { alarm = [line]; continue; }
      if (alarm) { alarm.push(line); if (line === 'END:VALARM') { cur.alarms.push(alarm.join('\r\n')); alarm = null; } continue; }
      if (line === 'END:VEVENT') { if (cur) raw.push(cur); cur = null; continue; }
      const p = splitProp(line); if (!p) continue;
      if (!cur) { if (p.name === 'X-WR-CALNAME') calName = unesc(p.value); continue; }
      if (resto && !PROPIAS.has(p.name) && !(p.name === 'STATUS' && /^cancelled$/i.test(p.value))) cur.x.push(line);
      switch (p.name) {
        case 'UID': cur.uid = p.value; break;
        case 'SUMMARY': cur.title = unesc(p.value); break;
        case 'LOCATION': cur.location = unesc(p.value); break;
        case 'DESCRIPTION': cur.notes = unesc(p.value); break;
        case 'STATUS': cur.status = p.value.toUpperCase(); break;
        case 'RRULE': cur.rrule = p.value; break;
        case 'DTSTART': cur.dtstart = parseDT(p.value, p.params); cur.tzid = p.params.TZID || ''; break;
        case 'DTEND': cur.dtend = parseDT(p.value, p.params); break;
        case 'DURATION': cur.dur = parseDur(p.value); break;
        case 'RECURRENCE-ID': cur.recId = parseDT(p.value, p.params); break;
        case 'EXDATE': p.value.split(',').forEach(v => { const d = parseDT(v, p.params); if (d) cur.ex.push(d.ms); }); break;
      }
    }
    const events = [], masters = {};
    for (const r of raw) {
      if (!r.dtstart) continue;
      if (r.status === 'CANCELLED') { if (r.recId) (r._cancel = true); else continue; }
      const allDay = !!r.dtstart.allDay;
      const start = r.dtstart.ms;
      let end = r.dtend ? r.dtend.ms : allDay ? masDias(start, Math.max(1, Math.round((r.dur || 0) / DAY))) : start + (r.dur || 0);
      if (end < start) end = start;
      const ev = { uid: r.uid || '', title: r.title || '(Sin título)', location: r.location || '', notes: r.notes || '', allDay, start, end, rrule: r.rrule || '', exdates: r.ex, recId: r.recId ? r.recId.ms : null, ovr: [], tzid: r.tzid || '', alarms: r.alarms || [], _cancel: !!r._cancel }; if (resto) ev.x = r.x;
      events.push(ev);
      if (!ev.recId && ev.rrule) masters[ev.uid] = ev;
    }
    const out = [];
    for (const e of events) {
      if (e.recId != null) { const m = masters[e.uid]; if (m) (e._cancel ? m.exdates : m.ovr).push(e.recId); if (e._cancel) continue; }
      delete e._cancel; out.push(e);
    }
    return { name: calName, events: out };
  }

  // ---- Recurrencia ----
  const WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  function parseRule(s) {
    const r = {}; s.split(';').forEach(kv => { const [k, v] = kv.split('='); if (k) r[k.toUpperCase()] = v; });
    r.interval = Math.max(1, +r.INTERVAL || 1);
    r.count = r.COUNT ? +r.COUNT : 0;
    const u = r.UNTIL ? parseDT(r.UNTIL, {}) : null;
    r.until = u ? (u.allDay ? masDias(u.ms, 1) - 1 : u.ms) : Infinity;
    r.byday = r.BYDAY ? r.BYDAY.split(',').map(x => { const m = x.match(/^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/); return m ? { n: m[1] ? +m[1] : 0, d: WD[m[2]] } : null; }).filter(Boolean) : [];
    r.bymd = r.BYMONTHDAY ? r.BYMONTHDAY.split(',').map(Number) : [];
    r.bymo = r.BYMONTH ? r.BYMONTH.split(',').map(Number) : [];
    r.pos = r.BYSETPOS ? r.BYSETPOS.split(',').map(Number).filter(Boolean) : []; r.wk = WD[r.WKST] ?? 1;
    return r;
  }
  const dd = (a, b) => Math.round((a - b) / DAY);
  const semana = (d, w) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() - w + 7) % 7));
  function matches(r, day, s) {
    const dow = day.getDay(), dom = day.getDate(), mo = day.getMonth(), dim = new Date(day.getFullYear(), mo + 1, 0).getDate();
    const mes = !r.bymo.length || r.bymo.includes(mo + 1), num = d => r.bymd.some(n => n > 0 ? n === d : dim + n + 1 === d);
    const sem = d => { const w = (dow + d - dom + 70) % 7; return r.byday.some(b => b.d === w && (!b.n || (b.n > 0 ? Math.ceil(d / 7) === b.n : Math.ceil((dim - d + 1) / 7) === -b.n))); };
    // Dentro del mes: por número, por día de la semana o por los dos a la vez; con BYSETPOS, solo «el primero» o «el último» de los que cumplen
    const enMes = d => r.bymd.length || r.byday.length ? (!r.bymd.length || num(d)) && (!r.byday.length || sem(d)) : d === s.getDate();
    const toca = () => { if (!enMes(dom)) return false; if (!r.pos.length) return true; const l = []; for (let d = 1; d <= dim; d++) if (enMes(d)) l.push(d); const i = l.indexOf(dom); return r.pos.some(p => i === (p > 0 ? p - 1 : l.length + p)); };
    switch (r.FREQ) {
      case 'DAILY': return dd(day, s) % r.interval === 0 && mes && (!r.bymd.length || num(dom)) && (!r.byday.length || r.byday.some(b => b.d === dow));
      case 'WEEKLY': return Math.round(dd(semana(day, r.wk), semana(s, r.wk)) / 7) % r.interval === 0 && mes && (r.byday.length ? r.byday.some(b => b.d === dow) : dow === s.getDay());
      case 'MONTHLY': return ((day.getFullYear() - s.getFullYear()) * 12 + mo - s.getMonth()) % r.interval === 0 && mes && toca();
      case 'YEARLY': return (day.getFullYear() - s.getFullYear()) % r.interval === 0 && (r.bymo.length ? mes : mo === s.getMonth()) && toca();
    }
    return false;
  }
  // Lo que no cambia de una serie: su regla, su primer día y, si acaba tras unas cuantas veces, cuándo es la última
  function serie(ev) {
    const aq = aqui(), k = ev.rrule + '|' + ev.start + '|' + (ev.allDay ? 1 : ev.tzid || ''), v = series.get(k); if (v) return v;
    const r = parseRule(ev.rrule); let far = null;
    // Una serie de otra zona horaria mantiene su hora de allí, también cuando los cambios de hora no coinciden.
    if (ev.tzid && !ev.allDay && ev.tzid !== aq) try { far = new Date(ev.start + offset(ev.start, ev.tzid)); } catch {}
    const s = far ? new Date(far.getUTCFullYear(), far.getUTCMonth(), far.getUTCDate(), far.getUTCHours(), far.getUTCMinutes(), far.getUTCSeconds()) : new Date(ev.start), slack = far ? DAY : 0, sDay = new Date(s.getFullYear(), s.getMonth(), s.getDate());
    const hora = d => ev.allDay ? +d : far ? zoned(d.getFullYear(), d.getMonth() + 1, d.getDate(), s.getHours(), s.getMinutes(), s.getSeconds(), ev.tzid) : new Date(d.getFullYear(), d.getMonth(), d.getDate(), s.getHours(), s.getMinutes(), s.getSeconds()).getTime();
    let hasta = r.until;
    if (r.FREQ && r.count) for (let d = sDay, n = 0, g = 0; g < 40000; g++, d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) { if (+d > r.until + slack) break; if (matches(r, d, sDay) && ++n === r.count) { hasta = Math.min(hasta, hora(d)); break; } }
    const x = { r, slack, sDay, hora, hasta }; if (series.size > 4000) series.clear(); series.set(k, x); return x;
  }
  function expand(ev, from, to) {
    if (!ev.rrule) return (ev.start < to && Math.max(ev.end, ev.start + 1) > from) ? [{ ev, start: ev.start, end: ev.end }] : [];
    const { r, slack, sDay, hora, hasta } = serie(ev); if (!r.FREQ) return [{ ev, start: ev.start, end: ev.end }];
    const dias = ev.allDay ? Math.max(1, Math.round((ev.end - ev.start) / DAY)) : 0, dur = dias ? dias * DAY + 36e5 : Math.max(0, ev.end - ev.start), ex = new Set([...(ev.exdates || []), ...(ev.ovr || [])]), out = [];
    const n = Math.floor((from - dur - slack - sDay) / DAY) - 2;   // la regla se comprueba día a día sin depender de los anteriores: se empieza cerca de lo que se pide
    let cur = n > 0 ? new Date(sDay.getFullYear(), sDay.getMonth(), sDay.getDate() + n) : sDay;
    for (let g = 0; g < 40000 && +cur < to + slack && +cur <= hasta + slack; g++, cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1)) {
      if (!matches(r, cur, sDay)) continue;
      const st = hora(cur); if (st > hasta) break; const en = dias ? masDias(st, dias) : st + dur;
      if (Math.max(en, st + 1) > from && st < to && !ex.has(st)) out.push({ ev, start: st, end: en });
    }
    return out;
  }
  // Cuándo acaba del todo; una serie sin final no acaba nunca
  const ultimo = ev => { if (!ev.rrule) return ev.end; const { hasta } = serie(ev); return hasta === Infinity ? Infinity : hasta + Math.max(0, ev.end - ev.start); };

  // ---- Generación de iCalendar ----
  const p2 = n => String(n).padStart(2, '0');
  const fmtZ = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const fmtDate = ms => { const d = new Date(ms); return d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()); };
  function fmtTz(ms, tz) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const q = {}; f.formatToParts(new Date(ms)).forEach(x => q[x.type] = x.value);
    return q.year + q.month + q.day + 'T' + q.hour + q.minute + q.second;
  }
  const escT = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  // Líneas de 75 bytes como mucho, sin partir nunca una letra ni un emoji
  const fold = l => { if (l.length < 25 || /^[\x20-\x7e]{0,75}$/.test(l)) return l; let o = '', n = 0; for (const c of l) { const k = c.codePointAt(0), b = k < 128 ? 1 : k < 2048 ? 2 : k < 65536 ? 3 : 4; if (n + b > 74) { o += '\r\n '; n = 1; } o += c; n += b; } return o; };
  const CET = ['Europe/Madrid', 'Europe/Paris', 'Europe/Berlin', 'Europe/Rome', 'Europe/Amsterdam', 'Europe/Brussels', 'Europe/Lisbon_'];
  const vtz = tz => ['BEGIN:VTIMEZONE', 'TZID:' + tz, 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE'];
  // El punto del mapa del iPhone solo se devuelve si sigue siendo el del lugar escrito
  const llano = t => String(t || '').replace(/\\n/gi, ' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const delLugar = ev => l => { if (!/^X-APPLE-STRUCTURED-LOCATION/i.test(l)) return true; const t = llano((/X-TITLE="?([^":;]*)/i.exec(l) || [])[1]), q = llano(ev.location); return !!q && (!t || q.includes(t) || t.includes(q)); };
  function build(events, calName) {
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Calendario//ES', 'CALSCALE:GREGORIAN'];
    const tzs = new Set();
    const body = [];
    for (const ev of events) {
      const tz = ev.allDay ? '' : (ev.tzid || (ev.rrule ? aqui() : ''));
      const dt = (name, ms) => {
        if (ev.allDay) return name + ';VALUE=DATE:' + fmtDate(ms);
        if (tz) { try { const v = fmtTz(ms, tz); tzs.add(tz); return name + ';TZID=' + tz + ':' + v; } catch {} }
        return name + ':' + fmtZ(ms);
      };
      body.push('BEGIN:VEVENT', 'UID:' + ev.uid, 'DTSTAMP:' + fmtZ(Date.now()));
      if (ev.recId != null) body.push(dt('RECURRENCE-ID', ev.recId));
      body.push(dt('DTSTART', ev.start));
      if (ev.end > ev.start || ev.allDay) body.push(dt('DTEND', ev.allDay && ev.end <= ev.start ? masDias(ev.start, 1) : ev.end));
      body.push('SUMMARY:' + escT(ev.title));
      if (ev.location) body.push('LOCATION:' + escT(ev.location));
      if (ev.notes) body.push('DESCRIPTION:' + escT(ev.notes));
      if (ev.rrule) body.push('RRULE:' + ev.rrule);
      (ev.exdates || []).forEach(x => body.push(dt('EXDATE', x)));
      (ev.x || []).filter(delLugar(ev)).forEach(l => body.push(l));
      (ev.alarms || []).forEach(a => body.push(...a.split('\r\n')));
      body.push('END:VEVENT');
    }
    tzs.forEach(tz => { if (CET.includes(tz)) lines.push(...vtz(tz)); });
    return [...lines, ...body, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }
  // Cómo se enseña un título, sin cambiar el dato: «Examen:» aparte y, en las clases que llegan por enlace, el código de la asignatura detrás del nombre.
  const EXA = /^\s*ex[aàá]m(?:en|ens|enes)?\s*(?::|-|–|\bde\b|\bd')\s*/i, CLASE = /^([A-Z]{2,4}\d{3,5})(?:-([A-Z]{1,3}\d{0,2})|\s*\(([A-Z]{2,4})\))?\s+(\S.*?)[\s-]*$/;
  const GRUPO = /^\s*[A-Z]{2,4}\d{3,5}(?:-[A-Z]{1,3}\d{1,2}|\s*\([A-Z]{2,4}\))\s/;
  function titulo(texto, enlace) {
    const exa = EXA.test(texto || ''); let nombre = exa ? texto.replace(EXA, '').trim() : texto || '', clave = '', grupo = '';
    const m = (enlace || GRUPO.test(nombre)) && CLASE.exec(nombre.trim());   // también las clases importadas de un archivo, que llevan su grupo: EI1011-TE2
    if (m) {
      grupo = m[2] || m[3] || ''; clave = m[1] + (m[2] ? '-' + m[2] : m[3] ? ` (${m[3]})` : ''); nombre = m[4];
      const r = /^(.+?)\s*\(([^()]+)\)$/.exec(nombre); if (r && r[1].includes(r[2])) nombre = r[1];   // «Ampliació de Matemàtiques (Matemàtiques)»
    }
    return { exa, clave, grupo, nombre: exa || m ? nombre.slice(0, 1).toUpperCase() + nombre.slice(1) || 'Examen' : nombre };
  }
  return { parse, expand, ultimo, build, titulo };
})();
if (typeof module !== 'undefined') module.exports = ICS;
