import test from 'node:test';
import assert from 'node:assert/strict';
import {
  tokenizeText,
  analyzeTextFrequency,
  compareDocuments,
  countUncertainFlags,
  generateFrequencyCsv,
} from './lexical-engine';

test('case-insensitive tokenisation merges Physics, PHYSICS, and physics', () => {
  const text = 'Physics is the study of physics; PHYSICS governs energy.';
  const result = analyzeTextFrequency(text, { includeStopWords: true, caseSensitive: false });

  const physicsEntry = result.entries.find((e) => e.word === 'physics');
  assert.ok(physicsEntry, 'Expected lowercase "physics" entry');
  assert.equal(physicsEntry.frequency, 3);
  assert.equal(physicsEntry.rank, 1);
});

test('alphabetical tie-breaking for words with identical frequencies', () => {
  const text = 'zeta alpha beta alpha beta zeta gamma';
  const result = analyzeTextFrequency(text, { includeStopWords: true });

  // alpha (2), beta (2), zeta (2), gamma (1)
  assert.equal(result.entries[0].word, 'alpha');
  assert.equal(result.entries[0].frequency, 2);
  assert.equal(result.entries[1].word, 'beta');
  assert.equal(result.entries[1].frequency, 2);
  assert.equal(result.entries[2].word, 'zeta');
  assert.equal(result.entries[2].frequency, 2);
  assert.equal(result.entries[3].word, 'gamma');
  assert.equal(result.entries[3].frequency, 1);
});

test('excludes punctuation and numerical tokens by default, while handling hyphens consistently', () => {
  const text = 'In 1905, twenty-first century wave-particle duality (section 42) — remarkable!';
  const tokensPreserve = tokenizeText(text, { hyphenStrategy: 'preserve', includeNumbers: false });

  assert.ok(tokensPreserve.includes('twenty-first'));
  assert.ok(tokensPreserve.includes('wave-particle'));
  assert.ok(!tokensPreserve.includes('1905'));
  assert.ok(!tokensPreserve.includes('42'));

  const tokensSplit = tokenizeText(text, { hyphenStrategy: 'split', includeNumbers: false });
  assert.ok(tokensSplit.includes('twenty'));
  assert.ok(tokensSplit.includes('first'));
  assert.ok(!tokensSplit.includes('twenty-first'));
});

test('stop-word toggle excludes stop words from displayed list while tracking excluded count', () => {
  const text = 'The observation of the telescope and the prism reveals the spectrum.';
  const withStops = analyzeTextFrequency(text, { includeStopWords: true });
  const withoutStops = analyzeTextFrequency(text, { includeStopWords: false });

  assert.equal(withStops.totalWords, 11);
  assert.equal(withStops.entries[0].word, 'the');
  assert.equal(withStops.entries[0].frequency, 4);

  assert.equal(withoutStops.totalWords, 11);
  assert.equal(withoutStops.excludedStopWordsCount, 6); // 'the' (4) + 'of' (1) + 'and' (1)
  assert.ok(!withoutStops.entries.some((e) => e.word === 'the'));
  assert.equal(withoutStops.displayedTotalWords, 5);
});

test('calculates frequency distribution statistics (Hapax legomena and Type-Token Ratio)', () => {
  const text = 'light light light wave wave prism lens mirror';
  const result = analyzeTextFrequency(text, { includeStopWords: true });

  // Total = 8, Unique = 5 ('light':3, 'wave':2, 'lens':1, 'mirror':1, 'prism':1)
  assert.equal(result.totalWords, 8);
  assert.equal(result.uniqueWords, 5);
  assert.equal(result.hapaxLegomenaCount, 3);
  assert.equal(result.disLegomenaCount, 1);
  assert.equal(result.trisLegomenaCount, 1);
  assert.equal(result.hapaxPercentageOfVocabulary, (3 / 5) * 100);
  assert.equal(result.typeTokenRatio, 5 / 8);
});

test('flags uncertain OCR markers and strips synthetic page divider headers without polluting lexical counts', () => {
  const text = '--- Page 1 ---\nThe manuscript mentions [illegible] and [refraction?] in paragraph two [?].';
  const flags = countUncertainFlags(text);
  assert.equal(flags, 3);

  const result = analyzeTextFrequency(text, { includeStopWords: true });
  assert.ok(!result.entries.some((e) => e.word === 'illegible'));
  assert.ok(!result.entries.some((e) => e.word === 'page'));
  assert.ok(result.entries.some((e) => e.word === 'refraction'));
});

test('compares two documents and computes vocabulary overlap and Jaccard similarity', () => {
  const docA = analyzeTextFrequency('optics prism spectrum photon photon', { includeStopWords: false });
  const docB = analyzeTextFrequency('optics lens spectrum wave wave', { includeStopWords: false });

  const comparison = compareDocuments(docA, docB);
  assert.equal(comparison.sharedVocabularyCount, 2); // 'optics', 'spectrum'
  assert.equal(comparison.onlyInACount, 2); // 'prism', 'photon'
  assert.equal(comparison.onlyInBCount, 2); // 'lens', 'wave'
  assert.equal(Math.round(comparison.jaccardSimilarity), 33); // 2 / 6 = 33.33%
});

test('generates well-formed CSV output', () => {
  const analysis = analyzeTextFrequency('apple banana apple', { includeStopWords: false });
  const csv = generateFrequencyCsv(analysis, 'Test Monograph');
  assert.ok(csv.includes('Rank,Word,Frequency'));
  assert.ok(csv.includes('1,"apple",2,66.67,No'));
});
