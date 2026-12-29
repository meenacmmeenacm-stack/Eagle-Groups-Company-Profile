import * as pdfjsLib from 'pdfjs-dist/build/pdf.min.mjs';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export { pdfjsLib };

/**
 * Reads a PDF File/Blob and returns:
 * - pageCount: exact number of pages in the document
 * - thumbnailBlob: compressed JPEG cover image rendered from page 1
 */
export async function inspectPdfFile(file, { maxWidth = 960, quality = 0.84 } = {}) {
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;

  try {
    const pageCount = pdf.numPages || 0;
    const page = await pdf.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.min(2, maxWidth / baseViewport.width);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: context, viewport }).promise;

    const thumbnailBlob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('Failed to encode cover thumbnail.'))),
        'image/jpeg',
        quality
      );
    });
    return { pageCount, thumbnailBlob };
  } finally {
    if (typeof pdf?.cleanup === 'function') {
      await Promise.resolve(pdf.cleanup()).catch(() => {});
    }
    if (typeof loadingTask?.destroy === 'function') {
      await Promise.resolve(loadingTask.destroy()).catch(() => {});
    }
  }
}

/**
 * Backwards-compatible wrapper returning only the cover thumbnail Blob.
 */
export async function generatePdfFirstPageThumbnail(file, options) {
  const { thumbnailBlob } = await inspectPdfFile(file, options);
  return thumbnailBlob;
}
