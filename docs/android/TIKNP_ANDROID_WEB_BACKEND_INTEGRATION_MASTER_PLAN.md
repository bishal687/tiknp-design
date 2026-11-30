# TikNP Android + Web Unified Platform Integration — Master Audit & Engineering Plan (Stage 0)

**Status:** Stage 0 Complete — **BLOCKED ON BACKEND & WEB SOURCE VERIFICATION**  
**Target Platform:** Shared TikNP Platform (Web `React + Vite` + Android `Kotlin + Jetpack Compose` -> Shared `NestJS` API `:3001`, `PostgreSQL`, `Redis`, `S3/MinIO`, `Socket.IO`, `MediaMTX`)  
**Workspace Audited:** `/` (Android project only; `com.aistudio.tiknp.nxkqpz`)

---

## 1. Executive Audit Summary

### 1.1 Critical Blocker: Backend & Web Source Code Absent from Workspace
An inspection of the workspace root (`/`) confirms that **only the Android client exists on disk**:
- Present: `/app`, `/gradle`, `build.gradle.kts`, `settings.gradle.kts`, `gradle/libs.versions.toml`, `.env.example`, `README.md`, `metadata.json`.
- **Absent (`BLOCKED`)**: `backend/` (NestJS controllers, DTOs, auth guards, payment webhooks, Socket.IO gateway, MediaMTX token issuer), `apps/user/` (React + Vite web client), `apps/admin/`, `docker-compose.yml`, and `mediamtx.yml`.

Because no NestJS controllers, OpenAPI/Swagger specification, Prisma/TypeORM entities, Socket.IO gateway definitions, or React web API service modules are present in this workspace, **every server endpoint path, HTTP method, JWT/refresh payload, request/response DTO, Socket.IO namespace/event name, and presigned S3 / MediaMTX token contract below is explicitly marked `BLOCKED`** rather than guessed or fabricated.

---

### 1.2 What Already Works on Android
1. **Compose Material 3 Navigation & Screen Shell (`app/src/main/java/com/example/`)**:
   - Type-safe `@Serializable` Navigation Compose routing (`ui/navigation/TikNpRoutes.kt`), adaptive `NavigationBar` / `NavigationRail` via `WindowSizeClass` (`MainActivity.kt`), and `enableEdgeToEdge()`.
   - Full UI coverage across `FeedScreen.kt`, `DiscoverScreen.kt`, `CreateScreen.kt`, `LiveScreens.kt`, `InboxScreens.kt`, `WalletScreens.kt`, `ProfileAndSettingsScreens.kt`, `BackendCenterScreen.kt`, and `TikNpSheets.kt`.
2. **Media Playback & Capture**:
   - Media3 `ExoPlayer` (`1.5.1`) + `media3-exoplayer-hls` for vertical video and `.m3u8` HLS playback (`FeedScreen.kt`, `LiveScreens.kt`).
   - CameraX (`1.5.0`) camera preview & video recording + zero-permission Android Photo Picker (`PickVisualMedia`) in `CreateScreen.kt`.
3. **WebRTC & OkHttp Transport Foundations**:
   - `stream-webrtc-android` (`1.3.10`) integrated in `data/remote/MediaMtxWebRtcEngine.kt` with `PeerConnectionFactory`, `Camera2Enumerator`, WHIP (`/{streamKey}/whip`) and WHEP (`/{streamKey}/whep`) SDP offer/answer exchange, and `SurfaceViewRenderer` attachment.
   - `okhttp:4.12.0`, `retrofit:2.12.0`, `kotlinx-serialization-json:1.7.3`, `room:2.7.0`, `datastore-preferences:1.1.7`, and `secrets-gradle-plugin:2.0.1` already wired in `gradle/libs.versions.toml` and `app/build.gradle.kts`.
4. **Local Cache & Offline Storage**:
   - Room `AppDatabase` (`data/local/TikNpDatabase.kt`) with 8 tables (`video_posts`, `post_comments`, `creator_relations`, `wallet_transactions`, `gift_history`, `conversations`, `chat_messages`, `notifications`) and `TikNpPreferences` (`data/local/TikNpPreferences.kt`).

---

### 1.3 What Is Missing or Incompatible with the Unified TikNP Architecture

| Area | Current Android State | Target Unified Architecture Requirement | Severity |
|---|---|---|---|
| **Backend API Port & URL Config** | `BackendConfig` & `TikNpPreferences` default to `apiPort = 3000`, `wsPort = 3001`, editable via UI in `BackendCenterScreen.kt`. | NestJS REST API & Socket.IO share **Port `3001`** (`/api/v1`); central `TikNpEnvironment` (`dev`, `staging`, `prod`) with `apiBaseUrl`, `socketUrl`, `mediaMtxWebRtcUrl`, `mediaMtxHlsUrl`. | **High** |
| **Unverified API Endpoints** | `TikNpApiClient.kt` uses raw OkHttp calls to speculative paths (`/api/v1/auth/login`, `/api/v1/videos/upload`, `/api/v1/live/start`, `/api/v1/payments/{provider}/initiate`, `/api/v1/reports`) and returns empty/fallback results on failure. | Must bind strictly to verified NestJS controller routes via typed Retrofit interfaces + `kotlinx.serialization`, surfacing real errors and retry states instead of faking success. | **Critical** |
| **Realtime Protocol** | `TikNpWebSocketClient.kt` opens a raw OkHttp WebSocket (`ws://host:3001/ws?token=...`) sending custom `{"type": ...}` JSON frames. | NestJS uses **Socket.IO** (`io.socket:socket.io-client` is **missing** from `libs.versions.toml` & `app/build.gradle.kts`) with Engine.IO v4 handshake, JWT `auth` payload (not query string), rooms, and ack callbacks. | **Critical** |
| **Feed, Profile, Social & Wallet Sync** | `TikNpRepository.kt` runs almost entirely against `TikNpSeedData` in Room (`aarav.shrestha@tiknp.np`, `2450` coins, fake creators/posts/transactions). Zero `GET` hydration endpoints exist. | Backend PostgreSQL is the source of truth; Room must act as a synchronized offline cache keyed by real server IDs with pagination and server-authoritative balances/ledgers. | **Critical** |
| **Auth, Refresh & Token Security** | Auto-logged-in demo user (`IS_LOGGED_IN` defaults `true`); plain `AUTH_TOKEN` in DataStore; no `refreshToken`; no OkHttp `Authenticator` (`401` refresh); `signOutStub()` has no server revocation call. | Default unauthenticated/guest gate; encrypted token storage (Android Keystore + EncryptedSharedPreferences / DataStore + Tink); synchronized single-flight JWT refresh `Authenticator`; server logout/revocation. | **Critical** |
| **Video Upload Pipeline** | `uploadShortVideo()` posts entire MP4 multipart directly to `/api/v1/videos/upload` in one call. | Multi-step pipeline matching Web: (1) Request presigned upload authorization from NestJS -> (2) `PUT` video/thumbnail bytes directly to S3/MinIO presigned URL with streaming progress -> (3) Finalize post metadata with NestJS -> (4) Poll/listen for transcoding status. | **Critical** |
| **MediaMTX LIVE Authorization & Multi-Guest** | `MediaMtxWebRtcEngine` sends user's NestJS JWT directly to MediaMTX `:8889`; `startHostLiveBroadcast` doesn't call a "publisher ready" callback; single-stream renderer only; no ICE trickle/restart. | NestJS issues short-lived LIVE publish/view credentials; Android connects WHIP -> notifies NestJS publish-ready -> NestJS activates session & broadcasts Socket.IO presence; support up to **16 participants** (host + guests/co-hosts), viewer WHEP + HLS fallback, clean termination. | **Critical** |
| **Cleartext & Release TLS Policy** | `res/xml/network_security_config.xml` globally enables `cleartextTrafficPermitted="true"` for all domains (`<base-config>`). | Restrict cleartext strictly to `10.0.2.2`, `localhost`, and explicit `dev` debug overrides; enforce HTTPS/WSS (`TLS`) in `staging`/`prod`. | **High** |
| **Theme Token Alignment (Stage 6)** | `ui/theme/Color.kt` uses `#0A0A0F`, `#14141C`, `#1D1D28`, `#25F4EE`, `#9B5DE5`, `#FFD166`. | Align dark palette tokens precisely to `#08090D`, `#10121A`, `#171A24`, `#F23868`, `#00E5FF`, `#A855F7`, `#FF4FD8`, `#FFD97A` while keeping dynamic contrast & existing typography (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`). | **Medium** |
| **Build-Time Secrets & Logging** | `.env.example` only has commented placeholders (`API_BASE_URL`, `KHALTI_PUBLIC_KEY`, `ESEWA_MERCHANT_CODE`). No `HttpLoggingInterceptor` redaction configured. | Define environment matrix (`dev`, `staging`, `prod`) in `BuildConfig` without shipping production secrets in APK; redact `Authorization` headers in debug logs. | **Medium** |

---

## 2. Environment & Transport Alignment Matrix

### 2.1 Centralized `TikNpEnvironment` Configuration (Target Stage 1)
Instead of scattering mutable port numbers across DataStore (`apiPort = 3000`, `wsPort = 3001`, etc.), Android will define immutable environment presets (`DEV_EMULATOR`, `DEV_LAN`, `STAGING`, `PROD`) backed by `BuildConfig` + optional debug-only LAN host override:

| Service | Protocol / Purpose | Current Android Default (`BackendModels.kt`) | Target Dev Default (Emulator -> Docker Host) | Target Production | Contract Verification Status |
|---|---|---|---|---|---|
| **NestJS REST API** | HTTP/HTTPS (`/api/v1`) | `http://10.0.2.2:3000` (Incompatible) | `http://10.0.2.2:3001/api/v1` | `https://api.<domain>/api/v1` | `BLOCKED` (Verify base prefix & port from NestJS `main.ts` / `docker-compose.yml`) |
| **Socket.IO Hub** | Engine.IO v4 / WS/WSS | `ws://10.0.2.2:3001/ws` (Raw WS — Incompatible) | `http://10.0.2.2:3001` (or Socket.IO namespace `BLOCKED`) | `https://api.<domain>` (WSS upgrade) | `BLOCKED` (Verify whether Socket.IO shares port `3001` & namespace path) |
| **MediaMTX WebRTC** | WHIP (Publish) / WHEP (Play) | `http://10.0.2.2:8889/{key}/whip\|whep` | `http://10.0.2.2:8889` (or NestJS-returned URL) | `https://rtc.<domain>` / `https://media.<domain>` | `BLOCKED` (Verify exact WHIP/WHEP path format & query/header auth token in `mediamtx.yml`) |
| **MediaMTX HLS** | `.m3u8` Live Fallback | `http://10.0.2.2:8888/{key}/index.m3u8` | `http://10.0.2.2:8888` (or NestJS-returned URL) | `https://hls.<domain>` | `BLOCKED` (Verify HLS path & signed query/JWT rules) |
| **MediaMTX Media UDP/ICE** | RTP/SRTP/ICE | STUN `stun.l.google.com:19302` hardcoded | UDP `8189` / TURN from NestJS ICE config | TURN/STUN credentials issued by NestJS | `BLOCKED` (Verify ICE/STUN/TURN server config returned by backend) |
| **S3 / MinIO Object Storage** | Presigned `PUT` upload & CDN media read | `http://10.0.2.2:9000` probed only | Presigned URL returned verbatim by NestJS | Presigned S3/CDN URL returned verbatim by NestJS | `BLOCKED` (Verify host rewriting needed when Docker MinIO signs `minio:9000` vs `10.0.2.2:9000`) |

> **Important Note on Docker Presigned URLs & Android Emulator (`10.0.2.2`):**  
> When running Docker locally, if NestJS signs S3/MinIO URLs against `http://localhost:9000` or `http://minio:9000`, the Android emulator cannot reach `localhost` or `minio` (only `10.0.2.2`), and rewriting the URL host invalidates the AWS SigV4 `Host` header signature! Stage 1/3 must verify `MINIO_PUBLIC_ENDPOINT` in backend dev setup or test on physical LAN IP.

---

## 3. Feature-by-Feature Contract Audit (10 Mandatory Fields per Feature)

> **Policy:** Every item not directly observable in `/app` is marked **`BLOCKED`** pending inspection of the shared TikNP NestJS backend and React+Vite web repositories.

---

### Feature 1: Authentication, Session Refresh & Sign-Out
1. **Actual backend endpoint:** `BLOCKED` — Current draft speculates `/api/v1/auth/login` and `/api/v1/auth/register` (`TikNpApiClient.kt:270`), with no verified refresh, me, or logout endpoint.
2. **HTTP method:** `BLOCKED` (Likely `POST` for login/register/refresh/logout, `GET` for current session profile `/auth/me`).
3. **Required authentication:** None for login/register/refresh (refresh uses refresh token); `Authorization: Bearer <accessToken>` for `/me` and logout.
4. **Request schema:** `BLOCKED` — Current draft sends `{"email", "password", "displayName?", "username?"}` (`TikNpApiClient.kt:271-278`); must verify if backend expects `identifier`/`email`/`phone`, `deviceInfo`, or Google ID token, and exact refresh payload `{"refreshToken": "..."}`.
5. **Response schema:** `BLOCKED` — Current `AuthResponseDto` reads `token`/`accessToken`, `email`, `displayName`, `username` (`TikNpApiClient.kt:33-38, 288-294`). Missing `refreshToken`, `expiresIn`, `userId`, `roles`, `avatarUrl`, `verified`.
6. **Android implementation file:**
   - Current: `app/src/main/java/com/example/data/remote/TikNpApiClient.kt` (`authenticate`), `app/src/main/java/com/example/data/local/TikNpPreferences.kt` (plaintext DataStore + default `isLoggedIn = true`), `app/src/main/java/com/example/data/repository/TikNpRepository.kt` (`signInStub`, `signOutStub`), `app/src/main/java/com/example/ui/screens/ProfileAndSettingsScreens.kt` (`AuthScreen`).
   - Planned: `AuthApi.kt`, `TokenStorage.kt` (Android Keystore encrypted), `AuthAuthenticator.kt` (OkHttp `401` single-flight refresh).
7. **Existing web implementation reference:** `BLOCKED` — Web repository (`apps/user/src/...`) is not in this workspace.
8. **Socket.IO events:** `BLOCKED` — Post-login connect with verified JWT in Socket.IO `auth` handshake; disconnect & clear credentials on logout or unrecoverable `401`.
9. **Error and retry behavior:**
   - Current bug: `TikNpViewModel.authenticateUser()` (`TikNpViewModel.kt:719-722`) silently signs the user in locally when API fails.
   - Required: Never fake sign-in on network/auth failure. Map `400/401/403/409/429` inline in `AuthScreen`; retry only idempotent `GET /me` and transient `refresh` once with concurrency mutex (`Mutex` in OkHttp `Authenticator`).
10. **Verification procedure:**
    - `BLOCKED` on backend: Register user on Android -> verify row in PostgreSQL `users` table and login with same credentials on Web; log in on Web -> verify access on Android; expire access token -> verify automatic transparent refresh on protected request; log out -> verify token cleared from Keystore and revoked server-side.

---

### Feature 2: User Profiles, Follow/Unfollow, Block & Privacy Settings
1. **Actual backend endpoint:** `BLOCKED` — Zero profile, follow, block, or settings endpoints exist in `TikNpApiClient.kt`.
2. **HTTP method:** `BLOCKED` (Typically `GET` profile, `PATCH`/`PUT` profile & privacy settings, `POST`/`DELETE` follow & block).
3. **Required authentication:** `Bearer <accessToken>` for own profile edits, follow/unfollow, block, and private profile access; optional/public for public creator profiles (`BLOCKED`).
4. **Request schema:** `BLOCKED` — Currently `TikNpRepository` only mutates local `CreatorRelationEntity` and `TikNpPreferences` (`displayName`, `username`, `bio`, `location`, `privateAccount`, `allowComments`, `allowDuets`, `showActivityStatus`, push flags, `language`). Avatar upload URL / multipart contract is `BLOCKED`.
5. **Response schema:** `BLOCKED` — Must align `CreatorProfile` fields (`id`, `username`, `displayName`, `avatarUrl`, `bio`, `location`, `verified`, `followersCount`, `followingCount`, `likesCount`, `isFollowing`, `isBlocked`, `isLiveNow`, `activeLiveSessionId`).
6. **Android implementation file:**
   - Current: `app/src/main/java/com/example/ui/screens/ProfileAndSettingsScreens.kt` (`ProfileScreen`, `UserProfileScreen`, `SettingsScreen`), `TikNpSheets.kt` (`EditProfileSheet`), `TikNpRepository.kt`, `TikNpDatabase.kt` (`CreatorRelationEntity`).
   - Planned: `UserApi.kt`, `UserRepository.kt`.
7. **Existing web implementation reference:** `BLOCKED` — Web repo absent.
8. **Socket.IO events:** `BLOCKED` (Verify whether follow notifications / online presence status arrive over Socket.IO).
9. **Error and retry behavior:**
   - Follow/Unfollow: Optimistic toggle permitted ONLY with rollback + error toast on non-2xx failure; disable double-tap during in-flight call.
   - Profile edit & Privacy toggle: Do not mutate `TikNpPreferences` permanently until `2xx` from NestJS.
10. **Verification procedure:**
    - Edit bio/displayName on Android -> refresh Web profile page and confirm identical values; follow/unfollow creator on Android -> confirm follower count and `isFollowing` state on Web; block user -> confirm blocked user's posts disappear across both platforms.

---

### Feature 3: Vertical Video Feed (`For You`, `Following`, `VideoDetail`) & Playback
1. **Actual backend endpoint:** `BLOCKED` — No feed or video detail `GET` endpoint exists in `TikNpApiClient.kt`. Feed is seeded locally via `TikNpSeedData.seedPostEntities`.
2. **HTTP method:** `BLOCKED` (`GET` paginated cursor/page feed & video by ID; optional `POST` view/impression telemetry).
3. **Required authentication:** `BLOCKED` — Verify if `For You` allows guest/unauthenticated access and `Following` requires `Bearer <accessToken>`.
4. **Request schema:** `BLOCKED` — Query params (`cursor` / `page`, `limit`, `tab=for_you|following`, `genre` / `category`).
5. **Response schema:** `BLOCKED` — Must verify JSON fields for `videoUrl` (MP4/HLS master `.m3u8`), `thumbnailUrl`, `aspectRatio`, `durationSec`, author summary, counters (`likesCount`, `commentsCount`, `sharesCount`, `savesCount`, `viewsCount`), viewer state (`isLiked`, `isSaved`), sound metadata, and pagination cursor.
6. **Android implementation file:**
   - Current: `app/src/main/java/com/example/ui/screens/FeedScreen.kt` (`FeedScreen`, `VideoDetailScreen`), `TikNpRepository.kt` (`allPosts`), `TikNpDatabase.kt` (`VideoPostEntity`).
   - Planned: `FeedApi.kt`, `FeedPagingSource` / cursor state in `TikNpRepository`, Room remote-key caching.
7. **Existing web implementation reference:** `BLOCKED` — Web repo absent.
8. **Socket.IO events:** None expected for feed scroll (`BLOCKED` — verify whether live badges on feed avatars sync via Socket.IO).
9. **Error and retry behavior:**
   - Initial load failure: Full-screen error state with explicit Retry CTA (replace auto-seed demo data once authenticated/online).
   - Pagination failure: Inline footer retry pill without resetting current scroll index.
   - Media3 ExoPlayer audio/decoder errors (e.g., `AudioSink$UnexpectedDiscontinuityException` or HLS transient errors): Exponential retry / fallback to MP4 URL if HLS segment fails, safe player release on `ON_PAUSE`/`ON_STOP`.
10. **Verification procedure:**
    - Upload post from Web -> pull-to-refresh Android `For You` and `Following` feeds -> confirm same video URL, caption, hashtags, sound, and creator appear and stream smoothly via Media3 ExoPlayer.

---

### Feature 4: Video Engagement (Like, Save/Bookmark, Share, Threaded Comments, View Count, Report)
1. **Actual backend endpoint:** `BLOCKED` — Current draft calls speculative `POST /api/v1/videos/{videoId}/{like|save|share}` and `POST /api/v1/reports` (`TikNpApiClient.kt:414-428, 456-474`). Comment fetch, comment create, reply, comment like, and delete comment endpoints are completely missing.
2. **HTTP method:** `BLOCKED` (`POST`/`DELETE` for like/save, `GET`/`POST`/`DELETE` for comments, `POST` for share/view/report).
3. **Required authentication:** `Bearer <accessToken>` for mutations and reports; `BLOCKED` for reading comments anonymously.
4. **Request schema:** `BLOCKED` — Verify comment body (`{"text", "parentCommentId?"}` vs `content`/`replyToId`), report body (`{"targetType", "targetId", "reason", "details?"}` vs current `{"target", "reason"}`).
5. **Response schema:** `BLOCKED` — Updated `likesCount`/`isLiked`, `savesCount`/`isSaved`, created `PostComment` DTO with server UUID and ISO timestamp, paginated comments list.
6. **Android implementation file:**
   - Current: `TikNpApiClient.kt` (`postVideoInteraction`, `submitReport`), `TikNpViewModel.kt` (`toggleLikePost`, `toggleSavePost`, `sharePost`, `addComment`, `toggleLikeComment`, `reportContent`), `TikNpSheets.kt` (`CommentsSheet`, `ReportContentDialog`).
7. **Existing web implementation reference:** `BLOCKED` — Web repo absent.
8. **Socket.IO events:** `BLOCKED` (Verify if comment counts or new comments broadcast via Socket.IO).
9. **Error and retry behavior:**
   - Current bug: `TikNpViewModel` fires `apiClient.postVideoInteraction` and ignores `Result`, leaving Room out of sync if backend returns `401`/`404`/`500`. `addComment` does not call backend at all.
   - Required: Roll back optimistic like/save on API error; render pending/failed state + retry on comment submission; surface validation error on report failure.
10. **Verification procedure:**
    - Like, save, and reply to a comment on Android -> open same video on Web -> verify identical counts and nested comment thread. Submit report on Android -> verify entry in Admin/PostgreSQL moderation queue (`BLOCKED` on admin/backend access).

---

### Feature 5: Discover, Global Search, Sounds & Hashtags
1. **Actual backend endpoint:** `BLOCKED` — Currently `DiscoverScreen.kt` searches only in-memory Room `posts`, `creators`, `TikNpSeedData.musicTracks`, and `TikNpSeedData.hashtags`.
2. **HTTP method:** `BLOCKED` (`GET` search with query/type/sort/genre, `GET` trending hashtags, `GET` hashtag detail feed, `GET` trending sounds).
3. **Required authentication:** `BLOCKED` (Likely optional JWT for personalized `isFollowing` flags).
4. **Request schema:** `BLOCKED` — Debounced query params (`q`, `type=all|videos|users|hashtags|sounds`, `sort`, `genre`, `cursor`, `limit`).
5. **Response schema:** `BLOCKED` — Unified search response or per-tab DTOs, hashtag post count & video list, sound track metadata & audio preview URL (`audioUrl` currently absent in `MusicTrack`).
6. **Android implementation file:**
   - Current: `app/src/main/java/com/example/ui/screens/DiscoverScreen.kt` (`DiscoverScreen`, `HashtagDetailScreen`), `TikNpSeedData.kt`, `TikNpViewModel.kt`.
7. **Existing web implementation reference:** `BLOCKED` — Web repo absent.
8. **Socket.IO events:** None (`LIVE Now` strip should refresh from live session list / `BLOCKED` Socket.IO live status updates).
9. **Error and retry behavior:** Debounce search input (`300ms` via Kotlin `Flow.debounce`) + cancel prior in-flight HTTP call (`collectLatest`); show retry state on timeout/5xx; distinguish empty query results from network failure.
10. **Verification procedure:** Search a newly created user/video/hashtag created on Web from Android `DiscoverScreen` -> verify exact match and navigation to `UserProfile`, `HashtagDetail`, and `VideoDetail`.

---

### Feature 6: Create Short, Media Capture/Picker, Presigned S3 Upload & Drafts
1. **Actual backend endpoint:** `BLOCKED` — Current draft posts multipart directly to speculative `POST /api/v1/videos/upload` (`TikNpApiClient.kt:397`). Target architecture requires:
   - Step A: Upload authorization / presign endpoint (`BLOCKED`)
   - Step B: Direct S3/MinIO presigned URL (`PUT <presignedUrl>` — URL returned dynamically by Step A)
   - Step C: Finalize post & metadata endpoint (`BLOCKED`)
   - Step D: Transcoding/processing status poll (`BLOCKED`)
   - Step E: Server Drafts CRUD vs explicit local-only Draft policy (`BLOCKED` — must verify whether Web stores drafts in PostgreSQL or browser storage).
2. **HTTP method:** `BLOCKED` (Typically `POST` presign request -> `PUT` binary stream to presigned S3 URL without JWT `Authorization` header -> `POST` finalize post -> `GET` status/feed).
3. **Required authentication:** `Bearer <accessToken>` on NestJS presign, finalize, and draft endpoints; S3 presigned signature query params ONLY on S3 `PUT` (never attach NestJS Bearer header to S3 `PUT` unless S3 proxy requires it — verify!).
4. **Request schema:** `BLOCKED` — Presign request (`fileName`, `contentType`, `fileSizeBytes`, `thumbnailContentType?`); Finalize request (`objectKey`/`uploadId`, `caption`, `hashtags`, `soundId`, `visibility`, `allowComments`, `allowDuets`, `trimStartSec`, `trimEndSec`, `filterPreset`, `playbackSpeed`, `textOverlay`). Note: Verify whether filters/trim/text overlay are burned on-device via Media3 `Transformer` or applied server-side via FFmpeg!
5. **Response schema:** `BLOCKED` — Presign response (`uploadUrl`, `objectKey`, `uploadId`, `requiredHeaders`, `expiresAt`); Finalize response (`postId`, `status=PROCESSING|READY`, `hlsUrl`, `videoUrl`, `thumbnailUrl`).
6. **Android implementation file:**
   - Current: `app/src/main/java/com/example/ui/screens/CreateScreen.kt`, `TikNpApiClient.kt` (`uploadShortVideo` + `CountingBytesRequestBody`), `TikNpViewModel.kt` (`publishShortFullPipeline`, `publishDraft`, `deletePost`), `TikNpModels.kt` / `BackendModels.kt` (`ShortUploadStage`, `ShortUploadProgress`).
   - Note: `readBytesFromUri` (`TikNpApiClient.kt:476-485`) loads the entire MP4 `ByteArray` into heap memory (`OOM` risk on large videos!). Must replace with streaming `ContentResolver.openInputStream` `RequestBody` in Stage 3.
7. **Existing web implementation reference:** `BLOCKED` — Web repo absent.
8. **Socket.IO events:** `BLOCKED` (Verify whether backend emits video transcoding complete events over Socket.IO or relies on polling).
9. **Error and retry behavior:**
   - Validate file size, duration, MIME type (`video/mp4`) before requesting presigned URL.
   - Distinguish failures per stage (`PRESIGN_FAILED`, `STORAGE_PUT_FAILED`, `FINALIZE_FAILED`, `TRANSCODE_FAILED`) with resumable/retryable UI rather than silently saving as a fake published Room row (`ShortUploadStage.LOCAL_FALLBACK` currently fakes publication into `publishedPosts`).
   - Use WorkManager or foreground-aware upload job for reliable large-file completion when backgrounded (`play-policy` compliant).
10. **Verification procedure:** Record/pick MP4 on Android -> complete Steps A–C -> observe byte upload progress -> wait for transcode ready -> confirm video plays on both Android Feed and Web Feed (`S3/MinIO` object + PostgreSQL `posts` row).

---

### Feature 7: LIVE Discovery & Host Broadcast Lifecycle (NestJS Auth -> MediaMTX WHIP -> Publish Ready -> End)
1. **Actual backend endpoint:** `BLOCKED` — Current draft calls speculative `POST /api/v1/live/start` and `POST /api/v1/live/{sessionId}/stop` (`TikNpApiClient.kt:315, 342`).
   - Required endpoints to verify:
     - Active/scheduled LIVE list (`GET ...` `BLOCKED`)
     - Create/authorize host LIVE session & obtain short-lived publish credentials (`POST ...` `BLOCKED`)
     - Host publish-ready notification after WHIP ICE connected (`POST ...` `BLOCKED`)
     - Heartbeat / viewer ping / end LIVE session (`POST` / `DELETE` `BLOCKED`)
2. **HTTP method:** `BLOCKED` (`GET`, `POST`, `PATCH`/`DELETE`).
3. **Required authentication:** `Bearer <accessToken>` on all NestJS LIVE endpoints. MediaMTX WHIP (`/{streamPath}/whip`) MUST use the **short-lived publish credential/URL issued by NestJS** (`BLOCKED` — do not reuse long-lived user JWT directly unless backend explicitly validates it via MediaMTX webhook).
4. **Request schema:** `BLOCKED` — Verify start/create LIVE payload (`title`, `category`, `giftGoalTarget`, `visibility`, `maxParticipants`, `allowMultiGuest`), publish-ready payload, and stop payload.
5. **Response schema:** `BLOCKED` — Must verify exact fields returned by NestJS (`sessionId`, `streamKey`/`streamPath`, `whipUrl`, `publishToken`, `whepUrl`, `hlsUrl`, `iceServers` STUN/TURN, `maxParticipants`, `expiresAt`).
6. **Android implementation file:**
   - Current: `app/src/main/java/com/example/ui/screens/LiveScreens.kt` (`LiveDiscoveryScreen`, `GoLivePreviewScreen`), `TikNpViewModel.kt` (`startHostLiveBroadcast`, `endHostLiveBroadcast`), `TikNpApiClient.kt` (`startBackendLiveSession`, `stopBackendLiveSession`), `MediaMtxWebRtcEngine.kt` (`startWhipPublish`).
7. **Existing web implementation reference:** `BLOCKED` — Web repo absent.
8. **Socket.IO events:** `BLOCKED` — Session started/live status change, participant join/leave, stream terminated by host/admin/timeout.
9. **Error and retry behavior:**
   - Current bugs:
     - `TikNpViewModel.startHostLiveBroadcast()` falls back to a local fake `LiveSession` with `isBackendLive = true` even if `startBackendLiveSession` failed!
     - `MediaMtxWebRtcEngine.createPeerConnection` hardcodes `stun:stun.l.google.com:19302` with no TURN support and no ICE restart on `DISCONNECTED`/`FAILED`.
     - `MediaMtxWebRtcEngine.stop()` deletes `whipResourceLocation` without sending the auth token and fires-and-forgets before tearing down PeerConnection.
     - `CAMERA` & `RECORD_AUDIO` permissions are declared in `AndroidManifest.xml` (`lines 8-9`), must verify complete denied/permanently-denied Compose handling in `GoLivePreviewScreen`.
   - Required: Block Go LIVE transition if NestJS session authorization fails; show ICE/WHIP reconnect banner on transient drop; invoke backend termination + WHIP `DELETE` with auth header on stop and `onCleared`.
10. **Verification procedure:** Start broadcast on Android (`GoLivePreviewScreen`) -> verify NestJS creates active LIVE row -> WebRTC WHIP publishes to MediaMTX `:8889` -> confirm publish-ready callback flips session live -> join from Web browser viewer via WHEP/HLS and verify live audio/video + chat + end-stream termination.

---

### Feature 8: LIVE Viewing (WHEP + HLS Fallback) & Multi-Guest (Up to 16 Participants)
1. **Actual backend endpoint:** `BLOCKED` — No viewer join/token endpoint, guest invite/request/accept/remove endpoints, or co-host seat endpoints exist yet.
2. **HTTP method:** `BLOCKED` (`POST` viewer join/authorize, `POST`/`DELETE` guest stage request/accept/kick/mute, `GET` active participants).
3. **Required authentication:** `Bearer <accessToken>` for NestJS viewer & multi-guest APIs; short-lived viewer credential for MediaMTX WHEP (`:8889`) or signed HLS (`:8888`).
4. **Request schema:** `BLOCKED` — Viewer join (`sessionId`), guest stage request/invite (`sessionId`, `targetUserId`, `seatIndex?`), guest publish credentials request.
5. **Response schema:** `BLOCKED` — Viewer authorization (`whepUrl`, `hlsUrl`, `playbackToken`, `iceServers`, `participants[]` up to 16, `hostId`), guest publish credentials (`whipUrl`, `publishToken`).
6. **Android implementation file:**
   - Current: `app/src/main/java/com/example/ui/screens/LiveScreens.kt` (`LiveRoomScreen` currently supports only a single `SurfaceViewRenderer` + `HlsLivePlayer`), `MediaMtxWebRtcEngine.kt` (single `peerConnection` + single `remoteVideoTrack`), `TikNpViewModel.kt` (`joinLiveRoomAsViewer`, `leaveLiveRoom`).
   - Missing: Multi-peer `MediaMtxWebRtcEngine` coordinator capable of managing host + guest WebRTC tracks (up to **16 participants** grid/stage), mic/cam mute controls per guest, host moderation controls, and automatic WHEP -> Media3 HLS fallback if UDP/WebRTC ICE fails.
7. **Existing web implementation reference:** `BLOCKED` — Web repo absent.
8. **Socket.IO events:** `BLOCKED` — Room join/leave, `viewerCount` updates, guest seat invite/accepted/rejected/removed, participant audio/video mute state, room ended.
9. **Error and retry behavior:**
   - If WHEP signaling or ICE fails (`FAILED` after timeout), automatically fall back to Media3 `HlsMediaSource` (`hlsUrl`) and show explicit WebRTC/HLS transport indicator; if session ended by host/backend, close room cleanly and release all `SurfaceViewRenderer` & `PeerConnection` instances.
10. **Verification procedure:** Host starts LIVE on Web (or Android) -> Android viewer joins -> verify WHEP sub-second playback, force WebRTC failure -> verify automatic HLS fallback, invite 2+ guest participants (supporting grid up to 16) -> verify cross-platform audio/video, chat, and host kick/end controls.

---

### Feature 9: Realtime Socket.IO (LIVE Chat, Gift Broadcasts, Presence, Direct Messages, Notifications)
1. **Actual backend endpoint / gateway:** `BLOCKED` — Socket.IO URL/namespaces (`/` vs `/live`, `/chat`, `/notifications`) and REST endpoints for DM history (`GET`/`POST` conversations/messages) and notifications (`GET`, `PATCH /read`) are missing.
2. **HTTP method:**
   - REST history/mark-read: `BLOCKED` (`GET`, `POST`, `PATCH`, `DELETE`).
   - Realtime transport: **Socket.IO** (`io.socket:socket.io-client` — currently **not in dependencies**).
3. **Required authentication:** `BLOCKED` — Verify Socket.IO handshake token placement (`auth: { token }` vs `Authorization` header). Never pass JWT in URL query string (`TikNpWebSocketClient.kt:37` currently appends `?token=...`, leaking JWT in proxy/server access logs).
4. **Request / Emit payload schema:** `BLOCKED` — Current `TikNpWebSocketClient.kt` uses raw WebSocket JSON frames (`join_live`, `live_chat`, `live_gift`, `direct_message`), which are incompatible with NestJS `@WebSocketGateway()` (`@SubscribeMessage(...)`).
5. **Response / Listen payload schema:** `BLOCKED` — Verify exact event names, acknowledgment callbacks, and server payload schemas for LIVE chat, gift alerts, gift-goal progress, viewer counts, DMs, typing/read receipts, and notifications.
6. **Android implementation file:**
   - Current: `app/src/main/java/com/example/data/remote/TikNpWebSocketClient.kt`, `TikNpViewModel.kt`, `app/src/main/java/com/example/ui/screens/InboxScreens.kt` (`InboxScreen`, `ChatThreadScreen`, `NotificationsScreen`), `TikNpDatabase.kt` (`ConversationEntity`, `ChatMessageEntity`, `NotificationEntity`).
   - Note: `TikNpViewModel.init` (`lines 195-196`) ignores `ConnectionChanged` and `DirectMessageReceived`! Also `markNotificationRead(notificationId)` in `TikNpRepository.kt:415` is an empty stub.
7. **Existing web implementation reference:** `BLOCKED` — Web repo absent.
8. **Socket.IO events:** `BLOCKED` — Complete list of server-to-client & client-to-server Socket.IO event names is blocked on backend gateway code.
9. **Error and retry behavior:**
   - Configure Socket.IO exponential backoff reconnection with token refresh on `connect_error` (`Unauthorized`).
   - Re-join active LIVE room or conversation room automatically on `EVENT_CONNECT` reconnect.
   - Surface outgoing DM send failure with retry button rather than marking message as delivered locally.
10. **Verification procedure:** Connect Android and Web simultaneously -> send LIVE chat, send gift, send 1:1 DM, trigger follow/like notification -> confirm real-time delivery in both directions (<500ms) and persistence after app restart via REST `GET` sync.

---

### Feature 10: Coin Wallet, Packages, Khalti & eSewa Checkout, Gifts, Creator Earnings & Withdrawals
1. **Actual backend endpoint:** `BLOCKED` — Current draft only has speculative `POST /api/v1/payments/{provider}/initiate` (`TikNpApiClient.kt:443`), with NO wallet balance `GET`, coin packages `GET`, Khalti/eSewa verify/callback endpoints, gift catalog `GET`, send-gift `POST`, ledger `GET`, or creator earnings/withdrawal `GET`/`POST`.
2. **HTTP method:** `BLOCKED` (`GET` balance/packages/catalog/ledger/earnings, `POST` initiate payment / verify payment / send gift / request payout).
3. **Required authentication:** `Bearer <accessToken>` strictly required on every wallet, payment, gift, and payout endpoint.
4. **Request schema:** `BLOCKED` — Payment initiate (`packageId`, `provider`), payment verify (`pidx` for Khalti / encoded `data` or `refId` for eSewa), send gift (`giftId`, `recipientId`, `liveSessionId?` or `postId?`, `quantity?`, idempotency key), withdrawal request (`amountCoins`/`amountNpr`, `payoutMethod`, `accountIdentifier`).
5. **Response schema:** `BLOCKED` — Server-authoritative wallet balance, server fee/bonus calculations, Khalti `payment_url` & `pidx` / eSewa signed form parameters, verified transaction record, updated gift goal & supporter leaderboard, earnings/payout eligibility status.
6. **Android implementation file:**
   - Current: `app/src/main/java/com/example/ui/screens/WalletScreens.kt` (`WalletScreen`, `CoinRechargeScreen`, `GiftCatalogScreen`, `EarningsScreen`), `TikNpSheets.kt` (`GiftPickerSheet`), `TikNpRepository.kt` (`rechargeCoins`, `sendGift`), `TikNpPreferences.kt` (client-mutable `COIN_BALANCE`).
7. **Existing web implementation reference:** `BLOCKED` — Web repo absent.
8. **Socket.IO events:** `BLOCKED` — Real-time gift celebration, updated `giftGoalCurrent`, supporter leaderboard update, and optional wallet credit push event after payment webhook verification.
9. **Error and retry behavior:**
   - **Critical Security/Integrity Rule:** Remove local client-side coin minting (`prefs.addPurchasedCoins`) and unverified debiting (`prefs.spendCoins` on failure). Balance changes ONLY when confirmed by NestJS server responses/Socket events.
   - Support Khalti/eSewa Custom Tabs / WebView return deep-link callback -> explicit server-side verification call (`PENDING` -> `COMPLETED` / `FAILED`) with idempotency protection against double-spend/double-credit.
10. **Verification procedure:**
    - Initiate Khalti/eSewa sandbox recharge on Android -> complete sandbox payment -> verify server webhook/verification credits PostgreSQL wallet -> confirm updated coin balance on both Android and Web -> send gift in LIVE room -> verify sender debit, creator earnings credit, and LIVE gift goal increment on both clients.

---

## 4. Prerequisites to Unblock Stage 1+

Before moving from Stage 0 to Stage 1–5 implementation, the following artifacts from the shared TikNP repository must be provided or placed in the workspace (read-only reference or documentation):
1. **Infrastructure & Config**: `docker-compose.yml`, `.env.example` (backend & web), and `mediamtx.yml` (verifying ports `3001`, `8889`, `8888`, `8189`, `9000`, CORS/ICE/TURN, and MediaMTX webhook auth).
2. **Backend Contracts (`NestJS`)**: OpenAPI/Swagger JSON **or** NestJS controllers + DTOs + auth/JWT/refresh strategy + Socket.IO `@WebSocketGateway` event definitions + S3 presigned upload controller + LIVE session lifecycle + Khalti/eSewa payment controllers.
3. **Web Client Reference (`apps/user/src/`)**: API client, Socket.IO client, upload pipeline, and LIVE WebRTC/HLS service files to guarantee 100% payload & behavior parity.

---

## 5. Staged Implementation Roadmap (Stages 1–7)

> **Execution Gate:** Stages 1–7 MUST NOT start until Stage 0 is reviewed and approved by the user and backend contracts are unblocked (or explicitly scoped per available endpoint).

### Stage 1 — Android Foundation & Environment Architecture
- Introduce `TikNpEnvironment` (`DEV_EMULATOR`, `DEV_LAN`, `STAGING`, `PROD`) defaulting API & Socket.IO to **Port `3001`** (`/api/v1`) and MediaMTX to `:8889`/`:8888`, driven via `BuildConfig` (no hardcoded secrets).
- Tighten `network_security_config.xml` (cleartext only for local dev hosts; TLS mandatory for staging/prod).
- Add Android Keystore-backed encrypted token storage (`accessToken`, `refreshToken`, user ID) replacing plain `TikNpPreferences.AUTH_TOKEN`.
- Configure OkHttp client with:
  - `AuthInterceptor` (injects `Authorization: Bearer`)
  - Single-flight `TokenRefreshAuthenticator` (`Mutex` guarding `401` refresh -> retry once or emit session-expired state)
  - Redacted debug logging (`Authorization` masked)
- Introduce `Retrofit` + `kotlinx.serialization` converter + typed `ApiResult<T>` error mapper; remove legacy speculative `TikNpApiClient` OkHttp shortcuts.
- Add `io.socket:socket.io-client` to `gradle/libs.versions.toml` & `app/build.gradle.kts` (after checking compatibility).

### Stage 2 — Authentication, Profiles & Core Social Feed Sync
- Remove auto-logged-in demo user defaults (`isLoggedIn = true`, `aarav.shrestha@tiknp.np`, `2450` coins) and replace seed-only data flow with real API hydration + Room cache synchronization.
- Implement verified Auth endpoints (register, login, refresh, logout, `/me`), profile view/edit, follow/unfollow, block/unblock, and privacy settings sync.
- Wire cursor-paginated `For You` & `Following` feeds, `Discover` search/hashtags/sounds, likes, saves, shares, threaded comments/replies, and content reporting against PostgreSQL via NestJS.

### Stage 3 — Video Creation, Streaming Presigned S3 Upload & Drafts
- Replace `readBytesFromUri` heap allocation (`OOM` risk) with streaming `ContentResolver` `RequestBody` supporting large MP4 files and real byte-level progress.
- Implement verified multi-step upload workflow: (1) NestJS upload authorization -> (2) Direct `PUT` to S3/MinIO presigned URL -> (3) Finalize post metadata -> (4) Transcoding status sync -> (5) Refresh feed.
- Align Drafts behavior with Web (`Server Drafts` vs explicit `Local Device Drafts` with clear UI indicator).
- Ensure edit/trim/filter/text-overlay pipeline matches backend/Web capabilities accurately (no silent non-functional toggles).

### Stage 4 — LIVE Streaming (NestJS Auth + Native WebRTC MediaMTX + Socket.IO + 16-Participant Multi-Guest)
- Implement strict NestJS-authorized LIVE lifecycle: create session -> receive short-lived MediaMTX publish token & ICE servers -> start WHIP publish -> notify NestJS publish-ready -> handle active session & termination.
- Upgrade `MediaMtxWebRtcEngine` for:
  - Authenticated WHIP `DELETE` cleanup
  - Configurable ICE/STUN/TURN + ICE restart & clean renderer disposal
  - Multi-peer connection & track management for **up to 16 participants** (host + co-host/guest stage layout)
  - Viewer WHEP subscription with automatic fallback to Media3 HLS (`.m3u8`) when WebRTC fails.
- Migrate `TikNpWebSocketClient` to verified Socket.IO client & event contracts for LIVE chat, gift events, gift goals, viewer counts, and participant updates.

### Stage 5 — Messaging, Notifications, Coin Wallet & Payment Integration
- Migrate 1:1 Direct Messaging & Notifications to verified Socket.IO events + REST pagination/read-state endpoints.
- Replace stubbed coin balance/recharge with server-authoritative Wallet ledger, Coin Packages, Khalti & eSewa checkout return verification (`CustomTabsIntent` / deep-link callback -> backend verify), Gift sending, Creator Earnings, and Withdrawal requests.

### Stage 6 — Visual Design System & UX Polish
- Align dark theme palette in `ui/theme/Color.kt` & `Theme.kt` precisely to `#08090D` (primary canvas), `#10121A` (secondary surface), `#171A24` (elevated surface), `#F23868` (primary pink), `#00E5FF` (cyan accent), `#A855F7` (violet), `#FF4FD8` (magenta glow), `#FFD97A` (coin gold), preserving high-contrast readability and `Outfit` / `Plus Jakarta Sans` / `JetBrains Mono` typography.
- Polish Feed HUD, LIVE overlays, 16-seat multi-guest grid, upload progress stepper, Wallet cards, and responsive `Compact` / `Medium` / `Expanded` layouts.

### Stage 7 — Verification, Hardening & Tests
- Add Robolectric / JVM unit tests for token refresh concurrency, API DTO serialization, upload state machine, WebRTC/HLS fallback state machine, and wallet validation.
- Verify Android <-> Web end-to-end interoperability checklists across Auth, Feed, Upload, LIVE WHIP/WHEP/HLS, 16-guest stage, Socket.IO DM/chat, and Wallet/Gifts, plus `./compile_applet` and Play Policy permission audit.
