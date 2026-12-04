import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
const result = await build({ stdin: { contents: `export * from './lib/pricing'; export * from './lib/catalog';`, resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'esm', write: false });
const { calculateQuote, defaultTours, defaultSettings, validateTour, validateSettings, formatMoney } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const tour = defaultTours[0];
test('admin media settings retain the selected background mode and photograph', () => {
 for (const heroMode of ['video','image']) {
  const settings=structuredClone(defaultSettings); settings.branding.heroMode=heroMode; settings.branding.heroPoster='/images/original-0.jpg';
  const saved=validateSettings(settings); assert.equal(saved.branding.heroMode,heroMode); assert.equal(saved.branding.heroPoster,settings.branding.heroPoster);
 }
 assert.throws(()=>validateSettings({...defaultSettings,branding:{...defaultSettings.branding,heroMode:'audio'}}));
});
test('transport boundaries use $50 for 1–3, $80 for 4–6, and $120 from 7', () => {
 for (const [people, rate] of [[1,5000],[3,5000],[4,8000],[6,8000],[7,12000],[100,12000]]) {
  const q = calculateQuote(tour, { people, serviceDays: 1, transport: true, tickets: false, meals: false });
  assert.equal(q.transport, rate); assert.equal(q.base, people * 19900); assert.equal(q.total, q.base + rate);
 }
});
test('base covers the whole tour; every extra covers selected days and correct party size', () => {
 const q = calculateQuote(tour, { people: 6, serviceDays: 2, transport: true, tickets: true, meals: true });
 assert.equal(q.base,119400); assert.equal(q.transport,16000); assert.equal(q.tickets,36000); assert.equal(q.meals,12000); assert.equal(q.total,183400); assert.equal(formatMoney(q.perPerson),'$305.67');
 const base = calculateQuote(tour, { people: 6, serviceDays: 3, transport: false, tickets: false, meals: false }); assert.equal(base.total,119400); assert.equal(formatMoney(base.perPerson),'$199');
});
test('invalid party sizes, service days, and disabled extras cannot produce a quote', () => {
 const selection = { people: 2, serviceDays: 1, transport: false, tickets: false, meals: false };
 for (const people of [0,-1,101,1.5,NaN,'6']) assert.throws(() => calculateQuote(tour,{...selection,people}));
 for (const serviceDays of [0,4,1.2]) assert.throws(() => calculateQuote(tour,{...selection,serviceDays}));
 assert.throws(() => calculateQuote({...tour,extras:{...tour.extras,transport:false}},{...selection,transport:true}));
});
test('catalog requires six usable translations before publication and safe assets', () => {
 assert.equal(validateTour(tour).translations.fr.name,tour.translations.fr.name); assert.equal(validateSettings(defaultSettings).booking.uz.total,'Guruh uchun jami');
 const incomplete = structuredClone(tour); incomplete.translations.fr.body = ''; assert.throws(() => validateTour(incomplete)); incomplete.status='draft'; assert.doesNotThrow(() => validateTour(incomplete));
 for (const url of ['javascript:alert(1)','data:image/svg+xml,<svg/>','//evil.test/a.png','/images/../api/admin']) assert.throws(() => validateTour({...tour,images:[url]}));
 assert.throws(() => validateTour({...tour,priceCents:-1}));
});
