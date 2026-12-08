global.window = global;
require('../js/data/seed.js');
require('../js/validators.js');

const engine = require('../js/engine.js');
const assert = require('assert');

const seed = JSON.parse(JSON.stringify(global.SPC.seed));
seed.rules = [...seed.rules, ...seed.causeRules];
seed.causeRules = [];

let passed = 0;
let failed = 0;
const log = [];

function run(id, method, partition, input, expected, check) {
  try {
    check(input);
    passed += 1;
    const row = { id, method, partition, status: 'LULUS', input, expected };
    log.push(row);
    console.log(`LULUS ${id} - ${partition}`);
  } catch (error) {
    failed += 1;
    const row = { id, method, partition, status: 'GAGAL', input, expected, error: error.message };
    log.push(row);
    console.error(`GAGAL ${id} - ${partition} :: ${error.message}`);
  }
}

// Equivalence Partitioning: jumlah gejala
run('EP-01', 'EP', 'Tidak ada gejala', { symptoms: [] }, 'belum_dapat_disimpulkan', input => {
  const result = engine.run(input, seed, 'prototipe');
  assert.strictEqual(result.severity, 'belum_dapat_disimpulkan');
});
run('EP-02', 'EP', 'Sebagian gejala ringan', { symptoms: ['G03', 'G04'] }, 'ringan', input => {
  const result = engine.run(input, seed, 'prototipe');
  assert.strictEqual(result.severity, 'ringan');
});
run('EP-03', 'EP', 'Gejala pemicu tunggal berat', { symptoms: ['G07'] }, 'berat', input => {
  const result = engine.run(input, seed, 'prototipe');
  assert.strictEqual(result.severity, 'berat');
});

// Equivalence Partitioning: tanda penyakit
run('EP-04', 'EP', 'Tanda penyakit valid', { symptoms: ['G01'], diseaseSigns: ['bintik_putih'] }, 'perlu pemeriksaan lanjutan', input => {
  const result = engine.run(input, seed, 'prototipe');
  assert(result.flags.includes('perlu_pemeriksaan_lanjutan'));
});
run('EP-05', 'EP', 'Tanpa tanda penyakit', { symptoms: ['G01'], diseaseSigns: [] }, 'tidak ada pemeriksaan lanjutan', input => {
  const result = engine.run(input, seed, 'prototipe');
  assert(!result.flags.includes('perlu_pemeriksaan_lanjutan'));
});

// Boundary Value Analysis: suhu
for (const [id, value, expected] of [
  ['BVA-SUHU-01', 9.9, 'tidak_diketahui'],
  ['BVA-SUHU-02', 10, 'tak_terdefinisi'],
  ['BVA-SUHU-03', 22, 'dingin'],
  ['BVA-SUHU-04', 25.99, 'dingin'],
  ['BVA-SUHU-05', 26, 'ideal'],
  ['BVA-SUHU-06', 28, 'ideal'],
  ['BVA-SUHU-07', 28.01, 'tak_terdefinisi'],
  ['BVA-SUHU-08', 40, 'panas'],
  ['BVA-SUHU-09', 40.1, 'tidak_diketahui']
]) {
  run(id, 'BVA', `Batas suhu ${value} °C`, { symptoms: ['G01'], tempC: value }, expected, input => {
    const result = engine.run(input, seed, 'prototipe');
    assert.strictEqual(result.derived.tempBand, expected);
  });
}

// Boundary Value Analysis: pH
for (const [id, value, expected] of [
  ['BVA-PH-01', 2.9, 'tidak_diketahui'],
  ['BVA-PH-02', 3, 'tak_terdefinisi'],
  ['BVA-PH-03', 6.5, 'ideal'],
  ['BVA-PH-04', 7.5, 'ideal'],
  ['BVA-PH-05', 7.51, 'di_atas_ideal'],
  ['BVA-PH-06', 11, 'di_atas_ideal'],
  ['BVA-PH-07', 11.1, 'tidak_diketahui']
]) {
  run(id, 'BVA', `Batas pH ${value}`, { symptoms: ['G01'], phValue: value }, expected, input => {
    const result = engine.run(input, seed, 'prototipe');
    assert.strictEqual(result.derived.phBand, expected);
  });
}

// BVA validasi rentang numerik UI
const numericRanges = {
  tempC: seed.config.plausibleRanges.tempC,
  phValue: seed.config.plausibleRanges.ph,
  volumeL: seed.config.plausibleRanges.volumeL,
  waterChangeDaysAgo: seed.config.plausibleRanges.daysAgo,
  ammoniaPpm: seed.config.plausibleRanges.ppm,
  nitritePpm: seed.config.plausibleRanges.ppm
};
const bvaFields = [
  ['tempC', 10, 40], ['phValue', 3, 11], ['volumeL', 0.1, 200],
  ['waterChangeDaysAgo', 0, 365], ['ammoniaPpm', 0, 100], ['nitritePpm', 0, 100]
];
for (const [field, low, high] of bvaFields) {
  const below = low === 0.1 ? 0.09 : (low === 3 ? 2.9 : (low === 10 ? 9.9 : low - 0.01));
  const above = high === 200 ? 200.01 : high + 0.01;
  run(`BVA-RANGE-${field}-01`, 'BVA', `Di bawah batas minimum ${field}`, { field, value: below, range: numericRanges[field] }, 'Ditolak', input => {
    const result = SPC.validators.validateRange(input.field, input.value, input.range);
    assert.strictEqual(result.ok, false);
  });
  run(`BVA-RANGE-${field}-02`, 'BVA', `Nilai minimum ${field}`, { field, value: low, range: numericRanges[field] }, 'Diterima', input => {
    const result = SPC.validators.validateRange(input.field, input.value, input.range);
    assert.strictEqual(result.ok, true);
  });
  run(`BVA-RANGE-${field}-03`, 'BVA', `Nilai maksimum ${field}`, { field, value: high, range: numericRanges[field] }, 'Diterima', input => {
    const result = SPC.validators.validateRange(input.field, input.value, input.range);
    assert.strictEqual(result.ok, true);
  });
  run(`BVA-RANGE-${field}-04`, 'BVA', `Di atas batas maksimum ${field}`, { field, value: above, range: numericRanges[field] }, 'Ditolak', input => {
    const result = SPC.validators.validateRange(input.field, input.value, input.range);
    assert.strictEqual(result.ok, false);
  });
}

// Equivalence Partitioning: format angka dan pilihan jenis ikan
run('EP-06', 'EP', 'Format desimal koma', '27,5', 'Dikonversi menjadi 27.5', input => {
  assert.strictEqual(SPC.validators.decimal(input), 27.5);
});
run('EP-07', 'EP', 'Format angka tidak valid', 'dua puluh tujuh', 'Ditolak', input => {
  assert.strictEqual(SPC.validators.decimal(input), null);
});

console.log(`\nHasil: ${passed} lulus, ${failed} gagal, ${passed + failed} total`);
process.exitCode = failed ? 1 : 0;
