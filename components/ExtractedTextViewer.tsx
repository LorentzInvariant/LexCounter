'use client';

import React, { useState, useMemo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Search,
  Copy,
  Check,
  Columns2,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { ArchivalDocument } from '@/lib/sample-documents';

interface ExtractedTextViewerProps {
  document: ArchivalDocument;
  defaultExpanded?: boolean;
}

export default function ExtractedTextViewer({
  document,
  defaultExpanded = false,
}: ExtractedTextViewerProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [searchQuery, setSearchQuery] = useState('');
  const [sideBySideMode, setSideBySideMode] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const handleCopyFullText = async () => {
    try {
      await navigator.clipboard.writeText(document.extractedText || '');
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // Fallback copy
    }
  };

  const matchCount = useMemo(() => {
    const query = searchQuery.trim();
    if (!query || !document.extractedText) return 0;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    const matches = document.extractedText.match(regex);
    return matches ? matches.length : 0;
  }, [searchQuery, document.extractedText]);

  const renderHighlightedParagraph = (paragraphText: string, pIndex: number) => {
    const query = searchQuery.trim();
    if (!query) {
      const parts = paragraphText.split(/(\[[^\]]*\?[^\]]*\]|\[illegible\])/gi);
      return (
        <p key={pIndex} className="mb-4 last:mb-0 leading-relaxed text-[#1C1917] font-serif text-base">
          {parts.map((part, idx) =>
            /^\[.*\]$/.test(part) ? (
              <mark
                key={idx}
                title="Uncertain word flagged during OCR"
                className="bg-[#FEF3C7] text-[#92400E] px-1 py-0.5 rounded font-mono text-xs"
              >
                {part}
              </mark>
            ) : (
              <React.Fragment key={idx}>{part}</React.Fragment>
            )
          )}
        </p>
      );
    }

    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const segments = paragraphText.split(regex);

    return (
      <p key={pIndex} className="mb-4 last:mb-0 leading-relaxed text-[#1C1917] font-serif text-base">
        {segments.map((seg, idx) =>
          seg.toLowerCase() === query.toLowerCase() ? (
            <mark
              key={idx}
              className="bg-[#9A3412] text-white px-1 py-0.5 rounded-xs font-medium"
            >
              {seg}
            </mark>
          ) : (
            <React.Fragment key={idx}>{seg}</React.Fragment>
          )
        )}
      </p>
    );
  };

  return (
    <section id="extracted-text" className="mb-4 border border-[#E5DEC9] bg-[#F7F4EC] rounded">
      {/* Collapsible Header Bar */}
      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="flex items-center justify-between sm:justify-start gap-3 text-left cursor-pointer flex-1"
        >
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-display font-medium text-[#1C1917]">
                Extracted Text
              </h2>
              <span className="text-xs font-mono text-[#57534E]">
                · {document.pageCount} {document.pageCount === 1 ? 'page' : 'pages'}
                {document.uncertainSegments.length > 0
                  ? ` · ${document.uncertainSegments.length} uncertain word(s)`
                  : ''}
              </span>
            </div>
            <p className="text-xs text-[#57534E] mt-0.5">
              Read, search, copy, or compare the extracted text alongside the original document.
            </p>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {isExpanded && (
            <>
              <button
                type="button"
                onClick={() => setSideBySideMode(!sideBySideMode)}
                className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  sideBySideMode
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-[#FBF9F5] text-[#1C1917] border-[#D6CEBE] hover:bg-[#EBE5D8]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>
                  {sideBySideMode ? 'Single View' : 'Compare with Original'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyFullText}
                className="px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#FBF9F5] border border-[#D6CEBE] rounded hover:bg-[#EBE5D8] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedText ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#57534E]" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            className="px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#FBF9F5] border border-[#D6CEBE] rounded hover:bg-[#EBE5D8] transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isExpanded ? 'Hide Extracted Text' : 'View Extracted Text'}</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-[#E5DEC9] bg-[#FBF9F5]">
          {/* Toolbar: Search within extracted text */}
          <div className="p-3.5 border-b border-[#E5DEC9] bg-[#F3EFE6] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search inside extracted text..."
                aria-label="Search within extracted text"
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#9A3412]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#57534E]">
              {searchQuery.trim() && (
                <span className="font-mono text-[#9A3412] font-medium">
                  {matchCount} {matchCount === 1 ? 'match' : 'matches'} found
                </span>
              )}

              {document.uncertainSegments.length > 0 && (
                <div className="flex items-center gap-1.5 text-[#92400E]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Uncertain words flagged:{' '}
                    <span className="font-mono">{document.uncertainSegments.join(', ')}</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Content Container */}
          <div
            className={`grid grid-cols-1 ${
              sideBySideMode ? 'lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E5DEC9]' : ''
            }`}
          >
            {sideBySideMode && (
              <div className="p-5 bg-[#F7F4EC]">
                <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#E5DEC9]">
                  <span className="text-xs font-medium text-[#57534E]">
                    Original Document ({document.filename})
                  </span>
                  <span className="text-xs font-mono text-[#78716C]">{document.fileType}</span>
                </div>

                {document.previewUrl && document.fileType !== 'PDF' ? (
                  <div className="flex flex-col items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={document.previewUrl}
                      alt={`Original preview for ${document.filename}`}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[500px] object-contain rounded border border-[#E5DEC9] bg-[#FBF9F5]"
                    />
                  </div>
                ) : document.previewUrl && document.fileType === 'PDF' ? (
                  <iframe
                    src={document.previewUrl}
                    title={`Original PDF preview for ${document.filename}`}
                    className="w-full h-[480px] border border-[#E5DEC9] rounded bg-white"
                  />
                ) : (
                  <div className="p-4 border border-[#D6CEBE] bg-[#FBF9F5] rounded space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#78350F]">
                      <FileText className="w-4 h-4" />
                      <span>Sample Document Text</span>
                    </div>
                    <p className="text-sm text-[#292524] leading-relaxed whitespace-pre-wrap font-serif">
                      {document.pages.join('\n\n')}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="p-5 sm:p-6 max-h-[540px] overflow-y-auto">
              {document.pages && document.pages.length > 0 ? (
                <div className="space-y-6 max-w-prose">
                  {document.pages.map((pageContent, pageIdx) => {
                    const paragraphs = pageContent
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean);

                    return (
                      <div key={pageIdx} className="space-y-3">
                        <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-1">
                          <span className="text-xs font-mono text-[#78716C]">
                            Page {pageIdx + 1} of {document.pageCount}
                          </span>
                        </div>

                        <div>
                          {paragraphs.length > 0 ? (
                            paragraphs.map((para, pIdx) =>
                              renderHighlightedParagraph(para, pIdx)
                            )
                          ) : (
                            <p className="text-xs text-[#78716C] italic">
                              [No readable text detected on this page]
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[#78716C] italic">
                  No extracted text yet. Click &ldquo;Analyse Document&rdquo; above to extract text from this file.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
