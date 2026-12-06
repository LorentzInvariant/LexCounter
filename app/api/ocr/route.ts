import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;

const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf',
]);

export async function POST(req: NextRequest) {
  try {
    let base64Data = '';
    let mimeType = '';
    let filename = 'Document';

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      if (file) {
        filename = file.name || 'Document';
        mimeType = file.type || '';
        if (!mimeType) {
          const ext = filename.split('.').pop()?.toLowerCase();
          if (ext === 'pdf') mimeType = 'application/pdf';
          else if (ext === 'png') mimeType = 'image/png';
          else if (ext === 'jpg' || ext === 'jpeg') mimeType = 'image/jpeg';
        }
        const arrayBuffer = await file.arrayBuffer();
        base64Data = Buffer.from(arrayBuffer).toString('base64');
      } else {
        base64Data = (formData.get('base64Data') as string) || '';
        mimeType = (formData.get('mimeType') as string) || '';
        filename = (formData.get('filename') as string) || 'Document';
      }
    } else {
      const body = await req.json();
      base64Data = body.base64Data || '';
      mimeType = body.mimeType || '';
      filename = body.filename || 'Document';
    }

    if (!base64Data || !mimeType) {
      return NextResponse.json(
        { error: 'Please select a valid document file (JPG, PNG, or PDF) to analyse.' },
        { status: 400 }
      );
    }

    const normalizedMime =
      mimeType.toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeType.toLowerCase();

    if (!SUPPORTED_MIME_TYPES.has(normalizedMime)) {
      return NextResponse.json(
        {
          error: `Unsupported file format (${mimeType}). Please upload a JPG, JPEG, PNG image, or PDF document.`,
        },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error:
            'API key is not configured on the server. Please check the Settings > Secrets panel.',
        },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = `You are an accurate OCR and handwriting recognition tool for Lexcount, a document word-frequency analyser.
Extract all readable text from the uploaded document accurately.

RULES:
1. Extract ALL readable text from every page of the document in reading order.
2. Preserve the original spelling, capitalization, hyphenation, and punctuation of every word.
3. Do NOT paraphrase, summarise, correct grammar, or rewrite any extracted text.
4. Do NOT calculate word frequencies or add commentary.
5. Support both printed text and cursive or print handwriting.
6. If a word is partially illegible or uncertain, do not guess silently — enclose your best reading in square brackets with a question mark, e.g., [word?], and list it in uncertainSegments. If completely unreadable, insert [illegible].
7. Return each page's text as an item in the "pages" array, preserving paragraph breaks with newline characters ("\\n\\n").`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: normalizedMime,
              data: base64Data,
            },
          },
          {
            text: `Extract all readable text verbatim from "${filename}". Preserve paragraph breaks and page divisions.`,
          },
        ],
      },
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pages: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description:
                'Extracted text for each page in sequential order, preserving paragraph breaks.',
            },
            pageCount: {
              type: Type.INTEGER,
              description: 'Total number of pages processed in the document.',
            },
            isHandwritten: {
              type: Type.BOOLEAN,
              description: 'True if the document contains handwritten text.',
            },
            uncertainSegments: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description:
                'List of uncertain or illegible words flagged during extraction (e.g. "[word?]" or "[illegible]").',
            },
          },
          required: ['pages', 'pageCount', 'isHandwritten', 'uncertainSegments'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed: {
      pages?: string[];
      pageCount?: number;
      isHandwritten?: boolean;
      uncertainSegments?: string[];
    } = {};

    try {
      parsed = JSON.parse(cleanedJson);
    } catch {
      parsed = {
        pages: [rawText],
        pageCount: 1,
        isHandwritten: false,
        uncertainSegments: [],
      };
    }

    const pages =
      Array.isArray(parsed.pages) && parsed.pages.length > 0
        ? parsed.pages.map((p) => String(p || ''))
        : [''];
    const pageCount =
      parsed.pageCount && parsed.pageCount > 0 ? parsed.pageCount : pages.length;
    const isHandwritten = Boolean(parsed.isHandwritten);
    const uncertainSegments = Array.isArray(parsed.uncertainSegments)
      ? parsed.uncertainSegments.map((s) => String(s))
      : [];

    const extractedText =
      pages.length > 1
        ? pages.map((p, idx) => `--- Page ${idx + 1} ---\n${p.trim()}`).join('\n\n')
        : `--- Page 1 ---\n${(pages[0] || '').trim()}`;

    return NextResponse.json({
      pages,
      pageCount,
      isHandwritten,
      uncertainSegments,
      extractedText,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Unexpected extraction error';
    console.error('OCR Extraction Error:', errMsg);
    return NextResponse.json(
      {
        error: `Could not extract text from document: ${errMsg}`,
      },
      { status: 500 }
    );
  }
}
