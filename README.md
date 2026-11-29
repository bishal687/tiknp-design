# TikNP (Android)

Native Kotlin & Jetpack Compose rewrite of the **TikNP** Nepal-first short-form video social platform and creator economy app.

## Ported Features

- **Vertical Video Feed (`For You` / `Following` / `LIVE`)**: Full-bleed vertical pager powered by Media3 `ExoPlayer` with play/pause, mute/unmute, double-tap heart burst, threaded comments & replies sheet, save, share, follow, and coin gifting.
- **Discover & Explore**: Real-time search across creators, captions, sounds, and Nepal hashtags; sort/genre filters; LIVE Now strip; Trending Sounds; Popular Creators; Trending Hashtags (`HashtagDetail`); and `VideoDetail`.
- **LIVE Discovery & LIVE Room**: Category filtering (`For You`, `Gaming`, `Music`, `Entertainment`, `Education`, `Lifestyle`, `Travel`, `Food`, `Sports`, `Technology`, `Just Chatting`), active & scheduled streams, interactive LIVE Room with gift goal progress bar, live chat composer, heart reactions, gift sending, and `Go LIVE Studio`.
- **Create Video Workflow**: Zero-permission Android Photo Picker (`ActivityResultContracts.PickVisualMedia`), sample clip preview, visual presets, Nepali soundtrack selection, caption/hashtag/visibility composer, draft saving, and publishing into the feed.
- **Inbox & Activity**: Direct message conversations (`All` / `Unread`, mute, delete, new chat sheet), grouped chat threads, and categorized notifications (`Likes`, `Comments`, `Followers`, `LIVE`, `Mentions`) with mark-all-read and follow-back.
- **Coin Wallet, NPR Recharge, Gift Catalog & Earnings**: Everest coin balance card (hide/show toggle), Khalti & eSewa NPR recharge packages with 10% fee notice, transaction ledger, 10-item rarity gift catalog & history, and creator earnings policy status.
- **Profile, Creator Studio & Settings**: Profile header, Drafts/Videos/Saved/Liked tabs, edit profile, 7-day analytics chart in Creator Studio, privacy & notification toggles, and live switching between **Dark**, **Light**, and **Golden Rose** themes.

## Architecture & Persistence

- **UI**: Jetpack Compose + Material 3, adaptive `NavigationBar` / `NavigationRail`, type-safe `@Serializable` Navigation Compose routes, locally bundled `Inter` font.
- **Local Storage**: Room (`AppDatabase`) for posts, drafts, comments, creator follow/block state, wallet transactions, gift history, conversations, messages, and notifications; DataStore (`TikNpPreferences`) for theme, user profile, coin balance, and privacy settings.

## Stubbed Integrations (`TODO`)

- **Authentication (`AuthScreen` / `TikNpRepository`)**: Local demo sign-in / guest session stubbed (`TODO: Connect Google Sign-In / JWT backend authentication endpoints`).
- **Payments (`CoinRechargeScreen` / `TikNpRepository`)**: Khalti & eSewa NPR checkout flows credit local coin balance (`TODO: Integrate live Khalti / eSewa server-side verification & webhook callbacks`).
- **Live Streaming Ingest (`GoLivePreviewScreen`)**: Local stage preview (`TODO: Connect WebRTC / MediaMTX WHIP ingest pipeline for live camera streaming`).
- **Admin Dashboard (`apps/admin`)**: Web-only back-office admin portal from the original monorepo was omitted from this consumer Android app.