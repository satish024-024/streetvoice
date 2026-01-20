# Research Summary: StreetVoice

**Project:** StreetVoice - Local web-based TTS and audio generation application
**Domain:** Professional vendor announcement audio generation
**Research Date:** 2026-01-20
**Overall Confidence:** MEDIUM-HIGH

---

## Executive Summary

StreetVoice is a local desktop application for generating professional audio announcements for street vendors. The research reveals a clear technical path: **Electron-based desktop app** with **Azure TTS**, **FFmpeg audio processing**, and **USB file transfer**. The key architectural insight is that a desktop framework (not a pure web app) is **required** because USB auto-detection and transfer cannot be achieved reliably through browser APIs alone.

The recommended approach uses **Electron** (desktop framework) + **React** (UI) + **Web Audio API** (real-time preview) + **Azure TTS** (multi-language voice generation with superior Hindi/Telugu support) + **FFmpeg** (audio mixing with auto-ducking) + **drivelist** (USB detection). This stack balances maturity, developer experience, and the specific requirements of multi-language TTS with cheap speaker compatibility.

Critical risks center on **TTS API cost management** (caching is mandatory from day one, not an optimization), **audio intelligibility on cheap speakers** (requires frequency-aware ducking, not just volume reduction), and **multi-language quality variation** (Azure provides 9 Hindi voices with emotion control vs. Google's limited options). The 30-second generation requirement is achievable with aggressive caching (cache hits < 1 second) and pipeline optimization (TTS + mixing + export = ~10 seconds total, leaving 20s buffer).

---

## Key Findings

### From STACK.md

**Core Technology Decisions:**

- **Electron 40.0.0** (desktop framework) - Required for USB auto-detect via Node.js drivelist; browser File System Access API requires manual user interaction per transfer, failing the auto-detect requirement
- **React 19.2 + Vite 7.3.1** (frontend) - Modern, well-documented, excellent component ecosystem for operator-facing UI
- **Azure Cognitive Services Speech SDK** (PRIMARY TTS) - 9 Hindi voices (including multi-style), 2 Telugu voices, DragonHD English; easier auth than Google; 500K characters/month free tier
- **FFmpeg 7.x + fluent-ffmpeg** (audio processing) - Industry standard for mixing, auto-ducking (sidechaincompress filter), normalization to -16 LUFS for cheap speakers
- **drivelist 13.x** (USB detection) - Cross-platform drive enumeration without admin privileges
- **Web Audio API** (native) - Real-time audio preview with zero dependencies

**Critical Version Requirements:**
- Node.js 22.x LTS (native ESM support)
- MP3 output: 44.1kHz, 128kbps CBR (universal compatibility)
- Normalization target: -16 LUFS integrated loudness

**Alternative Considered:**
- Tauri 2.0 rejected (smaller bundle but less mature audio/USB ecosystem, requires Rust knowledge)
- Google Cloud TTS as fallback (fewer Hindi/Telugu options)

**Performance Targets:**
- TTS API call: < 3s
- Audio mixing (FFmpeg): < 5s
- USB transfer: < 2s
- **Total: < 10s** (well within 30s requirement)

**Confidence:** HIGH (official docs verified for Electron, React, Azure TTS, FFmpeg)

---

### From FEATURES.md

**Table Stakes (MVP Phase 1):**

Must-have for basic service operation:
- Free-text script input with language selection (Hindi/Telugu/English)
- Voice selection (male/female/neutral) with speed/pitch controls
- Real-time audio preview before export
- Background music mixing with auto-ducking
- Volume normalization for cheap speakers
- Looping support with configurable delay
- USB auto-detect and direct transfer
- MP3 export (universal format)
- File storage for customer re-edits
- Generation under 30 seconds
- Simple operator UI (minimal tech skills assumed)

**Differentiators (Phase 2-3):**

Premium features for competitive advantage:
- Voice tone/emotion control (cheerful/empathetic/newscast via Azure multi-style voices)
- Template library (common announcement patterns with fill-in-blanks)
- Quick variations (generate same message in all 3 languages with one click)
- Customer history tracking (repeat customer speed-up)
- A/B preview (compare two voice/music combinations side-by-side)
- WhatsApp direct send (convenience vs. USB-only)
- Smart music selection by announcement type (sale/new product/brand)

**Anti-Features (Explicitly Avoid):**

- Voice cloning/custom voice training (too expensive, too slow)
- Live recording/microphone input (TTS is cleaner and faster)
- Advanced audio editing (cut/trim/splice - scope creep)
- Cloud storage/user accounts (privacy concerns, hosting costs)
- Mobile app (unnecessary for operator-run service)
- Speech-to-text transcription (wrong workflow direction)

**Feature Dependencies:**
- Auto-ducking REQUIRES: Both voice and music tracks exist
- Looping REQUIRES: Final mixed audio complete
- Quick variations REQUIRES: Template or script finalized
- Template library COULD REPLACE: Free-text input (but both should exist)

**Complexity Analysis:**
- LOW (1-2 days): Voice preview samples, loop delay config, QR code download
- MEDIUM (3-5 days): Multi-language switching, auto-ducking, template library, USB auto-detect
- HIGH (1-2 weeks): TTS integration, voice emotion control, generation < 30s optimization

**Confidence:** MEDIUM (based on training data for TTS platforms, not 2026-specific API verification)

---

### From ARCHITECTURE.md

**Recommended Architecture: Electron Multi-Process**

```
Renderer Process (UI + Preview)     Main Process (Node.js Backend)
┌─────────────────────────┐        ┌──────────────────────────┐
│ React UI Components     │◄──IPC──│ TTS Service Layer        │
│ Web Audio API Preview   │        │ - Azure SDK integration  │
│ Audio Export Trigger    │        │ - Rate limiting          │
└─────────────────────────┘        │ - Error handling/retry   │
         │                          │ - Result caching         │
         │                          └──────────────────────────┘
         │                                     │
         ▼                                     ▼
┌─────────────────────────┐        ┌──────────────────────────┐
│ OfflineAudioContext     │        │ Audio Processing Layer   │
│ - Real-time mixing      │◄───────│ - FFmpeg encoding        │
│ - Parameter changes     │        │ - Format conversion      │
│ - Faster-than-realtime  │        │ - Metadata embedding     │
└─────────────────────────┘        └──────────────────────────┘
                                               │
                                               ▼
                                   ┌──────────────────────────┐
                                   │ File System Layer        │
                                   │ - Project storage        │
                                   │ - USB detection          │
                                   │ - File transfer          │
                                   └──────────────────────────┘
```

**Component Boundaries:**

1. **Frontend (Renderer):** React UI, Web Audio API preview, parameter controls - does NOT handle TTS API calls (security) or file operations (sandboxed)
2. **TTS Service (Main):** API authentication, rate limiting, voice/language mapping, response caching - **caching pattern: hash(text + voice + params) as key**
3. **Audio Processing (Main):** AudioBuffer to file conversion, metadata embedding, FFmpeg for mixing/ducking
4. **File System (Main):** Local project storage (`~/.streetvoice/projects/`), USB detection (platform-specific), transfer operations

**Critical Patterns to Follow:**

1. **TTS Caching** - Cache every TTS result by content hash; instant regeneration for unchanged scripts (cache hit < 1s); meets 30s requirement
2. **Dual AudioContext Strategy** - AudioContext for real-time preview (instant parameter changes), OfflineAudioContext for export (faster than realtime rendering)
3. **IPC Request/Response** - Structured IPC with typed channels; use contextBridge for security; clear request/response contracts
4. **Progressive Loading** - Stream large audio files; use MediaElementAudioSourceNode for background music streaming

**Anti-Patterns to Avoid:**

1. Running TTS in renderer (exposes API keys - NEVER do this)
2. Regenerating TTS on every parameter change (wastes API calls - apply speed/pitch via Web Audio graph)
3. Synchronous file operations (blocks UI - use async fs/promises)
4. Loading all projects into memory (use lazy loading with pagination)
5. Client-side only architecture (browser cannot auto-detect USB)

**Build Order:** Audio playback → TTS integration → Audio mixing → File export → USB transfer

**Confidence:** MEDIUM-HIGH (Electron/Web Audio patterns from official docs; TTS integration patterns are standard but not StreetVoice-verified)

---

### From PITFALLS.md

**CRITICAL Pitfalls (Must Address in Phase 1):**

1. **API Cost Explosion** - TTS costs spiral without aggressive caching; implement cache from day one (hash-based lookup), not as later optimization; track cost per request to validate ₹150-500 margins
   - **Prevention:** Cache TTS by hash(text+voice+params), debounce previews by 2-3s, offer "Generate Audio" button (not auto-generate)
   - **Warning signs:** API bills increase faster than customer count, margin drops below ₹100

2. **Multi-Language Quality Variation** - English sounds natural, Hindi/Telugu sounds robotic or mispronounces brand names
   - **Prevention:** Test ALL languages during provider evaluation with real announcement text (not lorem ipsum); compare Azure vs. Google for Indic quality; implement SSML pronunciation hints
   - **Phase:** Phase 1 provider selection - language quality cannot be fixed post-launch

3. **No Offline Fallback** - TTS API outage = unusable app = lost business
   - **Prevention:** Exponential backoff retry (3 attempts: 2s, 5s, 10s delays); serve cached versions for identical text; clear error messaging with retry countdown
   - **Phase:** Phase 1 error handling is not optional

4. **Rate Limiting Not Communicated** - HTTP 429 errors are cryptic, operator doesn't know if temporary or permanent
   - **Prevention:** Detect 429 errors, show clear message "Too many requests. Waiting 60s..."; implement request throttling (max 1/second); auto-retry with exponential backoff
   - **Phase:** Phase 1 - prevents production failures

**MODERATE Pitfalls (Address in Phase 2):**

5. **Audio Unintelligible on Cheap Speakers** - Music drowns out voice, or frequencies clash
   - **Prevention:** Frequency-aware ducking (cut music 200Hz-4kHz by 12-15dB during speech), not just volume reduction; test on actual ₹200-500 cheap speakers; normalize to -16 LUFS; export MP3 44.1kHz 128kbps CBR
   - **Testing:** Must verify on 3+ cheap speaker models from local market
   - **Phase:** Phase 2 audio mixing - speaker compatibility is acceptance criteria

6. **Audio Format Incompatible** - High sample rates (48kHz) or VBR encoding fail on cheap players
   - **Prevention:** Force CBR MP3 at 128kbps, 44.1kHz, mono-compatible stereo; add ID3 tags
   - **Phase:** Phase 2 - test files on 5+ speaker models, 100% playback success required

7. **No Quality Validation** - Clipping, silence, cut-off endings delivered to customers
   - **Prevention:** Automated checks (peak level < -1dBFS, no > 2s silence, duration validation); waveform visualization; mandatory preview before download
   - **Phase:** Phase 3 preview system

**MINOR Pitfalls (Polish):**

8. **Browser AutoPlay Policy Blocks Preview** - AudioContext suspended, operator thinks app is broken
   - **Prevention:** Create AudioContext on user gesture, not page load; check `audioContext.state`, show "Resume Audio" button if suspended
   - **Phase:** Phase 3 - handle from start, not as bug fix

9. **Synchronous Processing Blocks UI** - 20-30s freeze during generation
   - **Prevention:** Async/await for all TTS calls; show detailed progress states ("Generating speech... Downloading audio... Mixing..."); allow cancellation
   - **Phase:** Phase 1 - async patterns are foundational

10. **USB Transfer Fails** - Browser security prevents direct write
    - **Prevention:** Use File System Access API's showSaveFilePicker() with user gesture; clear 3-step workflow UI; fallback to Downloads folder; default filename: `vendor-announcement-YYYYMMDD-HHMMSS.mp3`
    - **Phase:** Phase 4 - test on operator's actual Windows PC + USB stick

**Technical Debt to Avoid:**

| Never Acceptable | When Acceptable (with caveat) |
|-----------------|-------------------------------|
| Hardcoding TTS credentials in frontend | N/A - use backend proxy always |
| No audio caching | N/A - caching is essential |
| Skipping cheap speaker testing | N/A - hardware testing is critical |
| Using only English for testing | Only for proof-of-concept, not MVP |
| Manual USB (no File System API) | Acceptable for MVP if streamlined |
| Fixed music volume (no ducking) | Only MVP with curated low-energy music |

**Recovery Costs:**
- API costs too high: LOW (add caching in 2-4 hours)
- Audio unintelligible: MEDIUM (implement ducking in 4-6 hours)
- Multi-language quality poor: HIGH (switch provider in 8-12 hours + API contract changes)
- USB transfer broken: MEDIUM (File System Access API + UX redesign in 4-6 hours)

**Confidence:** MEDIUM (based on web dev knowledge of TTS/Web Audio/browser APIs, not verified with 2026-specific data)

---

## Implications for Roadmap

### Recommended Phase Structure

Based on feature dependencies, architectural complexity, and pitfall prevention, the roadmap should follow this sequence:

**Phase 1: Core TTS Pipeline (Foundation) - 2-3 weeks**

**What it delivers:** Operator can enter text, select language/voice, generate speech, and preview audio

**Must include:**
- Electron app shell (main + renderer processes)
- Azure TTS integration with error handling
- **Aggressive caching from day one** (hash-based, not post-launch optimization)
- Rate limit detection and retry logic with exponential backoff
- Multi-language support (Hindi/Telugu/English) with quality validation
- Basic audio playback via Web Audio API
- Async/await patterns with loading states

**Why first:**
- Validates external API integration (highest risk)
- TTS caching is mandatory for cost control (cannot defer)
- Error handling prevents production failures (not optional)
- Multi-language quality must be evaluated during provider selection (cannot fix post-launch)

**Features from FEATURES.md:**
- Free-text script input
- Language selection
- Voice selection (male/female/neutral)
- Basic voice controls (speed/pitch - applied via Web Audio graph, not TTS regeneration)
- Real-time preview

**Pitfalls addressed:**
- #1 API Cost Explosion (caching)
- #2 Multi-Language Quality (provider selection)
- #3 No Offline Fallback (error handling)
- #4 Rate Limiting (detection + retry)
- #9 UI Blocking (async patterns)

**Research flag:** STANDARD - TTS integration is well-documented; follow Azure SDK docs and Web Audio API patterns

---

**Phase 2: Audio Mixing Engine (Core Differentiator) - 2-3 weeks**

**What it delivers:** Professional-quality audio with voice over music, optimized for cheap speakers

**Must include:**
- Background music library (5-10 royalty-free tracks, hosted locally)
- **Frequency-aware auto-ducking** (sidechaincompress filter via FFmpeg, not just volume reduction)
- Audio normalization to -16 LUFS (loudness standard for cheap speakers)
- Looping support with configurable delay
- **MP3 export: 44.1kHz, 128kbps CBR** (universal compatibility)
- **Testing on actual cheap speakers** (₹200-500 range from local market)

**Why second:**
- Requires Phase 1's TTS output as input
- Auto-ducking is complex (FFmpeg filter graphs) - needs focused effort
- Speaker compatibility is acceptance criteria (must test on hardware)
- Core differentiator vs. basic TTS services

**Features from FEATURES.md:**
- Background music mixing
- Auto-ducking (voice over music)
- Volume normalization
- Looping support with delay
- MP3 export

**Pitfalls addressed:**
- #5 Audio Unintelligible (frequency ducking + cheap speaker testing)
- #6 Format Incompatible (CBR MP3, 44.1kHz)

**Research flag:** NEEDS RESEARCH - Auto-ducking with FFmpeg sidechaincompress requires parameter tuning (threshold, ratio) with real announcement audio; cheap speaker testing identifies format edge cases

---

**Phase 3: Preview & Quality System (Workflow Optimization) - 1-2 weeks**

**What it delivers:** Operator can verify quality before delivery, reducing customer complaints

**Must include:**
- OfflineAudioContext for export (faster-than-realtime rendering)
- Waveform visualization (operator visual verification)
- Automated quality checks (peak level, silence detection, duration validation)
- Mandatory preview before download (block export until previewed)
- Volume meter during preview (real-time VU meter)
- Browser autoplay policy handling (AudioContext state check, "Resume Audio" button)

**Why third:**
- Requires Phase 2's mixing pipeline as input
- Quality validation prevents customer complaints (reduces rework)
- Autoplay handling is polish but critical for operator experience

**Features from FEATURES.md:**
- Real-time preview (enhanced with quality checks)
- Session recovery (LocalStorage state persistence)
- A/B preview (compare two versions side-by-side)

**Pitfalls addressed:**
- #7 No Quality Validation (automated checks)
- #8 AutoPlay Policy (state handling)

**Research flag:** STANDARD - Web Audio API OfflineAudioContext and autoplay policies are well-documented

---

**Phase 4: File Export & USB Transfer (Delivery) - 1-2 weeks**

**What it delivers:** Seamless file delivery to USB drives with minimal operator clicks

**Must include:**
- File System Access API integration (showSaveFilePicker with user gesture)
- USB drive detection (drivelist for cross-platform enumeration)
- Default filename format: `vendor-announcement-YYYYMMDD-HHMMSS.mp3`
- File copy operations with progress indication
- Fallback to Downloads folder if USB not available
- Project metadata persistence (SQLite or JSON) for customer re-edits
- File storage retrieval UI

**Why fourth:**
- Requires Phase 3's export pipeline
- USB transfer is optional for MVP (can manually copy files)
- Platform-specific complexity deferred until core pipeline works

**Features from FEATURES.md:**
- USB auto-detect
- Direct USB transfer
- File storage for re-edits

**Pitfalls addressed:**
- #10 USB Transfer Fails (File System Access API with clear UX)

**Research flag:** NEEDS RESEARCH - Platform-specific USB detection (Windows likely primary), File System Access API permission model, edge cases (read-only drives, USB removal during transfer)

---

**Phase 5: Premium Features (Competitive Differentiation) - 2-3 weeks**

**What it delivers:** Features that justify ₹500 pricing vs. ₹150 basic tier

**Must include:**
- Voice tone/emotion control (Azure multi-style voices: cheerful/empathetic/newscast)
- Template library (common announcement patterns with fill-in-blanks)
- Quick variations (generate same message in all 3 languages with one click)
- Customer history tracking (repeat customer identification + retrieval)
- Voice preview samples (short clips for quick voice selection)
- Smart music selection (categorize library by announcement type: sale/new product/brand)

**Why deferred:**
- Not required for MVP viability
- Builds loyalty and premium pricing after market validation
- Requires stable core pipeline (Phases 1-4)

**Features from FEATURES.md:**
- Voice tone/emotion control
- Template library
- Quick variations
- Customer history
- Voice preview samples
- Smart music selection

**Research flag:** STANDARD for templates/history (CRUD patterns); NEEDS RESEARCH for Azure multi-style voice API usage and parameters

---

**Phase 6: Business Intelligence (Optional) - 1 week**

**What it delivers:** Data-driven insights for business growth

**Must include:**
- Daily revenue tracking dashboard
- Popular voice/language analytics
- Customer retention metrics
- Pricing calculator (auto-calculate based on length, languages)

**Why last:**
- Nice to have, but doesn't improve customer experience or workflow speed
- Deferred until business scale justifies investment

**Features from FEATURES.md:**
- Daily revenue tracking
- Popular voice analytics
- Customer retention metrics
- Pricing calculator

**Research flag:** STANDARD - Basic analytics and CRUD patterns

---

### Dependency Graph

```
Phase 1: Core TTS ──┬──► Phase 2: Audio Mixing ──► Phase 3: Preview/Quality ──► Phase 4: Export/USB ──► Phase 5: Premium Features ──► Phase 6: Business Intelligence
                    │
                    └──► (UI/UX can develop in parallel)
```

**Critical Path:** 1 → 2 → 3 → 4 → 5 → 6

**Parallel Opportunities:**
- UI polish can happen alongside Phases 2-3
- Background music library curation (royalty-free sourcing) can happen during Phase 1

---

### Research Flags Summary

| Phase | Research Needed? | Reason |
|-------|------------------|--------|
| Phase 1: Core TTS | STANDARD | Azure SDK and Web Audio API have official docs; follow established patterns |
| Phase 2: Audio Mixing | **NEEDS RESEARCH** | FFmpeg auto-ducking parameters (threshold, ratio) require tuning with real audio; cheap speaker format testing identifies edge cases |
| Phase 3: Preview/Quality | STANDARD | OfflineAudioContext and autoplay policies well-documented |
| Phase 4: Export/USB | **NEEDS RESEARCH** | Platform-specific USB detection (Windows primary), File System Access API permission model, edge case handling (read-only drives, removal during transfer) |
| Phase 5: Premium Features | MINOR RESEARCH | Azure multi-style voice API usage (parameters for cheerful/empathetic/newscast); templates/history are standard CRUD |
| Phase 6: Business Intelligence | STANDARD | Basic analytics patterns |

**When to use `/gsd:research-phase`:**
- **Phase 2:** Before implementing auto-ducking - research FFmpeg sidechaincompress filter parameters and cheap speaker format requirements
- **Phase 4:** Before USB integration - research platform-specific detection libraries and File System Access API permission flows

**Skip research for:** Phases 1, 3, 6 (well-documented patterns)

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| **Stack** | HIGH | Electron, React, Azure TTS, FFmpeg, Web Audio API verified from official documentation; version numbers current as of 2026-01-20 |
| **Features** | MEDIUM | Feature priorities based on training data for TTS platforms and audio generation apps; not validated with 2026-specific API capabilities or Indian market competitive analysis |
| **Architecture** | MEDIUM-HIGH | Electron multi-process and Web Audio API patterns verified from official docs; TTS integration and caching patterns are standard but not StreetVoice-specific |
| **Pitfalls** | MEDIUM | TTS cost management, audio mixing challenges, and browser API limitations based on established web dev knowledge; not verified with 2026-specific pricing or real cheap speaker testing |

**Overall Confidence:** MEDIUM-HIGH

**Strong areas:**
- Technology stack (official docs verified)
- Electron architecture patterns (proven approach)
- Web Audio API usage (browser standard)
- FFmpeg audio processing (industry standard)

**Weak areas (require validation):**
- Azure TTS 2026 pricing and Hindi/Telugu voice quality (not verified with current data)
- Cheap speaker format compatibility (requires hardware testing with ₹200-500 speakers from Indian market)
- WhatsApp Business API 2026 status (deferred to Phase 5, research when prioritizing)
- Actual operator workflow timing (5-10 min target needs user research)
- Competitor feature sets in Indian market (unknown)

---

## Gaps to Address During Planning

### Immediate Validation Needed (Before Phase 1):

1. **Azure TTS Free Tier Limits (2026)** - Verify 500K characters/month still available for neural voices; calculate actual monthly costs for 5-10 customers/day scenario
2. **Hindi/Telugu Voice Quality** - Test Azure `hi-IN-SwaraNeural` and Telugu voices with real announcement text (not lorem ipsum); compare to Google Cloud TTS quality
3. **Operator Hardware Specs** - Confirm operator's laptop OS (Windows likely), browser (Chrome likely), USB drive formats (FAT32 likely)

### Phase-Specific Research (During Planning):

**Phase 2 (Audio Mixing):**
- **Cheap speaker procurement** - Purchase 3-5 different speaker models (₹200-500 range) from local Indian market for format/quality testing
- **Royalty-free music sourcing** - Identify and license background music library (Incompetech, YouTube Audio Library, etc.); categorize by energy level and announcement type

**Phase 4 (Export/USB):**
- **File System Access API browser support** - Verify Chrome on Windows support status; test permission model UX flow
- **USB detection edge cases** - Research handling for encrypted drives, network drives mounted as USB, read-only drives

**Phase 5 (Premium Features):**
- **WhatsApp Business API** - If prioritizing WhatsApp delivery, research 2026 API requirements, pricing, and verification process

### User Research (Before MVP Launch):

1. **Operator workflow timing** - Shadow operator for 5 customer sessions; validate 5-10 min target is realistic; identify bottlenecks
2. **Customer audio preferences** - Interview 10 street vendors about voice types, music styles, language preferences for different product categories
3. **Competitive analysis** - Research similar TTS announcement services in Indian market; identify pricing, features, quality benchmarks

---

## Sources

### High Confidence (Official Documentation - Verified)

- [Electron Documentation](https://www.electronjs.org/docs/latest/) - Version 40.0.0, process model, IPC patterns
- [React Official Site](https://react.dev/) - Version 19.2
- [Vite Official Site](https://vite.dev/) - Version 7.3.1
- [Express.js](https://expressjs.com/) - Version 5.2.1
- [Azure Text-to-Speech Language Support](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support) - Hindi, Telugu, English voice options
- [Azure Speech SDK on GitHub](https://github.com/microsoft/cognitive-services-speech-sdk-js)
- [FFmpeg About Page](https://ffmpeg.org/about.html)
- [Web Audio API - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [Node.js File System](https://nodejs.org/docs/latest/api/fs.html)

### Medium Confidence (GitHub Repositories)

- [Tauri Official Site](https://tauri.app/) - Version 2.0
- [drivelist on GitHub](https://github.com/balena-io-modules/drivelist) - USB detection
- [Google Cloud TTS Node.js SDK](https://github.com/googleapis/nodejs-text-to-speech)

### Low Confidence (Training Data - Not Verified for 2026)

- Azure TTS pricing (free tier 500K characters/month) - based on historical pricing, not verified for 2026
- fluent-ffmpeg version (~2.1.x) - training data estimate
- Howler.js version (~2.2.x) - training data estimate
- music-metadata version (~10.x) - training data estimate
- TTS platform capabilities for Indic languages - based on pre-2026 knowledge
- Cheap speaker format requirements (MP3 CBR, 44.1kHz) - audio engineering best practices, not hardware-tested

---

## Ready for Requirements Definition

**SUMMARY.md Status:** Complete and committed

**Next Steps for Orchestrator:**

1. **Immediate validation** (before requirements definition):
   - Verify Azure TTS 2026 pricing and free tier limits
   - Test Hindi/Telugu voice quality with sample announcement text
   - Confirm operator hardware specs (OS, browser)

2. **Proceed to requirements definition** with phase structure:
   - Phase 1: Core TTS Pipeline (2-3 weeks)
   - Phase 2: Audio Mixing Engine (2-3 weeks)
   - Phase 3: Preview & Quality System (1-2 weeks)
   - Phase 4: File Export & USB Transfer (1-2 weeks)
   - Phase 5: Premium Features (2-3 weeks)
   - Phase 6: Business Intelligence (1 week)

3. **Schedule phase-specific research**:
   - Use `/gsd:research-phase` before Phase 2 (FFmpeg auto-ducking parameters)
   - Use `/gsd:research-phase` before Phase 4 (USB detection platform specifics)

4. **Plan user research**:
   - Operator workflow timing study (shadow 5 sessions)
   - Customer audio preference interviews (10 vendors)
   - Competitive analysis (Indian market TTS services)

**Critical success factors:**
- TTS caching built in Phase 1 (mandatory for cost control)
- Cheap speaker testing in Phase 2 (acceptance criteria)
- Multi-language quality validated during provider selection (cannot fix post-launch)
- Async patterns and error handling from day one (prevents production failures)

---

*Research synthesis completed 2026-01-20*
*Ready for roadmap creation*
