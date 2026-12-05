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

export const platformApi = {
  getConfig: () => fetchJson<PlatformConfigResponse>('/api/v1/platform/config'),

  listLiveRooms: (category?: string) => {
    const qs = category ? `?category=${encodeURIComponent(category)}` : '';
    return fetchJson<{ rooms: ServerLiveRoomDto[] }>(`/api/v1/live/rooms${qs}`);
  },

  createLiveRoom: (payload: {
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
  }) =>
    fetchJson<{
      ok: boolean;
      room: ServerLiveRoomDto;
      ingestCredentials: {
        whipPublishUrl: string;
        whepPlaybackUrl: string;
        hlsPlaybackUrl: string;
        rtmpIngestServerUrl: string;
        streamKeyMasked: string;
        rawStreamKeyToken: string;
      };
    }>('/api/v1/live/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  transitionRoom: (
    roomId: string,
    payload: {
      nextState: string;
      actorUsername: string;
      verifiedPublisherConnected?: boolean;
      failureReason?: string;
    }
  ) =>
    fetchJson<{ ok: boolean; room: ServerLiveRoomDto }>(
      `/api/v1/live/rooms/${encodeURIComponent(roomId)}/transition`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  rotateStreamKey: (roomId: string, actorUsername: string) =>
    fetchJson<{
      ok: boolean;
      ingestCredentials: {
        whipPublishUrl: string;
        rtmpIngestServerUrl: string;
        streamKeyMasked: string;
        rawStreamKeyToken: string;
      };
    }>(`/api/v1/live/rooms/${encodeURIComponent(roomId)}/rotate-key`, {
      method: 'POST',
      body: JSON.stringify({ actorUsername }),
    }),

  probeMediaMtx: (payload: { host?: string; apiPort?: number; useTls?: boolean }) =>
    fetchJson<PlatformConfigResponse['mediaServer']>('/api/v1/live/mediamtx/probe', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listBattles: () => fetchJson<{ battles: CrossRoomPkBattleDto[] }>('/api/v1/battles'),

  createCrossRoomChallenge: (payload: {
    challengerRoomId: string;
    defenderRoomId: string;
    actorUsername: string;
    mode?: '1v1_standard' | 'gaming_blitz' | 'team_relay';
    durationSec?: number;
  }) =>
    fetchJson<{ ok: boolean; battle: CrossRoomPkBattleDto }>('/api/v1/battles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  scoreBattleGift: (
    battleId: string,
    payload: { eventId: string; roomId: string; senderUsername: string; coins: number }
  ) =>
    fetchJson<{
      ok: boolean;
      accepted: boolean;
      duplicate: boolean;
      pointsAwarded: number;
      multiplier: number;
      battle: CrossRoomPkBattleDto;
    }>(`/api/v1/battles/${encodeURIComponent(battleId)}/score`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listRecordings: (creator?: string) => {
    const qs = creator ? `?creator=${encodeURIComponent(creator)}` : '';
    return fetchJson<{ recordings: VerifiedRecordingDto[] }>(`/api/v1/recordings${qs}`);
  },

  registerRecording: (payload: {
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
  }) =>
    fetchJson<{ ok: boolean; recording: VerifiedRecordingDto }>('/api/v1/recordings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addHighlight: (id: string, atSec: number, label: string) =>
    fetchJson<{ ok: boolean; recording: VerifiedRecordingDto }>(
      `/api/v1/recordings/${encodeURIComponent(id)}/highlights`,
      { method: 'POST', body: JSON.stringify({ atSec, label }) }
    ),

  updateTrim: (id: string, clipStartSec: number, clipEndSec: number) =>
    fetchJson<{ ok: boolean; recording: VerifiedRecordingDto }>(
      `/api/v1/recordings/${encodeURIComponent(id)}/trim`,
      { method: 'PATCH', body: JSON.stringify({ clipStartSec, clipEndSec }) }
    ),

  deleteRecording: (id: string) =>
    fetchJson<{ ok: boolean }>(`/api/v1/recordings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Admin API (always accepts memory-only bearer token, never persisted)
  adminStatus: (token?: string) =>
    fetchJson<{
      configured: boolean;
      source: string | null;
      authenticated: boolean;
      actor: string | null;
    }>('/api/v1/admin/status', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),

  adminBootstrap: (passcode: string) =>
    fetchJson<{ ok: boolean; token: string; expiresAt: string }>('/api/v1/admin/bootstrap', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  adminLogin: (passcode: string) =>
    fetchJson<{ ok: boolean; token: string; expiresAt: string }>('/api/v1/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  adminLogout: (token: string) =>
    fetchJson<{ ok: boolean }>('/api/v1/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),

  adminOverview: (token: string) =>
    fetchJson<{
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
        totalGrossCoins: number;
        totalCreatorCreditedCoins: number;
        totalPlatformFeeCoins: number;
        invariantBalanced: boolean;
      };
      flags: PlatformConfigResponse['featureList'];
      flagAudit: Array<{
        id: string;
        flagKey: string;
        previousValue: boolean;
        nextValue: boolean;
        actor: string;
        timestamp: string;
      }>;
      domainEvents: Array<{
        id: string;
        type: string;
        aggregateId: string;
        actor: string;
        timestamp: string;
      }>;
    }>('/api/v1/admin/overview', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  adminUpdateFlag: (token: string, key: string, enabled: boolean) =>
    fetchJson<{ ok: boolean }>(`/api/v1/admin/flags/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ enabled }),
    }),

  adminForceEndRoom: (token: string, roomId: string) =>
    fetchJson<{ ok: boolean }>(
      `/api/v1/admin/live/rooms/${encodeURIComponent(roomId)}/force-end`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }
    ),
};
