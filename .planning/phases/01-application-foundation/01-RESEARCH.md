# Phase 1: Application Foundation - Research

**Researched:** 2026-01-20
**Domain:** Electron + React + Vite desktop application development
**Confidence:** MEDIUM

## Summary

Research focused on determining the optimal Electron boilerplate, IPC patterns, UI architecture, error handling, and performance optimization for building a desktop TTS application on Windows. The standard approach is to use **electron-vite** (the build tool) with React 19 + TypeScript, implementing secure IPC patterns via contextBridge, and organizing the UI with a clear main/renderer process separation.

Key findings:
- **electron-vite** (build tool by alex8088) is the recommended solution over Electron Forge or electron-react-boilerplate for Vite-based projects
- IPC communication should use the invoke/handle pattern exclusively for security and simplicity
- React 19 introduces new features (ref as prop, document metadata, Actions) that simplify development
- Context isolation and sandboxing must be enabled for security
- 5-second launch requirement achievable through lazy loading and code bundling

**Primary recommendation:** Use electron-vite with React 19 + TypeScript template, implement typed IPC handlers through contextBridge, structure UI with clear feature boundaries for future phases, and use React error boundaries with centralized error display.

## Standard Stack

The established libraries/tools for Electron + React desktop applications:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| electron-vite | 2.x | Build tool wrapping Vite for Electron | Officially recommended by Vite ecosystem, handles main/preload/renderer separately, fast HMR |
| Electron | 40.0.0 | Desktop application framework | Project requirement, latest stable |
| React | 19.x | UI framework | Project requirement, latest stable with new features |
| Vite | 7.3.1 | Build tool and dev server | Project requirement, fastest development experience |
| TypeScript | 5.x | Type safety | Project requirement, reduces runtime errors |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| react-error-boundary | 4.x | Declarative error handling | Recommended over manual error boundaries (no functional component equivalent in React core) |
| electron-builder | 25.x | Packaging and distribution | Included with electron-vite, creates Windows installers |
| clsx | 2.x | Conditional className utility | Simple UI styling (alternative to larger libs) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| electron-vite | Electron Forge | Forge provides more built-in tooling (makers, publishers) but less Vite-optimized; better for complex multi-platform publishing |
| electron-vite | electron-react-boilerplate | More opinionated with Redux/React Router pre-configured, but heavier and may include unnecessary dependencies |
| electron-vite | Manual Vite setup | Full control but requires configuring main/preload/renderer builds manually, slower setup |

**Installation:**
```bash
npm create @quick-start/electron@latest
# Select: React + TypeScript template
# Or manually:
npm install electron electron-vite vite react react-dom typescript -D
```

## Architecture Patterns

### Recommended Project Structure
```
AI_VOICES/
├── electron/
│   ├── main/
│   │   ├── index.ts           # Main process entry
│   │   ├── ipc-handlers.ts    # Centralized IPC handlers
│   │   └── window.ts          # BrowserWindow creation/management
│   └── preload/
│       └── index.ts           # Context bridge API exposure
├── src/                        # Renderer process (React app)
│   ├── components/
│   │   ├── ErrorBoundary.tsx  # Global error handler
│   │   ├── Layout.tsx         # Main application layout
│   │   └── ProgressIndicator.tsx
│   ├── features/               # Feature-based organization
│   │   ├── script-input/      # Phase 2: Script input UI
│   │   ├── tts-controls/      # Phase 3: TTS configuration
│   │   ├── audio-mixing/      # Phase 4: Audio mixing UI
│   │   └── preview/           # Phase 5: Preview player
│   ├── hooks/
│   │   ├── useIPC.ts          # Type-safe IPC hook
│   │   └── useProgress.ts     # Progress state management
│   ├── types/
│   │   └── electron.d.ts      # Type definitions for window.electronAPI
│   ├── App.tsx
│   └── main.tsx
├── public/                     # Static assets
├── electron.vite.config.ts     # Vite configuration for all processes
├── package.json
└── tsconfig.json
```

### Pattern 1: Secure IPC Communication via contextBridge
**What:** Expose limited, type-safe APIs from main process to renderer through preload script
**When to use:** All main/renderer communication (this is the only secure pattern)
**Example:**
```typescript
// electron/preload/index.ts
// Source: https://www.electronjs.org/docs/latest/tutorial/ipc
import { contextBridge, ipcRenderer } from 'electron'

export interface ElectronAPI {
  // Two-way communication (preferred)
  openFile: () => Promise<string | undefined>
  convertAudio: (input: string) => Promise<{ success: boolean; error?: string }>

  // One-way notifications
  onProgressUpdate: (callback: (progress: number) => void) => void
}

contextBridge.exposeInMainWorld('electronAPI', {
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  convertAudio: (input: string) => ipcRenderer.invoke('audio:convert', input),
  onProgressUpdate: (callback) =>
    ipcRenderer.on('progress:update', (_event, value) => callback(value))
} as ElectronAPI)

// src/types/electron.d.ts
declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
```

```typescript
// electron/main/ipc-handlers.ts
// Source: https://www.electronjs.org/docs/latest/tutorial/ipc
import { ipcMain, dialog } from 'electron'

export function registerIpcHandlers() {
  // Two-way: invoke/handle pattern
  ipcMain.handle('dialog:openFile', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Audio', extensions: ['mp3', 'wav'] }]
    })
    return !canceled ? filePaths[0] : undefined
  })

  ipcMain.handle('audio:convert', async (_event, input: string) => {
    try {
      // Processing logic here
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })
}

// Usage in renderer:
const filePath = await window.electronAPI.openFile()
const result = await window.electronAPI.convertAudio(filePath)
```

### Pattern 2: React Error Boundaries for Graceful Degradation
**What:** Catch rendering errors and display user-friendly fallback UI
**When to use:** Wrap major UI sections, not individual components
**Example:**
```typescript
// src/components/ErrorBoundary.tsx
// Source: https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
import React from 'react'

interface Props {
  children: React.ReactNode
  fallback?: React.ReactNode
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
}

interface State {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log to file or analytics service
    console.error('Error caught by boundary:', error, errorInfo)
    this.props.onError?.(error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="error-container">
          <h2>Something went wrong</h2>
          <p>{this.state.error?.message}</p>
          <button onClick={() => this.setState({ hasError: false })}>
            Try Again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

// Usage in App.tsx:
function App() {
  return (
    <ErrorBoundary fallback={<ErrorFallback />}>
      <Layout>
        <ErrorBoundary fallback={<FeatureError />}>
          <ScriptInput />
        </ErrorBoundary>
        <ErrorBoundary fallback={<FeatureError />}>
          <TTSControls />
        </ErrorBoundary>
      </Layout>
    </ErrorBoundary>
  )
}
```

### Pattern 3: Progress State Management
**What:** Centralized progress tracking with React context or simple state
**When to use:** Long-running operations (10-30 seconds as per requirements)
**Example:**
```typescript
// src/hooks/useProgress.ts
import { useState, useCallback } from 'react'

export interface ProgressState {
  isLoading: boolean
  progress: number  // 0-100
  message?: string
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>({
    isLoading: false,
    progress: 0
  })

  const startProgress = useCallback((message?: string) => {
    setState({ isLoading: true, progress: 0, message })
  }, [])

  const updateProgress = useCallback((progress: number, message?: string) => {
    setState(prev => ({ ...prev, progress, message }))
  }, [])

  const completeProgress = useCallback(() => {
    setState({ isLoading: false, progress: 100 })
  }, [])

  return { state, startProgress, updateProgress, completeProgress }
}

// Usage in component:
function AudioConverter() {
  const { state, startProgress, updateProgress, completeProgress } = useProgress()

  useEffect(() => {
    window.electronAPI.onProgressUpdate((progress) => {
      updateProgress(progress, 'Converting audio...')
    })
  }, [])

  async function handleConvert() {
    startProgress('Starting conversion...')
    const result = await window.electronAPI.convertAudio(input)
    completeProgress()
  }

  return (
    <>
      {state.isLoading && (
        <ProgressIndicator
          progress={state.progress}
          message={state.message}
        />
      )}
      <button onClick={handleConvert} disabled={state.isLoading}>
        Convert
      </button>
    </>
  )
}
```

### Pattern 4: Feature-Based UI Layout
**What:** Organize UI by feature/phase rather than technical concerns
**When to use:** Applications with distinct feature areas (matches project phases)
**Example:**
```typescript
// src/components/Layout.tsx
export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-container">
      <header className="app-header">
        <h1>AI Voices</h1>
      </header>

      <main className="app-main">
        <aside className="sidebar">
          {/* Navigation for future phases */}
          <nav>
            <button>Script</button>
            <button>Voice Settings</button>
            <button>Audio Mixing</button>
            <button>Preview</button>
          </nav>
        </aside>

        <section className="content">
          {children}
        </section>
      </main>

      <footer className="app-footer">
        {/* Global progress indicator here */}
      </footer>
    </div>
  )
}
```

### Anti-Patterns to Avoid
- **Direct `require()` in renderer:** Never use Node.js APIs directly in renderer (security risk). Always use IPC through contextBridge.
- **`nodeIntegration: true`:** Enables Node.js in renderer, major security vulnerability. Use preload scripts instead.
- **Synchronous IPC (`ipcRenderer.sendSync`):** Blocks UI thread. Always use `invoke/handle` pattern.
- **Exposing full `ipcRenderer`:** Security risk. Only expose specific, validated functions via contextBridge.
- **Global error handlers without boundaries:** React errors should be caught by error boundaries, not just window.onerror.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Electron + Vite setup | Manual Vite config for main/preload/renderer | electron-vite package | Handles multi-process builds, HMR, asset optimization, and common pitfalls automatically |
| Error boundaries in functional components | Custom error catching logic | react-error-boundary library | No functional component equivalent exists in React core; library provides hooks API |
| IPC type safety | Manual type checking in handlers | TypeScript interfaces + zod validation | IPC serialization has edge cases (DOM objects, class instances fail); schema validation catches issues |
| Progress bars/spinners | Custom SVG animations | Simple CSS or lightweight lib (nprogress) | Cross-browser inconsistencies, accessibility requirements (ARIA labels) |
| File dialogs | HTML file input | Electron's dialog API via IPC | Native OS dialogs provide better UX, file filters, multi-select |
| Application packaging | Custom installers/MSI | electron-builder (included with electron-vite) | Code signing, auto-updates, Windows-specific requirements (UAC, registry) |

**Key insight:** Electron's multi-process architecture introduces subtle security and serialization issues. Using established patterns (contextBridge, invoke/handle) prevents entire classes of bugs and vulnerabilities.

## Common Pitfalls

### Pitfall 1: Context Isolation Disabled
**What goes wrong:** Security vulnerabilities when renderer can access Node.js/Electron APIs directly
**Why it happens:** Older tutorials show `nodeIntegration: true` or `contextIsolation: false` for "simplicity"
**How to avoid:** Always use default Electron security settings (context isolation enabled, node integration disabled). Use preload scripts with contextBridge for all main/renderer communication.
**Warning signs:** Direct `require('electron')` in renderer code, or TypeScript errors about missing Node.js modules in renderer

### Pitfall 2: Slow Launch Time from Eager Loading
**What goes wrong:** Application takes >5 seconds to launch, violating APP-02 requirement
**Why it happens:** Loading all dependencies and features at startup instead of lazy loading
**How to avoid:**
- Use Vite's code splitting (`React.lazy()` for components)
- Defer non-critical module loading (move `require()` inside functions)
- Bundle code to reduce `require()` overhead
- Profile with DevTools to identify bottlenecks
**Warning signs:** Many import statements in main.tsx, large initial bundle size, slow development server startup

### Pitfall 3: IPC Serialization Failures
**What goes wrong:** IPC calls fail with "object could not be cloned" errors
**Why it happens:** IPC uses Structured Clone Algorithm which can't serialize DOM elements, class instances, functions
**How to avoid:** Only pass plain objects, primitives, and arrays through IPC. Convert class instances to plain objects before sending.
**Warning signs:** Runtime errors when passing complex objects, undefined values received in handlers

### Pitfall 4: Missing Error Boundaries for Async Operations
**What goes wrong:** Errors in event handlers or async code don't trigger error boundaries
**Why it happens:** Error boundaries only catch rendering errors and errors in `startTransition` callbacks (React 19)
**How to avoid:**
- Use try/catch in async functions and event handlers
- Display errors via state updates that trigger error boundary re-render
- Or use react-error-boundary's `useErrorHandler` hook
**Warning signs:** Uncaught promise rejections, errors logged to console but UI doesn't respond

### Pitfall 5: Incorrect Main Process File Paths
**What goes wrong:** Application can't find assets or files in production build
**Why it happens:** Different path resolution in development vs production (ASAR packaging)
**How to avoid:**
- Use `app.getAppPath()` for application files
- Use `app.getPath('userData')` for user data
- electron-vite handles this automatically for renderer assets
**Warning signs:** Works in dev but fails in packaged app, file not found errors in production

### Pitfall 6: Not Handling Window Close Events
**What goes wrong:** Application doesn't clean up resources or save state on close
**Why it happens:** Default close behavior just terminates without cleanup
**How to avoid:** Listen to `window.on('close')` event and perform cleanup, or prevent close until operations complete
**Warning signs:** Data loss on close, orphaned processes, USB devices not unmounted

## Code Examples

Verified patterns from official sources:

### Basic electron.vite.config.ts
```typescript
// Source: https://github.com/alex8088/electron-vite
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  main: {
    // Main process configuration
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'electron/main/index.ts')
        }
      }
    }
  },
  preload: {
    // Preload scripts configuration
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'electron/preload/index.ts')
        }
      }
    }
  },
  renderer: {
    // Renderer process configuration (React app)
    root: '.',
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'index.html')
        }
      }
    },
    plugins: [react()]
  }
})
```

### Main Process Window Creation
```typescript
// electron/main/window.ts
// Source: https://www.electronjs.org/docs/latest/tutorial/security
import { BrowserWindow, app } from 'electron'
import { join } from 'path'

export function createMainWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      // Security best practices (these are defaults in Electron 20+)
      contextIsolation: true,        // Required for security
      nodeIntegration: false,         // Required for security
      sandbox: true                   // Additional OS-level protection
    }
  })

  // In development, load from Vite dev server
  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    // In production, load from built files
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return mainWindow
}

// electron/main/index.ts
import { app } from 'electron'
import { createMainWindow } from './window'
import { registerIpcHandlers } from './ipc-handlers'

app.whenReady().then(() => {
  registerIpcHandlers()
  createMainWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
```

### Type-Safe IPC Custom Hook
```typescript
// src/hooks/useIPC.ts
import { useCallback, useEffect, useState } from 'react'

export function useIPCInvoke<T, R>(
  channel: keyof Window['electronAPI'],
  args?: T
): { data: R | null; error: Error | null; loading: boolean; invoke: () => void } {
  const [data, setData] = useState<R | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [loading, setLoading] = useState(false)

  const invoke = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await window.electronAPI[channel](args)
      setData(result as R)
    } catch (err) {
      setError(err as Error)
    } finally {
      setLoading(false)
    }
  }, [channel, args])

  return { data, error, loading, invoke }
}
```

### Centralized Error Display
```typescript
// src/components/ErrorFallback.tsx
export function ErrorFallback({
  error,
  resetError
}: {
  error: Error
  resetError: () => void
}) {
  return (
    <div className="error-fallback">
      <div className="error-icon">⚠️</div>
      <h2>Oops! Something went wrong</h2>
      <p className="error-message">{error.message}</p>
      <div className="error-actions">
        <button onClick={resetError}>Try Again</button>
        <button onClick={() => window.electronAPI.restartApp?.()}>
          Restart Application
        </button>
      </div>
      <details className="error-details">
        <summary>Technical Details</summary>
        <pre>{error.stack}</pre>
      </details>
    </div>
  )
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| webpack-based build | Vite-based build with electron-vite | 2022-2023 | 10-20x faster dev server, instant HMR, simpler config |
| Electron Forge with webpack | electron-vite or Forge with Vite plugin | 2023-2024 | Better DX for Vite users, but Forge still valid for complex publishing |
| `contextBridge.exposeInMainWorld` manual setup | Type-safe preload patterns with TS | 2023+ | Compile-time safety for IPC calls |
| Class components for error boundaries | Still required (no functional equivalent) | No change | Must use class or react-error-boundary library |
| React 18 `forwardRef` for refs | React 19 ref as prop | Dec 2024 | Simpler component APIs, less boilerplate |
| `useFormState` hook | Renamed to `useActionState` | React 19 | Clearer naming, same functionality |

**Deprecated/outdated:**
- **electron-react-boilerplate with webpack:** Still maintained but webpack is slower than Vite; consider only if you need its specific Redux/Router setup
- **`nodeIntegration: true`:** Security anti-pattern; was common in old tutorials but should never be used
- **Remote module:** Removed in Electron 14; use IPC patterns instead
- **`ipcRenderer.sendSync`:** Blocks UI; use `invoke/handle` pattern instead

## Open Questions

Things that couldn't be fully resolved:

1. **Vite 7.3.1 compatibility with electron-vite**
   - What we know: electron-vite 2.x is designed for Vite 5-6 primarily
   - What's unclear: Whether Vite 7.3.1 (specified in requirements) has breaking changes affecting electron-vite
   - Recommendation: Test with Vite 7.3.1, fall back to Vite 6.x if compatibility issues arise. electron-vite repo should have compatibility matrix.

2. **Optimal UI framework for non-technical operator**
   - What we know: Requirements specify simple UI for non-technical operator
   - What's unclear: Whether to use a component library (Material UI, shadcn/ui) or custom CSS for maximum simplicity
   - Recommendation: Start with semantic HTML + minimal custom CSS. Add component library only if needed in later phases. Simpler = fewer dependencies = faster launch time.

3. **Auto-update strategy**
   - What we know: electron-builder supports auto-updates; electron-vite includes electron-updater
   - What's unclear: Whether auto-updates are required for Phase 1 or later phases
   - Recommendation: Defer to Phase 6 (USB transfer already implies standalone deployment). Document update mechanism if needed.

4. **State management necessity**
   - What we know: React Context API available, zustand/redux are alternatives
   - What's unclear: Whether app complexity warrants global state management
   - Recommendation: Start with React's built-in state (useState, Context for theme/errors). Phase 4 audio mixing may need zustand for complex state.

## Sources

### Primary (HIGH confidence)
- [Electron Official Documentation - IPC Tutorial](https://www.electronjs.org/docs/latest/tutorial/ipc) - IPC patterns, security best practices
- [Electron Official Documentation - Security](https://www.electronjs.org/docs/latest/tutorial/security) - Context isolation, sandboxing, security checklist
- [Electron Official Documentation - Performance](https://www.electronjs.org/docs/latest/tutorial/performance) - Launch time optimization, profiling
- [React Official Documentation - Error Boundaries](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary) - Error handling patterns
- [React 19 Release Blog](https://react.dev/blog/2024/12/05/react-19) - New features, breaking changes, migration guide
- [electron-vite GitHub Repository](https://github.com/alex8088/electron-vite) - Build tool configuration, features
- [electron-vite-react Template](https://github.com/electron-vite/electron-vite-react) - Project structure, setup patterns

### Secondary (MEDIUM confidence)
- [Electron Forge Official Site](https://www.electronforge.io/) - Alternative tooling comparison

### Tertiary (LOW confidence)
- WebSearch results for ecosystem comparisons (boilerplate choices, state management)
- Community patterns for UI layout (requires validation with actual implementation)

## Metadata

**Confidence breakdown:**
- Standard stack: MEDIUM - electron-vite and React 19 verified from official sources, but Vite 7.3.1 compatibility needs testing
- Architecture: HIGH - IPC patterns and security practices from official Electron documentation
- Pitfalls: HIGH - Common issues documented in official performance and security guides
- UI patterns: MEDIUM - Layout recommendations based on desktop application conventions but not project-specific validation

**Research date:** 2026-01-20
**Valid until:** 2026-02-20 (30 days - Electron/React ecosystems relatively stable)

**Notes:**
- React 19 is very recent (Dec 2024); monitor for ecosystem compatibility issues with libraries
- Electron 40.0.0 is latest stable; security updates frequent, stay current
- electron-vite actively maintained but smaller community than Electron Forge; evaluate based on project needs
