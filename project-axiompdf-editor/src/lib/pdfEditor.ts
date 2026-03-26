// PDF editing engine using pdf-lib
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import { FontFamily } from '../types/pdf'

export interface TextAnnotation {
  id: string
  pageIndex: number  // 0-based
  x: number         // fraction of page width
  y: number         // fraction of page height (from BOTTOM, pdf-lib coords)
  text: string
  fontSize: number
  fontFamily: FontFamily
  bold: boolean
  italic: boolean
  color: { r: number; g: number; b: number }
  whiteout: boolean
  whiteoutBounds?: { x: number; y: number; width: number; height: number }
}

export interface SignatureStamp {
  id: string
  pageIndex: number
  x: number
  y: number
  width: number
  height: number
  pngData: Uint8Array
}

// Map our FontFamily + bold/italic to a StandardFont
function resolveStandardFont(
  family: FontFamily,
  bold: boolean,
  italic: boolean
): StandardFonts {
  if (family === 'Times') {
    if (bold && italic) return StandardFonts.TimesRomanBoldItalic
    if (bold) return StandardFonts.TimesRomanBold
    if (italic) return StandardFonts.TimesRomanItalic
    return StandardFonts.TimesRoman
  }
  if (family === 'Courier') {
    if (bold && italic) return StandardFonts.CourierBoldOblique
    if (bold) return StandardFonts.CourierBold
    if (italic) return StandardFonts.CourierOblique
    return StandardFonts.Courier
  }
  // Helvetica (default)
  if (bold && italic) return StandardFonts.HelveticaBoldOblique
  if (bold) return StandardFonts.HelveticaBold
  if (italic) return StandardFonts.HelveticaOblique
  return StandardFonts.Helvetica
}

export async function reorderPages(
  pdfData: ArrayBuffer,
  newOrder: number[]
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(pdfData)
  const newDoc = await PDFDocument.create()
  const pages = await newDoc.copyPages(srcDoc, newOrder)
  pages.forEach(page => newDoc.addPage(page))
  return newDoc.save()
}

export async function deletePages(
  pdfData: ArrayBuffer,
  indicesToDelete: number[]
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(pdfData)
  const totalPages = srcDoc.getPageCount()
  const keepIndices = Array.from({ length: totalPages }, (_, i) => i)
    .filter(i => !indicesToDelete.includes(i))
  const newDoc = await PDFDocument.create()
  const pages = await newDoc.copyPages(srcDoc, keepIndices)
  pages.forEach(page => newDoc.addPage(page))
  return newDoc.save()
}

export async function applyAnnotations(
  pdfData: ArrayBuffer,
  annotations: TextAnnotation[],
  signatures: SignatureStamp[]
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfData)
  const pages = pdfDoc.getPages()

  // Cache embedded fonts to avoid re-embedding the same variant
  const fontCache = new Map<StandardFonts, Awaited<ReturnType<typeof pdfDoc.embedFont>>>()

  async function getFont(ann: TextAnnotation) {
    const key = resolveStandardFont(ann.fontFamily ?? 'Helvetica', ann.bold, ann.italic)
    if (!fontCache.has(key)) {
      fontCache.set(key, await pdfDoc.embedFont(key))
    }
    return fontCache.get(key)!
  }

  // Apply text annotations
  for (const ann of annotations) {
    if (ann.pageIndex >= pages.length) continue
    const page = pages[ann.pageIndex]
    const { width, height } = page.getSize()

    if (ann.whiteout) {
      // Cover area with white rect (use whiteoutBounds if set, otherwise estimate)
      const wb = ann.whiteoutBounds
      if (wb) {
        page.drawRectangle({
          x: wb.x * width,
          y: wb.y * height,
          width: wb.width * width,
          height: wb.height * height,
          color: rgb(1, 1, 1),
          borderWidth: 0,
        })
      } else {
        // Estimate whiteout box from text length + fontSize
        const estWidth = ann.text.length * ann.fontSize * 0.6
        page.drawRectangle({
          x: ann.x * width - 2,
          y: ann.y * height - 2,
          width: estWidth + 4,
          height: ann.fontSize + 6,
          color: rgb(1, 1, 1),
          borderWidth: 0,
        })
      }
    }

    const font = await getFont(ann)
    page.drawText(ann.text, {
      x: ann.x * width,
      y: ann.y * height,
      size: ann.fontSize,
      font,
      color: rgb(ann.color.r, ann.color.g, ann.color.b),
    })
  }

  // Apply signature stamps
  for (const sig of signatures) {
    if (sig.pageIndex >= pages.length) continue
    const page = pages[sig.pageIndex]
    const { width, height } = page.getSize()
    const pngImage = await pdfDoc.embedPng(sig.pngData)
    page.drawImage(pngImage, {
      x: sig.x * width,
      y: sig.y * height,
      width: sig.width * width,
      height: sig.height * height,
    })
  }

  return pdfDoc.save()
}

export function downloadPDF(data: Uint8Array, filename: string): void {
  const blob = new Blob([data], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
