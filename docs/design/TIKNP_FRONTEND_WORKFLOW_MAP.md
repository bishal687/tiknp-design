# TikNP — Frontend Workflow & User Journey Map

## 1. Short Video Watch & Gift Flow
1. User watches full-bleed reel on `Home` (`FeedScreen`) with Floating Glass edge controls.
2. User taps **Gift** -> opens Frosted Glass `SendCoinsBottomSheet` in `short_feed` mode.
3. System evaluates `getShortFeedGiftEligibility(recipientFollowersCount)`:
   - Always unlocks `1–99` coin gifts.
   - If recipient has `> 100,000` followers (`>= 100,001`), unlocks `100–500` coin gifts.
   - Gifts `> 500` coins remain locked and badge as `LIVE Exclusive`.
4. User selects gift -> sends -> `GiftCelebrationOverlay` plays Three.js 3D gift animation with non-blurred floating banner over WebGL.
5. Wallet ledger updates atomically (`sendGift`).

## 2. Create -> AI Studio -> Publish Flow
1. User taps center 3D `+` button in Floating Liquid Glass dock -> chooses **Short Video** (`Create`) or **AI Studio** (`AiStudio`).
2. In `CreateScreen`, user captures/uploads clip or picks a template, and can tap **AI Studio** to analyze frames via `POST /api/ai/analyze-video`.
3. In `AiStudioScreen`, user reviews scene cuts, designs, or bilingual captions (`EN / नेपाली / Roman`) and taps **Open in Timeline Editor**, pre-populating `CreateScreen` (`aiDraft`) without losing track/filter/caption choices.
4. User publishes directly to feed or saves as Draft.

## 3. Coin Purchase & 10% Platform Fee Transparency Flow
1. User opens `Wallet` -> taps **Recharge** (`CoinRecharge`).
2. Selects Crystal Glass coin package (e.g., `NPR 1,000` custom or package tier) and Khalti / eSewa.
3. **Pre-Payment Breakdown (`FeeBreakdownCard`)**: Expandable card computes `computeCoinPurchaseBreakdown(priceNpr)`:
   - Gross Payment (`NPR X`)
   - 10% Platform Service Fee (`NPR X * 0.10`)
   - Remaining Coin Value (`NPR X * 0.90`)
   - Separated disclosure lines for Payment Gateway fee & applicable Tax (not estimated/invented).
4. `PaymentConfirmationSheet` confirms package, provider, and exact 10% fee split.
5. On completion, `TransactionStatusCard` displays an itemized post-purchase receipt (`Tx ID`, gross amount, 10% fee, coin credit, status).

## 4. LIVE Access Gate -> Virtual Glass Arena -> AI Clipper Flow
1. User taps **Go LIVE** (`GoLivePreview`).
2. `getLiveAccessEligibility(myFollowersCount, accountStatus)` enforces **`> 1,000` followers (`>= 1001`)**.
   - If `<= 1,000` followers: `LiveEligibilityNotice` blocks launch with current follower count (`X / 1,001 needed`) and explanation.
   - If `>= 1,001` followers: Host configures camera, mic, Multi-Guest grid (`2/4/6/9/16`), PK mode, or AI Setup Assistant (`POST /api/ai/live-assistant`).
3. Broadcast runs in `LiveRoomScreen` (Virtual Glass Arena): all enabled LIVE gifts (including `500+` VIP gifts) are available.
4. Post-session or mid-stream, host opens **AI LIVE-to-Short** (`AiStudio` `live-to-short` tab) via `POST /api/ai/live-to-short` to turn marked highlights into Short Feed drafts.
