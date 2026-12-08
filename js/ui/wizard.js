window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  let draft = {
    fishLabel: '', fishVariety: '', symptoms: [], duration: 'tidak_tahu', pattern: 'tidak_tahu',
    tempC: null, phValue: null, waterChangeDaysAgo: null, volumeL: null,
    containerDirty: 'tidak_tahu', ammoniaSuspected: 'tidak_tahu', ammoniaPpm: null,
    nitritePpm: null, lastMoveDaysAgo: null, acclimated: 'tidak_tahu',
    suddenTempChange: 'tidak_tahu', mirrorExposure: 'tidak_tahu', feeding: 'tidak_tahu', diseaseSigns: []
  };
  let step = 0;
  let direction = 'init';
  let unverified = {};

  const STEP_LABELS = [
    { title: 'Profil', desc: 'Identitas opsional ikan' },
    { title: 'Gejala', desc: 'Tanda fisik dan perilaku' },
    { title: 'Kondisi air', desc: 'Parameter dan perawatan' },
    { title: 'Tinjau', desc: 'Periksa sebelum dianalisis' }
  ];

  const DISEASE_LABELS = {
    bintik_putih: 'Bintik putih',
    sisik_berdiri: 'Sisik berdiri',
    tanda_lain: 'Tanda lain di luar daftar'
  };

  function opt(valueKey, options) {
    return options.map(option => `<option value="${S.ui.esc(option.v)}" ${draft[valueKey] === option.v ? 'selected' : ''}>${S.ui.esc(option.t)}</option>`).join('');
  }

  function gaugeMarkup(key, cfg) {
    if (key === 'tempC') {
      // Visual domain: 18..36 °C mapped to 0..100%
      const minD = 18, maxD = 36;
      const pct = v => Math.max(0, Math.min(100, ((v - minD) / (maxD - minD)) * 100));
      const bands = cfg.tempBands || [];
      const cold = bands.find(b => b.label === 'dingin');
      const ideal = bands.find(b => b.label === 'ideal');
      const hot = bands.find(b => b.label === 'panas');
      const zones = [
        cold ? `<span class="band-zone zone-cold" style="left:${pct(cold.min)}%;width:${pct(cold.max) - pct(cold.min)}%"></span>` : '',
        ideal ? `<span class="band-zone zone-ideal" style="left:${pct(ideal.min)}%;width:${pct(ideal.max) - pct(ideal.min)}%"></span>` : '',
        hot ? `<span class="band-zone zone-hot" style="left:${pct(hot.min)}%;width:${100 - pct(hot.min)}%"></span>` : ''
      ].join('');
      return `
        <div class="band-gauge" id="gauge-tempC" aria-live="polite">
          <div class="band-gauge-head">
            <span class="muted">Pita suhu acuan</span>
            <span class="band-gauge-status" id="gauge-tempC-status">Belum diisi</span>
          </div>
          <div class="band-track">
            <div class="band-zones">${zones}</div>
            <div class="band-needle-rail">
              <div class="band-needle-wrap" id="gauge-tempC-needle"><span class="band-needle"></span></div>
            </div>
          </div>
          <div class="band-ticks"><span>18°C</span><span>22°C</span><span>26–28°C</span><span>30°C</span><span>36°C</span></div>
        </div>`;
    }
    if (key === 'phValue') {
      // Visual domain: 5.0..9.5 mapped to 0..100%
      const minD = 5, maxD = 9.5;
      const pct = v => Math.max(0, Math.min(100, ((v - minD) / (maxD - minD)) * 100));
      const bands = cfg.phBands || [];
      const ideal = bands.find(b => b.label === 'ideal');
      const high = bands.find(b => b.label === 'di_atas_ideal');
      const zones = [
        ideal ? `<span class="band-zone zone-ideal" style="left:${pct(ideal.min)}%;width:${pct(ideal.max) - pct(ideal.min)}%"></span>` : '',
        high ? `<span class="band-zone zone-high" style="left:${pct(high.min)}%;width:${100 - pct(high.min)}%"></span>` : ''
      ].join('');
      return `
        <div class="band-gauge" id="gauge-phValue" aria-live="polite">
          <div class="band-gauge-head">
            <span class="muted">Pita pH acuan</span>
            <span class="band-gauge-status" id="gauge-phValue-status">Belum diisi</span>
          </div>
          <div class="band-track">
            <div class="band-zones">${zones}</div>
            <div class="band-needle-rail">
              <div class="band-needle-wrap" id="gauge-phValue-needle"><span class="band-needle"></span></div>
            </div>
          </div>
          <div class="band-ticks"><span>5,0</span><span>6,5</span><span>7,5</span><span>8,5</span><span>9,5</span></div>
        </div>`;
    }
    return '';
  }

  function updateGauge(key, value) {
    if (key !== 'tempC' && key !== 'phValue') return;
    const statusEl = document.getElementById(`gauge-${key}-status`);
    const needleEl = document.getElementById(`gauge-${key}-needle`);
    if (!statusEl || !needleEl) return;

    if (value == null || !Number.isFinite(value)) {
      statusEl.textContent = 'Belum diisi';
      statusEl.removeAttribute('data-tone');
      needleEl.classList.remove('is-active');
      return;
    }

    const cfg = S.store.getConfig();
    const derived = SPC.engine.deriveFacts({ [key]: value }, cfg);
    const band = key === 'tempC' ? derived.tempBand : derived.phBand;
    const minD = key === 'tempC' ? 18 : 5;
    const maxD = key === 'tempC' ? 36 : 9.5;
    const clamped = Math.max(0, Math.min(100, ((value - minD) / (maxD - minD)) * 100));

    needleEl.style.setProperty('--pos', clamped.toFixed(1) + '%');
    needleEl.classList.add('is-active');

    const map = {
      ideal: ['Ideal', 'ok'],
      dingin: ['Dingin (stres)', 'warn'],
      panas: ['Panas (stres)', 'danger'],
      di_atas_ideal: ['Di atas ideal', 'danger'],
      tak_terdefinisi: ['Di luar pita acuan', 'warn'],
      tidak_diketahui: ['Di luar rentang wajar', 'danger']
    };
    const [label, tone] = map[band] || ['Tidak diketahui', ''];
    statusEl.textContent = `${String(value).replace('.', ',')}${key === 'tempC' ? ' °C' : ''} · ${label}`;
    if (tone) statusEl.setAttribute('data-tone', tone);
    else statusEl.removeAttribute('data-tone');
  }

  function numField(key, label, unit, range, help, cfg) {
    const value = draft[key] == null ? '' : draft[key];
    const specs = {
      tempC: [10, 40, 0.1], phValue: [3, 11, 0.1], waterChangeDaysAgo: [0, 365, 1],
      volumeL: [0.1, 200, 0.1], ammoniaPpm: [0, 100, 0.01], nitritePpm: [0, 100, 0.01]
    };
    const [min, max, stepValue] = specs[key] || range;
    return `
      <div class="field numeric-field">
        <label for="${key}">${label} <span class="muted">(${unit})</span></label>
        <input id="${key}" name="${key}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${stepValue}" value="${S.ui.esc(value)}" aria-describedby="${key}-help">
        <small id="${key}-help">${help}</small>
        <label class="skip-toggle" for="${key}-skip">
          <input type="checkbox" id="${key}-skip" ${draft[key] == null ? 'checked' : ''}>
          <span>Lewati / tidak tahu</span>
        </label>
        ${gaugeMarkup(key, cfg)}
      </div>`;
  }

  function symptomsView() {
    const kb = S.store.getKB();
    return kb.symptoms.filter(item => item.active).map(item => `
      <label class="symptom-option">
        <input type="checkbox" data-symptom="${item.code}" ${draft.symptoms.includes(item.code) ? 'checked' : ''}>
        <span class="symptom-card">
          <span class="symptom-card-head">
            <span class="symptom-code">${item.code}</span>
            <span class="symptom-check" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.2 8.4 6.5 11.6 13 4.8"/></svg>
            </span>
          </span>
          <span class="symptom-name">${S.ui.esc(item.name)}</span>
        </span>
      </label>`).join('');
  }

  function selectionSummaryText() {
    if (!draft.symptoms.length) {
      return `<span>Belum ada gejala dipilih</span><span class="selection-codes">Pilih minimal 1 gejala</span>`;
    }
    return `<span><strong>${draft.symptoms.length} gejala</strong> dipilih</span><span class="selection-codes">${S.ui.esc(draft.symptoms.join(', '))}</span>`;
  }

  S.ui.wizard = function () {
    direction = 'init';

    function render() {
      const out = document.getElementById('main');
      const cfg = S.store.getConfig();
      const kb = S.store.getKB();

      const stepper = `
        <nav class="stepper" aria-label="Tahap konsultasi">
          ${STEP_LABELS.map((item, idx) => {
            const state = idx < step ? 'is-done' : (idx === step ? 'is-current' : '');
            const clickable = idx < step;
            return `
              <button type="button" class="step-pill ${state}" data-step-jump="${idx}" data-clickable="${clickable}" ${clickable ? '' : 'tabindex="-1"'} ${idx === step ? 'aria-current="step"' : ''}>
                <span class="step-pill-bar"><span class="step-pill-fill"></span></span>
                <span class="step-pill-meta">
                  <span class="step-num">${idx + 1}</span>
                  <span>${item.title}</span>
                </span>
              </button>`;
          }).join('')}
        </nav>`;

      let body = '';

      if (step === 0) {
        body = `
          <div class="wizard-intro">
            <h1>Profil ikan</h1>
            <p>Isi nama atau jenis cupang jika ingin memudahkan pencatatan di riwayat. Kedua kolom bersifat opsional.</p>
          </div>
          <div class="card">
            <div class="field">
              <label for="fishLabel">Nama atau label ikan (opsional)</label>
              <input id="fishLabel" data-fact="fishLabel" placeholder="Misalnya: Plakat Koi Soliter 2" value="${S.ui.esc(draft.fishLabel)}">
            </div>
            <div class="field">
              <label for="fishVariety">Jenis ikan</label>
              <select id="fishVariety" data-fact="fishVariety">
                <option value="" ${!draft.fishVariety ? 'selected' : ''}>Tidak tahu</option>
                <option value="Plakat" ${draft.fishVariety === 'Plakat' ? 'selected' : ''}>Plakat</option>
                <option value="Halfmoon" ${draft.fishVariety === 'Halfmoon' ? 'selected' : ''}>Halfmoon</option>
                <option value="Crowntail" ${draft.fishVariety === 'Crowntail' ? 'selected' : ''}>Crowntail</option>
                <option value="Double Tail" ${draft.fishVariety === 'Double Tail' ? 'selected' : ''}>Double tail</option>
                <option value="Jenis lain" ${draft.fishVariety === 'Jenis lain' ? 'selected' : ''}>Jenis lain</option>
              </select>
            </div>
          </div>`;
      }

      if (step === 1) {
        body = `
          <div class="wizard-intro">
            <h1>Pilih gejala yang terlihat</h1>
            <p>Pilih minimal satu gejala yang sedang dialami ikan untuk melanjutkan ke tahap berikutnya.</p>
          </div>
          <div class="selection-bar" id="selection-bar" aria-live="polite">${selectionSummaryText()}</div>
          <div class="symptom-grid">${symptomsView()}</div>
          <fieldset class="disease-box">
            <legend>Tanda penyakit atau kondisi khusus (opsional)</legend>
            <p class="muted" style="margin-bottom:8px;font-size:0.88rem">Bila terlihat salah satu tanda di bawah, sistem akan menampilkan peringatan pemeriksaan lanjutan.</p>
            <div class="check-row">
              <label class="check-item"><input type="checkbox" data-disease="bintik_putih" ${draft.diseaseSigns.includes('bintik_putih') ? 'checked' : ''}> Bintik putih</label>
              <label class="check-item"><input type="checkbox" data-disease="sisik_berdiri" ${draft.diseaseSigns.includes('sisik_berdiri') ? 'checked' : ''}> Sisik berdiri</label>
              <label class="check-item"><input type="checkbox" data-disease="tanda_lain" ${draft.diseaseSigns.includes('tanda_lain') ? 'checked' : ''}> Tanda lain yang tidak ada di daftar</label>
            </div>
          </fieldset>
          <div class="card">
            <div class="grid2">
              <div class="field">
                <label for="duration">Durasi gejala</label>
                <select id="duration" data-fact="duration">
                  <option value="tidak_tahu" ${draft.duration === 'tidak_tahu' ? 'selected' : ''}>Tidak tahu</option>
                  <option value="<1j" ${draft.duration === '<1j' ? 'selected' : ''}>Kurang dari 1 jam</option>
                  <option value="1-6j" ${draft.duration === '1-6j' ? 'selected' : ''}>1–6 jam</option>
                  <option value=">6j" ${draft.duration === '>6j' ? 'selected' : ''}>Lebih dari 6 jam</option>
                </select>
              </div>
              <div class="field">
                <label for="pattern">Pola kemunculan</label>
                <select id="pattern" data-fact="pattern">
                  <option value="tidak_tahu" ${draft.pattern === 'tidak_tahu' ? 'selected' : ''}>Tidak tahu</option>
                  <option value="terus" ${draft.pattern === 'terus' ? 'selected' : ''}>Terus-menerus</option>
                  <option value="sesaat" ${draft.pattern === 'sesaat' ? 'selected' : ''}>Sesaat</option>
                </select>
              </div>
            </div>
          </div>`;
      }

      if (step === 2) {
        body = `
          <div class="wizard-intro">
            <h1>Kondisi pemeliharaan dan air</h1>
            <p>Masukkan angka atau kondisi yang Anda ketahui. Semua kolom boleh dilewati bila tidak diukur.</p>
          </div>
          <div class="field-section">
            <h2 class="field-section-title">Pengukuran air dan wadah</h2>
            <div class="grid2">
              ${numField('tempC', 'Suhu air', '°C', [10, 40, 0.1], 'Suhu air saat ini. Pita acuan akan bergerak otomatis.', cfg)}
              ${numField('phValue', 'Tingkat pH', 'pH', [3, 11, 0.1], 'Keasaman air akuarium saat ini.', cfg)}
              ${numField('waterChangeDaysAgo', 'Terakhir ganti air', 'hari', [0, 365, 1], 'Berapa hari lalu air terakhir diganti.', cfg)}
              ${numField('volumeL', 'Volume wadah', 'liter', [0.1, 200, 0.1], 'Perkiraan kapasitas air di soliter/akuarium.', cfg)}
              ${numField('ammoniaPpm', 'Amonia', 'ppm', [0, 100, 0.01], 'Disimpan sebagai catatan, belum dipakai sebagai aturan.', cfg)}
              ${numField('nitritePpm', 'Nitrit', 'ppm', [0, 100, 0.01], 'Disimpan sebagai catatan, belum dipakai sebagai aturan.', cfg)}
            </div>
          </div>
          <div class="field-section">
            <h2 class="field-section-title">Riwayat perlakuan dan lingkungan</h2>
            <div class="card">
              <div class="grid2">
                <div class="field">
                  <label for="containerDirty">Wadah terlihat kotor</label>
                  <select id="containerDirty" data-fact="containerDirty">${opt('containerDirty', [{ v: 'tidak_tahu', t: 'Tidak tahu' }, { v: 'ya', t: 'Ya' }, { v: 'tidak', t: 'Tidak' }])}</select>
                </div>
                <div class="field">
                  <label for="ammoniaSuspected">Dugaan amonia atau nitrit tinggi</label>
                  <select id="ammoniaSuspected" data-fact="ammoniaSuspected">${opt('ammoniaSuspected', [{ v: 'tidak_tahu', t: 'Tidak tahu' }, { v: 'ya', t: 'Ya' }, { v: 'tidak', t: 'Tidak' }])}</select>
                </div>
                <div class="field">
                  <label for="lastMoveDaysAgo">Terakhir dipindah atau transportasi</label>
                  <select id="lastMoveDaysAgo" data-fact="lastMoveDaysAgo">
                    <option value="" ${draft.lastMoveDaysAgo == null ? 'selected' : ''}>Tidak tahu / tidak pernah</option>
                    <option value="0" ${draft.lastMoveDaysAgo === 0 ? 'selected' : ''}>Hari ini atau kemarin</option>
                    <option value="2" ${draft.lastMoveDaysAgo === 2 ? 'selected' : ''}>2–3 hari lalu</option>
                    <option value="5" ${draft.lastMoveDaysAgo === 5 ? 'selected' : ''}>4–7 hari lalu</option>
                    <option value="8" ${draft.lastMoveDaysAgo === 8 ? 'selected' : ''}>Lebih dari 7 hari atau tidak pernah</option>
                  </select>
                </div>
                <div class="field">
                  <label for="acclimated">Aklimatisasi dilakukan</label>
                  <select id="acclimated" data-fact="acclimated">${opt('acclimated', [{ v: 'tidak_tahu', t: 'Tidak tahu' }, { v: 'ya', t: 'Ya' }, { v: 'tidak', t: 'Tidak' }])}</select>
                </div>
                <div class="field">
                  <label for="suddenTempChange">Suhu berubah mendadak</label>
                  <select id="suddenTempChange" data-fact="suddenTempChange">${opt('suddenTempChange', [{ v: 'tidak_tahu', t: 'Tidak tahu' }, { v: 'ya', t: 'Ya' }, { v: 'tidak', t: 'Tidak' }])}</select>
                </div>
                <div class="field">
                  <label for="mirrorExposure">Terpapar cermin atau ikan jantan lain</label>
                  <select id="mirrorExposure" data-fact="mirrorExposure">${opt('mirrorExposure', [{ v: 'tidak_tahu', t: 'Tidak tahu' }, { v: 'ya', t: 'Ya' }, { v: 'tidak', t: 'Tidak' }])}</select>
                </div>
                <div class="field">
                  <label for="feeding">Pola pakan</label>
                  <select id="feeding" data-fact="feeding">${opt('feeding', [{ v: 'tidak_tahu', t: 'Tidak tahu' }, { v: 'sesuai', t: 'Sesuai' }, { v: 'berlebih', t: 'Berlebih' }, { v: 'kurang', t: 'Kurang' }])}</select>
                </div>
              </div>
            </div>
          </div>`;
      }

      if (step === 3) {
        const symptomDetails = draft.symptoms.map(code => {
          const found = (kb.symptoms || []).find(s => s.code === code);
          return `<li><strong class="tabular">${S.ui.esc(code)}</strong> — ${S.ui.esc(found ? found.name : code)}</li>`;
        }).join('');
        const diseaseList = draft.diseaseSigns.map(k => DISEASE_LABELS[k] || k).join(', ');

        body = `
          <div class="wizard-intro">
            <h1>Tinjau jawaban</h1>
            <p>Periksa kembali data sebelum mesin forward chaining menyusun hasil penilaian.</p>
          </div>
          <div class="review-grid">
            <div class="card review-block">
              <h2>Gejala terpilih (${draft.symptoms.length})</h2>
              ${draft.symptoms.length ? `<ul style="margin:0;padding-left:18px;font-size:0.92rem">${symptomDetails}</ul>` : '<p class="muted">Tidak diisi</p>'}
              ${draft.diseaseSigns.length ? `<p style="margin-top:12px;margin-bottom:0;font-size:0.9rem"><span class="tag coral">Tanda khusus: ${S.ui.esc(diseaseList)}</span></p>` : ''}
            </div>
            <div class="card review-block">
              <h2>Profil dan kondisi air</h2>
              <dl class="review-dl">
                <div><dt>Nama ikan</dt><dd>${S.ui.esc(draft.fishLabel || 'Tidak diisi')}</dd></div>
                <div><dt>Jenis</dt><dd>${S.ui.esc(draft.fishVariety || 'Tidak diisi')}</dd></div>
                <div><dt>Suhu air</dt><dd>${draft.tempC != null ? draft.tempC + ' °C' : 'Tidak diisi'}</dd></div>
                <div><dt>pH air</dt><dd>${draft.phValue != null ? draft.phValue : 'Tidak diisi'}</dd></div>
                <div><dt>Terakhir ganti air</dt><dd>${draft.waterChangeDaysAgo != null ? draft.waterChangeDaysAgo + ' hari lalu' : 'Tidak diisi'}</dd></div>
                <div><dt>Volume wadah</dt><dd>${draft.volumeL != null ? draft.volumeL + ' liter' : 'Tidak diisi'}</dd></div>
              </dl>
            </div>
          </div>`;
      }

      const stageClass = direction === 'next' ? 'enter-next' : (direction === 'prev' ? 'enter-prev' : '');
      const actions = `
        <div class="wizard-actions">
          <div>${step > 0 ? `<button type="button" id="back">${S.ui.icon('back', 'icon-sm')} Kembali</button>` : ''}</div>
          <div>${step < 3 ? `<button type="button" id="next" class="primary">Lanjut ${S.ui.icon('forward', 'icon-sm')}</button>` : `<button type="button" id="run" class="primary">Lihat hasil analisis</button>`}</div>
        </div>`;

      out.innerHTML = `${stepper}<div class="wizard-stage ${stageClass}">${body}${actions}</div>`;
      bind();

      if (step === 2) {
        updateGauge('tempC', draft.tempC);
        updateGauge('phValue', draft.phValue);
      }
    }

    function bind() {
      document.querySelectorAll('[data-step-jump]').forEach(btn => {
        const target = Number(btn.dataset.stepJump);
        if (target < step) {
          btn.addEventListener('click', () => {
            direction = 'prev';
            step = target;
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });
        }
      });

      document.querySelectorAll('[data-symptom]').forEach(element => element.addEventListener('change', () => {
        draft.symptoms = [...document.querySelectorAll('[data-symptom]:checked')].map(item => item.dataset.symptom);
        const bar = document.getElementById('selection-bar');
        if (bar) {
          bar.innerHTML = selectionSummaryText();
          bar.classList.remove('is-bumping');
          void bar.offsetWidth;
          bar.classList.add('is-bumping');
        }
      }));

      document.querySelectorAll('[data-disease]').forEach(element => element.addEventListener('change', () => {
        draft.diseaseSigns = [...document.querySelectorAll('[data-disease]:checked')].map(item => item.dataset.disease);
      }));

      document.querySelectorAll('[data-fact]').forEach(element => {
        const sync = () => {
          const key = element.dataset.fact;
          if (key === 'lastMoveDaysAgo') draft[key] = element.value === '' ? null : Number(element.value);
          else if (key === 'fishLabel') draft[key] = element.value;
          else draft[key] = element.value === '' ? null : element.value;
        };
        element.addEventListener(element.type === 'text' ? 'input' : 'change', sync);
      });

      document.querySelectorAll('input[id$="-skip"]').forEach(element => element.addEventListener('change', () => {
        const key = element.id.replace('-skip', '');
        const input = document.getElementById(key);
        if (element.checked) {
          draft[key] = null;
          if (input) input.value = '';
          updateGauge(key, null);
        } else if (input) {
          input.focus();
        }
      }));

      document.querySelectorAll('.numeric-field input[type="number"]').forEach(element => {
        const validateAndCommit = (allowModal) => {
          const key = element.id;
          const skip = document.getElementById(key + '-skip');
          if (element.value.trim() === '') {
            draft[key] = null;
            if (skip) skip.checked = true;
            updateGauge(key, null);
            return;
          }
          const number = Number(element.value);
          if (!Number.isFinite(number)) return;
          const cfg = S.store.getConfig();
          const ranges = {
            tempC: cfg.plausibleRanges.tempC,
            phValue: cfg.plausibleRanges.ph,
            waterChangeDaysAgo: cfg.plausibleRanges.daysAgo,
            volumeL: cfg.plausibleRanges.volumeL,
            ammoniaPpm: cfg.plausibleRanges.ppm,
            nitritePpm: cfg.plausibleRanges.ppm
          };
          const validation = SPC.validators.validateRange(key, number, ranges[key]);
          if (skip) skip.checked = false;
          updateGauge(key, number);

          if (!validation.ok) {
            if (!allowModal) return;
            S.ui.modal(`
              <h2>Nilai perlu dikonfirmasi</h2>
              <p>${S.ui.esc(validation.reason)} (${S.ui.esc(number)}). Jika yakin benar, konfirmasi untuk memakai nilai ini. Jika tidak, nilai diperlakukan tidak diketahui.</p>
              <div class="toolbar">
                <button type="button" id="confirm-unverified" class="primary">Nilai ini benar</button>
                <button type="button" id="cancel-unverified">Tidak diketahui</button>
              </div>`);
            document.getElementById('confirm-unverified').onclick = () => {
              unverified[key] = true;
              draft[key] = number;
              if (skip) skip.checked = false;
              updateGauge(key, number);
              S.ui.closeModal();
            };
            document.getElementById('cancel-unverified').onclick = () => {
              draft[key] = null;
              element.value = '';
              if (skip) skip.checked = true;
              unverified[key] = false;
              updateGauge(key, null);
              S.ui.closeModal();
            };
          } else {
            draft[key] = number;
          }
        };

        element.addEventListener('input', () => validateAndCommit(false));
        element.addEventListener('change', () => validateAndCommit(true));
      });

      const next = document.getElementById('next');
      if (next) next.onclick = () => {
        if (step === 1 && !draft.symptoms.length) {
          S.ui.toast('Pilih minimal satu gejala terlebih dahulu.', 'danger');
          return;
        }
        direction = 'next';
        step += 1;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      const back = document.getElementById('back');
      if (back) back.onclick = () => {
        direction = 'prev';
        step -= 1;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      const run = document.getElementById('run');
      if (run) run.onclick = execute;
    }

    function execute() {
      try {
        const kb = S.store.getKB();
        const cfg = S.store.getConfig();
        const settings = S.store.getSettings();
        const engineSeed = Object.assign({}, kb, { config: cfg, causeRules: [] });
        const result = SPC.engine.run(draft, engineSeed, settings.mode);
        const record = {
          id: 'draft-' + Date.now(),
          createdAt: new Date().toISOString(),
          fishLabel: draft.fishLabel || '',
          fishVariety: draft.fishVariety || '',
          facts: JSON.parse(JSON.stringify(draft)),
          result: {
            severity: result.severity,
            severityReason: result.severityReason,
            flags: result.flags,
            causes: result.causes,
            recommendations: []
          },
          kbVersion: kb.kbVersion,
          engineMode: settings.mode,
          configSnapshot: JSON.parse(JSON.stringify(cfg)),
          trace: result.trace || []
        };
        let recommendations = kb.recommendations || [];
        const causes = result.causes.map(cause => cause.code);
        recommendations = recommendations.filter(item => settings.mode === 'ketat'
          ? item.status === 'disetujui'
          : ['disetujui', 'draft', 'perlu_validasi'].includes(item.status));
        recommendations = recommendations.filter(item => item.id === 'RC-04' || item.causeCodes.some(code => causes.includes(code)));
        record.result.recommendations = recommendations;
        sessionStorage.setItem('spc.v1.draft', JSON.stringify(record));
        location.hash = '#/hasil/draft';
      } catch (error) {
        console.error(error);
        S.ui.toast('Hasil belum dapat dibuat. Periksa jawaban lalu coba lagi.', 'danger');
      }
    }

    render();
  };
})(window.SPC);
