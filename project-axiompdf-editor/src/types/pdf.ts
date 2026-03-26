export type ToolMode = 'select' | 'text' | 'signature' | 'pan'

export type FontFamily = 'Helvetica' | 'Times' | 'Courier'

export interface TextAnnotation {
  id: string
  pageIndex: number
  x: number           // 0-1 fraction of page width
  y: number           // 0-1 fraction of page height (from BOTTOM, pdf-lib coord)
  yCanvas: number     // 0-1 fraction of page height (from TOP, canvas coord)
  text: string
  fontSize: number
  fontFamily: FontFamily
  bold: boolean
  italic: boolean
  color: { r: number; g: number; b: number }
  whiteout: boolean
  whiteoutBounds?: { x: number; y: number; width: number; height: number }
  // True when this annotation was created by clicking existing PDF text
  isExistingText?: boolean
}

export interface SignatureStamp {
  id: string
  pageIndex: number
  x: number        // fraction 0-1 of page width (canvas/top-left origin)
  y: number        // fraction 0-1 of page height (canvas/top-left origin)
  width: number    // fraction
  height: number   // fraction
  pngData: Uint8Array
  dataUrl: string  // For rendering
}

export interface SavedSignature {
  id: string
  name: string
  dataUrl: string
  createdAt: number
}

export interface PDFTextItem {
  id: string
  text: string
  x: number       // 0-1 fraction of page width
  y: number       // 0-1 fraction of page height (from TOP, canvas origin)
  width: number   // 0-1 fraction
  height: number  // 0-1 fraction
  fontSize: number
  fontName: string
}

export interface PDFState {
  fileName: string
  originalData: ArrayBuffer
  currentData: ArrayBuffer
  pageCount: number
  pageOrder: number[]    // 0-based indices in display order
  deletedPages: number[] // 0-based indices of deleted pages
  annotations: TextAnnotation[]
  signatures: SignatureStamp[]
  isDirty: boolean
}
