window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  const MENU = [
    ['ringkasan', 'Ringkasan'],
    ['taksonomi', 'Taksonomi'],
    ['responden', 'Responden & Opini'],
    ['parameter', 'Parameter'],
    ['aturan', 'Aturan'],
    ['rekomendasi', 'Rekomendasi'],
    ['validasi', 'Antrean validasi'],
    ['uji', 'Skenario uji'],
    ['audit', 'Jejak audit'],
    ['backup', 'Backup & Reset']
  ];

  function esc(value) {
    return S.ui.esc(value);
  }

  function actor() {
    return S.ui.adminSession() || { name: 'Anonim', role: 'Admin' };
  }

  S.ui.admin = function (sub) {
    const session = S.ui.adminSession();
    if (!session) return S.ui.adminGate();

    const activeSub = sub || 'ringkasan';
    const kb = S.store.getKB();
    const settings = S.store.getSettings();
    let content = '';

    if (activeSub === 'ringkasan') content = ringkasan(kb, settings);
    else if (activeSub === 'taksonomi') content = tax(kb);
    else if (activeSub === 'responden') content = responden(kb);
    else if (activeSub === 'parameter') content = parameter();
    else if (activeSub === 'aturan') content = rules(kb);
    else if (activeSub === 'rekomendasi') content = recs(kb);
    else if (activeSub === 'validasi') content = queue(kb);
    else if (activeSub === 'uji') content = tests();
    else if (activeSub === 'audit') content = auditView();
    else if (activeSub === 'backup') content = backup();

    return `
      <div class="admin-layout">
        <aside class="admin-nav" aria-label="Menu pengelolaan">
          <div class="admin-nav-head">
            <strong>${esc(session.name)}</strong>
            <span>${esc(session.role)}</span>
          </div>
          ${MENU.map(x => `<a class="btn ${activeSub === x[0] ? 'active' : ''}" href="#/admin/${x[0]}" ${activeSub === x[0] ? 'aria-current="page"' : ''}>${esc(x[1])}</a>`).join('')}
          <div class="admin-nav-sep"></div>
          <button type="button" id="logout">${S.ui.icon('logout', 'icon-sm')} Keluar</button>
        </aside>
        <section style="min-width:0">${content}</section>
      </div>`;
  };

  function ringkasan(kb, s) {
    const open = (kb.validationQueue || []).filter(x => x.status === 'open').length;
    const counts = {};
    (kb.rules || []).forEach(r => { counts[r.status] = (counts[r.status] || 0) + 1; });
    return `
      <div class="wizard-intro">
        <h1>Ringkasan basis pengetahuan</h1>
        <p class="tabular">Versi KB v${esc(kb.kbVersion)} — ${open} antrean validasi masih terbuka.</p>
      </div>
      <div class="grid3" style="margin-bottom:20px">
        <div class="stat-card"><span>Aturan disetujui</span><strong>${counts.disetujui || 0}</strong></div>
        <div class="stat-card"><span>Aturan draft</span><strong>${counts.draft || 0}</strong></div>
        <div class="stat-card"><span>Perlu validasi</span><strong>${counts.perlu_validasi || 0}</strong></div>
      </div>
      <div class="card">
        <div class="field" style="margin-top:0">
          <label for="mode">Mode mesin inferensi</label>
          <select id="mode">
            <option value="prototipe" ${s.mode === 'prototipe' ? 'selected' : ''}>Prototipe (jalankan draft, perlu validasi, dan disetujui)</option>
            <option value="ketat" ${s.mode === 'ketat' ? 'selected' : ''}>Ketat (hanya aturan disetujui + aturan keselamatan)</option>
          </select>
        </div>
        <p class="muted" style="margin-bottom:0;font-size:0.88rem">Setiap perubahan mode dicatat otomatis ke jejak audit.</p>
      </div>`;
  }

  function tax(kb) {
    return `
      <div class="wizard-intro">
        <h1>Taksonomi gejala dan penyebab</h1>
        <p>Ubah label atau status aktif. Revisi sebelumnya disimpan pada riwayat masing-masing item.</p>
      </div>
      <h2>Gejala</h2>
      <div class="list" style="margin-bottom:24px">
        ${kb.symptoms.map(s => `
          <div class="card tax-row">
            <strong class="tabular">${s.code}</strong>
            <input type="text" data-symptom-name="${s.code}" value="${esc(s.name)}" aria-label="Nama gejala ${s.code}">
            <label class="check-item"><input type="checkbox" data-symptom-active="${s.code}" ${s.active ? 'checked' : ''}> Aktif</label>
          </div>`).join('')}
      </div>
      <h2>Penyebab</h2>
      <div class="list" style="margin-bottom:20px">
        ${kb.causes.map(s => `
          <div class="card tax-row">
            <strong class="tabular">${s.code}</strong>
            <input type="text" data-cause-name="${s.code}" value="${esc(s.name)}" aria-label="Nama penyebab ${s.code}">
            <label class="check-item"><input type="checkbox" data-cause-active="${s.code}" ${s.active ? 'checked' : ''}> Aktif</label>
          </div>`).join('')}
      </div>
      <div class="toolbar">
        <button type="button" id="saveTax" class="primary">${S.ui.icon('save', 'icon-sm')} Simpan taksonomi</button>
      </div>
      <div class="notice" style="margin-top:16px">
        <span class="banner-icon">${S.ui.icon('info')}</span>
        <div class="banner-body">Celah data saat ini: G09 belum memiliki tautan penyebab; S03 belum memiliki rekomendasi di basis pengetahuan.</div>
      </div>`;
  }

  function responden(kb) {
    return `
      <div class="wizard-intro">
        <h1>Responden dan data mentah</h1>
        <p>Sumber pengetahuan awal yang digunakan dalam perancangan aturan prototipe.</p>
      </div>
      <div class="grid3" style="margin-bottom:24px">
        ${kb.respondents.map(r => `
          <div class="card card-compact">
            <h3 style="margin-bottom:4px">${esc(r.displayName)}</h3>
            <p class="muted" style="font-size:0.88rem;margin-bottom:6px">${esc(r.role)}</p>
            <p style="font-size:0.88rem;margin-bottom:0">${esc(r.experience)} — ${esc(r.origin)}</p>
          </div>`).join('')}
      </div>
      <h2>Skenario kasus survei</h2>
      <div class="grid2" style="margin-bottom:24px">
        <div class="card card-compact"><h3>Kasus A</h3><p style="margin-bottom:0">${esc(kb.caseA)}</p></div>
        <div class="card card-compact"><h3>Kasus B</h3><p style="margin-bottom:0">${esc(kb.caseB)}</p></div>
      </div>
      <h2>Parameter lingkungan mentah</h2>
      <pre>${esc(JSON.stringify(kb.environmentRaw, null, 2))}</pre>`;
  }

  function parameter() {
    const c = S.store.getConfig();
    return `
      <div class="wizard-intro">
        <h1>Parameter dan ambang</h1>
        <p>Setiap nilai konfigurasi disertai status sumber. Rincian pita suhu dan pH tetap menunggu validasi pakar.</p>
      </div>
      <form id="configForm" class="card" style="margin-bottom:20px">
        <div class="grid2">
          <div class="field">
            <label for="cfg-overdue">Hari ganti air dianggap terlambat</label>
            <input id="cfg-overdue" name="overdue" type="number" value="${c.waterChange.overdueDays}">
            <small>${esc(c.waterChange.source)} (${esc(c.waterChange.status)})</small>
          </div>
          <div class="field">
            <label for="cfg-volume">Volume wadah minimum (liter)</label>
            <input id="cfg-volume" name="volume" type="number" step="0.1" value="${c.container.minVolumeL}">
            <small>${esc(c.container.source)} (${esc(c.container.status)})</small>
          </div>
          <div class="field">
            <label for="cfg-move">Jendela pemindahan baru (hari)</label>
            <input id="cfg-move" name="move" type="number" value="${c.move.recentDays}">
            <small>${esc(c.move.source)} (${esc(c.move.status)})</small>
          </div>
        </div>
        <div class="field">
          <label>Ambang jumlah gejala (Ringan / Sedang / Berat)</label>
          <div class="grid3">
            <input name="ringan" type="number" aria-label="Ambang ringan" value="${c.countThresholds.ringanMin}">
            <input name="sedang" type="number" aria-label="Ambang sedang" value="${c.countThresholds.sedangMin}">
            <input name="berat" type="number" aria-label="Ambang berat" value="${c.countThresholds.beratMin}">
          </div>
          <small>${esc(c.countThresholds.source)} (${esc(c.countThresholds.status)})</small>
        </div>
        <div class="toolbar" style="margin-top:16px">
          <button class="primary" type="submit">${S.ui.icon('save', 'icon-sm')} Simpan parameter</button>
        </div>
      </form>
      <div class="grid2">
        <div class="card card-compact"><h3>Pita suhu</h3><pre>${esc(JSON.stringify(c.tempBands, null, 2))}</pre></div>
        <div class="card card-compact"><h3>Pita pH</h3><pre>${esc(JSON.stringify(c.phBands, null, 2))}</pre></div>
      </div>`;
  }

  function rules(kb) {
    return `
      <div class="wizard-intro">
        <h1>Daftar aturan inferensi</h1>
        <p>Persetujuan status aturan hanya dapat dilakukan saat masuk menggunakan peran Pakar / Validator.</p>
      </div>
      <div class="card card-compact" style="margin-bottom:20px">
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Tipe</th><th>Judul</th><th>Status</th><th>Aksi Pakar</th></tr></thead>
            <tbody>
              ${kb.rules.map(r => `
                <tr>
                  <td data-label="ID" class="tabular"><strong>${esc(r.id)}</strong></td>
                  <td data-label="Tipe">${esc(r.type)}</td>
                  <td data-label="Judul">${esc(r.title)}</td>
                  <td data-label="Status">${S.ui.statusBadge(r.status)}</td>
                  <td data-label="Aksi Pakar">
                    ${actor().role === 'Pakar'
                      ? `<div class="toolbar"><button type="button" data-review="${r.id}" data-action="disetujui">Setujui</button><button type="button" data-review="${r.id}" data-action="tolak">Tolak</button><button type="button" data-review="${r.id}" data-action="revisi">Revisi</button></div>`
                      : '<span class="muted">Perlu peran Pakar</span>'}
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <div class="field" style="margin-top:0">
          <label for="ruleEdit">Edit aturan (JSON ringkas — revisi akan menurunkan status ke draft)</label>
          <textarea id="ruleEdit" rows="9">${esc(JSON.stringify(kb.rules.find(r => r.id === 'R-01'), null, 2))}</textarea>
        </div>
        <button type="button" id="saveRule" class="primary">${S.ui.icon('save', 'icon-sm')} Simpan revisi JSON</button>
      </div>`;
  }

  function recs(kb) {
    return `
      <div class="wizard-intro">
        <h1>Rekomendasi tindak lanjut</h1>
        <p>Teks yang mengandung angka dosis (mg, ml, gram, sdt, tetes, ppt) atau kata "garam" akan ditolak oleh validator.</p>
      </div>
      <div class="list" style="margin-bottom:16px">
        ${kb.recommendations.map(r => `
          <div class="card card-compact">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
              <strong class="tabular">${r.id}</strong>
              <div class="rec-meta">
                <span class="tag neutral tabular">${r.support.agree}/${r.support.total} responden</span>
                ${S.ui.statusBadge(r.status)}
              </div>
            </div>
            <div class="field" style="margin:0">
              <textarea data-rec="${r.id}" rows="2" aria-label="Teks rekomendasi ${r.id}">${esc(r.text)}</textarea>
            </div>
          </div>`).join('')}
      </div>
      <button type="button" id="saveRecs" class="primary">${S.ui.icon('save', 'icon-sm')} Simpan rekomendasi</button>`;
  }

  function queue(kb) {
    return `
      <div class="wizard-intro">
        <h1>Antrean validasi pakar</h1>
        <p>Daftar celah dan konflik antar-responden yang memerlukan keputusan pakar.</p>
      </div>
      <div class="list" style="margin-bottom:16px">
        ${(kb.validationQueue || []).map(v => `
          <div class="card card-compact">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px">
              <span class="tag ${v.priority === 'Tinggi' ? 'coral' : 'gold'}">${esc(v.priority)}</span>
              <strong>${esc(v.title)}</strong>
            </div>
            <p class="muted" style="font-size:0.9rem;margin-bottom:10px">${esc(v.reason)}</p>
            <div class="grid2">
              <div class="field" style="margin:0">
                <label for="q-${v.id}">Status</label>
                <select id="q-${v.id}" data-queue="${v.id}">
                  <option value="open" ${v.status === 'open' ? 'selected' : ''}>Terbuka (open)</option>
                  <option value="resolved" ${v.status === 'resolved' ? 'selected' : ''}>Selesai (resolved)</option>
                </select>
              </div>
              <div class="field" style="margin:0">
                <label for="qn-${v.id}">Catatan keputusan</label>
                <input id="qn-${v.id}" data-queue-note="${v.id}" value="${esc(v.note || '')}" placeholder="Tambahkan catatan validasi">
              </div>
            </div>
          </div>`).join('')}
      </div>
      <button type="button" id="saveQueue" class="primary">${S.ui.icon('save', 'icon-sm')} Simpan antrean</button>`;
  }

  function tests() {
    return `
      <div class="wizard-intro">
        <h1>Skenario uji mesin inferensi</h1>
        <p>Jalankan rangkaian kasus uji bawaan langsung terhadap konfigurasi dan aturan yang aktif di browser saat ini.</p>
      </div>
      <div class="toolbar" style="margin-bottom:16px">
        <button type="button" id="runTests" class="primary">Jalankan semua uji</button>
      </div>
      <div id="testOutput" class="list">
        <div class="empty-state"><p style="margin-bottom:0">Klik "Jalankan semua uji" untuk mengevaluasi 12 skenario mesin.</p></div>
      </div>`;
  }

  function auditView() {
    const d = S.store.getAudit();
    return `
      <div class="wizard-intro">
        <h1>Jejak audit</h1>
        <p>Catatan perubahan pada basis pengetahuan, konfigurasi, konsultasi, dan backup (maksimal 2.000 entri lokal).</p>
      </div>
      <div class="toolbar" style="margin-bottom:16px">
        <button type="button" id="exportAudit">${S.ui.icon('download', 'icon-sm')} Ekspor audit JSON</button>
      </div>
      <div class="list">
        ${(d.items || []).slice(0, 100).map(a => `
          <details class="accordion">
            <summary>
              <span class="summary-main">
                <span class="tag neutral tabular">${esc(new Date(a.ts).toLocaleString('id-ID'))}</span>
                <strong>${esc(a.action)}</strong>
                <span class="muted">${esc(a.actor.name)} (${esc(a.entityId)})</span>
              </span>
              <span class="summary-chevron">${S.ui.icon('chevron')}</span>
            </summary>
            <div class="details-content">
              <pre>${esc(JSON.stringify({ before: a.before, after: a.after }, null, 2))}</pre>
            </div>
          </details>`).join('') || '<div class="empty-state"><p style="margin-bottom:0">Belum ada catatan audit.</p></div>'}
      </div>`;
  }

  function backup() {
    return `
      <div class="wizard-intro">
        <h1>Backup dan reset data</h1>
        <p>Ekspor seluruh data lokal (KB, parameter, riwayat, audit, pengaturan) ke JSON atau kembalikan ke data awal.</p>
      </div>
      <div class="card">
        <div class="toolbar">
          <button type="button" id="exportBackup" class="primary">${S.ui.icon('download', 'icon-sm')} Ekspor semua data</button>
          <button type="button" id="importBackup">Impor JSON cadangan</button>
          <button type="button" id="resetBackup" class="danger">${S.ui.icon('trash', 'icon-sm')} Reset ke data awal</button>
        </div>
        <input id="backupFile" type="file" accept="application/json" hidden>
      </div>`;
  }

  S.ui.bindAdmin = function (sub) {
    const session = S.ui.adminSession();
    if (!session) return;

    const activeSub = sub || 'ringkasan';

    document.getElementById('logout')?.addEventListener('click', () => {
      sessionStorage.removeItem('spc.v1.session');
      location.hash = '#/admin';
      S.router.route();
    });

    if (activeSub === 'ringkasan') {
      document.getElementById('mode')?.addEventListener('change', e => {
        const s = S.store.getSettings();
        const before = { ...s };
        s.mode = e.target.value;
        S.store.saveSettings(s);
        S.store.audit(actor(), 'ubah-mode', 'settings', 'mode', before, s);
        S.ui.toast('Mode mesin disimpan.');
      });
    }

    if (activeSub === 'taksonomi') {
      document.getElementById('saveTax')?.addEventListener('click', () => {
        const kb = S.store.getKB();
        const before = JSON.stringify(kb);
        document.querySelectorAll('[data-symptom-name]').forEach(i => {
          const s = kb.symptoms.find(x => x.code === i.dataset.symptomName);
          s.revisions.push({ name: s.name, at: new Date().toISOString(), by: actor() });
          s.name = i.value;
        });
        document.querySelectorAll('[data-symptom-active]').forEach(i => {
          const s = kb.symptoms.find(x => x.code === i.dataset.symptomActive);
          s.active = i.checked;
        });
        document.querySelectorAll('[data-cause-name]').forEach(i => {
          const s = kb.causes.find(x => x.code === i.dataset.causeName);
          s.revisions.push({ name: s.name, at: new Date().toISOString(), by: actor() });
          s.name = i.value;
        });
        document.querySelectorAll('[data-cause-active]').forEach(i => {
          const s = kb.causes.find(x => x.code === i.dataset.causeActive);
          s.active = i.checked;
        });
        S.store.bumpKB(kb);
        S.store.saveKB(kb);
        S.store.audit(actor(), 'ubah-taksonomi', 'kb', 'taksonomi', before, kb);
        S.ui.toast('Taksonomi disimpan.');
      });
    }

    if (activeSub === 'parameter') {
      document.getElementById('configForm')?.addEventListener('submit', e => {
        e.preventDefault();
        const c = S.store.getConfig();
        const before = JSON.stringify(c);
        const f = new FormData(e.target);
        c.waterChange.overdueDays = Number(f.get('overdue'));
        c.container.minVolumeL = Number(f.get('volume'));
        c.move.recentDays = Number(f.get('move'));
        c.countThresholds.ringanMin = Number(f.get('ringan'));
        c.countThresholds.sedangMin = Number(f.get('sedang'));
        c.countThresholds.beratMin = Number(f.get('berat'));
        S.store.saveConfig(c);
        S.store.audit(actor(), 'ubah-parameter', 'config', 'parameter', before, c);
        S.ui.toast('Parameter disimpan.');
      });
    }

    if (activeSub === 'aturan') {
      document.querySelectorAll('[data-review]').forEach(button => {
        button.onclick = () => {
          const id = button.dataset.review;
          const action = button.dataset.action;
          S.ui.modal(`
            <h2>${action === 'disetujui' ? 'Setujui aturan ' + esc(id) : 'Catatan peninjauan ' + esc(id)}</h2>
            <div class="field"><label for="reviewNote">Catatan</label><textarea id="reviewNote" rows="3"></textarea></div>
            <div class="toolbar"><button type="button" id="doReview" class="primary">Simpan</button><button type="button" id="cancelReview">Batal</button></div>`);
          document.getElementById('cancelReview').onclick = () => S.ui.closeModal();
          document.getElementById('doReview').onclick = () => {
            const note = document.getElementById('reviewNote').value.trim();
            if (action !== 'disetujui' && !note) return S.ui.toast('Catatan wajib diisi.', 'danger');
            const kb = S.store.getKB();
            const r = kb.rules.find(x => x.id === id);
            const before = JSON.stringify(r);
            r.status = action === 'disetujui' ? 'disetujui' : (action === 'revisi' ? 'draft' : 'nonaktif');
            r.reviewNote = note;
            r.updatedAt = new Date().toISOString();
            r.updatedBy = actor().name;
            if (action === 'disetujui') {
              r.approvedBy = actor().name;
              r.approvedAt = new Date().toISOString();
            }
            S.store.bumpKB(kb);
            S.store.saveKB(kb);
            S.store.audit(actor(), 'tinjau-aturan', 'rule', id, before, r);
            S.ui.closeModal(() => S.router.route());
            S.ui.toast('Status aturan diperbarui.');
          };
        };
      });

      document.getElementById('saveRule')?.addEventListener('click', () => {
        try {
          const parsed = JSON.parse(document.getElementById('ruleEdit').value);
          const kb = S.store.getKB();
          const r = kb.rules.find(x => x.id === parsed.id);
          if (!r) return S.ui.toast('ID aturan tidak ditemukan.', 'danger');
          const before = JSON.stringify(r);
          Object.assign(r, parsed);
          r.version = (r.version || 1) + 1;
          r.status = 'draft';
          r.updatedAt = new Date().toISOString();
          r.updatedBy = actor().name;
          S.store.bumpKB(kb);
          S.store.saveKB(kb);
          S.store.audit(actor(), 'edit-aturan', 'rule', r.id, before, r);
          S.ui.toast('Aturan direvisi dan diturunkan ke draft.');
        } catch (e) {
          S.ui.toast('JSON aturan tidak valid.', 'danger');
        }
      });
    }

    if (activeSub === 'rekomendasi') {
      document.getElementById('saveRecs')?.addEventListener('click', () => {
        const kb = S.store.getKB();
        let bad = false;
        document.querySelectorAll('[data-rec]').forEach(i => {
          const r = kb.recommendations.find(x => x.id === i.dataset.rec);
          const before = JSON.stringify(r);
          const v = SPC.validators.validateDoseText(i.value);
          if (!v.ok) {
            bad = true;
            S.ui.toast(v.message, 'danger');
            return;
          }
          r.text = i.value;
          r.status = 'draft';
          S.store.bumpKB(kb);
          S.store.audit(actor(), 'edit-rekomendasi', 'recommendation', r.id, before, r);
        });
        if (!bad) {
          S.store.saveKB(kb);
          S.ui.toast('Rekomendasi disimpan.');
        }
      });
    }

    if (activeSub === 'validasi') {
      document.getElementById('saveQueue')?.addEventListener('click', () => {
        const kb = S.store.getKB();
        document.querySelectorAll('[data-queue]').forEach(i => {
          const v = kb.validationQueue.find(x => x.id === i.dataset.queue);
          const before = JSON.stringify(v);
          v.status = i.value;
          v.note = document.querySelector('[data-queue-note="' + v.id + '"]').value;
          S.store.audit(actor(), 'ubah-validasi', 'validation', v.id, before, v);
        });
        S.store.saveKB(kb);
        S.ui.toast('Antrean validasi disimpan.');
      });
    }

    if (activeSub === 'uji') {
      document.getElementById('runTests')?.addEventListener('click', () => {
        const out = document.getElementById('testOutput');
        const seed = seedForTest();
        const cases = [
          { id: 'T-01', label: 'Kasus B (kualitas air + wadah kecil)', f: { symptoms: ['G08', 'G10', 'G01'], volumeL: 1, waterChangeDaysAgo: 14 }, check: r => r.severity === 'berat' && r.causes[0].code === 'S02' && r.causes.some(x => x.code === 'S04') },
          { id: 'T-02', label: 'Kasus A (veto pindah + suhu dingin)', f: { symptoms: ['G03', 'G04', 'G05'], tempC: 24, lastMoveDaysAgo: 1, acclimated: 'tidak_tahu' }, check: r => r.severity === 'belum_dapat_disimpulkan' },
          { id: 'T-03', label: 'Pemicu tunggal G07', f: { symptoms: ['G07'] }, check: r => r.severity === 'berat' },
          { id: 'T-04', label: 'Pemicu tunggal G11', f: { symptoms: ['G11'] }, check: r => r.severity === 'berat' },
          { id: 'T-05', label: 'Tanpa gejala', f: { symptoms: [] }, check: r => r.severity === 'belum_dapat_disimpulkan' },
          { id: 'T-06', label: 'Tanda bintik putih', f: { symptoms: ['G01'], diseaseSigns: ['bintik_putih'] }, check: r => r.flags.includes('perlu_pemeriksaan_lanjutan') },
          { id: 'T-07', label: 'Suhu ekstrem 50°C', f: { symptoms: ['G01'], tempC: 50 }, check: r => r.derived.tempBand === 'tak_terdefinisi' || r.derived.tempBand === 'tidak_diketahui' },
          { id: 'T-08', label: 'Suhu dan pH ideal', f: { symptoms: ['G05'], tempC: 27, phValue: 7 }, check: r => !r.causes.some(x => x.code === 'S01' || x.code === 'S03') },
          { id: 'T-09', label: 'Suhu celah pita 28,5°C', f: { symptoms: ['G01'], tempC: 28.5 }, check: r => r.derived.tempBand === 'tak_terdefinisi' },
          { id: 'T-10', label: 'Mode ketat dengan G07 (draft)', f: { symptoms: ['G07'] }, check: r => r.severity === 'belum_dapat_disimpulkan' },
          { id: 'T-12', label: 'Mode ketat + aturan keselamatan', f: { symptoms: ['G01'], diseaseSigns: ['sisik_berdiri'] }, check: r => r.flags.includes('perlu_pemeriksaan_lanjutan') },
          { id: 'T-13', label: 'Dua gejala ringan', f: { symptoms: ['G03', 'G04'] }, check: r => r.severity === 'ringan' }
        ];

        let passed = 0;
        let rows = '';
        for (const c of cases) {
          const mode = (c.id === 'T-10' || c.id === 'T-12') ? 'ketat' : 'prototipe';
          const r = SPC.engine.run(c.f, seed, mode);
          const ok = c.check(r);
          if (ok) passed += 1;
          rows += `
            <details class="accordion">
              <summary>
                <span class="summary-main">
                  <span class="tag ${ok ? 'teal' : 'coral'}">${ok ? 'Lulus' : 'Gagal'}</span>
                  <strong class="tabular">${c.id}</strong>
                  <span>${esc(c.label)}</span>
                  <span class="tag neutral">${esc(r.severity)}</span>
                </span>
                <span class="summary-chevron">${S.ui.icon('chevron')}</span>
              </summary>
              <div class="details-content">
                <pre>${esc(JSON.stringify(r, null, 2))}</pre>
              </div>
            </details>`;
        }

        out.innerHTML = `
          <div class="banner ${passed === cases.length ? 'info' : 'danger'}">
            <span class="banner-icon">${S.ui.icon(passed === cases.length ? 'check' : 'alert')}</span>
            <div class="banner-body tabular"><strong>${passed}/${cases.length} skenario lulus</strong> pada konfigurasi dan aturan saat ini.</div>
          </div>${rows}`;
        S.ui.enhanceDetails(out);
      });
    }

    if (activeSub === 'audit') {
      document.getElementById('exportAudit')?.addEventListener('click', () => {
        S.ui.download('audit.json', JSON.stringify(S.store.getAudit(), null, 2));
      });
    }

    if (activeSub === 'backup') {
      document.getElementById('exportBackup')?.addEventListener('click', () => {
        S.ui.download('cadangan-spc.json', JSON.stringify(S.store.allBackup(), null, 2));
      });
      const file = document.getElementById('backupFile');
      document.getElementById('importBackup')?.addEventListener('click', () => file.click());
      file?.addEventListener('change', () => {
        if (!file.files || !file.files[0]) return;
        const fr = new FileReader();
        fr.onload = () => {
          try {
            const data = JSON.parse(fr.result);
            const v = SPC.validators.validateBackup(data);
            if (!v.ok) return S.ui.toast(v.message, 'danger');
            S.ui.modal(`
              <h2>Tinjau impor cadangan</h2>
              <p>${esc(v.summary)}</p>
              <div class="toolbar"><button type="button" id="applyImport" class="primary">Terapkan cadangan</button><button type="button" id="cancelImport">Batal</button></div>`);
            document.getElementById('cancelImport').onclick = () => S.ui.closeModal();
            document.getElementById('applyImport').onclick = () => {
              const r = S.store.restoreBackup(data);
              if (r.ok) {
                S.store.audit(actor(), 'impor-backup', 'backup', 'backup', null, { ok: true });
                S.ui.closeModal(() => location.reload());
              } else {
                S.ui.toast(r.message, 'danger');
              }
            };
          } catch (e) {
            S.ui.toast('File JSON tidak valid.', 'danger');
          }
        };
        fr.readAsText(file.files[0]);
      });

      document.getElementById('resetBackup')?.addEventListener('click', () => {
        S.ui.modal(`
          <h2>Reset basis pengetahuan ke data awal</h2>
          <p>Ketik <strong>RESET</strong> untuk mengembalikan seluruh data lokal ke kondisi bawaan.</p>
          <div class="field"><input id="resetConfirm" placeholder="RESET"></div>
          <div class="toolbar"><button type="button" id="doReset" class="danger">Reset semua data</button><button type="button" id="cancelReset">Batal</button></div>`);
        document.getElementById('cancelReset').onclick = () => S.ui.closeModal();
        document.getElementById('doReset').onclick = () => {
          if (document.getElementById('resetConfirm').value === 'RESET') {
            S.store.reset();
            S.store.audit(actor(), 'reset-seed', 'backup', 'backup', null, { reset: true });
            S.ui.closeModal(() => location.reload());
          } else {
            S.ui.toast('Kata konfirmasi tidak cocok.', 'danger');
          }
        };
      });
    }
  };

  function seedForTest() {
    const kb = S.store.getKB();
    return {
      ...S.seed,
      config: S.store.getConfig(),
      rules: kb.rules,
      symptoms: kb.symptoms,
      causes: kb.causes,
      opinions: S.seed.opinions,
      causeRules: kb.rules.filter(r => r.type === 'cause')
    };
  }
})(window.SPC);
