import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

/**
 * Turns the first pages of a PDF into JPEG images. Scanned result certificates are
 * photos inside a PDF, so the vision model reads them best as images.
 */
export async function pdfToImages(file: File, maxPages = 4): Promise<{ mediaType: string; data: string }[]> {
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  const pdf = await task.promise
  const out: { mediaType: string; data: string }[] = []
  for (let n = 1; n <= Math.min(pdf.numPages, maxPages); n++) {
    const page = await pdf.getPage(n)
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: Math.min(2, 1400 / Math.max(base.width, base.height)) })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    await page.render({ canvas, viewport }).promise
    out.push({ mediaType: 'image/jpeg', data: canvas.toDataURL('image/jpeg', 0.85).split(',')[1] ?? '' })
    page.cleanup()
  }
  await task.destroy()
  return out
}
