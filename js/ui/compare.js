window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  const SEVERITY_TAG = {
    ringan: ['teal', 'Ringan'],
    sedang: ['gold', 'Sedang'],
    berat: ['coral', 'Berat'],
    belum_dapat_disimpulkan: ['neutral', 'Belum dapat disimpulkan']
  };

  function cardHtml(rec, label) {
    const sev = SEVERITY_TAG[rec.result && rec.result.severity] || ['neutral', 'Tidak diketahui'];
    const sym = (rec.facts && rec.facts.symptoms && rec.facts.symptoms.length) ? rec.facts.symptoms.join(', ') : 'Tidak ada';
    const causes = (rec.result && rec.result.causes && rec.result.causes.length)
      ? rec.result.causes.map(x => `${x.code} (${x.level})`).join(', ')
      : 'Tidak ada';
    const dateText = new Date(rec.createdAt).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    return `
      <article class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px">
          <span class="tag neutral">${S.ui.esc(label)}</span>
          <span class="tag ${sev[0]}">${S.ui.esc(sev[1])}</span>
        </div>
        <h2 style="margin-bottom:4px">${S.ui.esc(rec.fishLabel || 'Ikan tanpa nama')}</h2>
        <p class="muted tabular" style="font-size:0.86rem;margin-bottom:16px">${S.ui.esc(dateText)}</p>
        <dl class="review-dl">
          <div><dt>Jenis ikan</dt><dd>${S.ui.esc(rec.fishVariety || 'Tidak diisi')}</dd></div>
          <div><dt>Gejala</dt><dd>${S.ui.esc(sym)}</dd></div>
          <div><dt>Suhu / pH</dt><dd>${rec.facts?.tempC ?? '—'} °C / ${rec.facts?.phValue ?? '—'}</dd></div>
          <div><dt>Ganti air / Volume</dt><dd>${rec.facts?.waterChangeDaysAgo ?? '—'} hr / ${rec.facts?.volumeL ?? '—'} L</dd></div>
          <div><dt>Dugaan penyebab</dt><dd>${S.ui.esc(causes)}</dd></div>
          <div><dt>Mode / Versi KB</dt><dd>${S.ui.esc(rec.engineMode)} / v${S.ui.esc(rec.kbVersion)}</dd></div>
        </dl>
        <div class="toolbar" style="margin-top:16px">
          <a class="btn" href="#/hasil/${encodeURIComponent(rec.id)}">Buka detail lengkap</a>
        </div>
      </article>`;
  }

  S.ui.compare = function (ids) {
    const items = S.store.getConsultations().items || [];
    const a = items.find(x => x.id === ids[0]);
    const b = items.find(x => x.id === ids[1]);

    if (!a || !b) {
      return `
        <section class="empty-state">
          <h1>Data perbandingan tidak lengkap</h1>
          <p>Pilih 2 riwayat konsultasi dari halaman Riwayat untuk dibandingkan berdampingan.</p>
          <a class="btn primary" href="#/riwayat">Kembali ke riwayat</a>
        </section>`;
    }

    return `
      <div class="wizard-intro">
        <h1>Perbandingan konsultasi</h1>
        <p>Tinjau perubahan gejala, parameter air, dan indikasi tingkat stres di antara dua pencatatan.</p>
      </div>
      <div class="compare-grid">
        ${cardHtml(a, 'Catatan 1')}
        ${cardHtml(b, 'Catatan 2')}
      </div>
      <div class="toolbar section-gap">
        <a class="btn" href="#/riwayat">${S.ui.icon('back', 'icon-sm')} Kembali ke riwayat</a>
      </div>`;
  };
})(window.SPC);
