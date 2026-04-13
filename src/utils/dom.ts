import type { Size } from '../types/notes'

// We use direct DOM manipulation for note dragging, resizing, and panning to ensure smooth 60fps
// interactions without being affected by React's render cycle. These utilities provide a thin
// abstraction over common DOM operations needed for those interactions, like setting transforms,
// sizes, z-index, and data attributes for interaction states. By centralizing these operations
// here, we can keep the interaction logic in hooks focused on behavior while ensuring
// consistent DOM updates across the app.
export const setTransform = (element: HTMLElement, x: number, y: number) => {
  element.style.transform = `translate(${x}px, ${y}px)`
}

export const getElementClientSize = (
  element: HTMLElement | null,
  fallbackSize: Size,
): Size => ({
  width: element?.clientWidth ?? fallbackSize.width,
  height: element?.clientHeight ?? fallbackSize.height,
})

export const setNoteSize = (element: HTMLElement, width: number, height: number) => {
  element.style.width = `${width}px`
  element.style.height = `${height}px`
}

export const setZIndex = (element: HTMLElement, zIndex: number) => {
  element.style.zIndex = String(zIndex)
}

export const setDataFlag = (element: HTMLElement | null, flagName: string, isActive: boolean) => {
  if (!element) {
    return
  }

  if (isActive) {
    element.setAttribute(`data-${flagName}`, 'true')
    return
  }

  element.removeAttribute(`data-${flagName}`)
}

export const setGlobalPointerMode = (cursor: string | null) => {
  if (cursor === null) {
    document.body.removeAttribute('data-pointer-mode')
    document.body.style.removeProperty('--board-pointer-cursor')
    return
  }

  document.body.setAttribute('data-pointer-mode', 'active')
  document.body.style.setProperty('--board-pointer-cursor', cursor)
}
