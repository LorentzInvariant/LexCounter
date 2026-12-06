'use client';

import React, { useState, useMemo } from 'react';
import { GitCompare, Search, ChevronDown, ChevronUp } from 'lucide-react';
import {
  LexicalOptions,
  analyzeTextFrequency,
  compareDocuments,
} from '@/lib/lexical-engine';
import { ArchivalDocument } from '@/lib/sample-documents';

interface DocumentComparisonSectionProps {
  documents: ArchivalDocument[];
  options: LexicalOptions;
  defaultExpanded?: boolean;
}

export default function DocumentComparisonSection({
  documents,
  options,
  defaultExpanded = false,
}: DocumentComparisonSectionProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const analysedDocs = useMemo(
    () => documents.filter((d) => d.status === 'analysed' && d.extractedText.trim().length > 0),
    [documents]
  );

  const [docAId, setDocAId] = useState<string>(analysedDocs[0]?.id || '');
  const [docBId, setDocBId] = useState<string>(
    analysedDocs[1]?.id || analysedDocs[0]?.id || ''
  );
  const [filterPresence, setFilterPresence] = useState<'all' | 'both' | 'onlyA' | 'onlyB'>('all');
  const [searchWord, setSearchWord] = useState('');

  const selectedDocA =
    analysedDocs.find((d) => d.id === docAId) || analysedDocs[0] || null;
  const selectedDocB =
    analysedDocs.find((d) => d.id === docBId) ||
    analysedDocs[1] ||
    analysedDocs[0] ||
    null;

  const comparisonData = useMemo(() => {
    if (!selectedDocA || !selectedDocB) return null;
    const analysisA = analyzeTextFrequency(selectedDocA.extractedText, options);
    const analysisB = analyzeTextFrequency(selectedDocB.extractedText, options);
    const comp = compareDocuments(analysisA, analysisB);
    return { analysisA, analysisB, comp };
  }, [selectedDocA, selectedDocB, options]);

  const filteredEntries = useMemo(() => {
    if (!comparisonData) return [];
    let list = comparisonData.comp.entries;
    if (filterPresence !== 'all') {
      list = list.filter((e) => e.presence === filterPresence);
    }
    const q = searchWord.trim().toLowerCase();
    if (q) {
      list = list.filter((e) => e.word.toLowerCase().includes(q));
    }
    return list.slice(0, 40);
  }, [comparisonData, filterPresence, searchWord]);

  return (
    <section id="document-comparison" className="mb-8 border border-[#E5DEC9] bg-[#F7F4EC] rounded">
      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="flex-1 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <h2 className="text-base sm:text-lg font-display font-medium text-[#1C1917]">
              Compare Two Documents
            </h2>
            <span className="text-xs font-mono text-[#57534E]">
              · {analysedDocs.length} analysed {analysedDocs.length === 1 ? 'document' : 'documents'} available
            </span>
          </div>
          <p className="text-xs text-[#57534E] mt-0.5">
            Compare word frequencies and shared vocabulary across two documents side by side.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#FBF9F5] border border-[#D6CEBE] rounded hover:bg-[#EBE5D8] transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{isExpanded ? 'Hide Comparison' : 'Compare Documents'}</span>
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="p-5 border-t border-[#E5DEC9] bg-[#FBF9F5]">
          {analysedDocs.length < 2 || !comparisonData || !selectedDocA || !selectedDocB ? (
            <div className="p-6 border border-[#E5DEC9] bg-[#F7F4EC] rounded text-center">
              <GitCompare className="w-5 h-5 text-[#78350F] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#1C1917]">
                At Least Two Analysed Documents Needed
              </p>
              <p className="text-xs text-[#57534E] mt-1 max-w-md mx-auto">
                Upload and analyse a second document (or click &ldquo;Load Sample Documents&rdquo; above) to compare two files.
              </p>
            </div>
          ) : (
            <>
              {/* Document Selector Bar */}
              <div className="p-4 border border-[#E5DEC9] bg-[#F3EFE6] rounded mb-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="compare-doc-a"
                    className="block text-xs font-medium text-[#78350F] mb-1"
                  >
                    Document A
                  </label>
                  <select
                    id="compare-doc-a"
                    value={selectedDocA.id}
                    onChange={(e) => setDocAId(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded text-[#1C1917] font-medium"
                  >
                    {analysedDocs.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.filename} ({doc.fileType})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="compare-doc-b"
                    className="block text-xs font-medium text-[#1E3A8A] mb-1"
                  >
                    Document B
                  </label>
                  <select
                    id="compare-doc-b"
                    value={selectedDocB.id}
                    onChange={(e) => setDocBId(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded text-[#1C1917] font-medium"
                  >
                    {analysedDocs.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.filename} ({doc.fileType})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 4-Metric Comparative Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5DEC9] bg-[#F7F4EC] rounded divide-y sm:divide-y-0 sm:divide-x divide-[#E5DEC9] mb-5">
                <div className="p-3.5">
                  <p className="text-xs text-[#78716C]">Shared Words</p>
                  <p className="text-2xl font-display font-semibold text-[#1C1917] font-mono tabular-nums mt-0.5">
                    {comparisonData.comp.sharedVocabularyCount}
                  </p>
                </div>

                <div className="p-3.5">
                  <p className="text-xs text-[#78716C]">Only in Document A</p>
                  <p className="text-2xl font-display font-semibold text-[#9A3412] font-mono tabular-nums mt-0.5">
                    {comparisonData.comp.onlyInACount}
                  </p>
                </div>

                <div className="p-3.5">
                  <p className="text-xs text-[#78716C]">Only in Document B</p>
                  <p className="text-2xl font-display font-semibold text-[#1E3A8A] font-mono tabular-nums mt-0.5">
                    {comparisonData.comp.onlyInBCount}
                  </p>
                </div>

                <div className="p-3.5">
                  <p className="text-xs text-[#78716C]">Vocabulary Overlap</p>
                  <p className="text-2xl font-display font-semibold text-[#1C1917] font-mono tabular-nums mt-0.5">
                    {comparisonData.comp.jaccardSimilarity.toFixed(1)}%
                  </p>
                </div>
              </div>

              {/* Comparative Filter & Table */}
              <div className="p-3.5 border border-[#E5DEC9] bg-[#F3EFE6] rounded-t flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchWord}
                    onChange={(e) => setSearchWord(e.target.value)}
                    placeholder="Search words..."
                    aria-label="Search comparative words"
                    className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#9A3412]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1 bg-[#E5DEC9] p-1 rounded">
                  {(
                    [
                      { key: 'all', label: 'All Words' },
                      { key: 'both', label: 'Shared Words' },
                      { key: 'onlyA', label: 'Only in Doc A' },
                      { key: 'onlyB', label: 'Only in Doc B' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFilterPresence(tab.key)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        filterPresence === tab.key
                          ? 'bg-[#FBF9F5] text-[#1C1917] shadow-2xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-x border-b border-[#E5DEC9] bg-[#FBF9F5] rounded-b overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5DEC9] bg-[#F7F4EC] text-[11px] font-mono uppercase tracking-wider text-[#57534E]">
                      <th className="py-2.5 px-4">Word</th>
                      <th className="py-2.5 px-4 text-right">Doc A Count (%)</th>
                      <th className="py-2.5 px-4 text-right">Doc B Count (%)</th>
                      <th className="py-2.5 px-4 text-right">Found In</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE3] text-sm">
                    {filteredEntries.map((item) => (
                      <tr key={item.word} className="hover:bg-[#F3EFE6]/60 transition-colors">
                        <td className="py-2 px-4 font-serif text-base font-medium text-[#1C1917]">
                          {item.word}
                        </td>
                        <td className="py-2 px-4 text-right font-mono text-xs text-[#9A3412] tabular-nums">
                          {item.freqA} ({item.pctA.toFixed(2)}%)
                        </td>
                        <td className="py-2 px-4 text-right font-mono text-xs text-[#1E3A8A] tabular-nums">
                          {item.freqB} ({item.pctB.toFixed(2)}%)
                        </td>
                        <td className="py-2 px-4 text-right text-xs text-[#57534E]">
                          {item.presence === 'both'
                            ? 'Both Documents'
                            : item.presence === 'onlyA'
                            ? 'Document A Only'
                            : 'Document B Only'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
