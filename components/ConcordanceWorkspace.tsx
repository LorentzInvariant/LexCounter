'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowUpDown,
  Download,
  Copy,
  Check,
  FileSpreadsheet,
  FileText,
  ChevronDown,
  ChevronUp,
  BarChart3,
} from 'lucide-react';
import {
  LexicalAnalysisResult,
  LexicalOptions,
  WordFrequencyEntry,
} from '@/lib/lexical-engine';
import { ArchivalDocument } from '@/lib/sample-documents';

interface ConcordanceWorkspaceProps {
  document: ArchivalDocument;
  analysis: LexicalAnalysisResult;
  options: LexicalOptions;
  onChangeOptions: (newOptions: LexicalOptions) => void;
  displayLimit: 10 | 25 | 50 | 100 | 'all';
  onChangeDisplayLimit: (limit: 10 | 25 | 50 | 100 | 'all') => void;
  onExportCsv: () => void;
  onExportTxt: () => void;
  onExportPdf: () => void;
  onCopyTable: () => void;
  copiedTable: boolean;
}

export default function ConcordanceWorkspace({
  document,
  analysis,
  options,
  onChangeOptions,
  displayLimit,
  onChangeDisplayLimit,
  onExportCsv,
  onExportTxt,
  onExportPdf,
  onCopyTable,
  copiedTable,
}: ConcordanceWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'frequency' | 'alphabetical'>('frequency');
  const [sortDirection, setSortDirection] = useState<'desc' | 'asc'>('desc');
  const [showTopChart, setShowTopChart] = useState(true);

  const topChartEntries = useMemo(() => {
    return analysis.entries.slice(0, 10);
  }, [analysis.entries]);

  const maxFrequency = topChartEntries.length > 0 ? topChartEntries[0].frequency : 1;

  const filteredAndSortedEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let list: WordFrequencyEntry[] = analysis.entries;

    if (query) {
      list = list.filter((entry) => entry.word.toLowerCase().includes(query));
    }

    const sorted = [...list].sort((a, b) => {
      if (sortBy === 'frequency') {
        if (b.frequency !== a.frequency) {
          return sortDirection === 'desc'
            ? b.frequency - a.frequency
            : a.frequency - b.frequency;
        }
        return a.word.localeCompare(b.word);
      } else {
        const cmp = a.word.localeCompare(b.word);
        return sortDirection === 'asc' ? cmp : -cmp;
      }
    });

    if (displayLimit === 'all') {
      return sorted;
    }
    return sorted.slice(0, displayLimit);
  }, [analysis.entries, searchQuery, sortBy, sortDirection, displayLimit]);

  const toggleSort = (column: 'frequency' | 'alphabetical') => {
    if (sortBy === column) {
      setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(column);
      setSortDirection(column === 'frequency' ? 'desc' : 'asc');
    }
  };

  return (
    <section id="results-section" className="mb-8">
      {/* Section Header & Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-medium text-[#1C1917] tracking-tight">
            Word Frequency Results
          </h2>
          <p className="text-xs sm:text-sm text-[#57534E] mt-0.5">
            Showing word counts for <strong>{document.filename}</strong>, ranked from most frequent to least frequent.
          </p>
        </div>

        {/* Export Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] border border-[#D6CEBE] rounded hover:bg-[#EBE5D8] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#9A3412]" />
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            onClick={onExportTxt}
            className="px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] border border-[#D6CEBE] rounded hover:bg-[#EBE5D8] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#1E3A8A]" />
            <span>Download Text (.txt)</span>
          </button>
          <button
            type="button"
            onClick={onCopyTable}
            className="px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] border border-[#D6CEBE] rounded hover:bg-[#EBE5D8] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedTable ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#57534E]" />
                <span>Copy Table</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onExportPdf}
            className="px-3 py-1.5 text-xs font-medium text-white bg-[#1C1917] hover:bg-[#292524] rounded transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF Report</span>
          </button>
        </div>
      </div>

      {/* 5-Column Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-[#E5DEC9] bg-[#F7F4EC] rounded divide-y sm:divide-y-0 sm:divide-x divide-[#E5DEC9] mb-6">
        <div className="p-3.5">
          <p className="text-xs text-[#78716C]">Total Words</p>
          <p className="text-2xl font-display font-semibold text-[#1C1917] font-mono tabular-nums mt-0.5">
            {analysis.totalWords.toLocaleString()}
          </p>
        </div>

        <div className="p-3.5">
          <p className="text-xs text-[#78716C]">Unique Words</p>
          <p className="text-2xl font-display font-semibold text-[#1C1917] font-mono tabular-nums mt-0.5">
            {analysis.uniqueWords.toLocaleString()}
          </p>
        </div>

        <div className="p-3.5">
          <p className="text-xs text-[#78716C]">Pages Processed</p>
          <p className="text-2xl font-display font-semibold text-[#1C1917] font-mono tabular-nums mt-0.5">
            {document.pageCount}
          </p>
        </div>

        <div className="p-3.5">
          <p className="text-xs text-[#78716C]">Stop Words Excluded</p>
          <p className="text-2xl font-display font-semibold text-[#1C1917] font-mono tabular-nums mt-0.5">
            {analysis.excludedStopWordsCount.toLocaleString()}
          </p>
        </div>

        <div className="p-3.5 col-span-2 sm:col-span-1">
          <p className="text-xs text-[#78716C]">Most Frequent Word</p>
          <p className="text-xl font-display font-semibold text-[#9A3412] truncate mt-0.5">
            {analysis.mostFrequentWord
              ? `“${analysis.mostFrequentWord.word}” (${analysis.mostFrequentWord.frequency})`
              : '—'}
          </p>
        </div>
      </div>

      {/* Collapsible Top Words Bar Visualisation */}
      {topChartEntries.length > 0 && (
        <div className="mb-6 border border-[#E5DEC9] bg-[#FBF9F5] rounded">
          <button
            type="button"
            onClick={() => setShowTopChart(!showTopChart)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-left bg-[#F7F4EC] hover:bg-[#F3EFE6] transition-colors cursor-pointer rounded-t"
          >
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#9A3412]" />
              <span className="text-xs font-medium text-[#1C1917]">
                Top {topChartEntries.length} Most Frequent Words (Bar Chart)
              </span>
            </div>
            <span className="text-xs text-[#57534E] flex items-center gap-1">
              <span>{showTopChart ? 'Hide Chart' : 'Show Chart'}</span>
              {showTopChart ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {showTopChart && (
            <div className="p-4 border-t border-[#E5DEC9] grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
              {topChartEntries.map((item) => {
                const widthPct = Math.max(4, Math.round((item.frequency / maxFrequency) * 100));
                return (
                  <div key={item.word} className="flex items-center gap-3">
                    <span className="w-6 text-right text-xs font-mono text-[#78716C] tabular-nums shrink-0">
                      #{item.rank}
                    </span>
                    <span className="w-28 text-sm font-medium text-[#1C1917] truncate shrink-0">
                      {item.word}
                    </span>
                    <div className="flex-1 h-3.5 bg-[#EFECE3] rounded-xs overflow-hidden flex items-center">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full bg-[#9A3412]/85 transition-all duration-200"
                      />
                    </div>
                    <span className="w-20 text-right text-xs font-mono text-[#292524] tabular-nums shrink-0">
                      {item.frequency} ({item.percentageOfTotal.toFixed(1)}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Search & Filter Controls Bar */}
      <div className="p-4 border border-[#E5DEC9] bg-[#F3EFE6] rounded-t flex flex-col gap-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for a word..."
              aria-label="Search for a particular word"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Sort Mode Buttons */}
            <div className="flex items-center gap-1 bg-[#E5DEC9] p-0.5 rounded">
              <button
                type="button"
                onClick={() => toggleSort('frequency')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortBy === 'frequency'
                    ? 'bg-[#FBF9F5] text-[#1C1917] shadow-2xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Sort by Frequency {sortBy === 'frequency' ? (sortDirection === 'desc' ? '↓' : '↑') : ''}
              </button>
              <button
                type="button"
                onClick={() => toggleSort('alphabetical')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortBy === 'alphabetical'
                    ? 'bg-[#FBF9F5] text-[#1C1917] shadow-2xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Alphabetical {sortBy === 'alphabetical' ? (sortDirection === 'asc' ? 'A→Z' : 'Z→A') : ''}
              </button>
            </div>

            {/* Row Display Limit Selector: 10, 25, 50, 100, or all */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[#57534E] font-medium">Show:</span>
              <div className="flex items-center gap-0.5 bg-[#E5DEC9] p-0.5 rounded">
                {([10, 25, 50, 100, 'all'] as const).map((limitVal) => (
                  <button
                    key={String(limitVal)}
                    type="button"
                    onClick={() => onChangeDisplayLimit(limitVal)}
                    className={`px-2 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      displayLimit === limitVal
                        ? 'bg-[#1C1917] text-white'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {limitVal === 'all' ? 'All' : limitVal}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Options Row */}
        <div className="pt-2.5 border-t border-[#E5DEC9] flex flex-wrap items-center gap-5">
          {/* Stop Words Toggle */}
          <label className="flex items-center gap-2 text-xs font-medium text-[#1C1917] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={options.includeStopWords ?? false}
              onChange={(e) =>
                onChangeOptions({ ...options, includeStopWords: e.target.checked })
              }
              className="rounded border-[#C7BFA8] text-[#9A3412] focus:ring-[#9A3412]"
            />
            <span>Include Common Stop Words (&ldquo;the&rdquo;, &ldquo;is&rdquo;, &ldquo;a&rdquo;, &ldquo;of&rdquo;)</span>
          </label>

          {/* Case Sensitivity Toggle */}
          <label className="flex items-center gap-2 text-xs font-medium text-[#1C1917] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={options.caseSensitive ?? false}
              onChange={(e) =>
                onChangeOptions({ ...options, caseSensitive: e.target.checked })
              }
              className="rounded border-[#C7BFA8] text-[#9A3412] focus:ring-[#9A3412]"
            />
            <span>Case-Sensitive</span>
          </label>

          {/* Hyphen Strategy Selector */}
          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="hyphen-select" className="text-[#57534E] font-medium">
              Hyphenated words:
            </label>
            <select
              id="hyphen-select"
              value={options.hyphenStrategy || 'preserve'}
              onChange={(e) =>
                onChangeOptions({
                  ...options,
                  hyphenStrategy: e.target.value as 'preserve' | 'split',
                })
              }
              className="bg-[#FBF9F5] border border-[#D6CEBE] rounded px-2 py-1 text-xs text-[#1C1917]"
            >
              <option value="preserve">Keep together (e.g. well-known)</option>
              <option value="split">Split into two words</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="border-x border-b border-[#E5DEC9] bg-[#FBF9F5] rounded-b overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5DEC9] bg-[#F7F4EC] text-[11px] font-mono uppercase tracking-wider text-[#57534E]">
              <th className="py-3 px-4 w-20">Rank</th>
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => toggleSort('alphabetical')}
                  className="flex items-center gap-1 hover:text-[#1C1917] cursor-pointer uppercase"
                >
                  <span>Word</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 text-right w-36">
                <button
                  type="button"
                  onClick={() => toggleSort('frequency')}
                  className="inline-flex items-center justify-end gap-1 hover:text-[#1C1917] cursor-pointer uppercase ml-auto"
                >
                  <span>Frequency</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 text-right w-56">Percentage of Total Words</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE3] text-sm">
            {filteredAndSortedEntries.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-10 px-4 text-center text-xs text-[#78716C]">
                  No words found matching your search or filter settings.
                </td>
              </tr>
            ) : (
              filteredAndSortedEntries.map((entry) => (
                <tr
                  key={entry.word}
                  className="hover:bg-[#F3EFE6]/60 transition-colors"
                >
                  <td className="py-2.5 px-4 font-mono text-xs text-[#78716C] tabular-nums">
                    {entry.rank}
                  </td>
                  <td className="py-2.5 px-4 font-serif text-base text-[#1C1917] font-medium">
                    <span>{entry.word}</span>
                    {entry.isStopWord && (
                      <span className="ml-2 text-xs font-sans font-normal text-[#78716C]">
                        · stop word
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-sm font-medium text-[#1C1917] tabular-nums">
                    {entry.frequency.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-xs text-[#57534E] tabular-nums">
                    <div className="flex items-center justify-end gap-3">
                      <div className="w-20 h-1.5 bg-[#EFECE3] rounded-xs overflow-hidden hidden sm:block">
                        <div
                          style={{
                            width: `${Math.min(100, Math.max(3, entry.percentageOfTotal * 6))}%`,
                          }}
                          className="h-full bg-[#9A3412]/70"
                        />
                      </div>
                      <span className="w-14 text-right">
                        {entry.percentageOfTotal.toFixed(2)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="px-4 py-3 border-t border-[#E5DEC9] bg-[#F7F4EC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
          <span>
            Showing {filteredAndSortedEntries.length} of {analysis.displayedUniqueWords} unique words
          </span>
          <span>
            Words with equal counts are ordered alphabetically (A–Z)
          </span>
        </div>
      </div>
    </section>
  );
}
