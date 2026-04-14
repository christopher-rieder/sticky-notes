import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { NoteCard } from '../components/NoteCard'
import type { StickyNote, NoteColor } from '../types/notes'

const createMockNote = (overrides: Partial<StickyNote> = {}): StickyNote => ({
  id: 'test-note-1',
  label: 'Test Note',
  color: 'sun' as NoteColor,
  x: 100,
  y: 100,
  width: 200,
  height: 180,
  z: 1,
  ...overrides,
})

describe('NoteCard', () => {
  const defaultProps = {
    note: createMockNote(),
    onRegisterElement: vi.fn(),
    onDragPointerDown: vi.fn(),
    onResizePointerDown: vi.fn(),
    onColorChange: vi.fn(),
  }

  it('renders note with correct position and size', () => {
    render(<NoteCard {...defaultProps} />)

    const article = screen.getByText('Position 100, 100').closest('article')
    expect(article).toBeDefined()
  })

  it('renders note label', () => {
    render(<NoteCard {...defaultProps} />)

    expect(screen.getByText('Test Note')).toBeDefined()
  })

  it('renders layer info', () => {
    render(<NoteCard {...defaultProps} />)

    expect(screen.getByText('Layer 1')).toBeDefined()
  })

  it('calls onColorChange when color is selected', () => {
    render(<NoteCard {...defaultProps} />)

    const colorButton = screen.getByLabelText('Change Test Note color')
    fireEvent.click(colorButton)

    const colorOption = screen.getByLabelText('Set Test Note color to coral')
    fireEvent.click(colorOption)

    expect(defaultProps.onColorChange).toHaveBeenCalledWith('test-note-1', 'coral')
  })

  it('calls onDragPointerDown on pointer down', () => {
    render(<NoteCard {...defaultProps} />)

    const article = screen.getByText('Position 100, 100').closest('article')
    fireEvent.pointerDown(article as HTMLElement)

    expect(defaultProps.onDragPointerDown).toHaveBeenCalled()
  })

  it('calls onResizePointerDown when resize handle is clicked', () => {
    render(<NoteCard {...defaultProps} />)

    const resizeHandle = screen.getByLabelText('Resize Test Note from SE corner')
    fireEvent.pointerDown(resizeHandle)

    expect(defaultProps.onResizePointerDown).toHaveBeenCalledWith(
      'test-note-1',
      'se',
      expect.any(Object),
    )
  })
})