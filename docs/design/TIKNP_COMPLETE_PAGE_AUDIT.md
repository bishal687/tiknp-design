# TikNP — Complete Platform & Business Rules Page Audit

## 1. Summary of 20% Rule Investigation
**Investigation Outcome**: `UNRESOLVED — PRODUCT DECISION REQUIRED`

An exhaustive search across all frontend (`src/**`), backend (`server.ts`), and technical documentation (`docs/**`, `README.md`) was performed for `20%`, `0.2`, `10%`, `30%`, `70%`, `commission`, `fee`, `tax`, `payout`, and `withdrawal`.

| Finding in Repo | Location | Nature | Decision Status |
| :--- | :--- | :--- | :--- |
| **`+20% Bonus` badge** | `src/data/seedData.ts` (`Annapurna Pack`, `5000 + 1000 bonus`) | Marketing coin bonus | Not a fee or commission |
| **`<20%` Battery Threshold** | `src/index.css`, `docs/frontend/TIKNP_DESIGN_SYSTEM.md` | Device power-saving trigger | Hardware telemetry only |
| **`0.20%` Speaker Share** | `src/i18n/nepalLanguages.ts` | Chepang demographic stat | Demographic metadata only |
| **10% Coin Purchase Platform Fee** | `CoinRechargeScreen` / `TikNpContext.tsx` | Approved coin purchase fee (`NPR 1,000` -> `10% fee NPR 100` -> `NPR 900 coin value`) | **APPROVED & ACTIVE** |
| **70% Creator / 30% Platform Gift Split** | `src/engine/tiknpAlgorithms.ts` (`PK_RULES.CREATOR_SHARE_RATIO = 0.7`), `docs/backend/*.md` | Implemented gift split (`>1 coin` gifts credit 70% to creator, 30% platform; `1 coin` credits 1) | Existing backend/engine rule (`70/30`), NOT 20% |
| **NPR Conversion Estimate (`0.9`)** | `WalletScreens.tsx` (`creatorEarnedCoins * 0.9`), `server.ts` L1251 | Approximate NPR valuation helper | Existing display factor |
| **Any 20% Fee, Tax, or Payout Commission** | *Not present anywhere in repo* | Undefined in all source & docs | **`UNRESOLVED — PRODUCT DECISION REQUIRED` (NOT ACTIVE / NOT DEDUCTED)** |

**Strict Safeguard**: No unapproved 20% deduction, payout fee, or tax rate has been invented or activated. `EarningsScreen` and `WalletScreen` transparently disclose this investigation status cleanly without blocking or deducting an unapproved 20%.

---

## 2. Approved Business Rules Matrix
| Rule Area | Exact Rule | Boundary Behavior |
| :--- | :--- | :--- |
| **Coin Purchase Fee** | **10% platform fee** on gross purchase (`fee = gross * 0.10`, `remainingValue = gross * 0.90`). Provider fee & tax displayed separately without inventing rates. | `NPR 1,000` -> `NPR 100` fee / `NPR 900` remaining coin value; `0` or negative rejected. |
| **Short Feed Gift Catalog** | Default unlocked tier: **1–99 coins**. Recipient with **`> 100,000` followers (`>= 100,001`)** unlocks extended Short Feed gifts up to **500 coins**. Gifts `> 500` coins remain LIVE-only. | `100,000` followers -> max `99` coins; `100,001` followers -> max `500` coins; `501+` never allowed on Short Feed. |
| **LIVE Gift Catalog** | All enabled gifts (`>= 1` coin, including `> 500` luxury gifts) are unlocked in LIVE rooms without the 500-coin Short Feed cap. | `520`, `1,000`, `1,314`, `2,500`, `5,000` coin gifts enabled in LIVE. |
| **LIVE Broadcast Eligibility** | Strictly **`> 1,000` followers (`>= 1,001`)** plus active standing. | `999` ineligible, `1,000` ineligible, `1,001` eligible. Checked in `GoLivePreviewScreen` & Studio/Profile. |
| **Creator Follower Milestones** | 5 visual tiers distinct from Verified badge: `0–999` New Creator, `1,000–9,999` Rising Creator, `10,000–49,999` Rising Star, `50,000–100,000` Elite Creator, `100,001+` Icon Creator. | `999` = New, `1,000` = Rising, `10,000` = Rising Star, `50,000` = Elite, `100,000` = Elite, `100,001` = Icon. |

---

## 3. Complete 29-Route Audit Table
| # | Route | Screen / Purpose | Visual & Structural Audit Upgrade | Business Rules & AI Applied |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `Splash` | Brand Splash Gate | Liquid Glass 3D emblem + kinetic glow | Theme & system preference sync |
| 2 | `Auth` | Sign In / Sign Up / Guest | Dark/Light Liquid Glass form card, crisp contrast | Account status & guest mode clarity |
| 3 | `Onboarding` | 3-Step Interest & Language Wizard | Frosted Glass step cards, responsive grid | Language & feed personalization |
| 4 | `Home` | Short Video Feed (`FeedScreen`) | Edge-to-edge full viewport, `.lg-floating` action dock, double-tap heart | Contextual AI remix action; Short Feed `1–99` / `<=500` (`>100k`) gift enforcement |
| 5 | `Discover` | Discover Masonry Grid (`DiscoverScreen`) | Fixed top Frosted Glass search bar, filter bar, 2–3 col glass video grid | Voice transcription + grounded Nepal topics widget + AI Concept link |
| 6 | `Create` | Short Camera & Editor (`CreateScreen`) | Dark Liquid Glass camera & timeline editor | Seamless `AiStudio` draft handoff (`aiDraft` <-> `prefillPostId`) |
| 7 | `AiStudio` | Unified AI Studio (`AiStudioScreen`) | Liquid Glass modular tabs + clear Live vs Preview-Pending badges | 3 Live Gemini workflows + honest preview labeling for unimplemented endpoints |
| 8 | `Inbox` | Messages & Activity Hub | Frosted Glass conversation rows & tabs | Unread badges & quick creator navigation |
| 9 | `Profile` | Current User Profile (`ProfileScreen`) | Liquid Glass 3D hero card, stepped stats plinth | `MilestoneProgressCard` + `LiveEligibilityNotice` (`>1,000`) distinct from Verified |
| 10 | `LiveDiscovery` | LIVE Directory (`LiveDiscoveryScreen`) | Crystal & Liquid Glass live stream cards | Real-time viewer / PK indicators & Go LIVE link |
| 11 | `LiveFeed` | Vertical LIVE Stream Swipe Feed | Virtual Glass Arena floating controls & chat | Full LIVE gift catalog unlocked (no 500-coin Short Feed cap) |
| 12 | `LiveRoom` | Multi-Guest / PK LIVE Stage | Glass Arena 2/4/6/9/16 grid, frosted battle bar, Crystal Gift button | Live AI Assistant + LIVE-to-Short trigger + full LIVE gift tiers |
| 13 | `GoLivePreview` | Broadcast Launch Studio | Dark Liquid Glass preview stage + companion checklist | Strict `> 1,000` followers gate (`LiveEligibilityNotice`) + Pre-LIVE AI Assistant |
| 14 | `Notifications` | Activity Notifications | Frosted Glass filter chips & list | Category filtering & mark-all-read |
| 15 | `ChatThread` | Direct Message Thread | Glass message bubbles & composer | Online status & mute controls |
| 16 | `Wallet` | Coin Balance & Ledger (`WalletScreen`) | Crystal Glass `CoinBalanceCard`, ledger cards | `PolicyDisclosure` summarizing coin fee & payout policies |
| 17 | `CoinRecharge` | Coin Top-Up (`CoinRechargeScreen`) | Crystal Glass pack grid + gateway selectors | Expandable 10% `FeeBreakdownCard` + `PaymentConfirmationSheet` + `TransactionStatusCard` receipt |
| 18 | `GiftCatalog` | 3D Gift Showcase & Scheduler | Crystal Glass rarity cards & Short Feed / LIVE filter indicator | Clear Short Feed (`1–99` / `<=500` @ `>100k`) vs LIVE (`500+`) tier labeling |
| 19 | `AutonomousGifts` | Date/Festival Gift Scheduler | Frosted Glass rule wizard & guardrails | `UsageLimitCard` & guardrail disclosures |
| 20 | `Earnings` | Creator Earnings & Payouts | Crystal Glass earnings summary & payout methods | `EarningsBreakdown`, `WithdrawalBreakdown` (`2,000` coin min), `70/30` vs unresolved `20%` notice |
| 21 | `Studio` | Creator Studio & Analytics | Liquid Glass KPI plinths & D3 charts | `MilestoneProgressCard`, `LiveEligibilityNotice`, contextual AI Strategy link |
| 22 | `Settings` | Preferences, Theme & Privacy | Frosted Glass grouped settings; clean EN/NE language selector | Dark / Light / System / Pink / Nepali Festive parity |
| 23 | `UserProfile` | Public Creator Profile | 3D Liquid Glass hero card (`CreatorCard`) | Milestone badge & follower tier shown alongside Verified status; Short Feed gift tier preview |
| 24 | `HashtagDetail` | Hashtag Feed Grid | Frosted Glass header & video cards | Quick Create with tag |
| 25 | `SoundDetail` | Sound Detail & Reel Grid | Frosted Glass sound banner | Use sound in Create Editor |
| 26 | `VideoDetail` | Single Video Player + Comments | Dark Liquid Glass player + Frosted comments | Short Feed gift modal respecting recipient follower tier (`>100k`) |
| 27 | `PlaylistDetail` | Series / Playlist Viewer | Liquid Glass ordered episode cards | Sequential episode playback |
| 28 | `DigitalWellbeing` | Screen Time & Rest Controls | Frosted Glass limit cards | `UsageLimitCard` daily timer enforcement |
| 29 | `CreatorSafety` / `ContentAppeals` / `CreatorMemberships` / `CreatorMarketplace` / `BackendCenter` | Safety, Appeals, Economy & Diagnostics | Frosted & Crystal Glass panels | Transparent status cards; zero clutter on Feed/Discover |
