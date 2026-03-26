import { useState, useCallback, useRef } from 'react'
import { PDFState, TextAnnotation, SignatureStamp, ToolMode } from '../types/pdf'
import { applyAnnotations, reorderPages, deletePages, downloadPDF } from '../lib/pdfEditor'
import { saveRecentProject } from '../lib/db'
import { getPDFPageCount, getAllPageThumbnails } from '../lib/pdfEngine'
import { toast } from 'react-hot-toast'

const DEFAULT_STATE: PDFState = {
  fileName: '',
  originalData: new ArrayBuffer(0),
  currentData: new ArrayBuffer(0),
  pageCount: 0,
  pageOrder: [],
  deletedPages: [],
  annotations: [],
  signatures: [],
  isDirty: false,
}

export function usePDFEditor() {
  const [pdfState, setPdfState] = useState<PDFState>(DEFAULT_STATE)
  const [currentPage, setCurrentPage] = useState(1)
  const [toolMode, setToolMode] = useState<ToolMode>('select')
  const [zoom, setZoom] = useState(1.5)
  const [isLoading, setIsLoading] = useState(false)
  const [thumbnails, setThumbnails] = useState<string[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadPDF = useCallback(async (file: File) => {
    setIsLoading(true)
    try {
      const rawBuffer = await file.arrayBuffer()
      // Copy immediately — PDF.js may detach the original ArrayBuffer
      const originalData = rawBuffer.slice(0)
      const currentData = rawBuffer.slice(0)
      const pageCount = await getPDFPageCount(originalData.slice(0))
      
      const state: PDFState = {
        fileName: file.name,
        originalData,
        currentData,
        pageCount,
        pageOrder: Array.from({ length: pageCount }, (_, i) => i),
        deletedPages: [],
        annotations: [],
        signatures: [],
        isDirty: false,
      }
      
      setPdfState(state)
      setCurrentPage(1)
      
      // Generate thumbnails in background — pass a fresh copy
      const thumbs = await getAllPageThumbnails(currentData.slice(0))
      setThumbnails(thumbs)
      
      // Save to recent projects
      await saveRecentProject({
        id: `${file.name}-${Date.now()}`,
        name: file.name,
        size: file.size,
        pageCount,
        lastOpened: Date.now(),
        thumbnail: thumbs[0],
      })
      
      toast.success(`Loaded "${file.name}" — ${pageCount} pages`)
    } catch (err) {
      toast.error('Failed to load PDF. Please try another file.')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const addTextAnnotation = useCallback((annotation: TextAnnotation) => {
    setPdfState(prev => ({
      ...prev,
      annotations: [...prev.annotations, annotation],
      isDirty: true,
    }))
  }, [])

  const updateTextAnnotation = useCallback((id: string, updates: Partial<TextAnnotation>) => {
    setPdfState(prev => ({
      ...prev,
      annotations: prev.annotations.map(a => a.id === id ? { ...a, ...updates } : a),
      isDirty: true,
    }))
  }, [])

  const removeTextAnnotation = useCallback((id: string) => {
    setPdfState(prev => ({
      ...prev,
      annotations: prev.annotations.filter(a => a.id !== id),
      isDirty: true,
    }))
  }, [])

  const addSignatureStamp = useCallback((stamp: SignatureStamp) => {
    setPdfState(prev => ({
      ...prev,
      signatures: [...prev.signatures, stamp],
      isDirty: true,
    }))
  }, [])

  const removeSignatureStamp = useCallback((id: string) => {
    setPdfState(prev => ({
      ...prev,
      signatures: prev.signatures.filter(s => s.id !== id),
      isDirty: true,
    }))
  }, [])

  const reorderPagesByDrag = useCallback((newOrder: number[]) => {
    setThumbnails(prev => newOrder.map(i => prev[i]))
    setPdfState(prev => ({
      ...prev,
      pageOrder: newOrder,
      isDirty: true,
    }))
  }, [])

  const deletePage = useCallback((pageIndex: number) => {
    setPdfState(prev => {
      const newOrder = prev.pageOrder.filter(i => i !== pageIndex)
      return {
        ...prev,
        pageOrder: newOrder,
        deletedPages: [...prev.deletedPages, pageIndex],
        annotations: prev.annotations.filter(a => a.pageIndex !== pageIndex),
        signatures: prev.signatures.filter(s => s.pageIndex !== pageIndex),
        isDirty: true,
      }
    })
    setThumbnails(prev => {
      const currentOrder = pdfState.pageOrder
      return currentOrder.filter(i => i !== pageIndex).map(i => prev[i])
    })
    toast.success('Page deleted')
  }, [pdfState.pageOrder])

  const finalize = useCallback(async () => {
    if (!pdfState.currentData.byteLength) return
    setIsLoading(true)
    const toastId = toast.loading('Compiling PDF…')
    try {
      // Step 1: Apply page reorder/deletions
      let data = pdfState.currentData
      
      if (pdfState.isDirty || pdfState.pageOrder.some((v, i) => v !== i)) {
        data = await reorderPages(data, pdfState.pageOrder)
      }
      
      // Step 2: Map annotations to new page indices after reorder
      const indexMap = new Map(pdfState.pageOrder.map((orig, newIdx) => [orig, newIdx]))
      
      const mappedAnnotations = pdfState.annotations
        .filter(a => pdfState.pageOrder.includes(a.pageIndex))
        .map(a => ({
          ...a,
          fontFamily: a.fontFamily ?? 'Helvetica',
          bold: a.bold ?? false,
          italic: a.italic ?? false,
          pageIndex: indexMap.get(a.pageIndex) ?? a.pageIndex,
          // Convert yCanvas (top-left) to pdf y (bottom-left)
          // Small offset so baseline sits correctly: fontSize/points mapped to page fraction
          y: 1 - a.yCanvas - (a.fontSize / 600),
        }))
      
      const mappedSignatures = pdfState.signatures
        .filter(s => pdfState.pageOrder.includes(s.pageIndex))
        .map(s => ({
          ...s,
          pageIndex: indexMap.get(s.pageIndex) ?? s.pageIndex,
          // Convert canvas y (top-left) to pdf y (bottom-left)
          y: 1 - s.y - s.height,
        }))
      
      // Step 3: Apply text & signatures
      const finalData = await applyAnnotations(data, mappedAnnotations, mappedSignatures)
      
      // Step 4: Download
      const outputName = pdfState.fileName.replace('.pdf', '') + '_edited.pdf'
      downloadPDF(finalData, outputName)
      
      toast.dismiss(toastId)
      toast.success('PDF downloaded!')
    } catch (err) {
      toast.dismiss(toastId)
      toast.error('Failed to compile PDF.')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }, [pdfState])

  const reset = useCallback(() => {
    setPdfState(DEFAULT_STATE)
    setCurrentPage(1)
    setThumbnails([])
    setToolMode('select')
  }, [])

  return {
    pdfState,
    currentPage,
    setCurrentPage,
    toolMode,
    setToolMode,
    zoom,
    setZoom,
    isLoading,
    thumbnails,
    fileInputRef,
    loadPDF,
    addTextAnnotation,
    updateTextAnnotation,
    removeTextAnnotation,
    addSignatureStamp,
    removeSignatureStamp,
    reorderPagesByDrag,
    deletePage,
    finalize,
    reset,
  }
}
