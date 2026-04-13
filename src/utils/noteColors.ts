import type { NoteColor } from '../types/notes'

export const NOTE_COLORS: NoteColor[] = [
  'sun',
  'coral',
  'sand',
  'mint',
  'sky',
  'blush',
]

export const DEFAULT_NOTE_COLOR: NoteColor = 'sun'

export const isNoteColor = (value: unknown): value is NoteColor =>
  typeof value === 'string' && NOTE_COLORS.includes(value as NoteColor)

export const getNoteColorTones = (noteColor: NoteColor) => {
  switch (noteColor) {
    case 'sun':
      return { top: '#f6df72', bottom: '#efc75c' }
    case 'coral':
      return { top: '#f8bf88', bottom: '#ef9d65' }
    case 'sand':
      return { top: '#f3d19e', bottom: '#e4b779' }
    case 'mint':
      return { top: '#cbe7b4', bottom: '#a8d285' }
    case 'sky':
      return { top: '#b8dcf6', bottom: '#89bbeb' }
    case 'blush':
      return { top: '#efc3cc', bottom: '#de95a7' }
  }
}
