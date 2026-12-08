window.SPC = window.SPC || {};
(function (S) {
  'use strict';

  function formatRange(band, suffix) {
    if (!band) return 'Belum ditetapkan';
    const min = String(band.min).replace('.', ',');
    const max = String(band.max).replace('.', ',');
    return `${min}–${max}${suffix ? ' ' + suffix : ''}`;
  }

  S.ui.home = function () {
    const kb = S.store.getKB();
    const cfg = S.store.getConfig();
    const idealTemp = (cfg.tempBands || []).find(b => b.label === 'ideal');
    const idealPh = (cfg.phBands || []).find(b => b.label === 'ideal');
    const activeSymptoms = (kb.symptoms || []).filter(s => s.active).length;
    const respondentCount = (kb.respondents || []).length;

    const bettaIllustration = `
      <svg class="specimen-svg" viewBox="0 0 360 210" fill="none" role="img" aria-label="Ilustrasi ikan cupang Betta splendens">
        <!-- Calm water horizon lines -->
        <g class="betta-ripple" stroke="var(--betta-water-line)" stroke-width="1.2" stroke-linecap="round">
          <path d="M26 36c38-4 72 4 110 0"/>
          <path d="M214 28c36 3 70-4 114 1"/>
          <path d="M36 184c44 3 82-3 128 1"/>
        </g>

        <!-- Caudal (tail) fan fin -->
        <g class="betta-fin-caudal">
          <path d="M126 105 C96 66, 54 50, 34 72 C24 84, 24 128, 36 140 C58 160, 98 142, 126 105 Z"
                fill="var(--betta-fin-1)" fill-opacity="0.16"
                stroke="var(--betta-fin-1)" stroke-width="1.5"/>
          <path d="M124 105 C92 78, 60 72, 39 84 M124 105 C88 94, 56 96, 32 105 M124 105 C92 122, 60 130, 40 126"
                stroke="var(--betta-fin-1)" stroke-opacity="0.55" stroke-width="1.1" stroke-linecap="round"/>
          <path d="M40 76 C33 94, 33 118, 42 134"
                stroke="var(--betta-fin-highlight)" stroke-opacity="0.7" stroke-width="1.4" stroke-linecap="round"/>
        </g>

        <!-- Dorsal (top) flowing fin -->
        <g class="betta-fin-dorsal">
          <path d="M196 84 C180 54, 146 42, 122 58 C110 66, 114 84, 134 92 C156 92, 178 90, 196 84 Z"
                fill="var(--betta-fin-2)" fill-opacity="0.15"
                stroke="var(--betta-fin-2)" stroke-width="1.4"/>
          <path d="M180 86 C166 66, 146 58, 128 65 M162 88 C150 74, 136 72, 122 76"
                stroke="var(--betta-fin-2)" stroke-opacity="0.55" stroke-width="1.05" stroke-linecap="round"/>
        </g>

        <!-- Anal (bottom) sweeping fin -->
        <g class="betta-fin-anal">
          <path d="M214 124 C198 156, 154 168, 124 152 C110 144, 116 124, 134 118 C162 122, 190 126, 214 124 Z"
                fill="var(--betta-fin-1)" fill-opacity="0.14"
                stroke="var(--betta-fin-1)" stroke-width="1.4"/>
          <path d="M196 125 C182 146, 156 154, 132 146 M174 123 C162 138, 144 142, 126 138"
                stroke="var(--betta-fin-highlight)" stroke-opacity="0.5" stroke-width="1.05" stroke-linecap="round"/>
        </g>

        <!-- Ventral fins -->
        <path d="M230 124 C226 144, 216 156, 206 164 C216 152, 222 140, 222 124"
              stroke="var(--betta-fin-highlight)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Body silhouette -->
        <path d="M122 105 C144 86, 186 78, 228 84 C256 88, 282 96, 296 105 C282 117, 256 126, 226 127 C184 128, 144 122, 122 105 Z"
              fill="var(--betta-body)" fill-opacity="0.14"
              stroke="var(--betta-body)" stroke-width="1.8" stroke-linejoin="round"/>

        <!-- Gill operculum & subtle lateral contour -->
        <path d="M248 91 C242 101, 242 113, 249 122"
              stroke="var(--betta-body)" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M148 105 C176 99, 208 99, 236 104"
              stroke="var(--betta-body)" stroke-opacity="0.32" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="3 4"/>

        <!-- Pectoral fin -->
        <path d="M238 112 C226 114, 218 122, 222 130 C230 128, 238 121, 242 114"
              fill="var(--betta-fin-2)" fill-opacity="0.2"
              stroke="var(--betta-fin-2)" stroke-width="1.2" stroke-linejoin="round"/>

        <!-- Eye -->
        <circle cx="272" cy="101" r="4.2" fill="var(--surface)" stroke="var(--betta-body)" stroke-width="1.5"/>
        <circle cx="273.2" cy="100.8" r="1.8" fill="var(--ink)"/>

        <!-- Subtle observation scale ticks along bottom -->
        <g stroke="var(--line-strong)" stroke-width="1" opacity="0.55">
          <line x1="26" y1="198" x2="334" y2="198"/>
          <line x1="26" y1="194" x2="26" y2="198"/>
          <line x1="103" y1="195" x2="103" y2="198"/>
          <line x1="180" y1="193" x2="180" y2="198"/>
          <line x1="257" y1="195" x2="257" y2="198"/>
          <line x1="334" y1="194" x2="334" y2="198"/>
        </g>
      </svg>`;

    return `
      <section class="home-hero" aria-labelledby="home-title">
        <div class="home-lead">
          <h1 id="home-title">Kenali indikasi stres ikan cupang</h1>
          <p class="home-lead-desc">Amati gejala fisik, perilaku, dan parameter air yang Anda ketahui untuk meninjau indikasi tingkat stres, dugaan penyebab, serta jejak aturan penalarannya.</p>
          <div class="toolbar">
            <a class="btn primary" href="#/konsultasi">Mulai konsultasi</a>
            <a class="btn" href="#/riwayat">Lihat riwayat</a>
          </div>
          <div class="home-steps-strip" aria-label="Ringkasan mekanisme">
            <div class="home-step-item">
              <strong class="tabular">${activeSymptoms} gejala observasi</strong>
              <span>Mencakup warna, sirip, insang, dan perilaku renang.</span>
            </div>
            <div class="home-step-item">
              <strong>4 tahap terstruktur</strong>
              <span>Profil ikan, gejala, kondisi air, hingga tinjauan hasil.</span>
            </div>
            <div class="home-step-item">
              <strong>Disimpan di browser</strong>
              <span>Berjalan lokal tanpa akun atau pelacakan jaringan.</span>
            </div>
          </div>
        </div>

        <aside class="specimen-panel" aria-labelledby="ref-title">
          <div class="specimen-stage">
            ${bettaIllustration}
            <div class="specimen-caption">
              <span>Betta splendens</span>
              <span class="tabular">Basis pengetahuan v${S.ui.esc(kb.kbVersion)}</span>
            </div>
          </div>
          <div class="specimen-ref">
            <div id="ref-title" class="specimen-ref-title">Acuan parameter awal (${respondentCount} responden)</div>
            <dl class="ref-list">
              <div class="ref-row">
                <dt>Suhu ideal</dt>
                <dd>${S.ui.esc(formatRange(idealTemp, '°C'))}</dd>
              </div>
              <div class="ref-row">
                <dt>pH ideal</dt>
                <dd>${S.ui.esc(formatRange(idealPh, ''))}</dd>
              </div>
              <div class="ref-row">
                <dt>Batas ganti air</dt>
                <dd>≤ ${S.ui.esc(cfg.waterChange && cfg.waterChange.overdueDays != null ? cfg.waterChange.overdueDays : 3)} hari</dd>
              </div>
              <div class="ref-row">
                <dt>Volume wadah acuan</dt>
                <dd>≥ ${S.ui.esc(cfg.container && cfg.container.minVolumeL != null ? cfg.container.minVolumeL : 4)} liter</dd>
              </div>
            </dl>
          </div>
        </aside>
      </section>

      <aside class="home-disclaimer" aria-labelledby="usage-title">
        <span class="banner-icon">${S.ui.icon('info')}</span>
        <div>
          <h2 id="usage-title">Catatan batas penggunaan</h2>
          <p>Hasil sistem ini adalah alat bantu keputusan awal berdasarkan pengetahuan dari ${respondentCount} responden terpilih, bukan diagnosis medis dan bukan pengganti dokter hewan ikan. Jika terlihat tanda penyakit seperti bintik putih atau sisik berdiri, segera konsultasikan ke dokter hewan ikan.</p>
        </div>
      </aside>
    `;
  };
})(window.SPC);
