# Requirements: StreetVoice

**Defined:** 2026-01-20
**Core Value:** Vendors get professional audio announcements in under 30 seconds that work on cheap speakers

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Application Foundation

- [ ] **APP-01**: Desktop application built with Electron runs on Windows laptop
- [ ] **APP-02**: Application launches and displays operator interface within 5 seconds
- [ ] **APP-03**: Non-technical operator can navigate interface without training
- [ ] **APP-04**: Application handles errors with clear, actionable messages
- [ ] **APP-05**: Progress indication shows status during 10-30 second generation

### Script Input

- [ ] **SCRIPT-01**: Operator can type announcement script in free-text format
- [ ] **SCRIPT-02**: Text area supports Hindi Devanagari, Telugu, and English Unicode
- [ ] **SCRIPT-03**: Character count displayed to estimate generation time
- [ ] **SCRIPT-04**: Script persists across application restarts

### TTS Generation

- [ ] **TTS-01**: System integrates with Azure TTS API for voice generation
- [ ] **TTS-02**: Operator can select language (Hindi/Telugu/English)
- [ ] **TTS-03**: Operator can select voice type (male/female/neutral) per language
- [ ] **TTS-04**: Operator can adjust voice speed (-50% to +100%)
- [ ] **TTS-05**: Operator can adjust voice pitch (-50% to +50%)
- [ ] **TTS-06**: System caches TTS results keyed by text + voice + parameters
- [ ] **TTS-07**: Cache hit returns audio in under 1 second
- [ ] **TTS-08**: API errors display clear message and allow retry
- [ ] **TTS-09**: System tracks API usage and displays cost estimate

### Audio Mixing

- [ ] **MIX-01**: System includes 5-10 pre-loaded royalty-free background music tracks
- [ ] **MIX-02**: Operator can upload additional royalty-free music files (MP3/WAV)
- [ ] **MIX-03**: Operator can select background music from library
- [ ] **MIX-04**: System mixes voice with background music using FFmpeg
- [ ] **MIX-05**: Auto-ducking reduces music volume by 12-20dB when voice plays
- [ ] **MIX-06**: Operator can adjust music volume (0-100%)
- [ ] **MIX-07**: System normalizes output to -16 LUFS for cheap speaker playback
- [ ] **MIX-08**: Mixed audio maintains voice clarity on cheap speakers

### Audio Looping

- [ ] **LOOP-01**: System generates repeating audio loop from single announcement
- [ ] **LOOP-02**: Operator can set delay between announcements (0-10 seconds)
- [ ] **LOOP-03**: Loop plays continuously without audible glitches or clicks
- [ ] **LOOP-04**: Final loop duration is configurable (5-30 minutes)

### Preview System

- [ ] **PREV-01**: Operator can preview generated audio before finalizing
- [ ] **PREV-02**: Preview updates in real-time when parameters change
- [ ] **PREV-03**: Preview player shows playback position and duration
- [ ] **PREV-04**: Preview handles browser autoplay policies gracefully
- [ ] **PREV-05**: Preview audio quality matches final export quality

### File Export

- [ ] **EXPORT-01**: System exports final audio as MP3 (128-192 kbps)
- [ ] **EXPORT-02**: MP3 file plays correctly on cheap USB speakers (₹200-500 range)
- [ ] **EXPORT-03**: System generates filename with timestamp and vendor identifier
- [ ] **EXPORT-04**: Complete generation (TTS + mix + loop + export) in under 30 seconds

### USB Transfer

- [ ] **USB-01**: System auto-detects USB drive insertion using drivelist
- [ ] **USB-02**: Operator sees notification when USB drive detected
- [ ] **USB-03**: One-click button transfers audio file to detected USB drive
- [ ] **USB-04**: Transfer displays progress and confirms completion
- [ ] **USB-05**: System handles transfer errors (full drive, read-only, etc.)

### File Storage

- [ ] **STORE-01**: System saves all generated audio files in local library
- [ ] **STORE-02**: Each saved file includes metadata (vendor name, date, script, parameters)
- [ ] **STORE-03**: Operator can search library by vendor name or date
- [ ] **STORE-04**: Operator can reload saved audio for re-edit or re-export
- [ ] **STORE-05**: Storage location is configurable by operator

### Performance

- [ ] **PERF-01**: TTS API response time under 15 seconds for 500 character script
- [ ] **PERF-02**: Audio mixing completes in under 10 seconds
- [ ] **PERF-03**: Total workflow (script → preview → export → USB) under 5 minutes
- [ ] **PERF-04**: Application remains responsive during background processing
- [ ] **PERF-05**: Memory usage stays under 512MB during normal operation

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Enhanced TTS

- **TTS-V2-01**: Voice emotion/tone control (energetic, calm, urgent)
- **TTS-V2-02**: Multi-style Azure Neural voices per language
- **TTS-V2-03**: Pronunciation dictionary for brand names and local terms

### Workflow Optimization

- **WORK-V2-01**: Announcement templates for common vendor types
- **WORK-V2-02**: Recently used scripts quick access
- **WORK-V2-03**: Quick price update without full re-edit
- **WORK-V2-04**: Keyboard shortcuts for common actions
- **WORK-V2-05**: Batch generation (multiple variations at once)

### Audio Enhancements

- **AUDIO-V2-01**: Frequency-aware ducking (200Hz-4kHz optimization)
- **AUDIO-V2-02**: Crossfade between loop iterations
- **AUDIO-V2-03**: Multiple music tracks per announcement
- **AUDIO-V2-04**: Audio waveform visualization
- **AUDIO-V2-05**: A/B preview (compare two versions)

### Business Intelligence

- **BIZ-V2-01**: Customer history tracking (which vendor got which audio)
- **BIZ-V2-02**: Analytics dashboard (daily count, revenue, popular voices)
- **BIZ-V2-03**: Re-edit tracking and pricing
- **BIZ-V2-04**: Festival announcement packs
- **BIZ-V2-05**: Multi-language variation generator

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Celebrity voice cloning | Legal risk - potential lawsuits and criminal liability |
| Copyrighted music distribution | Legal risk - copyright infringement penalties |
| Voice recording/live capture | Not needed - TTS provides sufficient quality |
| Advanced audio editing (trim/cut/effects) | Over-complicates operator workflow for diminishing returns |
| Mobile app (Android/iOS) | Laptop-based service model, no vendor-side app needed |
| Online marketplace/platform | Local service business only, not a SaaS product |
| Offline TTS generation | Cloud TTS quality justifies internet requirement |
| Template-based announcement builder | Free-text gives operators full control and flexibility |
| Multi-operator access/login | Single operator per shop, no collaboration needed |
| Payment processing integration | Cash-based service, manual tracking sufficient |
| Video generation | Audio-only service, video adds unnecessary complexity |
| Social media sharing | Vendors use USB speakers, not online distribution |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| *(populated during roadmap creation)* | | |

**Coverage:**
- v1 requirements: 45 total
- Mapped to phases: (pending roadmap)
- Unmapped: (pending roadmap)

---
*Requirements defined: 2026-01-20*
*Last updated: 2026-01-20 after initial definition*
