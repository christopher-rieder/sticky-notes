import { memo, useState } from 'react'

import type { NoteColor, ResizeCorner, StickyNote } from '../types/notes'
import { getNoteColorTones, NOTE_COLORS } from '../utils/noteColors'
import styles from './NoteCard.module.scss'

interface NoteCardProps {
  readonly note: StickyNote
  readonly onRegisterElement: (noteId: string, element: HTMLElement | null) => void
  readonly onDragPointerDown: (noteId: string, event: React.PointerEvent<HTMLElement>) => void
  readonly onResizePointerDown: (
    noteId: string,
    corner: ResizeCorner,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void
  readonly onColorChange: (noteId: string, noteColor: NoteColor) => void
}

const resizeCorners: ResizeCorner[] = ['nw', 'ne', 'sw', 'se']

// The NoteCard component represents an individual sticky note on the board, handling its rendering,
// drag and resize interactions, and color changes. It uses props to receive the note data and callbacks
// for interactions, and manages local state for the color picker visibility.

// the actual note dragging and resizing logic is handled in the parent component via the provided callbacks,
// keeping this component focused on rendering and interaction handling.
const NoteCardComponent = ({
  note,
  onRegisterElement,
  onDragPointerDown,
  onResizePointerDown,
  onColorChange,
}: NoteCardProps) => {
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false)
  const notePalette = getNoteColorTones(note.color)

  const handleColorButtonPointerDown = (
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault()
    event.stopPropagation()
  }

  const handleColorButtonClick = () => {
    setIsColorPickerOpen((currentOpenState) => !currentOpenState)
  }

  const handleColorOptionClick = (noteColor: NoteColor) => {
    onColorChange(note.id, noteColor)
    setIsColorPickerOpen(false)
  }

  return (
    <article
      ref={(element) => onRegisterElement(note.id, element)}
      className={styles.card}
      data-note-root="true"
      onPointerDown={(event) => onDragPointerDown(note.id, event)}
      style={{
        transform: `translate(${note.x}px, ${note.y}px)`,
        width: `${note.width}px`,
        height: `${note.height}px`,
        zIndex: note.z,
        ['--note-top' as string]: notePalette.top,
        ['--note-bottom' as string]: notePalette.bottom,
      }}
    >
      <div className={styles.colorToolbar}>
        <button
          type="button"
          className={styles.colorButton}
          aria-label={`Change ${note.label} color`}
          aria-expanded={isColorPickerOpen}
          onPointerDown={handleColorButtonPointerDown}
          onClick={handleColorButtonClick}
        >
          Color
        </button>

        {isColorPickerOpen ? (
          <div className={styles.colorPopover} onPointerDown={(event) => event.stopPropagation()}>
            {NOTE_COLORS.map((noteColor) => {
              const colorTones = getNoteColorTones(noteColor)

              return (
                <button
                  key={noteColor}
                  type="button"
                  className={`${styles.colorSwatch} ${note.color === noteColor ? styles.colorSwatchActive : ''}`}
                  aria-label={`Set ${note.label} color to ${noteColor}`}
                  onPointerDown={handleColorButtonPointerDown}
                  onClick={() => handleColorOptionClick(noteColor)}
                  style={{
                    ['--swatch-top' as string]: colorTones.top,
                    ['--swatch-bottom' as string]: colorTones.bottom,
                  }}
                ></button>
              )
            })}
          </div>
        ) : null}
      </div>

      <div className={styles.handle}>
        <span className={styles.titleGroup}>
          <strong>{note.label}</strong>
          <span>Drag from anywhere</span>
        </span>
        <span className={styles.grip} aria-hidden="true">
          <span></span>
          <span></span>
          <span></span>
        </span>
      </div>

      <div className={styles.body}>
        <p>
          Position {note.x}, {note.y}
        </p>
        <p>
          Size {note.width} x {note.height}
        </p>
      </div>

      <footer className={styles.footer}>
        <span>Layer {note.z}</span>
      </footer>

      {resizeCorners.map((corner) => (
        <button
          key={corner}
          type="button"
          className={`${styles.resizeHandle} ${styles[`resizeHandle${corner.toUpperCase()}`]}`}
          data-resize-handle="true"
          onPointerDown={(event) => onResizePointerDown(note.id, corner, event)}
          aria-label={`Resize ${note.label} from ${corner.toUpperCase()} corner`}
        ></button>
      ))}

      <span className={styles.resizeCue} aria-hidden="true"></span>
    </article>
  )
}

export const NoteCard = memo(NoteCardComponent)