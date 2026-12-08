window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  S.ui.adminGate = function () {
    const auth = S.store.getAuth();
    const noPin = !auth.pins || Object.keys(auth.pins).length === 0;
    return `
      <div style="max-width:540px">
        <div class="wizard-intro">
          <h1>${noPin ? 'Buat PIN pengelolaan pertama' : 'Masuk panel pengelolaan'}</h1>
          <p>${noPin ? 'Atur PIN awal untuk membuka panel basis pengetahuan, parameter, dan skenario uji.' : 'Masukkan peran, nama aktor untuk jejak audit, dan PIN Anda.'}</p>
        </div>
        <div class="banner warning">
          <span class="banner-icon">${S.ui.icon('alert')}</span>
          <div class="banner-body">Gerbang PIN ini adalah pembatas antarmuka lokal, bukan autentikasi server. Siapa pun dengan akses DevTools dapat mengubah penyimpanan lokal browser.</div>
        </div>
        <div class="card">
          <form id="gateForm">
            <div class="field">
              <label for="role">Peran</label>
              <select id="role">
                <option value="Admin">Administrator</option>
                <option value="Pakar">Pakar / Validator</option>
              </select>
            </div>
            <div class="field">
              <label for="actorName">Nama aktor (dicatat di jejak audit)</label>
              <input id="actorName" required autocomplete="name" placeholder="Nama Anda">
            </div>
            <div class="field">
              <label for="pin">PIN (minimal 6 karakter)</label>
              <input id="pin" type="password" minlength="6" required autocomplete="current-password">
            </div>
            <div class="toolbar" style="margin-top:16px">
              <button class="primary" type="submit">${noPin ? 'Simpan PIN dan masuk' : 'Masuk pengelolaan'}</button>
            </div>
          </form>
        </div>
      </div>`;
  };

  S.ui.bindAdminGate = function () {
    const form = document.getElementById('gateForm');
    if (!form) return;
    form.onsubmit = async e => {
      e.preventDefault();
      const role = document.getElementById('role').value;
      const name = document.getElementById('actorName').value.trim();
      const pin = document.getElementById('pin').value;
      const auth = S.store.getAuth();
      auth.pins = auth.pins || {};
      const h = await S.store.hash(pin);
      if (!Object.keys(auth.pins).length) {
        auth.pins[role] = h;
        S.store.saveAuth(auth);
        S.store.audit({ name, role }, 'buat-pin', 'auth', 'pin', null, { role });
        S.ui.toast('PIN dibuat.');
      } else if (auth.pins[role] !== h) {
        return S.ui.toast('PIN tidak cocok untuk peran ini.', 'danger');
      }
      sessionStorage.setItem('spc.v1.session', JSON.stringify({ role, name, at: new Date().toISOString() }));
      location.hash = '#/admin/ringkasan';
      S.router.route();
    };
  };

  S.ui.adminSession = function () {
    try {
      return JSON.parse(sessionStorage.getItem('spc.v1.session') || 'null');
    } catch (e) {
      return null;
    }
  };
})(window.SPC);
