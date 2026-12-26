/* Guardado local en IndexedDB (soporta fotos). Nada sale del dispositivo. */
window.ALMACEN = (function () {
  let db;
  const abrir = () => db || (db = new Promise((ok, mal) => {
    const q = indexedDB.open('informes-conectate', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('informes', { keyPath: 'id' });
    q.onsuccess = () => ok(q.result);
    q.onerror = () => mal(q.error);
  }));
  const op = async (modo, fn) => {
    const d = await abrir();
    return new Promise((ok, mal) => {
      const tx = d.transaction('informes', modo), q = fn(tx.objectStore('informes'));
      tx.oncomplete = () => ok(q.result);
      tx.onerror = tx.onabort = () => mal(tx.error || q.error);
    });
  };
  return {
    lista: () => op('readonly', s => s.getAll()),
    leer: id => op('readonly', s => s.get(id)),
    guardar: r => op('readwrite', s => s.put(r)),
    borrar: id => op('readwrite', s => s.delete(id)),
    empresa() { try { return { ...DATOS.EMPRESA, ...JSON.parse(localStorage.getItem('inf-empresa') || '{}') }; } catch (e) { return { ...DATOS.EMPRESA }; } },
    guardarEmpresa: e => localStorage.setItem('inf-empresa', JSON.stringify(e))
  };
})();
