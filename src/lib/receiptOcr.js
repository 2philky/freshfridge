let pdfModulePromise = null;

function getOpenAIKey() {
  return (import.meta.env.VITE_OPENAI_API_KEY || '').trim();
}

// ── Shared OpenAI helper ─────────────────────────────────────────────

export async function callOpenAI(messages, options = {}) {
  const apiKey = getOpenAIKey();
  if (!apiKey) throw new Error('No OpenAI API key configured. Add VITE_OPENAI_API_KEY to .env');

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages,
      max_tokens: options.maxTokens || 4096,
      temperature: options.temperature ?? 0,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(`OpenAI API error ${response.status}: ${errorBody}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

// ── Image helpers ────────────────────────────────────────────────────

async function fileToBase64(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function canvasToBase64(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(blob);
    }, 'image/jpeg', 0.92);
  });
}

function normalizeReceiptText(text) {
  return String(text || '')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ── AI Vision OCR ────────────────────────────────────────────────────

const RECEIPT_OCR_PROMPT = `Extract all text from this receipt image exactly as printed.
Return ONLY the raw text line by line — no commentary, no formatting, no markdown.
Preserve the original layout: one receipt line per output line.
Include item names, prices, quantities, store name, totals, dates, etc.
If text is unclear, give your best guess rather than skipping it.`;

async function recognizeWithAI(base64Image, mimeType, onProgress) {
  onProgress?.({ progress: 0.1, status: 'Sending image to AI vision...' });

  const text = await callOpenAI([
    {
      role: 'user',
      content: [
        { type: 'text', text: RECEIPT_OCR_PROMPT },
        {
          type: 'image_url',
          image_url: {
            url: `data:${mimeType};base64,${base64Image}`,
            detail: 'high',
          },
        },
      ],
    },
  ]);

  onProgress?.({ progress: 1, status: 'AI text extraction complete' });
  return normalizeReceiptText(text);
}

async function recognizeImageWithAI(file, onProgress) {
  const base64 = await fileToBase64(file);
  const mimeType = file.type || 'image/jpeg';
  return recognizeWithAI(base64, mimeType, onProgress);
}

// ── PDF handling ─────────────────────────────────────────────────────

function isPdfFile(file) {
  const name = String(file?.name || '').toLowerCase();
  return file?.type === 'application/pdf' || name.endsWith('.pdf');
}

function isTextFile(file) {
  return String(file?.type || '').startsWith('text/') || String(file?.name || '').toLowerCase().endsWith('.txt');
}

async function extractTextLayerFromPdfPage(page) {
  const textContent = await page.getTextContent();
  const text = textContent.items
    .map((item) => item.str || '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return normalizeReceiptText(text);
}

async function renderPdfPageToCanvas(page) {
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvasContext: context, viewport }).promise;
  return canvas;
}

async function recognizePdfWithAI(file, onProgress) {
  const { getDocument } = await (pdfModulePromise ||= import('pdfjs-dist/webpack.mjs'));
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const pageCount = Math.min(pdf.numPages, 3);
  const pageTexts = [];

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const textLayer = await extractTextLayerFromPdfPage(page);

    if (textLayer.length > 40) {
      onProgress?.({
        progress: pageNumber / pageCount,
        status: `Reading PDF text layer (${pageNumber}/${pageCount})`,
      });
      pageTexts.push(textLayer);
      continue;
    }

    const canvas = await renderPdfPageToCanvas(page);
    const base64 = await canvasToBase64(canvas);
    const pageText = await recognizeWithAI(base64, 'image/jpeg', (msg) => {
      onProgress?.({
        ...msg,
        progress: ((pageNumber - 1) + (msg.progress || 0)) / pageCount,
        status: `AI scanning PDF page ${pageNumber}/${pageCount}`,
      });
    });

    if (pageText) pageTexts.push(pageText);
  }

  return normalizeReceiptText(pageTexts.join('\n'));
}

// ── Public API ───────────────────────────────────────────────────────

export async function extractReceiptTextFromFile(file, onProgress) {
  if (!file) return '';

  if (isTextFile(file)) {
    return normalizeReceiptText(await file.text());
  }

  if (isPdfFile(file)) {
    return recognizePdfWithAI(file, onProgress);
  }

  return recognizeImageWithAI(file, onProgress);
}

export function getReceiptFileKind(file) {
  if (!file) return 'none';
  if (isPdfFile(file)) return 'pdf';
  if (isTextFile(file)) return 'text';
  if (String(file.type || '').startsWith('image/')) return 'image';
  return 'unsupported';
}
