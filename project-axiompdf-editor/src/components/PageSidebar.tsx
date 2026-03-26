import React, { useState } from 'react'
import {
  DndContext,
  closestCenter,
  DragEndEvent,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Trash2, GripVertical, FileText } from 'lucide-react'

interface PageSidebarProps {
  thumbnails: string[]
  pageOrder: number[]
  currentPage: number
  onPageSelect: (page: number) => void
  onReorder: (newOrder: number[]) => void
  onDeletePage: (pageIndex: number) => void
}

interface SortablePageItemProps {
  id: string
  originalIndex: number
  pageNum: number
  thumbnail: string
  isSelected: boolean
  onSelect: () => void
  onDelete: () => void
}

function SortablePageItem({
  id, originalIndex, pageNum, thumbnail, isSelected, onSelect, onDelete
}: SortablePageItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`page-thumb relative flex flex-col items-center gap-1 p-2 rounded-lg border cursor-pointer group ${
        isSelected
          ? 'selected border-primary bg-primary/5'
          : 'border-border bg-card hover:border-border/80'
      }`}
      onClick={onSelect}
    >
      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="drag-handle absolute top-1 left-1 p-0.5 rounded opacity-0 group-hover:opacity-60 hover:!opacity-100 text-muted-foreground z-10"
        onClick={e => e.stopPropagation()}
        aria-label="Drag to reorder"
      >
        <GripVertical className="w-3 h-3" />
      </div>

      {/* Delete button */}
      <button
        onClick={e => { e.stopPropagation(); onDelete() }}
        className="absolute top-1 right-1 p-0.5 rounded opacity-0 group-hover:opacity-60 hover:!opacity-100 hover:bg-destructive/20 hover:text-destructive text-muted-foreground transition-all z-10"
        aria-label={`Delete page ${pageNum}`}
      >
        <Trash2 className="w-3 h-3" />
      </button>

      {/* Thumbnail */}
      {thumbnail ? (
        <img
          src={thumbnail}
          alt={`Page ${pageNum}`}
          className="w-full rounded border border-border/30 bg-secondary object-contain"
          style={{ aspectRatio: '8.5/11' }}
        />
      ) : (
        <div
          className="w-full rounded border border-border/30 bg-secondary flex items-center justify-center"
          style={{ aspectRatio: '8.5/11' }}
        >
          <FileText className="w-6 h-6 text-muted-foreground" />
        </div>
      )}

      {/* Page number */}
      <span className={`text-xs font-mono tabular-nums ${isSelected ? 'text-primary' : 'text-muted-foreground'}`}>
        {pageNum}
      </span>
    </div>
  )
}

export function PageSidebar({
  thumbnails,
  pageOrder,
  currentPage,
  onPageSelect,
  onReorder,
  onDeletePage,
}: PageSidebarProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  )

  const items = pageOrder.map((origIdx, displayIdx) => ({
    id: `page-${origIdx}`,
    origIdx,
    displayIdx,
    thumbnail: thumbnails[displayIdx] ?? '',
    pageNum: displayIdx + 1,
  }))

  const handleDragStart = (event: DragStartEvent) => {
    setDraggingId(event.active.id as string)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setDraggingId(null)
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIdx = items.findIndex(item => item.id === active.id)
    const newIdx = items.findIndex(item => item.id === over.id)
    
    if (oldIdx === -1 || newIdx === -1) return
    
    const newOrder = arrayMove(pageOrder, oldIdx, newIdx)
    onReorder(newOrder)
  }

  return (
    <div className="w-36 flex-shrink-0 border-r border-border bg-panel flex flex-col">
      <div className="px-3 py-2 border-b border-border flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pages</span>
        <span className="ml-auto text-xs font-mono text-muted-foreground">{pageOrder.length}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
            {items.map(item => (
              <SortablePageItem
                key={item.id}
                id={item.id}
                originalIndex={item.origIdx}
                pageNum={item.pageNum}
                thumbnail={item.thumbnail}
                isSelected={currentPage === item.displayIdx + 1}
                onSelect={() => onPageSelect(item.displayIdx + 1)}
                onDelete={() => onDeletePage(item.origIdx)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  )
}
