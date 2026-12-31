// Se carga antes que lo demás. Si el móvil mezcla archivos de dos versiones, la página no arranca: aquí se bajan de nuevo todos y se recarga una vez.
(function () {
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var CLAVE = 'puchero.arranque', hecho = false;
  function vacia() { var a = document.getElementById('app'); return !a || !a.children.length || !!a.querySelector('[data-abriendo]'); }
  function avisa() {
    var a = document.getElementById('app'); if (!a) return;
    a.innerHTML = '<div class="vacio"><h1>No se ha podido abrir</h1><p>Comprueba la conexión y vuelve a intentarlo. Si sigue igual, actualiza el móvil o abre el enlace en otro navegador.</p><button type="button" class="b">Volver a intentarlo</button></div>';
    a.querySelector('button').onclick = function () { hecho = false; repara(true); };
  }
  function repara(forzar) {
    if (hecho || (!forzar && !vacia())) return; hecho = true;
    var antes = 0; try { antes = +sessionStorage.getItem(CLAVE) || 0; } catch (e) { antes = forzar ? 0 : Date.now(); }
    if (!forzar && Date.now() - antes < 60000) return avisa();
    try { sessionStorage.setItem(CLAVE, Date.now()); } catch (e) {}
    var fs = ['arranque.js', 'app.js', 'lista.js', 'probar.js', 'tienda.js', 'comun.js', 'dibujo.js', 'motor.js', 'calculo.js', 'cambios.js', 'estacion.js', 'estilo.css', 'datos/alimentos.js', 'datos/recetas.js', 'datos/ampliacion.js', 'datos/fotos.js', 'datos/catalogo.json', 'datos/tienda.json'];
    Promise.all(fs.map(function (f) { return fetch(f, { cache: 'reload' }); })).then(function () { location.reload(); }, avisa);
  }
  addEventListener('error', function (ev) { if (ev.message || (ev.target && ev.target.tagName === 'SCRIPT')) setTimeout(repara, 50); }, true);
  addEventListener('unhandledrejection', function () { setTimeout(repara, 50); });
  setTimeout(repara, 12000);
})();
