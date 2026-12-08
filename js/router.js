window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  const ROUTE_ORDER = {
    '': 0,
    konsultasi: 1,
    hasil: 1,
    riwayat: 2,
    bandingkan: 2,
    admin: 3
  };

  let lastRouteIndex = null;

  function setActiveNav(path) {
    const active = path === 'hasil' ? 'konsultasi' : (path === 'bandingkan' ? 'riwayat' : path);
    document.querySelectorAll('.topbar nav a[data-route]').forEach(link => {
      if (link.dataset.route === active) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function animateMain(main, path) {
    const nextIndex = Object.prototype.hasOwnProperty.call(ROUTE_ORDER, path) ? ROUTE_ORDER[path] : 0;
    const enterClass = (lastRouteIndex !== null && nextIndex < lastRouteIndex)
      ? 'view-enter-left'
      : 'view-enter-right';
    lastRouteIndex = nextIndex;

    main.classList.remove('view-enter-right', 'view-enter-left');
    void main.offsetWidth;
    main.classList.add(enterClass);
  }

  S.router = {
    route() {
      const hash = location.hash || '#/';
      const segments = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
      const path = segments.shift() || '';
      const args = segments;
      const main = document.getElementById('main');

      setActiveNav(path);

      if (path === '/' || path === '') {
        main.innerHTML = S.ui.home();
      } else if (path === 'konsultasi') {
        S.ui.wizard();
      } else if (path === 'hasil') {
        main.innerHTML = S.ui.result(decodeURIComponent(args[0] || ''));
        S.ui.bindResult();
      } else if (path === 'riwayat') {
        main.innerHTML = S.ui.history();
        S.ui.bindHistory();
      } else if (path === 'bandingkan') {
        main.innerHTML = S.ui.compare((args[0] || '').split(',').map(decodeURIComponent));
      } else if (path === 'admin') {
        if (args[0]) main.innerHTML = S.ui.admin(args[0]);
        else main.innerHTML = S.ui.adminGate();
        S.ui.bindAdminGate && S.ui.bindAdminGate();
        S.ui.bindAdmin && S.ui.bindAdmin(args[0]);
      } else {
        main.innerHTML = `<section class="empty-state"><h1>Halaman tidak ditemukan</h1><p>Tautan yang Anda buka tidak tersedia di aplikasi ini.</p><a class="btn primary" href="#/">Kembali ke beranda</a></section>`;
      }

      animateMain(main, path);
      S.ui.enhanceDetails && S.ui.enhanceDetails(main);
    }
  };

  window.addEventListener('hashchange', () => S.router.route());
})(window.SPC);
