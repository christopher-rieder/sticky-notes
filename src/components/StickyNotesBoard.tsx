import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { useCanvasPan } from '../hooks/useCanvasPan'
import { useNoteDrag } from '../hooks/useNoteDrag'
import { useNoteResize } from '../hooks/useNoteResize'
import { loadBoardState, saveBoardState } from '../services/boardState'
import type {
  NoteDraft,
  NoteColor,
  NotePositionCommit,
  NoteSizeCommit,
  PanOffset,
  Size,
  StickyNote,
} from '../types/notes'
import { DEFAULT_NOTE_COLOR } from '../utils/noteColors'
import {
  CANVAS_SIZE,
  MIN_NOTE_HEIGHT,
  MIN_NOTE_WIDTH,
  getCanvasOverflowState,
  getClampedCanvasLayout,
  getCreatedNoteLayout,
  getRoundedPositionCommit,
  getRoundedSizeCommit,
} from '../utils/geometry'
import { getElementClientSize, setTransform } from '../utils/dom'
import { NoteCard } from './NoteCard'
import { NoteComposer } from './NoteComposer'
import styles from './StickyNotesBoard.module.scss'

const createNoteId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `note-${Date.now()}`
}

// The StickyNotesBoard component is the main component that renders the board, manages the state of
// notes and canvas, and coordinates interactions. It uses custom hooks for handling canvas panning,
// note dragging, and note resizing, and it persists the board state to localStorage. The component
// also handles creating new notes through the NoteComposer and rendering existing notes with NoteCard components.

export const StickyNotesBoard = () => {
  const [isLoading, setIsLoading] = useState(true)
  const [canvasSize, setCanvasSize] = useState<Size>(CANVAS_SIZE)
  const [notes, setNotes] = useState<StickyNote[]>([])
  const [pan, setPan] = useState<PanOffset>({ x: 0, y: 0 })
  const [viewportSize, setViewportSize] = useState<Size>({ width: 0, height: 0 })

  const viewportRef = useRef<HTMLDivElement>(null)
  const planeRef = useRef<HTMLDivElement>(null)
  const trashZoneRef = useRef<HTMLDivElement>(null)
  const noteElementsRef = useRef(new Map<string, HTMLElement>())
  const notesRef = useRef<StickyNote[]>([])
  const panRef = useRef<PanOffset>({ x: 0, y: 0 })
  const zCounterRef = useRef(0)
  const noteCounterRef = useRef(0)
  const hasInitiallyClampedCanvasRef = useRef(false)

  useEffect(() => {
    let isCancelled = false

    void loadBoardState().then((boardState) => {
      if (isCancelled) {
        return
      }

      setNotes(boardState.notes)
      setPan(boardState.pan)
      zCounterRef.current = boardState.notes.reduce(
        (highestZIndex, note) => Math.max(highestZIndex, note.z),
        0,
      )
      noteCounterRef.current = boardState.notes.reduce((highestLabelIndex, note) => {
        const labelMatch = /^Note (\d+)$/.exec(note.label)

        if (!labelMatch) {
          return highestLabelIndex
        }

        return Math.max(highestLabelIndex, Number(labelMatch[1]))
      }, 0)
      setIsLoading(false)
    })

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    if (isLoading) {
      return
    }

    saveBoardState({ notes, pan })
  }, [isLoading, notes, pan])

  useEffect(() => {
    notesRef.current = notes
  }, [notes])

  useEffect(() => {
    panRef.current = pan
  }, [pan])

  useEffect(() => {
    const planeElement = planeRef.current

    if (!planeElement) {
      return
    }

    setTransform(planeElement, pan.x, pan.y)
  }, [pan])

  useLayoutEffect(() => {
    const viewportElement = viewportRef.current

    if (!viewportElement) {
      return
    }

    const syncViewportSize = () => {
      setViewportSize({
        width: viewportElement.clientWidth,
        height: viewportElement.clientHeight,
      })
    }

    syncViewportSize()

    const resizeObserver = new ResizeObserver(() => {
      syncViewportSize()
    })

    resizeObserver.observe(viewportElement)

    return () => {
      resizeObserver.disconnect()
    }
  }, [isLoading])

  const getNoteById = (noteId: string) =>
    notesRef.current.find((note) => note.id === noteId)

  const getNextZIndex = () => {
    zCounterRef.current += 1
    return zCounterRef.current
  }

  const getNextNoteLabel = () => {
    noteCounterRef.current += 1
    return `Note ${String(noteCounterRef.current).padStart(2, '0')}`
  }

  const registerNoteElement = (noteId: string, element: HTMLElement | null) => {
    if (!element) {
      noteElementsRef.current.delete(noteId)
      return
    }

    noteElementsRef.current.set(noteId, element)
  }

  const commitNotePosition = (noteId: string, nextPosition: NotePositionCommit) => {
    const roundedPosition = getRoundedPositionCommit(nextPosition)

    setNotes((currentNotes) =>
      currentNotes.map((note) =>
        note.id === noteId
          ? {
              ...note,
              x: roundedPosition.x,
              y: roundedPosition.y,
              z: roundedPosition.z,
            }
          : note,
      ),
    )
  }

  const commitNoteSize = (noteId: string, nextSize: NoteSizeCommit) => {
    const roundedSize = getRoundedSizeCommit(nextSize)

    setNotes((currentNotes) =>
      currentNotes.map((note) =>
        note.id === noteId
          ? {
              ...note,
              x: roundedSize.x,
              y: roundedSize.y,
              width: roundedSize.width,
              height: roundedSize.height,
              z: roundedSize.z,
            }
          : note,
      ),
    )
  }

  const updateNoteColor = (noteId: string, noteColor: NoteColor) => {
    setNotes((currentNotes) =>
      currentNotes.map((note) =>
        note.id === noteId
          ? {
              ...note,
              color: noteColor,
            }
          : note,
      ),
    )
  }

  const deleteNote = (noteId: string) => {
    noteElementsRef.current.delete(noteId)
    setNotes((currentNotes) => currentNotes.filter((note) => note.id !== noteId))
  }

  const { handlePanPointerDown } = useCanvasPan({
    viewportRef,
    planeRef,
    panRef,
    canvasSize,
    onPanCommit: setPan,
  })

  const { handleDragPointerDown } = useNoteDrag({
    viewportRef,
    trashZoneRef,
    noteElementsRef,
    panRef,
    canvasSize,
    getNoteById,
    getNextZIndex,
    onCommit: commitNotePosition,
    onDelete: deleteNote,
  })

  const { handleResizePointerDown } = useNoteResize({
    noteElementsRef,
    canvasSize,
    getNoteById,
    getNextZIndex,
    onCommit: commitNoteSize,
  })

  const handleClampCanvas = () => {
    const nextCanvasLayout = getClampedCanvasLayout(
      notes,
      getElementClientSize(viewportRef.current, canvasSize),
      pan,
    )

    setCanvasSize(nextCanvasLayout.canvasSize)
    setPan(nextCanvasLayout.pan)
  }

  useLayoutEffect(() => {
    if (isLoading || hasInitiallyClampedCanvasRef.current) {
      return
    }

    const viewportElement = viewportRef.current

    if (!viewportElement) {
      return
    }

    hasInitiallyClampedCanvasRef.current = true
    const nextCanvasLayout = getClampedCanvasLayout(
      notes,
      {
        width: viewportElement.clientWidth,
        height: viewportElement.clientHeight,
      },
      pan,
    )

    setCanvasSize(nextCanvasLayout.canvasSize)
    setPan(nextCanvasLayout.pan)
  }, [isLoading, notes, pan])

  const handleCreateNote = (draft: NoteDraft) => {
    const { nextNote, nextCanvasLayout } = getCreatedNoteLayout({
      draft,
      currentNotes: notesRef.current,
      viewportSize: getElementClientSize(viewportRef.current, canvasSize),
      pan: panRef.current,
      noteId: createNoteId(),
      noteLabel: getNextNoteLabel(),
      noteColor: DEFAULT_NOTE_COLOR,
      noteZIndex: getNextZIndex(),
    })

    setCanvasSize(nextCanvasLayout.canvasSize)
    setPan(nextCanvasLayout.pan)
    setNotes((currentNotes) => [...currentNotes, nextNote])
  }

  const orderedNotes = [...notes].sort((firstNote, secondNote) => firstNote.z - secondNote.z)
  const {
    showsMoreLeft,
    showsMoreRight,
    showsMoreTop,
    showsMoreBottom,
    shouldShowPanHint,
  } = getCanvasOverflowState(viewportSize, canvasSize, pan)

  if (isLoading) {
    return (
      <main className={styles.appShell}>
        <section className={styles.loadingState}>
          <div className={styles.loadingCard}>
            <h2>Loading board</h2>
            <p>Simulating a saved-workspace fetch before the canvas mounts.</p>
            <div className={styles.loadingBar} aria-hidden="true"></div>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className={styles.appShell}>
      <section className={styles.boardPage}>
        <div className={styles.boardHeader}>
          <NoteComposer
            noteCount={notes.length}
            canvasWidth={canvasSize.width}
            canvasHeight={canvasSize.height}
            minNoteWidth={MIN_NOTE_WIDTH}
            minNoteHeight={MIN_NOTE_HEIGHT}
            onClampCanvas={handleClampCanvas}
            onSubmit={handleCreateNote}
          />
        </div>

        <section className={styles.canvasCard}>
          <div className={styles.canvasToolbar}>
            <div>
              <h2>Interaction canvas</h2>
              <p>Notes stay inside the board, and creating a note can expand the canvas when needed.</p>
            </div>

            <div className={styles.legend} aria-hidden="true">
              <div className={styles.legendChip}>
                <span className={styles.legendSwatch} style={{ color: '#9c4326' }}></span>
                Pan background
              </div>
              <div className={styles.legendChip}>
                <span className={styles.legendSwatch} style={{ color: '#d3742b' }}></span>
                Drag from anywhere
              </div>
              <div className={styles.legendChip}>
                <span className={styles.legendSwatch} style={{ color: '#7a2823' }}></span>
                Drop into trash
              </div>
            </div>
          </div>

          <div
            ref={viewportRef}
            className={styles.canvasViewport}
            onPointerDown={handlePanPointerDown}
          >
            {shouldShowPanHint ? (
              <div className={styles.panHint} aria-hidden="true">
                Pan to explore
              </div>
            ) : null}

            {showsMoreLeft ? (
              <div className={`${styles.edgeCue} ${styles.edgeCueLeft}`} aria-hidden="true" />
            ) : null}
            {showsMoreRight ? (
              <div className={`${styles.edgeCue} ${styles.edgeCueRight}`} aria-hidden="true" />
            ) : null}
            {showsMoreTop ? (
              <div className={`${styles.edgeCue} ${styles.edgeCueTop}`} aria-hidden="true" />
            ) : null}
            {showsMoreBottom ? (
              <div className={`${styles.edgeCue} ${styles.edgeCueBottom}`} aria-hidden="true" />
            ) : null}

            <div
              ref={planeRef}
              className={styles.canvasPlane}
              style={{ width: `${canvasSize.width}px`, height: `${canvasSize.height}px` }}
            >
              {orderedNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onColorChange={updateNoteColor}
                  onRegisterElement={registerNoteElement}
                  onDragPointerDown={handleDragPointerDown}
                  onResizePointerDown={handleResizePointerDown}
                />
              ))}
            </div>

            <aside ref={trashZoneRef} className={styles.trashZone} aria-hidden="true">
              <strong>Trash zone</strong>
              <span>Drop a dragged note here to remove it.</span>
            </aside>
          </div>
        </section>
      </section>
    </main>
  )
}
