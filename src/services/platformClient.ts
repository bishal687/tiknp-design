export interface PlatformConfigResponse {
  version: string;
  aiConfigured: boolean;
  flags: Record<string, boolean>;
  featureList: Array<{
    key: string;
    label: string;
    description: string;
    enabled: boolean;
    category: string;
    environmentScope: string;
    updatedAt: string;
    updatedBy: string;
  }>;
  mediaServer: {
    reachable: boolean;
    provider: 'mediamtx';
    apiUrl: string;
    activePathsCount: number;
    activePathNames: string[];
    latencyMs: number | null;
    checkedAt: string;
    detail: string;
  };
  battleModes: Array<{
    id: '1v1_standard' | 'gaming_blitz' | 'team_relay';
    label: string;
    defaultDurationSec: number;
    scorePerCoin: number;
    surgeLastSec: number;
    surgeMultiplier: number;
  }>;
  financialPolicy: {
    coinPurchaseFeeRate: number;
    twentyPercentRuleStatus: string;
    unapprovedDeductionsActive: boolean;
  };
  giftManifestVersion: string;
}

export interface ServerLiveRoomDto {
  id: string;
  hostId: string;
  hostUsername: string;
  hostDisplayName: string;
  title: string;
  category: string;
  gameTag?: string;
  captureProvider: 'browser_camera' | 'browser_display' | 'obs_websocket' | 'external_rtmp';
  state: string;
  streamPath: string;
  maxParticipants: 1 | 2 | 4 | 6 | 9 | 16;
  giftGoalCurrent: number;
  giftGoalTarget: number;
  verifiedPublisherConnected: boolean;
  viewerCount: number;
  activeBattleId: string | null;
  streamKeyMasked: string;
  whepPlaybackUrl: string;
  hlsPlaybackUrl: string;
  createdAt: string;
  startedAt: string | null;
}

export interface CrossRoomPkBattleDto {
  id: string;
  mode: '1v1_standard' | 'gaming_blitz' | 'team_relay';
  state: string;
  challenger: {
    roomId: string;
    hostUsername: string;
    hostDisplayName: string;
    side: 'A';
    score: number;
    giftEventsCount: number;
    topContributorUsername: string | null;
  };
  defender: {
    roomId: string;
    hostUsername: string;
    hostDisplayName: string;
    side: 'B';
    score: number;
    giftEventsCount: number;
    topContributorUsername: string | null;
  };
  durationSec: number;
  startedAtMs: number | null;
  endsAtMs: number | null;
  completedAtMs: number | null;
  winnerSide: 'A' | 'B' | 'DRAW' | null;
  roundNumber: number;
}

export interface VerifiedRecordingDto {
  id: string;
  creatorUsername: string;
  roomId: string | null;
  title: string;
  gameCategory: string;
  captureSource: 'browser_display' | 'browser_camera' | 'obs_local';
  mimeType: string;
  durationSec: number;
  sizeBytes: number;
  localBlobKey: string;
  verified: boolean;
  retentionDays: number;
  highlights: Array<{ id: string; atSec: number; label: string; createdAt: string }>;
  clipStartSec: number;
  clipEndSec: number;
  publishedPostId: string | null;
  createdAt: string;
}

const STATIC_MODE = true;

const STATIC_CONFIG: PlatformConfigResponse = {
  version: '1.0.0-static',
  aiConfigured: false,
  flags: {
    live_enabled: true,
    gifts_enabled: true,
    pk_enabled: true,
    recordings_enabled: true,
    admin_enabled: false,
  },
  featureList: [],
  mediaServer: {
    reachable: false,
    provider: 'mediamtx',
    apiUrl: '',
    activePathsCount: 0,
    activePathNames: [],
    latencyMs: null,
    checkedAt: new Date(0).toISOString(),
    detail: 'Static build: no backend server connected.',
  },
  battleModes: [
    { id: '1v1_standard', label: '1v1 Standard', defaultDurationSec: 300, scorePerCoin: 1, surgeLastSec: 20, surgeMultiplier: 2 },
    { id: 'gaming_blitz', label: 'Gaming Blitz', defaultDurationSec: 180, scorePerCoin: 1, surgeLastSec: 20, surgeMultiplier: 2 },
    { id: 'team_relay', label: 'Team Relay', defaultDurationSec: 300, scorePerCoin: 1, surgeLastSec: 20, surgeMultiplier: 2 },
  ],
  financialPolicy: {
    coinPurchaseFeeRate: 0.1,
    twentyPercentRuleStatus: 'not_applied_static',
    unapprovedDeductionsActive: false,
  },
  giftManifestVersion: 'static-v1',
};

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await resp.json().catch(() => ({}))) as T & { error?: string };
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
}

export interface AdminOverviewDto {
  aiConfigured: boolean;
  mediaMtx: PlatformConfigResponse['mediaServer'];
  counts: {
    liveRoomsActive: number;
    totalRooms: number;
    activeBattles: number;
    enabledGifts: number;
    totalGifts: number;
    verifiedRecordings: number;
  };
  financialPolicy: PlatformConfigResponse['financialPolicy'];
  ledger: {
    count: number;
    invariantBalanced: boolean;
  };
  flags: PlatformConfigResponse['featureList'];
  flagAudit: Array<{
    key: string;
    enabled: boolean;
    updatedAt: string;
    updatedBy: string;
  }>;
  domainEvents: Array<{
    id: string;
    type: string;
    aggregateId: string;
    actor: string;
    timestamp: number;
  }>;
}

function staticUnavailable(name: string): never {
  throw new Error(`${name} is unavailable in the static deployment (no backend server).`);
}

export const platformApi = {
  getConfig: async () => (STATIC_MODE ? STATIC_CONFIG : fetchJson<PlatformConfigResponse>('/api/v1/platform/config')),

  listLiveRooms: async (_category?: string) =>
    STATIC_MODE ? { rooms: [] as ServerLiveRoomDto[] } : fetchJson<{ rooms: ServerLiveRoomDto[] }>(`/api/v1/live/rooms${_category ? `?category=${encodeURIComponent(_category)}` : ''}`),

  createLiveRoom: async (_payload: {
    hostId: string;
    hostUsername: string;
    hostDisplayName: string;
    followersCount: number;
    accountStatus: string;
    title: string;
    category: string;
    gameTag?: string;
    captureProvider: 'browser_camera' | 'browser_display' | 'obs_websocket' | 'external_rtmp';
    giftGoalTarget?: number;
    maxParticipants?: 1 | 2 | 4 | 6 | 9 | 16;
  }): Promise<{ ok: boolean; room: ServerLiveRoomDto; ingestCredentials: { whipPublishUrl: string; whepPlaybackUrl: string; hlsPlaybackUrl: string; rtmpIngestServerUrl: string; streamKeyMasked: string; rawStreamKeyToken: string } }> => staticUnavailable('Live room creation'),

  transitionRoom: async (
    _roomId: string,
    _payload: { nextState: string; actorUsername: string; verifiedPublisherConnected?: boolean; failureReason?: string }
  ): Promise<{ ok: boolean; room: ServerLiveRoomDto }> => staticUnavailable('Live room transition'),

  rotateStreamKey: async (
    _roomId: string,
    _actorUsername: string
  ): Promise<{
    ok: boolean;
    ingestCredentials: {
      whipPublishUrl: string;
      whepPlaybackUrl: string;
      hlsPlaybackUrl: string;
      rtmpIngestServerUrl: string;
      streamKeyMasked: string;
      rawStreamKeyToken: string;
    };
  }> => staticUnavailable('Stream key rotation'),

  probeMediaMtx: async (_payload: { host?: string; apiPort?: number; useTls?: boolean }) =>
    STATIC_MODE ? STATIC_CONFIG.mediaServer : fetchJson<PlatformConfigResponse['mediaServer']>('/api/v1/live/mediamtx/probe', { method: 'POST', body: JSON.stringify(_payload) }),

  listBattles: async () => (STATIC_MODE ? { battles: [] as CrossRoomPkBattleDto[] } : fetchJson<{ battles: CrossRoomPkBattleDto[] }>('/api/v1/battles')),

  createCrossRoomChallenge: async (_payload: {
    challengerRoomId: string;
    defenderRoomId: string;
    actorUsername: string;
    mode?: '1v1_standard' | 'gaming_blitz' | 'team_relay';
    durationSec?: number;
  }): Promise<{ ok: boolean; battle: CrossRoomPkBattleDto }> => staticUnavailable('Cross-room battle creation'),

  scoreBattleGift: async (
    _battleId: string,
    _payload: { eventId: string; roomId: string; senderUsername: string; coins: number }
  ): Promise<{ ok: boolean; battle: CrossRoomPkBattleDto }> => staticUnavailable('Battle gift scoring'),

  listRecordings: async (_creator?: string) =>
    STATIC_MODE ? { recordings: [] as VerifiedRecordingDto[] } : fetchJson<{ recordings: VerifiedRecordingDto[] }>(`/api/v1/recordings${_creator ? `?creator=${encodeURIComponent(_creator)}` : ''}`),

  registerRecording: async (_payload: {
    creatorUsername: string;
    roomId?: string | null;
    title: string;
    gameCategory: string;
    captureSource: 'browser_display' | 'browser_camera' | 'obs_local';
    mimeType: string;
    durationSec: number;
    sizeBytes: number;
    localBlobKey: string;
    highlights?: Array<{ id: string; atSec: number; label: string; createdAt: string }>;
  }): Promise<{ ok: boolean; recording: VerifiedRecordingDto }> => staticUnavailable('Recording registration'),

  addHighlight: async (_id: string, _atSec: number, _label: string): Promise<{ ok: boolean; recording: VerifiedRecordingDto }> =>
    staticUnavailable('Highlight save'),
  updateTrim: async (_id: string, _clipStartSec: number, _clipEndSec: number): Promise<{ ok: boolean; recording: VerifiedRecordingDto }> =>
    staticUnavailable('Trim save'),
  deleteRecording: async (_id: string): Promise<{ ok: boolean }> => staticUnavailable('Recording delete'),

  adminStatus: async (_token?: string) => ({ configured: false, source: null as string | null, authenticated: false, actor: null as string | null }),
  adminBootstrap: async (_passcode: string): Promise<{ ok: boolean; token: string; actor: string }> =>
    staticUnavailable('Admin bootstrap'),
  adminLogin: async (_passcode: string): Promise<{ ok: boolean; token: string; actor: string }> =>
    staticUnavailable('Admin login'),
  adminLogout: async (_token: string) => ({ ok: true }),
  adminOverview: async (_token: string): Promise<AdminOverviewDto> => staticUnavailable('Admin overview'),
  adminUpdateFlag: async (
    _token: string,
    _key: string,
    _enabled: boolean
  ): Promise<{ ok: boolean; flag: PlatformConfigResponse['featureList'][number] }> => staticUnavailable('Flag update'),
  adminForceEndRoom: async (_token: string, _roomId: string): Promise<{ ok: boolean; room: ServerLiveRoomDto }> =>
    staticUnavailable('Force end room'),
};
