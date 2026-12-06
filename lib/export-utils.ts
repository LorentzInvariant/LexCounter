import { jsPDF } from 'jspdf';
import { LexicalAnalysisResult, LexicalOptions, generateFrequencyCsv } from './lexical-engine';
import { ArchivalDocument } from './sample-documents';

export function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFrequencyTableCsv(
  analysis: LexicalAnalysisResult,
  doc: ArchivalDocument
) {
  const csv = generateFrequencyCsv(analysis, doc.filename);
  const baseName = doc.filename.replace(/\.[^/.]+$/, '');
  downloadTextFile(csv, `${baseName}_lexcount_frequencies.csv`, 'text/csv');
}

export function exportExtractedTextTxt(doc: ArchivalDocument) {
  const baseName = doc.filename.replace(/\.[^/.]+$/, '');
  const header = [
    `LEXCOUNT DIPLOMATIC TRANSCRIPTION`,
    `Source Document: ${doc.filename}`,
    `Format: ${doc.fileType} (${doc.pageCount} ${doc.pageCount === 1 ? 'page' : 'pages'})`,
    `Uncertain Flags: ${doc.uncertainSegments.length}`,
    `================================================================`,
    '',
  ].join('\n');

  downloadTextFile(header + doc.extractedText, `${baseName}_extracted_text.txt`, 'text/plain');
}

export function formatFrequencyTableClipboard(
  analysis: LexicalAnalysisResult,
  limit: number | 'all'
): string {
  const rows = limit === 'all' ? analysis.entries : analysis.entries.slice(0, limit);
  const header = ['Rank', 'Word', 'Frequency', 'Percentage (%)'].join('\t');
  const lines = rows.map(
    (r) => `${r.rank}\t${r.word}\t${r.frequency}\t${r.percentageOfTotal.toFixed(2)}%`
  );
  return [header, ...lines].join('\n');
}

export function exportCompleteReportPdf(
  doc: ArchivalDocument,
  analysis: LexicalAnalysisResult,
  options: LexicalOptions,
  displayLimit: number | 'all'
) {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 48;
  let y = margin;

  // Header
  pdf.setFont('times', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor(28, 25, 23);
  pdf.text('LEXCOUNT — Lexical & Concordance Report', margin, y);
  y += 18;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(115, 115, 115);
  pdf.text(
    `Document: ${doc.filename}  |  Pages: ${doc.pageCount}  |  Stop Words: ${
      options.includeStopWords ? 'Included' : 'Excluded'
    }  |  Case: ${options.caseSensitive ? 'Sensitive' : 'Insensitive'}`,
    margin,
    y
  );
  y += 14;

  pdf.setDrawColor(214, 206, 190);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 20;

  // Summary Statistics Grid
  pdf.setFont('times', 'bold');
  pdf.setFontSize(12);
  pdf.setTextColor(28, 25, 23);
  pdf.text('1. Corpus Summary & Vocabulary Distribution', margin, y);
  y += 16;

  pdf.setFont('courier', 'normal');
  pdf.setFontSize(9.5);
  const statsLines = [
    `Total Words (Tokens):        ${analysis.totalWords.toLocaleString()}`,
    `Unique Vocabulary (Types):   ${analysis.uniqueWords.toLocaleString()}`,
    `Type-Token Ratio (TTR):      ${(analysis.typeTokenRatio * 100).toFixed(1)}%`,
    `Excluded Stop-Word Tokens:   ${analysis.excludedStopWordsCount.toLocaleString()}`,
    `Most Frequent Word:          ${
      analysis.mostFrequentWord
        ? `"${analysis.mostFrequentWord.word}" (${analysis.mostFrequentWord.frequency} occurrences)`
        : 'N/A'
    }`,
    `Hapax Legomena (1x words):   ${analysis.hapaxLegomenaCount} (${analysis.hapaxPercentageOfVocabulary.toFixed(1)}% of active vocabulary)`,
    `Dis Legomena (2x words):     ${analysis.disLegomenaCount}`,
  ];

  for (const line of statsLines) {
    pdf.text(line, margin, y);
    y += 13;
  }

  y += 12;
  pdf.line(margin, y, pageWidth - margin, y);
  y += 20;

  // Word Frequency Table
  pdf.setFont('times', 'bold');
  pdf.setFontSize(12);
  pdf.text('2. Ranked Word-Frequency Concordance', margin, y);
  y += 16;

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9);
  pdf.text('RANK', margin, y);
  pdf.text('WORD', margin + 55, y);
  pdf.text('FREQUENCY', margin + 240, y);
  pdf.text('% OF CORPUS', margin + 330, y);
  y += 8;
  pdf.line(margin, y, pageWidth - margin, y);
  y += 14;

  pdf.setFont('courier', 'normal');
  const entriesToRender =
    displayLimit === 'all' ? analysis.entries : analysis.entries.slice(0, displayLimit);

  for (const entry of entriesToRender) {
    if (y > pageHeight - 60) {
      pdf.addPage();
      y = margin;
    }
    pdf.text(String(entry.rank), margin, y);
    pdf.text(entry.word.slice(0, 28), margin + 55, y);
    pdf.text(String(entry.frequency), margin + 240, y);
    pdf.text(`${entry.percentageOfTotal.toFixed(2)}%`, margin + 330, y);
    y += 13;
  }

  y += 16;
  if (y > pageHeight - 120) {
    pdf.addPage();
    y = margin;
  }

  pdf.line(margin, y, pageWidth - margin, y);
  y += 20;

  // Extracted Text Excerpt
  pdf.setFont('times', 'bold');
  pdf.setFontSize(12);
  pdf.text('3. Verbatim Extracted Transcription', margin, y);
  y += 16;

  pdf.setFont('times', 'normal');
  pdf.setFontSize(10);
  const splitText = pdf.splitTextToSize(doc.extractedText || '', pageWidth - margin * 2);

  for (const textLine of splitText) {
    if (y > pageHeight - 50) {
      pdf.addPage();
      y = margin;
    }
    pdf.text(textLine, margin, y);
    y += 13;
  }

  const baseName = doc.filename.replace(/\.[^/.]+$/, '');
  pdf.save(`${baseName}_lexcount_report.pdf`);
}
