/* Sesión, datos y piezas compartidas por todas las pantallas. */
if (top !== self) { document.documentElement.textContent = 'Abra esta página directamente en conectategt.online'; throw new Error('dentro de otra página'); }
window.sb = supabase.createClient(CONFIG.URL, CONFIG.CLAVE, { auth: { persistSession: true, autoRefreshToken: true } });
window.$ = (s, e = document) => e.querySelector(s);
window.$$ = (s, e = document) => [...e.querySelectorAll(s)];
window.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.num = n => Number(n || 0).toLocaleString('es-GT');
window.fecha = f => f ? new Date(f).toLocaleDateString('es-GT', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
window.OBRA = { en_diseno: 'En diseño', en_obra: 'En obra', finalizado: 'Finalizado' };

window.ICO = (() => {
  const s = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return Object.fromEntries(Object.entries({
    olt: '<rect x="3" y="4" width="18" height="6" rx="1.500"/><rect x="3" y="14" width="18" height="6" rx="1.500"/><path d="M7 7h.01M7 17h.01M12 7h5M12 17h5"/>',
    odf: '<rect x="4" y="3" width="16" height="18" rx="1.500"/><path d="M8 8h.01M8 12h.01M8 16h.01M12 8h4M12 12h4M12 16h4"/>',
    switch: '<rect x="2" y="8" width="20" height="8" rx="2"/><path d="M6 12h.01M10 12h.01M14 12h.01M18 12h.01"/>',
    mufa: '<circle cx="12" cy="12" r="4"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
    nap: '<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M8 8v4M12 8v4M16 8v4M12 16v5"/>',
    cliente: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
    poste: '<path d="M12 3v18M6 7h12M8 11h8"/>',
    reserva: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
    mas: '<path d="M12 5v14M5 12h14"/>', conectar: '<circle cx="5" cy="18" r="2.500"/><circle cx="19" cy="6" r="2.500"/><path d="M7 16.500L17 7.500"/>',
    troncal: '<path d="M3 6h7a3 3 0 0 1 3 3v6a3 3 0 0 0 3 3h5M13 12h8"/>', medir: '<path d="M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2"/>',
    capas: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>', gps: '<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>', ajustar: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', menos: '<path d="M5 12h14"/>',
    atras: '<path d="M15 5l-7 7 7 7"/>', cerrar: '<path d="M6 6l12 12M18 6L6 18"/>', salir: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>', buscar: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', abajo: '<path d="M6 9l6 6 6-6"/>', bajar: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', lapiz: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', mover: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', borrar: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', calle: '<circle cx="12" cy="6" r="3"/><path d="M8 21v-6H7l1-4h8l1 4h-1v6"/>', ir: '<path d="M4 11L20 4l-7 16-2-7z"/>'
  }).map(([k, d]) => [k, s(d)]));
})();
window.MARCA = '<svg class="iso" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M6 22C14 10 26 30 34 18" fill="none" stroke="#14B8A6" stroke-width="2.800" stroke-linecap="round"/><circle cx="6" cy="22" r="2.600" fill="#14B8A6"/><circle cx="34" cy="18" r="2.600" fill="#14B8A6"/></svg>';

/* Aviso breve, con acción opcional */
window.aviso = (texto, op = {}) => {
  let a = $('#aviso'); if (!a) { a = document.createElement('div'); a.id = 'aviso'; a.setAttribute('role', 'status'); document.body.append(a); }
  clearTimeout(aviso.t); a.className = op.mal ? 'mal' : ''; a.textContent = texto; a.hidden = false;
  if (op.accion) { const b = document.createElement('button'); b.type = 'button'; b.textContent = op.accion; b.onclick = () => { a.hidden = true; op.fn(); }; a.append(b); }
  aviso.t = setTimeout(() => { a.hidden = true; }, op.mal || op.accion ? 7000 : 3200);
};
window.confirmar = (titulo, texto, boton = 'Eliminar') => new Promise(ok => {
  const d = document.createElement('dialog'); d.className = 'dlg'; d.setAttribute('aria-labelledby', 'dlg-t');
  d.innerHTML = `<form method="dialog"><h2 id="dlg-t">${esc(titulo)}</h2><p>${esc(texto)}</p><div class="fila-b"><button class="btn" value="no" autofocus>Cancelar</button><button class="btn peligro" value="si">${esc(boton)}</button></div></form>`;
  d.onclose = () => { ok(d.returnValue === 'si'); d.remove(); }; document.body.append(d); d.showModal();
});
window.error = e => {
  const m = String(e?.message || e || '');
  if (/failed to fetch|network|load failed/i.test(m)) return 'Sin conexión con el servicio. Revise su internet e intente de nuevo.';
  if (e?.code === '23505') return 'Ese código ya existe.';
  if (e?.code === '42501' || /jwt|row-level/i.test(m)) return 'Su sesión no tiene permiso para este cambio. Vuelva a ingresar.';
  return 'No se pudo completar. ' + m;
};

/* La base entrega máximo 1000 filas por consulta: se piden todas las páginas. */
window.todas = async consulta => {
  const r = []; for (let i = 0; ; i += 1000) { const { data, error: e } = await consulta().range(i, i + 999); if (e) throw e; r.push(...data); if (data.length < 1000) return r; }
};
window.SESION = {
  u: null, perfil: null,
  async abrir() { const { data: { session } } = await sb.auth.getSession(); this.u = session?.user || null; return this.u; },
  async exigir() { if (!await this.abrir()) { location.replace('./'); await new Promise(() => {}); } this.cargarPerfil(); return this.u; },
  async cargarPerfil() { const { data } = await sb.from('profiles').select('username, avatar_path, updated_at').eq('id', this.u.id).maybeSingle(); this.perfil = data; $$('[data-yo]').forEach(e => { e.innerHTML = this.avatar(); }); return data; },
  nombre() { return this.perfil?.username || this.u?.email || ''; },
  avatar() {
    const p = this.perfil; if (!p?.avatar_path) return esc((this.nombre() || '?')[0].toUpperCase());
    return `<img alt="" src="${esc(sb.storage.from('avatars').getPublicUrl(p.avatar_path).data.publicUrl)}?v=${encodeURIComponent(p.updated_at || '')}">`;
  },
  async salir() {
    await Promise.race([sb.auth.signOut({ scope: 'local' }).catch(() => {}), new Promise(ok => setTimeout(ok, 2500))]);
    try { Object.keys(localStorage).filter(k => k.startsWith('sb-msolmlaqpdjxiiclfgky-auth-token') || k.startsWith('fibra-')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    location.replace('./');
  }
};
window.barraCuenta = () => `<a class="btn yo" href="mod-user.html" title="Mi cuenta"><span class="av" data-yo>${esc((SESION.nombre() || '?')[0].toUpperCase())}</span><span class="txt">Mi cuenta</span></a><button class="btn salir" type="button" data-salir aria-label="Cerrar sesión" title="Cerrar sesión">${ICO.salir}<span class="txt">Cerrar sesión</span></button>`;
document.addEventListener('click', async e => { const b = e.target.closest('[data-salir]'); if (!b) return; b.disabled = true; await SESION.salir(); });
