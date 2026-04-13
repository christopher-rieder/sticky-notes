import type { MutableRefObject, PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { useRef } from 'react'

import type { NotePositionCommit, PanOffset, Size, StickyNote } from '../types/notes'
import {
  setDataFlag,
  setGlobalPointerMode,
  setTransform,
  setZIndex,
} from '../utils/dom'
import { clampNotePosition } from '../utils/geometry'

interface UseNoteDragOptions {
  readonly viewportRef: RefObject<HTMLDivElement | null>
  readonly trashZoneRef: RefObject<HTMLDivElement | null>
  readonly noteElementsRef: MutableRefObject<Map<string, HTMLElement>>
  readonly panRef: MutableRefObject<PanOffset>
  readonly canvasSize: Size
  readonly getNoteById: (noteId: string) => StickyNote | undefined
  readonly getNextZIndex: () => number
  readonly onCommit: (noteId: string, nextPosition: NotePositionCommit) => void
  readonly onDelete: (noteId: string) => void
}

interface DragSession {
  readonly noteId: string
  readonly element: HTMLElement
  readonly viewportRect: DOMRect
  readonly trashRect: DOMRect | null
  readonly offsetX: number
  readonly offsetY: number
  readonly width: number
  readonly height: number
  readonly zIndex: number
  nextX: number
  nextY: number
  deleteArmed: boolean
}

// The useNoteDrag hook manages the drag interaction for individual sticky notes. It tracks pointer
// events to calculate the note's new position, applies visual feedback during dragging, and commits
// the final position when the interaction ends. The hook also integrates with a "trash zone" to allow
// users to delete notes by dragging them into that area. By using refs and requestAnimationFrame,
// the hook ensures that drag interactions are smooth and performant without causing unnecessary re-renders.

// only at the end of the interaction do we commit the new position to state, which keeps the app
// responsive during dragging.
export const useNoteDrag = ({
  viewportRef,
  trashZoneRef,
  noteElementsRef,
  panRef,
  canvasSize,
  getNoteById,
  getNextZIndex,
  onCommit,
  onDelete,
}: UseNoteDragOptions) => {
  const sessionRef = useRef<DragSession | null>(null)
  const frameRef = useRef<number | null>(null)

  const isPointerWithinTrashZone = (trashRect: DOMRect | null, clientX: number, clientY: number) =>
    trashRect !== null &&
    clientX >= trashRect.left &&
    clientX <= trashRect.right &&
    clientY >= trashRect.top &&
    clientY <= trashRect.bottom

  const clearFrame = () => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
  }

  const syncTrashZone = (isArmed: boolean, isHovered: boolean) => {
    setDataFlag(trashZoneRef.current, 'armed', isArmed)
    setDataFlag(trashZoneRef.current, 'hovered', isHovered)
  }

  const applyDragVisual = (session: DragSession) => {
    clearFrame()
    frameRef.current = window.requestAnimationFrame(() => {
      setTransform(session.element, session.nextX, session.nextY)
      setDataFlag(session.element, 'delete-target', session.deleteArmed)
      frameRef.current = null
    })
  }

  const handlePointerMove = (event: PointerEvent) => {
    const activeSession = sessionRef.current

    if (!activeSession) {
      return
    }

    event.preventDefault()

    const nextPosition = clampNotePosition(
      event.clientX - activeSession.viewportRect.left - panRef.current.x - activeSession.offsetX,
      event.clientY - activeSession.viewportRect.top - panRef.current.y - activeSession.offsetY,
      {
        width: activeSession.width,
        height: activeSession.height,
      },
      canvasSize,
    )

    activeSession.nextX = nextPosition.x
    activeSession.nextY = nextPosition.y

    const isOverTrash = isPointerWithinTrashZone(
      activeSession.trashRect,
      event.clientX,
      event.clientY,
    )

    activeSession.deleteArmed = isOverTrash
    syncTrashZone(true, isOverTrash)
    applyDragVisual(activeSession)
  }

  const endDrag = () => {
    const activeSession = sessionRef.current

    if (!activeSession) {
      return
    }

    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('pointerup', handlePointerUp)
    window.removeEventListener('pointercancel', handlePointerUp)
    setGlobalPointerMode(null)
    clearFrame()
    setDataFlag(activeSession.element, 'dragging', false)
    setDataFlag(activeSession.element, 'delete-target', false)
    syncTrashZone(false, false)
    sessionRef.current = null

    if (activeSession.deleteArmed) {
      onDelete(activeSession.noteId)
      return
    }

    onCommit(activeSession.noteId, {
      x: activeSession.nextX,
      y: activeSession.nextY,
      z: activeSession.zIndex,
    })
  }

  const handlePointerUp = () => {
    endDrag()
  }

  const handleDragPointerDown = (
    noteId: string,
    event: ReactPointerEvent<HTMLElement>,
  ) => {
    const viewportElement = viewportRef.current
    const noteElement = noteElementsRef.current.get(noteId)
    const note = getNoteById(noteId)

    if (event.button !== 0 || !viewportElement || !noteElement || !note) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    const nextZIndex = getNextZIndex()
    const viewportRect = viewportElement.getBoundingClientRect()
    const pan = panRef.current
    const noteLeft = viewportRect.left + pan.x + note.x
    const noteTop = viewportRect.top + pan.y + note.y

    sessionRef.current = {
      noteId,
      element: noteElement,
      viewportRect,
      trashRect: trashZoneRef.current?.getBoundingClientRect() ?? null,
      offsetX: event.clientX - noteLeft,
      offsetY: event.clientY - noteTop,
      width: note.width,
      height: note.height,
      zIndex: nextZIndex,
      nextX: note.x,
      nextY: note.y,
      deleteArmed: false,
    }

    setZIndex(noteElement, nextZIndex)
    setDataFlag(noteElement, 'dragging', true)
    syncTrashZone(true, false)
    setGlobalPointerMode('grabbing')
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
  }

  return {
    handleDragPointerDown,
  }
}
