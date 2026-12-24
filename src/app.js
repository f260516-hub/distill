import { summarize, keyphrases, readability, describeEase } from './nlp.js';

const $ = (id) => document.getElementById(id);
const SAMPLE = `The human brain uses roughly twenty percent of the body's energy, even though it makes up only about two percent of body weight. Scientists have long wondered why such an expensive organ evolved, and how it manages its energy budget.

Most of that energy goes into signalling between neurons. Every time a neuron fires, it pumps ions back across its membrane, and those pumps run on ATP, the cell's energy currency. A large share of the brain's energy is spent simply keeping neurons ready to fire.

Sleep appears to play a role in this budget. During deep sleep, the brain clears waste products that build up while we are awake, through a network of channels sometimes called the glymphatic system. Studies in mice found that these channels widen during sleep, letting fluid wash through brain tissue more quickly.

My neighbour recently painted his fence bright green, which surprised everyone on the street.

The brain also saves energy through sparse coding. Instead of many neurons firing for every signal, only a small fraction respond to any particular input. This makes the brain's energy use more efficient, and it may also make memories easier to separate from one another.

Understanding how the brain balances energy and computation could help engineers design more efficient computers. Today's artificial neural networks use far more power than the brain for similar tasks, and researchers are borrowing ideas such as sparse coding to close that gap.`;

let timer;
function update() {
  const text = $('input').value;
  const n = Number($('len').value);
  $('lenv').textContent = `${n} sentence${n > 1 ? 's' : ''}`;
  const r = readability(text);
  $('counts').textContent = text.trim() ? `${r.words.toLocaleString()} words, ${r.sentences} sentences, about ${r.readingMinutes} min to read` : '';
  const sum = $('summary'); sum.replaceChildren();
  const keys = $('keys'); keys.replaceChildren();
  const read = $('read'); read.replaceChildren();
  const hl = $('highlight'); hl.replaceChildren();
  if (r.sentences < 2 || r.words < 20) {
    sum.textContent = 'Paste a few sentences or more to get a summary.'; sum.className = 'summary muted';
    $('copy').disabled = true; return;
  }
  const { sentences } = summarize(text, { sentences: n });
  sum.className = 'summary';
  for (const s of sentences) { const p = document.createElement('p'); p.textContent = s.text; sum.appendChild(p); }
  $('copy').disabled = false;
  for (const k of keyphrases(text, { top: 10 })) { const span = document.createElement('span'); span.textContent = k.phrase; keys.appendChild(span); }
  const rows = [
    ['Flesch reading ease', `${r.fleschReadingEase} (${describeEase(r.fleschReadingEase)})`],
    ['Flesch-Kincaid grade', r.fleschKincaidGrade], ['Gunning fog index', r.gunningFog],
    ['SMOG grade', r.smog], ['Coleman-Liau index', r.colemanLiau],
    ['Average sentence', `${(r.words / Math.max(1, r.sentences)).toFixed(1)} words`],
  ];
  for (const [k, v] of rows) { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; read.append(dt, dd); }
  // Show the original text with the chosen sentences highlighted.
  let pos = 0;
  for (const s of sentences) {
    hl.appendChild(document.createTextNode(text.slice(pos, s.start)));
    const m = document.createElement('mark'); m.textContent = text.slice(s.start, s.end); hl.appendChild(m);
    pos = s.end;
  }
  hl.appendChild(document.createTextNode(text.slice(pos)));
  hl.className = 'highlight';
}

$('input').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 150); });
$('len').addEventListener('input', update);
$('sample').onclick = () => { $('input').value = SAMPLE; update(); };
$('copy').onclick = async () => {
  const text = [...$('summary').querySelectorAll('p')].map((p) => p.textContent).join(' ');
  await navigator.clipboard.writeText(text);
  $('copy').textContent = 'Copied'; setTimeout(() => ($('copy').textContent = 'Copy summary'), 1200);
};
update();
