import * as pdfjsLib from 'pdfjs-dist';
import { PDFOutlineItem } from '../types/drive';

// Setup worker source. Use matching version from unpkg or cdnjs to ensure smooth browser execution.
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
}

export interface ExtractedPageText {
  pageNumber: number;
  text: string;
}

export interface DocumentSearchOccurrence {
  pageNumber: number;
  snippet: string;
  matchIndex: number;
}

// In-memory cache for page text and thumbnail data URLs
const textIndexCache = new Map<string, ExtractedPageText[]>();
const thumbnailCache = new Map<string, string>();

export async function loadPDFDocument(data: ArrayBuffer): Promise<pdfjsLib.PDFDocumentProxy> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(data),
    cMapUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/cmaps/`,
    cMapPacked: true,
  });
  return await loadingTask.promise;
}

export async function renderPage(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale: number = 1.3
): Promise<void> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });

  const pixelRatio = window.devicePixelRatio || 1;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  canvas.width = Math.floor(viewport.width * pixelRatio);
  canvas.height = Math.floor(viewport.height * pixelRatio);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;

  ctx.save();
  ctx.scale(pixelRatio, pixelRatio);

  const renderContext = {
    canvasContext: ctx,
    viewport: viewport,
    canvas: canvas,
  };

  await page.render(renderContext).promise;
  ctx.restore();
}

export async function getCoverThumbnail(
  fileId: string,
  pdfDoc: pdfjsLib.PDFDocumentProxy
): Promise<string> {
  if (thumbnailCache.has(fileId)) {
    return thumbnailCache.get(fileId)!;
  }

  try {
    const page = await pdfDoc.getPage(1);
    const viewport = page.getViewport({ scale: 0.4 });
    const offscreen = document.createElement('canvas');
    offscreen.width = viewport.width;
    offscreen.height = viewport.height;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return '';

    await page.render({
      canvasContext: ctx,
      viewport: viewport,
      canvas: offscreen,
    }).promise;

    const dataUrl = offscreen.toDataURL('image/jpeg', 0.85);
    thumbnailCache.set(fileId, dataUrl);
    return dataUrl;
  } catch (err) {
    console.warn('Could not generate cover thumbnail:', err);
    return '';
  }
}

export async function indexDocumentText(
  fileId: string,
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  maxPages: number = 100,
  onProgress?: (current: number, total: number) => void
): Promise<ExtractedPageText[]> {
  if (textIndexCache.has(fileId)) {
    return textIndexCache.get(fileId)!;
  }

  const totalPages = Math.min(pdfDoc.numPages, maxPages);
  const pages: ExtractedPageText[] = [];

  for (let i = 1; i <= totalPages; i++) {
    try {
      const page = await pdfDoc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items
        .map((item: any) => ('str' in item ? item.str : ''))
        .join(' ');
      pages.push({ pageNumber: i, text });
      if (onProgress) onProgress(i, totalPages);
    } catch (err) {
      console.warn(`Error reading page ${i}:`, err);
    }
  }

  textIndexCache.set(fileId, pages);
  return pages;
}

export function searchDocumentPages(
  pages: ExtractedPageText[],
  query: string
): DocumentSearchOccurrence[] {
  if (!query || query.trim().length === 0) return [];
  const cleanQ = query.trim().toLowerCase();
  const results: DocumentSearchOccurrence[] = [];

  for (const page of pages) {
    const lowerText = page.text.toLowerCase();
    let index = lowerText.indexOf(cleanQ);

    while (index !== -1 && results.length < 50) {
      const start = Math.max(0, index - 45);
      const end = Math.min(page.text.length, index + cleanQ.length + 55);
      const rawSnippet = page.text.substring(start, end).replace(/\s+/g, ' ');
      const prefix = start > 0 ? '...' : '';
      const suffix = end < page.text.length ? '...' : '';

      results.push({
        pageNumber: page.pageNumber,
        snippet: `${prefix}${rawSnippet}${suffix}`,
        matchIndex: index,
      });

      // search for next occurrence in this page
      index = lowerText.indexOf(cleanQ, index + cleanQ.length + 10);
    }
  }

  return results;
}

export async function extractPDFOutline(
  pdfDoc: pdfjsLib.PDFDocumentProxy
): Promise<PDFOutlineItem[]> {
  try {
    const outline = await pdfDoc.getOutline();
    if (!outline || outline.length === 0) return [];

    const mapOutline = async (items: any[]): Promise<PDFOutlineItem[]> => {
      const mapped: PDFOutlineItem[] = [];
      for (const item of items) {
        let pageNumber = 1;
        if (item.dest) {
          try {
            let dest = item.dest;
            if (typeof dest === 'string') {
              dest = await pdfDoc.getDestination(dest);
            }
            if (Array.isArray(dest) && dest[0]) {
              const pageIndex = await pdfDoc.getPageIndex(dest[0]);
              pageNumber = pageIndex + 1;
            }
          } catch {
            pageNumber = 1;
          }
        }

        const children = item.items && item.items.length > 0 ? await mapOutline(item.items) : undefined;
        mapped.push({
          title: item.title,
          pageNumber,
          children,
        });
      }
      return mapped;
    };

    return await mapOutline(outline);
  } catch (err) {
    console.warn('Could not extract PDF outline:', err);
    return [];
  }
}
