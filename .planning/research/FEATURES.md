# Feature Landscape

**Domain:** Audio generation and TTS for professional vendor announcements
**Researched:** 2026-01-20
**Confidence:** MEDIUM (based on training data - WebSearch unavailable, no Context7 coverage for domain-specific products)

## Table Stakes

Features users expect. Missing = product feels incomplete or service cannot operate.

### Voice/TTS Features

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Free-text script input | Core functionality - users provide custom messages | Low | Standard textarea input |
| Voice selection (male/female/neutral) | Different products need different brand voices | Low | Cloud TTS providers offer this |
| Multi-language support (Hindi/Telugu/English) | Indian market requirement - vendors serve diverse customers | Medium | Cloud TTS required, language switching UI |
| Real-time preview | Must hear result before paying/finalizing | Medium | Player component, state management |
| Voice speed control | Normal speech too fast/slow for announcements | Low | TTS API parameter |
| Voice pitch control | Adjust tone for brand personality | Low | TTS API parameter |

### Audio Processing Features

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Background music mixing | Plain voice sounds unprofessional, music adds polish | Medium | Audio mixing library, volume balance |
| Auto-ducking (voice over music) | Voice must be clear when speaking | Medium | Dynamic audio processing, timing sync |
| Volume normalization | Output must work on cheap speakers consistently | Medium | Audio analysis and adjustment |
| Looping support | Announcements repeat continuously on vendor carts | Medium | Seamless loop point detection/configuration |
| Loop delay configuration | Control gap between repetitions | Low | Timer logic in audio generation |

### Export/Delivery Features

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| USB auto-detect | Customers bring USB drives - manual file transfer too slow | Medium | USB device detection API, cross-browser challenges |
| Direct USB transfer | 5-10 min workflow requires fast delivery | Medium | File system access, permissions |
| MP3 export | Universal format for cheap speaker compatibility | Low | Audio encoding, standard format |
| File storage for re-edits | Customers return to tweak announcements | Medium | Database/filesystem, retrieval UI |

### Workflow/Productivity Features

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Generation under 30s | Business model requires fast turnaround | High | Cloud TTS latency + processing optimization |
| Simple UI for operator | Service operator may not be tech-savvy | Medium | UX design, minimal steps |
| Session recovery | Don't lose work if browser crashes during customer session | Medium | LocalStorage/session state |

## Differentiators

Features that set product apart. Not expected, but valued.

### Premium Voice Features

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Voice tone/emotion control | Happy vs serious vs urgent announcements | High | Advanced TTS APIs (ElevenLabs, Azure Neural), expensive |
| Voice preview before customization | Hear voice options quickly without generating full audio | Low | Short sample audio for each voice |
| Regional accent selection | Hindi with Delhi vs Mumbai accent, Telugu with Hyderabad accent | High | TTS provider must support, may not exist |
| Voice consistency profiles | Save customer's preferred voice settings for repeat visits | Medium | Database schema, profile management |

### Advanced Audio Processing

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Smart music selection | Suggest background music by announcement type (sale/new product/brand) | Medium | Music library categorization, recommendation logic |
| Music fade in/out | Professional audio polish | Low | Audio envelope processing |
| Multi-track mixing | Voice + music + sound effects (e.g., bell sound) | High | Complex audio mixing, timeline management |
| Audio quality presets | "High quality" vs "Low file size" for different USB capacity | Low | Encoding settings presets |
| Noise gate/cleanup | Remove background noise if recording live additions | High | Audio processing algorithms, may not be needed for pure TTS |

### Workflow Enhancements

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Template library | Common announcement patterns (sale, new product, shop hours) with blanks to fill | Medium | Template storage, variable substitution |
| Quick variations | Generate same message in all 3 languages with one click | Medium | Language switching orchestration, bulk generation |
| Customer history | Track what each customer ordered previously | Medium | Customer database, search/lookup UI |
| Pricing calculator | Auto-calculate price based on length, languages, revisions | Low | Business logic, pricing rules |
| Batch export | Generate multiple variations, export all to USB | Medium | Queue management, parallel processing |
| A/B preview | Compare two versions side-by-side (different voices, music, etc.) | Medium | Dual player UI, state management |

### Export/Delivery Enhancements

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| QR code for remote download | Customer can download from phone if forgot USB | Low | QR generation, temporary file hosting |
| WhatsApp direct send | Send audio file to customer's WhatsApp | Medium | WhatsApp Business API integration, verification |
| Multiple format export | MP3 + WAV + M4A for different devices | Low | Multiple encoding passes |
| Auto-rename files | Descriptive filenames (vendor-name-product-date.mp3) | Low | String formatting, customer name input |
| File compression | Fit more announcements on small USB drives | Low | Bitrate adjustment, quality tradeoff |

### Business Intelligence

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Daily revenue tracking | See earnings per day/week/month | Low | Transaction logging, aggregation queries |
| Popular voice analytics | Which voices/languages most requested | Low | Usage analytics, simple dashboard |
| Customer retention metrics | Identify repeat customers, track loyalty | Medium | Customer identification, analytics |

## Anti-Features

Features to explicitly NOT build. Common mistakes in this domain.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Voice cloning/custom voice training | Too expensive, too slow (minutes to train), overkill for vendor announcements | Use high-quality pre-trained voices from cloud TTS |
| Live recording/microphone input | Adds complexity, worse quality than TTS, not needed for scripted announcements | Pure TTS workflow, skip audio recording entirely |
| Advanced audio editing (cut/trim/splice) | Scope creep - this is an announcement generator, not an audio editor | Generate correct audio from inputs, don't allow post-generation editing |
| Cloud storage/user accounts | Adds complexity, privacy concerns, hosting costs | Local file storage, USB delivery, optional customer name for retrieval |
| Mobile app | Development cost, app store management, not needed for operator-run service | Responsive web app on operator's computer is sufficient |
| Real-time collaboration | Unnecessary - single operator with single customer | Single-user session model |
| Video/image support | Out of scope - audio only | Focus on audio quality |
| Music composition/AI music generation | Too complex, too slow, existing music library sufficient | Curated library of royalty-free music tracks |
| Social media sharing | Privacy - customers may not want announcements shared | Keep it private, customer owns the file |
| Speech-to-text (transcription) | Workflow is text → audio, not audio → text | Focus on TTS quality |
| Podcast/long-form features (chapters, show notes) | Wrong use case - announcements are <60s typically | Optimize for short-form repetitive content |

## Feature Dependencies

```
Core TTS Flow:
Script Input → Language Selection → Voice Selection → TTS Generation → Preview
                                                                            ↓
                                                                      [Satisfied?]
                                                                            ↓
                                                                    Background Music Selection
                                                                            ↓
                                                                    Auto-ducking + Mixing
                                                                            ↓
                                                                      Loop Configuration
                                                                            ↓
                                                                      Final Preview
                                                                            ↓
                                                                    Export to USB/QR

Dependencies:
- Voice customization (speed/pitch/tone) REQUIRES: Voice selection first
- Background music mixing REQUIRES: TTS generation complete
- Auto-ducking REQUIRES: Both voice and music tracks exist
- Looping REQUIRES: Final mixed audio complete
- USB transfer REQUIRES: Audio file generated
- File storage for re-edits REQUIRES: Customer identification (name/phone)
- Template library COULD REPLACE: Free-text input (but both should exist)
- Quick variations (multi-language) REQUIRES: Template or script finalized
```

## Feature Categories by Priority

### MVP (Phase 1) - Core Service Operation
Must have to open for business:

1. **TTS Generation** (HIGH complexity)
   - Free-text script input
   - Language selection (Hindi/Telugu/English)
   - Voice selection (male/female/neutral)
   - Basic voice controls (speed/pitch)
   - Real-time preview

2. **Audio Mixing** (MEDIUM complexity)
   - Background music library (5-10 tracks)
   - Manual volume mixing
   - Basic loop support with delay

3. **Export** (MEDIUM complexity)
   - MP3 export
   - Manual file download
   - Simple filename

**Why this order:** Get customer through door and complete transaction. Manual steps acceptable if fast enough.

### Phase 2 - Workflow Optimization
Reduce 5-10 min workflow to 3-5 min:

1. **Auto-ducking** - Voice automatically louder than music
2. **USB auto-transfer** - Eliminate manual download + copy
3. **Voice preview samples** - Pick voice faster
4. **Template library** - Common announcements pre-written

**Why this order:** Address workflow bottlenecks after validating basic service works.

### Phase 3 - Competitive Differentiation
Features that justify ₹500 pricing vs ₹150:

1. **Voice tone/emotion control** - Premium quality
2. **A/B preview** - Compare options
3. **Quick variations** - All 3 languages in one click
4. **Customer history** - Personalized service for repeat customers
5. **WhatsApp delivery** - Convenience for customers

**Why this order:** Build loyalty and premium pricing after establishing market presence.

### Phase 4 - Business Intelligence (Optional)
Understand and grow the business:

1. **Analytics dashboard** - Revenue, popular voices, customer retention
2. **Pricing calculator** - Formalize pricing strategy
3. **Customer database** - Track repeat customers, upsell opportunities

**Why deferred:** Nice to have, but doesn't directly improve customer experience or workflow speed.

## Complexity Analysis

### Low Complexity Features (1-2 days each)
- Voice preview samples
- Music fade in/out
- QR code download
- File auto-rename
- Pricing calculator
- Loop delay configuration

### Medium Complexity Features (3-5 days each)
- Multi-language switching
- Background music mixing
- Auto-ducking
- Template library
- Customer history
- USB auto-detect
- File storage/retrieval
- A/B preview
- Quick variations
- Session recovery

### High Complexity Features (1-2 weeks each)
- TTS integration with cloud provider
- Voice tone/emotion control (if provider supports)
- Generation under 30s (optimization)
- Multi-track mixing
- Regional accent selection (depends on TTS provider)
- WhatsApp integration
- Batch processing

## Domain-Specific Considerations

### Street Vendor Context
- **Outdoor playback:** Audio must be intelligible with street noise → mid-range frequency emphasis, clear voice, not too bass-heavy
- **Looping fatigue:** Announcements repeat 100+ times/day → must not be annoying, natural loop points
- **Device constraints:** Cheap Bluetooth speakers, USB players → MP3 format, moderate bitrate (128-192 kbps), mono acceptable
- **Cultural expectations:** Hindi/Telugu announcements often have energetic tone → music selection matters
- **Pricing psychology:** ₹150 = basic, ₹300 = multi-language, ₹500 = premium voice/custom music

### Workflow Constraints
- **5-10 min target:** Every feature must justify time cost
  - Language switching: 30s (customer decides)
  - Voice selection: 1 min (preview multiple)
  - Script editing: 2-3 min (customer provides, operator types)
  - Customization: 1 min (speed/pitch tweaks)
  - Music selection: 1 min (pick from library)
  - Generation + preview: 30s (technical constraint)
  - USB transfer: 30s (auto-detect helps)
  - Payment: 1 min

- **Operator skill level:** Assume basic computer literacy, minimal training
  - UI must be self-explanatory
  - Avoid technical jargon
  - Visual feedback for every step

### Revenue Model Implications
- **Features that justify higher pricing:**
  - Multiple languages (+₹100 per additional language)
  - Premium voices with emotion control (+₹150)
  - Custom music selection vs default (+₹100)
  - A/B testing / variations (+₹50)

- **Features that reduce cost per transaction:**
  - Templates (reduce script entry time)
  - Quick variations (batch multi-language)
  - Customer history (repeat customers faster)
  - Auto-ducking (no manual mixing tweaks)

## Research Gaps and Uncertainties

### LOW Confidence Areas (Training Data Only)

1. **Cloud TTS Provider Capabilities (2026)**
   - Uncertain which providers support Hindi/Telugu with quality
   - Uncertain about tone/emotion control availability for Indic languages
   - Uncertain about regional accent support
   - **Mitigation:** Phase-specific research when selecting TTS provider

2. **USB Auto-Transfer Browser Support**
   - WebUSB API availability and browser support uncertain
   - File System Access API permissions unclear
   - **Mitigation:** Technical spike during Phase 2 planning

3. **WhatsApp Business API (2026)**
   - API changes, pricing, verification requirements uncertain
   - **Mitigation:** Research when prioritizing Phase 3

4. **Indian Market Specifics**
   - Competitor feature sets unknown
   - Actual customer preferences (voice types, music styles) unknown
   - Real workflow timing unknown
   - **Mitigation:** User research with target customers, competitive analysis

### Assumptions to Validate

1. **Music licensing:** Assuming royalty-free music library exists for commercial use
2. **TTS costs:** Assuming cloud TTS costs fit within ₹150-500 pricing model
3. **30s generation:** Assuming cloud TTS + mixing can complete in <30s
4. **USB workflow:** Assuming customers actually bring USB drives (vs wanting phone transfer)
5. **Repeat customers:** Assuming file storage/re-edits are common (vs one-time purchases)

## Sources

**Note:** WebSearch unavailable during research. Findings based on training data knowledge of:
- Professional TTS platforms (ElevenLabs, Google Cloud TTS, Azure TTS, Amazon Polly, PlayHT)
- Audio editing tools (Audacity, Descript, Adobe Audition)
- Web Audio API capabilities
- Indian market TTS requirements
- General announcement system patterns

**Confidence level:** MEDIUM for established TTS features, LOW for 2026-specific capabilities and Indian market specifics.

**Recommended validation:**
- Official documentation for cloud TTS providers (Context7 or WebFetch)
- Competitor analysis of similar services in Indian market
- User interviews with street vendors about audio announcement needs
