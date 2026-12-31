/* Cuenta y sincronización con Supabase. El dispositivo manda: se guarda aquí
   primero y se sube después. Si dos equipos editaron lo mismo, se conservan ambos. */
window.NUBE = (function () {
  const C = window.CC || {}, BUCKET = 'informes';
  let sb = null, sesion = null, aviso = () => {}, abierto = () => null, corriendo = null, otra = false, tiempo;
  let estado = { t: '', mal: false };
  /* Regreso desde Google o desde el correo: se lee antes de que Supabase limpie la dirección. */
  const U = new URLSearchParams(location.hash.slice(1)), B = new URLSearchParams(location.search), falla = U.get('error_code') || U.get('error') || B.get('error_code') || B.get('error');
  const vuelta0 = { espera: U.has('access_token') || (B.has('code') && !falla), error: !falla ? '' : /expired/.test(falla) ? 'El enlace venció o ya se usó. Pide uno nuevo.' : /access_denied/.test(falla) ? 'Se canceló el acceso. Intenta de nuevo.' : 'No se pudo confirmar tu cuenta. Intenta de nuevo.' };
  if (falla) history.replaceState(null, '', location.pathname);
  try { if (C.url && C.key && window.supabase) sb = window.supabase.createClient(C.url, C.key); } catch (e) { console.error(e); }
  const poner = (t, mal) => { estado = { t, mal: !!mal }; aviso('estado'); };
  const uid = () => sesion?.user?.id || null;
  /* Usuario con sesión guardada en este equipo, aunque aún no haya señal para renovarla. */
  function cuenta() {
    if (uid()) return uid();
    try { return JSON.parse(localStorage.getItem('sb-' + new URL(C.url).hostname.split('.')[0] + '-auth-token'))?.user?.id || null; } catch (e) { return null; }
  }
  const listo = () => sb && uid() && ALMACEN.uid === uid();

  /* ---- Imágenes: en la nube se guardan aparte y el informe lleva solo la referencia ---- */
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  function* imagenes(r) {
    for (const f of r.fotos || []) yield [f, 'src'];
    for (const m of r.mapas || []) if (m.fondo) yield [m.fondo, 'src'];
    for (const k in r.firmas || {}) if (r.firmas[k].img) yield [r.firmas[k], 'img'];
  }
  async function partes(u) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.*)$/.exec(u); if (!m) throw new Error('imagen no válida');
    const b = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
    return { nombre: h + '.' + EXT[m[1]], blob: new Blob([b], { type: m[1] }), tipo: m[1] };
  }
  const aDataUrl = b => new Promise((ok, mal) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => mal(f.error); f.readAsDataURL(b); });
  async function separar(r, yaSubidas) {
    const x = structuredClone(r), subidas = new Set(yaSubidas || []);
    for (const [o, k] of imagenes(x)) {
      const p = await partes(o[k]);
      if (!subidas.has(p.nombre)) {
        const { error } = await sb.storage.from(BUCKET).upload(`${uid()}/${r.id}/${p.nombre}`, p.blob, { contentType: p.tipo, upsert: false });
        if (error && !(String(error.statusCode) === '409' || /exists/i.test(error.message))) throw Object.assign(error, { subidas: [...subidas] });
        subidas.add(p.nombre);
      }
      o[k] = 'nube:' + p.nombre;
    }
    return { datos: x, subidas: [...subidas] };
  }
  /* Al cerrar sesión, lo que siga en camino no debe volver a escribir datos en el equipo. */
  let corte = false; const sigueVivo = () => { if (corte) throw new Error('sesión cerrada'); };
  /* Varias descargas a la vez, con un tope. */
  const enLotes = (l, n, fn) => { let i = 0; const sigue = async () => { while (i < l.length) { sigueVivo(); await fn(l[i++]); } }; return Promise.all(Array.from({ length: Math.min(n, l.length) }, sigue)); };
  async function reunir(id, x) {
    const subidas = new Set();
    await enLotes([...imagenes(x)], 6, async ([o, k]) => {
      const n = /^nube:([a-f0-9]{64}\.(jpg|png|webp))$/.exec(o[k])?.[1]; if (!n) return;
      const { data, error } = await sb.storage.from(BUCKET).download(`${uid()}/${id}/${n}`); if (error) throw error;
      const tipo = Object.keys(EXT).find(t => EXT[t] === n.split('.')[1]);
      o[k] = await aDataUrl(new Blob([data], { type: tipo })); subidas.add(n);
    });
    return { informe: { ...x, id }, subidas: [...subidas] };
  }

  /* ---- Sincronización ---- */
  const datosDe = async q => { const { data, error } = await q; if (error) throw error; return data; };
  const bajando = new Map(), viejos = new Set(); let leido = null, inicio = false;
  /* Si ya se está descargando, quien lo pida espera la misma descarga. */
  function bajar(A, id) { if (!bajando.has(id)) bajando.set(id, descargar(A, id).finally(() => bajando.delete(id))); return bajando.get(id); }
  async function descargar(A, id) {
    const f = await datosDe(sb.from('informes').select('datos,rev,eliminado').eq('id', id).single());
    const n = f.eliminado ? null : await reunir(id, f.datos);
    if (abierto() === id) return;
    sigueVivo();
    await A.ajustar(id, (x, m) => {
      if (m && (m.sucio || m.base > f.rev)) return;
      return n ? { informe: n.informe, meta: { id, base: f.rev, sucio: false, borrado: false, subidas: n.subidas } } : { informe: null, meta: null };
    });
    viejos.delete(id); aviso('datos');
  }
  /* Otro equipo cambió el mismo informe: lo de aquí pasa a ser una copia aparte. */
  async function bifurcar(A, id) {
    const nuevo = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), marca = r => ({ ...r, id: nuevo, numero: r.numero + ' (copia)' });
    aviso('conflicto', { id, nuevo });
    const x = await A.leer(id);
    if (x) await A.guardar(marca(x));
    await A.ajustar(id, () => ({ informe: null, meta: null }));
    if (x) await subir(A, (await A.metas()).find(m => m.id === nuevo));
  }
  async function subir(A, m) {
    const id = m.id;
    if (m.borrado) {
      if (m.base === null) { const f = await datosDe(sb.from('informes').select('rev').eq('id', id)); if (!f.length) return A.ajustar(id, () => ({ meta: null })); m.base = f[0].rev; }
      const f = await datosDe(sb.from('informes').update({ eliminado: true, datos: {}, numero: '', cliente: '' }).eq('id', id).eq('rev', m.base).select('rev'));
      if (f.length) {
        const c = `${uid()}/${id}`;
        for (;;) { const l = await datosDe(sb.storage.from(BUCKET).list(c, { limit: 100 })); if (!l.length) break; const q = await datosDe(sb.storage.from(BUCKET).remove(l.map(o => `${c}/${o.name}`))); if (!q.length) break; }
      }
      /* Si cambió en otro equipo no se elimina: vuelve a bajar en la próxima vuelta. */
      return A.ajustar(id, () => ({ meta: null }));
    }
    const r = await A.leer(id); if (!r) return A.ajustar(id, () => ({ meta: null }));
    /* Si se corta a medias, se recuerda qué fotos ya subieron para no repetirlas. */
    const { datos, subidas } = await separar(r, m.subidas).catch(async e => { if (e.subidas) await A.ajustar(id, (x, y) => y && { meta: { ...y, subidas: e.subidas } }); throw e; });
    await A.ajustar(id, (x, y) => y && { meta: { ...y, env: r.mod, subidas } });
    const fila = { numero: r.numero, cliente: r.cliente.empresa, estado: r.estado, datos };
    let rev = null;
    if (m.base === null) {
      const { data, error } = await sb.from('informes').insert({ id, ...fila }).select('rev').single();
      if (error && error.code !== '23505') throw error;
      if (!error) rev = data.rev;
    } else rev = (await datosDe(sb.from('informes').update(fila).eq('id', id).eq('rev', m.base).select('rev')))[0]?.rev ?? null;
    if (rev === null) {
      /* ¿Es nuestro propio envío anterior, cuya respuesta se perdió? */
      const f = (await datosDe(sb.from('informes').select('rev,eliminado,mod:datos->mod').eq('id', id)))[0];
      if (!f || f.eliminado || !m.env || +f.mod !== m.env) return bifurcar(A, id);
      if (m.env !== r.mod) { await A.ajustar(id, (x, y) => y && { meta: { ...y, base: f.rev } }); return subir(A, { ...m, base: f.rev, subidas }); }
      rev = f.rev;
    }
    await A.ajustar(id, (x, y) => y && { meta: { ...y, base: rev, env: r.mod, subidas, sucio: y.borrado || !x || x.mod !== r.mod } });
  }
  /* Foto de perfil: copia local para verla al instante y sin señal. */
  const kFoto = () => 'inf-foto-' + cuenta(), kSucia = () => 'inf-emp-sucia-' + uid();
  const fotoLocal = () => { try { return JSON.parse(localStorage.getItem(kFoto())) || {}; } catch (e) { return {}; } };
  /* Anota qué parte cambió («perfil» o «empresa») para subir solo esa. */
  function anotar(que) { let m = {}; try { m = JSON.parse(localStorage.getItem(kSucia())) || {}; } catch (e) {} if (typeof m !== 'object') m = { empresa: 1 }; m[que] = Date.now(); localStorage.setItem(kSucia(), JSON.stringify(m)); }
  async function ajustes() {
    const k = kSucia(), marca = localStorage.getItem(k), f = await datosDe(sb.from('informes_ajustes').select('empresa'));
    const rem = f[0]?.empresa, carpeta = `${uid()}/perfil`, S = sb.storage.from(BUCKET);
    if (marca) {
      let m = JSON.parse(marca); if (typeof m !== 'object') m = { empresa: 1 };
      const aqui = ALMACEN.empresa(), x = { ...(m.empresa || !rem ? aqui : rem), perfil: m.perfil ? ALMACEN.perfil() : rem?.perfil }, l = fotoLocal();
      if (m.perfil && x.perfil.foto && l.n === x.perfil.foto) {
        const p = await partes(l.src), { error } = await S.upload(`${carpeta}/${p.nombre}`, p.blob, { contentType: p.tipo, upsert: false });
        if (error && !(String(error.statusCode) === '409' || /exists/i.test(error.message))) throw error;
      }
      await datosDe(sb.from('informes_ajustes').upsert({ user_id: uid(), empresa: x, updated_at: new Date().toISOString() }).select('user_id'));
      sigueVivo();
      if (localStorage.getItem(k) !== marca) { otra = true; return; }
      localStorage.removeItem(k); ALMACEN.guardarEmpresa(x);
      if (m.perfil) { const v = (await datosDe(S.list(carpeta, { limit: 100 }))).filter(o => o.name !== x.perfil.foto); if (v.length) await datosDe(S.remove(v.map(o => `${carpeta}/${o.name}`))); }
    } else { sigueVivo(); if (rem) ALMACEN.guardarEmpresa(rem); }
    const n = ALMACEN.perfil().foto;
    if (!n) localStorage.removeItem(kFoto());
    else if (fotoLocal().n !== n && /^[a-f0-9]{64}\.(jpg|png|webp)$/.test(n)) {
      const { data, error } = await S.download(`${carpeta}/${n}`); if (error) throw error; const src = await aDataUrl(new Blob([data], { type: Object.keys(EXT).find(t => EXT[t] === n.split('.')[1]) })); sigueVivo();
      localStorage.setItem(kFoto(), JSON.stringify({ n, src }));
    }
    aviso('perfil');
  }
  async function vuelta() {
    const A = ALMACEN.de(uid()); let fallo = null;
    const intentar = async f => { sigueVivo(); try { await f(); } catch (e) { fallo = fallo || e; console.warn('sincronización', e); } };
    const aj = intentar(ajustes); let rem = null; const quitados = new Set();
    /* Primero la lista, que pesa poco; las fotos vienen después. */
    await intentar(async () => {
      const l = []; for (let i = 0; ; i += 500) { const p = await datosDe(sb.from('informes').select('id,rev,eliminado,numero,cliente,estado,titulo:datos->>titulo,proyecto:datos->>proyecto,fecha:datos->>fecha,tipo:datos->>tipo,tecnico:datos->>tecnico,mod:datos->mod').order('id').range(i, i + 499)); l.push(...p); if (p.length < 500) break; }
      await A.registrar(l.map(f => ({ ...f, cliente: { empresa: f.cliente } })));
      const loc = new Map((await A.metas()).map(m => [m.id, m]));
      viejos.clear(); l.forEach(f => { const m = loc.get(f.id); if (m && !m.sucio && m.base < f.rev) viejos.add(f.id); });
      rem = l; leido = uid(); aviso('datos');
    });
    for (const m of await A.metas()) if (m.sucio) { if (m.borrado) quitados.add(m.id); await intentar(() => subir(A, m)); }
    if (rem) await intentar(async () => {
      const loc = new Map((await A.metas()).map(m => [m.id, m]));
      const l = rem.filter(f => { const m = loc.get(f.id); return m ? !m.sucio && m.base < f.rev : !f.eliminado && !quitados.has(f.id); }).sort((a, b) => (+b.mod || 0) - (+a.mod || 0));
      await enLotes(l, 3, f => intentar(() => bajar(A, f.id)));
    });
    await aj; await intentar(() => compartidos(A));
    return fallo;
  }
  /* ---- Vista previa por enlace ---- */
  let comp = new Map(), obs = [];
  const fallaClara = t => Object.assign(new Error(t), { claro: t });
  const huella = async (t, p) => p ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t + ':' + p)))].map(x => x.toString(16).padStart(2, '0')).join('') : null;
  const enDias = n => new Date(Date.now() + n * 864e5).toISOString();
  /* Identifica lo que se lee en el informe. Colocar la firma o cambiar el estado no lo altera. */
  /* Los campos de presupuesto solo cuentan en presupuestos: así no cambia la huella de los informes ya firmados. */
  const contenido = ({ mod, estado, firmas, fechaEntrega, ...d }) => {
    if (d.tipo !== 'presupuesto') { ['pres', 'impuesto', 'descuento', ...DATOS.OFERTA.map(x => x[0])].forEach(k => delete d[k]); const { nit, ...c } = d.cliente; d.cliente = c; }
    return huella('informe', JSON.stringify(d));
  };
  /* Solo se publica una copia ya subida a la cuenta y sin cambios pendientes. */
  async function copiaPublica(A, id) {
    const r = await A.leer(id), m = (await A.metas()).find(x => x.id === id); if (!r || !m || m.sucio || m.borrado || m.base === null) return null;
    const { datos } = await separar(COMPARTIR.normal(r), m.subidas), { perfil, ...empresa } = ALMACEN.empresa(); const d = COMPARTIR.depurar(datos);
    return { datos: d, empresa, mod: r.mod, huella: await contenido(d) };
  }
  async function leerObs() {
    const [s, o] = await Promise.all([datosDe(sb.from('informes_compartidos').select('informe_id,token,vence,mod,aperturas,ultima,pin_hash,firma,huella')), datosDe(sb.from('informes_observaciones').select('id,informe_id,tipo,seccion,autor,cargo,texto,mod,huella,resuelta,creado').order('creado', { ascending: false }).limit(1000))]);
    sigueVivo(); comp = new Map(s.map(({ pin_hash, ...x }) => [x.informe_id, { ...x, pin: !!pin_hash }])); obs = o; aviso('obs');
  }
  async function compartidos(A) {
    await leerObs(); const activos = [...comp.values()].filter(c => new Date(c.vence) > new Date()); if (!activos.length) return;
    const breves = new Map((await A.indice()).map(r => [r.id, r]));
    for (const c of activos) {
      const r = breves.get(c.informe_id); if (!r || r.nube || !(r.mod > c.mod)) continue; const x = await copiaPublica(A, c.informe_id); if (!x) continue;
      await datosDe(sb.from('informes_compartidos').update(x).eq('informe_id', c.informe_id).lt('mod', x.mod).select('informe_id')); c.mod = x.mod; c.huella = x.huella; aviso('obs');
    }
  }
  function mensaje(e) {
    if (!navigator.onLine || /fetch|network/i.test(e.message || '')) return 'Sin conexión. Guardado en este equipo';
    if (['42P01', 'PGRST205', 'PGRST202'].includes(e.code) || /bucket not found/i.test(e.message || '')) return 'Falta preparar la base de datos (supabase.sql)';
    if (e.code === 'PGRST301' || /jwt/i.test(e.message || '')) return 'Inicia sesión de nuevo para sincronizar';
    return 'No se pudo sincronizar. Se intentará de nuevo';
  }
  async function sincronizar() {
    clearTimeout(tiempo);
    if (!listo()) return;
    if (corriendo) { otra = true; return corriendo; }
    corriendo = (async () => {
      do {
        otra = false; poner(leido === uid() ? 'Guardando…' : 'Actualizando…');
        const f = navigator.locks ? await navigator.locks.request('informes-sync', vuelta) : await vuelta();
        if (corte) break;
        if (f) { poner(mensaje(f), true); tiempo = setTimeout(sincronizar, 60000); } else poner('Guardado');
      } while (otra && listo());
    })().catch(e => { console.error(e); poner(mensaje(e), true); }).finally(() => { corriendo = null; aviso('datos'); });
    return corriendo;
  }
  const pronto = () => { if (!listo()) return; clearTimeout(tiempo); tiempo = setTimeout(sincronizar, 3000); };
  addEventListener('online', sincronizar);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pronto(); });

  const dir = () => location.origin + location.pathname;
  const ERR = [[/invalid login/i, 'Correo o contraseña incorrectos.'], [/not confirmed/i, 'Confirma tu correo antes de entrar.'], [/rate limit|too many/i, 'Demasiados intentos. Espera unos minutos.'], [/fetch|network/i, 'No hay conexión con el servidor.'], [/password/i, 'La contraseña no cumple los requisitos o es igual a la anterior.']];
  const err = e => e ? (ERR.find(x => x[0].test(e.message))?.[1] || 'No se pudo completar. Intenta de nuevo.') : null;
  return {
    vuelta: vuelta0, uid, cuenta, correo: () => sesion?.user?.email || '', estado: () => estado, sincronizar, pronto,
    async iniciar(cb, cualAbierto) {
      aviso = cb; abierto = cualAbierto; if (!sb) return;
      sb.auth.onAuthStateChange((ev, s) => {
        const antes = uid(); sesion = s;
        /* Fuera del aviso de Supabase: llamar a su API aquí dentro lo bloquea. */
        setTimeout(() => { if (ev === 'PASSWORD_RECOVERY') aviso('clave'); else if (antes !== uid()) aviso('sesion'); });
      });
      try { sesion = (await sb.auth.getSession()).data.session; } catch (e) { console.warn(e); }
      inicio = true;
    },
    /* ¿Ya se sabe qué informes hay en la cuenta? */
    leida: () => leido === cuenta() || (inicio && !uid()),
    vieja: id => viejos.has(id),
    traer: id => listo() ? bajar(ALMACEN.de(uid()), id) : Promise.reject(new Error('sin sesión')),
    entrar: async (email, password) => { const { data, error } = await sb.auth.signInWithPassword({ email, password }); if (!error) sesion = data.session; return err(error); },
    google: async () => err((await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: dir() } })).error),
    recuperar: async e => err((await sb.auth.resetPasswordForEmail(e, { redirectTo: dir() })).error),
    cambiarClave: async p => err((await sb.auth.updateUser({ password: p })).error),
    pendientes: async () => ALMACEN.uid ? (await ALMACEN.de(ALMACEN.uid).metas()).filter(m => m.sucio).length + (uid() && localStorage.getItem(kSucia()) ? 1 : 0) : 0,
    /* Sube lo pendiente sin esperar a las descargas. Devuelve cuántos cambios quedaron sin subir. */
    async subirYa(ms) {
      const fin = Date.now() + ms; let n = await this.pendientes(); if (!n || !listo()) return n;
      let lista = false; sincronizar().finally(() => { lista = true; });
      while (n && !lista && Date.now() < fin) { await new Promise(ok => setTimeout(ok, 150)); n = await this.pendientes(); }
      return n;
    },
    /* La sesión se borra del equipo aunque no haya señal para avisarle al servidor. */
    async salir() {
      const espera = ms => new Promise(ok => setTimeout(ok, ms)), c = corriendo;
      clearTimeout(tiempo); otra = false; corte = true;
      await Promise.race([Promise.all([c, sb.auth.signOut({ scope: 'local' }).catch(e => console.warn(e))]), espera(2500)]);
      Object.keys(localStorage).filter(k => k.startsWith('sb-' + new URL(C.url).hostname.split('.')[0] + '-auth-token')).forEach(k => localStorage.removeItem(k));
      sesion = null; leido = null; viejos.clear(); comp = new Map(); obs = []; estado = { t: '', mal: false };
      Promise.resolve(c).finally(() => { corte = false; });
    },
    compartido: id => comp.get(id) || null,
    observaciones: id => obs.filter(o => o.informe_id === id),
    hayEnlaces: () => comp.size > 0,
    mirarObs: async () => { if (listo()) await leerObs(); },
    async compartir(id, dias, pin, firma) {
      if (!listo()) throw fallaClara('Conéctate a internet para crear el enlace.');
      await sincronizar(); const x = await copiaPublica(ALMACEN.de(uid()), id); if (!x) throw fallaClara('El informe todavía no termina de guardarse en la nube. Intenta de nuevo en un momento.');
      const token = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_');
      await datosDe(sb.from('informes_compartidos').insert({ informe_id: id, token, pin_hash: await huella(token, pin), vence: enDias(dias), firma: !!firma, ...x }).select('informe_id')); await leerObs();
    },
    async cambiarEnlace(id, { dias, pin }) {
      const c = comp.get(id), f = {}; if (dias) f.vence = enDias(dias); if (pin) f.pin_hash = await huella(c.token, pin);
      await datosDe(sb.from('informes_compartidos').update(f).eq('informe_id', id).select('informe_id').single()); await leerObs(); if (dias) pronto();
    },
    async pedirFirma(id, si) {
      let x = {}; if (si) { await sincronizar(); x = await copiaPublica(ALMACEN.de(uid()), id); if (!x) throw fallaClara('El informe todavía no termina de guardarse en la nube. Intenta de nuevo en un momento.'); }
      await datosDe(sb.from('informes_compartidos').update({ firma: si, ...x }).eq('informe_id', id).select('informe_id').single()); await leerObs();
    },
    firmaImg: async oid => (await datosDe(sb.from('informes_observaciones').select('img').eq('id', oid).single())).img,
    async quitarFirma(oid) { await datosDe(sb.from('informes_observaciones').delete().eq('id', oid).select('id')); obs = obs.filter(o => o.id !== oid); },
    async dejarDeCompartir(id) { await datosDe(sb.from('informes_compartidos').delete().eq('informe_id', id).select('informe_id')); await leerObs(); },
    async atender(oid, v) { await datosDe(sb.from('informes_observaciones').update({ resuelta: v }).eq('id', oid).select('id').single()); const o = obs.find(x => x.id === oid); if (o) o.resuelta = v; },
    empresaCambio(que = 'empresa') { if (uid()) anotar(que); pronto(); },
    foto: () => { const l = fotoLocal(); return l.n && l.n === ALMACEN.perfil().foto ? l.src : ''; },
    async ponerFoto(src) {
      const n = src ? (await partes(src)).nombre : '';
      if (n) localStorage.setItem(kFoto(), JSON.stringify({ n, src })); else localStorage.removeItem(kFoto());
      ALMACEN.guardarPerfil({ foto: n }); if (uid()) anotar('perfil'); sincronizar();
    },
    /* ¿La cuenta tiene acceso con correo y contraseña, o solo con Google? */
    conClave: () => { const l = sesion?.user?.app_metadata?.providers; return !l || l.includes('email'); },
    async nuevaClave(actual, nueva) {
      if (actual !== undefined) {
        const { data, error } = await sb.auth.signInWithPassword({ email: sesion.user.email, password: actual });
        if (error) return /invalid login/i.test(error.message) ? 'La contraseña actual no es correcta.' : err(error);
        sesion = data.session;
      }
      return err((await sb.auth.updateUser({ password: nueva })).error);
    },
    cerrarOtras: async () => err((await sb.auth.signOut({ scope: 'others' })).error),
  };
})();
