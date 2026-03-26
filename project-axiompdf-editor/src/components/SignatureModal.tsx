import React, { useRef, useState, useCallback } from 'react'
import SignatureCanvas from 'react-signature-canvas'
import { X, RotateCcw, Check, PenLine } from 'lucide-react'

interface SignatureModalProps {
  onClose: () => void
  onConfirm: (pngData: Uint8Array, dataUrl: string) => void
}

export function SignatureModal({ onClose, onConfirm }: SignatureModalProps) {
  const sigRef = useRef<SignatureCanvas>(null)
  const [isEmpty, setIsEmpty] = useState(true)
  const [strokeColor, setStrokeColor] = useState('#00BFFF')
  const [strokeWidth, setStrokeWidth] = useState(2.5)

  const handleClear = useCallback(() => {
    sigRef.current?.clear()
    setIsEmpty(true)
  }, [])

  const handleEnd = useCallback(() => {
    setIsEmpty(sigRef.current?.isEmpty() ?? true)
  }, [])

  const handleConfirm = useCallback(async () => {
    if (!sigRef.current || sigRef.current.isEmpty()) return

    const dataUrl = sigRef.current.getTrimmedCanvas().toDataURL('image/png')
    
    // Convert data URL to Uint8Array
    const base64 = dataUrl.split(',')[1]
    const binaryStr = atob(base64)
    const bytes = new Uint8Array(binaryStr.length)
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i)
    }
    
    onConfirm(bytes, dataUrl)
    onClose()
  }, [onConfirm, onClose])

  const COLORS = [
    { value: '#00BFFF', label: 'Cyan' },
    { value: '#1a1a1a', label: 'Black' },
    { value: '#1a3a5c', label: 'Navy' },
    { value: '#7c3aed', label: 'Purple' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-md animate-in">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <PenLine className="w-4 h-4 text-primary" />
          <h2 className="text-foreground font-semibold text-sm">Draw Signature</h2>
          <button
            onClick={onClose}
            className="ml-auto p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Canvas */}
        <div className="p-4">
          <div className="rounded-lg border-2 border-dashed border-border bg-background overflow-hidden"
            style={{ cursor: 'crosshair' }}
          >
            <SignatureCanvas
              ref={sigRef}
              penColor={strokeColor}
              minWidth={strokeWidth * 0.8}
              maxWidth={strokeWidth * 1.5}
              backgroundColor="transparent"
              canvasProps={{
                width: 400,
                height: 180,
                className: 'w-full h-full',
                style: { display: 'block', background: 'transparent' }
              }}
              onEnd={handleEnd}
            />
          </div>
          <p className="text-center text-xs text-muted-foreground mt-2 font-mono">
            Draw your signature above
          </p>
        </div>

        {/* Controls */}
        <div className="px-4 pb-3 flex items-center gap-3">
          {/* Color picker */}
          <div className="flex items-center gap-1.5">
            {COLORS.map(color => (
              <button
                key={color.value}
                onClick={() => setStrokeColor(color.value)}
                className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                  strokeColor === color.value ? 'border-primary scale-110' : 'border-border'
                }`}
                style={{ backgroundColor: color.value }}
                title={color.label}
                aria-label={`Use ${color.label} color`}
              />
            ))}
          </div>

          {/* Stroke width */}
          <div className="flex items-center gap-2 ml-2">
            <span className="text-xs text-muted-foreground">Width</span>
            <input
              type="range"
              min="1"
              max="6"
              step="0.5"
              value={strokeWidth}
              onChange={e => setStrokeWidth(Number(e.target.value))}
              className="w-16 accent-primary"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="px-4 pb-4 flex gap-2 justify-end border-t border-border pt-3">
          <button
            onClick={handleClear}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-secondary text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-secondary text-xs transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isEmpty}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40 glow-cyan"
          >
            <Check className="w-3.5 h-3.5" />
            Stamp to PDF
          </button>
        </div>
      </div>
    </div>
  )
}
