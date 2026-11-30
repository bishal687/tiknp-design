# TikNP Android — Stage 1: Web Navigation & Page-Flow Parity Audit

**Stage:** 1 of 6 (`Audit web navigation and page flows`)  
**Workspace Audited:** `/` (`app/` Android Kotlin + Jetpack Compose project, `com.aistudio.tiknp.nxkqpz`)  
**Status:** **PARTIALLY BLOCKED** — Web application repository (`apps/user`, `apps/admin`) and NestJS backend (`backend/`) are absent from this workspace.

---

## 1. Ground-Truth Workspace Inspection

A directory inspection of `/` confirms only the native Android codebase and build metadata are present on disk (`app/`, `gradle/`, `docs/`, `README.md`, `build.gradle.kts`, `settings.gradle.kts`, `metadata.json`, `.env.example`).

- **Absent from workspace (`BLOCKED`)**:
  - React + Vite consumer web app (`apps/user/src/...` — router, sidebar/header navigation, central Create modal, page components, auth context, role guards).
  - Admin web app (`apps/admin/src/...`).
  - NestJS backend (`backend/src/...` — controllers, guards, DTOs, Socket.IO gateway).
- **Audit Policy**: Every web route string, exact React component name, secondary button, dialog, and role-based permission not explicitly confirmed in the user's specification or observed in Android's ported docs is marked **`BLOCKED`** rather than invented.

---

## 2. Confirmed Web Navigation & User-Journey Specification

Based on the user's unified platform specification and existing Android port baseline (`README.md`, `docs/android/TIKNP_ANDROID_WEB_BACKEND_INTEGRATION_MASTER_PLAN.md`), the following top-level structure and flows are confirmed:

### 2.1 Central `+` (Create) Menu — Mandatory Behavior
Tapping the central `+` button in primary navigation **MUST** open a **Create Menu** containing two primary actions (never jumping straight into Create Short):

1. **Create Short** — *Record or upload a video* -> opens the 14-step Create Short workflow:
   1. Camera capture
   2. Gallery import
   3. Video recording
   4. Camera switching
   5. Recording controls (timer/grid/duration)
   6. Clip trimming
   7. Editing and supported effects (filters, speed, text overlay, audio mix)
   8. Sound selection
   9. Preview
   10. Cover selection
   11. Caption and hashtags
   12. Publishing settings (visibility, allow comments, allow duets)
   13. Presigned S3 upload & processing status
   14. Publishing confirmation & feed sync

2. **Go LIVE** — *Start a live broadcast* -> opens the 10-step LIVE Studio workflow:
   1. Camera and microphone permission
   2. Camera selection
   3. LIVE title and supported configuration (category, gift goal)
   4. LIVE preview
   5. Backend LIVE session creation (NestJS)
   6. Short-lived publish authorization
   7. MediaMTX WHIP/WebRTC publishing
   8. Backend lifecycle management (`publish-ready`, active session state)
   9. LIVE chat and participant management (up to 16 participants)
   10. End LIVE and cleanup (NestJS stop + WHIP DELETE)

---

## 3. Web-to-Android Page, Route & Interaction Parity Matrix

| # | Functional Destination | Web Route / Sidebar / Buttons / Dialogs | Auth & Role Scope | Current Android Destination (`TikNpRoutes.kt` / Composables) | Current Android Entry Points & Parity Notes | Stage 1 Audit Status |
|---|---|---|---|---|---|---|
| 1 | **Home (`For You`)** | Web route/sidebar item: `BLOCKED` (confirmed top-level `Home`) | Guest read allowed; interactions require auth (`BLOCKED` on web checks) | `TikNpRoute.Home` -> `FeedScreen` (`selectedTab = 0`) | Bottom bar / NavigationRail **Home**. Contains top `LIVE` badge, `Following \| For You` switcher, Search icon, More menu icon, vertical video pager, Like/Comment/Share/Save/Gift/Follow/Report actions. | **Confirmed Core / Details `BLOCKED`** |
| 2 | **Following** | Web route/tab: `BLOCKED` (listed as top-level `Following` action) | Likely requires authenticated user (`BLOCKED`) | `FeedScreen` (`selectedTab = 1`) | Accessible only via top pill inside `FeedScreen` (not a separate sidebar item). Empty state links to `Discover`. | **Confirmed Core / Entry Parity `BLOCKED`** |
| 3 | **LIVE Discovery** | Web route/cards/filters: `BLOCKED` | Guest browse likely allowed; hosting requires auth (`BLOCKED`) | `TikNpRoute.LiveDiscovery` -> `LiveDiscoveryScreen` | Entry via `FeedScreen` top-left `LIVE` badge, `DiscoverScreen` LIVE Now strip (`View All`), or `MoreMenuBottomSheet`. | **Confirmed Core / Web Filters `BLOCKED`** |
| 4 | **LIVE Room (Viewer / Stage)** | Web WHEP/HLS player, 16-guest stage, chat, gifts, moderation dialogs: `BLOCKED` | Join/watch & chat/gift auth rules: `BLOCKED` | `TikNpRoute.LiveRoom(sessionId)` -> `LiveRoomScreen` + `LiveStageComponents` | Entered from `LiveDiscoveryScreen` or `DiscoverScreen`. Supports WHEP/HLS fallback, 16-seat roster dialog, invite banner, chat, gifts, supporters sheet, report sheet. | **Confirmed Core / Web Parity `BLOCKED`** |
| 5 | **Discover / Explore** | Web route split (`Discover` vs `Explore` vs `Search` page): `BLOCKED` | Public browse; personalized follow state requires auth | `TikNpRoute.Discover` -> `DiscoverScreen` | Bottom bar / NavigationRail **Discover**. Combines search bar, sort/genre chips, LIVE Now strip, Go LIVE button, Trending Sounds, Popular Creators, Hashtags, Trending Videos. | **Needs Stage 2 Check (`Discover` vs `Explore`)** |
| 6 | **Central `+` (Create Menu)** | Central `+` opens Create menu with **Create Short** and **Go LIVE** (confirmed). Exact web modal/popover options: `BLOCKED` | Creator/authenticated user (`BLOCKED` whether guest sees sign-in prompt before or inside) | `TikNpRoute.Create` -> `CreateScreen` (**GAP**: skips Create menu) | **Parity Gap Identified**: Tapping `+` currently opens `CreateScreen` directly instead of a dedicated Create Menu (`Create Short` & `Go LIVE`). `Go LIVE` is only a secondary top chip inside `CreateScreen`. | **Confirmed Gap (Fix in Stage 3)** |
| 7 | **Create Short** | Exact web multi-step editor/cover selector/draft storage model: `BLOCKED` | Authenticated creator | `TikNpRoute.Create` -> `CreateScreen` (3 steps: Capture, Edit & Sound, Details & Cover) | Uses CameraX + Photo Picker + sample video + 3-step stepper + streaming presigned S3 upload. Missing explicit cover frame picker thumbnail selector and dedicated confirmation screen/dialog check (`BLOCKED` on web). | **Confirmed Core / Cover & Drafts Parity `BLOCKED`** |
| 8 | **Go LIVE Studio** | Exact web LIVE config fields, scheduled LIVE creation, co-host invite controls: `BLOCKED` | Authenticated creator | `TikNpRoute.GoLivePreview` -> `GoLivePreviewScreen` | Currently entered from `DiscoverScreen`, `LiveDiscoveryScreen`, `MoreMenuBottomSheet`, or `CreateScreen` chip — **not** from central `+` Create menu. | **Confirmed Core / Entry Gap** |
| 9 | **Messages (DM)** | Web DM list, new conversation modal, message actions, presence: `BLOCKED` | Authenticated user | `TikNpRoute.Inbox` -> `InboxScreen` & `TikNpRoute.ChatThread(conversationId)` -> `ChatThreadScreen` | Bottom bar / NavigationRail **Inbox** combines Messages list + Activity/Notifications banner at top. New Message opens modal sheet of creators. | **Confirmed Core / Web Layout `BLOCKED`** |
| 10 | **Notifications** | Web notification categories, click-through targets (video/comment/profile/live), mark-read controls: `BLOCKED` | Authenticated user | `TikNpRoute.Notifications` -> `NotificationsScreen` | Entered via `InboxScreen` banner or `MoreMenuBottomSheet` (no direct top-level rail/bar shortcut). Click currently opens creator profile only (`BLOCKED` on video/comment deep-linking). | **Confirmed Core / Routing `BLOCKED`** |
| 11 | **Profile (Self)** | Web tabs, edit profile modal, avatar upload, analytics link, logout button: `BLOCKED` | Authenticated user (guest prompt if unauthenticated) | `TikNpRoute.Profile` -> `ProfileScreen` | Bottom bar / NavigationRail **Profile**. Header icons: Share, Wallet, Studio, Settings. Tabs: Drafts, Videos, Saved, Liked. | **Confirmed Core / Avatar Upload & Web Tabs `BLOCKED`** |
| 12 | **Other User Profile** | Web public profile route (`/@username` or `/user/:id`), follow/block/message/report buttons: `BLOCKED` | Public read; follow/block/DM require auth | `TikNpRoute.UserProfile(creatorId)` -> `UserProfileScreen` | Reached from Feed, Discover, Notifications, Profile connections. | **Confirmed Core / Web Parity `BLOCKED`** |
| 13 | **Wallet & Coin Recharge** | Web wallet page, Khalti/eSewa checkout modal, ledger filters, payout/withdrawal form: `BLOCKED` | Authenticated user | `TikNpRoute.Wallet` -> `WalletScreen`, `TikNpRoute.CoinRecharge` -> `CoinRechargeScreen` | Reached from `ProfileScreen` wallet icon or `MoreMenuBottomSheet`. | **Confirmed Core / Web Parity `BLOCKED`** |
| 14 | **Gifts Catalog** | Web Gifts page/modal, gift history, send-gift sheet: `BLOCKED` | Catalog read vs gift history/send (`BLOCKED`) | `TikNpRoute.GiftCatalog` -> `GiftCatalogScreen` | Reached from `WalletScreen` or `MoreMenuBottomSheet`. | **Confirmed Core / Web Parity `BLOCKED`** |
| 15 | **Creator Studio & Earnings** | Web Studio routes (video analytics, payouts, monetization eligibility, scheduled streams): `BLOCKED` | Authenticated creator | `TikNpRoute.Studio` -> `CreatorStudioScreen`, `TikNpRoute.Earnings` -> `EarningsScreen` | Reached from `ProfileScreen` / `WalletScreen` / `MoreMenuBottomSheet`. | **BLOCKED on Web Studio** |
| 16 | **Settings & Privacy** | Web Settings tabs (account, security, privacy, notifications, theme, blocked users, delete account): `BLOCKED` | Authenticated user (theme local) | `TikNpRoute.Settings` -> `SettingsScreen` | Reached from `ProfileScreen` gear or `MoreMenuBottomSheet`. Also hosts Auth & Backend Center links. | **Confirmed Core / Web Sections `BLOCKED`** |
| 17 | **Auth (Login / Register)** | Web login/register/forgot-password/Google OAuth modals or routes: `BLOCKED` | Public | `TikNpRoute.Auth` -> `AuthScreen` | Reached from `SettingsScreen`, `MoreMenuBottomSheet`, `GoLivePreviewScreen`, `WalletScreen`, `CoinRechargeScreen`. | **Confirmed Core / OAuth & Reset `BLOCKED`** |
| 18 | **Detail Pages (Video / Hashtag / Sound)** | Web `/video/:id`, `/tag/:tag`, `/music/:id` pages: `BLOCKED` | Public read (`BLOCKED`) | `VideoDetail`, `HashtagDetail` exist; **Sound/Music Detail route is absent** | `DiscoverScreen` shows Trending Sounds but tapping a sound does not open a dedicated Sound Detail page. | **Sound Detail Missing / Web Routes `BLOCKED`** |
| 19 | **Admin Portal (`apps/admin`)** | Web back-office moderation, user management, payouts, reports queue: `BLOCKED` | Admin role only | Omitted from consumer Android app (`README.md:25`) | Not in `TikNpRoutes.kt`. Confirm whether any admin/moderator actions exist inside `apps/user` (`BLOCKED`). | **BLOCKED (Scope Confirmation Needed)** |

---

## 4. Role & Authentication Inspection (`BLOCKED` Details)

| Role | Confirmed Capabilities | Unverified / `BLOCKED` Web Rules |
|---|---|---|
| **Guest (Unauthenticated)** | Browse `For You` feed, `Discover`, `HashtagDetail`, `VideoDetail`, `LiveDiscovery`; prompted to sign in for `Create Short` upload, `Go LIVE`, `Wallet/Recharge/Gifts`, and server profile/DM sync. | Exact Web gating on `Following` tab, viewing `LiveRoom` / `LIVE` chat, viewing full `UserProfile`, and whether tapping `+` as Guest opens the Create menu first or redirects immediately to Auth. |
| **Regular Authenticated User** | Feed interactions (like, comment, save, share, follow, block, report), DMs, Notifications, Wallet recharge, Gift sending, Profile editing, Settings. | Whether Web distinguishes `User` vs `Creator` onboarding/monetization status before unlocking `Go LIVE`, `Creator Studio`, or `Earnings`. |
| **Creator** | `Create Short`, `Go LIVE`, multi-guest stage management, `Creator Studio`, `Earnings`. | Exact Web creator verification / monetization eligibility gates, draft sync (server vs `localStorage`), and cover-frame selection API. |
| **Administrator / Moderator** | `README.md` notes a separate `apps/admin` portal existed in the monorepo. | Whether `apps/user` exposes any inline moderator/admin controls (e.g., stream takedown, comment pin/delete, user ban) based on JWT roles. |

---

## 5. Stage 1 Findings & Remaining Gaps

1. **Primary Blocker**: The TikNP Web (`apps/user`, `apps/admin`) and NestJS (`backend/`) repositories are **not present in this workspace**, so exact web router paths, sidebar item order, button-level flows, modal structures, and role checks remain **`BLOCKED`** until inspected or supplied.
2. **Confirmed Navigation Parity Defects Already Identified**:
   - Bottom navigation / rail `+` currently navigates straight to `CreateScreen` instead of presenting the **Create Menu (`Create Short` + `Go LIVE`)**.
   - `Discover` and `Explore` are collapsed into one `DiscoverScreen`, while `Notifications` has no direct top-level entry outside `InboxScreen` and `MoreMenuBottomSheet`.
   - `Sound / Audio` detail page, explicit `Create Short` cover selector & upload confirmation step, and notification deep-links (opening the target video/comment/LIVE room rather than only creator profile) need verification against the web app.

---

## 6. Stage 2 — Android Navigation Comparison & Missing Destinations

**Stage 2 Status:** Complete (Code-verified across `TikNpRoutes.kt`, `MainActivity.kt`, and all 9 screen files under `ui/screens/`).

### 6.1 Current Android Navigation Inventory (`TikNpRoutes.kt` & `MainActivity.kt`)
- **Adaptive Top-Level Shell (`MainActivity.kt:160-308`)**:
  - Phone (`Compact` / `Medium`): 5-item `NavigationBar` (`Home`, `Discover`, `+` (`TikNpRoute.Create`), `Inbox`, `Profile`).
  - Tablet/Foldable (`Expanded`): 5-item `NavigationRail` with the same 5 routes (`Home`, `Discover`, `Create`, `Inbox`, `Profile`).
  - Top-level `navigateTopLevel()` uses `popUpTo(startDestination) { saveState = true }`, `launchSingleTop = true`, `restoreState = true`.
- **Secondary Drawer/Sheet (`TikNpSheets.kt:423-539` — `MoreMenuBottomSheet`)**:
  - Opened from `FeedScreen` top-right hamburger button (`feed_more_button`), providing access to Theme switcher, `LIVE Discovery`, `Go LIVE Studio`, `Backend & MediaMTX Ports`, `Activity & Notifications`, `Coin Wallet`, `Gift Catalog`, `Creator Earnings`, `Creator Studio`, `Settings & Privacy`, and `Account & Sign In`.
- **All 21 `@Serializable` Routes Currently Registered (`TikNpRoutes.kt:5-68`)**:
  - Top-level tabs (5): `Home`, `Discover`, `Create`, `Inbox`, `Profile`
  - LIVE (3): `LiveDiscovery`, `LiveRoom(sessionId)`, `GoLivePreview`
  - Social / Discovery Details (4): `UserProfile(creatorId)`, `HashtagDetail(tag)`, `VideoDetail(postId)`, `Notifications`
  - Messaging (1): `ChatThread(conversationId)`
  - Monetization & Creator Tools (5): `Wallet`, `CoinRecharge`, `GiftCatalog`, `Earnings`, `Studio`
  - Account & Infra (3): `Settings`, `Auth`, `BackendCenter`

### 6.2 Concrete Gaps, Missing Destinations & Backstack Defects Identified

| Priority | Category | Current Android Behavior (File & Line) | Required Parity / Missing Destination | Stage to Fix |
|---|---|---|---|---|
| **P0** | **Central `+` Create Menu Missing** | `MainActivity.kt:179-183, 246-267` navigates directly to `TikNpRoute.Create` (`CreateScreen`), bypassing any Create Menu. `GoLivePreview` is buried inside `CreateScreen` Step 0, `DiscoverScreen`, `LiveDiscoveryScreen`, and `MoreMenuBottomSheet`. | Tapping central `+` MUST open a dedicated **Create Menu** (`CreateMenuBottomSheet` on compact / clean modal sheet across form factors) with two primary actions: **Create Short** ("Record or upload a video" -> `TikNpRoute.Create` / `CreateShort`) and **Go LIVE** ("Start a live broadcast" -> `TikNpRoute.GoLivePreview`), without adding an orphan `Create` backstack state when `Go LIVE` is chosen. | **Stage 3** |
| **P0** | **Create Short Multi-Step Backstack & Preview/Confirmation Parity** | `CreateScreen.kt:126` switches steps via `var currentStep by remember { mutableIntStateOf(0) }` with NO `BackHandler` (pressing system Back on Step 1/2 exits Create Short unexpectedly). Publishing skips an explicit **Preview + Publishing Confirmation** state (`onComplete` jumps straight to `Home`). | Add `BackHandler(enabled = currentStep > 0)` to step backward (`2 -> 1 -> 0`); separate **Preview & Cover** cleanly; show an explicit **Publishing Confirmation** state (`View in Feed` / `Done`) after presigned upload + transcode sync; allow explicit guest sign-in CTA before upload. | **Stage 3 & 4** |
| **P1** | **Missing Destination: Sound / Music Detail (`SoundDetail`)** | `FeedScreen.kt` shows the scrolling sound label and `DiscoverScreen.kt` renders `Trending Sounds` cards, but neither navigates to a Sound page (no `TikNpRoute.SoundDetail(soundId)` exists). | Add `TikNpRoute.SoundDetail(soundId)` -> `SoundDetailScreen` showing sound metadata, matching videos grid, and **"Use this sound"** CTA passing `soundId` into `TikNpRoute.Create(initialSoundId)` / `CreateShort`. | **Stage 3** |
| **P1** | **Explore vs. Discover & Top-Level Shortcut Parity** | `DiscoverScreen` combines search + Explore sections; `Expanded` `NavigationRail` only shows 5 items, hiding `LIVE`, `Notifications`, `Wallet`, `Gifts`, and `Settings` inside `MoreMenuBottomSheet` (which is only reachable from `FeedScreen`). | Add `FeedScreen` / `DiscoverScreen` / `ProfileScreen` consistent shortcuts, expose `LIVE`, `Notifications`, `Wallet`, `Gifts`, and `Settings` cleanly in the `Expanded` `NavigationRail` (or rail footer/menu) + top-level `Notifications` badge shortcut from `Inbox` and `Home` More menu, and split `Explore` categories cleanly inside `DiscoverScreen`. | **Stage 3 & 5** |
| **P1** | **Notification Deep-Link Routing** | `InboxScreens.kt:559-562` routes every notification tap solely to `onOpenCreatorProfile(item.actorId)` regardless of whether it is a `LIKES`, `COMMENTS`, `LIVE`, `MENTIONS`, or `FOLLOWERS` notification. | Extend `NotificationItem` & `NotificationDto` with optional `targetPostId` / `targetLiveSessionId` so tapping routes to `VideoDetail`, `LiveRoom`, or `UserProfile` appropriately (`BLOCKED` on backend payload fields, safe fallback to `UserProfile`). | **Stage 3 & 4** |
| **P1** | **Guest-to-Auth Return Flow & Sign-Out Backstack** | `SettingsScreen` (`ProfileAndSettingsScreens.kt:768-770`) calls `signOut(); onOpenAuth()` leaving prior authenticated routes underneath `Auth`. `InboxScreen`, `CreateScreen`, and `UserProfileScreen` (when guest taps Follow/DM) do not route to `TikNpRoute.Auth`. | Pop backstack properly on Sign Out -> `Auth`, and pass `onOpenAuth` consistently into `CreateScreen`, `InboxScreen`, `LiveRoomScreen`, and `UserProfileScreen` guest prompts. | **Stage 3 & 4** |
| **P2** | **Creator Studio & Earnings Backend Endpoints Missing** | `CreatorStudioScreen` displays hardcoded `7D Views = "20.4K"` (`ProfileAndSettingsScreens.kt:544`) and static chart bars (`1200..5200`); `EarningsScreen` displays static policy text with zero backend API call. | Wire `CreatorStudioScreen` (`GET /studio/analytics` `BLOCKED`) and `EarningsScreen` (`GET /wallet/earnings` / payout policy `BLOCKED`) to real backend data or clearly show real computed user stats + sync state rather than hardcoded `"20.4K"`. | **Stage 4** |
| **P2** | **Unverified Web-Only Scope (`BLOCKED`)** | `apps/user` Account Security (Change Password / Forgot Password / Delete Account), Payout Withdrawal form, and `apps/admin` moderation screens are absent on Android and unverified on Web. | Keep flagged `BLOCKED` until Web/Backend contracts are supplied; do not invent unrequested admin screens. | **`BLOCKED`** |

---

## 7. Stage 3 — Navigation & Create Menu Parity (Completed)

**Stage 3 Status:** Complete (`compile_applet` build passed).

### 7.1 Implemented Changes
1. **Central `+` Create Menu (`TikNpSheets.kt`, `MainActivity.kt`)**:
   - Added `CreateMenuBottomSheet` triggered by both bottom `NavigationBar` (`bottom_nav_create`) and `Expanded` `NavigationRail` (`rail_create`).
   - Exposes **Create Short** (`"Record or upload a video"` -> `TikNpRoute.Create()`) and **Go LIVE** (`"Start a live broadcast"` -> `TikNpRoute.GoLivePreview`), plus a guest Sign-In card (`create_menu_auth_button`).
2. **Sound Detail Destination (`TikNpRoutes.kt`, `FeedScreen.kt`, `DiscoverScreen.kt`, `MainActivity.kt`)**:
   - Added `@Serializable data class SoundDetail(val soundId: String)` and `SoundDetailScreen` with track metadata, matching video grid, and `"Use This Sound"` CTA passing `initialSoundId` into `TikNpRoute.Create(initialSoundId)`.
   - Wired Feed bottom-left sound pill and Discover Trending Sounds cards to open `SoundDetail`.
3. **Create Short Step Backstack, Guest Sign-In & Confirmation (`CreateScreen.kt`)**:
   - Added `BackHandler` to step backward (`2 -> 1 -> 0`), a header Back button + `"Step X/3"` badge, `initialSoundId` pre-selection, a guest Sign-In prompt card, and an explicit `"Short Published to TikNP!"` confirmation dialog (`"View in Feed"` / `"Create Another"`).
4. **Expanded Sidebar, Auth Return & Notification Routing (`MainActivity.kt`, `InboxScreens.kt`, `ProfileAndSettingsScreens.kt`, `LiveScreens.kt`)**:
   - Added `LIVE`, `Alerts` (Notifications + badge), `Wallet`, `Gifts`, and `Settings` items inside a vertically scrollable `Expanded` `NavigationRail`.
   - Wired `onOpenAuth` consistently into `CreateScreen`, `InboxScreen`, `ProfileScreen`, `UserProfileScreen`, and `LiveRoomScreen` error banners, and updated `SettingsScreen` sign-out backstack handling.
   - Updated `NotificationsScreen` taps to route `LIVE` notifications to matching active `LiveRoom` and `LIKES`/`COMMENTS`/`MENTIONS` notifications to matching `VideoDetail` (falling back safely to `UserProfile`).

---

## 8. Stage 4 — Backend Connection Parity (Completed)

**Stage 4 Status:** Complete (`compile_applet` build succeeded).

### 8.1 Implemented Backend & Sync Wiring
1. **Contract & Socket Extensions (`TikNpBackendContract.kt`, `BackendModels.kt`, `TikNpSocketManager.kt`, `TikNpApiClient.kt`)**:
   - Added explicit `BackendContractStatus.BLOCKED` flags for unverified endpoints (`giftHistory`, `walletEarnings`, `studioAnalytics`, `videoSearch`, `videoDelete`, `commentLike`) alongside typed Retrofit/DTO bindings (`/api/v1/users/me/analytics`, `/api/v1/feed?q=`, `DELETE /api/v1/videos/{videoId}`, `POST /api/v1/comments/{commentId}/like`, `/api/v1/wallet/gifts/history`, `/api/v1/wallet/earnings`).
   - Added `targetPostId` and `targetLiveSessionId` parsing on both REST `NotificationDto` and Socket.IO `NotificationReceived` events.
2. **Cross-Platform Creator & Cache Sync (`TikNpRepository.kt`, `TikNpViewModel.kt`)**:
   - Updated `TikNpRepository.creators` to synthesize valid `CreatorProfile` entries from synced remote posts so web-published creators open cleanly instead of `"Creator not found"`.
   - Enabled public feed (`syncRemoteFeed()`) and active LIVE list (`refreshLiveSessions()`) sync even for guest viewers, plus `fetchRemoteVideoDetail`, `syncPostComments`, `loadCreatorProfile`, `toggleLikeComment` (with rollback), remote `deletePost`, `syncEarningsAndGiftHistory`, `refreshCreatorAnalytics`, and `notificationTargets`.
3. **UI Workflow Sync (`FeedScreen.kt`, `TikNpSheets.kt`, `DiscoverScreen.kt`, `ProfileAndSettingsScreens.kt`, `WalletScreens.kt`, `InboxScreens.kt`, `MainActivity.kt`)**:
   - Wired `FeedScreen` (`For You` / `Following`), `CommentsBottomSheet`, `DiscoverScreen` (debounced `?q=` search + LIVE refresh), `VideoDetailScreen`, and `UserProfileScreen` to fetch remote NestJS state on entry.
   - Replaced hardcoded `CreatorStudioScreen` `"20.4K"` / static bar chart with live `creatorAnalyticsState` and computed post metrics; wired `GiftCatalogScreen` and `EarningsScreen` to backend gift history/earnings summary; updated `NotificationsScreen` to prioritize explicit `targetLiveSessionId` / `targetPostId` deep links.

---

## 9. Stage 5 — Visual Redesign (Completed)

**Stage 5 Status:** Complete (`compile_applet` build succeeded).

### 9.1 Implemented Native Android Material 3 Redesign
1. **System Bars, Motion & Navigation Chrome (`MainActivity.kt`, `TikNpCommonComponents.kt`)**:
   - Synchronized Android status-bar and navigation-bar light/dark icon polarity dynamically with active theme (`Midnight Obsidian`, `Blush Daylight`, `Golden Rose`) and full-bleed dark video surfaces (`Home`, `Create`) via `WindowCompat.getInsetsController`.
   - Added smooth native screen transitions (`fadeIn` + subtle `scaleIn`, under 240ms) in `NavHost`, compact `NP` emblem header on `NavigationRail`, subtle hairline divider and active pill indicator on `NavigationBar`, and upgraded `TikNpWordmark` multi-stop gradient emblem.
2. **Atmospheric Aurora Surfaces & Adaptive Tablet/Foldable Layouts (`TikNpDesignComponents.kt`, `DiscoverScreen.kt`, `ProfileAndSettingsScreens.kt`, `WalletScreens.kt`, `InboxScreens.kt`, `CreateScreen.kt`, `LiveScreens.kt`, `BackendCenterScreen.kt`)**:
   - Added `TikNpAuroraBackdrop` (custom `drawBehind` radial aurora glow canvas) and `TikNpResponsiveContainer` across content screens (`Discover & Explore`, `HashtagDetail`, `SoundDetail`, `Profile`, `UserProfile`, `CreatorStudio`, `Settings`, `Wallet`, `CoinRecharge`, `GiftCatalog`, `Earnings`, `Inbox`, `ChatThread`, `Notifications`, `Create`, `LiveDiscovery`, `BackendCenter`) so tablets and foldables render cleanly centered without awkward full-width stretching.
   - Upgraded `DiscoverScreen` video grid to adapt dynamically via `BoxWithConstraints` (2 columns on phones, 3 columns on medium/expanded screens).
3. **Screen & Micro-Interaction Polish (`FeedScreen.kt`, `TikNpSheets.kt`, `ProfileAndSettingsScreens.kt`, `WalletScreens.kt`)**:
   - Upgraded `FeedScreen` tab indicator with gradient underline, frosted sound pill border, and spring-animated `48.dp` touch targets on the right action rail.
   - Added spring press scaling and gradient accent borders to `CreateMenuOptionCard`, overlapping hero avatar framing on `ProfileScreen`, segmented Sign In / Create Account switcher on `AuthScreen`, and a payout threshold progress bar on `EarningsScreen`.

---

## 10. Next Gate (Awaiting User Approval)

Stage 5 is complete and verified via `compile_applet`. Reply **continue** (or **next**) to approve proceeding to **Stage 6 (`Perform cross-platform testing`)**.



