/* Mapa base. Con clave de Google usa Google Maps; sin ella, o si Google la rechaza, usa Esri y OpenStreetMap. */
window.MAPA = (() => {
  const FONDOS = { hibrido: 'Satélite con calles', satelite: 'Satélite', mapa: 'Calles', relieve: 'Relieve' }, CLAVE = 'fibra-fondo';
  const G = { hibrido: 'hybrid', satelite: 'satellite', mapa: 'roadmap', relieve: 'terrain' };
  let map, capa, google = false, actual = 'hibrido', alCambiar = () => {};
  const esri = (n, o) => L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/${n}/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 21, maxNativeZoom: 18, ...o });
  const libre = {
    satelite: () => esri('World_Imagery', { attribution: 'Imágenes © Esri, Maxar, Earthstar Geographics' }),
    hibrido: () => L.layerGroup([libre.satelite(), esri('Reference/World_Transportation'), esri('Reference/World_Boundaries_and_Places')]),
    mapa: () => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 21, maxNativeZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }),
    relieve: () => esri('World_Topo_Map', { attribution: '© Esri y colaboradores' })
  };
  function fondo(k) {
    actual = FONDOS[k] ? k : 'hibrido'; if (capa) map.removeLayer(capa);
    capa = google ? L.gridLayer.googleMutant({ type: G[actual], maxZoom: 21 }) : libre[actual](); capa.addTo(map);
    map.getContainer().dataset.fondo = actual; try { localStorage.setItem(CLAVE, actual); } catch (e) {} alCambiar();
  }
  function cargarGoogle() {
    return new Promise((ok, no) => {
      /* Google llama a esta función cuando la clave no es válida, no tiene facturación o el sitio no está permitido. */
      window.gm_authFailure = () => { google = false; fondo(actual); aviso('Google Maps rechazó la clave. Se usa el mapa alterno.', { mal: true }); };
      window.googleListo = () => ok(); const s = document.createElement('script');
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(CONFIG.GOOGLE)}&v=quarterly&loading=async&callback=googleListo&language=es&region=GT`;
      s.onerror = no; document.head.append(s); setTimeout(no, 12000);
    });
  }
  return {
    FONDOS, get actual() { return actual; }, get esGoogle() { return google; }, fondo,
    crear(el, cambio) {
      alCambiar = cambio || alCambiar;
      map = L.map(el, { zoomControl: false, maxZoom: 21, zoomSnap: 0.5, wheelPxPerZoomLevel: 90 }).setView(CONFIG.CENTRO, 13);
      map.attributionControl.setPrefix(false); L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);
      try { actual = localStorage.getItem(CLAVE) || actual; } catch (e) {}
      /* El mapa sigue el tamaño real de su espacio: barra de dos filas, teléfono girado o ventana distinta. */
      new ResizeObserver(() => map.invalidateSize({ animate: false })).observe(map.getContainer());
      if (CONFIG.GOOGLE) cargarGoogle().then(() => { google = true; fondo(actual); }, () => fondo(actual)); else fondo(actual);
      return map;
    },
    async direccion(q) {
      if (google) {
        const { results } = await new window.google.maps.Geocoder().geocode({ address: q, region: 'GT' }).catch(() => ({ results: [] }));
        return results.slice(0, 5).map(r => ({ nombre: r.formatted_address, lat: r.geometry.location.lat(), lng: r.geometry.location.lng() }));
      }
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=gt&accept-language=es&q=' + encodeURIComponent(q)); if (!r.ok) throw new Error('búsqueda no disponible');
      return (await r.json()).map(x => ({ nombre: x.display_name, lat: +x.lat, lng: +x.lon }));
    }
  };
})();
