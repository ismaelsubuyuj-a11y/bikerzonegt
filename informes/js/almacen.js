/* Guardado local en IndexedDB (soporta fotos). Una base por usuario, más una
   base «del dispositivo» para quien no inicia sesión.
   meta = { id, base: última revisión del servidor, sucio, borrado, env, subidas } */
window.ALMACEN = (function () {
  const NOMBRE = 'informes-conectate', abiertas = new Map();
  const nombre = uid => NOMBRE + (uid ? '-' + uid : '');
  function abrir(uid) {
    const n = nombre(uid);
    if (!abiertas.has(n)) {
      const p = new Promise((ok, mal) => {
        const q = indexedDB.open(n, 2);
        q.onupgradeneeded = () => ['informes', 'meta'].forEach(s => { if (!q.result.objectStoreNames.contains(s)) q.result.createObjectStore(s, { keyPath: 'id' }); });
        q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); abiertas.delete(n); }; ok(q.result); };
        q.onerror = () => mal(q.error);
      });
      p.catch(() => abiertas.delete(n)); abiertas.set(n, p);
    }
    return abiertas.get(n);
  }
  /* fn(informes, meta, salida) corre dentro de una sola transacción. */
  async function tx(uid, modo, fn) {
    const d = await abrir(uid);
    return new Promise((ok, mal) => {
      const t = d.transaction(['informes', 'meta'], modo), sal = {};
      t.oncomplete = () => ok(sal.v); t.onerror = t.onabort = () => mal(t.error);
      fn(t.objectStore('informes'), t.objectStore('meta'), v => { sal.v = v; });
    });
  }
  const pide = (q, fn) => { q.onsuccess = () => fn(q.result); };
  const de = uid => ({
    lista: () => tx(uid, 'readonly', (i, m, r) => pide(i.getAll(), r)),
    /* Lista sin imágenes: con muchas fotos, cargar todo agotaría la memoria del teléfono. */
    indice: () => tx(uid, 'readonly', (i, m, r) => { const l = []; pide(i.openCursor(), c => { if (!c) return r(l); const { fotos, mapas, firmas, ...x } = c.value; l.push(x); c.continue(); }); }),
    leer: id => tx(uid, 'readonly', (i, m, r) => pide(i.get(id), r)),
    metas: () => tx(uid, 'readonly', (i, m, r) => pide(m.getAll(), r)),
    guardar: x => tx(uid, 'readwrite', (i, m) => { i.put(x); pide(m.get(x.id), y => m.put({ ...(y || { id: x.id, base: null }), sucio: true, borrado: false })); }),
    borrar: id => tx(uid, 'readwrite', (i, m) => { i.delete(id); pide(m.get(id), y => { if (y && (y.base !== null || y.env)) m.put({ ...y, sucio: true, borrado: true }); else m.delete(id); }); }),
    /* Uso de la sincronización. fn recibe (informe, meta) y devuelve { informe?, meta? }; null elimina. */
    ajustar: (id, fn) => tx(uid, 'readwrite', (i, m) => pide(i.get(id), x => pide(m.get(id), y => {
      const c = fn(x, y) || {};
      if (c.informe === null) i.delete(id); else if (c.informe) i.put(c.informe);
      if (c.meta === null) m.delete(id); else if (c.meta) m.put(c.meta);
    })))
  });
  let uid = null;
  const clave = () => 'inf-empresa' + (uid ? '-' + uid : '');
  return {
    de, get uid() { return uid; }, usar(u) { uid = u || null; },
    lista: () => de(uid).lista(), indice: () => de(uid).indice(), leer: id => de(uid).leer(id), guardar: r => de(uid).guardar(r), borrar: id => de(uid).borrar(id),
    async vaciar(u) {
      const n = nombre(u), d = await abrir(u); d.close(); abiertas.delete(n); localStorage.removeItem('inf-empresa-' + u);
      await new Promise(ok => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = () => ok(); });
    },
    empresa() { try { return { ...DATOS.EMPRESA, ...JSON.parse(localStorage.getItem(clave()) || localStorage.getItem('inf-empresa') || '{}') }; } catch (e) { return { ...DATOS.EMPRESA }; } },
    guardarEmpresa: e => localStorage.setItem(clave(), JSON.stringify(e))
  };
})();
