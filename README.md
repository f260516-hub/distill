# Distill

**Summarise any text, find its key phrases and measure how hard it is to read**, entirely in the browser. Paste an article, an essay, lecture notes or a long email, and Distill picks the sentences that carry the main ideas.

**Open it:** https://f260516-hub.github.io/distill/

## How it works

**Extractive summarisation with TextRank** (Mihalcea & Tarau, 2004)
1. Split the text into sentences with a splitter that understands abbreviations (Dr., Jan., p.m., e.g.), initials (J. K. Rowling), decimals and domain names, quotes after a full stop, and paragraph breaks
2. Turn each sentence into a TF-IDF vector over stemmed content words
3. Build a graph whose edge weights are the cosine similarities between sentences
4. Run **weighted PageRank** (power iteration, damping 0.85, dangling-node handling) to find the most central sentences
5. Return the top sentences in their original order, and highlight them in the source text

An off-topic sentence connects to nothing, so it ranks last; the test suite checks exactly that.

**Keyphrase extraction with TextRank:** content words become nodes in a co-occurrence graph (window of 4), PageRank scores them, and adjacent high-ranking words are merged back into phrases such as "solar panels" or "sparse coding".

**Readability:** Flesch reading ease, Flesch-Kincaid grade, Gunning fog, SMOG and Coleman-Liau, from a rule-based syllable counter with an exceptions list; plus word count, sentence length and reading time.

Everything runs on your device. Nothing is uploaded.

## Tests

`npm test` runs 9 tests:

- the sentence splitter on a deliberately nasty paragraph (abbreviations, money, times, initials, quoted questions, "example.com", ellipsis) and character offsets that map back to the text
- syllable counts on a word list
- readability: a children's-book passage scores above 90, an academic abstract below 10
- PageRank sums to 1, ranks a star graph's hub highest and gives a symmetric ring equal scores
- **summaries pick central sentences, rank the off-topic sentence last and keep the original order**
- summary ratio and tiny inputs; keyphrases find the topic and ignore the off-topic sentence; stemmer and tokeniser

## Run locally

```bash
python3 -m http.server 8000   # open http://localhost:8000
npm test
```

## Built with AI

This project was built openly with AI.

- **Aoun** chose the project, set the goals (a genuinely useful text tool built on real NLP algorithms, running privately in the browser) and directs the work.
- **Claude** (Anthropic's AI assistant) wrote the algorithms, the app, the tests and this README.
- Tests run on every push with GitHub Actions.

## License

MIT
