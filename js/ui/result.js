window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  const SEVERITY_META = {
    ringan: { name: 'Indikasi Stres Ringan', icon: 'check' },
    sedang: { name: 'Indikasi Stres Sedang', icon: 'alert' },
    berat: { name: 'Indikasi Stres Berat', icon: 'shield' },
    belum_dapat_disimpulkan: { name: 'Belum Dapat Disimpulkan', icon: 'help' }
  };

  const MATCH_LABELS = {
    matched: ['teal', 'Cocok'],
    not_matched: ['neutral', 'Tidak cocok'],
    skipped_by_mode: ['gold', 'Dilewati mode']
  };

  function evidenceMeter(level) {
    const filled = level === 'Bukti kuat' ? 3 : (level === 'Bukti sedang' ? 2 : 1);
    return `<span class="evidence-meter" aria-hidden="true">${[1, 2, 3].map(n => `<span class="evidence-pip ${n <= filled ? 'is-filled' : ''}"></span>`).join('')}</span>`;
  }

  function currentRecord(id) {
    if (location.hash.indexOf('/draft') >= 0) {
      return JSON.parse(sessionStorage.getItem('spc.v1.draft') || '{}');
    }
    return (S.store.getConsultations().items || []).find(x => x.id === id);
  }

  S.ui.result = function (id) {
    const current = currentRecord(id);
    if (!current || !current.result) {
      return `
        <section class="empty-state">
          <h1>Hasil tidak ditemukan</h1>
          <p>Data konsultasi tidak tersedia atau belum dibuat.</p>
          <a class="btn primary" href="#/konsultasi">Mulai konsultasi</a>
        </section>`;
    }

    const r = current.result;
    const settings = S.store.getSettings();
    const mode = current.engineMode || settings.mode;
    const sev = SEVERITY_META[r.severity] || SEVERITY_META.belum_dapat_disimpulkan;
    const reasonText = r.severity === 'belum_dapat_disimpulkan'
      ? 'Bukti belum cukup atau saling bertentangan, sehingga sistem tidak memaksakan tingkat stres.'
      : (r.severityReason || 'Berdasarkan aturan yang cocok dengan gejala dan kondisi yang dimasukkan.');

    let h = '';

    if (mode === 'prototipe') {
      h += `
        <div class="banner warning" role="status">
          <span class="banner-icon">${S.ui.icon('alert')}</span>
          <div class="banner-body"><strong>Mode Prototipe aktif.</strong> Aturan yang digunakan di bawah ini masih berstatus draft atau perlu validasi pakar.</div>
        </div>`;
    }

    if ((r.flags || []).includes('perlu_pemeriksaan_lanjutan')) {
      h += `
        <div class="banner danger" role="alert">
          <span class="banner-icon">${S.ui.icon('shield')}</span>
          <div class="banner-body"><strong>Perlu pemeriksaan lanjutan.</strong> Ada tanda yang mengarah pada kemungkinan penyakit. Sistem ini tidak dapat memastikan penyakit; hubungi dokter hewan ikan atau ahli kesehatan ikan.</div>
        </div>`;
    }

    h += `
      <section class="severity-header ${S.ui.esc(r.severity)}" aria-labelledby="result-heading">
        <div class="severity-badge-icon">${S.ui.icon(sev.icon, 'icon-lg')}</div>
        <div>
          <h1 id="result-heading">${S.ui.esc(sev.name)}</h1>
          <p style="margin-bottom:0">${S.ui.esc(reasonText)}</p>
          <div class="severity-meta">
            ${S.ui.statusBadge(mode)}
            <span class="tag neutral tabular">KB v${S.ui.esc(current.kbVersion)}</span>
            ${current.fishLabel ? `<span class="tag accent">${S.ui.esc(current.fishLabel)}</span>` : ''}
            ${r.severity !== 'belum_dapat_disimpulkan' ? '<span class="tag neutral">Dukungan responden bukan probabilitas</span>' : ''}
          </div>
        </div>
      </section>`;

    // Suspected causes
    h += '<section class="section-gap"><h2>Dugaan penyebab yang perlu diperiksa</h2>';
    if (!r.causes || !r.causes.length) {
      h += `
        <div class="notice">
          <span class="banner-icon">${S.ui.icon('info')}</span>
          <div class="banner-body">
            <p style="margin-bottom:6px"><strong>Belum cukup data kondisi untuk menduga penyebab.</strong></p>
            <p style="margin-bottom:0">Lengkapi data suhu air, pH, jadwal ganti air, volume wadah, riwayat pemindahan/aklimatisasi, atau pola pakan untuk mempersempit penyebab.</p>
          </div>
        </div>`;
    } else {
      h += '<div class="list">' + r.causes.map((c, idx) => `
        <details class="cause-item" ${idx === 0 ? 'open' : ''}>
          <summary>
            <span class="summary-main">
              <span class="tag accent tabular">${S.ui.esc(c.code)}</span>
              <span>${S.ui.esc(c.name)}</span>
              ${evidenceMeter(c.level)}
              <span class="tag neutral">${S.ui.esc(c.level)}</span>
            </span>
            <span class="summary-chevron">${S.ui.icon('chevron')}</span>
          </summary>
          <div class="details-content">
            <div class="cause-columns">
              <div>
                <h3>Fakta pendukung</h3>
                <ul>${c.support.length ? c.support.map(x => `<li>${S.ui.esc(x)}</li>`).join('') : '<li>Tidak ada</li>'}</ul>
              </div>
              <div>
                <h3>Fakta bertentangan</h3>
                <ul>${c.conflict.length ? c.conflict.map(x => `<li>${S.ui.esc(x)}</li>`).join('') : '<li>Tidak ada</li>'}</ul>
              </div>
              <div>
                <h3>Data belum diisi</h3>
                <ul>${c.missing.length ? [...new Set(c.missing)].map(x => `<li>${S.ui.esc(x)}</li>`).join('') : '<li>Tidak ada</li>'}</ul>
              </div>
            </div>
          </div>
        </details>`).join('') + '</div>';
    }
    h += '</section>';

    // Reasoning trace
    const traceRows = (current.trace || []).map(t => {
      const m = MATCH_LABELS[t.matchStatus] || ['neutral', t.matchStatus];
      return `
        <tr>
          <td data-label="ID" class="tabular"><strong>${S.ui.esc(t.ruleId)}</strong></td>
          <td data-label="Versi" class="tabular">v${S.ui.esc(t.ruleVersion)}</td>
          <td data-label="Status">${S.ui.statusBadge(t.ruleStatus)}</td>
          <td data-label="Pencocokan"><span class="tag ${m[0]}">${S.ui.esc(m[1])}</span></td>
          <td data-label="Penjelasan">${S.ui.esc(t.explanation)}</td>
        </tr>`;
    }).join('');

    h += `
      <section class="section-gap">
        <h2>Mengapa hasil ini muncul</h2>
        <details class="accordion">
          <summary>
            <span>Aturan dan jejak penalaran (${(current.trace || []).length} aturan dievaluasi)</span>
            <span class="summary-chevron">${S.ui.icon('chevron')}</span>
          </summary>
          <div class="details-content">
            <div class="table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Versi</th><th>Status</th><th>Pencocokan</th><th>Penjelasan</th></tr></thead>
                <tbody>${traceRows}</tbody>
              </table>
            </div>
          </div>
        </details>
        <details class="accordion">
          <summary>
            <span>Fakta input dan versi basis pengetahuan</span>
            <span class="summary-chevron">${S.ui.icon('chevron')}</span>
          </summary>
          <div class="details-content">
            <p class="muted" style="margin-bottom:10px">Versi KB: ${S.ui.esc(current.kbVersion)} | Mode: ${S.ui.esc(mode)}</p>
            <pre>${S.ui.esc(JSON.stringify(current.facts, null, 2))}</pre>
          </div>
        </details>
      </section>`;

    // Recommendations
    h += '<section class="section-gap"><h2>Tindak lanjut yang disarankan</h2>';
    const rec = r.recommendations || [];
    if (rec.length) {
      h += '<div class="list">' + rec.map(x => `
        <div class="card card-compact rec-card">
          <div>${S.ui.esc(x.text)}</div>
          <div class="rec-meta">
            <span class="tag neutral tabular">${x.support.agree}/${x.support.total} responden</span>
            ${S.ui.statusBadge(x.status)}
          </div>
        </div>`).join('') + '</div>';
    } else {
      h += '<div class="notice"><span class="banner-icon">' + S.ui.icon('info') + '</span><div class="banner-body">Belum ada rekomendasi tervalidasi untuk penyebab yang terdeteksi pada mode ini.</div></div>';
    }
    h += '<p class="muted" style="margin-top:10px;font-size:0.86rem">Catatan celah basis pengetahuan: belum ada rekomendasi tervalidasi khusus untuk penyebab S03 (pH).</p></section>';

    // Actions
    h += `
      <section class="section-gap no-print">
        <h2>Tindakan</h2>
        <div class="toolbar">
          <button type="button" id="saveResult" class="primary">${S.ui.icon('save', 'icon-sm')} Simpan ke riwayat</button>
          <button type="button" id="printResult">${S.ui.icon('print', 'icon-sm')} Cetak / PDF</button>
          <button type="button" id="copyResult">${S.ui.icon('copy', 'icon-sm')} Salin ringkasan</button>
          <button type="button" id="downloadResult">${S.ui.icon('download', 'icon-sm')} Unduh JSON</button>
          <a class="btn" href="#/konsultasi">Ubah jawaban / konsultasi baru</a>
        </div>
      </section>
      <p class="muted" style="margin-top:24px;font-size:0.86rem">Hasil ini merupakan bantuan keputusan awal berdasarkan 3 responden, bukan diagnosis dan bukan pengganti dokter hewan ikan. Angka seperti 3/3 menunjukkan kesepakatan responden dalam sampel, bukan probabilitas atau akurasi klinis.</p>`;

    return h;
  };

  S.ui.bindResult = function () {
    const getActive = () => {
      if (location.hash.includes('/draft')) return JSON.parse(sessionStorage.getItem('spc.v1.draft') || '{}');
      return (S.store.getConsultations().items || []).find(x => x.id === decodeURIComponent(location.hash.split('/').pop() || ''));
    };

    const saveBtn = document.getElementById('saveResult');
    if (saveBtn) saveBtn.onclick = () => {
      const c = getActive();
      if (!c || !c.result) return;
      const all = S.store.getConsultations();
      if (!(all.items || []).some(x => x.id === c.id)) {
        c.id = 'C-' + Date.now();
        S.store.saveConsultation(c);
        sessionStorage.setItem('spc.v1.draft', JSON.stringify(c));
        S.store.audit({ name: 'Pengguna', role: 'Pengguna' }, 'simpan', 'consultation', c.id, null, c);
        S.ui.toast('Konsultasi disimpan ke riwayat.');
      } else {
        S.ui.toast('Konsultasi ini sudah tersimpan di riwayat.');
      }
    };

    const printBtn = document.getElementById('printResult');
    if (printBtn) printBtn.onclick = () => window.print();

    const copyBtn = document.getElementById('copyResult');
    if (copyBtn) copyBtn.onclick = () => {
      const c = getActive();
      if (!c || !c.result) return;
      const sev = (SEVERITY_META[c.result.severity] || {}).name || c.result.severity;
      const causes = (c.result.causes || []).map(x => x.code).join(', ') || 'Belum ada dugaan penyebab';
      S.ui.copyText(`${sev}: ${causes}`);
    };

    const dlBtn = document.getElementById('downloadResult');
    if (dlBtn) dlBtn.onclick = () => {
      const c = getActive();
      if (!c) return;
      S.ui.download('hasil-konsultasi.json', JSON.stringify(c, null, 2));
    };
  };
})(window.SPC);
