# Technology Stack

**Project:** StreetVoice
**Domain:** Local web-based TTS and audio generation application
**Researched:** 2026-01-20
**Overall Confidence:** HIGH

## Executive Summary

For a local web application with USB access and audio processing requirements, a desktop application framework is required. The recommended stack uses **Electron** with **React** frontend, **Node.js/Express** backend, **FFmpeg** for audio processing, and **Azure TTS** for multi-language voice generation.

**Key Decision:** Desktop framework required (Electron) because USB access from pure web browsers is limited to the File System Access API, which requires manual user interaction for each file transfer. Electron provides native Node.js USB access via drivelist.

## Recommended Stack

### Application Framework

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **Electron** | 40.0.0 | Desktop application framework | Required for USB auto-detect and file transfer. Bundles Chromium + Node.js, enabling both web UI and native system access. Cross-platform (Windows/Mac/Linux). | HIGH |
| Node.js | 22.x LTS | JavaScript runtime | Backend for audio processing, TTS API calls, USB operations. Current LTS with native ESM support. | HIGH |

**Alternative Considered: Tauri 2.0**
- Pros: Much smaller bundle size (~600KB vs ~100MB+), uses native webview, Rust-based security
- Cons: Smaller ecosystem, requires Rust knowledge for system integration, less mature USB/audio libraries
- **Verdict:** Use Electron for this project due to mature Node.js audio/USB ecosystem. Consider Tauri for future versions if bundle size becomes critical.

### Frontend Stack

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **React** | 19.2 | UI framework | Industry standard, mature ecosystem, excellent for interactive UIs. React 19 includes compiler v1.0 for automatic optimization. | HIGH |
| **Vite** | 7.3.1 | Build tool | Next-gen frontend tooling with instant HMR, optimized builds via Rolldown, TypeScript/JSX out-of-box. Replaces Create React App (deprecated). | HIGH |
| **TypeScript** | 5.x | Type safety | Catch errors early, better IDE support, essential for complex audio/USB interactions. | HIGH |
| **Web Audio API** | Native | Real-time audio preview | Browser-native API for low-latency audio playback. No dependencies, precise timing control for preview before export. | HIGH |

**UI Component Library (Recommended):**
- **Shadcn/ui** or **Chakra UI** for rapid development
- Operator needs simple, clear interface - component library accelerates UI development

### Backend/Server

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **Express.js** | 5.2.1 | Web framework | Lightweight, minimalist framework for API endpoints. Now default on npm with official LTS schedule. Perfect for internal Electron IPC communication. | HIGH |

**Note:** Express runs inside Electron's main process or as local server. Not exposed to network in production build.

### Text-to-Speech Integration

| Service | SDK | Version | Why | Confidence |
|---------|-----|---------|-----|------------|
| **Azure Cognitive Services Speech** (PRIMARY) | microsoft-cognitiveservices-speech-sdk | Latest | Better voice options for required languages. Hindi: 9 voices (including multi-style), Telugu: 2 voices, English: 40+ voices including DragonHD. Free tier: 500K characters/month neural. | MEDIUM |
| Google Cloud TTS (ALTERNATIVE) | @google-cloud/text-to-speech | Latest | Solid fallback option. Supports Hindi, Telugu, English. Neural2 voices available. Requires service account authentication (slightly more setup). | MEDIUM |

**Recommendation: Start with Azure TTS**

**Rationale:**
1. **Better language support:** 9 Hindi voices vs Google's fewer options
2. **Multi-style voices:** `hi-IN-SwaraNeural` supports `cheerful`, `empathetic`, `newscast` styles - valuable for announcements
3. **Easier authentication:** Subscription key vs service account JSON
4. **Generous free tier:** 500K characters/month neural voices
5. **DragonHD voices:** Advanced LLM-based voices for English if needed

**Cost estimate for 100 announcements/day:**
- Average announcement: ~100 characters
- Monthly: 100 * 30 = 3,000 characters
- **Well within free tier** (500K/month)

**Implementation pattern:**
```javascript
const sdk = require('microsoft-cognitiveservices-speech-sdk');
const speechConfig = sdk.SpeechConfig.fromSubscription(key, region);
speechConfig.speechSynthesisVoiceName = 'hi-IN-SwaraNeural';
speechConfig.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Audio16Khz32KBitRateMonoMp3;

const synthesizer = new sdk.SpeechSynthesizer(speechConfig);
synthesizer.speakTextAsync(text, result => {
  // result.audioData contains MP3 buffer
});
```

### Audio Processing

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **FFmpeg** | 7.x | Audio mixing, ducking, format conversion | Industry standard. Required for: (1) Mixing voice + background music, (2) Auto-ducking music during speech, (3) Audio normalization for cheap speakers, (4) Looping final output. | HIGH |
| **fluent-ffmpeg** | 2.1.x | Node.js FFmpeg wrapper | Mature, chainable API for FFmpeg operations. Simplifies complex filter graphs for ducking. | MEDIUM |

**Audio Processing Pipeline:**
1. TTS generates voice → MP3 @ 16kHz (Azure default)
2. Background music → User-selected royalty-free track
3. FFmpeg operations:
   - Analyze voice audio for speech regions
   - Apply auto-ducking filter (reduce music volume -10dB to -15dB during speech)
   - Normalize final output to -16 LUFS (loudness standard for cheap speakers)
   - Loop final mix to desired duration
   - Export as MP3 @ 128kbps (balance quality/file size for USB)

**Auto-ducking implementation:**
```javascript
const ffmpeg = require('fluent-ffmpeg');

ffmpeg()
  .input('voice.mp3')        // TTS output
  .input('music.mp3')        // Background music
  .complexFilter([
    // Ducking: reduce music volume when voice is present
    '[1:a]volume=0.3[music]',                    // Lower music to 30%
    '[0:a]volume=1.0[voice]',                    // Voice at 100%
    '[music][voice]amix=inputs=2:duration=longest' // Mix both
  ])
  .audioCodec('libmp3lame')
  .audioBitrate('128k')
  .output('final.mp3')
  .run();
```

**Advanced ducking (sidechain compression):**
Use FFmpeg's `sidechaincompress` filter to automatically duck music based on voice amplitude.

### USB File Transfer

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **drivelist** | 13.x | USB drive detection | Cross-platform (Windows/Mac/Linux) drive enumeration without admin privileges. Returns device paths, mountpoints, system flags. | MEDIUM |
| **fs-extra** | 11.x | File operations | Enhanced Node.js `fs` with promise support, `copy()` method for transferring files to USB. | HIGH |

**USB workflow:**
1. `drivelist.list()` → Detect all drives
2. Filter out system drives (`drive.system === false`)
3. Show available USB drives to operator
4. User selects target drive
5. `fs.copy(audioFile, targetPath)` → Transfer MP3

**Example:**
```javascript
const drivelist = require('drivelist');
const fs = require('fs-extra');

const drives = await drivelist.list();
const usbDrives = drives.filter(d => !d.isSystem && !d.isReadOnly);

// Show drives to user, get selection
await fs.copy('final.mp3', `${selectedDrive.mountpoints[0].path}/announcement.mp3`);
```

**Edge case handling:**
- No USB drives detected → Show clear error message
- USB removed during transfer → Graceful error, retry option
- Read-only USB → Detect and warn before transfer attempt

### Supporting Libraries

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| **Howler.js** | 2.2.x | Audio playback (alternative) | If Web Audio API proves too complex for simple preview playback. Simpler API, handles formats automatically. | MEDIUM |
| **music-metadata** | 10.x | Audio file analysis | Extract duration, sample rate from music files for UI display. | MEDIUM |
| **dotenv** | 16.x | Environment variables | Store Azure TTS keys, configuration. Standard for Node.js apps. | HIGH |
| **electron-builder** | 24.x | Application packaging | Build installers for Windows/Mac. Standard Electron build tool. | HIGH |

## Alternatives Considered

| Category | Recommended | Alternative | Why Not | Confidence |
|----------|-------------|-------------|---------|------------|
| App Framework | Electron | Tauri 2.0 | Smaller bundle but less mature audio/USB ecosystem. Requires Rust knowledge. Good future option. | HIGH |
| App Framework | Electron | Progressive Web App | Cannot access USB without manual user interaction each time. Fails "auto-detect" requirement. | HIGH |
| Frontend | React 19 | Vue 3 / Svelte 5 | React has larger ecosystem, operator-facing UI benefits from mature component libraries. | MEDIUM |
| Build Tool | Vite | Webpack | Vite offers faster dev experience, simpler config. Webpack over-engineered for this use case. | HIGH |
| TTS | Azure | Google Cloud | Azure has better Hindi/Telugu voice options, easier auth, same pricing tier. | MEDIUM |
| TTS | Azure/Google | ElevenLabs | Too expensive for volume use. Free tier too limited. Cloud services required per spec. | HIGH |
| Audio Processing | FFmpeg | Web Audio API only | Web Audio API can't export to file easily. FFmpeg required for mixing to disk. | HIGH |
| Audio Wrapper | fluent-ffmpeg | node-ffmpeg | fluent-ffmpeg more actively maintained, better docs, chainable API. | MEDIUM |

## Audio Format Recommendations

**Output format for cheap speakers:**

| Format | Sample Rate | Bitrate | Why |
|--------|-------------|---------|-----|
| **MP3** | 44.1kHz | 128kbps | Universal compatibility with cheap MP3 players. Good quality/size balance. Avoid high bitrates (wasted on cheap speakers). |

**Alternative:** AAC @ 96kbps (better quality at lower bitrate, but some very cheap players don't support it)

**Normalization target:** -16 LUFS (integrated loudness) - ensures consistent, loud playback on low-power speakers without distortion.

## Installation

### Initial Setup

```bash
# Create Electron + Vite + React project
npm create @quick-start/electron

# Or manual setup
npm init
npm install electron electron-builder
npm install react react-dom
npm install -D vite @vitejs/plugin-react typescript
```

### Core Dependencies

```bash
# Backend/Audio Processing
npm install express fluent-ffmpeg fs-extra dotenv music-metadata

# TTS (choose one to start, can add both)
npm install microsoft-cognitiveservices-speech-sdk

# USB Detection
npm install drivelist

# Development
npm install -D electron-builder @types/node @types/react @types/express
```

### System Dependencies

**FFmpeg must be installed on the system:**

- **Windows:** Download from ffmpeg.org or use `choco install ffmpeg`
- **macOS:** `brew install ffmpeg`
- **Linux:** `sudo apt install ffmpeg` (Ubuntu/Debian)

**For production builds:** Bundle FFmpeg binaries with Electron app using `ffmpeg-static` package:

```bash
npm install ffmpeg-static
```

Then reference bundled binary:
```javascript
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
ffmpeg.setFfmpegPath(ffmpegPath);
```

## Architecture Notes

### Project Structure

```
streetvoice/
├── electron/
│   ├── main.js           # Electron main process (Node.js)
│   └── preload.js        # IPC bridge (security)
├── src/
│   ├── components/       # React UI components
│   ├── services/
│   │   ├── tts.ts        # Azure TTS integration
│   │   ├── audio.ts      # FFmpeg mixing logic
│   │   └── usb.ts        # USB detection/transfer
│   ├── App.tsx
│   └── main.tsx
├── server/
│   └── express-api.js    # Optional: API routes
└── public/
    └── music/            # Bundled royalty-free tracks
```

### Process Architecture

**Electron runs two processes:**

1. **Main Process (Node.js):** Handles USB, FFmpeg, TTS API calls
2. **Renderer Process (Browser):** React UI, Web Audio API preview

**Communication:** Electron IPC (Inter-Process Communication)

```javascript
// Main process exposes APIs
ipcMain.handle('generate-audio', async (event, text, language) => {
  const audioBuffer = await synthesizeSpeech(text, language);
  const mixedAudio = await mixWithMusic(audioBuffer);
  return mixedAudio;
});

// Renderer calls via preload bridge
const audioData = await window.electronAPI.generateAudio(text, lang);
```

### Security Considerations

- **API keys:** Store in `.env`, never commit. Use electron-store for encrypted local storage in production.
- **Content Security Policy:** Configure strict CSP in Electron
- **Context Isolation:** Enable in Electron (default in v40)
- **Disable Node.js in renderer:** Use preload scripts for controlled IPC access

## Performance Targets

Based on "<30 second generation" requirement:

| Operation | Target Time | Notes |
|-----------|-------------|-------|
| TTS API call | <3s | Azure/Google typically 1-2s for short text |
| Audio mixing (FFmpeg) | <5s | Ducking, normalization, looping for ~30s output |
| USB transfer | <2s | ~1-2MB MP3 file on USB 2.0 |
| **Total** | <10s | Leaves 20s buffer for UI/preview |

**Optimization strategies:**
- Streaming: Start FFmpeg mixing while TTS is generating
- Caching: Pre-load background music into memory
- Concurrent operations: USB detection runs in background, ready when audio completes

## Development Workflow

```bash
# Development (hot reload)
npm run dev              # Starts Vite dev server + Electron

# Production build
npm run build            # Vite builds React app
npm run electron:build   # electron-builder packages app

# Outputs:
# - Windows: .exe installer
# - macOS: .dmg
# - Linux: .AppImage or .deb
```

## Deployment Notes

**Target environment:** Operator's laptop (Windows likely primary)

**Bundle includes:**
- Electron runtime (~100MB)
- Chromium browser
- Node.js runtime
- FFmpeg binary (via ffmpeg-static)
- React app (optimized build ~1-2MB)
- Royalty-free music library (~10-50MB depending on collection)

**Total installer size:** ~150-200MB

**No internet required after install** (except TTS API calls - specify cloud TTS requirement in user docs)

## Sources

### High Confidence (Official Documentation)
- [Electron Documentation](https://www.electronjs.org/docs/latest/) - Version 40.0.0
- [React Official Site](https://react.dev/) - Version 19.2
- [Vite Official Site](https://vite.dev/) - Version 7.3.1
- [Express.js](https://expressjs.com/) - Version 5.2.1
- [Azure Text-to-Speech Language Support](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support) - Hindi, Telugu, English voice options
- [Azure Speech SDK on GitHub](https://github.com/microsoft/cognitive-services-speech-sdk-js)
- [Google Cloud TTS Node.js SDK](https://github.com/googleapis/nodejs-text-to-speech)
- [FFmpeg About Page](https://ffmpeg.org/about.html)
- [Web Audio API - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [Azure TTS Pricing](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/)

### Medium Confidence (GitHub Repositories)
- [Tauri Official Site](https://tauri.app/) - Version 2.0
- [drivelist on GitHub](https://github.com/balena-io-modules/drivelist) - USB detection

### Low Confidence (Training Data)
- fluent-ffmpeg version (~2.1.x) - Could not verify current version via official sources, using training data
- Howler.js version (~2.2.x) - Training data
- music-metadata version (~10.x) - Training data

## Gaps and Open Questions

1. **TTS Pricing:** Could not fully verify current 2026 pricing rates for Google Cloud TTS. Azure pricing confirmed. **Action:** Verify Google pricing if choosing Google over Azure.

2. **Auto-ducking complexity:** Sidechain compression in FFmpeg requires testing with real announcement audio to tune threshold/ratio parameters. **Action:** Phase-specific research during audio mixing implementation.

3. **Royalty-free music sourcing:** Stack assumes music files provided. Need to identify sources (Incompetech, YouTube Audio Library, etc.). **Action:** Content research, not stack research.

4. **USB drive compatibility:** drivelist works on major OSes, but edge cases (encrypted drives, network drives mounted as USB) need testing. **Action:** Integration testing phase.

5. **Offline TTS fallback:** Cloud TTS requires internet. If offline mode needed, consider bundling Piper TTS (local neural TTS). **Action:** Clarify requirements with stakeholder.
