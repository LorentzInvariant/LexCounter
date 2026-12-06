export const ENGLISH_STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'aren', 'as', 'at', 'be', 'because', 'been', 'before', 'being',
  'below', 'between', 'both', 'but', 'by', 'can', 'cannot', 'could', 'couldn',
  'did', 'didn', 'do', 'does', 'doesn', 'doing', 'don', 'down', 'during', 'each',
  'even', 'every', 'few', 'for', 'from', 'further', 'had', 'hadn', 'has', 'hasn',
  'have', 'haven', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him',
  'himself', 'his', 'how', 'however', 'i', 'if', 'in', 'into', 'is', 'isn', 'it',
  'its', 'itself', 'just', 'let', 'like', 'may', 'me', 'might', 'more', 'most',
  'must', 'my', 'myself', 'neither', 'no', 'nor', 'not', 'now', 'of', 'off', 'on',
  'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out',
  'over', 'own', 'quite', 'rather', 'really', 's', 'same', 'shall', 'shan', 'she',
  'should', 'shouldn', 'since', 'so', 'some', 'such', 't', 'than', 'that', 'the',
  'their', 'theirs', 'them', 'themselves', 'then', 'there', 'therefore', 'these',
  'they', 'this', 'those', 'through', 'thus', 'to', 'too', 'under', 'until', 'up',
  'upon', 'us', 'very', 'was', 'wasn', 'we', 'were', 'weren', 'what', 'whatever',
  'when', 'where', 'whether', 'which', 'while', 'who', 'whom', 'whose', 'why',
  'will', 'with', 'within', 'without', 'won', 'would', 'wouldn', 'yet', 'you',
  'your', 'yours', 'yourself', 'yourselves'
]);

export interface LexicalOptions {
  caseSensitive?: boolean;
  includeStopWords?: boolean;
  includeNumbers?: boolean;
  hyphenStrategy?: 'preserve' | 'split';
}

export interface WordFrequencyEntry {
  rank: number;
  word: string;
  frequency: number;
  percentageOfTotal: number;
  percentageOfDisplayed: number;
  isStopWord: boolean;
}

export interface FrequencyDistributionBucket {
  occurrences: number | string;
  label: string;
  wordCount: number;
  percentageOfVocabulary: number;
  examples: string[];
}

export interface LexicalAnalysisResult {
  entries: WordFrequencyEntry[];
  allEntries: WordFrequencyEntry[];
  totalWords: number;
  displayedTotalWords: number;
  uniqueWords: number;
  displayedUniqueWords: number;
  excludedStopWordsCount: number;
  excludedStopWordsUnique: number;
  mostFrequentWord: WordFrequencyEntry | null;
  hapaxLegomenaCount: number;
  disLegomenaCount: number;
  trisLegomenaCount: number;
  hapaxPercentageOfVocabulary: number;
  typeTokenRatio: number;
  distributionBuckets: FrequencyDistributionBucket[];
  uncertainFlagsCount: number;
}

export interface ComparisonWordEntry {
  word: string;
  freqA: number;
  freqB: number;
  pctA: number;
  pctB: number;
  deltaPct: number;
  presence: 'both' | 'onlyA' | 'onlyB';
}

export interface DocumentComparisonResult {
  sharedVocabularyCount: number;
  onlyInACount: number;
  onlyInBCount: number;
  jaccardSimilarity: number;
  overlapCoefficient: number;
  entries: ComparisonWordEntry[];
  topDivergentA: ComparisonWordEntry[];
  topDivergentB: ComparisonWordEntry[];
  topShared: ComparisonWordEntry[];
}

/**
 * Counts uncertain OCR segments flagged in square brackets like [?], [illegible], or [word?].
 */
export function countUncertainFlags(text: string): number {
  if (!text) return 0;
  const matches = text.match(/\[[^\]]*\?[^\]]*\]|\[illegible\]|\[uncertain:[^\]]+\]/gi);
  return matches ? matches.length : 0;
}

/**
 * Deterministic tokeniser that extracts lexical words without LLM intervention.
 * Strips OCR status annotations like [illegible] or [?] before counting words,
 * normalises typographic apostrophes/dashes, handles hyphenated compounds consistently,
 * and filters punctuation and numerical tokens according to options.
 */
export function tokenizeText(rawText: string, options: LexicalOptions = {}): string[] {
  const {
    caseSensitive = false,
    includeNumbers = false,
    hyphenStrategy = 'preserve',
  } = options;

  if (!rawText || !rawText.trim()) {
    return [];
  }

  // Remove explicit page divider headers (e.g. "--- Page 1 ---"), [illegible] or [?] markers, and unwrap [word?] to word
  let cleaned = rawText
    .replace(/---\s*Page\s+\d+\s*---/gi, ' ')
    .replace(/\[(?:\?|illegible|unreadable)\]/gi, ' ')
    .replace(/\[uncertain:\s*([^\]]+)\]/gi, '$1')
    .replace(/\[([a-zA-Z0-9'-]+)\?\]/g, '$1');

  // Normalise curly apostrophes to straight apostrophe
  cleaned = cleaned.replace(/[\u2018\u2019\u201B`]/g, "'");

  // Em-dashes, en-dashes, and double hyphens act as clause separators
  cleaned = cleaned.replace(/[\u2013\u2014]|--+/g, ' ');

  if (hyphenStrategy === 'split') {
    cleaned = cleaned.replace(/-/g, ' ');
  }

  // Match Unicode letters, digits, internal apostrophes, and internal hyphens
  const rawTokens = cleaned.match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu) || [];

  const tokens: string[] = [];

  for (const raw of rawTokens) {
    // Strip leading/trailing apostrophes or hyphens if any
    let token = raw.replace(/^['-]+|['-]+$/g, '');
    if (!token) continue;

    // Strip trailing possessive 's or ' if appropriate? Wait: standard lexical counters preserve contractions or strip trailing lonely apostrophes
    const isPurelyNumeric = /^\d+(?:['-]\d+)*$/.test(token);
    const containsDigit = /\d/.test(token);

    if (!includeNumbers && (isPurelyNumeric || containsDigit)) {
      continue;
    }

    if (!caseSensitive) {
      token = token.toLowerCase();
    }

    tokens.push(token);
  }

  return tokens;
}

/**
 * Deterministic word-frequency analyser.
 * Ranks words by descending frequency, breaking ties alphabetically.
 */
export function analyzeTextFrequency(
  rawText: string,
  options: LexicalOptions = {}
): LexicalAnalysisResult {
  const {
    caseSensitive = false,
    includeStopWords = true,
    includeNumbers = false,
    hyphenStrategy = 'preserve',
  } = options;

  const uncertainFlagsCount = countUncertainFlags(rawText);
  const tokens = tokenizeText(rawText, {
    caseSensitive,
    includeNumbers,
    hyphenStrategy,
  });

  const totalWords = tokens.length;
  const freqMap = new Map<string, number>();

  let excludedStopWordsCount = 0;
  const stopWordsFound = new Set<string>();

  for (const token of tokens) {
    const lower = token.toLowerCase();
    const isStop = ENGLISH_STOP_WORDS.has(lower);
    if (isStop) {
      stopWordsFound.add(token);
      if (!includeStopWords) {
        excludedStopWordsCount++;
      }
    }
    freqMap.set(token, (freqMap.get(token) || 0) + 1);
  }

  const allSortedPairs = Array.from(freqMap.entries()).sort((a, b) => {
    if (b[1] !== a[1]) {
      return b[1] - a[1];
    }
    return a[0].localeCompare(b[0]);
  });

  const uniqueWords = allSortedPairs.length;

  const allEntries: WordFrequencyEntry[] = allSortedPairs.map(([word, frequency], index) => {
    const isStopWord = ENGLISH_STOP_WORDS.has(word.toLowerCase());
    return {
      rank: index + 1,
      word,
      frequency,
      percentageOfTotal: totalWords > 0 ? (frequency / totalWords) * 100 : 0,
      percentageOfDisplayed: totalWords > 0 ? (frequency / totalWords) * 100 : 0,
      isStopWord,
    };
  });

  const filteredPairs = includeStopWords
    ? allSortedPairs
    : allSortedPairs.filter(([word]) => !ENGLISH_STOP_WORDS.has(word.toLowerCase()));

  const displayedTotalWords = filteredPairs.reduce((acc, [, freq]) => acc + freq, 0);
  const displayedUniqueWords = filteredPairs.length;

  const entries: WordFrequencyEntry[] = filteredPairs.map(([word, frequency], index) => {
    const isStopWord = ENGLISH_STOP_WORDS.has(word.toLowerCase());
    return {
      rank: index + 1,
      word,
      frequency,
      percentageOfTotal: totalWords > 0 ? (frequency / totalWords) * 100 : 0,
      percentageOfDisplayed: displayedTotalWords > 0 ? (frequency / displayedTotalWords) * 100 : 0,
      isStopWord,
    };
  });

  // Distribution statistics calculated across the active vocabulary (entries)
  let hapaxLegomenaCount = 0;
  let disLegomenaCount = 0;
  let trisLegomenaCount = 0;

  const bucketDefs: {
    label: string;
    occurrences: number | string;
    match: (f: number) => boolean;
    words: string[];
  }[] = [
    { label: '1 occurrence (Hapax legomena)', occurrences: 1, match: (f) => f === 1, words: [] },
    { label: '2 occurrences (Dis legomena)', occurrences: 2, match: (f) => f === 2, words: [] },
    { label: '3 occurrences (Tris legomena)', occurrences: 3, match: (f) => f === 3, words: [] },
    { label: '4–5 occurrences', occurrences: '4–5', match: (f) => f >= 4 && f <= 5, words: [] },
    { label: '6–10 occurrences', occurrences: '6–10', match: (f) => f >= 6 && f <= 10, words: [] },
    { label: '11+ occurrences', occurrences: '11+', match: (f) => f >= 11, words: [] },
  ];

  for (const entry of entries) {
    if (entry.frequency === 1) hapaxLegomenaCount++;
    if (entry.frequency === 2) disLegomenaCount++;
    if (entry.frequency === 3) trisLegomenaCount++;

    for (const b of bucketDefs) {
      if (b.match(entry.frequency)) {
        b.words.push(entry.word);
        break;
      }
    }
  }

  const distributionBuckets: FrequencyDistributionBucket[] = bucketDefs.map((b) => ({
    occurrences: b.occurrences,
    label: b.label,
    wordCount: b.words.length,
    percentageOfVocabulary:
      displayedUniqueWords > 0 ? (b.words.length / displayedUniqueWords) * 100 : 0,
    examples: b.words.slice(0, 6),
  }));

  const hapaxPercentageOfVocabulary =
    displayedUniqueWords > 0 ? (hapaxLegomenaCount / displayedUniqueWords) * 100 : 0;

  const typeTokenRatio = totalWords > 0 ? uniqueWords / totalWords : 0;

  return {
    entries,
    allEntries,
    totalWords,
    displayedTotalWords,
    uniqueWords,
    displayedUniqueWords,
    excludedStopWordsCount: includeStopWords ? 0 : excludedStopWordsCount,
    excludedStopWordsUnique: stopWordsFound.size,
    mostFrequentWord: entries.length > 0 ? entries[0] : null,
    hapaxLegomenaCount,
    disLegomenaCount,
    trisLegomenaCount,
    hapaxPercentageOfVocabulary,
    typeTokenRatio,
    distributionBuckets,
    uncertainFlagsCount,
  };
}

/**
 * Compares the vocabulary and word-frequency distributions of two documents deterministically.
 */
export function compareDocuments(
  analysisA: LexicalAnalysisResult,
  analysisB: LexicalAnalysisResult
): DocumentComparisonResult {
  const mapA = new Map<string, WordFrequencyEntry>();
  const mapB = new Map<string, WordFrequencyEntry>();

  for (const e of analysisA.entries) {
    mapA.set(e.word, e);
  }
  for (const e of analysisB.entries) {
    mapB.set(e.word, e);
  }

  const allWords = new Set<string>([...mapA.keys(), ...mapB.keys()]);

  let sharedVocabularyCount = 0;
  let onlyInACount = 0;
  let onlyInBCount = 0;

  const entries: ComparisonWordEntry[] = [];

  for (const word of allWords) {
    const eA = mapA.get(word);
    const eB = mapB.get(word);

    const freqA = eA ? eA.frequency : 0;
    const freqB = eB ? eB.frequency : 0;
    const pctA = eA ? eA.percentageOfTotal : 0;
    const pctB = eB ? eB.percentageOfTotal : 0;

    let presence: 'both' | 'onlyA' | 'onlyB' = 'both';
    if (freqA > 0 && freqB > 0) {
      sharedVocabularyCount++;
      presence = 'both';
    } else if (freqA > 0) {
      onlyInACount++;
      presence = 'onlyA';
    } else {
      onlyInBCount++;
      presence = 'onlyB';
    }

    entries.push({
      word,
      freqA,
      freqB,
      pctA,
      pctB,
      deltaPct: pctA - pctB,
      presence,
    });
  }

  // Sort combined list by combined frequency descending, then alphabetically
  entries.sort((a, b) => {
    const sumA = a.freqA + a.freqB;
    const sumB = b.freqA + b.freqB;
    if (sumB !== sumA) return sumB - sumA;
    return a.word.localeCompare(b.word);
  });

  const unionSize = allWords.size;
  const minUnique = Math.min(mapA.size, mapB.size);

  const jaccardSimilarity = unionSize > 0 ? (sharedVocabularyCount / unionSize) * 100 : 0;
  const overlapCoefficient = minUnique > 0 ? (sharedVocabularyCount / minUnique) * 100 : 0;

  const topShared = entries
    .filter((e) => e.presence === 'both')
    .slice(0, 10);

  const topDivergentA = [...entries]
    .filter((e) => e.freqA > 0)
    .sort((a, b) => b.deltaPct - a.deltaPct || a.word.localeCompare(b.word))
    .slice(0, 8);

  const topDivergentB = [...entries]
    .filter((e) => e.freqB > 0)
    .sort((a, b) => a.deltaPct - b.deltaPct || a.word.localeCompare(b.word))
    .slice(0, 8);

  return {
    sharedVocabularyCount,
    onlyInACount,
    onlyInBCount,
    jaccardSimilarity,
    overlapCoefficient,
    entries,
    topDivergentA,
    topDivergentB,
    topShared,
  };
}

/**
 * Generates clean CSV text from the active frequency analysis result.
 */
export function generateFrequencyCsv(
  analysis: LexicalAnalysisResult,
  documentTitle: string
): string {
  const header = ['Rank', 'Word', 'Frequency', 'Percentage of Total Words (%)', 'Stop Word'];
  const rows = analysis.entries.map((entry) => [
    String(entry.rank),
    `"${entry.word.replace(/"/g, '""')}"`,
    String(entry.frequency),
    entry.percentageOfTotal.toFixed(2),
    entry.isStopWord ? 'Yes' : 'No',
  ]);

  const metaComment = `# Lexcount Frequency Analysis — ${documentTitle} (Total Words: ${analysis.totalWords}, Unique Words: ${analysis.uniqueWords})\n`;
  return metaComment + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
