# TikNP — Complete Android Application Audit (Stage 0)

**Stage:** `STAGE 0` — Project Recovery, Discovery, Database Mapping, Auth Gap Analysis & Roadmap  
**Workspace Audited:** `/` (Android Kotlin + Jetpack Compose project, `applicationId = com.aistudio.tiknp.nxkqpz`, `namespace = com.example`)  
**Audit Date:** 2026-11-30  
**Overall Backend/Web Status:** **BLOCKED** — Original Web (`apps/user`, `apps/admin`), NestJS Backend (`backend/`), PostgreSQL schema/migrations, `docker-compose.yml`, and `mediamtx.yml` are absent from this workspace and cannot be recovered from local Git.

---

## 1. Part 1 — Project Discovery & Repository Safety Findings

### 1.1 Git & Filesystem Inspection Results
Executed read-only discovery across `/` and Git metadata:
- **`git status -sb` / `git remote -v` / `git branch -a` / `git log -n 20 --oneline`**:
  - Returned: `fatal: not a git repository (or any of the parent directories): .git`.
  - **Conclusion:** There is no `.git` directory, commit history, branch, or remote configured in this workspace. Deleted web or backend directories **cannot** be recovered from local Git history.
- **Root Directory Contents (`/`)**:
  - Present: `app/`, `gradle/`, `docs/`, `README.md`, `build.gradle.kts`, `settings.gradle.kts`, `gradle.properties`, `metadata.json`, `.env.example`, `.gitignore`, `debug.keystore.base64`, `.build-outputs/`, `.kotlin/`.
  - **MISSING / ABSENT from Workspace (`BLOCKED`)**:
    - Original React + Vite consumer web application (`apps/user/` — desktop & mobile navigation, pages, API client, Socket.IO handlers).
    - Original Admin portal (`apps/admin/`).
    - Original NestJS backend (`backend/` — auth strategies, controllers, DTOs, guards, recommendation logic, presigned S3 upload service, payment webhooks, MediaMTX token/webhook service, `@WebSocketGateway` Socket.IO handlers).
    - PostgreSQL schema, SQL migrations, or Prisma/TypeORM entities (`MISSING`).
    - Infrastructure definitions (`docker-compose.yml`, `mediamtx.yml`, backend `.env.example` — `MISSING`).
    - Attached visual reference image file on disk (`MISSING` as an image attachment in workspace; visual analysis in Section 2 is based strictly on the design specification supplied in the user prompt).

### 1.2 Audit Integrity Rule
No NestJS controller paths, PostgreSQL table/column names, Web mobile layouts, or Socket.IO gateway event names are assumed or fabricated as verified. Every backend/web detail not directly verifiable in source code on disk is marked **`BLOCKED`** or **`MISSING`**, while existing Android-side speculative DTOs/contracts (`TikNpBackendContract.kt`, `TikNpSocketManager.kt`) are audited as **UNVERIFIED AGAINST LIVE BACKEND**.

---

## 2. Visual Reference & Design System Analysis

Because no visual screenshot file was attached in the current workspace, design alignment is audited against the user's stated reference specification and the existing Android theme/components on disk:

### 2.1 Reference Specification vs. Current Android UI (`ui/theme/`, `ui/components/`, `FeedScreen.kt`, `TikNpSheets.kt`)

| Design Element | Target Design Direction | Current Android Implementation | Audit Gap |
|---|---|---|---|
| **Color Palette (`ui/theme/Color.kt`)** | Dark background `#08090D`, Surface `#10121A`, Elevated `#171A24`, Primary pink `#F23868`, Secondary cyan `#00E5FF`, Purple `#A855F7`, Magenta `#FF4FD8`, Gold `#FFD97A` | `DarkBgPrimary = #0A0A0F`, `DarkBgSecondary = #14141C`, `DarkBgTertiary = #1D1D28`, `DarkSurface = #171720`, `NeonPink = #F23868`, `NeonCyan = #25F4EE`, `ElectricViolet = #9B5DE5`, `CoinGold = #FFD166`, plus Light & Golden Rose themes | **GAP (Medium)**: Exact dark background/surface/cyan/violet/gold/magenta tokens differ from target hex values; magenta `#FF4FD8` is absent. |
| **Typography (`ui/theme/Type.kt`, `res/font/`)** | `Outfit` + `Plus Jakarta Sans` | Bundled `outfit.ttf`, `plus_jakarta_sans.ttf`, `jetbrains_mono.ttf`, `inter.ttf`; `TikNpTypography` uses `OutfitFontFamily` for display/headlines and `PlusJakartaFontFamily` for body/labels | **ALIGNED** |
| **Video Feed Layout (`FeedScreen.kt`)** | Full-screen vertical video, translucent top controls (`For You` / `Following` + discovery/LIVE), right-side action rail (like, comment, sound, share, save, gift), creator avatar + follow pill + caption/hashtags + sound disc, pagination cue, real backend URLs only | Full-screen `VerticalPager` + `TikNpVideoPlayer` (`ExoPlayer`), `Following \| For You` top switcher, LIVE badge, Search, More icon, right rail actions, double-tap heart burst, creator avatar & sound pill | **GAP (Critical Data / Medium UI)**: Still falls back to bundled `R.raw.demo_video` when `videoUri == null` and auto-seeds `TikNpSeedData` mock posts when DB empty; video pagination dot/progress bar missing; translucent glass top/bottom pills can be elevated further. |
| **Comments Sheet (`TikNpSheets.kt`)** | Dark rounded bottom sheet over video, user avatars, nested replies, comment likes, message input | `CommentsBottomSheet` using `ModalBottomSheet` (`colors.bgSecondary`), `CommentRow` with avatar, `parentCommentId` reply indentation, like toggle, `OutlinedTextField` composer | **GAP (Low-Medium)**: Sheet corners/frosted translucent styling and avatar/reply visual hierarchy can be refined; comment `delete`/moderation & backend pagination (`cursor`) missing. |
| **Bottom Navigation (`MainActivity.kt`)** | Floating translucent bottom navigation (`Home`, `Discover/Search`, `Create (+)`, `Inbox/Notifications`, `Profile`) | Solid opaque `NavigationBar` (`0xFF0B0B0F` on Home / `bgSecondary` elsewhere) on compact/medium, `NavigationRail` on expanded tablets/foldables | **GAP (High Visual Parity)**: Bottom bar is docked opaque rather than floating translucent neon-glass capsule; also verify web mobile parity between `Inbox` vs `Notifications` item label/slot. |
| **Feed Content Truthfulness** | Backend-driven videos/counts; no bundled demo videos in production feed | `TikNpRepository.ensureSeeded()` inserts 8 fake posts from `TikNpSeedData`; `TikNpVideoPlayer` plays `R.raw.demo_video` whenever `videoUri` is blank | **CRITICAL GAP**: Production/startup path shows seeded demo accounts & demo video instead of real PostgreSQL feed + proper loading/empty/error/offline states. |

---

## 3. Existing Android Codebase Inventory (On Disk)

### 3.1 Architecture & Dependencies (`gradle/libs.versions.toml`, `app/build.gradle.kts`)
- **Build Config**: `compileSdk = 36`, `targetSdk = 36`, `minSdk = 26`, AGP `9.1.1`, Kotlin `2.2.10`, KSP `2.3.5`.
- **UI & Navigation**: Jetpack Compose BOM `2024.09.00`, Material 3 + `material3-window-size-class`, `navigation-compose:2.8.9` (`@Serializable` `TikNpRoute` in `TikNpRoutes.kt`), `coil-compose:2.7.0`.
- **Media & WebRTC**: Media3 `1.5.1` (`exoplayer`, `exoplayer-hls`, `ui`), CameraX `1.5.0` (`core`, `camera2`, `lifecycle`, `video`, `view`), `io.getstream:stream-webrtc-android:1.3.10`.
- **Networking & Realtime**: `retrofit:2.12.0`, `okhttp:4.12.0`, `kotlinx-serialization-json:1.7.3`, `io.socket:socket.io-client:2.1.1`.
- **Persistence**: Room `2.7.0` (`AppDatabase` v1, 8 tables), DataStore Preferences `1.1.7`, Android Keystore AES-256-GCM encrypted `TokenStorage`.
- **Missing SDK Dependencies for Planned Scope**:
  - `androidx.core:core-splashscreen` (Native Android 12+ Splash Screen API — `MISSING`).
  - Jetpack `androidx.credentials:credentials` + `credentials-play-services-auth` + `com.google.android.libraries.identity.googleid:googleid` (Google Credential Manager — `MISSING`).
  - Facebook Android Login SDK (`com.facebook.android:facebook-login` — `MISSING`, requires Meta App ID & client token config + backend verification).
  - Media3 `Transformer` (`media3-transformer`, `media3-effect` — `MISSING` if on-device video trimming/filter/speed baking is performed before upload).
  - `androidx.work:work-runtime-ktx` (Reliable resumable background upload — `MISSING`).

### 3.2 Environment & Network Security Inventory
- **`BuildConfig` Defaults (`app/build.gradle.kts`)**:
  - `debug`: `DEFAULT_API_BASE_URL = "http://10.0.2.2:3001/api/v1/"`, `DEFAULT_SOCKET_URL = "http://10.0.2.2:3001"`, `DEFAULT_MEDIAMTX_WEBRTC_URL = "http://10.0.2.2:8889"`, `DEFAULT_MEDIAMTX_HLS_URL = "http://10.0.2.2:8888"`.
  - `release`: `https://api.tiknp.np/api/v1/`, `https://api.tiknp.np`, `https://rtc.tiknp.np`, `https://hls.tiknp.np`.
  - **Gap**: `.env.example` still lists commented legacy placeholders (`API_BASE_URL=https://api.tiknp.example`, `KHALTI_PUBLIC_KEY`, `ESEWA_MERCHANT_CODE`) rather than environment-mapped URLs / OAuth client IDs.
- **TLS / Cleartext Policy**:
  - `app/src/main/res/xml/network_security_config.xml`: `cleartextTrafficPermitted="false"` globally (good for release).
  - `app/src/debug/res/xml/network_security_config.xml`: debug override exists in `src/debug`.
- **Auth Interceptor (`AuthInterceptor.kt`) & Refresh (`TokenRefreshAuthenticator.kt`)**:
  - Host/port-scoped Bearer injection (prevents token leakage to S3/MinIO or Khalti/eSewa).
  - Single-flight `synchronized(refreshLock)` 401 refresh handler wired in `TikNpNetworkModule.kt`.
  - **Gap**: `TikNpViewModel` does **not** yet observe `tokenRefreshAuthenticator.sessionExpiredEvents` to force sign-out/navigation to `AuthScreen` when refresh fails!

### 3.3 Current Screens & Routes (`TikNpRoutes.kt` — 22 Routes)
- **Top-level (`MainActivity.kt`)**: `Home` (`FeedScreen`), `Discover` (`DiscoverScreen`), `Create(initialSoundId?)` (`CreateScreen`), `Inbox` (`InboxScreen`), `Profile` (`ProfileScreen`), plus central `+` `CreateMenuBottomSheet`.
- **Secondary Screens**: `LiveDiscovery`, `LiveRoom(sessionId)`, `GoLivePreview`, `Notifications`, `ChatThread(conversationId)`, `Wallet`, `CoinRecharge`, `GiftCatalog`, `Earnings`, `Studio`, `Settings`, `Auth`, `UserProfile(creatorId)`, `HashtagDetail(tag)`, `SoundDetail(soundId)`, `VideoDetail(postId)`, `BackendCenter`.
- **Missing Startup Route**: No `Splash` / session gate screen; `MainActivity` sets `startDestination = TikNpRoute.Home` unconditionally, allowing unauthenticated first-run users straight into seeded demo content.

---

## 4. Startup & Authentication Gap Analysis

### 4.1 Target Flow vs. Current Implementation

| Requirement | Current Android Behavior | Backend Contract Status | Gap & Required Work |
|---|---|---|---|
| **1. Branded Native Splash Screen** | No `androidx.core:core-splashscreen` (`installSplashScreen()`), no branded dark splash theme in `themes.xml`, no `Splash` composable holding briefly while session validates. | N/A | **MISSING**: Add `core-splashscreen`, dark `#08090D` window background + TikNP emblem, keep splash active only while `TokenStorage.ensureHydrated()` + `GET auth/me` (or refresh) runs. |
| **2. Session Restoration & Gate** | `NavHost` starts unconditionally at `TikNpRoute.Home`; `TikNpPreferences` defaults to `isLoggedIn = false, isGuest = true`; `TikNpViewModel.init` calls `ensureSeeded()` and never restores user profile from `auth/me` or routes unauthenticated users to `Auth`. | `BLOCKED` (`GET auth/me`, `POST auth/refresh`, `POST auth/logout` unverified against backend source) | **MISSING**: On launch, hydrate encrypted `TokenStorage`; if valid token -> validate/refresh via backend (`auth/me` / `auth/refresh`) -> `Home`; if signed out / revoked -> `Auth`. Listen to `sessionExpiredEvents`. |
| **3. Email/Password Auth, Reset & Verification** | `AuthScreen` has Sign In / Create Account toggle, Email, Display Name, Password, Continue as Guest. Missing: password visibility toggle, `username` input on register, input validation messages, **Forgot Password**, **Reset Password**, **Email Verification**, and **Terms / Privacy** links. | `BLOCKED` (`POST auth/login`, `POST auth/register` speculative; forgot/reset/verify endpoints **MISSING** from `TikNpBackendContract.kt`) | **MISSING**: Add UI + form validation + password visibility toggle + Terms/Privacy links + Forgot/Reset/Verify flows once NestJS endpoints are confirmed. |
| **4. Continue with Google (Credential Manager)** | **Completely Absent** (`CredentialManager` / `GetGoogleIdOption` / `GetSignInWithGoogleOption` not in dependencies or `AuthScreen`). | **MISSING / BLOCKED** — No Google ID token endpoint (`POST auth/google`) exists in `TikNpBackendContract.kt`, and backend `google-auth-library` / audience/issuer check is unverified. | **MISSING**: Integrate Jetpack `CredentialManager` (`GetSignInWithGoogleOption` / `GetGoogleIdOption`), retrieve Google `idToken`, POST `{ idToken }` to NestJS `auth/google` (backend must verify `aud`, `iss`, `sub`, `email_verified` and link/create PostgreSQL user -> issue TikNP JWT access + refresh tokens). |
| **5. Continue with Facebook** | **Completely Absent** (Facebook Login SDK & Manifest metadata not configured). | **MISSING / BLOCKED** — No Facebook token endpoint (`POST auth/facebook`) exists in `TikNpBackendContract.kt`, and backend Graph API token verification is unverified. | **MISSING**: Integrate official Facebook Login Android SDK, obtain short-lived user `AccessToken` (never embed Facebook App Secret in APK), POST `{ accessToken }` to NestJS `auth/facebook` (backend validates token via Graph API `debug_token` / `/me` and links/creates TikNP account -> issue TikNP JWT pair). |
| **6. Multi-Platform Account Parity & Logout** | `signOut()` clears `TokenStorage` and prefs locally, **without calling `authApi.logout()`** to revoke refresh token server-side. `AuthScreen` also omits explicit username validation matching Web. | `BLOCKED` (`POST auth/logout` unverified) | **GAP**: Call backend logout revocation endpoint before clearing tokens; enforce single source of truth between Web & Android accounts. |

> **Backend Proposal (If Social Auth Endpoints Do Not Exist Yet in NestJS):**
> - `POST /api/v1/auth/google` `{ idToken: string }` -> Backend verifies Google signature/issuer (`accounts.google.com`) and Web OAuth Client ID audience via `google-auth-library`, links existing verified-email user or creates `users` + `oauth_accounts(provider='google', providerUserId=sub)`, returns `{ accessToken, refreshToken, expiresInSec, user }`.
> - `POST /api/v1/auth/facebook` `{ accessToken: string }` -> Backend validates token via Facebook Graph API `GET /debug_token` using server-side `FACEBOOK_APP_ID|FACEBOOK_APP_SECRET`, fetches `id,email,name`, links/creates `users` + `oauth_accounts(provider='facebook')`, returns `{ accessToken, refreshToken, expiresInSec, user }`.
> - `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`, `POST /api/v1/auth/verify-email` if not already implemented in NestJS `AuthController`.

---

## 5. Database, Backend, Realtime & MediaMTX Mapping Audit

### 5.1 Local Persistence (`TikNpDatabase.kt`) vs. Target Role
Currently, Room `AppDatabase` (`version = 1`) stores 8 tables:
1. `video_posts` (`VideoPostEntity`) — **CRITICAL MISUSE**: Seeded with 8 fake videos (`TikNpSeedData.seedPostEntities`) and used directly as `allPosts` feed source. **Must be relegated to synchronized cache + local drafts/pending-upload queue only.**
2. `post_comments` (`PostCommentEntity`) — Seeded with fake comments; should only cache fetched/pending comments.
3. `creator_relations` (`CreatorRelationEntity`) — Seeded follow/block flags; should cache server relations and never outlive server state.
4. `wallet_transactions` (`WalletTransactionEntity`) & `gift_history` (`GiftHistoryEntity`) — Seeded fake ledger; wallet & ledger must come strictly from NestJS PostgreSQL authority (`prefs` must never mint coins locally).
5. `conversations` (`ConversationEntity`), `chat_messages` (`ChatMessageEntity`), `notifications` (`NotificationEntity`) — Seeded fake inbox/notifications; must sync from NestJS + Socket.IO.
6. **Missing Local Persistence for Part 6/9**: No dedicated `upload_jobs` / `draft_edits` table for network-interruption upload recovery, trim/speed/effect metadata, or watch telemetry queue.

### 5.2 PostgreSQL Backend Schema (`MISSING / BLOCKED`)
Because `backend/` is absent from the workspace, **0 PostgreSQL tables/migrations can be verified on disk**. Required server entities to verify once backend source is available (`ALL BLOCKED`):
- `users`, `oauth_accounts`, `refresh_tokens` / `sessions`
- `videos` / `posts` (status `PROCESSING|READY|FAILED`, `s3Key`, `hlsUrl`, `thumbnailUrl`, `soundId`, `visibility`, `allowComments`, `allowDuets`, `trim`/`edit` metadata)
- `sounds` / `music_tracks`, `hashtags`, `video_hashtags`
- `video_likes`, `video_saves`, `video_reposts`, `comments` (`parentCommentId`), `comment_likes`, `user_follows`, `user_blocks`, `reports`
- `video_views` / `watch_events` (required for Part 5 real recommendation signals: watch duration, completed views, skips)
- `live_sessions`, `live_participants` (max 16 seats), `live_chat_messages`
- `conversations`, `conversation_participants`, `messages` (`mediaUrl`, `readAt`), `notifications` (`targetPostId`, `targetLiveSessionId`)
- `wallets`, `wallet_transactions`, `coin_packages`, `payment_orders` (`khalti`/`esewa` `pidx`/`refId` idempotency), `gifts`, `gift_transactions`, `payout_requests`

### 5.3 Backend API Contract Audit (`TikNpBackendContract.kt`)
All **44 endpoints** in `TikNpContractAudit` are currently flagged `BackendContractStatus.BLOCKED`. Key discrepancies to verify:
1. **Creator Studio Analytics Mismatch**: `TikNpUserApi.getStudioAnalytics()` targets `GET studio/analytics`, whereas UI copy/notes also mention `GET users/me/analytics`.
2. **Search / Discover / Explore**: `TikNpFeedApi.getFeed` passes `?q=` to `GET videos`, whereas dedicated endpoints for **trending sounds**, **trending hashtags**, **search history**, **categories/explore**, and **recommended For You ranking** are `MISSING`.
3. **Create Short 24-Step Pipeline**:
   - Currently `TikNpUploadApi` defines `POST videos/upload/presign`, direct `PUT` via `StreamingUriRequestBody`, `POST videos/upload/finalize`, `GET videos/{postId}/status`.
   - **Missing**: Sound catalog API (`GET sounds`), upload cancellation + chunk/retry recovery, **cover frame extraction/upload**, **local trim/speed/filter transcoding via Media3 `Transformer`** vs server-side FFmpeg params, server **drafts** API, and **Docker `10.0.2.2` vs `minio:9000` presigned host validation**.
4. **Watch / Recommendation Telemetry**: Completely **MISSING** — Android does not track or send watch duration, completion, or skip signals to any backend recommendation endpoint.
5. **Social Login & Password Flows**: `auth/google`, `auth/facebook`, `auth/forgot-password`, `auth/reset-password`, `auth/verify-email` are **MISSING**.
6. **Direct Messages Attachments & Withdrawals**: No DM media upload endpoint exists; no creator payout withdrawal submission endpoint exists (must NOT enable UI withdrawal submission if backend lacks payout processing).

### 5.4 Socket.IO Gateway Audit (`TikNpSocketManager.kt`)
- `io.socket:socket.io-client:2.1.1` is configured with `auth = mapOf("token" to token)` and reconnection backoff.
- **Unverified (`BLOCKED`)**: Exact NestJS gateway namespace (`/` vs `/live`, `/chat`), event names (`join_live`, `leave_live`, `live_chat`, `live_gift`, `viewer_count`, `live_ended`, `stage_participants`, `stage_invite`, `stage_mute_updated`, `direct_message`, `notification`), and **missing** events: typing indicators, DM read receipts, transcoding complete push, host kick/ban event, wallet credit push.

### 5.5 MediaMTX LIVE Audit (`MediaMtxWebRtcEngine.kt` & `LiveScreens.kt`)
- Native `stream-webrtc-android` WHIP (`/{key}/whip`) + WHEP (`/{key}/whep`) + multi-guest subscriber map (`MAX_STAGE_PARTICIPANTS = 16`) + Media3 HLS fallback already scaffolded.
- **Gaps & Risks (`BLOCKED` on `mediamtx.yml` & backend LIVE module)**:
  - Host `publish-ready` and heartbeat interval/contract unverified (`NO heartbeat endpoint` wired yet).
  - Guest `whip` co-publishing when invited onto multi-guest stage needs end-to-end verification (`acceptStageInvite` vs publishing simultaneous local mic/cam while subscribing to host).
  - `TikNpSeedData.liveSessions` still seeds `_liveSessions` by default when backend is unreachable — must clearly distinguish live backend sessions from offline/error state (never masquerade seeded mock LIVE rooms as real broadcasts).

---

## 6. Staged Implementation Roadmap (Part 13 — Stages 0 to 9)

> **Execution Gate:** Production code MUST NOT be modified until the user reviews **Stage 0** and supplies (or confirms recovery/access details for) the original Web (`apps/user`, `apps/admin`) + NestJS Backend (`backend/`) source / API contracts, and approves moving to **Stage 1**.

- **Stage 0 (Current — Audit Only, No Code Changes):** Repository/git investigation, visual reference analysis, database & MediaMTX mapping, `TIKNP_COMPLETE_ANDROID_AUDIT.md`, `TIKNP_WEB_ANDROID_FEATURE_PARITY_MATRIX.md`, auth gap analysis.
- **Stage 1 — Splash, Authentication & Account Integration:** Native `SplashScreen`, session gate (`Auth` vs `Home`), `TokenRefreshAuthenticator` session-expiry redirect, Email Sign In / Register / Forgot / Reset / Verify, Google Credential Manager (`idToken` -> NestJS), Facebook Login SDK (`accessToken` -> NestJS), Terms/Privacy links, secure Keystore persistence.
- **Stage 2 — Design System & Navigation Parity:** Align `Color.kt` tokens (`#08090D`, `#10121A`, `#171A24`, `#F23868`, `#00E5FF`, `#A855F7`, `#FF4FD8`, `#FFD97A`), floating translucent bottom navigation, consistent frosted-glass cards/sheets, comment bottom-sheet visual parity, responsive phone/tablet/foldable navigation & loading/empty/error/offline state components.
- **Stage 3 — Real Feed, Profile & Social Integration:** Remove production dependence on `TikNpSeedData` & `R.raw.demo_video`, cursor pagination & preloading on `For You` / `Following`, real watch duration / completion / skip telemetry, double-tap like, threaded replies & comment likes, share, save, repost (if backend supports), real profile/avatar/cover editing, follow/block sync.
- **Stage 4 — Complete Create Short & Presigned Upload Workflow:** Full 24-step Create Short flow (CameraX capture + pause/resume + lens switch + PickVisualMedia, clip trim/speed/filters via Media3 `Transformer` or verified server transform params, sound catalog selection & audio mix, cover frame selection, visibility/comments/duets, persistent drafts & upload recovery, presigned S3 upload + transcode polling -> visible on Web).
- **Stage 5 — Real MediaMTX LIVE Integration:** NestJS session create -> short-lived publish token -> WHIP publish -> `publish-ready` -> heartbeat -> WHEP playback + HLS fallback -> Socket.IO live chat/gifts/viewer count -> multi-guest 16-seat stage invite/accept/mute/kick -> reconnection & graceful WHIP DELETE + backend stop; verify Android ↔ Web live interoperability.
- **Stage 6 — Messaging, Notifications & Discovery:** Real search (`videos`, `creators`, `hashtags`, `sounds`, categories/explore, search history), 1:1 DMs with media attachments, read receipts, typing indicators, Socket.IO reconnect, deep-linked notifications across all categories.
- **Stage 7 — Wallet, Gifts & Monetization:** Authoritative server wallet balance, transactions ledger, Khalti & eSewa payment initiation + verified callback, gift catalog & real-time gift sending, creator earnings & withdrawal eligibility/history (strictly gated on verified backend payout implementation).
- **Stage 8 — Safety, Privacy, Settings & Remaining Features:** Privacy controls, comment permissions, notification preferences, blocked users management, content moderation/reporting, help & community guidelines, remaining verified web features.
- **Stage 9 — Cross-Platform Testing & Performance Optimization:** Player pooling & memory/battery profiling, slow-network resilience, full end-to-end Android ↔ Web verification against live NestJS + PostgreSQL + Redis + MinIO + Socket.IO + MediaMTX, Robolectric test suite verification, `compile_applet`, and Play Policy audit.

---

## 7. Prerequisites to Unblock Stage 1 Implementation

To replace every `BLOCKED` and `MISSING` contract with verified ground truth before Stage 1 edits begin, please provide either local recovery access or export files for:
1. **TikNP GitHub repository / archive** (or copy `apps/user`, `apps/admin`, `backend/`, `docker-compose.yml`, `mediamtx.yml` into a sibling directory).
2. **Backend OpenAPI/Swagger spec or NestJS controllers + Prisma/TypeORM schema + `@WebSocketGateway` file**.
3. **OAuth / Social Auth credentials & endpoints**: Confirmation of Google Web Client ID (`serverClientId` for Credential Manager) and Facebook App ID / Client Token, plus whether `POST /api/v1/auth/google` and `POST /api/v1/auth/facebook` already exist on NestJS.
4. **Uploaded design reference screenshot** (attach the image file directly in chat if you want pixel-by-pixel visual comparison beyond the prompt notes).
