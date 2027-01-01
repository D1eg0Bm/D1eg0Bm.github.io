// Claro u oscuro: lo que se elija en Perfil o, si no, lo que diga el móvil. Va antes que el estilo para que no parpadee. Se guarda solo en este móvil.
(function () {
  var CLAVE = 'mydiet.tema', R = document.documentElement, sis = matchMedia('(prefers-color-scheme: dark)');
  function elegido() { var v; try { v = localStorage.getItem(CLAVE); } catch (e) {} return v === 'claro' || v === 'oscuro' ? v : 'auto'; }
  function pon() {
    var v = elegido(), t = v === 'auto' ? (sis.matches ? 'oscuro' : 'claro') : v;
    R.setAttribute('data-tema', t);
    document.querySelector('meta[name=theme-color]').content = t === 'oscuro' ? '#0D1210' : '#FFFFFF';
    document.querySelector('meta[name=color-scheme]').content = t === 'oscuro' ? 'dark' : 'light';
  }
  pon();
  if (sis.addEventListener) sis.addEventListener('change', pon); else sis.addListener(pon);
  addEventListener('storage', function (ev) { if (!ev.key || ev.key === CLAVE) pon(); });
  addEventListener('pageshow', pon);
  window.tema = { elegido: elegido, elige: function (v) { try { if (v === 'auto') localStorage.removeItem(CLAVE); else localStorage.setItem(CLAVE, v); } catch (e) {} pon(); } };
})();
