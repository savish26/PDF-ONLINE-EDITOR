import React from 'react'
import {
  MousePointer2, Type, PenLine, Download, ZoomIn, ZoomOut,
  FileText, ChevronLeft, ChevronRight, RotateCcw, Shield, Loader2, TextCursorInput
} from 'lucide-react'
import { ToolMode } from '../types/pdf'

interface ToolbarProps {
  toolMode: ToolMode
  setToolMode: (mode: ToolMode) => void
  currentPage: number
  pageCount: number
  onPageChange: (page: number) => void
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onFinalize: () => void
  onReset: () => void
  fileName: string
  isDirty: boolean
  isLoading: boolean
}

const TOOLS: { mode: ToolMode; icon: React.ReactNode; label: string; shortcut: string; desc: string }[] = [
  { mode: 'select', icon: <MousePointer2 className="w-4 h-4" />, label: 'Select', shortcut: 'V', desc: 'Click existing PDF text to edit it' },
  { mode: 'text',   icon: <TextCursorInput className="w-4 h-4" />, label: 'Add Text', shortcut: 'T', desc: 'Click blank area to add new text' },
  { mode: 'signature', icon: <PenLine className="w-4 h-4" />, label: 'Signature', shortcut: 'S', desc: 'Draw and stamp a signature' },
]

export function Toolbar({
  toolMode, setToolMode, currentPage, pageCount, onPageChange,
  zoom, onZoomIn, onZoomOut, onFinalize, onReset, fileName, isDirty, isLoading
}: ToolbarProps) {
  return (
    <div className="h-12 bg-toolbar border-b border-border flex items-center gap-2 px-3 flex-shrink-0 z-10">
      {/* Logo */}
      <div className="flex items-center gap-2 pr-3 border-r border-border">
        <FileText className="w-4 h-4 text-primary" />
        <span className="text-foreground font-semibold text-sm tracking-tight">
          Axiom<span className="text-primary">PDF</span>
        </span>
      </div>

      {/* File info */}
      <div className="flex items-center gap-2 pr-3 border-r border-border min-w-0">
        <span className="text-foreground text-sm font-mono truncate max-w-40">{fileName}</span>
        {isDirty && (
          <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" title="Unsaved changes" />
        )}
      </div>

      {/* Tool buttons */}
      <div className="flex items-center gap-1 pr-3 border-r border-border">
        {TOOLS.map(tool => (
          <button
            key={tool.mode}
            onClick={() => setToolMode(tool.mode)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs transition-all border ${
              toolMode === tool.mode
                ? 'tool-active'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
            title={`${tool.label} (${tool.shortcut}) — ${tool.desc}`}
            aria-pressed={toolMode === tool.mode}
          >
            {tool.icon}
            <span className="hidden sm:inline">{tool.label}</span>
          </button>
        ))}
      </div>

      {/* Zoom controls */}
      <div className="flex items-center gap-1 pr-3 border-r border-border">
        <button
          onClick={onZoomOut}
          className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          title="Zoom out (Ctrl -)"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-xs font-mono text-foreground w-12 text-center tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={onZoomIn}
          className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          title="Zoom in (Ctrl +)"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
      </div>

      {/* Page navigation */}
      {pageCount > 0 && (
        <div className="flex items-center gap-1 pr-3 border-r border-border">
          <button
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-foreground tabular-nums px-1">
            <span className="text-primary">{currentPage}</span>
            <span className="text-muted-foreground"> / {pageCount}</span>
          </span>
          <button
            onClick={() => onPageChange(Math.min(pageCount, currentPage + 1))}
            disabled={currentPage >= pageCount}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors disabled:opacity-30"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Privacy indicator */}
      <div className="ml-auto flex items-center gap-1.5 px-2 py-1 rounded bg-primary/5 border border-primary/20 text-primary text-xs font-mono">
        <Shield className="w-3 h-3" />
        <span className="hidden sm:inline">Client-Side Only</span>
      </div>

      {/* Reset */}
      <button
        onClick={onReset}
        className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        title="Close and open new file"
      >
        <RotateCcw className="w-4 h-4" />
      </button>

      {/* Finalize button */}
      <button
        onClick={onFinalize}
        disabled={isLoading || !pageCount}
        className="flex items-center gap-2 px-3 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all disabled:opacity-40 glow-cyan hover:shadow-[0_0_16px_hsl(195_100%_50%/0.5)]"
      >
        {isLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Download className="w-3.5 h-3.5" />
        )}
        {isLoading ? 'Processing…' : 'Finalize'}
      </button>
    </div>
  )
}
