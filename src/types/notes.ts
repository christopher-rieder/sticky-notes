export type NoteColor = 'sun' | 'coral' | 'sand' | 'mint' | 'sky' | 'blush'

export interface StickyNote {
  readonly id: string
  readonly label: string
  readonly color: NoteColor
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly z: number
}

export interface PanOffset {
  readonly x: number
  readonly y: number
}

export interface Size {
  readonly width: number
  readonly height: number
}

export interface NoteDraft {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface BoardState {
  readonly notes: StickyNote[]
  readonly pan: PanOffset
}

export interface NotePositionCommit {
  readonly x: number
  readonly y: number
  readonly z: number
}

export interface NoteSizeCommit {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly z: number
}

export type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se'