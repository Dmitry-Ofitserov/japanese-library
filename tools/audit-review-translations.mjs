import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const lem = JSON.parse(read('data/lemmas.json'));
const {catalogFiles} = JSON.parse(read('data/jiten-vocab/index.json'));
// Reuse the app's short translation logic so the audit sees what learners see.
const shortTranslation = runInNewContext(read('js/09-listening.js') + '\n lxEn;', {
  S: {lem},
  WORD_BLOCK: 16,
  LS: {get: (_, fallback) => fallback, set() {}},
  document: {addEventListener() {}},
  setInterval() {},
});

const words = Object.entries(lem.words).map(([word, [reading, gloss]]) => ({word, reading, gloss}));
const legacy = new Set(words.map(({word}) => word));
const seenIds = new Set();
for (const path of new Set(Object.values(catalogFiles))) {
  for (const {wordId, forms, meanings} of JSON.parse(read(path)).entries) {
    if (!forms.length || seenIds.has(wordId)) continue;
    seenIds.add(wordId);
    const word = forms[0].text.replace(/\[[^\]]*\]/g, '');
    if (!legacy.has(word)) words.push({word, gloss: meanings[0], means: meanings, wordId});
  }
}

const byTranslation = new Map();
for (const word of words) {
  const translation = shortTranslation(word).normalize('NFKC').toLowerCase().trim().replace(/[.!?]+$/, '');
  if (!translation) continue;
  if (!byTranslation.has(translation)) byTranslation.set(translation, []);
  byTranslation.get(translation).push(word);
}

const collisions = [...byTranslation].filter(([, entries]) => entries.length > 1);
collisions.sort(([a], [b]) => a.localeCompare(b, 'en'));
console.log(JSON.stringify(Object.fromEntries(collisions), null, 2));
console.error(`${collisions.length} shared labels across ${words.length} bundled entries. Review these suggestions before editing the short translations.`);
