/* Guardado local en IndexedDB (soporta fotos). Una base por usuario, más una
   base «del dispositivo» para quien no inicia sesión.
   meta = { id, base: última revisión del servidor, sucio, borrado, env, subidas }
   indice = datos breves de cada informe, sin imágenes: la lista se abre sin leer las fotos.
   Si lleva «nube», el informe existe en la cuenta (en esa revisión) y aún no se ha descargado. */
window.ALMACEN = (function () {
  const NOMBRE = 'informes-conectate', abiertas = new Map(), cerradas = new Set();
  const breve = ({ id, numero, titulo, proyecto, estado, fecha, mod, tipo, tecnico, cliente }) => ({ id, numero, titulo, proyecto, estado, fecha, mod, tipo, tecnico, cliente: { empresa: cliente?.empresa || '' } });
  const pide = (q, fn) => { q.onsuccess = () => fn(q.result); };
  const nombre = uid => NOMBRE + (uid ? '-' + uid : '');
  function abrir(uid) {
    const n = nombre(uid);
    /* Tras cerrar sesión, un guardado rezagado no debe volver a crear la base. */
    if (cerradas.has(n)) return Promise.reject(new Error('sesión cerrada'));
    if (!abiertas.has(n)) {
      const p = new Promise((ok, mal) => {
        const q = indexedDB.open(n, 3);
        q.onupgradeneeded = () => {
          const nuevo = !q.result.objectStoreNames.contains('indice');
          ['informes', 'meta', 'indice'].forEach(s => { if (!q.result.objectStoreNames.contains(s)) q.result.createObjectStore(s, { keyPath: 'id' }); });
          if (nuevo) { const x = q.transaction.objectStore('indice'); pide(q.transaction.objectStore('informes').openCursor(), c => { if (c) { x.put(breve(c.value)); c.continue(); } }); }
        };
        q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); abiertas.delete(n); }; ok(q.result); };
        q.onerror = () => mal(q.error);
      });
      p.catch(() => abiertas.delete(n)); abiertas.set(n, p);
    }
    return abiertas.get(n);
  }
  /* fn(informes, meta, salida, indice) corre dentro de una sola transacción. */
  async function tx(uid, modo, fn) {
    const d = await abrir(uid);
    return new Promise((ok, mal) => {
      const t = d.transaction(['informes', 'meta', 'indice'], modo), sal = {};
      t.oncomplete = () => ok(sal.v); t.onerror = t.onabort = () => mal(t.error);
      fn(t.objectStore('informes'), t.objectStore('meta'), v => { sal.v = v; }, t.objectStore('indice'));
    });
  }
  const de = uid => ({
    lista: () => tx(uid, 'readonly', (i, m, r) => pide(i.getAll(), r)),
    indice: () => tx(uid, 'readonly', (i, m, r, x) => pide(x.getAll(), r)),
    leer: id => tx(uid, 'readonly', (i, m, r) => pide(i.get(id), r)),
    metas: () => tx(uid, 'readonly', (i, m, r) => pide(m.getAll(), r)),
    guardar: r => tx(uid, 'readwrite', (i, m, s, x) => pide(x.get(r.id), e => { i.put(r); x.put(breve(r)); pide(m.get(r.id), y => m.put({ ...(y || { id: r.id, base: e?.nube ?? null }), sucio: true, borrado: false })); })),
    borrar: id => tx(uid, 'readwrite', (i, m, s, x) => pide(x.get(id), e => { i.delete(id); x.delete(id); pide(m.get(id), y => {
      if (y ? y.base !== null || y.env : e?.nube) m.put({ ...(y || { id, base: e.nube }), sucio: true, borrado: true }); else m.delete(id);
    }); })),
    /* Anota lo que hay en la cuenta y todavía no está en este equipo. */
    registrar: filas => tx(uid, 'readwrite', (i, m, s, x) => pide(m.getAllKeys(), k => pide(x.getAll(), l => {
      const ya = new Set(k), hay = new Set(filas.filter(f => !f.eliminado).map(f => f.id));
      l.forEach(e => { if (e.nube && !hay.has(e.id)) x.delete(e.id); });
      filas.forEach(f => { if (!f.eliminado && !ya.has(f.id)) x.put({ ...breve(f), nube: f.rev }); });
    }))),
    /* Uso de la sincronización. fn recibe (informe, meta) y devuelve { informe?, meta? }; null elimina. */
    ajustar: (id, fn) => tx(uid, 'readwrite', (i, m, s, z) => pide(i.get(id), x => pide(m.get(id), y => {
      const c = fn(x, y) || {};
      if (c.informe === null) { i.delete(id); z.delete(id); } else if (c.informe) { i.put(c.informe); z.put(breve(c.informe)); }
      if (c.meta === null) m.delete(id); else if (c.meta) m.put(c.meta);
    })))
  });
  let uid = null;
  const clave = () => 'inf-empresa' + (uid ? '-' + uid : '');
  return {
    de, get uid() { return uid; }, usar(u) { uid = u || null; cerradas.delete(nombre(uid)); },
    lista: () => de(uid).lista(), indice: () => de(uid).indice(), leer: id => de(uid).leer(id), guardar: r => de(uid).guardar(r), borrar: id => de(uid).borrar(id),
    async vaciar(u) {
      const n = nombre(u), d = await abrir(u); cerradas.add(n); d.close(); abiertas.delete(n); uid = null; ['inf-empresa-', 'inf-foto-', 'inf-emp-sucia-'].forEach(k => localStorage.removeItem(k + u));
      await new Promise(ok => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = () => ok(); });
    },
    empresa() { try { return { ...DATOS.EMPRESA, ...JSON.parse(localStorage.getItem(clave()) || localStorage.getItem('inf-empresa') || '{}') }; } catch (e) { return { ...DATOS.EMPRESA }; } },
    guardarEmpresa: e => localStorage.setItem(clave(), JSON.stringify(e)),
    /* El perfil viaja junto a los datos de la empresa. «foto» es el nombre del archivo en la nube. */
    perfil() { const p = this.empresa().perfil || {}, s = v => typeof v === 'string' ? v : ''; return { nombre: s(p.nombre), cargo: s(p.cargo), foto: s(p.foto) }; },
    guardarPerfil(p) { this.guardarEmpresa({ ...this.empresa(), perfil: { ...this.perfil(), ...p } }); }
  };
})();
