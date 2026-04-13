import type { MutableRefObject, PointerEvent as ReactPointerEvent } from 'react'
import { useRef } from 'react'

import type { NoteSizeCommit, ResizeCorner, Size, StickyNote } from '../types/notes'
import {
  setDataFlag,
  setGlobalPointerMode,
  setTransform,
  setNoteSize,
  setZIndex,
} from '../utils/dom'
import {
  MAX_NOTE_HEIGHT,
  MAX_NOTE_WIDTH,
  MIN_NOTE_HEIGHT,
  MIN_NOTE_WIDTH,
  clamp,
} from '../utils/geometry'

interface UseNoteResizeOptions {
  readonly noteElementsRef: MutableRefObject<Map<string, HTMLElement>>
  readonly canvasSize: Size
  readonly getNoteById: (noteId: string) => StickyNote | undefined
  readonly getNextZIndex: () => number
  readonly onCommit: (noteId: string, nextSize: NoteSizeCommit) => void
}

interface ResizeSession {
  readonly noteId: string
  readonly element: HTMLElement
  readonly corner: ResizeCorner
  readonly startClientX: number
  readonly startClientY: number
  readonly startX: number
  readonly startY: number
  readonly startWidth: number
  readonly startHeight: number
  readonly zIndex: number
  nextX: number
  nextY: number
  nextWidth: number
  nextHeight: number
}

interface ResizeResult {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

const cursorByCorner: Record<ResizeCorner, string> = {
  nw: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  se: 'nwse-resize',
}

// The useNoteResize hook manages the resize interaction for individual sticky notes. It tracks pointer
// events to calculate the note's new size and position based on the corner being dragged, applies visual
// feedback during resizing, and commits the final size and position when the interaction ends. By using
// refs and requestAnimationFrame, the hook ensures that resize interactions are smooth and performant
// without causing unnecessary re-renders.

// only at the end of the interaction do we commit the new size and position to state, which keeps the app
// responsive during resizing.
export const useNoteResize = ({
  noteElementsRef,
  canvasSize,
  getNoteById,
  getNextZIndex,
  onCommit,
}: UseNoteResizeOptions) => {
  const sessionRef = useRef<ResizeSession | null>(null)
  const frameRef = useRef<number | null>(null)

  const getResizeResult = (
    session: Pick<
      ResizeSession,
      'corner' | 'startHeight' | 'startWidth' | 'startX' | 'startY'
    >,
    deltaX: number,
    deltaY: number,
  ): ResizeResult => {
    const startRight = session.startX + session.startWidth
    const startBottom = session.startY + session.startHeight

    if (session.corner === 'se') {
      return {
        x: session.startX,
        y: session.startY,
        width: clamp(
          session.startWidth + deltaX,
          MIN_NOTE_WIDTH,
          Math.min(MAX_NOTE_WIDTH, canvasSize.width - session.startX),
        ),
        height: clamp(
          session.startHeight + deltaY,
          MIN_NOTE_HEIGHT,
          Math.min(MAX_NOTE_HEIGHT, canvasSize.height - session.startY),
        ),
      }
    }

    if (session.corner === 'sw') {
      const width = clamp(
        session.startWidth - deltaX,
        MIN_NOTE_WIDTH,
        Math.min(MAX_NOTE_WIDTH, startRight),
      )

      return {
        x: startRight - width,
        y: session.startY,
        width,
        height: clamp(
          session.startHeight + deltaY,
          MIN_NOTE_HEIGHT,
          Math.min(MAX_NOTE_HEIGHT, canvasSize.height - session.startY),
        ),
      }
    }

    if (session.corner === 'ne') {
      const height = clamp(
        session.startHeight - deltaY,
        MIN_NOTE_HEIGHT,
        Math.min(MAX_NOTE_HEIGHT, startBottom),
      )

      return {
        x: session.startX,
        y: startBottom - height,
        width: clamp(
          session.startWidth + deltaX,
          MIN_NOTE_WIDTH,
          Math.min(MAX_NOTE_WIDTH, canvasSize.width - session.startX),
        ),
        height,
      }
    }

    const width = clamp(
      session.startWidth - deltaX,
      MIN_NOTE_WIDTH,
      Math.min(MAX_NOTE_WIDTH, startRight),
    )
    const height = clamp(
      session.startHeight - deltaY,
      MIN_NOTE_HEIGHT,
      Math.min(MAX_NOTE_HEIGHT, startBottom),
    )

    return {
      x: startRight - width,
      y: startBottom - height,
      width,
      height,
    }
  }

  const clearFrame = () => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
  }

  const applyResizeVisual = (session: ResizeSession) => {
    clearFrame()
    frameRef.current = window.requestAnimationFrame(() => {
      setTransform(session.element, session.nextX, session.nextY)
      setNoteSize(session.element, session.nextWidth, session.nextHeight)
      frameRef.current = null
    })
  }

  const handlePointerMove = (event: PointerEvent) => {
    const activeSession = sessionRef.current

    if (!activeSession) {
      return
    }

    event.preventDefault()

    const deltaX = event.clientX - activeSession.startClientX
    const deltaY = event.clientY - activeSession.startClientY
    const nextResizeResult = getResizeResult(activeSession, deltaX, deltaY)

    activeSession.nextX = nextResizeResult.x
    activeSession.nextY = nextResizeResult.y
    activeSession.nextWidth = nextResizeResult.width
    activeSession.nextHeight = nextResizeResult.height
    applyResizeVisual(activeSession)
  }

  const endResize = () => {
    const activeSession = sessionRef.current

    if (!activeSession) {
      return
    }

    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('pointerup', handlePointerUp)
    window.removeEventListener('pointercancel', handlePointerUp)
    setGlobalPointerMode(null)
    clearFrame()
    setDataFlag(activeSession.element, 'resizing', false)
    sessionRef.current = null
    onCommit(activeSession.noteId, {
      x: activeSession.nextX,
      y: activeSession.nextY,
      width: activeSession.nextWidth,
      height: activeSession.nextHeight,
      z: activeSession.zIndex,
    })
  }

  const handlePointerUp = () => {
    endResize()
  }

  const handleResizePointerDown = (
    noteId: string,
    corner: ResizeCorner,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    const noteElement = noteElementsRef.current.get(noteId)
    const note = getNoteById(noteId)

    if (event.button !== 0 || !noteElement || !note) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    const nextZIndex = getNextZIndex()

    sessionRef.current = {
      noteId,
      element: noteElement,
      corner,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: note.x,
      startY: note.y,
      startWidth: note.width,
      startHeight: note.height,
      zIndex: nextZIndex,
      nextX: note.x,
      nextY: note.y,
      nextWidth: note.width,
      nextHeight: note.height,
    }

    setZIndex(noteElement, nextZIndex)
    setDataFlag(noteElement, 'resizing', true)
    setGlobalPointerMode(cursorByCorner[corner])
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
  }

  return {
    handleResizePointerDown,
  }
}
