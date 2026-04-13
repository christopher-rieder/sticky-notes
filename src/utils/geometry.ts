// Utility functions for geometry calculations related to sticky notes, including clamping positions
// and sizes, calculating canvas layout, and rounding commits.

import type { NoteDraft, NotePositionCommit, NoteSizeCommit, PanOffset, Size, StickyNote } from '../types/notes'

export const MIN_NOTE_WIDTH = 180
export const MIN_NOTE_HEIGHT = 160
export const MAX_NOTE_WIDTH = 640
export const MAX_NOTE_HEIGHT = 480
export const CANVAS_SIZE: Size = {
  width: 2200,
  height: 1400,
}
const CANVAS_CLAMP_PADDING = 64

export const clamp = (value: number, min: number, max: number) => {
  if (min > max) {
    return min
  }

  return Math.min(Math.max(value, min), max)
}

export const clampNotePosition = (
  x: number,
  y: number,
  noteSize: Size,
  canvasSize: Size,
) => ({
  x: clamp(x, 0, canvasSize.width - noteSize.width),
  y: clamp(y, 0, canvasSize.height - noteSize.height),
})

export const clampNoteSize = (
  width: number,
  height: number,
  origin: Pick<StickyNote, 'x' | 'y'>,
  canvasSize: Size,
) => ({
  width: clamp(width, MIN_NOTE_WIDTH, Math.min(MAX_NOTE_WIDTH, canvasSize.width - origin.x)),
  height: clamp(
    height,
    MIN_NOTE_HEIGHT,
    Math.min(MAX_NOTE_HEIGHT, canvasSize.height - origin.y),
  ),
})

export const clampPan = (pan: PanOffset, viewportSize: Size, canvasSize: Size): PanOffset => ({
  x: clamp(pan.x, viewportSize.width - canvasSize.width, 0),
  y: clamp(pan.y, viewportSize.height - canvasSize.height, 0),
})

// Calculates the required canvas size and adjusted pan to ensure all notes fit within the canvas
// and are visible within the viewport.
export const getClampedCanvasLayout = (
  notes: StickyNote[],
  viewportSize: Size,
  pan: PanOffset,
) => {
  const requiredSize = notes.reduce(
    (currentRequiredSize, note) => ({
      width: Math.max(currentRequiredSize.width, note.x + note.width + CANVAS_CLAMP_PADDING),
      height: Math.max(currentRequiredSize.height, note.y + note.height + CANVAS_CLAMP_PADDING),
    }),
    {
      width: CANVAS_CLAMP_PADDING,
      height: CANVAS_CLAMP_PADDING,
    },
  )
  const canvasSize = {
    width: Math.max(viewportSize.width, Math.round(requiredSize.width)),
    height: Math.max(viewportSize.height, Math.round(requiredSize.height)),
  }

  return {
    canvasSize,
    pan: clampPan(pan, viewportSize, canvasSize),
  }
}

// Rounding and clamping the draft values to ensure the created note fits within the
// canvas and adheres to size limits.
export const getCanvasOverflowState = (
  viewportSize: Size,
  canvasSize: Size,
  pan: PanOffset,
) => {
  const hasMeasuredViewport = viewportSize.width > 0 && viewportSize.height > 0
  const hasHorizontalOverflow = hasMeasuredViewport && canvasSize.width > viewportSize.width
  const hasVerticalOverflow = hasMeasuredViewport && canvasSize.height > viewportSize.height

  return {
    hasMeasuredViewport,
    hasHorizontalOverflow,
    hasVerticalOverflow,
    showsMoreLeft: hasHorizontalOverflow && pan.x < 0,
    showsMoreRight: hasHorizontalOverflow && pan.x > viewportSize.width - canvasSize.width,
    showsMoreTop: hasVerticalOverflow && pan.y < 0,
    showsMoreBottom: hasVerticalOverflow && pan.y > viewportSize.height - canvasSize.height,
    shouldShowPanHint: hasMeasuredViewport && (hasHorizontalOverflow || hasVerticalOverflow),
  }
}

interface CreateNoteLayoutOptions {
  readonly draft: NoteDraft
  readonly currentNotes: StickyNote[]
  readonly viewportSize: Size
  readonly pan: PanOffset
  readonly noteId: string
  readonly noteLabel: string
  readonly noteColor: StickyNote['color']
  readonly noteZIndex: number
}

// Calculates the layout for a new note based on the provided draft, current notes, viewport size, and pan.
// It ensures the new note fits within the canvas, potentially expanding the canvas size if needed, and
// returns both the new note layout and the updated canvas layout.
export const getCreatedNoteLayout = ({
  draft,
  currentNotes,
  viewportSize,
  pan,
  noteId,
  noteLabel,
  noteColor,
  noteZIndex,
}: CreateNoteLayoutOptions) => {
  const requestedX = Math.max(0, Math.round(draft.x))
  const requestedY = Math.max(0, Math.round(draft.y))
  const requestedWidth = clamp(Math.round(draft.width), MIN_NOTE_WIDTH, MAX_NOTE_WIDTH)
  const requestedHeight = clamp(Math.round(draft.height), MIN_NOTE_HEIGHT, MAX_NOTE_HEIGHT)
  const expandedCanvasSize = getClampedCanvasLayout(
    [
      ...currentNotes,
      {
        id: 'pending-note',
        label: 'Pending note',
        color: noteColor,
        x: requestedX,
        y: requestedY,
        width: requestedWidth,
        height: requestedHeight,
        z: 0,
      },
    ],
    viewportSize,
    pan,
  ).canvasSize
  const nextNoteSize = clampNoteSize(
    requestedWidth,
    requestedHeight,
    {
      x: requestedX,
      y: requestedY,
    },
    expandedCanvasSize,
  )
  const nextPosition = clampNotePosition(
    requestedX,
    requestedY,
    nextNoteSize,
    expandedCanvasSize,
  )
  const nextNote: StickyNote = {
    id: noteId,
    label: noteLabel,
    color: noteColor,
    x: nextPosition.x,
    y: nextPosition.y,
    width: nextNoteSize.width,
    height: nextNoteSize.height,
    z: noteZIndex,
  }

  return {
    nextNote,
    nextCanvasLayout: getClampedCanvasLayout(
      [...currentNotes, nextNote],
      viewportSize,
      pan,
    ),
  }
}

export const getRoundedPositionCommit = (nextPosition: NotePositionCommit): NotePositionCommit => ({
  x: Math.round(nextPosition.x),
  y: Math.round(nextPosition.y),
  z: nextPosition.z,
})

export const getRoundedSizeCommit = (nextSize: NoteSizeCommit): NoteSizeCommit => ({
  x: Math.round(nextSize.x),
  y: Math.round(nextSize.y),
  width: Math.round(nextSize.width),
  height: Math.round(nextSize.height),
  z: nextSize.z,
})