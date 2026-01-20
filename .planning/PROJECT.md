# StreetVoice – Local Audio Announcement Generator

## What This Is

A local web application for generating professional audio announcements for street vendors. Operators type announcement scripts, select voice language and background music, preview in real-time, and transfer finished audio to vendor's USB drives. Operated as a service business charging ₹150-500 per audio.

## Core Value

Vendors get professional audio announcements in under 30 seconds that work on cheap speakers and help them sell without damaging their voices.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Operator can type announcement script in free-text format
- [ ] System generates audio using cloud TTS (Google/Azure)
- [ ] Supports Hindi, Telugu, and English voice generation
- [ ] Operator can select voice type (male/female/neutral)
- [ ] Operator can adjust voice speed, pitch, and tone
- [ ] System includes pre-loaded royalty-free background music
- [ ] Operator can upload additional royalty-free music files
- [ ] System mixes voice with background music (auto-ducking)
- [ ] Generates audio loop with adjustable delays between announcements
- [ ] Real-time preview as operator adjusts settings
- [ ] Auto-detects USB drive insertion
- [ ] One-click transfer of generated audio to USB/SD card
- [ ] System saves all generated audio files with metadata for re-edits
- [ ] Export as MP3 (128-192 kbps) optimized for cheap speakers
- [ ] Complete generation and preview in under 30 seconds
- [ ] Interface simple enough for non-technical operator

### Out of Scope

- Celebrity voice cloning or impersonation — legal risk, not needed for value proposition
- Copyrighted music distribution — legal risk, royalty-free sufficient
- Public app or online marketplace — local service business only
- Streaming service — offline delivery via USB is the model
- Mobile app — web-based serves the laptop-at-shop workflow
- Offline TTS — cloud TTS provides better quality for the price point
- Template-based announcement builder — free-text gives operators full control
- Smartphone app for vendors — they use cheap speakers, not phones

## Context

**Business Model:**
- Service business operated from a shop
- Vendors come in with product lists and prices
- Operator generates custom announcements in 5-10 minutes
- Pricing: ₹150-250 basic, ₹300-500 with music, ₹50-100 re-edits
- Target: 5-10 vendors per day for profitability
- High margin (70-90%) due to low operating costs

**Target Users (Vendors):**
- Primary: Vegetable vendors, fruit sellers, ice cream carts, clothes/utensils sellers, scrap collectors
- Secondary: Auto-rickshaw vendors, pushcart businesses, weekly market sellers
- Pain point: Voice damage from continuous shouting, poor quality recordings, no affordable professional solution

**Workflow:**
1. Vendor comes to shop with product list and prices
2. Operator enters announcement script
3. Selects voice language, type, and background music
4. Adjusts speed/pitch/tone while previewing
5. Generates final audio loop
6. One-click transfer to vendor's USB drive
7. Vendor pays and leaves with working audio

**Success Metrics:**
- Vendors return for updates (changing prices/products)
- Vendors refer other vendors
- Consistent quality that works on cheap speakers
- Reliable under-30-second generation

## Constraints

- **Legal**: No celebrity voices, no copyrighted music — use only original TTS voices and royalty-free music to avoid legal issues
- **Performance**: Audio generation must complete in under 30 seconds — vendors won't wait longer
- **Hardware**: Audio must play clearly on cheap battery-powered speakers — the actual devices vendors use
- **Usability**: Interface must be simple enough for non-technical shop operator — no complex workflows
- **Technical**: Requires internet connection during generation for cloud TTS — acceptable tradeoff for quality
- **Language**: Must support Hindi, Telugu, English from v1 — covers primary vendor base

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Web app (local) vs desktop app | Web app easier to develop, runs on any laptop with browser | — Pending |
| Cloud TTS vs offline TTS | Cloud provides better quality voices worth the internet requirement | — Pending |
| Free-text script vs template-based | Free-text gives operator full control to match vendor's style | — Pending |
| Auto-detect USB vs manual copy | Auto-detect removes friction from high-volume workflow | — Pending |
| Save all files vs temporary | Saving enables re-edits (₹50-100 revenue) and customer service | — Pending |
| All features in v1 | Voice + music + looping + multi-language all essential for minimum viable service | — Pending |

---
*Last updated: 2026-01-20 after initialization*
