window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  const SEVERITY_TAG = {
    ringan: ['teal', 'Ringan'],
    sedang: ['gold', 'Sedang'],
    berat: ['coral', 'Berat'],
    belum_dapat_disimpulkan: ['neutral', 'Belum dapat disimpulkan']
  };

  function renderItems(list, isSearch) {
    if (!list.length) {
      if (isSearch) {
        return '<div class="empty-state"><h2>Tidak ada hasil pencarian</h2><p style="margin-bottom:0">Coba kata kunci lain atau kosongkan kolom pencarian.</p></div>';
      }
      return `
        <div class="empty-state">
          <h2>Belum ada konsultasi tersimpan</h2>
          <p>Setelah menyelesaikan konsultasi, klik "Simpan ke riwayat" pada halaman hasil agar catatan tersimpan di browser ini.</p>
          <a class="btn primary" href="#/konsultasi">Mulai konsultasi</a>
        </div>`;
    }

    return list.map(c => {
      const sev = SEVERITY_TAG[c.result && c.result.severity] || ['neutral', 'Tidak diketahui'];
      const topCause = (c.result && c.result.causes && c.result.causes[0]) ? c.result.causes[0].code : 'Tanpa penyebab';
      const dateText = new Date(c.createdAt).toLocaleString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });
      return `
        <div class="history-card">
          <input type="checkbox" class="compare-check" value="${S.ui.esc(c.id)}" aria-label="Pilih ${S.ui.esc(c.fishLabel || 'Ikan tanpa nama')} untuk dibandingkan">
          <div class="history-info">
            <div class="history-title">
              <strong>${S.ui.esc(c.fishLabel || 'Ikan tanpa nama')}</strong>
              <span class="tag ${sev[0]}">${S.ui.esc(sev[1])}</span>
              ${c.fishVariety ? `<span class="tag neutral">${S.ui.esc(c.fishVariety)}</span>` : ''}
            </div>
            <div class="history-meta">
              <span>${S.ui.esc(dateText)}</span>
              <span>Utama: ${S.ui.esc(topCause)}</span>
              <span>KB v${S.ui.esc(c.kbVersion)}</span>
              <span>${S.ui.esc(c.engineMode)}</span>
            </div>
          </div>
          <a class="btn" href="#/hasil/${encodeURIComponent(c.id)}">Lihat detail</a>
        </div>`;
    }).join('');
  }

  S.ui.history = function () {
    const items = S.store.getConsultations().items || [];
    return `
      <div class="wizard-intro">
        <h1>Riwayat konsultasi</h1>
        <p>Semua riwayat disimpan secara lokal di browser. Centang tepat 2 catatan untuk membandingkan perkembangannya.</p>
      </div>
      <div class="card card-compact" style="margin-bottom:16px">
        <div class="field" style="margin:0">
          <label for="fishSearch">Cari berdasarkan nama ikan</label>
          <input id="fishSearch" type="search" placeholder="Ketik nama atau label ikan...">
        </div>
      </div>
      <div id="historyList" class="list">${renderItems(items, false)}</div>
      <div class="toolbar section-gap">
        <button type="button" id="compareSelected" class="primary" disabled>${S.ui.icon('compare', 'icon-sm')} Bandingkan (pilih 2)</button>
        <button type="button" id="exportHistory">${S.ui.icon('download', 'icon-sm')} Ekspor JSON</button>
        <button type="button" id="exportAnonymous">${S.ui.icon('download', 'icon-sm')} Ekspor anonim</button>
        <button type="button" id="deleteAll" class="danger">${S.ui.icon('trash', 'icon-sm')} Hapus semua</button>
      </div>`;
  };

  S.ui.bindHistory = function () {
    const updateCompareButton = () => {
      const checked = document.querySelectorAll('.compare-check:checked').length;
      const btn = document.getElementById('compareSelected');
      if (btn) btn.disabled = checked !== 2;
    };

    const input = document.getElementById('fishSearch');
    if (input) {
      input.oninput = () => {
        const q = input.value.trim().toLowerCase();
        const items = (S.store.getConsultations().items || []).filter(c => (c.fishLabel || '').toLowerCase().includes(q));
        document.getElementById('historyList').innerHTML = renderItems(items, q.length > 0);
        updateCompareButton();
      };
    }

    const list = document.getElementById('historyList');
    if (list) list.addEventListener('change', updateCompareButton);

    const comp = document.getElementById('compareSelected');
    if (comp) {
      comp.onclick = () => {
        const ids = [...document.querySelectorAll('.compare-check:checked')].map(x => encodeURIComponent(x.value));
        if (ids.length === 2) location.hash = '#/bandingkan/' + ids.join(',');
      };
    }

    const ex = document.getElementById('exportHistory');
    if (ex) ex.onclick = () => S.ui.download('riwayat.json', JSON.stringify(S.store.getConsultations(), null, 2));

    const anon = document.getElementById('exportAnonymous');
    if (anon) {
      anon.onclick = () => {
        const d = S.store.getConsultations();
        const copy = JSON.parse(JSON.stringify(d));
        (copy.items || []).forEach(x => {
          x.fishLabel = '';
          if (x.facts) x.facts.fishLabel = '';
        });
        S.ui.download('riwayat-anonim.json', JSON.stringify(copy, null, 2));
      };
    }

    const da = document.getElementById('deleteAll');
    if (da) {
      da.onclick = () => {
        S.ui.modal(`
          <h2>Hapus semua riwayat?</h2>
          <p>Seluruh catatan konsultasi lokal akan dihapus permanen. Ekspor cadangan terlebih dahulu jika masih diperlukan.</p>
          <div class="toolbar">
            <button type="button" id="confirmDeleteAll" class="danger">Hapus semua</button>
            <button type="button" id="cancelDeleteAll">Batal</button>
          </div>`);
        const confirmBtn = document.getElementById('confirmDeleteAll');
        const cancelBtn = document.getElementById('cancelDeleteAll');
        if (confirmBtn) {
          confirmBtn.onclick = () => {
            S.store.saveConsultations({ schemaVersion: 1, items: [] });
            S.ui.closeModal(() => S.router.route());
            S.ui.toast('Semua riwayat telah dihapus.');
          };
        }
        if (cancelBtn) cancelBtn.onclick = () => S.ui.closeModal();
      };
    }
  };
})(window.SPC);
