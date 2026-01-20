# Architecture Patterns: Web-Based Audio Generation with TTS

**Domain:** Local web application for professional audio announcements
**Researched:** 2026-01-20
**Confidence:** MEDIUM

## Recommended Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     ELECTRON APPLICATION                         │
├──────────────────────────┬──────────────────────────────────────┤
│   RENDERER PROCESS       │      MAIN PROCESS                    │
│   (Web UI + Audio)       │      (Node.js Backend)               │
│                          │                                      │
│  ┌──────────────────┐   │   ┌─────────────────────┐           │
│  │  React/Vue UI    │   │   │  TTS Service Layer  │           │
│  │  - Script input  │   │   │  - API integration  │           │
│  │  - Controls      │◄──┼──►│  - Rate limiting    │           │
│  │  - Preview       │   │   │  - Error handling   │           │
│  └──────────────────┘   │   └─────────────────────┘           │
│          ▲              │              │                        │
│          │              │              ▼                        │
│  ┌──────────────────┐   │   ┌─────────────────────┐           │
│  │  Web Audio API   │   │   │  Audio Processing   │           │
│  │  - AudioContext  │◄──┼───│  - Audio cache      │           │
│  │  - Audio graph   │   │   │  - Buffer mgmt      │           │
│  │  - Real-time mix │   │   └─────────────────────┘           │
│  │  - Offline render│   │              │                        │
│  └──────────────────┘   │              ▼                        │
│          │              │   ┌─────────────────────┐           │
│          │              │   │  File System Layer  │           │
│          ▼              │   │  - Local storage    │           │
│  ┌──────────────────┐   │   │  - USB detection    │           │
│  │  Audio Export    │───┼──►│  - File export      │           │
│  │  - Buffer to WAV │   │   │  - Metadata mgmt    │           │
│  └──────────────────┘   │   └─────────────────────┘           │
│                          │                                      │
└──────────────────────────┴──────────────────────────────────────┘
```

### Architectural Decision: Electron Multi-Process

**Choice:** Electron with main/renderer process separation

**Rationale:**
- **Local execution required:** Constraint demands local-first architecture
- **File system access:** USB detection and transfer requires Node.js filesystem APIs
- **Web technologies:** Frontend uses standard HTML/CSS/JS with Web Audio API
- **Security:** Process isolation prevents TTS API keys in renderer, follows Electron security best practices

**Source:** [Electron Process Model](https://electronjs.org/docs/latest/tutorial/process-model) - MEDIUM confidence (official docs)

## Component Boundaries

### 1. Frontend Layer (Renderer Process)

**Technology:** React or Vue.js with Web Audio API

**Responsibilities:**
- User interface for script entry and parameter controls
- Real-time audio preview playback
- Audio mixing/looping visualization
- Export triggering

**Does NOT handle:**
- TTS API calls (security - API keys)
- File system operations (security - sandboxed)
- Audio encoding to file formats (CPU-intensive)

**Communication:**
- IPC to main process for TTS requests
- IPC to main process for file operations
- Web Audio API for all audio manipulation

### 2. Web Audio Processing Layer (Renderer Process)

**Technology:** Web Audio API

**Responsibilities:**
- Building audio processing graph (TTS voice → effects → background music → output)
- Real-time mixing for preview
- Offline rendering for export
- Audio parameter control (volume, pitch, speed, panning)

**Architecture Pattern:** Modular audio graph

```javascript
// Typical audio graph structure
TTSSource → GainNode → SpeedNode → PitchNode → Merger
MusicSource → LoopNode → GainNode ──────────────────┘
                                                     │
                                                     ▼
                                              Destination (Preview)
                                                  OR
                                         OfflineAudioContext (Export)
```

**Key Nodes:**
- `AudioBufferSourceNode` - TTS audio, background music
- `GainNode` - Volume control
- `StereoPannerNode` - Stereo positioning
- `DelayNode` - Loop delay timing
- `ChannelMergerNode` - Combine voice + music

**Source:** [Web Audio API Architecture](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) - HIGH confidence (official docs)

### 3. TTS Service Layer (Main Process)

**Technology:** Node.js with TTS provider SDK

**Responsibilities:**
- TTS API authentication
- Request rate limiting
- Voice/language/parameter mapping
- Error handling and retries
- Response caching

**Integration Pattern:**

```
Frontend                Main Process              TTS Provider
   │                         │                         │
   ├─ IPC: synthesize ──────►│                         │
   │   {text, voice,         │                         │
   │    language, speed}     │                         │
   │                         ├─ HTTP/gRPC ────────────►│
   │                         │   {ssml, voice_id}      │
   │                         │                         │
   │                         │◄────── audio_buffer ────┤
   │                         │                         │
   │◄─ IPC: audio_data ──────┤                         │
   │   {buffer, metadata}    │                         │
```

**Design Considerations:**
- **API choice impacts architecture:** Different providers (Google Cloud TTS, Amazon Polly, Microsoft Azure TTS, ElevenLabs) have different response formats (streaming vs buffer, SSML vs plain text)
- **Caching strategy:** Cache TTS results keyed by `hash(text + voice + params)` to avoid redundant API calls
- **Rate limiting:** Implement request throttling to stay within API quotas
- **Fallback:** Graceful degradation if API unavailable

**Confidence:** MEDIUM (based on standard REST/gRPC API integration patterns, not TTS-specific verified documentation)

### 4. Audio Processing Layer (Main Process)

**Technology:** Node.js with audio encoding libraries

**Responsibilities:**
- AudioBuffer to file format conversion
- Metadata embedding (ID3 tags, file properties)
- Audio format optimization (bitrate, sample rate)

**Common Libraries:**
- `audiobuffer-to-wav` - Convert Web Audio buffers to WAV
- `lamejs` - MP3 encoding in JavaScript
- `ffmpeg-static` + `fluent-ffmpeg` - Format conversion (heavier dependency)

**Pattern:**

```javascript
// Renderer sends AudioBuffer via IPC
// Main process converts to file format

import { audioBufferToWav } from 'audiobuffer-to-wav';

ipcMain.handle('export-audio', async (event, audioBufferData, metadata) => {
  const wav = audioBufferToWav(audioBufferData);
  const filePath = await saveWithMetadata(wav, metadata);
  return filePath;
});
```

**Confidence:** MEDIUM (library names from training data, pattern verified)

### 5. File System Layer (Main Process)

**Technology:** Node.js `fs` module

**Responsibilities:**
- Local project storage
- USB drive detection
- File transfer operations
- Metadata persistence (SQLite or JSON)

**File System Structure:**

```
~/.streetvoice/
├── projects/
│   ├── project-uuid-1/
│   │   ├── metadata.json        # Script, voice, parameters
│   │   ├── tts-cache.wav        # Cached TTS audio
│   │   ├── music.mp3            # Background music
│   │   └── final-output.wav     # Generated file
│   └── project-uuid-2/
└── config.json                   # App settings, API keys
```

**USB Detection Pattern:**

```javascript
// Watch for drive mount (platform-specific)
import { watch } from 'fs/promises';

// Windows: Watch for drive letters
const watchDrives = () => {
  setInterval(async () => {
    for (let drive of ['D:', 'E:', 'F:', 'G:']) {
      try {
        await fs.access(drive);
        // Drive accessible - show in UI
      } catch {
        // Drive not accessible
      }
    }
  }, 1000);
};

// macOS/Linux: Watch /Volumes or /media
watch('/Volumes', (event, filename) => {
  // New device mounted
});
```

**Source:** [Node.js File System](https://nodejs.org/docs/latest/api/fs.html) - HIGH confidence (official docs)

### 6. State Management Layer (Renderer Process)

**Technology:** React Context/Redux or Vue Vuex/Pinia

**Responsibilities:**
- Script text and parameters state
- Audio generation status
- Preview/playback state
- Project save/load state

**State Schema:**

```typescript
interface AppState {
  project: {
    id: string;
    script: string;
    voice: VoiceConfig;
    music: MusicConfig;
    parameters: AudioParameters;
    isDirty: boolean;
  };
  audio: {
    ttsBuffer: AudioBuffer | null;
    musicBuffer: AudioBuffer | null;
    finalBuffer: AudioBuffer | null;
    isGenerating: boolean;
    isPlaying: boolean;
  };
  fileSystem: {
    usbDrives: UsbDrive[];
    lastSavePath: string;
  };
}
```

**Confidence:** HIGH (standard state management patterns)

## Data Flow

### Primary Workflow: Script to Audio File

**1. Script Entry → TTS Generation (5-15 seconds)**

```
UI Input (Renderer)
  ├─ User types script
  ├─ Selects voice, language
  └─ Clicks "Generate"
         │
         ▼
IPC Request (Renderer → Main)
  ├─ Check cache: hash(script + voice + params)
  │   └─ Cache HIT → Return cached buffer (instant)
  └─ Cache MISS → API call
         │
         ▼
TTS API Call (Main Process)
  ├─ Build request (SSML/plain text)
  ├─ Send to provider
  ├─ Receive audio (MP3/WAV/OGG)
  └─ Cache result
         │
         ▼
IPC Response (Main → Renderer)
  └─ Transfer audio buffer
         │
         ▼
Audio Processing (Renderer)
  ├─ Decode to AudioBuffer
  ├─ Store in state
  └─ Enable preview/export
```

**Performance Target:** Under 30 seconds from generate to preview
- TTS API: 5-15 seconds (network + processing)
- Audio decode: 1-2 seconds
- Cache hit: <1 second

**2. Real-time Preview (Immediate)**

```
UI Controls (Renderer)
  ├─ Adjust speed slider
  ├─ Adjust volume
  └─ Adjust loop delay
         │
         ▼
Audio Graph Update (Renderer - Web Audio)
  ├─ Update GainNode.gain.value
  ├─ Update playbackRate
  ├─ Update DelayNode.delayTime
  └─ Changes apply immediately (no re-generation)
         │
         ▼
Play Button Click
  ├─ Create AudioContext
  ├─ Build graph: TTS + Music sources
  ├─ Connect to destination
  └─ Start playback
```

**Key Insight:** Parameter changes (speed, pitch, volume, delay) don't require TTS regeneration - they're applied in the Web Audio graph in real-time.

**Source:** [Web Audio API Usage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Using_Web_Audio_API) - HIGH confidence

**3. Export to File (5-10 seconds)**

```
Export Button Click (Renderer)
  ├─ Finalize all parameters
  └─ Trigger offline render
         │
         ▼
OfflineAudioContext Render (Renderer)
  ├─ Create OfflineAudioContext
  ├─ Build complete audio graph
  ├─ Render faster than real-time
  └─ Return AudioBuffer
         │
         ▼
IPC Export Request (Renderer → Main)
  └─ Transfer AudioBuffer data
         │
         ▼
File Encoding (Main Process)
  ├─ Convert AudioBuffer to WAV
  ├─ Optionally convert to MP3
  └─ Add metadata
         │
         ▼
File Save (Main Process)
  ├─ Save to local projects folder
  └─ Return file path
         │
         ▼
USB Transfer (Main → File System)
  ├─ User selects USB drive
  ├─ Copy file to drive
  └─ Confirm success
```

**Source:** [OfflineAudioContext](https://developer.mozilla.org/en-US/docs/Web/API/OfflineAudioContext) - HIGH confidence

### Secondary Workflow: Load Existing Project

```
File System (Main)
  ├─ Read project metadata.json
  ├─ Load cached TTS audio
  └─ Load background music
         │
         ▼
IPC Response (Main → Renderer)
  └─ Transfer audio buffers + metadata
         │
         ▼
State Restoration (Renderer)
  ├─ Populate UI with script/parameters
  ├─ Load audio buffers into Web Audio
  └─ Ready for preview/edit
```

## Patterns to Follow

### Pattern 1: Caching TTS Results

**What:** Cache TTS API responses to avoid redundant API calls and improve performance

**When:** Every TTS generation should check cache first

**Implementation:**

```javascript
// Main process
const crypto = require('crypto');
const fs = require('fs/promises');

class TTSCache {
  constructor(cacheDir) {
    this.cacheDir = cacheDir;
  }

  getCacheKey(text, voice, params) {
    const data = JSON.stringify({ text, voice, params });
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  async get(key) {
    try {
      const buffer = await fs.readFile(`${this.cacheDir}/${key}.wav`);
      return buffer;
    } catch {
      return null;
    }
  }

  async set(key, buffer) {
    await fs.writeFile(`${this.cacheDir}/${key}.wav`, buffer);
  }
}

// Usage
const cache = new TTSCache('~/.streetvoice/tts-cache');
const key = cache.getCacheKey(script, voice, params);
let audio = await cache.get(key);
if (!audio) {
  audio = await ttsAPI.synthesize(script, voice, params);
  await cache.set(key, audio);
}
```

**Benefits:**
- Instant regeneration for unchanged scripts
- Reduced API costs
- Offline capability for cached content
- Meets <30 second generation requirement

**Confidence:** HIGH (standard caching pattern)

### Pattern 2: IPC Request/Response with Structured Data

**What:** Use typed IPC channels with clear request/response contracts

**When:** All communication between renderer and main process

**Implementation:**

```javascript
// Renderer
const result = await window.electron.synthesizeSpeech({
  text: script,
  voice: selectedVoice,
  language: 'en-US',
  speed: 1.2,
  pitch: 0
});
// result: { audioBuffer: ArrayBuffer, duration: number, cached: boolean }

// Preload (contextBridge)
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  synthesizeSpeech: (params) => ipcRenderer.invoke('synthesize-speech', params),
  exportAudio: (buffer, metadata) => ipcRenderer.invoke('export-audio', buffer, metadata),
  detectUSB: () => ipcRenderer.invoke('detect-usb'),
  onUSBChange: (callback) => ipcRenderer.on('usb-changed', callback)
});

// Main
ipcMain.handle('synthesize-speech', async (event, params) => {
  // Validate params
  // Check cache
  // Call TTS API
  // Return structured response
});
```

**Benefits:**
- Type safety (with TypeScript)
- Clear API contracts
- Separation of concerns
- Security (contextBridge isolation)

**Source:** [Electron Process Model](https://electronjs.org/docs/latest/tutorial/process-model) - HIGH confidence

### Pattern 3: Dual Audio Context Strategy

**What:** Use AudioContext for real-time preview and OfflineAudioContext for export

**When:**
- AudioContext: User clicks "Preview" to hear audio
- OfflineAudioContext: User clicks "Export" to generate file

**Implementation:**

```javascript
class AudioEngine {
  constructor() {
    this.previewContext = new AudioContext();
    this.ttsBuffer = null;
    this.musicBuffer = null;
  }

  // Real-time preview
  async preview(params) {
    const { speed, volume, musicVolume, loopDelay } = params;

    // Create sources
    const ttsSource = this.previewContext.createBufferSource();
    ttsSource.buffer = this.ttsBuffer;
    ttsSource.playbackRate.value = speed;

    const musicSource = this.previewContext.createBufferSource();
    musicSource.buffer = this.musicBuffer;
    musicSource.loop = true;

    // Create effects
    const ttsGain = this.previewContext.createGain();
    ttsGain.gain.value = volume;

    const musicGain = this.previewContext.createGain();
    musicGain.gain.value = musicVolume;

    // Connect graph
    ttsSource.connect(ttsGain);
    musicSource.connect(musicGain);
    ttsGain.connect(this.previewContext.destination);
    musicGain.connect(this.previewContext.destination);

    // Play
    ttsSource.start();
    musicSource.start();
  }

  // Offline render for export
  async render(params) {
    const { speed, volume, musicVolume, loopDelay } = params;

    // Calculate total duration
    const duration = this.ttsBuffer.duration / speed;
    const sampleRate = 44100;
    const channels = 2;

    // Create offline context
    const offlineContext = new OfflineAudioContext(
      channels,
      duration * sampleRate,
      sampleRate
    );

    // Build identical graph
    const ttsSource = offlineContext.createBufferSource();
    ttsSource.buffer = this.ttsBuffer;
    ttsSource.playbackRate.value = speed;

    const musicSource = offlineContext.createBufferSource();
    musicSource.buffer = this.musicBuffer;
    musicSource.loop = true;

    const ttsGain = offlineContext.createGain();
    ttsGain.gain.value = volume;

    const musicGain = offlineContext.createGain();
    musicGain.gain.value = musicVolume;

    ttsSource.connect(ttsGain);
    musicSource.connect(musicGain);
    ttsGain.connect(offlineContext.destination);
    musicGain.connect(offlineContext.destination);

    ttsSource.start();
    musicSource.start();

    // Render (faster than realtime)
    const renderedBuffer = await offlineContext.startRendering();
    return renderedBuffer;
  }
}
```

**Benefits:**
- Preview changes instantly without re-rendering
- Export is faster than realtime (meets <30 second requirement)
- Identical audio graph ensures preview matches export
- Separate contexts prevent interference

**Source:** [OfflineAudioContext](https://developer.mozilla.org/en-US/docs/Web/API/OfflineAudioContext) - HIGH confidence

### Pattern 4: Progressive Loading for Large Audio

**What:** Stream or chunk large audio files instead of loading entirely into memory

**When:** Background music files >10MB or TTS results >1 minute

**Implementation:**

```javascript
// For very large files, use streaming
const response = await fetch('large-music-file.mp3');
const reader = response.body.getReader();
const chunks = [];

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  chunks.push(value);
}

const audioData = new Blob(chunks).arrayBuffer();
const audioBuffer = await audioContext.decodeAudioData(audioData);
```

**Alternative:** Use `MediaElementAudioSourceNode` for streaming playback

```javascript
const audio = new Audio('background-music.mp3');
const source = audioContext.createMediaElementSource(audio);
source.connect(gainNode).connect(audioContext.destination);
audio.play();
```

**Confidence:** MEDIUM (Web Audio pattern, not StreetVoice-specific)

## Anti-Patterns to Avoid

### Anti-Pattern 1: Running TTS in Renderer Process

**What goes wrong:** Exposing TTS API keys in renderer JavaScript

**Why bad:**
- Security: Renderer process is less secure, vulnerable to XSS
- API keys can be extracted from application code
- Violates Electron security best practices

**Instead:**
- Keep API keys in main process environment variables
- Use IPC to request TTS from main process
- Main process handles all external API calls

**Source:** [Electron Security](https://electronjs.org/docs/latest/tutorial/process-model) - HIGH confidence

### Anti-Pattern 2: Regenerating TTS on Every Parameter Change

**What goes wrong:** User adjusts speed slider → entire TTS regeneration

**Why bad:**
- Wastes API calls (costs money)
- Slow feedback (15 second delay per adjustment)
- Violates 30-second generation requirement
- Poor user experience

**Instead:**
- Generate TTS once with base parameters
- Apply speed, pitch, volume changes via Web Audio graph
- Only regenerate if script or voice changes

**Confidence:** HIGH (audio processing fundamentals)

### Anti-Pattern 3: Synchronous File Operations in Main Process

**What goes wrong:** Using `fs.readFileSync()` for large audio files

**Why bad:**
- Blocks entire application (main process is single-threaded)
- UI freezes during file I/O
- Poor user experience for large files

**Instead:**
- Use promise-based `fs/promises` API
- Use async/await for all file operations
- Consider worker threads for heavy encoding tasks

**Source:** [Node.js File System](https://nodejs.org/docs/latest/api/fs.html) - HIGH confidence

### Anti-Pattern 4: Loading All Projects Into Memory

**What goes wrong:** Loading every saved project's audio on startup

**Why bad:**
- Memory exhaustion with many projects
- Slow startup time
- Unnecessary I/O

**Instead:**
- Load metadata only (JSON)
- Load audio lazily when project opened
- Implement pagination for project list

**Confidence:** HIGH (standard lazy-loading pattern)

### Anti-Pattern 5: Client-Side Only Architecture

**What goes wrong:** Attempting to build entirely in browser without Electron

**Why bad:**
- **No USB access:** Browser File System Access API cannot auto-detect USB drives
- **Limited file system:** Cannot save to arbitrary locations
- **API key exposure:** TTS API keys exposed in client code
- **Cannot meet requirements:** Local-first constraint violated

**Instead:**
- Use Electron for desktop application shell
- Leverage Node.js for file system operations
- Keep TTS credentials server-side (main process)

**Confidence:** HIGH (verified browser API limitations)

## Scalability Considerations

### At 1 User (MVP)

**Focus:** Basic functionality, simple architecture

| Concern | Approach |
|---------|----------|
| **TTS Provider** | Single provider (e.g., Google Cloud TTS) |
| **Caching** | Simple file-based cache in project folder |
| **State Management** | React useState/Context or Vue reactive data |
| **Audio Storage** | Local filesystem, one file per project |
| **USB Detection** | Polling every 1 second |

**Complexity:** Low
**Performance:** Sufficient for single operator

### At 10 Concurrent Projects (Small Business)

**Focus:** Performance optimization, better state management

| Concern | Approach |
|---------|----------|
| **TTS Provider** | Add provider abstraction layer (support Google, Azure, Amazon) |
| **Caching** | Dedicated cache directory with size limits (e.g., 1GB max) |
| **State Management** | Redux/Vuex with persistence to handle multiple projects |
| **Audio Storage** | SQLite database for metadata + file references |
| **USB Detection** | Native USB event listeners (platform-specific) |

**Complexity:** Medium
**Performance:** Need cache eviction strategy, indexed metadata

### At 100+ Projects (Enterprise)

**Focus:** Data management, performance optimization

| Concern | Approach |
|---------|----------|
| **TTS Provider** | Multi-provider failover, rate limit management |
| **Caching** | LRU cache with TTL, background cache warming |
| **State Management** | Virtualized project lists, lazy loading |
| **Audio Storage** | Database with full-text search, cloud backup option |
| **USB Detection** | Dedicated system service for device management |

**Complexity:** High
**Performance:** Database indexing, worker threads for encoding

## Build Order Recommendations

### Phase 1: Core Audio Pipeline (Foundation)

**Build first:**
1. Basic Electron app shell (main + renderer)
2. Web Audio API integration
3. Simple audio playback (load local file → play)

**Why first:**
- Validates Web Audio API understanding
- Tests Electron IPC basics
- No external dependencies
- Quick feedback loop

**Deliverable:** Can load and play an audio file

**Estimated complexity:** Low

---

### Phase 2: TTS Integration (External API)

**Build second:**
1. TTS service layer in main process
2. IPC request/response for TTS
3. Basic caching mechanism
4. Error handling

**Why second:**
- Requires Phase 1's IPC foundation
- External API adds complexity
- Caching critical for performance requirement

**Deliverable:** Can generate speech from text and play it

**Estimated complexity:** Medium (API integration + error handling)

**Dependencies:** Phase 1 (audio playback)

---

### Phase 3: Audio Mixing (Core Feature)

**Build third:**
1. Audio graph with multiple sources
2. GainNode for volume control
3. Background music looping
4. Real-time parameter adjustment

**Why third:**
- Requires Phase 1 (Web Audio) + Phase 2 (TTS)
- Core differentiator feature
- Validates architecture handles complexity

**Deliverable:** Can mix TTS + music with live preview

**Estimated complexity:** Medium (audio graph complexity)

**Dependencies:** Phase 1 + Phase 2

---

### Phase 4: File Export (Local Storage)

**Build fourth:**
1. OfflineAudioContext rendering
2. AudioBuffer to WAV conversion
3. File system save in main process
4. Project metadata persistence

**Why fourth:**
- Requires complete audio pipeline (Phase 3)
- File encoding adds complexity
- Metadata structure needs settled requirements

**Deliverable:** Can export mixed audio to WAV file

**Estimated complexity:** Medium (file encoding)

**Dependencies:** Phase 3

---

### Phase 5: USB Transfer (Hardware Integration)

**Build fifth:**
1. USB drive detection
2. File copy operations
3. UI for drive selection
4. Transfer progress/confirmation

**Why last:**
- Optional for MVP (can manually copy files)
- Platform-specific complexity
- Requires working file export (Phase 4)

**Deliverable:** Can auto-detect USB and copy files

**Estimated complexity:** High (platform-specific, hardware integration)

**Dependencies:** Phase 4

---

### Dependency Graph

```
Phase 1: Core Audio ──┬──► Phase 3: Mixing ──► Phase 4: Export ──► Phase 5: USB
                       │
                       └──► Phase 2: TTS ───────┘
```

**Critical Path:** 1 → 2 → 3 → 4 → 5

**Parallel Opportunities:**
- Phase 2 (TTS) can start before Phase 3 if Phase 1 audio playback works
- UI/UX polish can happen in parallel with later phases

## Technology Alternatives Considered

### Electron vs Tauri vs NW.js

| Framework | Pros | Cons | Verdict |
|-----------|------|------|---------|
| **Electron** | Mature, large ecosystem, excellent docs, Web Audio support | Large bundle size (~100MB) | **Recommended** - Best documented, proven for audio apps |
| **Tauri** | Smaller bundle (~10MB), Rust backend, modern | Newer, smaller ecosystem, learning curve | Consider if bundle size critical |
| **NW.js** | Similar to Electron | Less popular, smaller community | Not recommended |

**Recommendation:** Electron
- Web Audio API works identically
- Proven file system access patterns
- Large community for troubleshooting
- Bundle size acceptable for local application

**Confidence:** HIGH

### Web Audio API vs Native Audio Processing

| Approach | Pros | Cons | Verdict |
|----------|------|------|---------|
| **Web Audio API** | Cross-platform, no dependencies, real-time preview, browser-standard | Limited codec support (WAV primarily), no MP3 encoding | **Recommended** - Meets requirements |
| **Native (FFmpeg)** | All codec support, mature, powerful | Large dependency, harder to debug, no real-time preview UI | Use for export encoding only |

**Recommendation:** Hybrid
- Web Audio API for mixing and preview
- FFmpeg (via Node.js) for final export encoding if MP3 required

**Confidence:** HIGH

### TTS Provider Selection

| Provider | Pros | Cons | Notes |
|----------|------|------|-------|
| **Google Cloud TTS** | High quality, many voices, SSML support | Requires Google Cloud account | Best for quality |
| **Amazon Polly** | AWS ecosystem, neural voices | AWS complexity | Good alternative |
| **Microsoft Azure TTS** | Good quality, SSML | Azure ecosystem | Good alternative |
| **ElevenLabs** | Very natural voices | Expensive, limited free tier | Premium option |
| **Local (Piper, Coqui)** | Offline, free | Lower quality, limited voices | Consider for offline mode |

**Recommendation:** Start with Google Cloud TTS, design abstraction layer for multi-provider

**Confidence:** MEDIUM (haven't verified current TTS API offerings)

## Open Questions for Phase-Specific Research

### Phase 2 (TTS Integration):
- Which TTS provider offers best quality for announcements?
- What's the rate limit/cost structure for chosen provider?
- How to handle SSML vs plain text for different providers?

### Phase 3 (Audio Mixing):
- What's the best approach for pitch shifting in Web Audio? (Not natively supported)
- How to handle audio synchronization for precise timing?

### Phase 4 (File Export):
- Should we support MP3 export or WAV only?
- What metadata format for project storage (SQLite vs JSON)?

### Phase 5 (USB Transfer):
- Platform-specific USB detection libraries (Windows vs macOS vs Linux)?
- How to handle USB removal during transfer?

## Summary

**Recommended Architecture:** Electron multi-process with Web Audio API

**Key Components:**
1. **Renderer:** React/Vue UI + Web Audio API (preview + mixing)
2. **Main:** Node.js (TTS, file system, USB, encoding)
3. **IPC:** Structured request/response for all communication
4. **Caching:** File-based TTS cache for performance

**Build Order:** Audio playback → TTS → Mixing → Export → USB

**Critical Patterns:**
- Cache TTS results aggressively
- Use dual AudioContext strategy (preview + offline render)
- Keep API credentials in main process
- Apply real-time effects in audio graph, not via regeneration

**Performance Strategy:**
- TTS caching reduces repeat generations to <1 second
- Web Audio graph enables instant parameter changes
- OfflineAudioContext renders faster than realtime

**Meets Requirements:**
- ✅ Local execution (Electron)
- ✅ Real-time preview (Web Audio API)
- ✅ <30 second generation (caching + offline render)
- ✅ USB auto-detect (Node.js fs + device watching)
- ✅ File storage (Node.js fs)

**Confidence Assessment:**
- High: Electron architecture, Web Audio API, file system patterns (verified official docs)
- Medium: TTS integration patterns, encoding libraries (standard patterns, not verified for StreetVoice)
- Low: USB detection specifics (platform-dependent, needs phase research)
