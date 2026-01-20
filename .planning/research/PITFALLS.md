# Pitfalls Research

**Domain:** Web-based TTS and Audio Generation for Vendor Announcements
**Researched:** 2026-01-20
**Confidence:** MEDIUM

## Critical Pitfalls

### Pitfall 1: API Cost Explosion from Inefficient TTS Usage

**What goes wrong:**
TTS API costs spiral out of control, eating into the ₹150-500 per audio margin. Projects often underestimate character counts and don't account for regenerations, testing, and previews. At 5-10 customers/day with multi-language support, costs can exceed ₹200/day if not managed.

**Why it happens:**
- Developers call TTS API for every preview/edit cycle
- Character count estimation is wrong (Hindi/Telugu characters may be counted differently)
- No caching of identical announcements
- Testing in production with paid API calls
- Not accounting for error retries in cost calculations

**How to avoid:**
- Implement aggressive caching: Cache TTS output by text hash + voice + language
- Use preview throttling: Debounce preview requests by 2-3 seconds
- Offer text preview first, then "Generate Audio" button (not auto-generate)
- Track API costs per request in development to understand real margins
- Use free tier or cheaper TTS for testing/development
- Implement character count validation BEFORE API call

**Warning signs:**
- API bills increase faster than customer count
- Margin per audio dropping below ₹100
- Users complaining about slow previews (caused by excessive API calls)
- High number of identical text → TTS conversions (cache misses)

**Phase to address:**
Phase 1 (Core TTS Integration) - Build caching from day one, not as optimization later

---

### Pitfall 2: Audio Mixing Produces Unintelligible Speech

**What goes wrong:**
The final audio has music drowning out the voice, or voice sounds muffled/distorted on cheap speakers. Music frequencies clash with speech, making announcements unusable for their purpose.

**Why it happens:**
- Simply lowering music volume (e.g., 50%) without frequency-based ducking
- Not testing on actual cheap speakers (only testing on development laptop/headphones)
- Using music with heavy bass/mid-range that masks speech frequencies
- No normalization or compression on final output
- Mixing at wrong sample rates or bit depths

**How to avoid:**
- Apply frequency-aware ducking: Cut music frequencies in 200Hz-4kHz range (speech range) by 12-15dB when voice is present
- Use sidechain compression: Music dynamically ducks when voice is active
- Test on actual cheap USB speakers (₹200-500 range) from local market
- Normalize final output to -14 LUFS for consistent loudness
- Export at 44.1kHz/16-bit MP3 at 128kbps minimum (good quality/size balance)
- Provide A/B comparison in UI: "Voice Only" vs "Voice + Music" toggle

**Warning signs:**
- Customer complaints about "can't hear the announcement"
- Music dominates even at 30% volume
- Audio sounds fine on headphones but bad on speakers
- Consonants (t, k, p, s) are lost in mix

**Phase to address:**
Phase 2 (Audio Mixing Engine) - Implement proper ducking and compression, not just volume adjustment. Testing on cheap speakers must be acceptance criteria.

---

### Pitfall 3: Browser AutoPlay Policy Blocks Audio Preview

**What goes wrong:**
Users click "Preview" but nothing plays. Web Audio API context is in "suspended" state due to browser autoplay policies. This is confusing for non-technical operators who think the app is broken.

**Why it happens:**
- AudioContext created on page load instead of user gesture
- No user interaction before attempting playback
- Error handling doesn't explain autoplay block
- Mobile browsers have stricter policies than desktop

**How to avoid:**
- Create AudioContext only on first user click (button press, not page load)
- Add "Resume Audio" button if context is suspended
- Check `audioContext.state` before playback: If suspended, show UI prompt
- Use `audioContext.resume()` before playing audio
- Show clear error message: "Click here to enable audio playback"
- Test on mobile browsers (Chrome Android, Safari iOS) where policies are strictest

**Warning signs:**
- Console shows "AudioContext was not allowed to start"
- Playback works on second click but not first
- Works in development but fails for operator
- Audio plays on desktop but not mobile

**Phase to address:**
Phase 3 (Preview System) - Handle autoplay policies from the start, not as bug fix later

---

### Pitfall 4: Synchronous Audio Processing Blocks UI for 20+ Seconds

**What goes wrong:**
When user clicks "Generate", the UI freezes for 20-30 seconds while TTS API call, audio download, mixing, and encoding happen synchronously on main thread. Operator thinks browser crashed.

**Why it happens:**
- Waiting for TTS API response without async/await properly
- Audio mixing and encoding done synchronously in main thread
- No loading states or progress indication
- Assuming "it's fast enough" without measuring on slow connections

**How to avoid:**
- Use async/await for all TTS API calls
- Process audio in Web Audio API (async by design)
- Show detailed progress states:
  - "Generating speech..." (TTS API call)
  - "Downloading audio..." (fetch in progress)
  - "Mixing audio..." (Web Audio processing)
  - "Preparing download..." (creating blob)
- Add estimated time remaining based on historical averages
- Allow cancellation during generation
- Offload heavy processing to Web Workers if needed

**Warning signs:**
- UI becomes unresponsive during generation
- No feedback for >3 seconds after clicking Generate
- Browser "Not Responding" warnings
- Operator clicking multiple times thinking it didn't work

**Phase to address:**
Phase 1 (Core TTS Integration) - Async patterns and loading states are foundational, not polish

---

### Pitfall 5: USB File Transfer Fails Due to Browser Security Restrictions

**What goes wrong:**
Browser cannot directly write to USB drives. Projects assume File System Access API can write anywhere, but it requires user permission per file and cannot auto-detect USB drives or write without explicit user action.

**Why it happens:**
- Assuming browser has filesystem access like desktop apps
- Not understanding File System Access API limitations
- Trying to auto-transfer without user gesture
- Not testing on actual target hardware (operator's PC + USB stick)

**How to avoid:**
- Use File System Access API's `showSaveFilePicker()` for user-initiated saves
- Provide clear workflow: "1. Click Download 2. Choose USB drive 3. Click Save"
- Fallback to standard download (browser's download folder) if API not supported
- Set default filename format: `vendor-announcement-YYYYMMDD-HHMMSS.mp3`
- Remember last used directory (with permission) to reduce clicks
- Test on Windows (likely operator OS) with actual USB stick

**Warning signs:**
- "Permission denied" errors on file write
- Files going to Downloads folder instead of USB
- Operator confused about where files are saved
- Multi-step process for simple file transfer

**Phase to address:**
Phase 4 (File Export System) - USB workflow must match operator's mental model, test with actual operator

---

### Pitfall 6: Multi-Language TTS Quality Varies Drastically

**What goes wrong:**
English TTS sounds natural, but Hindi/Telugu TTS sounds robotic or mispronounces common words (especially brand names, local terms). This creates inconsistent quality across languages, frustrating customers.

**Why it happens:**
- Using single TTS provider without testing all language quality
- Not accounting for Indic language pronunciation nuances
- Assuming all neural TTS voices are equal quality
- Not testing with actual vendor announcement text (local brand names, prices)

**How to avoid:**
- Test ALL target languages (Hindi, Telugu, English) during provider evaluation
- Use sample text from real announcements: brand names, prices, offers
- Compare multiple TTS providers for Indic languages:
  - Google Cloud TTS (Wavenet voices for hi-IN, te-IN)
  - Azure TTS (Neural voices for Indian languages)
  - Elevenlabs (if budget allows, premium quality)
- Implement pronunciation hints/SSML for common mispronunciations
- Provide voice selection per language (some voices better for announcements)
- Get operator feedback on quality before launch

**Warning signs:**
- Customers prefer English even for Hindi-speaking customers
- Complaints about "robot voice" in local languages
- Brand names consistently mispronounced
- Operator manually editing text to "fix" pronunciation

**Phase to address:**
Phase 1 (Core TTS Integration) - Language quality evaluation happens during provider selection, not after launch

---

### Pitfall 7: No Offline Fallback When TTS API is Down

**What goes wrong:**
TTS API has outage or rate limit hit, entire app becomes unusable. With 5-10 customers/day, a 2-hour outage means lost business and angry customers at the shop.

**Why it happens:**
- Assuming cloud APIs have 100% uptime
- No error handling or retry logic
- No cached fallback content
- Not monitoring API health

**How to avoid:**
- Implement exponential backoff retry (3 attempts with 2s, 5s, 10s delays)
- Cache previously generated TTS audio: If text is identical, use cached version
- Show clear error to operator: "TTS service temporarily unavailable. Retry in 2 minutes or use cached version if available."
- Implement graceful degradation: Allow audio upload as fallback if TTS fails
- Monitor API status: Check provider status page before retry
- Log API failures to identify patterns (specific times, languages)

**Warning signs:**
- Random "generation failed" errors
- Works fine for hours then stops
- Errors at specific times (rate limit windows)
- No way to recover without page refresh

**Phase to address:**
Phase 1 (Core TTS Integration) - Error handling is not optional for production reliability

---

### Pitfall 8: Audio Format Incompatible with Cheap USB Speakers

**What goes wrong:**
Generated MP3 files don't play on cheap USB speakers or play with artifacts/distortion. Operator discovers this after delivery, causing customer complaints and rework.

**Why it happens:**
- Using high sample rates (48kHz) that cheap DACs can't handle
- Variable bit rate (VBR) MP3 encoding not supported by simple players
- Using formats other than MP3 (WebM, OGG work in browser, not on speakers)
- Stereo audio when speaker is mono (phase cancellation issues)

**How to avoid:**
- Export as MP3 with constant bit rate (CBR): 128kbps or 192kbps
- Use 44.1kHz sample rate (CD quality, universally supported)
- Convert to mono or ensure mono-compatible stereo (no phase issues)
- Add ID3 tags for metadata (title, artist) for better player display
- Test on actual cheap speakers from local market (₹200-500 range)
- Provide format validation: Check file plays on target hardware before delivery

**Warning signs:**
- "File format not supported" on playback devices
- Audio plays in browser but not on speakers
- Distortion or artifacts on cheap hardware
- Customers returning with playback issues

**Phase to address:**
Phase 2 (Audio Mixing Engine) - Output format compatibility is acceptance criteria, not post-launch fix

---

### Pitfall 9: No Audio Quality Validation Before Delivery

**What goes wrong:**
Generated audio has clipping, silence, volume inconsistencies, or cut-off endings. Operator delivers to customer without catching quality issues, damaging reputation.

**Why it happens:**
- Assuming mixing algorithm always produces good output
- No automated quality checks (peak levels, silence detection)
- Operator can't easily verify quality (no waveform, no metrics)
- Rushing through generation without preview

**How to avoid:**
- Implement automated quality checks:
  - Peak level detection: Warn if >-1dBFS (clipping) or <-20dBFS (too quiet)
  - Silence detection: Warn if >2 seconds of silence
  - Duration validation: Expected ~30 seconds, warn if <10s or >60s
- Show waveform visualization: Operator can visually verify audio looks correct
- Mandatory preview: Block download until audio is previewed at least once
- Volume meter: Real-time VU meter during preview
- Before/after comparison: Show input music vs mixed output levels

**Warning signs:**
- Customer complaints about audio quality
- Repeated regenerations for same announcement
- Operator asking "does this sound right?"
- Inconsistent volume across deliveries

**Phase to address:**
Phase 3 (Preview System) - Quality validation prevents customer complaints, build it early

---

### Pitfall 10: Rate Limiting Not Communicated to User

**What goes wrong:**
TTS API rate limits hit (e.g., Google Cloud: 100 requests/minute), requests fail silently or with cryptic errors. Operator doesn't know if it's temporary or permanent failure.

**Why it happens:**
- Not checking API response codes (429 = rate limit)
- No user-friendly error messages for rate limits
- Retry logic without exponential backoff makes it worse
- Not tracking request count to predict limits

**How to avoid:**
- Detect rate limit errors (HTTP 429) and show clear message: "Too many requests. Waiting 60 seconds before retry..."
- Implement request throttling on client: Max 1 request/second
- Show rate limit status: "API quota: 45/100 requests remaining this minute"
- Auto-retry with exponential backoff after rate limit (wait time doubles each retry)
- Cache aggressively to reduce API calls
- If rate limits are consistent blocker, upgrade API tier or switch provider

**Warning signs:**
- Errors come in bursts (works for several requests, then fails)
- "Quota exceeded" or "Too many requests" errors
- Requests fail around specific times (rate limit window resets)
- Success rate drops during busy periods (multiple customers in shop)

**Phase to address:**
Phase 1 (Core TTS Integration) - Rate limit handling prevents production failures

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcoding TTS provider credentials in frontend | Fast to implement, no backend needed | Credentials exposed in browser, potential API abuse, can't rotate keys | Never - use backend proxy even for MVP |
| No audio caching, regenerate every preview | Simple architecture, always fresh | API costs 10x higher, slow previews, rate limits | Never - caching is essential |
| Using only English for testing | Development faster with one language | Hindi/Telugu quality problems discovered at launch | Only for proof-of-concept, not MVP |
| Skipping cheap speaker testing | Dev machines have good audio | Format/quality issues discovered by customers | Never - hardware testing is critical |
| Manual USB file saving (no File System Access API) | Works on all browsers | Extra steps frustrate operator, slows workflow | Acceptable for MVP if operator workflow is streamlined |
| Fixed music volume (e.g., 30%) instead of ducking | Easy to implement | Voice intelligibility varies by music choice | Only acceptable for MVP with curated low-energy music |

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| TTS API (Google/Azure) | Passing raw user text without sanitization | Sanitize input: Remove SSML injection, validate character limits, escape special characters |
| TTS API credentials | Storing API keys in frontend code | Use backend proxy to hide credentials, implement request signing |
| Audio file URLs from TTS | Assuming URLs are permanent | Download and cache audio immediately; URLs may expire in 1-24 hours |
| Multi-language TTS | Using single language code for all variants | Use specific locale codes: `hi-IN` not `hi`, `te-IN` not `te` for better quality |
| Background music URLs | Hotlinking to external music sources | Host music locally or use CDN; external sources may go down or rate-limit |
| File System Access API | Calling showSaveFilePicker() without user gesture | Trigger only from button click; async calls from API responses will fail |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Loading all music files on page load | Initial page load takes 10+ seconds | Lazy load music, fetch on demand when selected | >5 music tracks or >2MB total |
| No debouncing on text input for preview | TTS API called on every keystroke | Debounce by 2-3 seconds, only generate on pause | Any production use |
| Storing cached audio in memory only | Page refresh loses all cache, re-fetches everything | Use IndexedDB for persistent cache across sessions | >10 cached items |
| Sequential audio processing (TTS → download → mix → encode) | Total time is sum of all steps | Pipeline processing: Start mixing while download continues | Any audio >10 seconds |
| No request queuing for TTS | Multiple simultaneous requests hit rate limits | Queue requests, process one at a time with backoff | >2 users or rapid generation |
| Creating new AudioContext per playback | Memory leak, eventually crashes browser | Create once, reuse for all playback operations | >20 playbacks per session |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| TTS API keys in frontend JavaScript | Key theft, API abuse costing thousands | Backend proxy for all TTS calls, frontend only sends text |
| No input validation on announcement text | SSML injection attacks, API abuse with mega-long text | Validate length (max 500 chars), strip SSML tags, sanitize input |
| Audio files served without authentication | Anyone can download all generated announcements | Use signed URLs with expiration, or serve from authenticated endpoint |
| No rate limiting on generation endpoint | Attacker can drain API quota | Implement client-side and server-side rate limiting (1 request/5 seconds) |
| Music files served from arbitrary URLs | CORS issues, mixed content warnings, hotlinking | Host music on same domain or trusted CDN with CORS headers |

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No loading state during 10-30s generation | Operator thinks app froze, clicks multiple times | Show progress bar with stages: "Generating speech (5s)... Mixing audio (3s)... Ready!" |
| Preview plays automatically on generation | Unexpected audio in shop environment, startles customers | "Preview" button after generation, don't auto-play |
| No way to regenerate with same settings | Operator has to re-enter all text if they want to retry | "Regenerate" button preserves all settings, just re-runs |
| Download filename is generic "audio.mp3" | Hard to organize multiple announcements | Filename includes date/time: `announcement-2026-01-20-14-30.mp3` |
| No indication of audio duration before generation | Operator doesn't know if announcement fits <30s requirement | Show estimated duration based on text length + music |
| Can't compare voice options | Operator can't decide which TTS voice sounds better | Side-by-side preview: Generate with 2-3 voices, let operator choose |
| No undo for settings changes | Operator accidentally changes language, loses settings | "Undo" or "Reset to last" button for settings |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **TTS Integration:** Often missing error handling for rate limits, timeouts, and API failures — verify retry logic and user-friendly error messages exist
- [ ] **Audio Mixing:** Often missing frequency-based ducking, just volume reduction — verify speech frequencies are clear in spectrum analyzer
- [ ] **File Export:** Often missing format validation for target hardware — verify actual playback on cheap USB speakers, not just browser
- [ ] **Multi-language Support:** Often missing quality testing for Indic languages — verify Hindi/Telugu with actual announcement text, not lorem ipsum
- [ ] **Preview System:** Often missing autoplay policy handling — verify works on fresh browser session without prior user interaction
- [ ] **Caching:** Often missing cache invalidation strategy — verify cache doesn't serve stale audio when music or voice changes
- [ ] **Progress Indication:** Often missing time estimates — verify operator knows how long to wait, not just "loading..."
- [ ] **API Cost Tracking:** Often missing per-request cost logging — verify can calculate actual margin per audio generated

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| API costs too high | LOW | Add aggressive caching (2-4 hours work), switch to cheaper tier or provider if needed |
| Audio unintelligible on speakers | MEDIUM | Implement frequency ducking (4-6 hours), adjust mixing parameters, retest on hardware |
| Browser autoplay blocks | LOW | Add AudioContext resume prompt (1-2 hours), test on all target browsers |
| UI freezes during generation | LOW | Add loading states and async/await (2-3 hours), no architecture change needed |
| USB transfer doesn't work | MEDIUM | Implement File System Access API with fallback (4-6 hours), requires UX redesign |
| Multi-language quality poor | HIGH | Switch TTS provider (8-12 hours including testing), may require API contract changes |
| No offline fallback | MEDIUM | Add caching and retry logic (4-6 hours), requires error handling refactor |
| Audio format incompatible | LOW | Change export settings to CBR MP3 44.1kHz (1 hour), regenerate test files |
| No quality validation | MEDIUM | Add waveform analysis and quality checks (6-8 hours), integrate into workflow |
| Rate limiting issues | LOW | Add throttling and better error messages (2-3 hours), may need API tier upgrade |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| API cost explosion | Phase 1: Core TTS | Track costs per request; verify cache hit rate >60% for repeated text |
| Unintelligible audio mixing | Phase 2: Audio Mixing | Test on 3+ cheap speakers; verify speech clarity with A/B test vs voice-only |
| Browser autoplay policy | Phase 3: Preview System | Test on fresh browser session; verify clear UI prompt if suspended |
| UI blocking during generation | Phase 1: Core TTS | Measure UI responsiveness; verify no >500ms main thread blocks |
| USB transfer failures | Phase 4: File Export | Test on operator's actual hardware; verify <3 clicks to USB save |
| Multi-language quality | Phase 1: Core TTS | Blind test with native speakers; verify naturalness rating >7/10 |
| No offline fallback | Phase 1: Core TTS | Simulate API outage; verify graceful degradation with cached content |
| Audio format incompatibility | Phase 2: Audio Mixing | Test files on 5+ speaker models from local market; 100% playback success |
| No quality validation | Phase 3: Preview System | Test with intentionally bad audio; verify automated warnings trigger |
| Rate limiting not communicated | Phase 1: Core TTS | Trigger rate limit in testing; verify clear user message and auto-retry |

## Sources

**Note:** This research is based on web searches conducted on 2026-01-20. The searches returned limited specific results, so findings are synthesized from general web development knowledge of TTS integration, Web Audio API, and browser file handling patterns. Confidence is MEDIUM because:

- TTS API integration patterns (rate limits, costs, multi-language) are well-established but not verified with current 2026 pricing
- Web Audio API limitations (autoplay policy, mixing techniques) are based on established browser behavior
- Audio format compatibility (cheap speaker requirements) is based on general audio engineering knowledge
- File System Access API limitations are documented browser behavior

**Recommendations for validation:**
- Verify current TTS API pricing for Google Cloud TTS, Azure TTS for Hindi/Telugu voices
- Test actual cheap USB speakers from Indian market (₹200-500 range) to validate format requirements
- Benchmark real TTS API latency for character counts typical of vendor announcements (50-200 characters)
- Validate File System Access API support in operator's target browser (likely Chrome on Windows)

---
*Pitfalls research for: Web-based TTS and Audio Generation*
*Researched: 2026-01-20*
