# Roadmap: StreetVoice

**Project:** StreetVoice - Local Audio Announcement Generator
**Core Value:** Vendors get professional audio announcements in under 30 seconds that work on cheap speakers
**Created:** 2026-01-20
**Depth:** Comprehensive (8 phases)
**Coverage:** 45/45 v1 requirements mapped

---

## Overview

This roadmap delivers a complete Electron-based audio announcement generation application through 8 sequential phases. Each phase builds on previous work, moving from application foundation through TTS integration, audio mixing, preview systems, file management, and USB delivery. The sequence ensures critical dependencies (TTS caching, multi-language support, cheap speaker optimization) are addressed early, with delivery mechanisms and polish coming later.

---

## Phases

### Phase 1: Application Foundation

**Goal:** Operator has a working Electron application with basic UI ready for feature integration.

**Dependencies:** None (foundation phase)

**Requirements:**
- APP-01: Desktop application built with Electron runs on Windows laptop
- APP-02: Application launches and displays operator interface within 5 seconds
- APP-03: Non-technical operator can navigate interface without training
- APP-04: Application handles errors with clear, actionable messages
- APP-05: Progress indication shows status during 10-30 second generation

**Success Criteria:**
1. Operator can launch application on Windows laptop and see main interface within 5 seconds
2. Application displays clear error messages when invalid operations occur
3. Progress indicators appear during long-running operations
4. Interface layout supports future features without confusing operator

**Plans:** 4 plans

Plans:
- [ ] 01-01-PLAN.md — Initialize Electron with electron-vite and secure IPC architecture
- [ ] 01-02-PLAN.md — Create operator-friendly UI layout with feature sections
- [ ] 01-03-PLAN.md — Implement error handling with boundaries and fallback UI
- [ ] 01-04-PLAN.md — Add progress indication system with visual feedback

---

### Phase 2: Script Input System

**Goal:** Operator can enter announcement scripts in Hindi, Telugu, and English with proper Unicode support.

**Dependencies:** Phase 1 (application shell)

**Requirements:**
- SCRIPT-01: Operator can type announcement script in free-text format
- SCRIPT-02: Text area supports Hindi Devanagari, Telugu, and English Unicode
- SCRIPT-03: Character count displayed to estimate generation time
- SCRIPT-04: Script persists across application restarts

**Success Criteria:**
1. Operator can type Hindi Devanagari characters without font issues
2. Operator can type Telugu Unicode characters without font issues
3. Character count updates in real-time as operator types
4. Script content persists when application closes and reopens
5. Text area handles mixed-language input (Hindi + English in same script)

---

### Phase 3: TTS Integration

**Goal:** Operator can generate speech audio from script using Azure TTS with multi-language and voice control.

**Dependencies:** Phase 2 (script input)

**Requirements:**
- TTS-01: System integrates with Azure TTS API for voice generation
- TTS-02: Operator can select language (Hindi/Telugu/English)
- TTS-03: Operator can select voice type (male/female/neutral) per language
- TTS-04: Operator can adjust voice speed (-50% to +100%)
- TTS-05: Operator can adjust voice pitch (-50% to +50%)
- TTS-06: System caches TTS results keyed by text + voice + parameters
- TTS-07: Cache hit returns audio in under 1 second
- TTS-08: API errors display clear message and allow retry
- TTS-09: System tracks API usage and displays cost estimate

**Success Criteria:**
1. Operator enters script, selects Hindi, and generates natural-sounding speech
2. Operator switches to Telugu and generates speech without quality drop
3. Generated speech plays back immediately on second request (cache hit under 1 second)
4. Azure API errors show clear message with retry button (not cryptic codes)
5. Cost estimate updates after each generation showing API usage
6. Voice speed and pitch adjustments apply without regenerating TTS (Web Audio processing)

---

### Phase 4: Audio Mixing Engine

**Goal:** Professional audio announcements with voice over background music, optimized for cheap speakers.

**Dependencies:** Phase 3 (TTS generation provides voice track)

**Requirements:**
- MIX-01: System includes 5-10 pre-loaded royalty-free background music tracks
- MIX-02: Operator can upload additional royalty-free music files (MP3/WAV)
- MIX-03: Operator can select background music from library
- MIX-04: System mixes voice with background music using FFmpeg
- MIX-05: Auto-ducking reduces music volume by 12-20dB when voice plays
- MIX-06: Operator can adjust music volume (0-100%)
- MIX-07: System normalizes output to -16 LUFS for cheap speaker playback
- MIX-08: Mixed audio maintains voice clarity on cheap speakers
- LOOP-01: System generates repeating audio loop from single announcement
- LOOP-02: Operator can set delay between announcements (0-10 seconds)
- LOOP-03: Loop plays continuously without audible glitches or clicks
- LOOP-04: Final loop duration is configurable (5-30 minutes)

**Success Criteria:**
1. Operator selects background music and generates mixed audio with voice clearly audible over music
2. Music volume automatically reduces by 12-20dB during speech (auto-ducking active)
3. Generated audio plays clearly on cheap battery-powered speakers (₹200-500 range tested)
4. Operator sets 5-second delay and generates 10-minute loop without clicks between iterations
5. Final audio normalized to -16 LUFS for consistent loudness

---

### Phase 5: Preview System

**Goal:** Operator can preview audio in real-time before finalizing, with quality validation.

**Dependencies:** Phase 4 (mixed audio available for preview)

**Requirements:**
- PREV-01: Operator can preview generated audio before finalizing
- PREV-02: Preview updates in real-time when parameters change
- PREV-03: Preview player shows playback position and duration
- PREV-04: Preview handles browser autoplay policies gracefully
- PREV-05: Preview audio quality matches final export quality

**Success Criteria:**
1. Operator clicks Preview and hears mixed audio immediately
2. Operator adjusts voice speed slider and preview updates without regenerating TTS
3. Preview player shows current position and total duration
4. If browser blocks autoplay, Resume Audio button appears with clear message
5. Preview audio quality matches final exported MP3 quality

---

### Phase 6: Export & Storage

**Goal:** Generated audio exports as MP3 files and saves with metadata for future re-edits.

**Dependencies:** Phase 5 (preview confirms audio quality)

**Requirements:**
- EXPORT-01: System exports final audio as MP3 (128-192 kbps)
- EXPORT-02: MP3 file plays correctly on cheap USB speakers (₹200-500 range)
- EXPORT-03: System generates filename with timestamp and vendor identifier
- EXPORT-04: Complete generation (TTS + mix + loop + export) in under 30 seconds
- STORE-01: System saves all generated audio files in local library
- STORE-02: Each saved file includes metadata (vendor name, date, script, parameters)
- STORE-03: Operator can search library by vendor name or date
- STORE-04: Operator can reload saved audio for re-edit or re-export
- STORE-05: Storage location is configurable by operator

**Success Criteria:**
1. Operator clicks Export and receives MP3 file in under 30 seconds (total workflow)
2. Exported MP3 plays on cheap USB speakers without format errors
3. Filename format includes timestamp and vendor identifier (e.g., vendor-announcement-20260120-143522.mp3)
4. Operator searches library by vendor name and finds previous announcements
5. Operator reloads saved audio, edits script, and re-exports without starting from scratch
6. Storage location can be changed to external drive or network path

---

### Phase 7: USB Transfer

**Goal:** Seamless one-click transfer of audio files to vendor's USB drives.

**Dependencies:** Phase 6 (exported MP3 files ready for transfer)

**Requirements:**
- USB-01: System auto-detects USB drive insertion using drivelist
- USB-02: Operator sees notification when USB drive detected
- USB-03: One-click button transfers audio file to detected USB drive
- USB-04: Transfer displays progress and confirms completion
- USB-05: System handles transfer errors (full drive, read-only, etc.)

**Success Criteria:**
1. Operator inserts USB drive and sees notification within 2 seconds
2. Operator clicks Transfer button and file copies to USB root directory
3. Progress indicator shows transfer status and confirms completion
4. If USB drive is full, clear error message appears with suggested action
5. If USB is read-only, error message suggests checking drive lock switch

---

### Phase 8: Performance Optimization

**Goal:** Application meets all performance targets under real-world operator workflow conditions.

**Dependencies:** Phase 7 (all features complete for end-to-end testing)

**Requirements:**
- PERF-01: TTS API response time under 15 seconds for 500 character script
- PERF-02: Audio mixing completes in under 10 seconds
- PERF-03: Total workflow (script → preview → export → USB) under 5 minutes
- PERF-04: Application remains responsive during background processing
- PERF-05: Memory usage stays under 512MB during normal operation

**Success Criteria:**
1. 500-character Hindi script generates TTS response in under 15 seconds
2. Audio mixing (voice + music + looping) completes in under 10 seconds
3. Complete operator workflow (from script entry to USB transfer) completes in under 5 minutes
4. UI remains responsive during TTS generation and audio mixing (no frozen interface)
5. Memory usage stays below 512MB during typical session (10 consecutive announcements)

---

## Progress

| Phase | Status | Requirements | Completion |
|-------|--------|--------------|------------|
| 1 - Application Foundation | Planning Complete | 5/5 | 0% |
| 2 - Script Input System | Pending | 4/4 | 0% |
| 3 - TTS Integration | Pending | 9/9 | 0% |
| 4 - Audio Mixing Engine | Pending | 12/12 | 0% |
| 5 - Preview System | Pending | 5/5 | 0% |
| 6 - Export & Storage | Pending | 9/9 | 0% |
| 7 - USB Transfer | Pending | 5/5 | 0% |
| 8 - Performance Optimization | Pending | 5/5 | 0% |

**Overall Progress:** 0/45 requirements complete (0%)

---

## Notes

### Critical Path
Phase 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 (strict sequential dependencies)

### Key Architectural Decisions
- **Phase 3 caching is mandatory**: TTS caching must be implemented from day one, not deferred as optimization (cost control requirement)
- **Phase 4 cheap speaker testing**: Audio mixing acceptance criteria requires testing on actual ₹200-500 speakers from Indian market
- **Phase 6 performance target**: 30-second total generation is hard requirement, not aspirational goal

### Research Flags (from SUMMARY.md)
- **Phase 4**: Research FFmpeg sidechaincompress filter parameters before implementation
- **Phase 7**: Research platform-specific USB detection on Windows before implementation

---

*Last updated: 2026-01-20*
