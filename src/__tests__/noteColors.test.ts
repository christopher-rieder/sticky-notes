import { describe, expect, it } from 'vitest'
import { isNoteColor, getNoteColorTones, DEFAULT_NOTE_COLOR } from '../utils/noteColors'
import type { NoteColor } from '../types/notes'

describe('noteColors', () => {
  describe('isNoteColor', () => {
    it('returns true for valid note colors', () => {
      const validColors: NoteColor[] = ['sun', 'coral', 'sand', 'mint', 'sky', 'blush']
      validColors.forEach((color) => {
        expect(isNoteColor(color)).toBe(true)
      })
    })

    it('returns false for invalid note colors', () => {
      expect(isNoteColor('invalid')).toBe(false)
      expect(isNoteColor('')).toBe(false)
      expect(isNoteColor('SUN')).toBe(false)
      expect(isNoteColor(null)).toBe(false)
      expect(isNoteColor(undefined)).toBe(false)
    })
  })

  describe('getNoteColorTones', () => {
    it('returns correct tones for sun color', () => {
      const tones = getNoteColorTones('sun')
      expect(tones).toEqual({ top: '#f6df72', bottom: '#efc75c' })
    })

    it('returns correct tones for coral color', () => {
      const tones = getNoteColorTones('coral')
      expect(tones).toEqual({ top: '#f8bf88', bottom: '#ef9d65' })
    })

    it('returns correct tones for sand color', () => {
      const tones = getNoteColorTones('sand')
      expect(tones).toEqual({ top: '#f3d19e', bottom: '#e4b779' })
    })

    it('returns correct tones for mint color', () => {
      const tones = getNoteColorTones('mint')
      expect(tones).toEqual({ top: '#cbe7b4', bottom: '#a8d285' })
    })

    it('returns correct tones for sky color', () => {
      const tones = getNoteColorTones('sky')
      expect(tones).toEqual({ top: '#b8dcf6', bottom: '#89bbeb' })
    })

    it('returns correct tones for blush color', () => {
      const tones = getNoteColorTones('blush')
      expect(tones).toEqual({ top: '#efc3cc', bottom: '#de95a7' })
    })
  })

  describe('DEFAULT_NOTE_COLOR', () => {
    it('is set to sun', () => {
      expect(DEFAULT_NOTE_COLOR).toBe('sun')
    })
  })
})