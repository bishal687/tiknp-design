import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

try {
  if (fs.existsSync('.env') && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile('.env');
  }
} catch {
  // Ignore missing or unreadable .env
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const AI_MODEL = 'gemini-4-hydrogen';

const ALLOWED_FRAME_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_FILTERS = [
  'Original',
  'Himalayan Crisp',
  'Kathmandu Neon',
  'Warm Chiya',
  'Monochrome',
];
const ALLOWED_GENRES = [
  'lifestyle',
  'travel',
  'food',
  'music',
  'comedy',
  'gaming',
  'sports',
  'technology',
  'fashion',
];
const ALLOWED_SPEEDS = [0.5, 1, 1.5, 2] as const;
const DEFAULT_TRACK_IDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];

interface FrameInput {
  mimeType: string;
  data: string;
}

interface TrackDescriptor {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  genreKey: string;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeText(value: unknown, maxLen = 280): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeFrames(rawFrames: unknown): FrameInput[] {
  if (!Array.isArray(rawFrames)) return [];
  const valid: FrameInput[] = [];
  for (const item of rawFrames.slice(0, 8)) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as { mimeType?: unknown; data?: unknown };
    const mimeType = typeof candidate.mimeType === 'string' ? candidate.mimeType : '';
    const data = typeof candidate.data === 'string' ? candidate.data.trim() : '';
    if (!ALLOWED_FRAME_MIMES.has(mimeType)) continue;
    if (data.length < 16 || data.length > 2_200_000) continue;
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) continue;
    valid.push({ mimeType, data });
  }
  return valid;
}

function sanitizeTracks(rawTracks: unknown): TrackDescriptor[] {
  if (!Array.isArray(rawTracks)) return [];
  const tracks: TrackDescriptor[] = [];
  for (const t of rawTracks.slice(0, 12)) {
    if (!t || typeof t !== 'object') continue;
    const row = t as Record<string, unknown>;
    const id = sanitizeText(row.id, 32);
    const title = sanitizeText(row.title, 80);
    const artist = sanitizeText(row.artist, 80);
    const genreKey = sanitizeText(row.genreKey, 32);
    const durationSec = typeof row.durationSec === 'number' ? Math.max(5, Math.min(180, Math.round(row.durationSec))) : 25;
    if (id && title) {
      tracks.push({ id, title, artist, durationSec, genreKey });
    }
  }
  return tracks;
}

function clampSpeed(value: unknown): 0.5 | 1 | 1.5 | 2 {
  const num = typeof value === 'number' ? value : 1;
  let closest: 0.5 | 1 | 1.5 | 2 = 1;
  let minDiff = Infinity;
  for (const s of ALLOWED_SPEEDS) {
    const diff = Math.abs(num - s);
    if (diff < minDiff) {
      minDiff = diff;
      closest = s;
    }
  }
  return closest;
}

function clampFilter(value: unknown): string {
  const text = sanitizeText(value, 40);
  const found = ALLOWED_FILTERS.find((f) => f.toLowerCase() === text.toLowerCase());
  return found ?? 'Original';
}

function clampGenre(value: unknown): string {
  const text = sanitizeText(value, 32).toLowerCase();
  return ALLOWED_GENRES.includes(text) ? text : 'lifestyle';
}

function clampSoundId(value: unknown, validTrackIds: string[]): string {
  const id = sanitizeText(value, 32);
  if (validTrackIds.includes(id)) return id;
  return validTrackIds[0] ?? 'm1';
}

function extractUpstreamError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'AI processing failed.';
  const lower = raw.toLowerCase();
  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate')) {
    return { status: 429, message: 'AI rate limit reached. Please retry in a few seconds.' };
  }
  if (lower.includes('api_key') || lower.includes('api key') || lower.includes('permission')) {
    return { status: 503, message: 'Server Gemini API configuration needs attention.' };
  }
  return { status: 502, message: 'Unable to complete AI analysis right now. Please try again.' };
}

function buildTrackCatalogContext(tracks: TrackDescriptor[]): string {
  if (tracks.length === 0) {
    return 'Available sound IDs: m1 (Resham Firiri Lo-Fi, music), m2 (Thamel Groove, food), m3 (Himalayan Wind, travel), m4 (Midnight Sarangi, music), m5 (New Road Rush, comedy), m6 (Kathmandu Sunset, fashion).';
  }
  return `Available TikNP sound tracks: ${tracks
    .map((t) => `${t.id}="${t.title}" by ${t.artist} [${t.genreKey}, ${t.durationSec}s]`)
    .join('; ')}.`;
}

function parseJsonResponse<T>(text: string | undefined): T {
  if (!text) {
    throw new Error('Empty AI response');
  }
  return JSON.parse(text) as T;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'tiknp-ai-studio',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  /**
   * 1. AI Auto Edit — Video frame & context analysis + editable timeline + tailored designs
   */
  app.post('/api/ai/analyze-video', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'TikNP AI Studio requires GEMINI_API_KEY configured on the server.',
      });
      return;
    }

    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const frames = sanitizeFrames(body.frames);
      const durationSec =
        typeof body.durationSec === 'number'
          ? Math.max(5, Math.min(180, Math.round(body.durationSec)))
          : 15;
      const sourceLabel = sanitizeText(body.sourceLabel, 120) || 'Recorded Short Clip';
      const existingCaption = sanitizeText(body.existingCaption, 220);
      const existingGenre = clampGenre(body.existingGenre);
      const tracks = sanitizeTracks(body.availableTracks);
      const validTrackIds = tracks.length > 0 ? tracks.map((t) => t.id) : DEFAULT_TRACK_IDS;

      const promptText = [
        'You are TikNP AI Studio, an expert short-video director and editor for a Nepal-focused short-video & LIVE platform.',
        `Analyze the provided ${frames.length > 0 ? `${frames.length} chronological video frames` : 'video metadata'} from "${sourceLabel}" (duration: ${durationSec}s, current genre: ${existingGenre}${existingCaption ? `, creator note/caption: "${existingCaption}"` : ''}).`,
        'Return an actionable, non-destructive editable timeline plan plus 3 content-aware creative design variants tailored specifically to what is visible in the video.',
        buildTrackCatalogContext(tracks),
        `Allowed filterPreset values: ${ALLOWED_FILTERS.join(', ')}.`,
        `Allowed genreKey values: ${ALLOWED_GENRES.join(', ')}.`,
        'Allowed recommendedSpeed / speed values: 0.5, 1, 1.5, 2.',
        'Ensure recommendedTrimStart >= 0 and recommendedTrimEnd <= durationSec with at least 4 seconds between them.',
        'Keep overlay text punchy (<= 34 chars), hashtags relevant (3-5 tags starting with #), and design style names inspired by Cinematic Neon, Travel Film, Music Beat, Creator Vlog, Gaming Highlights, Fashion & Beauty, or Nepali Cultural.',
      ].join('\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        { text: promptText },
        ...frames.map((f) => ({ inlineData: { mimeType: f.mimeType, data: f.data } })),
      ];

      const result = await ai.models.generateContent({
        model: AI_MODEL,
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              detectedSubjects: { type: Type.ARRAY, items: { type: Type.STRING } },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    startSec: { type: Type.NUMBER },
                    endSec: { type: Type.NUMBER },
                    label: { type: Type.STRING },
                    actionSummary: { type: Type.STRING },
                    energyLevel: { type: Type.STRING },
                    keep: { type: Type.BOOLEAN },
                  },
                  required: ['id', 'startSec', 'endSec', 'label', 'actionSummary', 'energyLevel', 'keep'],
                },
              },
              highlights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    startSec: { type: Type.NUMBER },
                    endSec: { type: Type.NUMBER },
                    title: { type: Type.STRING },
                    hookScore: { type: Type.NUMBER },
                    reason: { type: Type.STRING },
                  },
                  required: ['id', 'startSec', 'endSec', 'title', 'hookScore', 'reason'],
                },
              },
              pausesOrRepeatsNote: { type: Type.STRING },
              transcriptSummary: { type: Type.STRING },
              recommendedDurationSec: { type: Type.NUMBER },
              recommendedFormat: { type: Type.STRING },
              recommendedTrimStart: { type: Type.NUMBER },
              recommendedTrimEnd: { type: Type.NUMBER },
              recommendedSpeed: { type: Type.NUMBER },
              recommendedFilter: { type: Type.STRING },
              recommendedSoundId: { type: Type.STRING },
              recommendedTextOverlay: { type: Type.STRING },
              caption: { type: Type.STRING },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
              genreKey: { type: Type.STRING },
              designs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    styleName: { type: Type.STRING },
                    tagline: { type: Type.STRING },
                    palette: { type: Type.ARRAY, items: { type: Type.STRING } },
                    typographyStyle: { type: Type.STRING },
                    transitionStyle: { type: Type.STRING },
                    filterPreset: { type: Type.STRING },
                    soundId: { type: Type.STRING },
                    speed: { type: Type.NUMBER },
                    textOverlay: { type: Type.STRING },
                    genreKey: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'styleName',
                    'tagline',
                    'palette',
                    'typographyStyle',
                    'transitionStyle',
                    'filterPreset',
                    'soundId',
                    'speed',
                    'textOverlay',
                    'genreKey',
                    'reason',
                  ],
                },
              },
            },
            required: [
              'summary',
              'detectedSubjects',
              'scenes',
              'highlights',
              'pausesOrRepeatsNote',
              'transcriptSummary',
              'recommendedDurationSec',
              'recommendedFormat',
              'recommendedTrimStart',
              'recommendedTrimEnd',
              'recommendedSpeed',
              'recommendedFilter',
              'recommendedSoundId',
              'recommendedTextOverlay',
              'caption',
              'hashtags',
              'genreKey',
              'designs',
            ],
          },
        },
      });

      const parsed = parseJsonResponse<Record<string, unknown>>(result.text);
      const rawTrimStart =
        typeof parsed.recommendedTrimStart === 'number'
          ? Math.max(0, Math.min(durationSec - 4, Math.round(parsed.recommendedTrimStart)))
          : 0;
      const rawTrimEnd =
        typeof parsed.recommendedTrimEnd === 'number'
          ? Math.max(rawTrimStart + 4, Math.min(durationSec, Math.round(parsed.recommendedTrimEnd)))
          : durationSec;

      const rawDesigns = Array.isArray(parsed.designs) ? parsed.designs : [];
      const normalizedDesigns = rawDesigns.slice(0, 4).map((d, idx) => {
        const item = (d ?? {}) as Record<string, unknown>;
        const rawPal = Array.isArray(item.palette) ? item.palette.map((c) => sanitizeText(c, 16)) : [];
        const palette: [string, string, string] = [
          /^#[0-9a-fA-F]{6}$/.test(rawPal[0] ?? '') ? rawPal[0] : '#F23868',
          /^#[0-9a-fA-F]{6}$/.test(rawPal[1] ?? '') ? rawPal[1] : '#25F4EE',
          /^#[0-9a-fA-F]{6}$/.test(rawPal[2] ?? '') ? rawPal[2] : '#FFD166',
        ];
        return {
          id: sanitizeText(item.id, 32) || `design_${idx + 1}`,
          styleName: sanitizeText(item.styleName, 40) || 'Creator Vlog',
          tagline: sanitizeText(item.tagline, 90) || 'Balanced cuts & rhythm',
          palette,
          typographyStyle: sanitizeText(item.typographyStyle, 40) || 'Bold Kinetic Sans',
          transitionStyle: sanitizeText(item.transitionStyle, 40) || 'Smooth Beat Cut',
          filterPreset: clampFilter(item.filterPreset),
          soundId: clampSoundId(item.soundId, validTrackIds),
          speed: clampSpeed(item.speed),
          textOverlay: sanitizeText(item.textOverlay, 48),
          genreKey: clampGenre(item.genreKey),
          reason: sanitizeText(item.reason, 180),
        };
      });

      const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
      const normalizedScenes = rawScenes.slice(0, 6).map((s, idx) => {
        const row = (s ?? {}) as Record<string, unknown>;
        const startSec =
          typeof row.startSec === 'number' ? Math.max(0, Math.min(durationSec - 1, Math.round(row.startSec))) : idx * 3;
        const endSec =
          typeof row.endSec === 'number'
            ? Math.max(startSec + 1, Math.min(durationSec, Math.round(row.endSec)))
            : Math.min(durationSec, startSec + 3);
        const energyRaw = sanitizeText(row.energyLevel, 16).toLowerCase();
        const energyLevel =
          energyRaw === 'high' || energyRaw === 'calm' ? energyRaw : 'medium';
        return {
          id: sanitizeText(row.id, 32) || `sc_${idx + 1}`,
          startSec,
          endSec,
          label: sanitizeText(row.label, 48) || `Scene ${idx + 1}`,
          actionSummary: sanitizeText(row.actionSummary, 140),
          energyLevel,
          keep: typeof row.keep === 'boolean' ? row.keep : true,
        };
      });

      const rawHighlights = Array.isArray(parsed.highlights) ? parsed.highlights : [];
      const normalizedHighlights = rawHighlights.slice(0, 4).map((h, idx) => {
        const row = (h ?? {}) as Record<string, unknown>;
        const startSec =
          typeof row.startSec === 'number' ? Math.max(0, Math.min(durationSec - 2, Math.round(row.startSec))) : 0;
        const endSec =
          typeof row.endSec === 'number'
            ? Math.max(startSec + 2, Math.min(durationSec, Math.round(row.endSec)))
            : durationSec;
        return {
          id: sanitizeText(row.id, 32) || `hl_${idx + 1}`,
          startSec,
          endSec,
          title: sanitizeText(row.title, 60) || 'Key Highlight',
          hookScore:
            typeof row.hookScore === 'number'
              ? Math.max(60, Math.min(99, Math.round(row.hookScore)))
              : 88,
          reason: sanitizeText(row.reason, 160),
        };
      });

      const hashtags = (Array.isArray(parsed.hashtags) ? parsed.hashtags : [])
        .map((tag) => sanitizeText(tag, 32).replace(/\s+/g, ''))
        .filter(Boolean)
        .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
        .slice(0, 6);

      res.json({
        summary: sanitizeText(parsed.summary, 320),
        detectedSubjects: (Array.isArray(parsed.detectedSubjects) ? parsed.detectedSubjects : [])
          .map((s) => sanitizeText(s, 40))
          .filter(Boolean)
          .slice(0, 8),
        scenes: normalizedScenes,
        highlights: normalizedHighlights,
        pausesOrRepeatsNote: sanitizeText(parsed.pausesOrRepeatsNote, 200),
        transcriptSummary: sanitizeText(parsed.transcriptSummary, 280),
        recommendedDurationSec: Math.max(5, rawTrimEnd - rawTrimStart),
        recommendedFormat: sanitizeText(parsed.recommendedFormat, 40) || '9:16 Vertical Short',
        recommendedTrimStart: rawTrimStart,
        recommendedTrimEnd: rawTrimEnd,
        recommendedSpeed: clampSpeed(parsed.recommendedSpeed),
        recommendedFilter: clampFilter(parsed.recommendedFilter),
        recommendedSoundId: clampSoundId(parsed.recommendedSoundId, validTrackIds),
        recommendedTextOverlay: sanitizeText(parsed.recommendedTextOverlay, 48),
        caption: sanitizeText(parsed.caption, 220),
        hashtags,
        genreKey: clampGenre(parsed.genreKey),
        designs: normalizedDesigns,
      });
    } catch (err) {
      const { status, message } = extractUpstreamError(err);
      res.status(status).json({ error: message });
    }
  });

  /**
   * 2. AI Design Generator — 4 tailored editing styles for the same video
   */
  app.post('/api/ai/design-suggestions', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'TikNP AI Studio requires GEMINI_API_KEY configured on the server.',
      });
      return;
    }

    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const frames = sanitizeFrames(body.frames);
      const goalStyleHint = sanitizeText(body.goalStyleHint, 80);
      const currentCaption = sanitizeText(body.currentCaption, 180);
      const genreKey = clampGenre(body.genreKey);
      const tracks = sanitizeTracks(body.availableTracks);
      const validTrackIds = tracks.length > 0 ? tracks.map((t) => t.id) : DEFAULT_TRACK_IDS;

      const promptText = [
        'You are TikNP AI Design Director. Based strictly on the visual frames and context of this video, generate 4 distinct, tailored editing styles so the creator can compare and pick one.',
        `Genre context: ${genreKey}.${currentCaption ? ` Creator caption: "${currentCaption}".` : ''}${goalStyleHint ? ` Preferred vibe focus: ${goalStyleHint}.` : ''}`,
        'Choose diverse styles suited to the footage (e.g., Cinematic Neon, Travel Film, Music Beat, Creator Vlog, Gaming Highlights, Fashion & Beauty, Nepali Cultural).',
        buildTrackCatalogContext(tracks),
        `Allowed filterPreset: ${ALLOWED_FILTERS.join(', ')}. Allowed genreKey: ${ALLOWED_GENRES.join(', ')}. Allowed speed: 0.5, 1, 1.5, 2.`,
      ].join('\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        { text: promptText },
        ...frames.map((f) => ({ inlineData: { mimeType: f.mimeType, data: f.data } })),
      ];

      const result = await ai.models.generateContent({
        model: AI_MODEL,
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              designs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    styleName: { type: Type.STRING },
                    tagline: { type: Type.STRING },
                    palette: { type: Type.ARRAY, items: { type: Type.STRING } },
                    typographyStyle: { type: Type.STRING },
                    transitionStyle: { type: Type.STRING },
                    filterPreset: { type: Type.STRING },
                    soundId: { type: Type.STRING },
                    speed: { type: Type.NUMBER },
                    textOverlay: { type: Type.STRING },
                    genreKey: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'styleName',
                    'tagline',
                    'palette',
                    'typographyStyle',
                    'transitionStyle',
                    'filterPreset',
                    'soundId',
                    'speed',
                    'textOverlay',
                    'genreKey',
                    'reason',
                  ],
                },
              },
            },
            required: ['designs'],
          },
        },
      });

      const parsed = parseJsonResponse<{ designs?: unknown[] }>(result.text);
      const designs = (Array.isArray(parsed.designs) ? parsed.designs : []).slice(0, 4).map((d, idx) => {
        const item = (d ?? {}) as Record<string, unknown>;
        const rawPal = Array.isArray(item.palette) ? item.palette.map((c) => sanitizeText(c, 16)) : [];
        const palette: [string, string, string] = [
          /^#[0-9a-fA-F]{6}$/.test(rawPal[0] ?? '') ? rawPal[0] : '#F23868',
          /^#[0-9a-fA-F]{6}$/.test(rawPal[1] ?? '') ? rawPal[1] : '#25F4EE',
          /^#[0-9a-fA-F]{6}$/.test(rawPal[2] ?? '') ? rawPal[2] : '#FFD166',
        ];
        return {
          id: sanitizeText(item.id, 32) || `style_${idx + 1}`,
          styleName: sanitizeText(item.styleName, 40) || 'Cinematic Neon',
          tagline: sanitizeText(item.tagline, 90),
          palette,
          typographyStyle: sanitizeText(item.typographyStyle, 40) || 'Bold Display',
          transitionStyle: sanitizeText(item.transitionStyle, 40) || 'Rhythm Cut',
          filterPreset: clampFilter(item.filterPreset),
          soundId: clampSoundId(item.soundId, validTrackIds),
          speed: clampSpeed(item.speed),
          textOverlay: sanitizeText(item.textOverlay, 48),
          genreKey: clampGenre(item.genreKey),
          reason: sanitizeText(item.reason, 180),
        };
      });

      res.json({ designs });
    } catch (err) {
      const { status, message } = extractUpstreamError(err);
      res.status(status).json({ error: message });
    }
  });

  /**
   * 3. AI LIVE-to-Short — Turn LIVE highlights, chat surges & frames into editable Short concepts
   */
  app.post('/api/ai/live-to-short', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'TikNP AI Studio requires GEMINI_API_KEY configured on the server.',
      });
      return;
    }

    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const frames = sanitizeFrames(body.frames);
      const sessionTitle = sanitizeText(body.sessionTitle, 140) || 'TikNP LIVE Stream';
      const category = sanitizeText(body.category, 40) || 'Entertainment';
      const hostName = sanitizeText(body.hostName, 60) || 'Creator';
      const hostUsername = sanitizeText(body.hostUsername, 40) || 'creator';
      const durationSec =
        typeof body.durationSec === 'number' ? Math.max(10, Math.min(3600, Math.round(body.durationSec))) : 60;
      const viewers = typeof body.viewers === 'number' ? Math.max(0, Math.round(body.viewers)) : 0;
      const giftCoins = typeof body.giftCoins === 'number' ? Math.max(0, Math.round(body.giftCoins)) : 0;
      const pinnedNotice = sanitizeText(body.pinnedNotice, 120);
      const tracks = sanitizeTracks(body.availableTracks);
      const validTrackIds = tracks.length > 0 ? tracks.map((t) => t.id) : DEFAULT_TRACK_IDS;

      const rawHighlights = Array.isArray(body.highlights) ? body.highlights.slice(0, 10) : [];
      const highlightLines = rawHighlights
        .map((h) => {
          const item = (h ?? {}) as Record<string, unknown>;
          const ts = typeof item.timestampSec === 'number' ? Math.round(item.timestampSec) : 0;
          const lbl = sanitizeText(item.label, 80);
          return lbl ? `${ts}s: ${lbl}` : '';
        })
        .filter(Boolean);

      const rawChat = Array.isArray(body.chatHighlights) ? body.chatHighlights.slice(0, 12) : [];
      const chatLines = rawChat
        .map((c) => {
          const item = (c ?? {}) as Record<string, unknown>;
          const u = sanitizeText(item.senderName, 32);
          const m = sanitizeText(item.message, 100);
          return m ? `@${u}: ${m}` : '';
        })
        .filter(Boolean);

      const promptText = [
        'You are TikNP AI LIVE-to-Short Producer. Convert highlights from this Nepal LIVE broadcast into 3 ready-to-edit viral Short video concepts.',
        `LIVE Session: "${sessionTitle}" by ${hostName} (@${hostUsername}) | Category: ${category} | Viewers: ${viewers} | Gift Coins: ${giftCoins} | Clip Span: ${durationSec}s.`,
        pinnedNotice ? `Pinned Notice: "${pinnedNotice}".` : '',
        highlightLines.length > 0 ? `Marked LIVE Highlights: ${highlightLines.join(' | ')}` : '',
        chatLines.length > 0 ? `Audience Chat Moments: ${chatLines.join(' | ')}` : '',
        buildTrackCatalogContext(tracks),
        `Allowed filterPreset: ${ALLOWED_FILTERS.join(', ')}. Allowed genreKey: ${ALLOWED_GENRES.join(', ')}. Allowed speed: 0.5, 1, 1.5, 2.`,
        'Provide a concise session summary and 3 distinct Short concepts (hook overlay <= 36 chars, startSec/endSec within 0..durationSec, caption, hashtags, and why it works).',
      ]
        .filter(Boolean)
        .join('\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        { text: promptText },
        ...frames.map((f) => ({ inlineData: { mimeType: f.mimeType, data: f.data } })),
      ];

      const result = await ai.models.generateContent({
        model: AI_MODEL,
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              shorts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    hookOverlay: { type: Type.STRING },
                    startSec: { type: Type.NUMBER },
                    endSec: { type: Type.NUMBER },
                    filterPreset: { type: Type.STRING },
                    soundId: { type: Type.STRING },
                    speed: { type: Type.NUMBER },
                    genreKey: { type: Type.STRING },
                    caption: { type: Type.STRING },
                    hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                    viralScore: { type: Type.NUMBER },
                    rationale: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'title',
                    'hookOverlay',
                    'startSec',
                    'endSec',
                    'filterPreset',
                    'soundId',
                    'speed',
                    'genreKey',
                    'caption',
                    'hashtags',
                    'viralScore',
                    'rationale',
                  ],
                },
              },
            },
            required: ['summary', 'shorts'],
          },
        },
      });

      const parsed = parseJsonResponse<{ summary?: unknown; shorts?: unknown[] }>(result.text);
      const shorts = (Array.isArray(parsed.shorts) ? parsed.shorts : []).slice(0, 4).map((s, idx) => {
        const item = (s ?? {}) as Record<string, unknown>;
        const startSec =
          typeof item.startSec === 'number' ? Math.max(0, Math.min(15, Math.round(item.startSec))) : 0;
        const endSec =
          typeof item.endSec === 'number'
            ? Math.max(startSec + 5, Math.min(30, Math.round(item.endSec)))
            : 15;
        const hashtags = (Array.isArray(item.hashtags) ? item.hashtags : [])
          .map((tag) => sanitizeText(tag, 32).replace(/\s+/g, ''))
          .filter(Boolean)
          .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
          .slice(0, 5);
        return {
          id: sanitizeText(item.id, 32) || `live_short_${idx + 1}`,
          title: sanitizeText(item.title, 70) || `LIVE Highlight #${idx + 1}`,
          hookOverlay: sanitizeText(item.hookOverlay, 48),
          startSec,
          endSec,
          filterPreset: clampFilter(item.filterPreset),
          soundId: clampSoundId(item.soundId, validTrackIds),
          speed: clampSpeed(item.speed),
          genreKey: clampGenre(item.genreKey),
          caption: sanitizeText(item.caption, 200),
          hashtags,
          viralScore:
            typeof item.viralScore === 'number'
              ? Math.max(70, Math.min(99, Math.round(item.viralScore)))
              : 89,
          rationale: sanitizeText(item.rationale, 180),
        };
      });

      res.json({
        summary: sanitizeText(parsed.summary, 280),
        shorts,
      });
    } catch (err) {
      const { status, message } = extractUpstreamError(err);
      res.status(status).json({ error: message });
    }
  });

  /**
   * 4. AI LIVE Assistant — Non-blocking real-time stream analysis, prompts, framing & moderation
   */
  app.post('/api/ai/live-assistant', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'TikNP AI LIVE Copilot requires GEMINI_API_KEY configured on the server.',
      });
      return;
    }

    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const frames = sanitizeFrames(body.frames);
      const sessionTitle = sanitizeText(body.sessionTitle, 140) || 'LIVE Broadcast';
      const category = sanitizeText(body.category, 40) || 'Entertainment';
      const filterPreset = clampFilter(body.filterPreset);
      const isPkActive = Boolean(body.isPkActive);
      const hostScore = typeof body.hostScore === 'number' ? Math.round(body.hostScore) : 0;
      const opponentScore = typeof body.opponentScore === 'number' ? Math.round(body.opponentScore) : 0;
      const viewerCount = typeof body.viewerCount === 'number' ? Math.round(body.viewerCount) : 0;
      const elapsedSec = typeof body.elapsedSec === 'number' ? Math.round(body.elapsedSec) : 0;

      const rawChat = Array.isArray(body.recentChat) ? body.recentChat.slice(-15) : [];
      const chatMessages = rawChat
        .map((c) => {
          const item = (c ?? {}) as Record<string, unknown>;
          return {
            senderName: sanitizeText(item.senderName, 32),
            message: sanitizeText(item.message, 160),
            isGift: Boolean(item.isGift),
          };
        })
        .filter((c) => c.senderName && c.message);

      const promptText = [
        'You are TikNP AI LIVE Copilot assisting a creator discreetly during a live broadcast.',
        `Stream: "${sessionTitle}" | Category: ${category} | Current Look: ${filterPreset} | Viewers: ${viewerCount} | Elapsed: ${elapsedSec}s${isPkActive ? ` | PK BATTLE ACTIVE (Host ${hostScore} vs Opponent ${opponentScore})` : ''}.`,
        chatMessages.length > 0
          ? `Recent live chat:\n${chatMessages.map((m) => `@${m.senderName}${m.isGift ? ' [GIFT]' : ''}: ${m.message}`).join('\n')}`
          : 'Recent live chat: (quiet so far)',
        `Allowed recommendedFilter values: ${ALLOWED_FILTERS.join(', ')}.`,
        'Provide concise, high-signal suggestions: 2 catchy LIVE titles, 1 pinned notice, 1 overlay text, 2 audience engagement questions, 1 camera/lighting tip (if frame provided, reference lighting/framing directly), 1 live subtitle/topic cue, whether a highlight moment should be bookmarked now, and flag ONLY genuinely abusive/spam/harassing chat messages in moderationAlerts (empty array if chat is respectful).',
      ].join('\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        { text: promptText },
        ...frames.slice(0, 2).map((f) => ({ inlineData: { mimeType: f.mimeType, data: f.data } })),
      ];

      const result = await ai.models.generateContent({
        model: AI_MODEL,
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sceneSummary: { type: Type.STRING },
              suggestedTitles: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestedPinnedNotice: { type: Type.STRING },
              suggestedOverlay: { type: Type.STRING },
              audiencePrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
              framingLightingTip: { type: Type.STRING },
              liveCaptionCue: { type: Type.STRING },
              recommendedFilter: { type: Type.STRING },
              highlightDetected: {
                type: Type.OBJECT,
                properties: {
                  detected: { type: Type.BOOLEAN },
                  label: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ['detected', 'label', 'reason'],
              },
              moderationAlerts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    senderName: { type: Type.STRING },
                    message: { type: Type.STRING },
                    severity: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: ['senderName', 'message', 'severity', 'reason'],
                },
              },
            },
            required: [
              'sceneSummary',
              'suggestedTitles',
              'suggestedPinnedNotice',
              'suggestedOverlay',
              'audiencePrompts',
              'framingLightingTip',
              'liveCaptionCue',
              'recommendedFilter',
              'highlightDetected',
              'moderationAlerts',
            ],
          },
        },
      });

      const parsed = parseJsonResponse<Record<string, unknown>>(result.text);
      const rawHl = (parsed.highlightDetected ?? {}) as Record<string, unknown>;
      const rawAlerts = Array.isArray(parsed.moderationAlerts) ? parsed.moderationAlerts : [];

      res.json({
        sceneSummary: sanitizeText(parsed.sceneSummary, 200),
        suggestedTitles: (Array.isArray(parsed.suggestedTitles) ? parsed.suggestedTitles : [])
          .map((x) => sanitizeText(x, 80))
          .filter(Boolean)
          .slice(0, 3),
        suggestedPinnedNotice: sanitizeText(parsed.suggestedPinnedNotice, 100),
        suggestedOverlay: sanitizeText(parsed.suggestedOverlay, 48),
        audiencePrompts: (Array.isArray(parsed.audiencePrompts) ? parsed.audiencePrompts : [])
          .map((x) => sanitizeText(x, 120))
          .filter(Boolean)
          .slice(0, 3),
        framingLightingTip: sanitizeText(parsed.framingLightingTip, 160),
        liveCaptionCue: sanitizeText(parsed.liveCaptionCue, 140),
        recommendedFilter: clampFilter(parsed.recommendedFilter),
        highlightDetected: {
          detected: Boolean(rawHl.detected),
          label: sanitizeText(rawHl.label, 60) || 'Peak Moment',
          reason: sanitizeText(rawHl.reason, 140),
        },
        moderationAlerts: rawAlerts.slice(0, 4).map((a) => {
          const item = (a ?? {}) as Record<string, unknown>;
          const sev = sanitizeText(item.severity, 12).toLowerCase();
          return {
            senderName: sanitizeText(item.senderName, 32),
            message: sanitizeText(item.message, 120),
            severity: sev === 'high' || sev === 'low' ? sev : 'medium',
            reason: sanitizeText(item.reason, 120),
          };
        }),
      });
    } catch (err) {
      const { status, message } = extractUpstreamError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`TikNP server listening on http://0.0.0.0:${port}`);
  });
}

createApp();
