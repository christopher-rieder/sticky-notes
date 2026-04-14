import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { NoteComposer } from '../components/NoteComposer'

describe('NoteComposer', () => {
  const defaultProps = {
    noteCount: 0,
    canvasWidth: 2200,
    canvasHeight: 1400,
    minNoteWidth: 180,
    minNoteHeight: 160,
    onClampCanvas: vi.fn(),
    onSubmit: vi.fn(),
  }

  it('renders the component with initial values', () => {
    render(<NoteComposer {...defaultProps} />)

    expect(screen.getByText('New note')).toBeDefined()
    expect(screen.getByRole('heading', { name: 'New note' })).toBeDefined()
  })

  it('displays note count correctly', () => {
    render(<NoteComposer {...defaultProps} noteCount={5} />)

    const noteCountElement = screen.getByText((content, element) => {
      return element?.textContent === '5 active notes'
    })
    expect(noteCountElement).toBeDefined()
  })

  it('calls onSubmit with draft values when Create note is clicked', () => {
    render(<NoteComposer {...defaultProps} />)

    const createButton = screen.getByText('Create note')
    fireEvent.click(createButton)

    expect(defaultProps.onSubmit).toHaveBeenCalledWith({
      x: 24,
      y: 24,
      width: 260,
      height: 220,
    })
  })

  it('calls onClampCanvas when Clamp canvas is clicked', () => {
    render(<NoteComposer {...defaultProps} />)

    const clampButton = screen.getByText('Clamp canvas')
    fireEvent.click(clampButton)

    expect(defaultProps.onClampCanvas).toHaveBeenCalled()
  })

  it('updates form values when inputs change', () => {
    render(<NoteComposer {...defaultProps} />)

    const xInput = screen.getAllByRole('spinbutton')[0]
    fireEvent.change(xInput, { target: { value: '100' } })

    const yInput = screen.getAllByRole('spinbutton')[1]
    fireEvent.change(yInput, { target: { value: '200' } })

    const createButton = screen.getByText('Create note')
    fireEvent.click(createButton)

    expect(defaultProps.onSubmit).toHaveBeenCalledWith({
      x: 100,
      y: 200,
      width: 260,
      height: 220,
    })
  })
})