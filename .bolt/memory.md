# Project memory

## Product intent & audience

- Short-video / live-streaming app (Vite + React) with gift economy: viewers send gifts (coin-priced), creators receive coins; viewer vs creator roles are distinct.
- Gift catalog spans Nepali-cultural items (Chiya, Momo, Sel Roti, Laphing, Gundruk, Choila, Bara, Khukuri, Marigold/Laligurans) plus romantic/crystal gifts (Rose, Love Heart) — priced 1 to 5,000 coins.
- Pages include: home short feed, live page (viewer + creator), packages/gift store, profile, coin history.

## Brand personality & voice

- Festive, premium, culturally rooted in Nepal; gift animations escalate in richness with coin price (quality/status signaling).
- Casual, action-oriented product tone.

## Visual design & UX direction

- Gifts rendered as bespoke 3D scenes (`src/engine/Gift3DModels.ts`) with stage profiles/animation specs in `GiftAnimationStage.tsx` / `GiftAnimationEngine.ts`; each gift has matching scene + aura + particle design.
- Gift animation stage is responsive (`h-[34dvh] sm:h-72 md:h-80`).
- TikTok-style short-feed UX referenced as the standard: icon rails and sound-position upgrades pending; profile icon on home short feed needs a design upgrade for all devices.

## Decisions, constraints & rationale

- Animation on-screen duration is now fully driven by gift coin price (no hard-coded per-gift times): 1–5 coins ≈ 3.2s, 50–500 ≈ 4.3–5.8s, 1,000–5,000 ≈ 6.6–7.6s; applied across gifts, packages, and festival gifts.
- Viewer/creator split: gifts are sent on live by viewers only; creators get coin history + coin counting, no gifting UI (feature removal requested/in progress).
- Desktop gift-overlay overflow fixed: celebration overlay was portaled to `document.body` and viewport-centered; it now mirrors the live page's desktop layout so animations center over the video column (mobile/tablet behavior unchanged). Resolved via overlay layout wrappers near LiveScreens' inner card close.
- Dev server runs on port 5174 (5173 often occupied).
- Verification convention: `npx tsc --noEmit` after each pass; latest passes clean.

## Open questions & assumptions

- Icon-set audit for live/short feed (compare against TikTok's expected icons) is requested but not yet done.
- Page-by-page color/typography theme upgrade (cohesive palette derived from gift/video colors) is requested but not started.
- Package/gift animation styling should be combined to match gift design language — details not yet implemented.
- Exact scope of "viewer basic gifts" additions to the live page not yet defined.