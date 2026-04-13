// This is too bare-bones to be called a "persistence" layer, but it serves the purpose of
// loading and saving the board state to localStorage with some normalization and fallback logic.
// By centralizing this logic here, we can keep the rest of the app focused on state management
// and interactions without worrying about storage details or data integrity.

import type { BoardState, NoteColor, PanOffset, StickyNote } from '../types/notes'
import { DEFAULT_NOTE_COLOR, isNoteColor } from '../utils/noteColors'

const STORAGE_KEY = 'sticky-notes-board:v1'

const delay = (timeoutMs: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, timeoutMs)
  })

interface StoredStickyNote extends Omit<StickyNote, 'color'> {
  readonly color?: NoteColor | string
}

interface StoredBoardState {
  readonly notes: StoredStickyNote[]
  readonly pan: PanOffset
}

const fallbackState: BoardState = {
  pan: { x: -180, y: -120 },
  notes: [
    { id: 'note-1', label: 'Note 01', color: 'sun', x: 180, y: 140, width: 260, height: 220, z: 1 },
    { id: 'note-2', label: 'Note 02', color: 'mint', x: 560, y: 220, width: 280, height: 240, z: 2 },
    { id: 'note-3', label: 'Note 03', color: 'sky', x: 1010, y: 360, width: 240, height: 210, z: 3 },
  ],
}

const writeBoardState = (state: BoardState) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

const normalizeBoardState = (state: StoredBoardState): BoardState => {
  // Normalize z-indexes to ensure they are sequential and start from 1, while preserving their relative order.
  const normalizedZIndexById = new Map(
    [...state.notes]
      .sort((firstNote, secondNote) => firstNote.z - secondNote.z)
      .map((note, noteIndex) => [note.id, noteIndex + 1]),
  )

  return {
    pan: state.pan,
    notes: state.notes.map((note) => ({
      ...note,
      color: isNoteColor(note.color) ? note.color : DEFAULT_NOTE_COLOR,
      z: normalizedZIndexById.get(note.id) ?? note.z,
    })),
  }
}

export const loadBoardState = async (): Promise<BoardState> => {
  await delay(480)

  const rawState = window.localStorage.getItem(STORAGE_KEY)

  if (!rawState) {
    return normalizeBoardState(fallbackState)
  }

  try {
    const parsedState = JSON.parse(rawState) as StoredBoardState

    if (!Array.isArray(parsedState.notes) || !parsedState.pan) {
      return normalizeBoardState(fallbackState)
    }

    const normalizedState = normalizeBoardState(parsedState)

    if (JSON.stringify(normalizedState) !== JSON.stringify(parsedState)) {
      writeBoardState(normalizedState)
    }

    return normalizedState
  } catch {
    return normalizeBoardState(fallbackState)
  }
}

export const saveBoardState = async (state: BoardState): Promise<void> => {
  await delay(480)
  writeBoardState(state)
}