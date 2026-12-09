# Project memory

## Product intent & audience

- Short-video / live-streaming app (Vite + React) with gift economy: viewers send gifts (coin-priced), creators receive coins; viewer vs creator roles are distinct.
- Gift catalog spans Nepali-cultural items (Chiya, Momo, Sel Roti, Laphing, Gundruk, Choila, Bara, Khukuri, Marigold/Laligurans) plus romantic/crystal gifts (Rose, Love Heart) — priced 1 to 5,000 coins.
- Pages include: home short feed, live page (viewer + creator), packages/gift store, profile, coin history.

## Brand personality & voice

- Festive, premium, culturally rooted in Nepal; gift animations escalate in richness with coin price (quality/status signaling).
- Casual, action-oriented product tone.

## Visual design & UX direction

- TikTok is the explicit UX reference standard across feed and live pages; icon rails should mirror its minimal, essential-icon layout.
- Gifts rendered as bespoke 3D scenes (`src/engine/Gift3DModels.ts`) with stage profiles/animation specs in `GiftAnimationStage.tsx` / `GiftAnimationEngine.ts`; each gift has matching scene + aura + particle design.
- Gift animation stage is responsive (`h-[34dvh] sm:h-72 md:h-80`).
- Home feed layout (implemented): mute/unmute and 1x speed controls moved to top-left under the For You/Following switcher (previously overlapped the right action rail); video extends edge-to-bottom behind the bottom nav with no gap; red/cyan progress bar pinned flush on top of the nav dock.
- Live rail (implemented): quick-gift shortcut buttons (kiss, dhaka) removed; rail = sound, top senders, gift, heart, share, report. Short-feed rail = profile with follow, like, comment, save, gift, share, more, spinning sound disc (TikTok-standard bottom-of-rail position).
- Theme: token-based theming foundation (two themes, surface hierarchy, font stacks) with brightened secondary-text contrast and a global type rhythm (display font, tighter heading line-height, 150% body). Page-by-page palette/typography pass remains partially pending.

## Decisions, constraints & rationale

- Animation on-screen duration is fully driven by gift coin price: 1–5 coins ≈ 3.2s, 50–500 ≈ 4.3–5.8s, 1,000–5,000 ≈ 6.6–7.6s; applied across gifts, packages, and festival gifts.
- Viewer/creator split: gifts are sent on live by viewers only; creators get coin history + coin counting, no gifting UI (feature removal requested/in progress).
- Desktop gift-overlay overflow fixed: celebration overlay portaled to `document.body` and viewport-centered, mirroring the live page's desktop layout so animations center over the video column (mobile/tablet unchanged). Implemented via overlay layout wrappers near LiveScreens' inner card close.
- Icon rails use internal scrolling if the screen is short; rail spacing scales across mobile/tablet/desktop.
- Dev server runs on port 5174 (5173 often occupied).
- Verification convention: `npx tsc --noEmit` after each pass; latest passes clean.

## Open questions & assumptions

- User hasn't yet visually confirmed the new home-feed control placement and rail layout on real devices.
- Theme pass done at token/base-typography level; per-page accent palette refinement beyond tokens may still be wanted.
- Package/gift animation styling should be combined to match the gift design language — not yet implemented.
- Exact scope of "viewer basic gifts" additions to the live page not yet defined.