// PDF rendering engine using PDF.js
import * as pdfjsLib from 'pdfjs-dist'
import { PDFTextItem } from '../types/pdf'

// Configure worker - use the CDN worker for v5 compatibility
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`

export interface RenderedPage {
  pageNum: number
  canvas: HTMLCanvasElement
  width: number
  height: number
}

export async function renderPDFPage(
  pdfData: ArrayBuffer,
  pageNum: number,
  scale = 1.5
): Promise<RenderedPage> {
  // Always copy the buffer — PDF.js may detach the original
  const copy = pdfData.slice(0)
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(copy) }).promise
  const page = await pdf.getPage(pageNum)

  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height

  const ctx = canvas.getContext('2d')!
  await page.render({ canvasContext: ctx, viewport }).promise

  return {
    pageNum,
    canvas,
    width: viewport.width,
    height: viewport.height,
  }
}

export async function renderPageToDataURL(
  pdfData: ArrayBuffer,
  pageNum: number,
  scale = 0.25
): Promise<string> {
  const result = await renderPDFPage(pdfData, pageNum, scale)
  return result.canvas.toDataURL('image/jpeg', 0.7)
}

export async function getPDFPageCount(pdfData: ArrayBuffer): Promise<number> {
  const copy = pdfData.slice(0)
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(copy) }).promise
  return pdf.numPages
}

export async function getAllPageThumbnails(pdfData: ArrayBuffer): Promise<string[]> {
  const copy = pdfData.slice(0)
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(copy) }).promise
  const thumbnails: string[] = []

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const viewport = page.getViewport({ scale: 0.25 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d')!
    await page.render({ canvasContext: ctx, viewport }).promise
    thumbnails.push(canvas.toDataURL('image/jpeg', 0.6))
  }

  return thumbnails
}

/**
 * Extract all text items from a given page with their bounding boxes.
 * Returns positions normalised to 0-1 fractions of the page dimensions.
 * Canvas coordinate system (y from top).
 */
export async function extractPageTextItems(
  pdfData: ArrayBuffer,
  pageNum: number   // 1-based
): Promise<PDFTextItem[]> {
  const copy = pdfData.slice(0)
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(copy) }).promise
  const page = await pdf.getPage(pageNum)
  const viewport = page.getViewport({ scale: 1 })
  const pw = viewport.width
  const ph = viewport.height

  const textContent = await page.getTextContent()
  const items: PDFTextItem[] = []

  let idx = 0
  for (const item of textContent.items) {
    // pdfjs TextItem has `str`, `transform`, `width`, `height`
    if (!('str' in item) || !item.str.trim()) continue

    const [, , , , tx, ty] = item.transform as number[]
    const w = (item as { width: number }).width
    const h = Math.abs((item as { height: number }).height) || 12

    // PDF origin is bottom-left; canvas is top-left
    const xFrac = tx / pw
    const yFrac = 1 - (ty + h) / ph   // top of the text item in canvas coords

    // Detect approximate font size from the transform matrix scale
    const scaleY = Math.abs((item.transform as number[])[3])
    const fontSize = scaleY > 0 ? Math.round(scaleY) : 12

    // Extract font name hint
    const fontName: string =
      (item as unknown as { fontName?: string }).fontName ?? 'Helvetica'

    items.push({
      id: `existing-${pageNum}-${idx++}`,
      text: item.str,
      x: xFrac,
      y: yFrac,
      width: w / pw,
      height: h / ph,
      fontSize,
      fontName,
    })
  }

  return items
}
