// Se carga antes que lo demás: arregla el arranque si algo falla y pone la versión nueva cuando no molesta.
(function () {
  // Invitación a una familia abierta en Safari: sin el manifiesto, el icono guarda esta misma dirección, con el código, y no la de la portada
  function conCodigo() {
    if (navigator.standalone !== false || !/^#familia=/.test(location.hash)) return;
    var l = document.querySelector('link[rel=manifest]'); if (!l) return; l.remove();
    var m = document.createElement('meta'); m.name = 'apple-mobile-web-app-capable'; m.content = 'yes'; document.head.appendChild(m);
  }
  conCodigo(); addEventListener('hashchange', conCodigo);
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var CLAVE = 'puchero.arranque', hecho = false;
  function vacia() { var a = document.getElementById('app'); return !a || !a.children.length || !!a.querySelector('[data-abriendo]'); }
  function avisa() {
    var a = document.getElementById('app'); if (!a || !vacia()) return;
    a.innerHTML = '<div class="vacio" data-abriendo><h1>No se ha podido abrir</h1><p>Comprueba la conexión y vuelve a intentarlo. Si sigue igual, actualiza el móvil o abre el enlace en otro navegador.</p><button type="button" class="b">Volver a intentarlo</button></div>';
    a.querySelector('button').onclick = function () { hecho = false; repara(true); };
  }
  function red(f) { return fetch(f, { cache: 'reload' }).then(function (r) { if (!r.ok) throw new Error(f); return r; }); }
  // Baja de nuevo la app entera y, solo si ha llegado toda, tira la copia guardada y recarga una vez
  function repara(forzar) {
    if (hecho || (!forzar && !vacia())) return; hecho = true;
    var antes = 0; try { antes = +sessionStorage.getItem(CLAVE) || 0; } catch (e) { antes = forzar ? 0 : Date.now(); }
    if (!forzar && Date.now() - antes < 60000) return avisa();
    try { sessionStorage.setItem(CLAVE, Date.now()); } catch (e) {}
    var tope = setTimeout(avisa, 30000);
    red('sw.js').then(function (r) { return r.text(); }).then(function (t) {
      return Promise.all(Object.keys(JSON.parse(t.match(/ARCHIVOS = (\{[^}]*\})/)[1])).map(red));
    }).then(function () {
      if (!('serviceWorker' in navigator)) return;
      return navigator.serviceWorker.getRegistration().then(function (r) { return r && r.unregister(); }).then(function () { return caches.keys(); }).then(function (ks) {
        return Promise.all(ks.filter(function (k) { return k.indexOf('puchero-') === 0 && k.indexOf('puchero-fotos') !== 0; }).map(function (k) { return caches.delete(k); }));
      });
    }).then(function () { location.reload(); }, function () { clearTimeout(tope); avisa(); });
  }
  addEventListener('error', function (ev) { if (ev.message || (ev.target && ev.target.tagName === 'SCRIPT')) setTimeout(repara, 50); }, true);
  addEventListener('unhandledrejection', function () { setTimeout(repara, 50); });
  setTimeout(repara, 25000);

  // ——— Versiones: se abre con la guardada y la nueva entra al salir de la app, o nada más abrir si aún no se ha tocado nada
  if (!('serviceWorker' in navigator)) return;
  var sw = navigator.serviceWorker, tenia = !!sw.controller, reg = null, inicio = Date.now(), tocado = false, pendiente = false, mirado = Date.now();
  ['pointerdown', 'keydown', 'scroll'].forEach(function (n) { addEventListener(n, function () { tocado = true; }, { capture: true, passive: true }); });
  function puede() { return (document.hidden || (!tocado && Date.now() - inicio < 15000)) && !document.querySelector('dialog[open], #app form, .mazo, [aria-busy="true"]'); }
  function cambia() { if (!puede()) return; if (pendiente) return location.reload(); if (reg && reg.waiting && tenia) reg.waiting.postMessage('ya'); }
  sw.addEventListener('controllerchange', function () { if (!tenia) { tenia = true; return; } pendiente = true; cambia(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return cambia();
    if (reg && Date.now() - mirado > 36e5) { mirado = Date.now(); reg.update().catch(function () {}); }
  });
  addEventListener('load', function () {
    sw.register('sw.js', { updateViaCache: 'none' }).then(function (r) {
      function mira() { var n = r.installing; if (n) n.addEventListener('statechange', function () { if (n.state === 'installed') cambia(); }); }
      reg = r; cambia(); mira(); r.addEventListener('updatefound', mira);
    }).catch(function () {});
  });
})();
