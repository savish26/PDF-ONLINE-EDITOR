import React, { useCallback, useRef, useState, useEffect } from 'react'
import { Upload, FileText, Clock, Shield, Zap, Lock, Trash2 } from 'lucide-react'
import { getRecentProjects, deleteRecentProject, RecentProject } from '../lib/db'

interface DropZoneProps {
  onFileLoad: (file: File) => void
}

export function DropZone({ onFileLoad }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [recentProjects, setRecentProjects] = useState<RecentProject[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    getRecentProjects().then(setRecentProjects).catch(() => {})
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file?.type === 'application/pdf') {
      onFileLoad(file)
    }
  }, [onFileLoad])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFileLoad(file)
  }, [onFileLoad])

  const handleDeleteRecent = useCallback(async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    await deleteRecentProject(id)
    setRecentProjects(prev => prev.filter(p => p.id !== id))
  }, [])

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  const formatDate = (ts: number) => {
    const d = new Date(ts)
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="min-h-screen bg-background bg-grid flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-toolbar px-6 py-3 flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-primary/10 border border-primary/30 flex items-center justify-center">
            <FileText className="w-4 h-4 text-primary" />
          </div>
          <span className="text-foreground font-semibold tracking-tight glow-text-cyan" style={{ fontFamily: 'var(--font-sans)' }}>
            Axiom<span className="text-primary">PDF</span>
          </span>
        </div>
        <div className="ml-2 px-2 py-0.5 rounded border border-primary/20 bg-primary/5 text-primary text-xs font-mono">
          v1.0
        </div>
        <div className="ml-auto flex items-center gap-4 text-muted-foreground text-xs">
          <span className="flex items-center gap-1.5">
            <Shield className="w-3 h-3 text-primary" />
            100% Client-Side
          </span>
          <span className="flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-primary" />
            No Uploads
          </span>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 gap-12 animate-in">
        {/* Logo + tagline */}
        <div className="text-center">
          <h1 className="text-5xl font-bold tracking-tight mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
            <span className="text-foreground">Axiom</span>
            <span className="text-primary glow-text-cyan">PDF</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-md">
            Professional PDF editing, entirely in your browser.
            <span className="text-primary"> Zero uploads. Zero tracking. Zero compromise.</span>
          </p>
        </div>

        {/* Drop zone */}
        <div
          className={`relative w-full max-w-xl rounded-xl border-2 border-dashed cursor-pointer transition-all duration-200 ${
            isDragging
              ? 'border-primary bg-primary/10 glow-cyan'
              : 'border-border hover:border-primary/50 hover:bg-secondary/50'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={e => e.key === 'Enter' && fileInputRef.current?.click()}
          aria-label="Drop PDF here or click to browse"
        >
          <div className="flex flex-col items-center justify-center gap-4 py-14 px-8">
            <div className={`w-16 h-16 rounded-xl flex items-center justify-center transition-all ${
              isDragging ? 'bg-primary/20' : 'bg-secondary'
            }`}>
              <Upload className={`w-7 h-7 transition-colors ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
            </div>
            <div className="text-center">
              <p className="text-foreground font-medium text-lg mb-1">
                {isDragging ? 'Release to load PDF' : 'Drop your PDF here'}
              </p>
              <p className="text-muted-foreground text-sm">
                or <span className="text-primary underline-offset-2 underline">browse files</span> from your computer
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono">
              <span className="px-2 py-1 rounded bg-secondary border border-border">PDF</span>
              <span>Max size: unlimited (browser RAM)</span>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* Feature pills */}
        <div className="flex flex-wrap gap-3 justify-center max-w-2xl">
          {[
            { icon: <Zap className="w-3.5 h-3.5" />, label: 'Text Editing' },
            { icon: <FileText className="w-3.5 h-3.5" />, label: 'Signature Stamping' },
            { icon: <Shield className="w-3.5 h-3.5" />, label: 'Page Reordering' },
            { icon: <Lock className="w-3.5 h-3.5" />, label: 'Export PDF' },
            { icon: <Clock className="w-3.5 h-3.5" />, label: 'Local History' },
          ].map(({ icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-secondary text-muted-foreground text-xs hover:border-primary/40 hover:text-primary transition-colors"
            >
              <span className="text-primary">{icon}</span>
              {label}
            </div>
          ))}
        </div>

        {/* Recent projects */}
        {recentProjects.length > 0 && (
          <div className="w-full max-w-xl">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground text-sm font-medium">Recent Projects</span>
              <span className="text-xs text-muted-foreground font-mono ml-1">
                (stored locally on your device)
              </span>
            </div>
            <div className="space-y-2">
              {recentProjects.map(project => (
                <div
                  key={project.id}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card hover:border-primary/30 transition-colors group cursor-default"
                >
                  {project.thumbnail ? (
                    <img
                      src={project.thumbnail}
                      alt=""
                      className="w-10 h-12 object-cover rounded border border-border flex-shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-12 rounded border border-border bg-secondary flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground text-sm font-medium truncate">{project.name}</p>
                    <p className="text-muted-foreground text-xs font-mono">
                      {project.pageCount} pages · {formatSize(project.size)}
                    </p>
                    <p className="text-muted-foreground text-xs">{formatDate(project.lastOpened)}</p>
                  </div>
                  <button
                    onClick={(e) => handleDeleteRecent(project.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-all"
                    aria-label="Remove from history"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
