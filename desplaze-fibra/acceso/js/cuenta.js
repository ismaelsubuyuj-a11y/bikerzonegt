/* Mi cuenta: foto, nombre de usuario y contraseña. */
(async () => {
  const app = $('#app'); await SESION.exigir(); $('#cuenta').innerHTML = barraCuenta();
  const { data: ya, error: x } = await sb.from('profiles').select('username, avatar_path, updated_at').eq('id', SESION.u.id).maybeSingle(); if (x) aviso(error(x), { mal: true }); SESION.perfil = ya;
  const guardarPerfil = async c => { const { data, error: e } = await sb.from('profiles').upsert({ id: SESION.u.id, ...c, updated_at: new Date().toISOString() }).select('username, avatar_path, updated_at').single(); if (e) throw e; SESION.perfil = data; $$('[data-yo]').forEach(i => { i.innerHTML = SESION.avatar(); }); };
  app.innerHTML = `<main class="cont cta"><h1>Mi cuenta</h1><section class="caja yo-c"><span class="av gr" data-yo>${SESION.avatar()}</span><div><b id="nom">${esc(SESION.perfil?.username || 'Sin nombre de usuario')}</b><p class="nota">${esc(SESION.u.email)}</p><label class="btn">Cambiar foto<input id="foto" type="file" accept="image/*" class="oculto"></label></div></section>
    <section class="caja"><h2>Nombre de usuario</h2><form id="f-nom" class="fm"><label class="cp">Nombre<input id="u" maxlength="30" autocomplete="nickname" value="${esc(SESION.perfil?.username || '')}"></label><p class="nota">De 3 a 30 caracteres: letras, números, punto o guion.</p><p class="mal" role="alert"></p><div class="fila-b"><button class="btn pri">Guardar</button></div></form></section>
    <section class="caja"><h2>Contraseña</h2><form id="f-cl" class="fm"><input class="oculto" type="email" autocomplete="username" value="${esc(SESION.u.email)}" readonly tabindex="-1" aria-hidden="true"><label class="cp">Contraseña actual<input id="c0" type="password" autocomplete="current-password" required></label><label class="cp m">Nueva contraseña<input id="c1" type="password" autocomplete="new-password" required></label><label class="cp m">Repita la nueva<input id="c2" type="password" autocomplete="new-password" required></label><p class="nota">Mínimo 8 caracteres, con letras y números.</p><p class="mal" role="alert"></p><div class="fila-b"><button class="btn pri">Cambiar contraseña</button></div></form></section></main>`;
  const enviar = (id, fn) => { $(id).onsubmit = async e => { e.preventDefault(); const b = $('.pri', e.target), m = $('.mal', e.target); m.textContent = ''; b.disabled = true; try { const t = await fn(); if (t) m.textContent = t; } catch (z) { m.textContent = error(z); } b.disabled = false; }; };
  enviar('#f-nom', async () => { const u = $('#u').value.trim(); if (!/^[A-Za-z0-9._-]{3,30}$/.test(u)) return 'Use de 3 a 30 letras, números, puntos o guiones, sin espacios.'; try { await guardarPerfil({ username: u }); } catch (e) { if (e.code === '23505') return 'Ese nombre ya está en uso.'; throw e; } $('#nom').textContent = u; aviso('Nombre guardado'); });
  enviar('#f-cl', async () => {
    const [a, n, r] = ['#c0', '#c1', '#c2'].map(i => $(i).value); if (n.length < 8 || !/[A-Za-z]/.test(n) || !/\d/.test(n)) return 'La nueva contraseña necesita 8 caracteres, con letras y números.'; if (n !== r) return 'Las contraseñas nuevas no coinciden.'; if (n === a) return 'La nueva contraseña debe ser distinta.';
    const p = await sb.auth.signInWithPassword({ email: SESION.u.email, password: a }); if (p.error) return /invalid|credential/i.test(p.error.message) ? 'La contraseña actual no es correcta.' : error(p.error);
    const { error: e } = await sb.auth.updateUser({ password: n }); if (e) return e.code === 'weak_password' ? 'Esa contraseña es muy fácil de adivinar. Elija otra.' : error(e); $('#f-cl').reset(); aviso('Contraseña cambiada');
  });
  $('#foto').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; aviso('Subiendo foto…');
    try {
      let img; try { img = await createImageBitmap(f); } catch (z) { return aviso('Ese archivo no es una imagen válida', { mal: true }); }
      const l = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(img, (img.width - l) / 2, (img.height - l) / 2, l, l, 0, 0, 256, 256);
      const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85)), ruta = SESION.u.id + '/avatar.jpg', s = await sb.storage.from('avatars').upload(ruta, b, { upsert: true, contentType: 'image/jpeg', cacheControl: '60' }); if (s.error) throw s.error;
      await guardarPerfil({ avatar_path: ruta }); aviso('Foto actualizada');
    } catch (z) { aviso(error(z), { mal: true }); }
  };
})();
