/**
 * Aide façon documentation : menu repliable sur mobile et sommaire « Sur cette page » qui suit la lecture.
 * Chargé juste après le menu (pas de defer) pour le replier avant l'affichage sur petit écran.
 */
(function () {
  var nav = document.querySelector('.s-doc-nav');
  if (nav && window.matchMedia) {
    var small = window.matchMedia('(max-width: 760px)');
    var sync = function () { nav.open = !small.matches; };
    sync();
    if (small.addEventListener) small.addEventListener('change', sync);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var links = Array.prototype.slice.call(document.querySelectorAll('.s-doc-toc a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var byId = {};
    var heads = links.map(function (a) {
      var id = decodeURIComponent(a.getAttribute('href').slice(1));
      byId[id] = a;
      return document.getElementById(id);
    }).filter(Boolean);
    var visible = {};
    var mark = function (id) {
      links.forEach(function (a) { a.classList.toggle('is-active', a === byId[id]); });
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      for (var i = 0; i < heads.length; i++) {
        if (visible[heads[i].id]) { mark(heads[i].id); return; }
      }
    }, { rootMargin: '-80px 0px -60% 0px' });
    heads.forEach(function (h) { io.observe(h); });
    mark(heads[0].id);
  });
})();
