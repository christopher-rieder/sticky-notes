import { describe, expect, it } from 'vitest'
import {
  clamp,
  clampNotePosition,
  clampNoteSize,
  clampPan,
  getClampedCanvasLayout,
  getCanvasOverflowState,
  getRoundedPositionCommit,
  getRoundedSizeCommit,
  MIN_NOTE_WIDTH,
  MIN_NOTE_HEIGHT,
  MAX_NOTE_WIDTH,
  MAX_NOTE_HEIGHT,
} from '../utils/geometry'
import type { StickyNote, NotePositionCommit, NoteSizeCommit, Size, PanOffset } from '../types/notes'

describe('geometry', () => {
  describe('clamp', () => {
    it('returns value when within range', () => {
      expect(clamp(5, 0, 10)).toBe(5)
    })

    it('returns min when value is below range', () => {
      expect(clamp(-5, 0, 10)).toBe(0)
    })

    it('returns max when value is above range', () => {
      expect(clamp(15, 0, 10)).toBe(10)
    })

    it('handles min > max by returning min', () => {
      expect(clamp(5, 10, 5)).toBe(10)
    })
  })

  describe('clampNotePosition', () => {
    it('clamps position within canvas bounds', () => {
      const noteSize: Size = { width: 100, height: 100 }
      const canvasSize: Size = { width: 500, height: 500 }
      
      const result = clampNotePosition(450, 450, noteSize, canvasSize)
      
      expect(result).toEqual({ x: 400, y: 400 })
    })

    it('allows position at canvas edges', () => {
      const noteSize: Size = { width: 100, height: 100 }
      const canvasSize: Size = { width: 500, height: 500 }
      
      const result = clampNotePosition(400, 400, noteSize, canvasSize)
      
      expect(result).toEqual({ x: 400, y: 400 })
    })
  })

  describe('clampNoteSize', () => {
    it('clamps size to minimum', () => {
      const origin: Pick<StickyNote, 'x' | 'y'> = { x: 0, y: 0 }
      const canvasSize: Size = { width: 1000, height: 1000 }
      
      const result = clampNoteSize(50, 50, origin, canvasSize)
      
      expect(result).toEqual({ width: MIN_NOTE_WIDTH, height: MIN_NOTE_HEIGHT })
    })

    it('clamps size to maximum', () => {
      const origin: Pick<StickyNote, 'x' | 'y'> = { x: 0, y: 0 }
      const canvasSize: Size = { width: 1000, height: 1000 }
      
      const result = clampNoteSize(1000, 1000, origin, canvasSize)
      
      expect(result).toEqual({ width: MAX_NOTE_WIDTH, height: MAX_NOTE_HEIGHT })
    })

    it('respects canvas boundaries', () => {
      const origin: Pick<StickyNote, 'x' | 'y'> = { x: 400, y: 400 }
      const canvasSize: Size = { width: 500, height: 500 }
      
      const result = clampNoteSize(300, 300, origin, canvasSize)
      
      expect(result.width).toBe(MIN_NOTE_WIDTH)
      expect(result.height).toBe(MIN_NOTE_HEIGHT)
    })
  })

  describe('clampPan', () => {
    it('clamps negative pan values', () => {
      const viewportSize: Size = { width: 800, height: 600 }
      const canvasSize: Size = { width: 1000, height: 800 }
      const pan: PanOffset = { x: -300, y: -300 }
      
      const result = clampPan(pan, viewportSize, canvasSize)
      
      expect(result.x).toBe(-200)
      expect(result.y).toBe(-200)
    })

    it('clamps pan when min > max (canvas smaller than viewport)', () => {
      const viewportSize: Size = { width: 800, height: 600 }
      const canvasSize: Size = { width: 600, height: 400 }
      const pan: PanOffset = { x: 100, y: 100 }
      
      const result = clampPan(pan, viewportSize, canvasSize)
      
      expect(result.x).toBe(200)
      expect(result.y).toBe(200)
    })
  })

  describe('getClampedCanvasLayout', () => {
    it('returns default canvas size for empty notes', () => {
      const viewportSize: Size = { width: 800, height: 600 }
      const pan: PanOffset = { x: 0, y: 0 }
      const notes: StickyNote[] = []
      
      const result = getClampedCanvasLayout(notes, viewportSize, pan)
      
      expect(result.canvasSize.width).toBeGreaterThanOrEqual(800)
      expect(result.canvasSize.height).toBeGreaterThanOrEqual(600)
    })

    it('expands canvas to fit notes', () => {
      const viewportSize: Size = { width: 800, height: 600 }
      const pan: PanOffset = { x: 0, y: 0 }
      const notes: StickyNote[] = [
        { id: '1', label: 'Note 01', color: 'sun', x: 1500, y: 1000, width: 200, height: 200, z: 1 },
      ]
      
      const result = getClampedCanvasLayout(notes, viewportSize, pan)
      
      expect(result.canvasSize.width).toBeGreaterThanOrEqual(1700)
      expect(result.canvasSize.height).toBeGreaterThanOrEqual(1200)
    })
  })

  describe('getCanvasOverflowState', () => {
    it('returns no overflow when canvas fits viewport', () => {
      const viewportSize: Size = { width: 800, height: 600 }
      const canvasSize: Size = { width: 600, height: 400 }
      const pan: PanOffset = { x: 0, y: 0 }
      
      const result = getCanvasOverflowState(viewportSize, canvasSize, pan)
      
      expect(result.showsMoreLeft).toBe(false)
      expect(result.showsMoreRight).toBe(false)
      expect(result.showsMoreTop).toBe(false)
      expect(result.showsMoreBottom).toBe(false)
      expect(result.shouldShowPanHint).toBe(false)
    })

    it('returns overflow when canvas exceeds viewport', () => {
      const viewportSize: Size = { width: 800, height: 600 }
      const canvasSize: Size = { width: 1000, height: 800 }
      const pan: PanOffset = { x: 0, y: 0 }
      
      const result = getCanvasOverflowState(viewportSize, canvasSize, pan)
      
      expect(result.hasHorizontalOverflow).toBe(true)
      expect(result.hasVerticalOverflow).toBe(true)
    })

    it('detects left overflow', () => {
      const viewportSize: Size = { width: 800, height: 600 }
      const canvasSize: Size = { width: 1000, height: 600 }
      const pan: PanOffset = { x: -100, y: 0 }
      
      const result = getCanvasOverflowState(viewportSize, canvasSize, pan)
      
      expect(result.showsMoreLeft).toBe(true)
      expect(result.showsMoreRight).toBe(true)
    })

    it('detects right overflow when panned far right', () => {
      const viewportSize: Size = { width: 800, height: 600 }
      const canvasSize: Size = { width: 1000, height: 600 }
      const pan: PanOffset = { x: -50, y: 0 }
      
      const result = getCanvasOverflowState(viewportSize, canvasSize, pan)
      
      expect(result.showsMoreRight).toBe(true)
    })
  })

  describe('getRoundedPositionCommit', () => {
    it('rounds position values', () => {
      const commit: NotePositionCommit = { x: 10.6, y: 20.4, z: 1 }
      
      const result = getRoundedPositionCommit(commit)
      
      expect(result).toEqual({ x: 11, y: 20, z: 1 })
    })
  })

  describe('getRoundedSizeCommit', () => {
    it('rounds all size values', () => {
      const commit: NoteSizeCommit = { x: 10.6, y: 20.4, width: 180.9, height: 160.3, z: 1 }
      
      const result = getRoundedSizeCommit(commit)
      
      expect(result).toEqual({ x: 11, y: 20, width: 181, height: 160, z: 1 })
    })
  })
})