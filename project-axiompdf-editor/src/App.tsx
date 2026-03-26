import React from 'react'
import { Toaster } from 'react-hot-toast'
import { DropZone } from './components/DropZone'
import { Editor } from './components/Editor'
import { usePDFEditor } from './hooks/usePDFEditor'

export default function App() {
  const {
    pdfState,
    currentPage,
    setCurrentPage,
    toolMode,
    setToolMode,
    zoom,
    setZoom,
    isLoading,
    thumbnails,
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
  } = usePDFEditor()

  const hasFile = pdfState.currentData.byteLength > 0

  return (
    <>
      {hasFile ? (
        <Editor
          pdfState={pdfState}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          toolMode={toolMode}
          setToolMode={setToolMode}
          zoom={zoom}
          setZoom={setZoom}
          isLoading={isLoading}
          thumbnails={thumbnails}
          onAddTextAnnotation={addTextAnnotation}
          onUpdateAnnotation={updateTextAnnotation}
          onRemoveAnnotation={removeTextAnnotation}
          onAddSignatureStamp={addSignatureStamp}
          onRemoveSignatureStamp={removeSignatureStamp}
          onReorderPages={reorderPagesByDrag}
          onDeletePage={deletePage}
          onFinalize={finalize}
          onReset={reset}
        />
      ) : (
        <DropZone onFileLoad={loadPDF} />
      )}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'hsl(220 28% 9%)',
            color: 'hsl(210 20% 88%)',
            border: '1px solid hsl(220 20% 16%)',
            borderRadius: '8px',
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
          },
          success: {
            iconTheme: {
              primary: 'hsl(195 100% 50%)',
              secondary: 'hsl(222 35% 6%)',
            },
          },
          error: {
            iconTheme: {
              primary: 'hsl(0 80% 55%)',
              secondary: 'hsl(222 35% 6%)',
            },
          },
        }}
      />
    </>
  )
}
