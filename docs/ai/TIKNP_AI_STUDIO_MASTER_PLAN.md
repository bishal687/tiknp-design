# TikNP AI Studio Master Plan & Architecture

## 1. Strategic Vision
TikNP integrates contextual, creator-first AI tools directly into the Liquid Glass 3D platform across creation, LIVE streaming, discovery, and analytics while maintaining strict honesty between **live Gemini-backed routes** (`/api/ai/*`) and **client preview / API-pending modules**.

## 2. Core Workspace Modules (`AiStudioScreen`)
1. **Overview & Hub**: Quick telemetry of available AI endpoints, contextual links back to Video Editor, LIVE Studio, and Analytics.
2. **Auto Edit & Scene Analyzer** *(Live Gemini Endpoint: `POST /api/ai/analyze-video`)*:
   - Extracts frames from uploaded videos, feed clips, or demo video via `captureVideoFrames`.
   - Detects subjects, highlights pauses/repeats, proposes keep/skip scene cuts, recommended filter, speed, sound, overlay, caption, and hashtags.
   - One-click **Open in Timeline Editor** preserves all scene choices (`AiShortEditorDraft`) into `CreateScreen`.
3. **Style & Design Generator** *(Live Gemini Endpoint: `POST /api/ai/design-suggestions` + 10-Style Preview Gallery)*:
   - Analyzes frames + optional style focus (`Cinematic Neon`, `Travel Film`, `Nepali Cultural`, etc.).
   - Generates tailored color palettes, typography styles, transitions, filters, and soundtrack matches.
   - Includes a 10-style interactive before/after comparison gallery.
4. **Captions & Bilingual Translation** *(Interactive Editor + API-Pending Batch Sync)*:
   - Supports **English**, **Nepali (देवनागरी)**, and **Romanized Nepali** caption blocks with customizable screen placement (`top`, `middle`, `bottom`) and glass styles (`Neon Pill`, `Cyan Box`, `Clean`).
   - Sends finalized overlays straight to `CreateScreen`.
5. **Creator Hook & Script Assistant** *(Curated Assistant + Contextual Insights)*:
   - Genre-filtered hook generators, formatting suggestions, and instant draft launch.
6. **LIVE-to-Short Clipper** *(Live Gemini Endpoint: `POST /api/ai/live-to-short`)*:
   - Pulls LIVE session metadata, host-marked highlight bookmarks, recent chat highlights, and sampled frames.
   - Ranks viral short candidates (`viralScore`, timestamps, hook overlays, hashtags) ready to open in `CreateScreen`.
7. **Preview / Endpoint Pending Modules** *(Explicitly Labeled)*:
   - **Audio & Noise Cleanup Studio**, **Thumbnail Studio**, and **Cloud AI Projects Library** are clearly tagged as `Preview · Endpoint Pending` until dedicated `/api/ai/*` media-processing routes exist. They never fake server renders or exports.

## 3. Contextual Whole-System Integration Map
| Surface | Contextual AI Entry Point | Route / Action |
| :--- | :--- | :--- |
| **Desktop Glass Sidebar & More Menu** | AI Studio shortcut | `{ name: 'AiStudio', initialTab: 'auto-edit' }` |
| **Short Feed (`FeedScreen`)** | Post Actions Sheet → AI Auto-Edit Remix | `{ name: 'AiStudio', initialTab: 'auto-edit', prefillPostId }` |
| **Create / Editor (`CreateScreen`)** | AI Enhance & Draft Round-Trip | Opens `AiStudio` preloaded or consumes `aiDraft` seamlessly |
| **Discover (`DiscoverScreen`)** | Floating AI Discovery & Trends / Search Grounding | `POST /api/ai/nepal-search` & `POST /api/ai/nepal-trending-topics` + Voice transcription |
| **Go LIVE Setup (`GoLivePreviewScreen`)** | AI Setup & Lighting Assistant Drawer | `POST /api/ai/live-assistant` |
| **LIVE Broadcast (`LiveRoomScreen`)** | Live Co-Host AI Assistant & Post-Stream Clipper | `POST /api/ai/live-assistant` & `{ name: 'AiStudio', initialTab: 'live-to-short', prefillSessionId }` |
| **Creator Studio (`CreatorStudioScreen`)** | AI Growth & Hook Strategy card | `{ name: 'AiStudio', initialTab: 'assistant' }` |
