import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitSentences, syllables, readability, pageRank, summarize, keyphrases, lightStem, words } from '../src/nlp.js';

test('sentence splitting handles abbreviations, decimals, initials and quotes', () => {
  const t = 'Dr. Smith paid $3.50 at 5 p.m. on Jan. 3 for the book by J. K. Rowling. "Was it worth it?" she asked. It was! See example.com for more... Then we left.';
  const s = splitSentences(t).map((x) => x.text);
  assert.deepEqual(s, [
    'Dr. Smith paid $3.50 at 5 p.m. on Jan. 3 for the book by J. K. Rowling.',
    '"Was it worth it?" she asked.',
    'It was!',
    'See example.com for more...',
    'Then we left.',
  ]);
});

test('sentence offsets point back into the text', () => {
  const t = 'First one.  Second one?\n\nThird';
  for (const s of splitSentences(t)) assert.equal(t.slice(s.start, s.end), s.text);
  assert.equal(splitSentences(t).length, 3);
});

test('syllable counts', () => {
  const cases = { cat: 1, table: 2, little: 2, water: 2, beautiful: 3, education: 4, the: 1, reading: 2, created: 3, simple: 2, university: 5, make: 1, makes: 1, made: 1 };
  let right = 0;
  for (const [w, n] of Object.entries(cases)) if (syllables(w) === n) right++; else console.log('syllables', w, syllables(w), 'expected', n);
  assert.ok(right >= Object.keys(cases).length - 1, `${right} of ${Object.keys(cases).length}`);
});

test('readability: simple text scores easier than academic text', () => {
  const easy = 'The cat sat on the mat. It was a sunny day. The dog ran in the park. We had fun.';
  const hard = 'Notwithstanding considerable methodological heterogeneity, the investigation demonstrates statistically significant associations between socioeconomic determinants and cardiovascular morbidity. Subsequent longitudinal evaluation necessitates comprehensive interdisciplinary collaboration.';
  const a = readability(easy), b = readability(hard);
  assert.ok(a.fleschReadingEase > 90, `easy ${a.fleschReadingEase}`);
  assert.ok(b.fleschReadingEase < 10, `hard ${b.fleschReadingEase}`);
  assert.ok(a.fleschKincaidGrade < 3 && b.fleschKincaidGrade > 15);
  assert.equal(a.sentences, 4); assert.equal(a.words, 20);
});

test('PageRank sums to one and ranks the hub highest', () => {
  // Star graph: node 0 is linked with everyone.
  const n = 6, W = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i !== j && (i === 0 || j === 0) ? 1 : 0)));
  const r = pageRank(W);
  assert.ok(Math.abs(r.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.ok(r.every((x, i) => i === 0 || x < r[0]));
  // Symmetric ring: everyone equal.
  const ring = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, j) => (Math.abs(i - j) === 1 || Math.abs(i - j) === 4 ? 1 : 0)));
  const rr = pageRank(ring);
  rr.forEach((x) => assert.ok(Math.abs(x - 0.2) < 1e-9));
});

const ARTICLE = `Solar panels turn sunlight into electricity. Homes with solar panels can cut their electricity bills sharply.
The cost of solar panels has fallen by about 90 percent over the last decade. Many families now install solar panels with batteries to store electricity for the night.
My cousin once had a cat named Biscuit. Governments offer subsidies that make solar panels and batteries cheaper.
Cloudy weather reduces how much electricity solar panels produce, but they still work. In short, solar panels and batteries are becoming the cheapest way to power a home.`;

test('summary picks central sentences, skips the off-topic one, and keeps text order', () => {
  const { sentences, all } = summarize(ARTICLE, { sentences: 3 });
  assert.equal(sentences.length, 3);
  const texts = sentences.map((s) => s.text);
  assert.ok(!texts.some((t) => t.includes('Biscuit')), 'off-topic sentence chosen');
  const idx = sentences.map((s) => s.index);
  assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
  const cat = all.find((s) => s.text.includes('Biscuit'));
  assert.ok(all.every((s) => s === cat || s.score >= cat.score), 'off-topic sentence should rank last');
});

test('summary ratio and tiny inputs', () => {
  assert.equal(summarize(ARTICLE, { ratio: 0.5 }).sentences.length, 4);
  assert.equal(summarize('Just one sentence here.').sentences.length, 1);
  assert.equal(summarize('').sentences.length, 0);
});

test('keyphrases find the topic', () => {
  const k = keyphrases(ARTICLE, { top: 5 }).map((x) => x.phrase);
  assert.ok(k.includes('solar panels'), JSON.stringify(k));
  assert.ok(k.some((p) => p.includes('electricity')), JSON.stringify(k));
  assert.ok(!k.some((p) => p.includes('biscuit')));
});

test('light stemmer and tokeniser', () => {
  assert.equal(lightStem('panels'), 'panel');
  assert.equal(lightStem('batteries'), 'battery');
  assert.equal(lightStem('installing'), 'install');
  assert.deepEqual(words("Don't stop: 3.5 km, café!"), ["don't", 'stop', '3.5', 'km', 'café']);
});
