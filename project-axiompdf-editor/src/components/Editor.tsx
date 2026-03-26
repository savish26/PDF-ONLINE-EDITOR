import React, { useState, useEffect, useCallback } from 'react'
import { Toolbar } from './Toolbar'
import { PageSidebar } from './PageSidebar'
import { PDFCanvas } from './PDFCanvas'
import { SignatureModal } from './SignatureModal'
import { SignaturePlacer } from './SignatureDragModal'
import { PDFState, SignatureStamp } from '../types/pdf'
import { ToolMode, TextAnnotation } from '../types/pdf'
import { Loader2 } from 'lucide-react'

interface EditorProps {
  pdfState: PDFState
  currentPage: number
  setCurrentPage: (page: number) => void
  toolMode: ToolMode
  setToolMode: (mode: ToolMode) => void
  zoom: number
  setZoom: (zoom: number) => void
  isLoading: boolean
  thumbnails: string[]
  onAddTextAnnotation: (ann: TextAnnotation) => void
  onUpdateAnnotation: (id: string, updates: Partial<TextAnnotation>) => void
  onRemoveAnnotation: (id: string) => void
  onAddSignatureStamp: (stamp: SignatureStamp) => void
  onRemoveSignatureStamp: (id: string) => void
  onReorderPages: (newOrder: number[]) => void
  onDeletePage: (pageIndex: number) => void
  onFinalize: () => void
  onReset: () => void
}

export function Editor({
  pdfState,
  currentPage,
  setCurrentPage,
  toolMode,
  setToolMode,
  zoom,
  setZoom,
  isLoading,
  thumbnails,
  onAddTextAnnotation,
  onUpdateAnnotation,
  onRemoveAnnotation,
  onAddSignatureStamp,
  onRemoveSignatureStamp,
  onReorderPages,
  onDeletePage,
  onFinalize,
  onReset,
}: EditorProps) {
  const [showSignatureModal, setShowSignatureModal] = useState(false)
  const [pendingSignature, setPendingSignature] = useState<{ pngData: Uint8Array; dataUrl: string } | null>(null)

  // Get current page's original index (after reordering)
  const currentPageOriginalIndex = pdfState.pageOrder[currentPage - 1] ?? currentPage - 1

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      
      if (e.key === 'v' || e.key === 'V') setToolMode('select')
      if (e.key === 't' || e.key === 'T') setToolMode('text')
      if (e.key === 's' || e.key === 'S') setToolMode('signature')
      
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault()
        setCurrentPage(Math.min(pdfState.pageOrder.length, currentPage + 1))
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        setCurrentPage(Math.max(1, currentPage - 1))
      }
      
      if ((e.metaKey || e.ctrlKey) && e.key === '+') {
        e.preventDefault()
        setZoom(Math.min(3, zoom + 0.25))
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '-') {
        e.preventDefault()
        setZoom(Math.max(0.5, zoom - 0.25))
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentPage, pdfState.pageOrder.length, zoom, setToolMode, setCurrentPage, setZoom])

  const handleSignatureCreated = useCallback((pngData: Uint8Array, dataUrl: string) => {
    setPendingSignature({ pngData, dataUrl })
    setShowSignatureModal(false)
  }, [])

  const handleSignaturePlaced = useCallback((stamp: SignatureStamp) => {
    onAddSignatureStamp(stamp)
    setPendingSignature(null)
    setToolMode('select')
  }, [onAddSignatureStamp, setToolMode])

  const handleSignatureClick = useCallback(() => {
    setShowSignatureModal(true)
  }, [])

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Toolbar */}
      <Toolbar
        toolMode={toolMode}
        setToolMode={setToolMode}
        currentPage={currentPage}
        pageCount={pdfState.pageOrder.length}
        onPageChange={setCurrentPage}
        zoom={zoom}
        onZoomIn={() => setZoom(Math.min(3, zoom + 0.25))}
        onZoomOut={() => setZoom(Math.max(0.5, zoom - 0.25))}
        onFinalize={onFinalize}
        onReset={onReset}
        fileName={pdfState.fileName}
        isDirty={pdfState.isDirty}
        isLoading={isLoading}
      />

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Page sidebar */}
        <PageSidebar
          thumbnails={thumbnails}
          pageOrder={pdfState.pageOrder}
          currentPage={currentPage}
          onPageSelect={setCurrentPage}
          onReorder={onReorderPages}
          onDeletePage={onDeletePage}
        />

        {/* Canvas area */}
        <main className="flex-1 overflow-auto bg-background bg-grid relative">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-20">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="text-muted-foreground font-mono text-sm">Processing PDF…</span>
              </div>
            </div>
          )}

          <div className="flex items-start justify-center p-8 min-h-full">
            {pdfState.currentData.byteLength > 0 && pdfState.pageOrder.length > 0 && (
              <div className="animate-in">
                <PDFCanvas
                  pdfData={pdfState.currentData}
                  pageIndex={currentPageOriginalIndex}
                  displayPageNum={currentPage}
                  zoom={zoom}
                  toolMode={toolMode}
                  annotations={pdfState.annotations}
                  signatures={pdfState.signatures}
                  onAddTextAnnotation={onAddTextAnnotation}
                  onUpdateAnnotation={onUpdateAnnotation}
                  onRemoveAnnotation={onRemoveAnnotation}
                  onAddSignatureStamp={onAddSignatureStamp}
                  onSignatureClick={handleSignatureClick}
                />
              </div>
            )}
          </div>

          {/* Tool hint bar */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-card/90 border border-border backdrop-blur-sm text-xs text-muted-foreground font-mono shadow-lg pointer-events-none">
            {toolMode === 'select' && 'Hover text to highlight · Click to edit · Change font/size/color in toolbar · V/T/S switch tools'}
            {toolMode === 'text' && 'Click blank space to add new text · Click existing text to edit · Enter/Esc to commit'}
            {toolMode === 'signature' && 'Click anywhere to draw and stamp a signature · V to return to select'}
          </div>
        </main>
      </div>

      {/* Signature drawing modal */}
      {showSignatureModal && (
        <SignatureModal
          onClose={() => setShowSignatureModal(false)}
          onConfirm={handleSignatureCreated}
        />
      )}

      {/* Signature placement modal */}
      {pendingSignature && (
        <SignaturePlacer
          pendingSignature={pendingSignature}
          pageIndex={currentPageOriginalIndex}
          onPlace={handleSignaturePlaced}
          onCancel={() => { setPendingSignature(null); setToolMode('select') }}
        />
      )}
    </div>
  )
}
