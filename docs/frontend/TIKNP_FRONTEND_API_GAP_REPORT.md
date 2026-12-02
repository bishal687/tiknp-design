# TikNP Frontend API Gap Report

> **Scope Notice**: This upgrade is strictly frontend-only (`src/`). No backend controllers, database schemas, payment settlements, WebRTC/MediaMTX infrastructure, or recommendation ranking engines (`src/engine/tiknpAlgorithms.ts`, `server.ts`) were modified.

---

## 1. Live Backend Integrations Preserved (Connected)

| Surface / Feature | Active Endpoint / Transport | Notes |
|---|---|---|
| Server Health Check | `GET /api/health` | Express server readiness & `GEMINI_API_KEY` status |
| AI Auto Edit Video Analysis | `POST /api/ai/analyze-video` | Gemini 4 Hydrogen frame + context analysis, editable cuts & sound suggestions |
| AI Style Design Suggestions | `POST /api/ai/design-suggestions` | Gemini creative design style generator |
| AI LIVE-to-Short Clipper | `POST /api/ai/live-to-short` | Post-LIVE highlight extraction into Shorts drafts |
| AI Real-Time LIVE Copilot | `POST /api/ai/live-assistant` | Live scene guidance, captions, audience prompts, moderation flags |
| Backend Infrastructure Probes | `BackendCenterScreen` / `TikNpContext` | Configurable NestJS REST (`apiPort`), WebSocket (`wsPort`), WebRTC WHIP/WHEP (`webrtcPort`), HLS (`hlsPort`), MediaMTX (`mediamtxApiPort`), MinIO (`minioPort`) probes |

---

## 2. Frontend Preview & Local Browser Persistence Flows (Missing Backend APIs)

All features below are clearly badged **`Preview`** in the UI (`TikNpStatusBanner`, `localPreviewNotice`) and store state locally in `localStorage` under `tiknp_frontend_gaps_v1` (`src/context/FrontendGapsContext.tsx`) without altering server balances, settlements, or core database tables:

| Feature Domain | Current Frontend Behavior | Suggested Backend REST / WebSocket Contract |
|---|---|---|
| **Stories & 24h Highlights / Archive** | Local story ring, swipeable viewer, emoji reactions, viewers drawer, highlight/archive toggles | `GET /api/v1/stories`, `POST /api/v1/stories`, `POST /api/v1/stories/:id/react`, `PATCH /api/v1/stories/:id/archive` |
| **Creator Playlists & Series** | Create/edit playlists, reorder episodes, add/remove videos, visibility toggles | `GET /api/v1/playlists`, `POST /api/v1/playlists`, `PATCH /api/v1/playlists/:id/reorder` |
| **Challenges & Campaigns** | Active hashtag challenges, rules/eligibility sheets, preview leaderboard | `GET /api/v1/challenges`, `POST /api/v1/challenges/:id/join` |
| **Nepal Trending Radar (7 Provinces)** | 7-province filter, district drill-down, regional language tags, `24h/7d/30d` toggle, festival spotlights | `GET /api/v1/discover/trending?province=&language=&window=` |
| **Feed Personalization ("Not Interested", "Why seeing this?", Muted Keywords)** | Local feed topic weights, muted keyword filters, "Not Interested" hide/restore | `GET/PATCH /api/v1/users/me/feed-preferences`, `POST /api/v1/feed/feedback` |
| **Reposts & Profile Badges** | Toggle reposts on feed & Profile `Reposts` tab; computed badge progress | `POST /api/v1/posts/:id/repost`, `GET /api/v1/users/:id/badges` |
| **Duet / Stitch / Photo Carousel Metadata** | Duet layout selector (`split-h`, `split-v`, `pip`, `greenscreen`) and multi-slide carousel metadata persisted locally | `POST /api/v1/posts` extended payload (`duetMeta`, `carouselSlides[]`) |
| **AI Bilingual Captions & Creator Posting Calendar** | Local EN / नेपाली / Romanized Nepali caption timeline preview & weekly NPT posting slots | `POST /api/v1/ai/transcribe-translate`, `GET /api/v1/creator/posting-calendar` |
| **LIVE Cover Image, Stream Quality/Audience, Scheduled Event Calendar & Reminders** | Local cover preset selection, readiness checklist, and local event scheduling/reminders | `POST /api/v1/live/events`, `POST /api/v1/live/events/:id/remind` |
| **Multi-Guest Grid Selector & Connection Badges** | Grid modes (`2/4/6/9/16`) + honest seat connection telemetry (`Waiting for WebRTC` for empty seats) | LiveKit / MediaMTX room state & WebRTC ICE stats telemetry |
| **Creator Analytics Date Ranges, Retention & Exports** | `7d/30d/90d` scaling preview, retention funnel visual, client-side CSV & JSON downloads | `GET /api/v1/creator/analytics?range=7d|30d|90d` |
| **Creator Memberships (Preview)** | Preview supporter tiers & perk toggle; **does NOT mutate real coin balance** | `POST /api/v1/memberships/:tierId/subscribe` (Khalti/eSewa recurring billing) |
| **Creator Marketplace (Preview)** | Browse Nepal brand briefs & local campaign application state | `GET /api/v1/marketplace/campaigns`, `POST /api/v1/marketplace/campaigns/:id/apply` |
| **Earnings Payout Method & Withdrawal Lock** | Policy-locked selector (`eSewa / Khalti / Nepal Bank`); **zero client balance subtraction** | `POST /api/v1/wallet/withdrawals` (KYC-verified settlement service) |
| **Digital Wellbeing, Creator Care & Content Appeals** | Screen time goal, break intervals, quiet hours, keyword blocks, moderators, appeal tracker (`Submitted (Preview)`) | `GET/PUT /api/v1/users/me/wellbeing`, `PUT /api/v1/creator/moderation`, `POST /api/v1/moderation/appeals` |
| **Message Requests, Voice Notes & Media Share Attachments** | Accept/decline requests drawer, simulated voice note waveform & short-video chat attachments | `GET /api/v1/messages/requests`, `POST /api/v1/conversations/:id/attachments` |

---

## 3. Financial & Integrity Guardrails Verified
- Zero client-side coin mutations for Creator Memberships or Earnings Withdrawals.
- `computeGiftCoinSplit` and `GiftAnimationEngine` rules remain untouched.
- Real-time PK battle split stage, Quick Reactions, 3D Winner celebration, and Gift History 3D replay remain 100% preserved.
