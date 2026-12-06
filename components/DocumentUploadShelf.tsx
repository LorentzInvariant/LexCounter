'use client';

import React, { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  Image as ImageIcon,
  Trash2,
  Eye,
  AlertCircle,
  CheckCircle2,
  Loader2,
  BookOpen,
} from 'lucide-react';
import { ArchivalDocument } from '@/lib/sample-documents';

export type ProcessingStage =
  | 'idle'
  | 'reading'
  | 'extracting'
  | 'identifying'
  | 'calculating';

interface DocumentUploadShelfProps {
  documents: ArchivalDocument[];
  activeDocumentId: string;
  onSelectDocument: (id: string) => void;
  onAddDocuments: (docs: ArchivalDocument[]) => void;
  onRemoveDocument: (id: string) => void;
  onAnalyseDocument: (doc: ArchivalDocument) => Promise<void>;
  onLoadSpecimens: () => void;
  processingDocId: string | null;
  processingStage: ProcessingStage;
  uploadError: string | null;
  setUploadError: (err: string | null) => void;
}

const STAGE_LABELS: { key: ProcessingStage; number: string; label: string; detail: string }[] = [
  {
    key: 'reading',
    number: '01',
    label: 'Reading document',
    detail: 'Opening file & checking pages',
  },
  {
    key: 'extracting',
    number: '02',
    label: 'Extracting text',
    detail: 'Running OCR & handwriting recognition',
  },
  {
    key: 'identifying',
    number: '03',
    label: 'Identifying words',
    detail: 'Cleaning punctuation & finding words',
  },
  {
    key: 'calculating',
    number: '04',
    label: 'Calculating frequencies',
    detail: 'Counting & sorting words by frequency',
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Downscales very large images on the client so uploads are fast and never hit server size limits.
 */
async function compressImageIfNeeded(file: File): Promise<{ blob: Blob; base64: string; mime: string }> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64Raw = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

      // Only compress images larger than 2.5 MB
      if (file.size <= 2.5 * 1024 * 1024) {
        resolve({ blob: file, base64: base64Raw, mime: file.type || 'image/jpeg' });
        return;
      }

      const img = new window.Image();
      img.onload = () => {
        const maxDim = 2200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ blob: file, base64: base64Raw, mime: file.type || 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.86);
        const compressedBase64 = compressedDataUrl.split(',')[1] || base64Raw;
        canvas.toBlob(
          (b) => {
            resolve({
              blob: b || file,
              base64: compressedBase64,
              mime: 'image/jpeg',
            });
          },
          'image/jpeg',
          0.86
        );
      };
      img.onerror = () => {
        resolve({ blob: file, base64: base64Raw, mime: file.type || 'image/jpeg' });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function DocumentUploadShelf({
  documents,
  activeDocumentId,
  onSelectDocument,
  onAddDocuments,
  onRemoveDocument,
  onAnalyseDocument,
  onLoadSpecimens,
  processingDocId,
  processingStage,
  uploadError,
  setUploadError,
}: DocumentUploadShelfProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const activeDoc = documents.find((d) => d.id === activeDocumentId) || documents[0] || null;

  const validateAndPrepareFiles = async (fileList: FileList | File[], replaceTargetId?: string) => {
    setUploadError(null);
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const validDocs: ArchivalDocument[] = [];
    const errors: string[] = [];

    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const mime = file.type.toLowerCase();

      const isJpeg = mime === 'image/jpeg' || mime === 'image/jpg' || ext === 'jpg' || ext === 'jpeg';
      const isPng = mime === 'image/png' || ext === 'png';
      const isPdf = mime === 'application/pdf' || ext === 'pdf';

      if (!isJpeg && !isPng && !isPdf) {
        errors.push(
          `"${file.name}" is not a supported format. Please upload JPG, JPEG, PNG images, or PDF documents.`
        );
        continue;
      }

      if (file.size > 20 * 1024 * 1024) {
        errors.push(`"${file.name}" exceeds the 20 MB document size limit.`);
        continue;
      }

      let base64Data = '';
      let finalFile = file;
      let normalizedMime = isPdf ? 'application/pdf' : isPng ? 'image/png' : 'image/jpeg';

      if (isJpeg || isPng) {
        const compressed = await compressImageIfNeeded(file);
        base64Data = compressed.base64;
        normalizedMime = compressed.mime;
        finalFile = new File([compressed.blob], file.name, { type: normalizedMime });
      } else {
        base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            const base64 = result.includes(',') ? result.split(',')[1] : result;
            resolve(base64);
          };
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        });
      }

      const previewUrl = URL.createObjectURL(file);
      const fileType = isPdf ? 'PDF' : isPng ? 'PNG' : 'JPEG';

      validDocs.push({
        id: replaceTargetId || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        filename: file.name,
        fileType,
        mimeType: normalizedMime,
        fileSizeBytes: file.size,
        status: 'ready',
        previewUrl,
        base64Data,
        rawFile: finalFile,
        pageCount: 1,
        pages: [],
        extractedText: '',
        uncertainSegments: [],
        sourceDescription: 'Uploaded Document',
        createdAt: new Date().toISOString().slice(0, 10),
      });
    }

    if (errors.length > 0) {
      setUploadError(errors.join(' '));
    }

    if (validDocs.length > 0) {
      if (replaceTargetId) {
        onRemoveDocument(replaceTargetId);
      }
      onAddDocuments(validDocs);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await validateAndPrepareFiles(e.dataTransfer.files);
    }
  };

  const activeStageIndex = STAGE_LABELS.findIndex((s) => s.key === processingStage);

  return (
    <section id="upload-section" className="border-b border-[#E5DEC9] pb-8 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-medium text-[#1C1917] tracking-tight">
            Upload &amp; Analyse Document
          </h2>
          <p className="text-xs sm:text-sm text-[#57534E] mt-0.5">
            Upload a printed or handwritten document (JPG, PNG, or PDF) to extract text and count word frequencies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] border border-[#D6CEBE] rounded hover:bg-[#EBE5D8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse Files
          </button>
          <button
            type="button"
            onClick={onLoadSpecimens}
            className="px-3.5 py-2 text-xs font-medium text-[#78350F] bg-[#FBF9F5] border border-[#D6CEBE] rounded hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Load Sample Documents</span>
          </button>
        </div>
      </div>

      {/* Accessible File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
        aria-label="Upload document files"
        onChange={(e) => {
          if (e.target.files) {
            validateAndPrepareFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="sr-only"
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
        aria-label="Replace selected document file"
        onChange={(e) => {
          if (e.target.files && activeDoc) {
            validateAndPrepareFiles(e.target.files, activeDoc.id);
            e.target.value = '';
          }
        }}
        className="sr-only"
      />

      {/* Validation Error Banner */}
      {uploadError && (
        <div
          role="alert"
          className="mb-5 p-4 bg-[#FEF2F2] border border-[#FECACA] rounded text-sm text-[#991B1B] flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-xs font-mono underline hover:text-[#7F1D1D] shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 5 columns: Clickable Dropzone + Uploaded Files List */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded p-6 transition-colors flex flex-col items-center justify-center text-center min-h-[165px] cursor-pointer ${
              isDragging
                ? 'border-[#9A3412] bg-[#9A3412]/5'
                : 'border-[#C7BFA8] bg-[#F7F4EC] hover:border-[#9A3412]'
            }`}
          >
            <Upload className="w-6 h-6 text-[#78350F] mb-2" />
            <p className="text-sm font-medium text-[#1C1917] mb-1">
              Drag &amp; drop a file here, or{' '}
              <span className="text-[#9A3412] underline underline-offset-2 font-semibold">
                click to browse
              </span>
            </p>
            <p className="text-xs text-[#57534E] max-w-xs leading-relaxed">
              Supports printed text and handwriting in{' '}
              <span className="font-mono text-[#1C1917]">JPG, JPEG, PNG, and PDF</span>.
            </p>
          </div>

          {/* Document List */}
          <div className="border border-[#E5DEC9] bg-[#FBF9F5] rounded">
            <div className="px-4 py-2 border-b border-[#E5DEC9] bg-[#F3EFE6] flex items-center justify-between">
              <span className="text-xs font-medium text-[#57534E]">
                Your Documents ({documents.length})
              </span>
              <span className="text-xs text-[#78716C]">Click to view</span>
            </div>

            {documents.length === 0 ? (
              <div className="p-5 text-center text-xs text-[#78716C]">
                No documents uploaded yet. Select a file above or load sample documents.
              </div>
            ) : (
              <ul className="divide-y divide-[#E5DEC9] max-h-[220px] overflow-y-auto">
                {documents.map((doc) => {
                  const isSelected = doc.id === activeDoc?.id;
                  const isProcessing = processingDocId === doc.id;
                  return (
                    <li
                      key={doc.id}
                      className={`px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                        isSelected ? 'bg-[#F3EFE6]' : 'hover:bg-[#F7F4EC]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectDocument(doc.id)}
                        className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {doc.fileType === 'PDF' ? (
                          <FileText className="w-4 h-4 text-[#9A3412] shrink-0 mt-0.5" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#1C1917] truncate">
                            {doc.filename}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#57534E] font-mono mt-0.5">
                            <span>{doc.fileType}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatFileSize(doc.fileSizeBytes)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {isProcessing
                                ? 'Processing...'
                                : doc.status === 'analysed'
                                ? `Done (${doc.pageCount}p)`
                                : doc.status === 'error'
                                ? 'Error'
                                : 'Ready to Analyse'}
                            </span>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveDocument(doc.id)}
                        aria-label={`Remove ${doc.filename}`}
                        className="p-1.5 text-[#78716C] hover:text-[#DC2626] rounded transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Right 7 columns: Selected Document Preview & Analyse Button */}
        <div className="lg:col-span-7 border border-[#E5DEC9] bg-[#F7F4EC] rounded p-5 flex flex-col justify-between">
          {activeDoc ? (
            <>
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4 pb-3.5 border-b border-[#E5DEC9]">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#57534E] font-mono">
                      <span>SELECTED FILE</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeDoc.fileType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatFileSize(activeDoc.fileSizeBytes)}</span>
                    </div>
                    <h3 className="text-lg font-display font-medium text-[#1C1917] mt-0.5 truncate">
                      {activeDoc.filename}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPreviewModal(!showPreviewModal)}
                      className="px-3 py-1.5 text-xs font-medium text-[#1C1917] bg-[#FBF9F5] border border-[#D6CEBE] rounded hover:bg-[#EBE5D8] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{showPreviewModal ? 'Collapse Preview' : 'Expand Preview'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => replaceInputRef.current?.click()}
                      className="px-3 py-1.5 text-xs font-medium text-[#57534E] bg-[#FBF9F5] border border-[#D6CEBE] rounded hover:text-[#1C1917] hover:bg-[#EBE5D8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Replace File
                    </button>
                  </div>
                </div>

                {/* Document Preview Box */}
                <div className="my-4 bg-[#FBF9F5] border border-[#E5DEC9] rounded p-4">
                  {activeDoc.previewUrl && activeDoc.fileType !== 'PDF' ? (
                    <div className="flex flex-col items-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeDoc.previewUrl}
                        alt={`Preview of ${activeDoc.filename}`}
                        referrerPolicy="no-referrer"
                        className={`w-full object-contain rounded border border-[#E5DEC9] bg-[#F3EFE6] ${
                          showPreviewModal ? 'max-h-[400px]' : 'max-h-[175px]'
                        }`}
                      />
                    </div>
                  ) : activeDoc.previewUrl && activeDoc.fileType === 'PDF' ? (
                    <div className="flex flex-col items-center">
                      {showPreviewModal ? (
                        <iframe
                          src={activeDoc.previewUrl}
                          title={`PDF preview of ${activeDoc.filename}`}
                          className="w-full h-[350px] border border-[#E5DEC9] rounded"
                        />
                      ) : (
                        <div className="w-full py-5 px-4 text-center bg-[#F3EFE6]/60 rounded border border-[#E5DEC9]">
                          <FileText className="w-6 h-6 text-[#9A3412] mx-auto mb-1.5" />
                          <p className="text-sm font-medium text-[#1C1917]">
                            {activeDoc.filename} ({formatFileSize(activeDoc.fileSizeBytes)})
                          </p>
                          <p className="text-xs text-[#57534E] mt-1">
                            Click &ldquo;Analyse Document&rdquo; below to extract text and calculate word frequencies.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#78716C] border-b border-[#E5DEC9] pb-1">
                        <span>Document Preview</span>
                        <span>{activeDoc.sourceDescription || 'Sample Text'}</span>
                      </div>
                      <p
                        className={`text-sm text-[#292524] leading-relaxed whitespace-pre-wrap ${
                          showPreviewModal ? 'max-h-[340px] overflow-y-auto pr-2' : 'line-clamp-3'
                        } font-serif`}
                      >
                        {showPreviewModal
                          ? activeDoc.pages.join('\n\n')
                          : activeDoc.pages[0] ||
                            'Document ready. Click "Analyse Document" below to extract text and count words.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* 4-Stage Processing Indicator */}
                {processingDocId === activeDoc.id && (
                  <div
                    aria-live="polite"
                    className="mb-4 p-3.5 bg-[#FBF9F5] border border-[#D6CEBE] rounded"
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-medium text-[#9A3412] flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Processing Document...</span>
                      </span>
                      <span className="text-xs font-mono text-[#57534E]">
                        Step {activeStageIndex + 1} of 4
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      {STAGE_LABELS.map((stage, idx) => {
                        const isDone = idx < activeStageIndex;
                        const isCurrent = idx === activeStageIndex;
                        return (
                          <div
                            key={stage.key}
                            className={`p-2 rounded border text-left transition-colors ${
                              isCurrent
                                ? 'border-[#9A3412] bg-[#9A3412]/5 text-[#1C1917]'
                                : isDone
                                ? 'border-[#D6CEBE] bg-[#F3EFE6] text-[#1C1917]'
                                : 'border-[#E5DEC9] bg-[#FBF9F5] text-[#78716C]'
                            }`}
                          >
                            <div className="text-[11px] font-mono flex items-center justify-between">
                              <span>{stage.number}</span>
                              {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />}
                              {isCurrent && (
                                <Loader2 className="w-3.5 h-3.5 text-[#9A3412] animate-spin" />
                              )}
                            </div>
                            <p className="text-xs font-semibold mt-0.5">{stage.label}</p>
                            <p className="text-[11px] text-[#57534E] mt-0.5 leading-snug">
                              {stage.detail}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeDoc.status === 'error' && activeDoc.errorMessage && (
                  <div className="mb-4 p-3 bg-[#FEF2F2] border border-[#FECACA] rounded text-xs text-[#991B1B]">
                    <strong>Error:</strong> {activeDoc.errorMessage}
                  </div>
                )}
              </div>

              {/* Action Footer */}
              <div className="pt-3.5 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-[#57534E]">
                  {activeDoc.status === 'analysed' ? (
                    <span>
                      Status: <strong className="text-[#15803D]">Analysed</strong> ·{' '}
                      {activeDoc.pageCount} {activeDoc.pageCount === 1 ? 'page' : 'pages'}
                      {activeDoc.uncertainSegments.length > 0
                        ? ` · ${activeDoc.uncertainSegments.length} uncertain word(s) flagged`
                        : ''}
                    </span>
                  ) : (
                    <span>
                      Status: <strong className="text-[#9A3412]">Ready to Analyse</strong>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={processingDocId === activeDoc.id}
                  onClick={() => onAnalyseDocument(activeDoc)}
                  className="px-5 py-2.5 text-xs font-medium text-white bg-[#9A3412] hover:bg-[#7C2D12] disabled:opacity-50 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {processingDocId === activeDoc.id
                    ? 'Analysing Document...'
                    : activeDoc.status === 'analysed'
                    ? 'Analyse Document Again'
                    : 'Analyse Document'}
                </button>
              </div>
            </>
          ) : (
            <div className="py-10 text-center">
              <p className="text-base font-display text-[#1C1917]">No Document Selected</p>
              <p className="text-xs text-[#57534E] mt-1">
                Upload a JPG, PNG, or PDF file on the left to get started.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
