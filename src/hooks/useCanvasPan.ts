import type { MutableRefObject, PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { useRef } from 'react'

import type { PanOffset, Size } from '../types/notes'
import { setDataFlag, setGlobalPointerMode, setTransform } from '../utils/dom'
import { clampPan } from '../utils/geometry'

interface UseCanvasPanOptions {
  readonly viewportRef: RefObject<HTMLDivElement | null>
  readonly planeRef: RefObject<HTMLDivElement | null>
  readonly panRef: MutableRefObject<PanOffset>
  readonly canvasSize: Size
  readonly onPanCommit: (pan: PanOffset) => void
}

interface PanSession {
  readonly startClientX: number
  readonly startClientY: number
  readonly startPan: PanOffset
  readonly viewportSize: Size
  nextPan: PanOffset
}


// The useCanvasPan hook manages the panning interaction for the sticky notes board. It tracks
// pointer events to calculate the pan offset, applies the pan transformation to the canvas,
// and commits the final pan state when the interaction ends. The hook ensures smooth panning by
// using requestAnimationFrame and clamps the pan to prevent excessive movement beyond the canvas
// boundaries.
// Here we use refs and RequestAnimationFrame instead of state to ensure that the pan updates are
// performant and do not cause unnecessary re-renders during the interaction.
export const useCanvasPan = ({
  viewportRef,
  planeRef,
  panRef,
  canvasSize,
  onPanCommit,
}: UseCanvasPanOptions) => {
  const sessionRef = useRef<PanSession | null>(null)
  const frameRef = useRef<number | null>(null)

  const clearFrame = () => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
  }

  const applyPan = (nextPan: PanOffset) => {
    const planeElement = planeRef.current

    if (!planeElement) {
      return
    }

    clearFrame()
    frameRef.current = window.requestAnimationFrame(() => {
      setTransform(planeElement, nextPan.x, nextPan.y)
      frameRef.current = null
    })
  }

  const handlePointerMove = (event: PointerEvent) => {
    const activeSession = sessionRef.current

    if (!activeSession) {
      return
    }

    event.preventDefault()

    const deltaX = event.clientX - activeSession.startClientX
    const deltaY = event.clientY - activeSession.startClientY
    const unclampedPan = {
      x: activeSession.startPan.x + deltaX,
      y: activeSession.startPan.y + deltaY,
    }

    activeSession.nextPan = clampPan(unclampedPan, activeSession.viewportSize, canvasSize)
    applyPan(activeSession.nextPan)
  }

  const endPan = () => {
    const viewportElement = viewportRef.current
    const activeSession = sessionRef.current

    if (!activeSession) {
      return
    }

    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('pointerup', handlePointerUp)
    window.removeEventListener('pointercancel', handlePointerUp)
    setDataFlag(viewportElement, 'panning', false)
    setGlobalPointerMode(null)
    clearFrame()
    sessionRef.current = null
    panRef.current = activeSession.nextPan
    onPanCommit(activeSession.nextPan)
  }

  const handlePointerUp = () => {
    endPan()
  }

  const handlePanPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const viewportElement = viewportRef.current
    const targetElement = event.target instanceof HTMLElement ? event.target : null
    const isInteractiveTarget =
      targetElement?.closest('[data-note-root="true"], [data-resize-handle="true"]') !== null

    if (
      event.button !== 0 ||
      isInteractiveTarget ||
      !viewportElement
    ) {
      return
    }

    sessionRef.current = {
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPan: panRef.current,
      viewportSize: {
        width: viewportElement.clientWidth,
        height: viewportElement.clientHeight,
      },
      nextPan: panRef.current,
    }

    setDataFlag(viewportElement, 'panning', true)
    setGlobalPointerMode('grabbing')
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
  }

  return {
    handlePanPointerDown,
  }
}