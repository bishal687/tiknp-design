# TikNP — Phase 0 Repository Discovery, Modular Architecture & Cross-Platform Readiness Audit

> **Honesty & Grounding Rule**: Every module, runtime, and readiness classification below reflects direct inspection of this workspace (`/app/applet`). Missing native binaries or external servers (PostgreSQL, Redis, MediaMTX daemon, OBS Desktop binary, native Android Kotlin/Gradle app, Electron/Tauri shell) are reported transparently as external dependencies rather than simulated.

---

## 1. Actual Repository & Runtime Footprint

| Component / Runtime | Workspace Status | Actual Technology in Repo | Notes & External Dependencies |
| :--- | :--- | :--- | :--- |
| **Web Frontend SPA** | Present (`src/`) | React 19, TypeScript, Vite 6, Tailwind CSS v4, Three.js, D3, Framer Motion, Lucide Icons, `vite-plugin-pwa` | Runs cleanly on port `3000` with responsive Desktop Sidebar (`md+`) & Mobile Bottom Dock (`<md`). |
| **Backend Modular Monolith** | Present (`server.ts`, `server/modules/*`) | Node.js + Express 5 + `@google/genai` | Single HTTP process on port `3000`; mounts modular domain routers + Vite dev/static SPA. |
| **Database & Cache** | Modular In-Memory + IndexedDB Adapter | TypeScript repository stores (`server/modules/*`) + browser `localStorage` & IndexedDB blobs | No PostgreSQL/Redis server running inside container; schema & migration contracts documented for external DB binding. |
| **MediaMTX Transport** | Adapter Ready (`server/modules/mediaMtxAdapter.ts`) | WHIP / WHEP / HLS / RTMP URL builders + live Control API probe (`/v3/paths/list`) | External MediaMTX v1.21.3 binary required on host/VPS for real packet relay. |
| **OBS Studio Control** | Browser Loopback Adapter (`src/services/obsWebSocket.ts`) | OBS WebSocket v5 (`ws://127.0.0.1:<port>` / `ws://localhost:<port>`) + WebCrypto SHA-256 challenge/salt auth | Requires OBS Desktop v28+ (`obs-websocket v5`) running locally on the creator's desktop. |
| **Native Android App** | Not in Workspace (`bishal687/TikNp-Android`) | *Not present in this container* | Only this Web SPA + Node backend exist here; mobile browsers consume Web PWA directly. |
| **Native Desktop Shell** | Not in Workspace (Browser Capture Only) | Browser `getDisplayMedia` + `getUserMedia` + `MediaRecorder` + OBS Local WS | Electron/Tauri wrapper needed externally for OS-level DirectX/Vulkan game hooking & global hotkeys. |

---

## 2. Domain & Module Dependency Architecture

All backend domain rules live inside `server/modules/` cleanly separated from presentation (`src/screens/`, `src/components/`) and infrastructure adapters:

1. **Platform Config & Feature Flags (`server/modules/platformFlags.ts`)**
   - Owns environment-scoped rollouts (`gaming_live_studio`, `obs_websocket_adapter`, `browser_screen_capture`, `cross_room_pk_option_b`, `recordings_clips_library`, `ai_live_copilot`, `ai_auto_edit`, `scheduled_festive_gifts`).
   - Exposes `GET /api/v1/platform/config` (public sanitized flags & policy constants) and `PATCH /api/v1/admin/flags` (admin-authenticated).
2. **Server-Authoritative LIVE & Cross-Room PK Battle Option B Engine (`server/modules/liveEngine.ts`)**
   - Owns `LiveRoom` lifecycle state machine: `DRAFT -> PREPARING -> READY -> STARTING -> LIVE -> RECONNECTING -> ENDING -> ENDED | FAILED`.
   - Enforces creator eligibility (`> 1,000` followers + active status), session ownership, short-lived stream key issuance/rotation/revocation, heartbeat tracking, and stale-room recovery.
   - **Cross-Room PK Battle (Option B)**: Dedicated state machine pairing **two distinct LIVE rooms** (`challengerRoomId` & `defenderRoomId`) via `RoomMatchParticipation`. Supports `1v1_standard`, `team_relay`, and `gaming_blitz` pluggable scoring strategies, idempotent `eventId` deduping, anti-self/wrong-room/post-settlement attribution guards, surge windows, and atomic final settlement.
3. **Media Provider Adapter (`server/modules/mediaMtxAdapter.ts`)**
   - Encapsulates MediaMTX Control API probing, capability inspection, and credentialed WHIP/WHEP/HLS/RTMP endpoint formatting (`127.0.0.1` or configured host).
   - Never silently returns healthy when unreachable; surfaces honest `{ reachable, mode, detail }`.
4. **Gift Catalog Manifest & Financial Policy (`server/modules/financialPolicy.ts`)**
   - Authoritative server-side gift catalog manifest (manifest-driven tiers, categories including `Love`, `Nepali Snacks`, `Floral & Love`, `Culture & Music`, `Luxury & Rides`, `Himalayan VIP`, seasonal BS dates).
   - Preserves verified business rules verbatim from `src/engine/businessRules.ts` & `src/engine/tiknpAlgorithms.ts`:
     - Coin purchase platform fee: **10%** (`gross * 0.10` fee, `gross * 0.90` remaining coin value).
     - Unresolved 20% rule: **Explicitly NOT active / NOT deducted** (`UNRESOLVED — PRODUCT DECISION REQUIRED`).
     - Short Feed gifts: `1–99` default; `100–500` unlocked ONLY when recipient followers `> 100,000` (`>= 100,001`); `> 500` strictly LIVE-only.
   - Tracks server-authoritative wallet debit/credit & battle attribution ledger assertions with idempotency keys (`eventId`).
5. **Recordings & Clips Repository (`server/modules/recordingsRepo.ts`)**
   - Stores verified browser/stream recording metadata & highlight markers (`verified`, `durationSec`, `mimeType`, `sizeBytes`, `roomId`, `gameTag`). Media binary payloads stay in browser IndexedDB (`MediaRecorder` blobs) or external object storage—no recording is marked `ready` until file size & verification succeed.
6. **AI Gateway (`server.ts` `/api/ai/*`)**
   - Preserves `@google/genai` (`gemini-4-hydrogen` + `gemini-3.5-transcribe`) endpoints behind server-side `GEMINI_API_KEY`. Returns `503` cleanly when unconfigured.
7. **Admin Auth & Operations (`server/modules/adminAuth.ts`, `server/modules/adminRoutes.ts`)**
   - Uses `node:crypto` `scrypt` per-secret salted hashing + timing-safe comparison.
   - Supports either `process.env.TIKNP_ADMIN_PASSCODE` or atomic one-time first-run setup bootstrap (`POST /api/v1/admin/bootstrap`).
   - Issues in-memory Bearer tokens ONLY (never persisted to `localStorage`/`sessionStorage`). Isolated completely from consumer navigation.

---

## 3. Desktop vs. Web vs. Mobile Feature Matrix & Honesty Classification

| Capability | Desktop Web Workspace | Mobile Web / PWA | Classification |
| :--- | :--- | :--- | :--- |
| Short Video Feed + Gifts + 3D Stage | Multi-column aware stage & drawer | Edge-to-edge swipe viewport + tap-hold speed | `Existing and verified` |
| Discover Masonry + Voice Search + Gaming Hub | Top Frosted search + 3–4 col masonry + Gaming tab | Top sticky search + 2-col masonry | `Backend integrated` (AI search/trending via Gemini when key set) |
| Gaming LIVE Discovery (`GamingDiscovery`) | Featured live rooms, game categories, clips filter | Compact live game grid + instant join | `Backend integrated` (Server rooms + catalog) |
| Browser LIVE Studio (`GoLivePreview` / Studio Mode) | 3-Zone Workspace: Sources/OBS | Stage/Meters | Chat/PK/Health | Compact mobile preview + quick toggles | `Existing and verified` (Browser WebRTC/MediaRecorder; game hooking subject to OS browser picker) |
| Local OBS WebSocket v5 Companion | Loopback `127.0.0.1` WebCrypto SHA-256 auth, scenes, start/stop | Info / remote status notice only (OBS runs on desktop) | `Backend integrated` (Real client protocol; requires local OBS v28+ daemon to connect) |
| MediaMTX WHIP / WHEP / HLS Transport | Real SDP WHIP publish & HTTP control probe | WHEP / HLS playback links | `Existing but incomplete` / `Requires external service` (needs external MediaMTX server) |
| Cross-Room PK Battle (Option B) | Paired two-room split scoreboard + idempotent API | Split-screen VS bar + Gift Host / Gift Rival | `Backend integrated` (Server state machine + concurrency tests) |
| Recordings & Clips Library | Real `MediaRecorder` capture -> IndexedDB blob + server metadata + AI/Editor handoff | Playback & Share / Trim to Short | `Backend integrated` (Real browser blobs; cloud S3 upload requires external bucket) |
| Khalti / eSewa Real Payments & Payouts | Policy breakdown + 10% fee disclosure + preview notice | Same | `Blocked by provider/credentials` (Merchant keys/webhooks external) |
| Protected Admin Operations Console | Isolated `/AdminConsole` (Flags, Manifest, Rooms, Audit, MediaMTX probe) | Accessible via Settings footer if authorized | `Backend integrated` (Server-verified scrypt auth) |
| Native Android APK / Electron Shell | N/A in Web workspace | External repo `bishal687/TikNp-Android` | `Not implemented` (Outside container) |

---

## 4. Element-by-Element UI/UX Audit Summary (`29+ Routes`)

| Route / Surface | Legacy Issue Identified | Liquid Glass 3D Upgrade Applied |
| :--- | :--- | :--- |
| **App Shell (`App.tsx`)** | `AutonomousGifts` missing in `switch`; Gaming/Recordings/Admin had no top-level workspace destinations | Added explicit handling for `AutonomousGifts`, `GamingDiscovery`, `Recordings`, and isolated `AdminConsole`; desktop sidebar structured cleanly with primary, Creator Studio/Gaming, and Economy sections while keeping Mobile dock compact (5 targets, `<=15%` height). |
| **Design Primitives (`DesignSystem.tsx` & `StudioPrimitives.tsx`)** | Mixed `.lg-primary`/legacy card surfaces; studio meters/selectors scattered inline | Standardized `GlassPanel`, `GlassCard`, `GlassButton`, `NeonIconButton`, `StreamStatus`, `DeviceSelector`, `AudioMeter`, `StreamPreview`, `SceneSwitcher`, `ChatPanel`, `GiftAlert`, `ViewerCounter`, `HealthIndicator`, `EmptyState`, `ErrorState`, `LoadingState`, `ConfirmationDialog`. |
| **Go LIVE & Studio (`GoLivePreviewScreen`)** | Mobile portrait box centered on desktop; lacked screen/game capture, OBS WebSocket v5, recording capture, or MediaMTX ingest tools | Full Desktop 3-Zone Gaming LIVE Studio (`Sources & OBS` | `Stage & Meters` | `Chat, PK & Stream Health`) with Browser Display/Webcam capture, live `AnalyserNode` meters, `MediaRecorder` clip capture, local OBS WebSocket v5 panel, and server-issued stream key/WHIP endpoints. Mobile retains ergonomic portrait creator flow. |
| **LIVE Room (`LiveRoomScreen`)** | Local-only PK & chat mutation without server Option B engine | Synced with server-authoritative Cross-Room PK Battle Option B endpoint (`/api/v1/battles/*`) with idempotent `eventId`, host stream-health indicator, and preserved split VS UI & 3D gift stage. |
| **Discover & Wallet & Settings** | Needed clean EN/NE parity for new Gaming/Studio/OBS/Recordings/Admin routes | Verified zero static telemetry clutter on Feed/Discover, EN/NE-only Settings language selector, and 100% responsive stacking across `375px` mobile and `1440px` desktop. |

---

## 5. Security & Operational Risk Register

1. **OBS WebSocket Exposure**: Mitigated by strict `isLoopbackHost()` guard blocking non-`127.0.0.1`/`localhost` targets, client-side WebCrypto SHA-256 auth digest, zero plaintext password persistence, and zero transmission of OBS passwords to TikNP backend/logs.
2. **Stream Key Leakage**: Stream keys are server-issued, rotatable/revocable (`POST /api/v1/live/rooms/:id/rotate-key`), masked by default in Studio UI, and omitted from public room listings.
3. **Admin Privilege Escalation**: Admin routes under `/api/v1/admin/*` require server-verified `Authorization: Bearer` tokens derived from `scrypt` passcodes, stored strictly in React memory (immune to `localStorage` scraping).
4. **PK Score & Financial Tampering**: All battle gift attributions enforce unique `eventId` idempotency, validate room membership, reject post-completion events, and preserve immutable ledger invariants (`10%` purchase fee, zero unapproved `20%` deduction).
