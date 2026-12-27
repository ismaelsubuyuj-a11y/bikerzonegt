/* La simulación ahora está en la pestaña Potencia del mapa. */
{ const q = new URLSearchParams(location.search); q.set('ver', 'potencia'); location.replace('mapa-fibra.html?' + q); }
