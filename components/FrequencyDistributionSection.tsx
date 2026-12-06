'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { LexicalAnalysisResult } from '@/lib/lexical-engine';

interface FrequencyDistributionSectionProps {
  analysis: LexicalAnalysisResult;
  defaultExpanded?: boolean;
}

export default function FrequencyDistributionSection({
  analysis,
  defaultExpanded = false,
}: FrequencyDistributionSectionProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const maxBucketWords = Math.max(
    1,
    ...analysis.distributionBuckets.map((b) => b.wordCount)
  );

  return (
    <section id="lexical-distribution" className="mb-4 border border-[#E5DEC9] bg-[#F7F4EC] rounded">
      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="flex-1 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <h2 className="text-base sm:text-lg font-display font-medium text-[#1C1917]">
              Frequency Distribution &amp; Vocabulary Stats
            </h2>
            <span className="text-xs font-mono text-[#57534E]">
              · {analysis.hapaxLegomenaCount} single-occurrence words ·{' '}
              {(analysis.typeTokenRatio * 100).toFixed(1)}% unique ratio
            </span>
          </div>
          <p className="text-xs text-[#57534E] mt-0.5">
            See how many words occur once, twice, or frequently across the document.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#FBF9F5] border border-[#D6CEBE] rounded hover:bg-[#EBE5D8] transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{isExpanded ? 'Hide Distribution' : 'View Distribution'}</span>
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="p-5 border-t border-[#E5DEC9] bg-[#FBF9F5]">
          {/* 4 Key Distribution Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#E5DEC9] bg-[#F7F4EC] rounded divide-y sm:divide-y-0 sm:divide-x divide-[#E5DEC9] mb-6">
            <div className="p-4">
              <p className="text-xs text-[#78716C]">Words Occurring Once</p>
              <p className="text-2xl font-display font-semibold text-[#1C1917] font-mono tabular-nums mt-1">
                {analysis.hapaxLegomenaCount.toLocaleString()}
              </p>
              <p className="text-xs text-[#57534E] mt-0.5">Appear only 1 time</p>
            </div>

            <div className="p-4">
              <p className="text-xs text-[#78716C]">Words Occurring Twice</p>
              <p className="text-2xl font-display font-semibold text-[#1C1917] font-mono tabular-nums mt-1">
                {analysis.disLegomenaCount.toLocaleString()}
              </p>
              <p className="text-xs text-[#57534E] mt-0.5">Appear 2 times</p>
            </div>

            <div className="p-4">
              <p className="text-xs text-[#78716C]">Single-Use Vocabulary %</p>
              <p className="text-2xl font-display font-semibold text-[#9A3412] font-mono tabular-nums mt-1">
                {analysis.hapaxPercentageOfVocabulary.toFixed(1)}%
              </p>
              <p className="text-xs text-[#57534E] mt-0.5">
                Share of vocabulary used once
              </p>
            </div>

            <div className="p-4">
              <p className="text-xs text-[#78716C]">Unique-to-Total Word Ratio</p>
              <p className="text-2xl font-display font-semibold text-[#1E3A8A] font-mono tabular-nums mt-1">
                {(analysis.typeTokenRatio * 100).toFixed(1)}%
              </p>
              <p className="text-xs text-[#57534E] font-mono tabular-nums mt-0.5">
                {analysis.uniqueWords} unique / {analysis.totalWords} total
              </p>
            </div>
          </div>

          {/* Frequency Tier Breakdown */}
          <div className="border border-[#E5DEC9] bg-[#FBF9F5] rounded overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#E5DEC9] bg-[#F3EFE6] flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-[#1C1917]">
                Word Occurrence Breakdown
              </h3>
              <span className="text-xs font-mono text-[#78716C]">
                {analysis.displayedUniqueWords} unique words analysed
              </span>
            </div>

            <div className="divide-y divide-[#EFECE3]">
              {analysis.distributionBuckets.map((bucket) => {
                const barWidth = Math.max(
                  bucket.wordCount > 0 ? 3 : 0,
                  Math.round((bucket.wordCount / maxBucketWords) * 100)
                );
                return (
                  <div
                    key={bucket.label}
                    className="p-3.5 sm:px-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                  >
                    <div className="lg:col-span-3">
                      <p className="text-sm font-medium text-[#1C1917]">
                        {String(bucket.occurrences)} {bucket.occurrences === 1 ? 'time' : 'times'}
                      </p>
                      <p className="text-xs font-mono text-[#78716C] tabular-nums">
                        {bucket.wordCount} {bucket.wordCount === 1 ? 'word' : 'words'}
                      </p>
                    </div>

                    <div className="lg:col-span-5 flex items-center gap-3">
                      <div className="flex-1 h-4 bg-[#EFECE3] rounded-xs overflow-hidden">
                        <div
                          style={{ width: `${barWidth}%` }}
                          className="h-full bg-[#1E3A8A]/80 transition-all duration-200"
                        />
                      </div>
                      <span className="w-14 text-right text-xs font-mono text-[#1C1917] tabular-nums">
                        {bucket.percentageOfVocabulary.toFixed(1)}%
                      </span>
                    </div>

                    <div className="lg:col-span-4 text-xs text-[#57534E] font-serif">
                      {bucket.examples.length > 0 ? (
                        <span>
                          <strong className="font-sans font-medium text-[#78716C] text-[11px] mr-1.5">
                            Examples:
                          </strong>
                          {bucket.examples.join(', ')}
                        </span>
                      ) : (
                        <span className="text-[#A8A29E] italic">None</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
