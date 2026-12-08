# TikNP (React Web App)

React + TypeScript + Tailwind CSS rewrite of **TikNP**, a Nepal-first short-form video social platform and creator economy app (ported from `bishal687/TikNp-Android`).

## Ported Features

- **Authentication & Guest Gate (`SplashGateScreen`, `AuthScreen`)**: Session restore gate, Sign In, Create Account, Email Verification, Forgot/Reset Password flows, Google/Facebook preview sign-in, Continue as Guest, and Terms & Privacy overview.
- **Vertical Video Feed (`For You` / `Following` / `LIVE`)**: Full-bleed vertical snap-scroll reel powered by HTML5 `<video>` with genre poster fallback, tap-to-pause/play, double-tap heart burst, mute toggle, expandable captions, clickable hashtags & sound links, threaded comments/replies sheet, save, share, follow, gifting, and safety reporting.
- **Discover & Explore**: Real-time search across Nepal creators, captions, sounds, and hashtags; genre & sort filters; LIVE Now strip; Trending Sounds (`SoundDetail`); Popular Creators (`UserProfile`); Trending Hashtags (`HashtagDetail`); and `VideoDetail`.
- **LIVE Discovery, Interactive LIVE Room & Multi-Guest Stage**: Category filtering, active & scheduled streams, gift goal progress bar, live chat composer, heart reactions, gift sending, Top Supporters leaderboard, Multi-Guest Stage Roster dialog (up to 16 seats, invite/remove/mic mute), and `Go LIVE Studio` with webcam preview.
- **3-Step Create Video Studio**: Webcam capture with countdown timer & rule-of-thirds grid, local video file picker or sample clip preview, LUT filters (`Himalayan Crisp`, `Kathmandu Neon`, `Warm Chiya`, `Monochrome`), playback speed, trim sliders, text overlay, Nepali soundtrack selection, draft saving, and publishing into the feed.
- **Inbox & Activity**: Direct message conversations (`All` / `Unread`, mute, delete, new chat modal), grouped chat threads, and categorized notifications (`Likes`, `Comments`, `Followers`, `LIVE`, `Mentions`) with mark-all-read and follow-back.
- **Coin Wallet, NPR Recharge, Gift Catalog & Earnings**: Everest coin balance card (hide/show toggle), Khalti & eSewa NPR recharge packages with 10% fee notice, transaction ledger, 10-item rarity gift catalog & history, and creator earnings eligibility progress & payout policy notice.
- **Profile, Creator Studio, Settings & Backend Center**: Profile header, Videos/Drafts/Saved/Liked tabs, edit profile, 7-day reach analytics chart in Creator Studio, privacy & notification toggles, live switching between **Dark**, **Light**, and **Golden Rose** themes, and Backend & Ports diagnostics.

## Architecture & Persistence

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 with bundled `Outfit`, `Plus Jakarta Sans`, and `JetBrains Mono` fonts and responsive desktop Navigation Rail / mobile bottom Navigation Bar.
- **Local Persistence**: Browser `localStorage` (`tiknp_web_state_v1`) seeded from the TikNP Nepal dataset.

## Stubbed Integrations (`TODO`)

- **Authentication & Social OAuth**: Sign-in, sign-up, verification, password reset, and Google/Facebook buttons run against local browser session state (`TODO: Wire live NestJS JWT & Google/Facebook OAuth endpoints`).
- **Payments (`CoinRechargeScreen`)**: Khalti & eSewa NPR checkout flows credit the local coin balance (`TODO: Connect server-side Khalti/eSewa verification & webhook callbacks`).
- **Live Streaming Ingest (`GoLivePreviewScreen` / `BackendCenterScreen`)**: Uses local webcam/video preview and browser HTTP reachability probing (`TODO: Connect live MediaMTX WHIP/WHEP & Socket.IO servers`).

## Deploy on Render

- **Service type**: Static Site
- **Build command**: `bun run build` (Render automatically installs dependencies from `bun.lock`.)
- **Publish directory**: `dist`
- The Render blueprint in `render.yaml` configures the Vite build, publishes `dist/`, and rewrites app routes to `index.html`.
- This deploys only the frontend. The Express API in `server.ts` is not included in a Static Site; deploy it separately as a Web Service if API endpoints are needed.