// Cliente CalDAV (iCloud) con sincronización bidireccional.
// `request` es una función inyectada: ({method,url,headers,body}) => {status, headers(minúsculas), text}
const DAV = (() => {
  const ICSm = typeof ICS !== 'undefined' ? ICS : require('./ics.js');

  /* ---------- XML mínimo (ignora prefijos de espacio de nombres) ---------- */
  const letra = n => n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
  const decode = s => s.replace(/&#(\d+);/g, (_, n) => letra(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => letra(parseInt(n, 16)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  function parseXML(s) {
    const root = { name: '#root', children: [], text: '' }, stack = [root];
    const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<\/([\w:.-]+)\s*>|<([\w:.-]+)((?:\s[^<>]*?)?)(\/?)>|([^<]+)/g;
    let m;
    while ((m = re.exec(s))) {
      if (m[1] !== undefined) stack[stack.length - 1].text += m[1];
      else if (m[2]) { if (stack.length > 1) stack.pop(); }
      else if (m[3]) { const n = { name: m[3].replace(/^.*:/, ''), attrs: m[4] || '', children: [], text: '' }; stack[stack.length - 1].children.push(n); if (!m[5]) stack.push(n); }
      else if (m[6] !== undefined) stack[stack.length - 1].text += decode(m[6]);
    }
    return root;
  }
  const kids = (n, name) => n.children.filter(c => c.name === name);
  const kid = (n, name) => n.children.find(c => c.name === name);
  const descend = (n, name) => { for (const c of n.children) { if (c.name === name) return c; const r = descend(c, name); if (r) return r; } return null; };
  const txt = n => n ? n.text.trim() : '';
  function multistatus(xml) {
    const ms = descend(parseXML(xml), 'multistatus'); if (!ms) return [];
    return kids(ms, 'response').map(r => {
      const props = {};
      kids(r, 'propstat').forEach(ps => {
        if (/\s2\d\d(\s|$)/.test(' ' + txt(kid(ps, 'status')) + ' ')) { const p = kid(ps, 'prop'); if (p) p.children.forEach(c => props[c.name] = c); }
      });
      return { href: txt(kid(r, 'href')), props };
    });
  }
  const NS = 'xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav" xmlns:cs="http://calendarserver.org/ns/" xmlns:ic="http://apple.com/ns/ical/"';
  const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // iCloud responde 400 a nombres de archivo con «@»: solo letras, números y guiones,
  // más un resumen del UID para que dos eventos distintos no compartan nombre.
  function fileName(uid) {
    let h1 = 2166136261, h2 = 5381;
    for (let i = 0; i < uid.length; i++) { const c = uid.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = (Math.imul(h2, 33) + c) >>> 0; }
    return uid.replace(/[^A-Za-z0-9-]/g, '').slice(0, 32) + '-' + h1.toString(16) + h2.toString(16) + '.ics';
  }
  function createClient(request, ctx) {
    const dav = (method, url, o = {}) => {
      const headers = { ...(o.headers || {}) };
      if (o.depth !== undefined) headers.Depth = String(o.depth);
      if (o.body && !headers['Content-Type']) headers['Content-Type'] = 'application/xml; charset=utf-8';
      return request({ method, url, headers, body: o.body });
    };
    const ok = r => r.status >= 200 && r.status < 300;

    async function discover(base = 'https://caldav.icloud.com/') {
      let r = await dav('PROPFIND', base, { depth: 0, body: `<d:propfind ${NS}><d:prop><d:current-user-principal/></d:prop></d:propfind>` });
      if (r.status === 401) throw new Error('Usuario o contraseña incorrectos. Pulsa el icono de persona (arriba) y pon una contraseña de app nueva.');
      if (r.status !== 207) throw new Error('iCloud respondió ' + r.status + ' al buscar la cuenta.');
      const pr = descend(parseXML(r.text), 'current-user-principal');
      const ph = pr && txt(descend(pr, 'href')); if (!ph) throw new Error('No se encontró la cuenta de iCloud.');
      const principal = new URL(ph, base).href;
      r = await dav('PROPFIND', principal, { depth: 0, body: `<d:propfind ${NS}><d:prop><c:calendar-home-set/></d:prop></d:propfind>` });
      if (r.status !== 207) throw new Error('iCloud respondió ' + r.status + ' al buscar tus calendarios.');
      const hs = descend(parseXML(r.text), 'calendar-home-set');
      const hh = hs && txt(descend(hs, 'href')); if (!hh) throw new Error('No se encontró la carpeta de calendarios.');
      return { principal, home: new URL(hh, principal).href };
    }

    async function listCalendars(home) {
      const r = await dav('PROPFIND', home, { depth: 1, body: `<d:propfind ${NS}><d:prop><d:resourcetype/><d:displayname/><cs:getctag/><ic:calendar-color/><c:supported-calendar-component-set/></d:prop></d:propfind>` });
      if (r.status !== 207) throw new Error('No se pudo leer la lista de calendarios (' + r.status + ').');
      const out = [];
      for (const x of multistatus(r.text)) {
        const rt = x.props.resourcetype; if (!rt || !descend(rt, 'calendar')) continue;
        const comps = x.props['supported-calendar-component-set'];
        if (comps && kids(comps, 'comp').length && !kids(comps, 'comp').some(c => /VEVENT/i.test(c.attrs))) continue;   // p. ej. recordatorios (solo VTODO)
        const color = txt(x.props['calendar-color']);
        out.push({ url: new URL(x.href, home).href, name: txt(x.props.displayname) || 'Calendario', color: color ? color.slice(0, 7) : '', ctag: txt(x.props.getctag) });
      }
      return out;
    }

    async function fetchEvents(calUrl, desde) {
      const from = new Date(desde).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
      const r = await dav('REPORT', calUrl, { depth: 1, body: `<c:calendar-query ${NS}><d:prop><d:getetag/><c:calendar-data/></d:prop><c:filter><c:comp-filter name="VCALENDAR"><c:comp-filter name="VEVENT"><c:time-range start="${from}"/></c:comp-filter></c:comp-filter></c:filter></c:calendar-query>` });
      if (r.status !== 207) throw new Error('No se pudieron leer los eventos (' + r.status + ').');
      const res = [];
      for (const x of multistatus(r.text)) {
        const data = txt(x.props['calendar-data']), href = new URL(x.href, calUrl).href; if (!x.href || href === calUrl) continue;
        try { if (!data) throw 0; res.push({ href, etag: txt(x.props.getetag), events: ICSm.parse(data, { resto: true }).events }); } catch { res.push({ href, roto: true }); }   // no se entiende: existe, así que lo de aquí se queda como está
      }
      return res;
    }

    async function pool(items, n, fn) {
      let i = 0;
      await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const it = items[i++]; await fn(it); } }));
    }

    async function syncCalendar(S, cal, stats) {
      const base = cal.dav.url;
      // 1) borrados locales pendientes
      for (const t of S.tombstones.filter(t => t.calId === cal.id)) {
        if (!S.tombstones.includes(t)) continue;   // deshecho mientras se borraban los anteriores
        const r = await dav('DELETE', t.href, { headers: t.etag ? { 'If-Match': t.etag } : {} });
        if (![200, 204, 404, 412].includes(r.status)) { stats.errors.push('borrar: ' + r.status); continue; }
        const i = S.tombstones.indexOf(t);
        if (i >= 0) { S.tombstones.splice(i, 1); stats.deleted++; }
        else S.events.filter(e => e.calId === cal.id && e.href === t.href).forEach(e => { e.etag = null; e.dirty = true; });   // deshecho durante el borrado: se vuelve a crear
      }
      // 2) traer lo del servidor
      const desde = Date.now() - 400 * 864e5, server = await fetchEvents(base, desde);
      const local = new Map();
      S.events.filter(e => e.calId === cal.id && e.href).forEach(e => { if (!local.has(e.href)) local.set(e.href, []); local.get(e.href).push(e); });
      const seen = new Set(), fresh = [], drop = new Set(), borrado = new Set(S.tombstones.filter(t => t.calId === cal.id).map(t => t.href));
      for (const sr of server) {
        seen.add(sr.href); if (sr.roto || borrado.has(sr.href)) continue;   // borrado aquí mientras llegaba la respuesta: sale en la próxima
        const lg = local.get(sr.href);
        if (lg) {
          const same = lg[0].etag && lg[0].etag === sr.etag;
          if (same) {   // lo que la app no usa se apunta la primera vez, para no perderlo al subir un cambio
            for (const e of lg) if (!e.x) { const p = sr.events.find(p => (p.recId ?? null) === (e.recId ?? null)); e.x = p ? p.x : []; stats.tocado = true; }
            continue;
          }
          if (lg.some(e => e.dirty)) stats.conflicts++;
          lg.forEach(e => drop.add(e));
        }
        sr.events.forEach(p => fresh.push({ ...p, id: `${cal.id}:${sr.href}:${p.recId || ''}`, calId: cal.id, href: sr.href, etag: sr.etag, dirty: false }));
        stats.pulled++;
      }
      for (const [href, lg] of local) {
        if (seen.has(href)) continue;
        if (lg.some(e => e.dirty)) lg.forEach(e => { e.etag = null; });   // se vuelve a crear
        else if (lg.every(e => ICSm.ultimo(e) < desde)) continue;   // anterior a lo que se pide a iCloud: no viene, pero no se ha borrado
        else { lg.forEach(e => drop.add(e)); stats.removed++; }
      }
      if (drop.size) S.events = S.events.filter(e => !drop.has(e));
      S.events.push(...fresh);
      // 3) subir lo modificado
      const hrefs = new Set();
      for (const e of S.events) {
        if (e.calId !== cal.id || !e.dirty) continue;
        if (!e.uid) e.uid = ctx.uid() + '@calendario';
        if (!e.href) e.href = new URL(fileName(e.uid), base).href;
        hrefs.add(e.href);
      }
      const mios = href => S.events.filter(e => e.calId === cal.id && e.href === href), foto = l => JSON.stringify(l.map(({ id, etag, dirty, ...e }) => e));
      await pool([...hrefs], 4, async href => {
        for (let v = 0; v < 3; v++) {   // si se cambia mientras viaja, se envía otra vez
          const evs = mios(href); if (!evs.length) return;   // borrado antes de llegarle el turno
          const etag = evs[0].etag, antes = foto(evs), body = ICSm.build(evs, cal.name);
          const put = h => dav('PUT', href, { body, headers: { 'Content-Type': 'text/calendar; charset=utf-8', ...h } });
          let r = await put(etag ? { 'If-Match': etag } : { 'If-None-Match': '*' });
          if (r.status === 412 && !etag) r = await put({});
          if (r.status === 412) { stats.conflicts++; return; }
          if (!ok(r)) { stats.errors.push('subir «' + evs[0].title + '»: ' + r.status); return; }
          const ahora = mios(href), igual = foto(ahora) === antes, nuevo = r.headers.etag || null; if (!v) stats.pushed++;
          ahora.forEach(e => { e.etag = nuevo; if (igual) e.dirty = false; });
          S.tombstones.forEach(t => { if (t.calId === cal.id && t.href === href) t.etag = nuevo; });   // borrado mientras viajaba: la próxima lo quita
          if (igual) return;
        }
      });
      return !server.some(x => x.roto);   // si algo no se ha entendido, la próxima vez se vuelve a pedir
    }

    async function syncAll(S) {
      S.tombstones = S.tombstones || [];
      const stats = { pulled: 0, pushed: 0, deleted: 0, removed: 0, conflicts: 0, errors: [] };
      if (!S.dav.home) S.dav.home = (await discover()).home;
      let remote;
      try { remote = await listCalendars(S.dav.home); }
      catch (e) { S.dav.home = (await discover()).home; remote = await listCalendars(S.dav.home); }
      for (const rc of remote) {
        if ((S.dav.ignore || []).includes(rc.url)) continue;
        let cal = S.calendars.find(c => c.dav && c.dav.url === rc.url);
        if (!cal) { cal = { id: ctx.uid(), name: rc.name, color: rc.color || ctx.color(), visible: true, dav: { url: rc.url } }; S.calendars.push(cal); stats.newCalendars = (stats.newCalendars || 0) + 1; }
        cal.dav.gone = false; cal.dav.ct = rc.ctag;
        if (cal.dav.n !== undefined && cal.dav.n !== rc.name) { cal.name = rc.name; stats.tocado = true; } cal.dav.n = rc.name;   // si le cambias el nombre en el iPhone, aquí también
      }
      const urls = new Set(remote.map(r => r.url));
      for (const cal of S.calendars.filter(c => c.dav)) {
        if (!urls.has(cal.dav.url)) { if (!cal.dav.gone) stats.tocado = true; cal.dav.gone = true; continue; }
        if (cal.dav.gone) cal.dav.gone = false;
        // Si iCloud dice que nada ha cambiado y aquí no hay nada por subir, no se vuelve a bajar entero. Cada seis horas, por si acaso, sí
        const ct = cal.dav.ct, antes = stats.errors.length, pend = S.tombstones.some(t => t.calId === cal.id) || S.events.some(e => e.dirty && e.calId === cal.id); delete cal.dav.ct;
        if (ct && ct === cal.dav.ctag && !pend && Math.abs(Date.now() - (cal.dav.visto || 0)) < 216e5) continue;
        try { const entero = await syncCalendar(S, cal, stats); if (entero && stats.errors.length === antes) { cal.dav.ctag = ct; cal.dav.visto = Date.now(); } } catch (e) { stats.errors.push(cal.name + ': ' + (e.message || e)); }
      }
      S.dav.lastSync = Date.now();
      return stats;
    }

    // Crea un calendario nuevo en iCloud y marca sus eventos para subirlos
    async function uploadCalendar(S, cal) {
      if (!S.dav.home) S.dav.home = (await discover()).home;
      const url = new URL(ctx.uid() + '/', S.dav.home).href;
      const col = (cal.color || '#007aff').toUpperCase() + 'FF';
      const r = await dav('MKCALENDAR', url, { body: `<c:mkcalendar ${NS}><d:set><d:prop><d:displayname>${xmlEsc(cal.name)}</d:displayname><ic:calendar-color>${col}</ic:calendar-color><c:supported-calendar-component-set><c:comp name="VEVENT"/></c:supported-calendar-component-set></d:prop></d:set></c:mkcalendar>` });
      if (r.status !== 201 && !ok(r)) throw new Error('iCloud no permitió crear el calendario (' + r.status + ').');
      cal.dav = { url };
      S.events.filter(e => e.calId === cal.id).forEach(e => { e.href = null; e.etag = null; e.dirty = true; if (!e.uid) e.uid = ctx.uid() + '@calendario'; });
    }

    return { discover, listCalendars, syncAll, syncCalendar, uploadCalendar };
  }
  return { createClient, parseXML, multistatus, fileName };
})();
if (typeof module !== 'undefined') module.exports = DAV;
