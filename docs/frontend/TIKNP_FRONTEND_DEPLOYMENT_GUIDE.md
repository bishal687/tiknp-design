# TikNP Frontend Deployment & Verification Guide

## 1. Tech Stack & Project Structure
- **Framework**: React 19 + TypeScript (`strict: true`, `noUnusedLocals: true`) + Vite 6 + Tailwind CSS v4 + `vite-plugin-pwa`
- **Server Entry**: `server.ts` (Express serving Vite middleware in dev and static `dist/` in production + `/api/ai/*` Gemini AI Studio endpoints on port `3000`)
- **Primary Frontend Modules**:
  - `src/types/tiknp.ts` & `src/types/frontendGaps.ts`
  - `src/context/TikNpContext.tsx` & `src/context/FrontendGapsContext.tsx`
  - `src/components/DesignSystem.tsx` (Elevation levels `0–5`, reusable cards, buttons, tabs, status banners)
  - `src/components/StoriesSuite.tsx`, `src/components/PlaylistSuite.tsx`, `src/components/TrendingAndChallengesSuite.tsx`, `src/components/SafetyWellbeingAndEconomySuite.tsx`
  - `src/screens/*` (`FeedScreen`, `DiscoverScreen`, `CreateScreen`, `AiStudioScreen`, `LiveScreens`, `ProfileAndSettingsScreens`, `WalletScreens`, `InboxScreens`, `AuthScreen`)
  - `src/i18n/locales/en.json` & `src/i18n/locales/ne.json` (100% bilingual key parity)

---

## 2. Environment Variables (`.env.example`)
Configure environment variables on the host (never hardcode secrets in client code):

```env
GEMINI_API_KEY=your_server_gemini_api_key
GOOGLE_WEB_CLIENT_ID=optional_google_oauth_client_id
FACEBOOK_APP_ID=optional_facebook_app_id
FACEBOOK_CLIENT_TOKEN=optional_facebook_client_token
```

- `GEMINI_API_KEY` is read strictly on the server inside `server.ts` for `/api/ai/*` routes.

---

## 3. Local Development & Production Build

```bash
# 1. Install dependencies
npm install

# 2. TypeScript type-check & syntax verification
npm run lint

# 3. Build production client bundle into dist/
npm run build

# 4. Run development server (Express + Vite middlewares on port 3000)
npm run dev

# 5. Run production server (Node + built dist/ on port 3000)
npm start
```

---

## 4. Pre-Deployment Verification Checklist
1. **TypeScript & Vite Build**: Both `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) pass with zero errors.
2. **Bilingual Parity**: Every key in `src/i18n/locales/en.json` exists in `src/i18n/locales/ne.json` and vice versa.
3. **Preview Honesty**: Surfaces without live backend endpoints render a `Preview` indicator (`TikNpStatusBanner` / `localPreviewNotice`) and never perform client-side balance deductions for memberships or payouts.
4. **Responsive Layout**: Verified across mobile touch viewports (`375px–430px` with ≥44px touch targets) and desktop (`≥1024px` left rail + multi-column grids).
5. **Core Feature Regression Check**:
   - Gift History tab + 3D GiftAnimationEngine audio & combo effects + 3D Replay button.
   - PK Battle split-screen UI, Quick Reactions (`pk-float-reaction`), and Winner 3D celebration.
   - Camera/mic permissions and editing flow in `CreateScreen`.
   - TikNP AI Studio Auto Edit, Design Generator, LIVE Copilot, and LIVE-to-Short flows.
