import { useState } from 'react'

import type { NoteDraft } from '../types/notes'
import styles from './NoteComposer.module.scss'

interface NoteDraftFormValues {
  readonly x: string
  readonly y: string
  readonly width: string
  readonly height: string
}

interface NoteComposerProps {
  readonly noteCount: number
  readonly canvasWidth: number
  readonly canvasHeight: number
  readonly minNoteWidth: number
  readonly minNoteHeight: number
  readonly onClampCanvas: () => void
  readonly onSubmit: (draft: NoteDraft) => void
}

const defaultDraft: NoteDraft = {
  x: 24,
  y: 24,
  width: 260,
  height: 220,
}

const defaultDraftFormValues: NoteDraftFormValues = {
  x: String(defaultDraft.x),
  y: String(defaultDraft.y),
  width: String(defaultDraft.width),
  height: String(defaultDraft.height),
}


// The NoteComposer component provides a form for creating new sticky notes on the board.
// It allows users to specify the position and size of the new note, and includes buttons
// to submit the form or clamp the canvas. The component manages local state for the
// form values and calls the provided callbacks when actions are taken.
export const NoteComposer = ({
  noteCount,
  canvasWidth,
  canvasHeight,
  minNoteWidth,
  minNoteHeight,
  onClampCanvas,
  onSubmit,
}: NoteComposerProps) => {
  const [draftFormValues, setDraftFormValues] = useState<NoteDraftFormValues>(
    defaultDraftFormValues,
  )

  const handleFieldChange = (
    fieldName: keyof NoteDraftFormValues,
    nextValue: string,
  ) => {
    setDraftFormValues((currentDraftFormValues) => ({
      ...currentDraftFormValues,
      [fieldName]: nextValue,
    }))
  }

  const handleSubmit = () => {
    const nextDraft: NoteDraft = {
      x: Number(draftFormValues.x) || 0,
      y: Number(draftFormValues.y) || 0,
      width: Number(draftFormValues.width) || defaultDraft.width,
      height: Number(draftFormValues.height) || defaultDraft.height,
    }

    onSubmit(nextDraft)
  }

  return (
    <section className={styles.card}>
      <h2>New note</h2>
      <p>Create a new note of the specified size at the specified position.</p>

      <div className={styles.formGrid}>
        <label className={styles.field}>
          <span>X</span>
          <input
            type="number"
            inputMode="numeric"
            value={draftFormValues.x}
            onChange={(event) => handleFieldChange('x', event.currentTarget.value)}
          />
        </label>

        <label className={styles.field}>
          <span>Y</span>
          <input
            type="number"
            inputMode="numeric"
            value={draftFormValues.y}
            onChange={(event) => handleFieldChange('y', event.currentTarget.value)}
          />
        </label>

        <label className={styles.field}>
          <span>Width</span>
          <input
            type="number"
            inputMode="numeric"
            min={minNoteWidth}
            value={draftFormValues.width}
            onChange={(event) => handleFieldChange('width', event.currentTarget.value)}
          />
        </label>

        <label className={styles.field}>
          <span>Height</span>
          <input
            type="number"
            inputMode="numeric"
            min={minNoteHeight}
            value={draftFormValues.height}
            onChange={(event) => handleFieldChange('height', event.currentTarget.value)}
          />
        </label>
      </div>

      <div className={styles.metrics}>
        <div className={styles.metricPill}>
          <strong>{noteCount}</strong> active notes
        </div>
        <div className={styles.metricPill}>
          <strong>{canvasWidth}</strong> x <strong>{canvasHeight}</strong> canvas
        </div>
        <div className={styles.metricPill}>
          Minimum size <strong>{minNoteWidth}</strong> x <strong>{minNoteHeight}</strong>
        </div>
      </div>

      <div className={styles.footer}>
        <p className={styles.hint}>
          Values are rounded, clamped to note limits, and can expand the canvas when needed.
        </p>

        <div className={styles.actions}>
          <button type="button" className={styles.secondaryButton} onClick={onClampCanvas}>
            Clamp canvas
          </button>
          <button type="button" className={styles.submitButton} onClick={handleSubmit}>
            Create note
          </button>
        </div>
      </div>
    </section>
  )
}
