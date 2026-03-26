import React, { useEffect, useRef, useState, useCallback } from 'react'
import { Loader2, AlertCircle } from 'lucide-react'
import { renderPDFPage, extractPageTextItems } from '../lib/pdfEngine'
import { TextAnnotation, SignatureStamp, ToolMode, PDFTextItem, FontFamily } from '../types/pdf'
import { RichTextToolbar } from './RichTextToolbar'

interface PDFCanvasProps {
  pdfData: ArrayBuffer
  pageIndex: number         // 0-based
  displayPageNum: number    // 1-based
  zoom: number
  toolMode: ToolMode
  annotations: TextAnnotation[]
  signatures: SignatureStamp[]
  onAddTextAnnotation: (annotation: TextAnnotation) => void
  onUpdateAnnotation: (id: string, updates: Partial<TextAnnotation>) => void
  onRemoveAnnotation: (id: string) => void
  onAddSignatureStamp: (stamp: SignatureStamp) => void
  onSignatureClick: () => void
}

// Map PDF font names to our three families
function guessFontFamily(fontName: string): FontFamily {
  const n = fontName.toLowerCase()
  if (n.includes('times') || n.includes('roman') || n.includes('serif')) return 'Times'
  if (n.includes('courier') || n.includes('mono')) return 'Courier'
  return 'Helvetica'
}

function guessBold(fontName: string) {
  return /bold/i.test(fontName)
}

function guessItalic(fontName: string) {
  return /italic|oblique/i.test(fontName)
}

// CSS font stack for preview
function cssFontFamily(family: FontFamily) {
  if (family === 'Times') return '"Times New Roman", Times, serif'
  if (family === 'Courier') return '"Courier New", Courier, monospace'
  return 'Arial, Helvetica, sans-serif'
}

export function PDFCanvas({
  pdfData,
  pageIndex,
  displayPageNum,
  zoom,
  toolMode,
  annotations,
  signatures,
  onAddTextAnnotation,
  onUpdateAnnotation,
  onRemoveAnnotation,
  onAddSignatureStamp,
  onSignatureClick,
}: PDFCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 })

  // Extracted text items from the actual PDF
  const [textItems, setTextItems] = useState<PDFTextItem[]>([])
  const [textItemsLoading, setTextItemsLoading] = useState(false)

  // Which annotation is currently active (showing toolbar + editable)
  const [activeId, setActiveId] = useState<string | null>(null)

  // Render the PDF page canvas
  useEffect(() => {
    if (!pdfData?.byteLength) return
    setLoading(true)
    setError(null)
    setActiveId(null)

    renderPDFPage(pdfData, displayPageNum, zoom)
      .then(rendered => {
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d')!
          canvasRef.current.width = rendered.width
          canvasRef.current.height = rendered.height
          ctx.drawImage(rendered.canvas, 0, 0)
          setPageSize({ width: rendered.width, height: rendered.height })
        }
        setLoading(false)
      })
      .catch(err => {
        console.error('Render error', err)
        setError('Failed to render this page.')
        setLoading(false)
      })
  }, [pdfData, displayPageNum, zoom])

  // Extract text items for this page (scale-independent — always at scale 1)
  useEffect(() => {
    if (!pdfData?.byteLength) return
    setTextItemsLoading(true)
    extractPageTextItems(pdfData, displayPageNum)
      .then(items => {
        setTextItems(items)
        setTextItemsLoading(false)
      })
      .catch(() => setTextItemsLoading(false))
  }, [pdfData, displayPageNum])

  // Deselect when switching away from select/text tool
  useEffect(() => {
    if (toolMode !== 'select' && toolMode !== 'text') setActiveId(null)
  }, [toolMode])

  // Click existing PDF text → create a "vibe edit" annotation that covers it
  const handleTextItemClick = useCallback((
    e: React.MouseEvent,
    item: PDFTextItem
  ) => {
    e.stopPropagation()
    if (toolMode !== 'select' && toolMode !== 'text') return

    // Check if an annotation already covers this exact item (by source id)
    const existing = annotations.find(a => a.id === `edit-${item.id}`)
    if (existing) {
      setActiveId(existing.id)
      return
    }

    const id = `edit-${item.id}`
    const ann: TextAnnotation = {
      id,
      pageIndex,
      x: item.x,
      y: 1 - item.y - item.height,   // pdf-lib y (from bottom)
      yCanvas: item.y,                // canvas y (from top)
      text: item.text,
      fontSize: item.fontSize,
      fontFamily: guessFontFamily(item.fontName),
      bold: guessBold(item.fontName),
      italic: guessItalic(item.fontName),
      color: { r: 0, g: 0, b: 0 },
      whiteout: true,                 // always cover original text
      whiteoutBounds: {
        x: item.x,
        y: 1 - item.y - item.height,
        width: item.width,
        height: item.height,
      },
      isExistingText: true,
    }
    onAddTextAnnotation(ann)
    setActiveId(id)
  }, [toolMode, pageIndex, annotations, onAddTextAnnotation])

  // Click blank area → place a new free text annotation (text tool only)
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    // If clicking on a text item hit area, that handler fires first — this is the fallback
    if (!containerRef.current || !pageSize.width) return
    const rect = containerRef.current.getBoundingClientRect()
    const xFrac = (e.clientX - rect.left) / pageSize.width
    const yFrac = (e.clientY - rect.top) / pageSize.height

    if (toolMode === 'text') {
      const id = `text-${Date.now()}`
      onAddTextAnnotation({
        id,
        pageIndex,
        x: xFrac,
        y: 1 - yFrac,
        yCanvas: yFrac,
        text: 'New text',
        fontSize: 12,
        fontFamily: 'Helvetica',
        bold: false,
        italic: false,
        color: { r: 0, g: 0, b: 0 },
        whiteout: false,
        isExistingText: false,
      })
      setActiveId(id)
    } else if (toolMode === 'signature') {
      onSignatureClick()
    } else {
      // Deselect on blank click
      setActiveId(null)
    }
  }, [toolMode, pageIndex, pageSize, onAddTextAnnotation, onSignatureClick])

  const pageAnnotations = annotations.filter(a => a.pageIndex === pageIndex)
  const pageSignatures = signatures.filter(s => s.pageIndex === pageIndex)
  const activeAnnotation = pageAnnotations.find(a => a.id === activeId) ?? null

  // Which text items already have an annotation covering them (hide the hit area)
  const coveredItemIds = new Set(
    pageAnnotations
      .filter(a => a.isExistingText)
      .map(a => a.id.replace('edit-', 'existing-'))
  )
  // Actually we store id as `edit-existing-N` so let's recover original item id
  const coveredSet = new Set(
    pageAnnotations
      .filter(a => a.isExistingText)
      .map(a => a.id.slice('edit-'.length)) // → "existing-N-idx"
  )

  return (
    <div
      className={`relative inline-block shadow-2xl select-none ${
        toolMode === 'text' ? 'cursor-text' :
        toolMode === 'signature' ? 'cursor-crosshair' :
        toolMode === 'select' ? 'cursor-default' : 'cursor-default'
      }`}
      ref={containerRef}
      onClick={handleCanvasClick}
    >
      {/* ── PDF Canvas ── */}
      <canvas
        ref={canvasRef}
        className="block rounded"
        style={{ display: loading ? 'none' : 'block' }}
      />

      {/* Loading */}
      {loading && (
        <div
          className="flex items-center justify-center bg-secondary rounded"
          style={{ width: pageSize.width || 850, height: pageSize.height || 1100 }}
        >
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-sm font-mono">Rendering page {displayPageNum}…</span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div
          className="flex items-center justify-center bg-secondary rounded"
          style={{ width: 850, height: 1100 }}
        >
          <div className="flex flex-col items-center gap-3 text-destructive">
            <AlertCircle className="w-6 h-6" />
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      {/* ── Invisible hit areas over each PDF text item ── */}
      {!loading && (toolMode === 'select' || toolMode === 'text') && textItems.map(item => {
        // Don't show hit area if already being edited
        if (coveredSet.has(item.id)) return null
        return (
          <div
            key={item.id}
            className="absolute group"
            style={{
              left: item.x * pageSize.width,
              top: item.y * pageSize.height,
              width: Math.max(item.width * pageSize.width, 4),
              height: Math.max(item.height * pageSize.height, Math.max(item.fontSize * zoom * 0.9, 8)),
              cursor: 'text',
              zIndex: 5,
            }}
            onClick={e => handleTextItemClick(e, item)}
            title={`Edit: "${item.text}"`}
          >
            {/* Subtle highlight on hover to show it's editable */}
            <div className="absolute inset-0 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity bg-primary/10 ring-1 ring-primary/30" />
          </div>
        )
      })}

      {/* ── Annotation overlays ── */}
      {!loading && pageAnnotations.map(ann => (
        <AnnotationOverlay
          key={ann.id}
          annotation={ann}
          pageWidth={pageSize.width}
          pageHeight={pageSize.height}
          zoom={zoom}
          isActive={activeId === ann.id}
          onActivate={() => setActiveId(ann.id)}
          onDeactivate={() => setActiveId(null)}
          onUpdate={updates => onUpdateAnnotation(ann.id, updates)}
          onRemove={() => {
            onRemoveAnnotation(ann.id)
            setActiveId(null)
          }}
        />
      ))}

      {/* ── Signature stamps ── */}
      {!loading && pageSignatures.map(sig => (
        <SignatureOverlay
          key={sig.id}
          stamp={sig}
          pageWidth={pageSize.width}
          pageHeight={pageSize.height}
        />
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────
// AnnotationOverlay — the "vibe edit" component
// ─────────────────────────────────────────────
interface AnnotationOverlayProps {
  annotation: TextAnnotation
  pageWidth: number
  pageHeight: number
  zoom: number
  isActive: boolean
  onActivate: () => void
  onDeactivate: () => void
  onUpdate: (updates: Partial<TextAnnotation>) => void
  onRemove: () => void
}

function AnnotationOverlay({
  annotation, pageWidth, pageHeight, zoom,
  isActive, onActivate, onDeactivate, onUpdate, onRemove,
}: AnnotationOverlayProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [localText, setLocalText] = useState(annotation.text)

  // Sync local text when annotation.text changes externally (e.g. undo)
  useEffect(() => {
    setLocalText(annotation.text)
  }, [annotation.text])

  // Focus textarea when becoming active
  useEffect(() => {
    if (isActive && textareaRef.current) {
      textareaRef.current.focus()
      // Place cursor at end
      const len = textareaRef.current.value.length
      textareaRef.current.setSelectionRange(len, len)
    }
  }, [isActive])

  const commit = useCallback(() => {
    onUpdate({ text: localText })
  }, [localText, onUpdate])

  const handleBlur = useCallback(() => {
    commit()
    onDeactivate()
  }, [commit, onDeactivate])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      commit()
      onDeactivate()
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      commit()
      onDeactivate()
    }
  }, [commit, onDeactivate])

  // Pixel size of the font in the rendered canvas
  const pxFontSize = annotation.fontSize * zoom

  // Position in pixels on the canvas
  const left = annotation.x * pageWidth
  const top = annotation.yCanvas * pageHeight

  // Color for the CSS text
  const cssColor = `rgb(${Math.round(annotation.color.r * 255)},${Math.round(annotation.color.g * 255)},${Math.round(annotation.color.b * 255)})`
  const fontCss = cssFontFamily(annotation.fontFamily ?? 'Helvetica')
  const fontWeight = annotation.bold ? 'bold' : 'normal'
  const fontStyle = annotation.italic ? 'italic' : 'normal'

  // Whiteout box covers the original PDF text at the same bounds
  const woLeft = annotation.whiteoutBounds ? annotation.whiteoutBounds.x * pageWidth : left
  const woTop = annotation.whiteoutBounds
    ? (1 - annotation.whiteoutBounds.y - annotation.whiteoutBounds.height) * pageHeight
    : top
  const woWidth = annotation.whiteoutBounds ? annotation.whiteoutBounds.width * pageWidth : undefined
  const woHeight = annotation.whiteoutBounds ? annotation.whiteoutBounds.height * pageHeight : undefined

  const sharedTextStyle: React.CSSProperties = {
    fontFamily: fontCss,
    fontSize: pxFontSize,
    fontWeight,
    fontStyle,
    color: cssColor,
    lineHeight: 1.15,
    letterSpacing: 'normal',
    whiteSpace: 'pre',
  }

  return (
    <>
      {/* White cover over the original PDF text (the "whiteout") */}
      {annotation.whiteout && (
        <div
          className="absolute pointer-events-none"
          style={{
            left: woLeft,
            top: woTop,
            width: woWidth ?? Math.max(localText.length * pxFontSize * 0.6 + 4, 40),
            height: woHeight ?? pxFontSize * 1.4,
            background: 'white',
            zIndex: 6,
          }}
        />
      )}

      {/* The annotation body — static display or live editor */}
      <div
        className="absolute"
        style={{ left, top, zIndex: 7, cursor: 'text' }}
        onClick={e => { e.stopPropagation(); onActivate() }}
      >
        {isActive ? (
          // ── LIVE EDITOR: looks exactly like the text in the PDF ──
          <textarea
            ref={textareaRef}
            value={localText}
            onChange={e => {
              setLocalText(e.target.value)
              // Auto-grow height
              if (textareaRef.current) {
                textareaRef.current.style.height = 'auto'
                textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
              }
            }}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onMouseDown={e => e.stopPropagation()}
            className="block resize-none overflow-hidden outline-none bg-transparent p-0 m-0 border-none"
            style={{
              ...sharedTextStyle,
              minWidth: Math.max(80, (localText.length || 1) * pxFontSize * 0.6 + 8),
              minHeight: pxFontSize * 1.4,
              // Bright caret on dark overlay
              caretColor: 'hsl(195 100% 50%)',
              borderBottom: '1px solid hsl(195 100% 50% / 0.6)',
            }}
            rows={1}
            spellCheck={false}
          />
        ) : (
          // ── STATIC DISPLAY: hover shows edit intent ──
          <div
            className="group/ann relative"
            style={sharedTextStyle}
          >
            <span className="relative">
              {localText}
              {/* Hover underline */}
              <span className="absolute inset-x-0 bottom-0 h-px bg-primary/0 group-hover/ann:bg-primary/50 transition-colors" />
            </span>
          </div>
        )}
      </div>

      {/* Rich text toolbar — only visible when active */}
      {isActive && (
        <RichTextToolbar
          annotation={{ ...annotation, text: localText }}
          onUpdate={updates => {
            onUpdate(updates)
          }}
          onRemove={onRemove}
          anchorTop={top}
          anchorLeft={left}
          pageWidth={pageWidth}
        />
      )}
    </>
  )
}

// ─────────────────────────────────────────────
// SignatureOverlay
// ─────────────────────────────────────────────
interface SignatureOverlayProps {
  stamp: SignatureStamp
  pageWidth: number
  pageHeight: number
}

function SignatureOverlay({ stamp, pageWidth, pageHeight }: SignatureOverlayProps) {
  return (
    <div
      className="absolute pointer-events-none border border-primary/20"
      style={{
        left: stamp.x * pageWidth,
        top: stamp.y * pageHeight,
        width: stamp.width * pageWidth,
        height: stamp.height * pageHeight,
        zIndex: 8,
      }}
    >
      <img
        src={stamp.dataUrl}
        alt="Signature"
        className="w-full h-full object-contain"
        draggable={false}
      />
    </div>
  )
}
