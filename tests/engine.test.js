global.window=global;
require('../js/data/seed.js');
const seed=global.SPC.seed;
seed.rules=[...seed.rules,...seed.causeRules];
const engine=require('../js/engine.js');
const assert=require('assert');
const cases=[];
function test(id,f,mode,check){const r=engine.run(f,seed,mode||'prototipe');try{check(r);console.log('LULUS '+id)}catch(e){console.error('GAGAL '+id+' :: '+e.message);process.exitCode=1}}
seed.config=JSON.parse(JSON.stringify(seed.config));
test('T-01',{symptoms:['G08','G10','G01'],volumeL:1,waterChangeDaysAgo:14},'prototipe',r=>{assert.equal(r.severity,'berat');assert.equal(r.causes[0].code,'S02');assert(r.causes.some(c=>c.code==='S04'));assert(!r.flags.includes('perlu_pemeriksaan_lanjutan'))});
test('T-02',{symptoms:['G03','G04','G05'],tempC:24,lastMoveDaysAgo:1,acclimated:'tidak_tahu'},'prototipe',r=>{assert.equal(r.severity,'belum_dapat_disimpulkan');assert(r.causes.some(c=>c.code==='S01'));assert(r.causes.some(c=>c.code==='S05'))});
test('T-03',{symptoms:['G07']},'prototipe',r=>assert.equal(r.severity,'berat'));
test('T-04',{symptoms:['G11']},'prototipe',r=>assert.equal(r.severity,'berat'));
test('T-05',{symptoms:[]},'prototipe',r=>assert.equal(r.severity,'belum_dapat_disimpulkan'));
test('T-06',{symptoms:['G01'],diseaseSigns:['bintik_putih']},'prototipe',r=>{assert(r.flags.includes('perlu_pemeriksaan_lanjutan'));assert.equal(r.severity,'ringan')});
test('T-07',{symptoms:['G01'],tempC:50},'prototipe',r=>{assert.notEqual(r.derived.tempBand,'dingin');assert.notEqual(r.derived.tempBand,'panas');assert(!r.causes.some(c=>c.code==='S01'))});
test('T-08',{symptoms:['G05'],tempC:27,phValue:7},'prototipe',r=>{assert(!r.causes.some(c=>c.code==='S01'||c.code==='S03'))});
test('T-09',{symptoms:['G01'],tempC:28.5},'prototipe',r=>assert.equal(r.derived.tempBand,'tak_terdefinisi'));
test('T-10',{symptoms:['G07']},'ketat',r=>assert.equal(r.severity,'belum_dapat_disimpulkan'));
const approved=JSON.parse(JSON.stringify(seed));const r1=approved.rules.find(r=>r.id==='R-01');r1.status='disetujui';
// T-11 is evaluated with a local approved copy in strict mode.
const strictEngineSeed=JSON.parse(JSON.stringify(seed));strictEngineSeed.rules.find(r=>r.id==='R-01').status='disetujui';const strictR11=engine.run({symptoms:['G07']},strictEngineSeed,'ketat');assert.equal(strictR11.severity,'berat');console.log('LULUS T-11 (ketat, R-01 disetujui)');
test('T-12',{symptoms:['G01'],diseaseSigns:['sisik_berdiri']},'ketat',r=>assert(r.flags.includes('perlu_pemeriksaan_lanjutan')));
test('T-13',{symptoms:['G03','G04']},'prototipe',r=>assert.equal(r.severity,'ringan'));
const v=require('../js/validators.js');assert.equal(SPC.validators.validateDoseText('Beri garam 5 gram per liter').ok,false);console.log('LULUS T-14 (validasi larangan dosis)');
