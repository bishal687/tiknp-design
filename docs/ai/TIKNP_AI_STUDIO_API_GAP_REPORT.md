# TikNP AI Studio API Gap Report

## Purpose
This report strictly differentiates implemented server endpoints in `/server.ts` from AI Studio capabilities that remain UI previews pending backend implementation. No frontend module simulates fake AI processing or fabricated renders for unimplemented routes.

## Verified Endpoints Present in `/server.ts`
- `POST /api/ai/analyze-video` — Accepts sampled base64 frames, duration, caption, and genre; returns structured JSON (`summary`, `detectedSubjects`, `scenes[]`, `recommendedFilter`, `recommendedSpeed`, `recommendedSoundId`, `hashtags`).
- `POST /api/ai/design-suggestions` — Accepts sampled frames and style focus; returns structured `AiDesignSuggestion[]`.
- `POST /api/ai/live-to-short` — Accepts LIVE session telemetry, highlight bookmarks, recent chat, and frames; returns `AiLiveToShortCandidate[]`.
- `POST /api/ai/live-assistant` — Accepts optional preview frame, room metadata, PK score, and chat; returns `AiLiveAssistantInsight`.
- `POST /api/ai/nepal-search` — Google Search grounded regional answers.
- `POST /api/ai/nepal-trending-topics` — Google Search grounded Nepal hashtags/topics.
- `POST /api/ai/transcribe-search` — Audio transcription for voice search.

## Missing / Pending Backend Endpoints (Explicitly Marked in UI)
| Capability | Required Future Endpoint | Current UI Safeguard |
| :--- | :--- | :--- |
| **Auto-Translate Video Captions (ASR + EN/NE/Roman)** | `POST /api/ai/translate-captions` | Interactive manual timeline segment editor; clearly notes cloud auto-transcription requires backend ASR endpoint |
| **AI Audio Denoise & Beat Normalization** | `POST /api/ai/audio-enhance` | Shows audio preset targets as `Preview · Endpoint Pending`; no simulated denoise progress bar or fake exported audio file |
| **AI Thumbnail & Cover Renderer** | `POST /api/ai/generate-thumbnail` | Uses real video frame inspection + style preview; labels export rendering as `Preview · Endpoint Pending` |
| **AI Projects Cloud Persistence** | `GET / POST /api/ai/projects` | Stores local draft summaries only; labeled `Local Session · Cloud Sync Pending` |
| **AI Script Generator (Dynamic Prompt)** | `POST /api/ai/generate-script` | Uses curated genre hook templates + routes actual video analysis via `/api/ai/analyze-video` |
