import React, { useRef, useCallback, useState } from 'react'
import { Move, X } from 'lucide-react'
import { SignatureStamp } from '../types/pdf'

interface SignaturePlacerProps {
  pendingSignature: { pngData: Uint8Array; dataUrl: string } | null
  pageIndex: number
  onPlace: (stamp: SignatureStamp) => void
  onCancel: () => void
}

// Shows a draggable signature preview that you can position on the page
export function SignaturePlacer({ pendingSignature, pageIndex, onPlace, onCancel }: SignaturePlacerProps) {
  const [pos, setPos] = useState({ x: 0.1, y: 0.6 })  // fractions
  const [dragging, setDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const dragStart = useRef({ mouseX: 0, mouseY: 0, posX: 0, posY: 0 })

  const SIG_WIDTH = 0.25
  const SIG_HEIGHT = 0.1

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setDragging(true)
    dragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      posX: pos.x,
      posY: pos.y,
    }

    const handleMouseMove = (ev: MouseEvent) => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const dx = (ev.clientX - dragStart.current.mouseX) / rect.width
      const dy = (ev.clientY - dragStart.current.mouseY) / rect.height
      setPos({
        x: Math.max(0, Math.min(1 - SIG_WIDTH, dragStart.current.posX + dx)),
        y: Math.max(0, Math.min(1 - SIG_HEIGHT, dragStart.current.posY + dy)),
      })
    }

    const handleMouseUp = () => {
      setDragging(false)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }, [pos])

  const handleConfirm = useCallback(() => {
    if (!pendingSignature) return
    onPlace({
      id: `sig-${Date.now()}`,
      pageIndex,
      x: pos.x,
      y: pos.y,
      width: SIG_WIDTH,
      height: SIG_HEIGHT,
      pngData: pendingSignature.pngData,
      dataUrl: pendingSignature.dataUrl,
    })
  }, [pendingSignature, pos, pageIndex, onPlace])

  if (!pendingSignature) return null

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-2xl mx-4 animate-in">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
          <Move className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Position Signature</h3>
          <span className="text-xs text-muted-foreground ml-1">Drag to reposition on the page</span>
          <button onClick={onCancel} className="ml-auto p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview area */}
        <div className="p-4">
          <div
            ref={containerRef}
            className="relative bg-secondary border border-border rounded-lg overflow-hidden select-none"
            style={{ paddingBottom: '70%' }}
          >
            {/* Page representation */}
            <div className="absolute inset-3 bg-background/80 rounded border border-border/40 flex items-center justify-center">
              <span className="text-xs text-muted-foreground font-mono">Page preview area</span>
            </div>

            {/* Signature draggable */}
            <div
              className={`absolute border-2 rounded ${dragging ? 'border-primary cursor-grabbing' : 'border-primary/60 cursor-grab'} hover:border-primary transition-colors`}
              style={{
                left: `${pos.x * 100}%`,
                top: `${pos.y * 100}%`,
                width: `${SIG_WIDTH * 100}%`,
                height: `${SIG_HEIGHT * 100}%`,
                zIndex: 10,
              }}
              onMouseDown={handleMouseDown}
            >
              <img
                src={pendingSignature.dataUrl}
                alt="Signature"
                className="w-full h-full object-contain"
                draggable={false}
              />
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-mono text-primary bg-primary/10 border border-primary/30 px-1.5 rounded whitespace-nowrap">
                Drag to position
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 pb-4 flex gap-2 justify-end border-t border-border pt-3">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-secondary text-xs transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors glow-cyan"
          >
            Place Signature
          </button>
        </div>
      </div>
    </div>
  )
}
