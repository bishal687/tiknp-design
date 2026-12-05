# TikNP AI Studio Feature Inventory

## Live Verified Gemini-Powered Features (`/api/ai/*` in `server.ts`)
| Feature | Client Method (`aiStudioClient.ts`) | Server Route (`server.ts`) | Used In |
| :--- | :--- | :--- | :--- |
| **Video Auto-Edit & Scene Cut** | `analyzeVideoWithAi()` | `POST /api/ai/analyze-video` | `AiStudioScreen` (`auto-edit` tab) |
| **AI Design & Filter Matcher** | `generateAiDesigns()` | `POST /api/ai/design-suggestions` | `AiStudioScreen` (`designs` tab) |
| **LIVE-to-Short Highlight Clipper** | `generateLiveToShortWithAi()` | `POST /api/ai/live-to-short` | `AiStudioScreen` (`live-to-short` tab) & `LiveRoomScreen` |
| **LIVE Co-Host & Framing Assistant** | `fetchLiveAssistantInsight()` | `POST /api/ai/live-assistant` | `GoLivePreviewScreen` & `LiveRoomScreen` |
| **Nepal Grounded Live Search** | `searchNepalGroundedWithAi()` | `POST /api/ai/nepal-search` | `NepalSearchGroundingPanel` (when enabled) |
| **Nepal Trending Topics Grounding** | `fetchNepalTrendingTopics()` | `POST /api/ai/nepal-trending-topics` | `TrendingTopicsGroundingWidget` |
| **Voice Search Transcription** | `transcribeVoiceSearch()` | `POST /api/ai/transcribe-search` | `DiscoverScreen` voice search |

## Interactive Client Preview & Future API-Pending Tools
| Module | Current Capability | Status Label in UI |
| :--- | :--- | :--- |
| **10-Style Preset Comparison** | Interactive filter, palette, overlay & speed comparison + draft handoff | `Client Preview · Live Apply` |
| **Bilingual Caption & Romanized Timeline** | Live segment editing across English / Nepali / Romanized Nepali + screen styling | `Interactive Draft · Sync Ready` |
| **Hook & Script Ideas** | Genre-filtered creative hooks with 1-tap `CreateScreen` handoff | `Curated Templates` |
| **Audio Denoise & Beat Sync** | Waveform level & vocal clarity target selector (no fake server audio bounce) | `Preview · Endpoint Pending` |
| **AI Thumbnail Frame Picker** | Aspect frame composition preview | `Preview · Endpoint Pending` |
| **Saved AI Projects Library** | Session summary of recent local drafts sent to Editor | `Local Session · Cloud Sync Pending` |
