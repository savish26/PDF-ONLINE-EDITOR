import React, { useRef } from 'react'
import { Bold, Italic, Trash2, Type, Eraser } from 'lucide-react'
import { TextAnnotation, FontFamily } from '../types/pdf'

interface RichTextToolbarProps {
  annotation: TextAnnotation
  onUpdate: (updates: Partial<TextAnnotation>) => void
  onRemove: () => void
  /** Position the toolbar above this annotation (canvas-pixel coords) */
  anchorTop: number
  anchorLeft: number
  pageWidth: number
}

const FONTS: { value: FontFamily; label: string; css: string }[] = [
  { value: 'Helvetica', label: 'Helvetica', css: 'Arial, Helvetica, sans-serif' },
  { value: 'Times',     label: 'Times',     css: '"Times New Roman", Times, serif' },
  { value: 'Courier',   label: 'Courier',   css: '"Courier New", Courier, monospace' },
]

const SIZES = [6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72]

const PRESET_COLORS = [
  '#000000', '#1a1a1a', '#333333', '#555555', '#888888',
  '#ffffff', '#dc2626', '#ea580c', '#d97706', '#16a34a',
  '#0284c7', '#4f46e5', '#7c3aed', '#db2777',
]

function rgbToHex(r: number, g: number, b: number) {
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return { r: 0, g: 0, b: 0 }
  return {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255,
  }
}

export function RichTextToolbar({
  annotation, onUpdate, onRemove, anchorTop, anchorLeft, pageWidth
}: RichTextToolbarProps) {
  const colorInputRef = useRef<HTMLInputElement>(null)
  const currentHex = rgbToHex(annotation.color.r, annotation.color.g, annotation.color.b)
  const TOOLBAR_H = 40

  // Keep toolbar inside the canvas horizontally
  const clampedLeft = Math.max(0, Math.min(anchorLeft, pageWidth - 400))
  // Show above if there's room, else below
  const top = anchorTop > TOOLBAR_H + 8 ? anchorTop - TOOLBAR_H - 6 : anchorTop + (annotation.fontSize * (pageWidth / 595)) + 6

  return (
    <div
      className="absolute z-30 flex items-center gap-0.5 rounded-lg border border-border bg-card/95 backdrop-blur-sm shadow-xl px-1.5 py-1"
      style={{ top, left: clampedLeft, minWidth: 380 }}
      // Prevent clicks from propagating to the canvas
      onMouseDown={e => e.stopPropagation()}
      onClick={e => e.stopPropagation()}
    >
      {/* Font family */}
      <select
        value={annotation.fontFamily ?? 'Helvetica'}
        onChange={e => onUpdate({ fontFamily: e.target.value as FontFamily })}
        className="h-7 text-xs bg-secondary border border-border rounded px-1.5 text-foreground outline-none focus:border-primary cursor-pointer"
        style={{ minWidth: 88 }}
        title="Font family"
      >
        {FONTS.map(f => (
          <option key={f.value} value={f.value} style={{ fontFamily: f.css }} className="bg-card">
            {f.label}
          </option>
        ))}
      </select>

      <div className="w-px h-5 bg-border mx-0.5" />

      {/* Font size */}
      <select
        value={annotation.fontSize}
        onChange={e => onUpdate({ fontSize: Number(e.target.value) })}
        className="h-7 w-14 text-xs bg-secondary border border-border rounded px-1 text-foreground outline-none focus:border-primary cursor-pointer tabular-nums"
        title="Font size"
      >
        {SIZES.map(s => (
          <option key={s} value={s} className="bg-card">{s}</option>
        ))}
      </select>

      <div className="w-px h-5 bg-border mx-0.5" />

      {/* Bold */}
      <button
        onMouseDown={e => { e.preventDefault(); onUpdate({ bold: !annotation.bold }) }}
        className={`w-7 h-7 rounded flex items-center justify-center text-xs font-bold transition-colors ${
          annotation.bold ? 'bg-primary/20 text-primary border border-primary/40' : 'text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent'
        }`}
        title="Bold"
      >
        <Bold className="w-3.5 h-3.5" />
      </button>

      {/* Italic */}
      <button
        onMouseDown={e => { e.preventDefault(); onUpdate({ italic: !annotation.italic }) }}
        className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${
          annotation.italic ? 'bg-primary/20 text-primary border border-primary/40' : 'text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent'
        }`}
        title="Italic"
      >
        <Italic className="w-3.5 h-3.5" />
      </button>

      <div className="w-px h-5 bg-border mx-0.5" />

      {/* Color presets */}
      <div className="flex items-center gap-0.5">
        {PRESET_COLORS.map(hex => (
          <button
            key={hex}
            onMouseDown={e => { e.preventDefault(); onUpdate({ color: hexToRgb(hex) }) }}
            className={`w-4 h-4 rounded-sm border transition-transform hover:scale-110 flex-shrink-0 ${
              currentHex === hex ? 'border-primary scale-110 ring-1 ring-primary' : 'border-border/60'
            }`}
            style={{ backgroundColor: hex }}
            title={hex}
          />
        ))}
        {/* Custom color picker */}
        <div className="relative ml-0.5">
          <button
            onMouseDown={e => { e.preventDefault(); colorInputRef.current?.click() }}
            className="w-5 h-5 rounded border border-dashed border-border flex items-center justify-center hover:border-primary transition-colors"
            title="Custom color"
          >
            <Type className="w-3 h-3 text-muted-foreground" />
          </button>
          <input
            ref={colorInputRef}
            type="color"
            value={currentHex}
            onChange={e => onUpdate({ color: hexToRgb(e.target.value) })}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          />
        </div>
      </div>

      <div className="w-px h-5 bg-border mx-0.5" />

      {/* Whiteout toggle */}
      <button
        onMouseDown={e => { e.preventDefault(); onUpdate({ whiteout: !annotation.whiteout }) }}
        className={`flex items-center gap-1 h-7 px-2 rounded text-xs transition-colors border ${
          annotation.whiteout
            ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
            : 'text-muted-foreground hover:text-foreground hover:bg-secondary border-transparent'
        }`}
        title="Whiteout — cover original text beneath"
      >
        <Eraser className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Cover</span>
      </button>

      <div className="w-px h-5 bg-border mx-0.5" />

      {/* Delete */}
      <button
        onMouseDown={e => { e.preventDefault(); onRemove() }}
        className="w-7 h-7 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        title="Delete annotation"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
