// Text analysis from scratch: sentence splitting, tokenising, syllables, readability formulas,
// TextRank extractive summarisation and TextRank keyphrase extraction.

export const STOPWORDS = new Set(`a about above after again against all am an and any are aren't as at be because been before being below
between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had
hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if
in into is isn't it it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours
ourselves out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them
themselves then there there's these they they'd they'll they're they've this those through to too under until up very was wasn't we
we'd we'll we're we've were weren't what what's when when's where where's which while who who's whom why why's with won't would
wouldn't you you'd you'll you're you've your yours yourself yourselves also just may might must shall will can us one two new like get
got make made many much even well way said says use used using roughly simply sometimes recently quickly often usually really almost already always never far less still yet instead however`.split(/\s+/));

const ABBREVIATIONS = new Set(['mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'vs', 'etc', 'inc', 'ltd', 'co', 'corp', 'dept', 'univ',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun',
  'e.g', 'i.e', 'a.m', 'p.m', 'u.s', 'u.k', 'no', 'fig', 'approx', 'est', 'gen', 'gov', 'mt', 'rev', 'sgt', 'col', 'capt', 'lt', 'al']);

// Split text into sentences, keeping character offsets. Handles abbreviations, initials,
// decimals, ellipses, quotes and brackets after the full stop, and paragraph breaks.
export function splitSentences(text) {
  const out = [];
  let start = 0;
  const push = (end) => {
    const raw = text.slice(start, end);
    const lead = raw.length - raw.trimStart().length;
    const s = raw.trim();
    if (s) out.push({ text: s, start: start + lead, end: start + lead + s.length });
    start = end;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\n' && text[i + 1] === '\n') { push(i); continue; }
    if (c !== '.' && c !== '!' && c !== '?') continue;
    // Absorb runs like "?!" or "..." and closing quotes/brackets.
    let j = i;
    while (j + 1 < text.length && '.!?'.includes(text[j + 1])) j++;
    while (j + 1 < text.length && '"\')]\u201d\u2019'.includes(text[j + 1])) j++;
    const next = text.slice(j + 1).match(/^\s+(\S)/);
    if (j + 1 < text.length && !next) { i = j; continue; }        // e.g. "3.14", "example.com"
    if (next && /[a-z]/.test(next[1])) { i = j; continue; }            // a lowercase word continues the sentence ("Hi?" she said.)
    if (c === '.' && j === i) {
      const word = text.slice(0, i).match(/([A-Za-z.]+)$/);
      const w = word ? word[1].toLowerCase() : '';
      if (ABBREVIATIONS.has(w) || ABBREVIATIONS.has(w.replace(/\.$/, ''))) { i = j; continue; }
      if (/^[A-Z]$/.test(word ? word[1] : '') && next) { i = j; continue; } // initials: "J. K. Rowling"
      if (next && /[0-9]/.test(next[1])) { i = j; continue; }
    }
    push(j + 1);
    i = j;
  }
  push(text.length);
  return out;
}

export function words(text) {
  return (text.toLowerCase().match(/[a-z\u00c0-\u024f]+(?:['\u2019][a-z]+)?|\d+(?:[.,]\d+)*/g) || []).map((w) => w.replace('\u2019', "'"));
}

// A light suffix-stripping stemmer so "plants", "planted" and "planting" count as one word in the graphs.
export function lightStem(w) {
  if (w.length <= 4) return w;
  for (const [suf, min] of [['ational', 4], ['ization', 4], ['fulness', 4], ['iveness', 4], ['ements', 4], ['ement', 4], ['ments', 4],
    ['ment', 4], ['ness', 4], ['ings', 4], ['ing', 4], ['ies', 3], ['ied', 3], ['edly', 4], ['ed', 4], ['ers', 4], ['er', 5], ['ly', 4], ['es', 4], ['s', 3]]) {
    if (w.endsWith(suf) && w.length - suf.length >= min) return suf === 'ies' || suf === 'ied' ? w.slice(0, -3) + 'y' : w.slice(0, -suf.length);
  }
  return w;
}

const SYLLABLE_EXCEPTIONS = { the: 1, every: 2, everything: 3, business: 2, people: 2, area: 3, idea: 3, being: 2, create: 2,
  created: 3, science: 2, poem: 2, real: 1, really: 2, simile: 3, recipe: 3, apostrophe: 4, naive: 2, chaos: 2, lion: 2, beautiful: 3, beauty: 2, quiet: 2, video: 3, radio: 3, piano: 3 };

export function syllables(word) {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (SYLLABLE_EXCEPTIONS[w]) return SYLLABLE_EXCEPTIONS[w];
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = w.match(/[aeiouy]{1,2}/g);
  let n = groups ? groups.length : 1;
  if (/[^aeiouy]le$/.test(word.toLowerCase()) && !/[aeiouy]le$/.test(w + 'le')) n += 1; // "table", "little": final -le is a syllable
  return Math.max(1, n);
}

// Standard readability formulas.
export function readability(text) {
  const sents = splitSentences(text);
  const ws = (text.match(/[A-Za-z]+(?:'[a-z]+)?/g) || []);
  const S = Math.max(1, sents.length), W = Math.max(1, ws.length);
  let syl = 0, poly = 0, letters = 0, complexWords = 0;
  for (const w of ws) {
    const n = syllables(w); syl += n; letters += w.replace(/[^A-Za-z]/g, '').length;
    if (n >= 3) { poly++; if (!/^[A-Z]/.test(w) && !/(ed|es|ing)$/.test(w)) complexWords++; }
  }
  const wps = W / S, spw = syl / W;
  const round = (x) => Math.round(x * 10) / 10;
  return {
    sentences: sents.length, words: ws.length, syllables: syl,
    fleschReadingEase: round(206.835 - 1.015 * wps - 84.6 * spw),
    fleschKincaidGrade: round(0.39 * wps + 11.8 * spw - 15.59),
    gunningFog: round(0.4 * (wps + 100 * complexWords / W)),
    smog: round(1.043 * Math.sqrt(poly * (30 / S)) + 3.1291),
    colemanLiau: round(0.0588 * (letters / W * 100) - 0.296 * (S / W * 100) - 15.8),
    readingMinutes: Math.max(1, Math.round(ws.length / 238)),
  };
}

export function describeEase(score) {
  if (score >= 90) return 'very easy (age 11)';
  if (score >= 70) return 'easy (age 13 to 15)';
  if (score >= 60) return 'plain English';
  if (score >= 50) return 'fairly difficult';
  if (score >= 30) return 'difficult (university level)';
  return 'very difficult (graduate level)';
}

// Weighted PageRank by power iteration. `weights[i][j]` is the edge weight from i to j.
export function pageRank(weights, { damping = 0.85, tol = 1e-8, maxIter = 200 } = {}) {
  const n = weights.length;
  if (!n) return [];
  const outSum = weights.map((row) => row.reduce((a, b) => a + b, 0));
  let r = new Array(n).fill(1 / n);
  for (let it = 0; it < maxIter; it++) {
    const next = new Array(n).fill((1 - damping) / n);
    let dangling = 0;
    for (let i = 0; i < n; i++) if (!outSum[i]) dangling += r[i];
    for (let i = 0; i < n; i++) {
      if (!outSum[i]) continue;
      for (let j = 0; j < n; j++) if (weights[i][j]) next[j] += damping * r[i] * weights[i][j] / outSum[i];
    }
    for (let j = 0; j < n; j++) next[j] += damping * dangling / n;
    const diff = next.reduce((s, v, k) => s + Math.abs(v - r[k]), 0);
    r = next;
    if (diff < tol) break;
  }
  return r;
}

// Extractive summary: sentences are nodes, edges are TF-IDF cosine similarity; PageRank picks the most central.
export function summarize(text, { sentences = 3, ratio = null } = {}) {
  const sents = splitSentences(text);
  if (sents.length <= 1) return { sentences: sents.map((s, i) => ({ ...s, index: i, score: 1 })), all: sents };
  const bags = sents.map((s) => words(s.text).filter((w) => !STOPWORDS.has(w) && w.length > 1).map(lightStem));
  const df = new Map();
  for (const b of bags) for (const w of new Set(b)) df.set(w, (df.get(w) || 0) + 1);
  const N = sents.length;
  const vecs = bags.map((b) => {
    const tf = new Map();
    for (const w of b) tf.set(w, (tf.get(w) || 0) + 1);
    const v = new Map();
    let norm = 0;
    for (const [w, c] of tf) { const x = (1 + Math.log(c)) * Math.log(1 + N / df.get(w)); v.set(w, x); norm += x * x; }
    return { v, norm: Math.sqrt(norm) || 1 };
  });
  const sim = vecs.map((a, i) => vecs.map((b, j) => {
    if (i === j) return 0;
    let dot = 0;
    for (const [w, x] of a.v) { const y = b.v.get(w); if (y) dot += x * y; }
    return dot / (a.norm * b.norm);
  }));
  const ranks = pageRank(sim);
  // Very short fragments rarely make good summary sentences.
  const scored = sents.map((s, i) => ({ ...s, index: i, score: ranks[i] * Math.min(1, bags[i].length / 5) }));
  const k = ratio ? Math.max(1, Math.round(N * ratio)) : Math.min(sentences, N);
  const chosen = scored.slice().sort((a, b) => b.score - a.score).slice(0, k).sort((a, b) => a.index - b.index);
  return { sentences: chosen, all: scored };
}

// Keyphrases with TextRank: co-occurrence graph of content words (window 4), then adjacent
// top-ranked words in the text are merged into phrases.
export function keyphrases(text, { top = 10, window = 4 } = {}) {
  const tokens = (text.toLowerCase().match(/[a-z\u00c0-\u024f]+(?:'[a-z]+)?|[.,;:!?()]/g) || []);
  const isContent = (w) => /^[a-z]/.test(w) && !STOPWORDS.has(w) && w.length > 2;
  const ids = new Map(), surface = new Map();
  const seq = tokens.map((w) => {
    if (!isContent(w)) return -1;
    const st = lightStem(w);
    if (!ids.has(st)) ids.set(st, ids.size);
    const m = surface.get(st) || new Map(); m.set(w, (m.get(w) || 0) + 1); surface.set(st, m);
    return ids.get(st);
  });
  const n = ids.size;
  if (!n) return [];
  const W = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < seq.length; i++) {
    if (seq[i] < 0) continue;
    for (let j = i + 1; j < Math.min(seq.length, i + window); j++) {
      if (seq[j] < 0 || seq[j] === seq[i]) continue;
      W[seq[i]][seq[j]] += 1; W[seq[j]][seq[i]] += 1;
    }
  }
  const rank = pageRank(W);
  const stems = [...ids.keys()];
  const best = (id) => [...surface.get(stems[id]).entries()].sort((a, b) => b[1] - a[1])[0][0];
  const topSet = new Set(rank.map((r, i) => [r, i]).sort((a, b) => b[0] - a[0]).slice(0, Math.max(top, Math.ceil(n / 3))).map((x) => x[1]));
  const phrases = new Map();
  for (let i = 0; i < seq.length; i++) {
    if (seq[i] < 0 || !topSet.has(seq[i])) continue;
    let j = i;
    while (j + 1 < seq.length && seq[j + 1] >= 0 && topSet.has(seq[j + 1]) && j - i < 2) j++;
    const ws = seq.slice(i, j + 1);
    const key = ws.map((id) => best(id)).join(' ');
    const score = ws.reduce((s, id) => s + rank[id], 0) / Math.sqrt(ws.length) * (1 + 0.15 * (ws.length - 1));
    const prev = phrases.get(key);
    phrases.set(key, { phrase: key, score: Math.max(prev ? prev.score : 0, score), count: (prev ? prev.count : 0) + 1 });
    i = j;
  }
  return [...phrases.values()].sort((a, b) => b.score * Math.log(1 + b.count) - a.score * Math.log(1 + a.count)).slice(0, top)
    .map((p) => ({ ...p, score: Math.round(p.score * 1e4) / 1e4 }));
}
