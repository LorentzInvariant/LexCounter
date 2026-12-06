'use client';

import React, { useState, useMemo } from 'react';
import { ARCHIVAL_SPECIMENS, ArchivalDocument } from '@/lib/sample-documents';
import {
  LexicalOptions,
  analyzeTextFrequency,
} from '@/lib/lexical-engine';
import {
  exportFrequencyTableCsv,
  exportExtractedTextTxt,
  exportCompleteReportPdf,
  formatFrequencyTableClipboard,
} from '@/lib/export-utils';
import DocumentUploadShelf, { ProcessingStage } from '@/components/DocumentUploadShelf';
import ConcordanceWorkspace from '@/components/ConcordanceWorkspace';
import FrequencyDistributionSection from '@/components/FrequencyDistributionSection';
import ExtractedTextViewer from '@/components/ExtractedTextViewer';
import DocumentComparisonSection from '@/components/DocumentComparisonSection';

export default function LexcountPage() {
  const [documents, setDocuments] = useState<ArchivalDocument[]>(ARCHIVAL_SPECIMENS);
  const [activeDocumentId, setActiveDocumentId] = useState<string>(
    ARCHIVAL_SPECIMENS[0].id
  );
  const [processingDocId, setProcessingDocId] = useState<string | null>(null);
  const [processingStage, setProcessingStage] = useState<ProcessingStage>('idle');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [lexicalOptions, setLexicalOptions] = useState<LexicalOptions>({
    caseSensitive: false,
    includeStopWords: false,
    includeNumbers: false,
    hyphenStrategy: 'preserve',
  });

  const [displayLimit, setDisplayLimit] = useState<10 | 25 | 50 | 100 | 'all'>(25);
  const [copiedTable, setCopiedTable] = useState(false);

  const activeDocument = useMemo(() => {
    return (
      documents.find((d) => d.id === activeDocumentId) ||
      documents[0] ||
      ARCHIVAL_SPECIMENS[0]
    );
  }, [documents, activeDocumentId]);

  const activeAnalysis = useMemo(() => {
    return analyzeTextFrequency(activeDocument?.extractedText || '', lexicalOptions);
  }, [activeDocument, lexicalOptions]);

  const handleAddDocuments = (newDocs: ArchivalDocument[]) => {
    setDocuments((prev) => [...newDocs, ...prev]);
    if (newDocs.length > 0) {
      setActiveDocumentId(newDocs[0].id);
    }
  };

  const handleRemoveDocument = (id: string) => {
    setDocuments((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      if (activeDocumentId === id && remaining.length > 0) {
        setActiveDocumentId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleRestoreSpecimens = () => {
    setDocuments((prev) => {
      const existingIds = new Set(prev.map((d) => d.id));
      const missing = ARCHIVAL_SPECIMENS.filter((s) => !existingIds.has(s.id));
      return [...prev, ...missing];
    });
    setActiveDocumentId(ARCHIVAL_SPECIMENS[0].id);
  };

  const handleAnalyseDocument = async (doc: ArchivalDocument) => {
    setUploadError(null);
    setProcessingDocId(doc.id);

    try {
      // Stage 1: Reading document
      setProcessingStage('reading');
      await new Promise((r) => setTimeout(r, 200));

      // Stage 2: Extracting text via Gemini OCR API
      setProcessingStage('extracting');

      let updatedPages = doc.pages;
      let updatedPageCount = doc.pageCount;
      let updatedIsHandwritten = doc.isHandwritten;
      let updatedUncertain = doc.uncertainSegments;
      let updatedExtractedText = doc.extractedText;

      if (doc.rawFile || doc.base64Data) {
        let res: Response;

        if (doc.rawFile) {
          const formData = new FormData();
          formData.append('file', doc.rawFile);
          res = await fetch('/api/ocr', {
            method: 'POST',
            body: formData,
          });
        } else {
          res = await fetch('/api/ocr', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              base64Data: doc.base64Data,
              mimeType: doc.mimeType,
              filename: doc.filename,
            }),
          });
        }

        const rawResponseText = await res.text();
        let data: {
          error?: string;
          pages?: string[];
          pageCount?: number;
          isHandwritten?: boolean;
          uncertainSegments?: string[];
          extractedText?: string;
        } = {};

        try {
          data = JSON.parse(rawResponseText);
        } catch {
          throw new Error(
            res.status === 413
              ? 'The uploaded file is too large for the server. Please try a smaller image or PDF.'
              : `Server returned an unexpected response (HTTP ${res.status}). Please try again.`
          );
        }

        if (!res.ok) {
          throw new Error(data.error || 'Could not extract text from the document.');
        }

        updatedPages = data.pages || [''];
        updatedPageCount = data.pageCount || 1;
        updatedIsHandwritten = Boolean(data.isHandwritten);
        updatedUncertain = data.uncertainSegments || [];
        updatedExtractedText = data.extractedText || '';
      } else {
        await new Promise((r) => setTimeout(r, 300));
      }

      // Stage 3: Identifying words
      setProcessingStage('identifying');
      await new Promise((r) => setTimeout(r, 200));

      // Stage 4: Calculating frequencies
      setProcessingStage('calculating');
      await new Promise((r) => setTimeout(r, 200));

      setDocuments((prev) =>
        prev.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                status: 'analysed',
                errorMessage: undefined,
                pages: updatedPages,
                pageCount: updatedPageCount,
                isHandwritten: updatedIsHandwritten,
                uncertainSegments: updatedUncertain,
                extractedText: updatedExtractedText,
              }
            : item
        )
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred during analysis.';
      setDocuments((prev) =>
        prev.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                status: 'error',
                errorMessage: msg,
              }
            : item
        )
      );
    } finally {
      setProcessingDocId(null);
      setProcessingStage('idle');
    }
  };

  const handleCopyFrequencyTable = async () => {
    const tsv = formatFrequencyTableClipboard(activeAnalysis, displayLimit);
    try {
      await navigator.clipboard.writeText(tsv);
      setCopiedTable(true);
      setTimeout(() => setCopiedTable(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {/* Simple Top Header */}
      <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-xs border-b border-[#E5DEC9] px-6 lg:px-12 py-3.5 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="text-xl font-display font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
        >
          Lexcount
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]">
          <a
            href="#upload-section"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Upload
          </a>
          <a
            href="#results-section"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Word Frequencies
          </a>
          <a
            href="#extracted-text"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Extracted Text
          </a>
          <a
            href="#lexical-distribution"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Distribution
          </a>
          <a
            href="#document-comparison"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Compare
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <a
            href="#upload-section"
            className="px-4 py-2 text-xs font-medium text-white bg-[#1C1917] hover:bg-[#292524] rounded transition-colors whitespace-nowrap shrink-0"
          >
            Upload Document
          </a>
        </div>
      </header>

      {/* Main Workspace */}
      <main id="top" className="flex-1 max-w-[1280px] w-full mx-auto px-6 lg:px-12 pt-8 pb-16">
        {/* Clean, Brief Intro Header */}
        <div className="border-b border-[#E5DEC9] pb-6 mb-8">
          <h1 className="text-2xl sm:text-3xl font-display font-medium text-[#1C1917] tracking-tight">
            Document Word-Frequency Analyser
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-1.5 max-w-2xl">
            Upload an image or PDF of printed or handwritten text to extract its words and rank them by how often they appear.
          </p>
        </div>

        {/* 1. Direct Document Upload & Analyse Area */}
        <DocumentUploadShelf
          documents={documents}
          activeDocumentId={activeDocument.id}
          onSelectDocument={setActiveDocumentId}
          onAddDocuments={handleAddDocuments}
          onRemoveDocument={handleRemoveDocument}
          onAnalyseDocument={handleAnalyseDocument}
          onLoadSpecimens={handleRestoreSpecimens}
          processingDocId={processingDocId}
          processingStage={processingStage}
          uploadError={uploadError}
          setUploadError={setUploadError}
        />

        {/* 2. Word-Frequency Results Table */}
        <ConcordanceWorkspace
          document={activeDocument}
          analysis={activeAnalysis}
          options={lexicalOptions}
          onChangeOptions={setLexicalOptions}
          displayLimit={displayLimit}
          onChangeDisplayLimit={setDisplayLimit}
          onExportCsv={() => exportFrequencyTableCsv(activeAnalysis, activeDocument)}
          onExportTxt={() => exportExtractedTextTxt(activeDocument)}
          onExportPdf={() =>
            exportCompleteReportPdf(
              activeDocument,
              activeAnalysis,
              lexicalOptions,
              displayLimit
            )
          }
          onCopyTable={handleCopyFrequencyTable}
          copiedTable={copiedTable}
        />

        {/* 3. Additional Collapsible Sections (Hidden by Default) */}
        <div className="mt-10 pt-8 border-t border-[#E5DEC9]">
          <h3 className="text-xs font-mono uppercase tracking-wider text-[#78716C] mb-4">
            Additional Details &amp; Tools (Click to Expand)
          </h3>

          <ExtractedTextViewer document={activeDocument} defaultExpanded={false} />
          <FrequencyDistributionSection analysis={activeAnalysis} defaultExpanded={false} />
          <DocumentComparisonSection
            documents={documents}
            options={lexicalOptions}
            defaultExpanded={false}
          />
        </div>
      </main>

      {/* Simple Footer */}
      <footer className="border-t border-[#E5DEC9] bg-[#F3EFE6] px-6 lg:px-12 py-6 text-xs text-[#57534E]">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-[#1C1917]">Lexcount</span>
            <span aria-hidden="true">·</span>
            <span>Document Word-Frequency Analyser</span>
          </div>
          <div className="font-mono text-[#78716C]">
            Supports JPG, JPEG, PNG &amp; PDF (Printed &amp; Handwritten)
          </div>
        </div>
      </footer>
    </div>
  );
}
