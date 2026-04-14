# Sticky Notes Board

A React + TypeScript + Vite application for creating and managing sticky notes on an infinite pannable canvas.

## Features

- **Create Notes** - Specify position (x, y) and dimensions (width, height) when creating notes
- **Drag & Resize** - Drag notes from anywhere; resize from any corner (NW, NE, SW, SE)
- **Auto-Expand Canvas** - Canvas grows automatically when notes are created near edges
- **Color Customization** - 6 note colors: sun (yellow), coral (orange), sand, mint (green), sky (blue), blush (pink)
- **Drag to Delete** - Drag notes to the trash zone to remove them
- **Persistent State** - Board state saves automatically to localStorage

## Tech Stack

- **React 19** - UI library with hooks and strict mode
- **TypeScript 6** - Type safety with structural typing
- **Vite 8** - Fast dev server with HMR via Rolldown
- **SCSS Modules** - Scoped styles with module federation
- **ESLint 9** - Flat config for linting

## Installation

```bash
# Install dependencies
npm install

# Start dev server with HMR
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint

# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

## Architecture

### State Management

The application uses React's built-in state management without external libraries:

- **Single Source of Truth** - `StickyNotesBoard` component holds all board state (notes, canvas size, pan offset)
- **Refs for Performance** - Interactive state (dragging, resizing) uses refs + requestAnimationFrame to avoid re-renders during pointer interactions
- **localStorage Persistence** - Board state saves to localStorage on every change

### Component Structure

```
StickyNotesBoard (main container)
├── NoteComposer (create new notes form)
└── NoteCard (individual note)
    └── Resize handles (NW, NE, SW, SE)
```

### Custom Hooks

Interactions are encapsulated in custom hooks for separation of concerns:

- **useCanvasPan** - Handles panning the canvas by dragging the background
- **useNoteDrag** - Handles dragging notes and detecting trash zone drops
- **useNoteResize** - Handles resizing notes from corners with min/max constraints

### Performance Considerations

- **Refs over State** - Interaction state uses refs instead of React state to prevent re-renders during animations
- **requestAnimationFrame** - Pan and resize updates use RAF for smooth 60fps animations
- **memo()** - NoteCard is memoized to prevent unnecessary re-renders
- **ResizeObserver** - Viewport size syncs reactively for responsive edge cue rendering

### Key Design Decisions

1. **No External State Library** - Simple apps don't need Redux/Zustand; React state + refs is sufficient
2. **No React Query** - No server communication means no need for data fetching caching
3. **Pointer Events** - Unified pointer API works for mouse, touch, and pen input
4. **CSS-in-JS via Modules** - Scoped styles prevent naming conflicts without runtime overhead
5. **localStorage** - Simple persistence without backend; works for single-user local apps
