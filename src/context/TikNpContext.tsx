import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthUiState,
  AutonomousGiftLogRecord,
  AutonomousGiftRule,
  AutonomousGiftSendSuccessEvent,
  BackendHealthReport,
  ChatMessage,
  CoinPackage,
  Conversation,
  CreatorCoinAccount,
  CreatorGender,
  CreatorProfile,
  ExpenseGiftPackage,
  Gift3DArchetype,
  GiftCategory,
  GiftCelebrationEvent,
  GiftHistoryRecord,
  GiftItem,
  GiftRarity,
  LiveChatMessage,
  LivePkBattle,
  LivePoll,
  LiveSession,
  LiveStageParticipant,
  LiveStageRules,
  NotificationCategory,
  NotificationItem,
  PaymentProvider,
  PkBattleHistoryRecord,
  PortHealthStatus,
  PostComment,
  SupporterEntry,
  TikNpThemeMode,
  UserPreferencesState,
  VideoPost,
  WalletTransaction,
} from '../types/tiknp';
import {
  COIN_PACKAGES,
  createSeedChatMessages,
  createSeedComments,
  createSeedConversations,
  createSeedCreatorCoinAccounts,
  createSeedGiftHistory,
  createSeedNotifications,
  createSeedPosts,
  createSeedWalletTransactions,
  DEFAULT_GENRE_AFFINITY,
  DEFAULT_USER_PREFERENCES,
  DEMO_VIDEO_URL,
  EXPENSE_GIFT_PACKAGES,
  GIFT_CATALOG,
  GIFT_CATEGORIES,
  INITIAL_LIVE_CHAT,
  INITIAL_SUPPORTERS,
  inferGiftArchetype,
  MY_USER_ID,
  resolveCreatorGender,
  resolveGiftCategory,
  SEED_CREATORS,
  SEED_LIVE_SESSIONS,
} from '../data/seedData';
import {
  BONUS_PROMO_DURATION_MS,
  computeCoinPurchaseBreakdown,
  computeDualBucketGiftSpend,
  getBonusPromoWindowStatus,
  MAX_GIFT_COINS,
} from '../engine/businessRules';
import {
  computeGiftCoinSplit,
  computePkPoints,
  DEFAULT_STAGE_RULES,
  evaluateStageJoinEligibility,
  MAX_STAGE_SEATS,
  PK_RULES,
  RankedLiveMeta,
  RankedPostMeta,
  rankFollowingPosts,
  rankForYouPosts,
  rankLiveSessions,
} from '../engine/tiknpAlgorithms';
import { giftAnimationEngine, useGiftAnimationQueue } from '../engine/GiftAnimationEngine';
import { festivalGiftEngine } from '../engine/FestivalGiftEngine';
import { festivalRitualEngine, festiveThemeEngine } from '../engine/FestivalRitualEngine';
import { liveBattleFeed } from '../engine/liveBattleFeed';
import {
  buildFestivalAutoRuleInput,
  computeDailyAutoSpentCoins,
  createDefaultSeedAutoGiftRules,
  createSeedAutonomousGiftLogs,
  evaluateAutonomousRuleForDate,
  findNextAdDateForBsDay,
  parseIsoDateLocal,
  resolveNextTriggerDateIso,
  syncAutonomousRulesToServer,
  toIsoDateKey,
} from '../services/autonomousGiftEngine';
import { giftScheduler } from '../services/giftScheduler';
import { triggerHaptic } from '../services/tiknpEffects';
import { UpcomingNepaliFestival } from '../utils/nepaliCalendar';

const STORAGE_KEY = 'tiknp_web_state_v1';

interface PersistedTikNpState {
  preferences: UserPreferencesState;
  creators: CreatorProfile[];
  creatorCoinAccounts: Record<string, CreatorCoinAccount>;
  genreAffinity: Record<string, number>;
  creatorAffinity: Record<string, number>;
  posts: VideoPost[];
  comments: PostComment[];
  liveSessions: LiveSession[];
  liveChats: Record<string, LiveChatMessage[]>;
  supportersByRoom: Record<string, SupporterEntry[]>;
  pkBattleHistory: PkBattleHistoryRecord[];
  walletTransactions: WalletTransaction[];
  giftHistory: GiftHistoryRecord[];
  customGifts: GiftItem[];
  autonomousGiftRules: AutonomousGiftRule[];
  autonomousGiftLogs: AutonomousGiftLogRecord[];
  conversations: Conversation[];
  chatMessages: ChatMessage[];
  notifications: NotificationItem[];
  registeredAccounts: Record<string, { email: string; displayName: string; username: string; passwordHash: string }>;
}

function buildInitialState(): PersistedTikNpState {
  const now = Date.now();
  const liveChats: Record<string, LiveChatMessage[]> = {};
  const supportersByRoom: Record<string, SupporterEntry[]> = {};
  for (const s of SEED_LIVE_SESSIONS) {
    liveChats[s.id] = [...INITIAL_LIVE_CHAT];
    supportersByRoom[s.id] = [...INITIAL_SUPPORTERS];
  }
  return {
    preferences: DEFAULT_USER_PREFERENCES,
    creators: SEED_CREATORS,
    creatorCoinAccounts: createSeedCreatorCoinAccounts(now),
    genreAffinity: { ...DEFAULT_GENRE_AFFINITY },
    creatorAffinity: { c1: 3, c2: 3, c3: 2 },
    posts: createSeedPosts(now),
    comments: createSeedComments(now),
    liveSessions: SEED_LIVE_SESSIONS.map((s) => ({
      ...s,
      stageRules: s.stageRules ?? { ...DEFAULT_STAGE_RULES },
      pendingRequests: s.pendingRequests ?? [],
    })),
    liveChats,
    supportersByRoom,
    pkBattleHistory: [
      {
        id: 'pk_hist_1',
        sessionId: 'live_1',
        hostName: 'Sita Gurung',
        hostUsername: 'sita_pokhara',
        opponentName: 'Prakash Gandharba',
        opponentUsername: 'sarangi_sessions',
        hostScore: 1840,
        opponentScore: 1520,
        winnerSide: 'host',
        durationSec: 180,
        totalCoins: 3360,
        topContributor: 'aarav_ktm',
        endedAt: now - 3600_000 * 5,
      },
      {
        id: 'pk_hist_2',
        sessionId: 'live_2',
        hostName: 'Prakash Gandharba',
        hostUsername: 'sarangi_sessions',
        opponentName: 'Roshni & Niraj',
        opponentUsername: 'ktm_comedy_club',
        hostScore: 1290,
        opponentScore: 1610,
        winnerSide: 'opponent',
        durationSec: 180,
        totalCoins: 2900,
        topContributor: 'momo_dai',
        endedAt: now - 3600_000 * 18,
      },
    ],
    walletTransactions: createSeedWalletTransactions(now),
    giftHistory: createSeedGiftHistory(now),
    customGifts: [],
    autonomousGiftRules: createDefaultSeedAutoGiftRules(new Date(now)),
    autonomousGiftLogs: createSeedAutonomousGiftLogs(new Date(now)),
    conversations: createSeedConversations(now),
    chatMessages: createSeedChatMessages(now),
    notifications: createSeedNotifications(now),
    registeredAccounts: {
      'aarav@tiknp.np': {
        email: 'aarav@tiknp.np',
        displayName: 'Aarav Shrestha',
        username: 'aarav_ktm',
        passwordHash: 'tiknp123',
      },
    },
  };
}

function loadPersistedState(): PersistedTikNpState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedTikNpState>;
    const fallback = buildInitialState();
    const hydratedLiveSessions =
      Array.isArray(parsed.liveSessions) && parsed.liveSessions.length > 0
        ? parsed.liveSessions.map((s) => {
            const seedMatch = fallback.liveSessions.find((fs) => fs.id === s.id);
            if (!seedMatch) {
              return {
                ...s,
                stageRules: s.stageRules ?? { ...DEFAULT_STAGE_RULES },
                pendingRequests: s.pendingRequests ?? [],
              };
            }
            return {
              ...seedMatch,
              ...s,
              templateId: s.templateId ?? seedMatch.templateId,
              filterPreset: s.filterPreset ?? seedMatch.filterPreset,
              pinnedNotice: s.pinnedNotice !== undefined ? s.pinnedNotice : seedMatch.pinnedNotice,
              pkBattle: s.pkBattle !== undefined ? s.pkBattle : seedMatch.pkBattle,
              activePoll: s.activePoll !== undefined ? s.activePoll : seedMatch.activePoll,
              stageRules: s.stageRules ?? seedMatch.stageRules ?? { ...DEFAULT_STAGE_RULES },
              pendingRequests: s.pendingRequests ?? [],
            };
          })
        : fallback.liveSessions;

    const hydratedCreators =
      Array.isArray(parsed.creators) && parsed.creators.length > 0
        ? [
            ...parsed.creators.map((c) => {
              const seedMatch = fallback.creators.find((fc) => fc.id === c.id);
              return {
                ...c,
                gender: c.gender ?? seedMatch?.gender ?? resolveCreatorGender(c.username, fallback.creators),
              };
            }),
            ...fallback.creators.filter(
              (fc) => !parsed.creators!.some((pc) => pc.id === fc.id)
            ),
          ]
        : fallback.creators;

    const hydratedGiftHistory = Array.isArray(parsed.giftHistory)
      ? parsed.giftHistory.map((gh) => ({
          ...gh,
          giftCategory: gh.giftCategory ?? resolveGiftCategory(gh.giftName, gh.coinCost),
          recipientGender:
            gh.recipientGender ?? resolveCreatorGender(gh.peerUsername, hydratedCreators),
        }))
      : fallback.giftHistory;

    const rawThemeKey = parsed.preferences?.themeKey as string | undefined;
    const safeThemeKey: TikNpThemeMode =
      rawThemeKey === TikNpThemeMode.NEPALI_FESTIVE
        ? TikNpThemeMode.NEPALI_FESTIVE
        : TikNpThemeMode.DARK;

    const mergedRawPrefs = {
      ...fallback.preferences,
      ...(parsed.preferences ?? {}),
      themeKey: safeThemeKey,
    };
    const totalBal = Math.max(0, Math.round(mergedRawPrefs.coinBalance ?? 0));
    const bonusBal = Math.min(
      totalBal,
      Math.max(
        0,
        Math.round(
          parsed.preferences?.bonusCoinBalance ??
            fallback.preferences.bonusCoinBalance ??
            0
        )
      )
    );
    const purchasedBal = Math.max(
      0,
      Math.round(
        parsed.preferences?.purchasedCoinBalance ?? Math.max(0, totalBal - bonusBal)
      )
    );
    const reconciledTotalBal = purchasedBal + bonusBal;
    const promoStart =
      parsed.preferences?.bonusPromoStartedAt ??
      fallback.preferences.bonusPromoStartedAt ??
      Date.now();
    const promoEnd =
      parsed.preferences?.bonusPromoExpiresAt ??
      fallback.preferences.bonusPromoExpiresAt ??
      promoStart + BONUS_PROMO_DURATION_MS;
    const totalCreatorEarned = Math.max(0, Math.round(mergedRawPrefs.creatorEarnedCoins ?? 0));
    const creatorBonus = Math.min(
      totalCreatorEarned,
      Math.max(
        0,
        Math.round(
          parsed.preferences?.creatorBonusEarnedCoins ??
            fallback.preferences.creatorBonusEarnedCoins ??
            0
        )
      )
    );
    const creatorWithdrawable = Math.max(
      0,
      Math.round(
        parsed.preferences?.creatorWithdrawableCoins ??
          Math.max(0, totalCreatorEarned - creatorBonus)
      )
    );

    const hydratedCreatorAccounts: Record<string, CreatorCoinAccount> = {};
    const mergedAccounts = {
      ...fallback.creatorCoinAccounts,
      ...(parsed.creatorCoinAccounts ?? {}),
    };
    for (const [k, acc] of Object.entries(mergedAccounts)) {
      const bonusPart = Math.max(0, acc.nonWithdrawableBonusCoins ?? 0);
      const withdrawPart = Math.max(
        0,
        acc.withdrawableEarnedCoins ?? Math.max(0, acc.netEarnedCoins - bonusPart)
      );
      hydratedCreatorAccounts[k] = {
        ...acc,
        withdrawableEarnedCoins: withdrawPart,
        nonWithdrawableBonusCoins: bonusPart,
      };
    }

    return {
      preferences: {
        ...mergedRawPrefs,
        coinBalance: reconciledTotalBal,
        purchasedCoinBalance: purchasedBal,
        bonusCoinBalance: bonusBal,
        bonusPromoStartedAt: promoStart,
        bonusPromoExpiresAt: promoEnd,
        creatorWithdrawableCoins: creatorWithdrawable,
        creatorBonusEarnedCoins: creatorBonus,
      },
      creators: hydratedCreators,
      creatorCoinAccounts: hydratedCreatorAccounts,
      genreAffinity: { ...fallback.genreAffinity, ...(parsed.genreAffinity ?? {}) },
      creatorAffinity: { ...fallback.creatorAffinity, ...(parsed.creatorAffinity ?? {}) },
      posts: Array.isArray(parsed.posts) && parsed.posts.length > 0 ? parsed.posts : fallback.posts,
      comments: Array.isArray(parsed.comments) ? parsed.comments : fallback.comments,
      liveSessions: hydratedLiveSessions,
      liveChats: parsed.liveChats ?? fallback.liveChats,
      supportersByRoom: parsed.supportersByRoom ?? fallback.supportersByRoom,
      pkBattleHistory: Array.isArray(parsed.pkBattleHistory)
        ? parsed.pkBattleHistory
        : fallback.pkBattleHistory,
      walletTransactions: Array.isArray(parsed.walletTransactions) ? parsed.walletTransactions : fallback.walletTransactions,
      giftHistory: hydratedGiftHistory,
      customGifts: Array.isArray(parsed.customGifts) ? parsed.customGifts : [],
      autonomousGiftRules:
        Array.isArray(parsed.autonomousGiftRules) && parsed.autonomousGiftRules.length > 0
          ? [
              ...parsed.autonomousGiftRules,
              ...fallback.autonomousGiftRules.filter(
                (fr) =>
                  (Boolean(fr.batchId) &&
                    !parsed.autonomousGiftRules!.some((pr) => pr.id === fr.id || pr.batchId === fr.batchId)) ||
                  (fr.triggerMode === 'bs_festival' &&
                    !parsed.autonomousGiftRules!.some(
                      (pr) => pr.id === fr.id || (pr.festivalId && pr.festivalId === fr.festivalId && pr.giftId === fr.giftId)
                    ))
              ),
            ]
          : fallback.autonomousGiftRules,
      autonomousGiftLogs:
        Array.isArray(parsed.autonomousGiftLogs) && parsed.autonomousGiftLogs.length > 0
          ? [
              ...parsed.autonomousGiftLogs,
              ...fallback.autonomousGiftLogs.filter(
                (fl) => !parsed.autonomousGiftLogs!.some((pl) => pl.id === fl.id)
              ),
            ]
          : fallback.autonomousGiftLogs,
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : fallback.conversations,
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : fallback.chatMessages,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : fallback.notifications,
      registeredAccounts: parsed.registeredAccounts ?? fallback.registeredAccounts,
    };
  } catch {
    return buildInitialState();
  }
}

export interface ToastMessage {
  id: number;
  text: string;
}

interface TikNpContextValue {
  state: PersistedTikNpState;
  preferences: UserPreferencesState;
  authUiState: AuthUiState;
  toast: ToastMessage | null;
  latestGiftCelebration: GiftCelebrationEvent | null;
  pendingGiftQueueCount: number;
  clearGiftCelebration: () => void;
  latestAutonomousGiftSend: AutonomousGiftSendSuccessEvent | null;
  clearAutonomousGiftSend: () => void;
  backendHealth: BackendHealthReport;
  isProbingBackend: boolean;
  isProcessingPayment: boolean;
  publishedPosts: VideoPost[];
  followingPosts: VideoPost[];
  rankedForYouFeed: RankedPostMeta[];
  rankedFollowingFeed: RankedPostMeta[];
  rankedLiveSessions: RankedLiveMeta[];
  draftPosts: VideoPost[];
  myPublishedPosts: VideoPost[];
  savedPosts: VideoPost[];
  likedPosts: VideoPost[];
  unreadMessagesCount: number;
  unreadNotificationsCount: number;
  unreadTotalCount: number;
  getCreatorCoinAccount: (username: string) => CreatorCoinAccount | null;
  showMessage: (msg: string) => void;
  clearToast: () => void;

  // Theme & Settings
  festiveThemeOverrideId: string | null;
  setFestiveThemeOverrideId: (festivalId: string | null) => void;
  setThemeMode: (mode: TikNpThemeMode) => void;
  toggleHideBalance: () => void;
  updateProfile: (
    displayName: string,
    username: string,
    bio: string,
    location: string,
    socialLinks?: { facebookUrl?: string; youtubeUrl?: string; websiteUrl?: string }
  ) => void;
  updatePrivacyAndPrefs: (patch: Partial<UserPreferencesState>) => void;
  resetDemoData: () => void;
  deactivateAccountTemporarily: () => void;
  permanentlyDeleteAccount: () => void;

  // Auth
  clearAuthNotice: () => void;
  authenticateUser: (params: {
    isSignUp: boolean;
    email: string;
    password: string;
    displayName?: string;
    username?: string;
    asGuest?: boolean;
  }) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<boolean>;
  confirmPasswordReset: (email: string, token: string, newPassword: string) => Promise<boolean>;
  verifyEmailCode: (email: string, code: string) => Promise<boolean>;
  signInSocialDemo: (provider: 'Google' | 'Facebook') => Promise<boolean>;
  signOut: () => void;

  // Feed & Interactions
  toggleLike: (postId: string) => void;
  toggleSave: (postId: string) => void;
  incrementShare: (postId: string) => void;
  addComment: (postId: string, text: string, parentCommentId?: string | null) => void;
  toggleCommentLike: (commentId: string) => void;
  toggleFollow: (creatorId: string) => void;
  blockCreator: (creatorId: string) => void;
  unblockCreator: (creatorId: string) => void;
  reportContent: (targetLabel: string, reason: string) => void;

  // Create & Studio
  publishOrSavePost: (params: {
    caption: string;
    hashtags: string[];
    soundTitle: string;
    soundArtist: string;
    genreKey: string;
    visibility: string;
    durationSec: number;
    videoUri: string | null;
    filterPreset?: string;
    textOverlay?: string;
    isDraft: boolean;
    isTemporary?: boolean;
    existingPostId?: string;
  }) => VideoPost;
  deletePost: (postId: string) => void;

  // Wallet & Gifts
  purchaseCoins: (pkg: CoinPackage, provider: PaymentProvider) => Promise<boolean>;
  sendGift: (params: {
    gift: GiftItem;
    recipientName: string;
    recipientUsername: string;
    recipientGender?: CreatorGender;
    liveSessionId?: string;
    pkSide?: 'host' | 'opponent';
    quantity?: number;
    message?: string;
  }) => boolean;
  sendGiftPackage: (params: {
    pkg: ExpenseGiftPackage;
    recipientName: string;
    recipientUsername: string;
    recipientGender?: CreatorGender;
    liveSessionId?: string;
    pkSide?: 'host' | 'opponent';
    message?: string;
  }) => boolean;
  addCustomGift: (input: {
    name: string;
    emoji: string;
    coinCost: number;
    category: GiftCategory;
    tier: 'short_feed' | 'live_premium';
    archetype: Gift3DArchetype;
    accentHex: string;
    description?: string;
  }) => GiftItem;
  removeCustomGift: (giftId: string) => void;
  triggerAutonomousGiftDispatchNow: (ruleId: string) => boolean;
  toggleAutonomousRuleStatus: (ruleId: string) => void;
  scheduleBatchGifts: (params: {
    title: string;
    creatorIds: string[];
    gift: GiftItem;
    quantity: number;
    recurrence: 'weekly' | 'monthly' | 'yearly';
    startDateIso: string;
    sendTimeLocal: string;
    note?: string;
    triggerMode?: AutonomousGiftRule['triggerMode'];
  }) => { ok: boolean; count: number; totalCoinsPerCycle: number };
  toggleBatchGroupStatus: (batchId: string) => void;
  dispatchBatchGroupNow: (batchId: string) => number;
  armFestivalAutoGift: (
    festival: UpcomingNepaliFestival,
    creator?: CreatorProfile,
    customGift?: GiftItem,
    sendTimeLocal?: string
  ) => { ok: boolean; alreadyArmed: boolean; ruleId: string; ruleTitle: string };
  scheduleFestiveBundleStaggered: (
    bundleId: string,
    creator?: CreatorProfile
  ) => { ok: boolean; stepsCount: number; totalCoins: number; bundleName: string };
  evaluateDueAutonomousRulesForDate: (
    evalDate?: Date,
    options?: { ignoreTimeWindow?: boolean; festivalIdFilter?: string }
  ) => number;
  simulateFestivalDateDispatch: (festival: UpcomingNepaliFestival) => number;

  // LIVE & Studio
  getLiveChat: (sessionId: string) => LiveChatMessage[];
  getSupporters: (sessionId: string) => SupporterEntry[];
  sendLiveChat: (sessionId: string, text: string) => void;
  startLiveBroadcast: (params: {
    title: string;
    category: string;
    giftGoalTarget: number;
    genreKey?: string;
    templateId?: string;
    filterPreset?: string;
    maxParticipants?: number;
    pinnedNotice?: string | null;
    startWithPk?: boolean;
  }) => LiveSession;
  endLiveBroadcast: (sessionId: string) => void;
  updateLiveRoomSettings: (
    sessionId: string,
    patch: Partial<
      Pick<
        LiveSession,
        'title' | 'giftGoalTarget' | 'templateId' | 'filterPreset' | 'pinnedNotice' | 'hostMicMuted' | 'slowChatMode' | 'category'
      >
    >
  ) => void;
  startPkBattle: (sessionId: string, opponent: CreatorProfile, durationSec?: number) => void;
  boostPkScore: (sessionId: string, side: 'host' | 'opponent', points: number) => void;
  triggerPkSurgeWindow: (sessionId: string) => void;
  completePkRound: (sessionId: string) => void;
  endPkBattle: (sessionId: string) => void;
  launchLivePoll: (sessionId: string, question: string, options: string[]) => void;
  voteLivePoll: (sessionId: string, optionIndex: number) => void;
  closeLivePoll: (sessionId: string) => void;
  triggerStudioSfx: (sessionId: string, label: string, emoji: string) => void;
  updateStageRules: (sessionId: string, patch: Partial<LiveStageRules>) => void;
  approveStageRequest: (sessionId: string, userId: string) => void;
  declineStageRequest: (sessionId: string, userId: string) => void;
  inviteCreatorToStage: (sessionId: string, creator: CreatorProfile) => void;
  removeStageParticipant: (sessionId: string, userId: string) => void;
  toggleParticipantMic: (sessionId: string, userId: string) => void;
  joinLiveStageAsGuest: (sessionId: string) => void;
  leaveLiveStage: (sessionId: string) => void;

  // Inbox & Notifications
  openOrCreateConversation: (creator: CreatorProfile) => Conversation;
  markConversationRead: (conversationId: string) => void;
  sendChatMessage: (conversationId: string, text: string) => void;
  sendDirectMediaShare: (targetCreator: CreatorProfile, shareText: string) => Conversation;
  toggleMuteConversation: (conversationId: string) => void;
  deleteConversation: (conversationId: string) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;

  // Backend Center
  updateBackendConfig: (patch: Partial<UserPreferencesState>) => void;
  applyBackendPreset: (preset: 'local' | 'lan' | 'staging' | 'prod', lanHost?: string) => void;
  probeBackendHealth: () => Promise<void>;
}

const TikNpContext = createContext<TikNpContextValue | null>(null);

function buildDefaultHealthReport(prefs: UserPreferencesState): BackendHealthReport {
  const scheme = prefs.backendUseTls ? 'https' : 'http';
  const wsScheme = prefs.backendUseTls ? 'wss' : 'ws';
  const host = prefs.backendHost || 'localhost';
  const ports: PortHealthStatus[] = [
    { service: 'NestJS REST API', port: prefs.apiPort, protocol: scheme.toUpperCase(), url: `${scheme}://${host}:${prefs.apiPort}/api/v1`, reachable: false, detail: 'Local preview mode active (run probe to test live host)' },
    { service: 'Socket.IO Realtime', port: prefs.wsPort, protocol: wsScheme.toUpperCase(), url: `${wsScheme}://${host}:${prefs.wsPort}`, reachable: false, detail: 'Live chat & stage events fallback to local state' },
    { service: 'MediaMTX WebRTC (WHIP/WHEP)', port: prefs.webrtcPort, protocol: scheme.toUpperCase(), url: `${scheme}://${host}:${prefs.webrtcPort}`, reachable: false, detail: 'Browser WebRTC/camera stage ready' },
    { service: 'MediaMTX HLS Playback', port: prefs.hlsPort, protocol: scheme.toUpperCase(), url: `${scheme}://${host}:${prefs.hlsPort}`, reachable: false, detail: 'HLS segment playback endpoint' },
    { service: 'MediaMTX RTSP Ingest', port: prefs.rtspPort, protocol: 'RTSP', url: `rtsp://${host}:${prefs.rtspPort}`, reachable: false, detail: 'Encoder ingest endpoint' },
    { service: 'MediaMTX RTMP Ingest', port: prefs.rtmpPort, protocol: 'RTMP', url: `rtmp://${host}:${prefs.rtmpPort}`, reachable: false, detail: 'OBS / Studio RTMP ingest' },
    { service: 'MediaMTX Control API', port: prefs.mediamtxApiPort, protocol: 'HTTP', url: `http://${host}:${prefs.mediamtxApiPort}/v3/paths/list`, reachable: false, detail: 'Stream path health control API' },
    { service: 'MinIO Object Storage', port: prefs.minioPort, protocol: scheme.toUpperCase(), url: `${scheme}://${host}:${prefs.minioPort}/minio/health/live`, reachable: false, detail: 'Short video & cover media bucket' },
  ];
  return {
    checkedAtEpochMs: Date.now(),
    apiReachable: false,
    socketConnected: false,
    socketStatusLabel: 'Local Preview Mode',
    webrtcReachable: false,
    hlsReachable: false,
    minioReachable: false,
    activePresetLabel: prefs.backendUseTls ? (host.includes('staging') ? 'Staging' : 'Production') : host === 'localhost' ? 'Localhost Dev' : 'Dev LAN',
    ports,
    summary: 'Running with local persistent seed & browser media preview. Configure a live TikNP backend host to probe or sync.',
  };
}

export const TikNpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedTikNpState>(() => loadPersistedState());
  const [authUiState, setAuthUiState] = useState<AuthUiState>({
    isSubmitting: false,
    errorMessage: null,
    infoMessage: null,
    pendingVerificationEmail: null,
    resetRequestedEmail: null,
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const giftQueueState = useGiftAnimationQueue();
  const latestGiftCelebration = giftQueueState.active;
  const pendingGiftQueueCount = giftQueueState.pendingCount;
  const [latestAutonomousGiftSend, setLatestAutonomousGiftSend] =
    useState<AutonomousGiftSendSuccessEvent | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isProbingBackend, setIsProbingBackend] = useState(false);
  const [backendHealth, setBackendHealth] = useState<BackendHealthReport>(() =>
    buildDefaultHealthReport(loadPersistedState().preferences)
  );
  const [festiveThemeOverrideId, setFestiveThemeOverrideId] = useState<string | null>(null);
  const autoDispatchedKeysRef = useRef<Set<string>>(new Set());

  const clearGiftCelebration = useCallback(() => {
    giftAnimationEngine.dismissCurrent();
  }, []);

  const clearAutonomousGiftSend = useCallback(() => {
    setLatestAutonomousGiftSend(null);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Apply user theme + Festive Theme Engine
  useEffect(() => {
    festiveThemeEngine.applyThemeToDocument(state.preferences.themeKey, {
      date: new Date(),
      festivalOverrideId: festiveThemeOverrideId,
      autoFestiveThemeEnabled: true,
    });
  }, [state.preferences.themeKey, festiveThemeOverrideId]);

  // 1-second PK Battle live countdown & light ambient battle momentum
  const hasActivePk = useMemo(
    () => state.liveSessions.some((s) => s.pkBattle?.isActive && s.pkBattle.status === 'active'),
    [state.liveSessions]
  );

  useEffect(() => {
    if (!hasActivePk) return;
    const interval = window.setInterval(() => {
      setState((prev) => {
        const newHistoryRecords: PkBattleHistoryRecord[] = [];
        const updatedSessions = prev.liveSessions.map((s) => {
          const pk = s.pkBattle;
          if (!pk || !pk.isActive || pk.status !== 'active') return s;
          const nextRem = Math.max(0, pk.remainingSec - 1);
          const inSurge = nextRem > 0 && nextRem <= (pk.surgeWindowSec ?? PK_RULES.SURGE_WINDOW_SEC);
          const surgeMult = inSurge ? pk.surgeMultiplier ?? PK_RULES.SURGE_MULTIPLIER : 1;
          const rivalBurst = nextRem > 0 && nextRem % 11 === 0 ? 45 * surgeMult : 0;
          const nextOppScore = pk.opponentScore + rivalBurst;
          if (nextRem === 0) {
            const winnerSide: 'host' | 'opponent' | 'draw' =
              pk.hostScore > nextOppScore ? 'host' : nextOppScore > pk.hostScore ? 'opponent' : 'draw';
            const nextStreak =
              winnerSide === 'host'
                ? (pk.hostWinStreak ?? 0) + 1
                : winnerSide === 'opponent'
                  ? 0
                  : pk.hostWinStreak ?? 0;
            const topSup = prev.supportersByRoom[s.id]?.[0]?.username ?? prev.preferences.myUsername;
            newHistoryRecords.push({
              id: `pk_hist_${Date.now()}_${s.id}`,
              sessionId: s.id,
              hostName: s.hostName,
              hostUsername: s.hostUsername,
              opponentName: pk.opponentName,
              opponentUsername: pk.opponentUsername,
              hostScore: pk.hostScore,
              opponentScore: nextOppScore,
              winnerSide,
              durationSec: pk.durationSec,
              totalCoins: pk.hostScore + nextOppScore,
              topContributor: topSup,
              endedAt: Date.now(),
            });
            return {
              ...s,
              pkBattle: {
                ...pk,
                opponentScore: nextOppScore,
                remainingSec: 0,
                status: 'ended' as const,
                winnerSide,
                hostWinStreak: nextStreak,
                endedAt: Date.now(),
              },
            };
          }
          return {
            ...s,
            pkBattle: {
              ...pk,
              opponentScore: nextOppScore,
              remainingSec: nextRem,
            },
          };
        });
        return {
          ...prev,
          liveSessions: updatedSessions,
          pkBattleHistory:
            newHistoryRecords.length > 0
              ? [...newHistoryRecords, ...prev.pkBattleHistory].slice(0, 30)
              : prev.pkBattleHistory,
        };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hasActivePk]);

  // Ambient real-time viewer likes & rival gift streaks broadcast to LiveInteractionLayer subscribers
  const liveRoomsSnapshotRef = useRef(state.liveSessions);
  const supportersSnapshotRef = useRef(state.supportersByRoom);
  useEffect(() => {
    liveRoomsSnapshotRef.current = state.liveSessions;
    supportersSnapshotRef.current = state.supportersByRoom;
  }, [state.liveSessions, state.supportersByRoom]);

  useEffect(() => {
    if (!hasActivePk) return;
    let tick = 0;
    const ambientTimer = window.setInterval(() => {
      tick += 1;
      const activePkRooms = liveRoomsSnapshotRef.current.filter(
        (s) => s.pkBattle?.isActive && s.pkBattle.status === 'active'
      );
      if (activePkRooms.length === 0) return;

      for (const room of activePkRooms) {
        const roomSupporters = supportersSnapshotRef.current[room.id] ?? INITIAL_SUPPORTERS;
        const pickedSupporter =
          roomSupporters[tick % Math.max(1, roomSupporters.length)] ?? {
            username: 'pokhara_fan',
            topGiftEmoji: '🌹',
          };
        if (tick % 2 === 1) {
          liveBattleFeed.publishLike({
            sessionId: room.id,
            senderUsername: pickedSupporter.username,
            side: tick % 4 === 1 ? 'host' : 'opponent',
            emoji: '❤️',
            countDelta: 1 + (tick % 3),
          });
        }
        if (tick % 4 === 0 && room.pkBattle) {
          const inSurgeNow =
            room.pkBattle.remainingSec > 0 &&
            room.pkBattle.remainingSec <= (room.pkBattle.surgeWindowSec ?? PK_RULES.SURGE_WINDOW_SEC);
          const mult = inSurgeNow
            ? room.pkBattle.surgeMultiplier ?? PK_RULES.SURGE_MULTIPLIER
            : 1;
          liveBattleFeed.publishGiftStreak({
            sessionId: room.id,
            senderUsername: pickedSupporter.username,
            giftEmoji: pickedSupporter.topGiftEmoji || '🌹',
            giftName: 'Laligurans Rose',
            coins: 45,
            pointsDelta: 45 * mult,
            side: tick % 8 === 0 ? 'opponent' : 'host',
            pkMultiplier: mult,
          });
        }
      }
    }, 2800);
    return () => window.clearInterval(ambientTimer);
  }, [hasActivePk]);

  const showMessage = useCallback((text: string) => {
    setToast({ id: Date.now(), text });
  }, []);

  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Listen to GiftScheduler daily quota limit events and emit user-friendly responsible gifting alerts
  useEffect(() => {
    return giftScheduler.onQuotaLimitReached((event) => {
      const { type, status } = event;
      const isNepali = (state.preferences.language || '').toLowerCase().startsWith('ne');
      const limitStr = status.dailyLimitCoins.toLocaleString();
      const usedStr = status.usedCoins.toLocaleString();
      const notifId = `quota_limit_${status.userId}_${status.dateKey}`;

      const toastMsg = isNepali
        ? type === 'limit_blocked'
          ? `दैनिक उपहार सीमा (${limitStr} 🪙) पूरा भयो — जिम्मेवार प्रयोगका लागि आजका थप उपहार रोकिएका छन्।`
          : `आजको दैनिक उपहार सीमा (${usedStr}/${limitStr} 🪙) पूरा भयो। जिम्मेवार उपहार प्रयोगका लागि धन्यवाद!`
        : type === 'limit_blocked'
          ? `Daily gifting quota (${limitStr} 🪙) reached for today — further gifts paused to encourage responsible usage.`
          : `You've reached today's responsible gifting limit (${usedStr}/${limitStr} 🪙). Come back tomorrow or manage your quota in Wallet.`;

      triggerHaptic('tap', state.preferences.hapticsEnabled);
      showMessage(toastMsg);

      setState((prev) => {
        const alreadyHasTodayNotif = prev.notifications.some((n) => n.id === notifId);
        if (alreadyHasTodayNotif && type === 'limit_reached') {
          return prev;
        }
        const entry: NotificationItem = {
          id: alreadyHasTodayNotif ? `${notifId}_${Date.now()}` : notifId,
          category: NotificationCategory.MENTIONS,
          actorId: 'system_quota',
          actorName: 'TikNP Gift Guard',
          actorUsername: prev.preferences.myUsername,
          message: isNepali
            ? `दैनिक उपहार सीमा (${limitStr} 🪙) पूरा भयो`
            : `Daily gifting quota reached (${usedStr}/${limitStr} 🪙)`,
          previewText: isNepali
            ? 'जिम्मेवार खर्चका लागि आजको उपहार सीमा पूरा भएको छ। भोलि पुनः प्रयास गर्नुहोस् वा वालेटमा सीमा हेर्नुहोस्।'
            : 'Responsible gifting limit active for today. Manage or review your quota anytime in Wallet.',
          timeLabel: 'Just now',
          isRead: false,
          createdAt: Date.now(),
        };
        return {
          ...prev,
          notifications: [entry, ...prev.notifications].slice(0, 40),
        };
      });
    });
  }, [showMessage, state.preferences.hapticsEnabled, state.preferences.language]);

  const preferences = state.preferences;

  const blockedCreatorIds = useMemo(
    () => new Set(state.creators.filter((c) => c.isBlocked).map((c) => c.id)),
    [state.creators]
  );

  const rankedForYouFeed = useMemo(
    () =>
      rankForYouPosts({
        posts: state.posts,
        creators: state.creators,
        genreAffinity: state.genreAffinity,
        creatorAffinity: state.creatorAffinity,
        blockedCreatorIds,
        myUserId: MY_USER_ID,
      }),
    [state.posts, state.creators, state.genreAffinity, state.creatorAffinity, blockedCreatorIds]
  );

  const publishedPosts = useMemo(
    () => rankedForYouFeed.map((r) => r.post),
    [rankedForYouFeed]
  );

  const rankedFollowingFeed = useMemo(
    () =>
      rankFollowingPosts({
        posts: state.posts,
        creators: state.creators,
        creatorAffinity: state.creatorAffinity,
        blockedCreatorIds,
        myUserId: MY_USER_ID,
      }),
    [state.posts, state.creators, state.creatorAffinity, blockedCreatorIds]
  );

  const followingPosts = useMemo(
    () => rankedFollowingFeed.map((r) => r.post),
    [rankedFollowingFeed]
  );

  const rankedLiveSessions = useMemo(
    () =>
      rankLiveSessions({
        sessions: state.liveSessions,
        creators: state.creators,
        genreAffinity: state.genreAffinity,
        myUserId: MY_USER_ID,
      }),
    [state.liveSessions, state.creators, state.genreAffinity]
  );

  const getCreatorCoinAccount = useCallback(
    (username: string): CreatorCoinAccount | null => {
      const clean = username.trim().toLowerCase().replace(/^@/, '');
      if (!clean) return null;
      if (clean === state.preferences.myUsername.toLowerCase()) {
        return {
          username: state.preferences.myUsername,
          displayName: state.preferences.myDisplayName,
          grossGiftedCoins: Math.round(state.preferences.creatorEarnedCoins / 0.7),
          netEarnedCoins: state.preferences.creatorEarnedCoins,
          withdrawableEarnedCoins:
            state.preferences.creatorWithdrawableCoins ?? state.preferences.creatorEarnedCoins,
          nonWithdrawableBonusCoins: state.preferences.creatorBonusEarnedCoins ?? 0,
          giftsReceivedCount: state.giftHistory.filter((g) => g.direction === 'received').length,
          lastGiftEmoji: '👑',
          lastUpdatedAt: Date.now(),
        };
      }
      return state.creatorCoinAccounts[clean] ?? null;
    },
    [
      state.creatorCoinAccounts,
      state.giftHistory,
      state.preferences.creatorBonusEarnedCoins,
      state.preferences.creatorEarnedCoins,
      state.preferences.creatorWithdrawableCoins,
      state.preferences.myDisplayName,
      state.preferences.myUsername,
    ]
  );

  const draftPosts = useMemo(
    () => state.posts.filter((p) => p.isDraft && p.creatorId === MY_USER_ID),
    [state.posts]
  );

  const myPublishedPosts = useMemo(
    () => publishedPosts.filter((p) => p.creatorId === MY_USER_ID),
    [publishedPosts]
  );

  const savedPosts = useMemo(
    () => publishedPosts.filter((p) => p.isSaved),
    [publishedPosts]
  );

  const likedPosts = useMemo(
    () => publishedPosts.filter((p) => p.isLiked),
    [publishedPosts]
  );

  const unreadMessagesCount = useMemo(
    () => state.conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [state.conversations]
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.isRead).length,
    [state.notifications]
  );

  const unreadTotalCount = unreadMessagesCount + unreadNotificationsCount;

  const setThemeMode = useCallback((mode: TikNpThemeMode) => {
    const safeMode: TikNpThemeMode =
      mode === TikNpThemeMode.NEPALI_FESTIVE
        ? TikNpThemeMode.NEPALI_FESTIVE
        : TikNpThemeMode.DARK;
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, themeKey: safeMode },
    }));
  }, []);

  const toggleHideBalance = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, hideBalance: !prev.preferences.hideBalance },
    }));
  }, []);

  const updateProfile = useCallback(
    (
      displayName: string,
      username: string,
      bio: string,
      location: string,
      socialLinks?: { facebookUrl?: string; youtubeUrl?: string; websiteUrl?: string }
    ) => {
      const cleanName = displayName.trim() || 'Aarav Shrestha';
      const cleanUser = username.trim().toLowerCase().replace(/^@/, '') || 'aarav_ktm';
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          myDisplayName: cleanName,
          myUsername: cleanUser,
          myBio: bio.trim(),
          myLocation: location.trim() || 'Nepal',
          myFacebookUrl:
            socialLinks?.facebookUrl !== undefined
              ? socialLinks.facebookUrl.trim()
              : prev.preferences.myFacebookUrl,
          myYoutubeUrl:
            socialLinks?.youtubeUrl !== undefined
              ? socialLinks.youtubeUrl.trim()
              : prev.preferences.myYoutubeUrl,
          myWebsiteUrl:
            socialLinks?.websiteUrl !== undefined
              ? socialLinks.websiteUrl.trim()
              : prev.preferences.myWebsiteUrl,
        },
        posts: prev.posts.map((p) =>
          p.creatorId === MY_USER_ID
            ? { ...p, creatorDisplayName: cleanName, creatorUsername: cleanUser }
            : p
        ),
      }));
      showMessage('Profile updated');
    },
    [showMessage]
  );

  const updatePrivacyAndPrefs = useCallback((patch: Partial<UserPreferencesState>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    giftAnimationEngine.clearAll();
    const fresh = buildInitialState();
    setState(fresh);
    showMessage('Demo data restored');
  }, [showMessage]);

  const deactivateAccountTemporarily = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        accountStatus: 'deactivated_temp',
        isLoggedIn: false,
        isGuest: true,
      },
    }));
    showMessage('Account temporarily deactivated — sign back in anytime within 30 days to restore.');
  }, [showMessage]);

  const permanentlyDeleteAccount = useCallback(() => {
    giftAnimationEngine.clearAll();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    const fresh = buildInitialState();
    setState({
      ...fresh,
      preferences: {
        ...fresh.preferences,
        isLoggedIn: false,
        isGuest: true,
        authEmail: '',
        accountStatus: 'active',
      },
      posts: fresh.posts.filter((p) => p.creatorId !== MY_USER_ID),
    });
    showMessage('Account & personal data permanently deleted');
  }, [showMessage]);

  const clearAuthNotice = useCallback(() => {
    setAuthUiState((prev) => ({ ...prev, errorMessage: null, infoMessage: null }));
  }, []);

  const authenticateUser = useCallback(
    async ({
      isSignUp,
      email,
      password,
      displayName,
      username,
      asGuest = false,
    }: {
      isSignUp: boolean;
      email: string;
      password: string;
      displayName?: string;
      username?: string;
      asGuest?: boolean;
    }): Promise<boolean> => {
      if (asGuest) {
        setAuthUiState({
          isSubmitting: false,
          errorMessage: null,
          infoMessage: null,
          pendingVerificationEmail: null,
          resetRequestedEmail: null,
        });
        setState((prev) => ({
          ...prev,
          preferences: {
            ...prev.preferences,
            isLoggedIn: false,
            isGuest: true,
          },
        }));
        showMessage('Browsing as Guest');
        return true;
      }

      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setAuthUiState((prev) => ({
          ...prev,
          isSubmitting: false,
          errorMessage: 'Enter a valid email address.',
        }));
        return false;
      }
      if (isSignUp && !displayName?.trim()) {
        setAuthUiState((prev) => ({
          ...prev,
          isSubmitting: false,
          errorMessage: 'Enter a display name.',
        }));
        return false;
      }
      const cleanUsername = username?.trim().toLowerCase().replace(/^@/, '') || '';
      if (isSignUp && cleanUsername && !/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
        setAuthUiState((prev) => ({
          ...prev,
          isSubmitting: false,
          errorMessage: 'Username must be 3–24 characters using lowercase letters, numbers, or _.',
        }));
        return false;
      }
      if (password.length < 6) {
        setAuthUiState((prev) => ({
          ...prev,
          isSubmitting: false,
          errorMessage: 'Password must be at least 6 characters.',
        }));
        return false;
      }

      setAuthUiState({
        isSubmitting: true,
        errorMessage: null,
        infoMessage: null,
        pendingVerificationEmail: null,
        resetRequestedEmail: null,
      });

      await new Promise((r) => setTimeout(r, 320));

      const resolvedUsername = cleanUsername || cleanEmail.split('@')[0] || 'tiknp_user';
      const resolvedDisplayName = displayName?.trim() || state.registeredAccounts[cleanEmail]?.displayName || 'Aarav Shrestha';

      setState((prev) => ({
        ...prev,
        registeredAccounts: {
          ...prev.registeredAccounts,
          [cleanEmail]: {
            email: cleanEmail,
            displayName: resolvedDisplayName,
            username: resolvedUsername,
            passwordHash: password,
          },
        },
        preferences: {
          ...prev.preferences,
          isLoggedIn: true,
          isGuest: false,
          authEmail: cleanEmail,
          myDisplayName: resolvedDisplayName,
          myUsername: isSignUp ? resolvedUsername : prev.preferences.myUsername || resolvedUsername,
        },
      }));

      setAuthUiState({
        isSubmitting: false,
        errorMessage: null,
        infoMessage: null,
        pendingVerificationEmail: null,
        resetRequestedEmail: null,
      });
      showMessage(isSignUp ? 'Account created & signed in!' : 'Signed in to TikNP');
      return true;
    },
    [showMessage, state.registeredAccounts]
  );

  const requestPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthUiState((prev) => ({ ...prev, errorMessage: 'Enter a valid email address.' }));
      return false;
    }
    setAuthUiState((prev) => ({ ...prev, isSubmitting: true, errorMessage: null }));
    await new Promise((r) => setTimeout(r, 250));
    setAuthUiState({
      isSubmitting: false,
      errorMessage: null,
      infoMessage: `Reset code sent to ${cleanEmail} (local preview: use code 123456).`,
      pendingVerificationEmail: null,
      resetRequestedEmail: cleanEmail,
    });
    return true;
  }, []);

  const confirmPasswordReset = useCallback(
    async (email: string, token: string, newPassword: string): Promise<boolean> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !token.trim() || newPassword.length < 6) {
        setAuthUiState((prev) => ({
          ...prev,
          errorMessage: 'Enter a valid email, reset code, and password (6+ chars).',
        }));
        return false;
      }
      setAuthUiState((prev) => ({ ...prev, isSubmitting: true, errorMessage: null }));
      await new Promise((r) => setTimeout(r, 250));
      setAuthUiState({
        isSubmitting: false,
        errorMessage: null,
        infoMessage: 'Password updated. Sign in with your new password.',
        pendingVerificationEmail: null,
        resetRequestedEmail: null,
      });
      return true;
    },
    []
  );

  const verifyEmailCode = useCallback(
    async (email: string, code: string): Promise<boolean> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !code.trim()) {
        setAuthUiState((prev) => ({ ...prev, errorMessage: 'Enter your email and verification code.' }));
        return false;
      }
      setAuthUiState((prev) => ({ ...prev, isSubmitting: true, errorMessage: null }));
      await new Promise((r) => setTimeout(r, 250));
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          isLoggedIn: true,
          isGuest: false,
          authEmail: cleanEmail,
        },
      }));
      setAuthUiState({
        isSubmitting: false,
        errorMessage: null,
        infoMessage: null,
        pendingVerificationEmail: null,
        resetRequestedEmail: null,
      });
      showMessage('Email verified — welcome to TikNP!');
      return true;
    },
    [showMessage]
  );

  const signInSocialDemo = useCallback(
    async (provider: 'Google' | 'Facebook'): Promise<boolean> => {
      setAuthUiState((prev) => ({ ...prev, isSubmitting: true, errorMessage: null }));
      await new Promise((r) => setTimeout(r, 300));
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          isLoggedIn: true,
          isGuest: false,
          authEmail: `${provider.toLowerCase()}@tiknp.np`,
        },
      }));
      setAuthUiState({
        isSubmitting: false,
        errorMessage: null,
        infoMessage: null,
        pendingVerificationEmail: null,
        resetRequestedEmail: null,
      });
      showMessage(`Signed in with ${provider} (preview session)`);
      return true;
    },
    [showMessage]
  );

  const signOut = useCallback(() => {
    giftAnimationEngine.clearAll();
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        isLoggedIn: false,
        isGuest: true,
      },
    }));
    setAuthUiState({
      isSubmitting: false,
      errorMessage: null,
      infoMessage: null,
      pendingVerificationEmail: null,
      resetRequestedEmail: null,
    });
    showMessage('Signed out');
  }, [showMessage]);

  const toggleLike = useCallback((postId: string) => {
    setState((prev) => {
      const targetPost = prev.posts.find((p) => p.id === postId);
      const nextLiked = targetPost ? !targetPost.isLiked : false;
      const gKey = targetPost?.genreKey.toLowerCase();
      return {
        ...prev,
        posts: prev.posts.map((p) => {
          if (p.id !== postId) return p;
          return {
            ...p,
            isLiked: nextLiked,
            likesCount: Math.max(0, p.likesCount + (nextLiked ? 1 : -1)),
          };
        }),
        genreAffinity:
          targetPost && gKey
            ? {
                ...prev.genreAffinity,
                [gKey]: Math.max(0, (prev.genreAffinity[gKey] ?? 0) + (nextLiked ? 1.5 : -0.5)),
              }
            : prev.genreAffinity,
        creatorAffinity: targetPost
          ? {
              ...prev.creatorAffinity,
              [targetPost.creatorId]: Math.max(
                0,
                (prev.creatorAffinity[targetPost.creatorId] ?? 0) + (nextLiked ? 1.5 : -0.5)
              ),
            }
          : prev.creatorAffinity,
      };
    });
  }, []);

  const toggleSave = useCallback(
    (postId: string) => {
      let savedNow = false;
      setState((prev) => {
        const targetPost = prev.posts.find((p) => p.id === postId);
        savedNow = targetPost ? !targetPost.isSaved : false;
        const gKey = targetPost?.genreKey.toLowerCase();
        return {
          ...prev,
          posts: prev.posts.map((p) => {
            if (p.id !== postId) return p;
            return {
              ...p,
              isSaved: savedNow,
              savesCount: Math.max(0, p.savesCount + (savedNow ? 1 : -1)),
            };
          }),
          genreAffinity:
            targetPost && gKey && savedNow
              ? { ...prev.genreAffinity, [gKey]: (prev.genreAffinity[gKey] ?? 0) + 2 }
              : prev.genreAffinity,
          creatorAffinity:
            targetPost && savedNow
              ? {
                  ...prev.creatorAffinity,
                  [targetPost.creatorId]: (prev.creatorAffinity[targetPost.creatorId] ?? 0) + 2,
                }
              : prev.creatorAffinity,
        };
      });
      showMessage(savedNow ? 'Saved to Favorites' : 'Removed from Favorites');
    },
    [showMessage]
  );

  const incrementShare = useCallback(
    (postId: string) => {
      setState((prev) => {
        const targetPost = prev.posts.find((p) => p.id === postId);
        const gKey = targetPost?.genreKey.toLowerCase();
        return {
          ...prev,
          posts: prev.posts.map((p) => (p.id === postId ? { ...p, sharesCount: p.sharesCount + 1 } : p)),
          genreAffinity:
            targetPost && gKey
              ? { ...prev.genreAffinity, [gKey]: (prev.genreAffinity[gKey] ?? 0) + 2.5 }
              : prev.genreAffinity,
          creatorAffinity: targetPost
            ? {
                ...prev.creatorAffinity,
                [targetPost.creatorId]: (prev.creatorAffinity[targetPost.creatorId] ?? 0) + 2,
              }
            : prev.creatorAffinity,
        };
      });
      showMessage('Link copied & shared!');
    },
    [showMessage]
  );

  const addComment = useCallback(
    (postId: string, text: string, parentCommentId: string | null = null) => {
      const clean = text.trim();
      if (!clean) return;
      const now = Date.now();
      setState((prev) => {
        const targetPost = prev.posts.find((p) => p.id === postId);
        const gKey = targetPost?.genreKey.toLowerCase();
        const newComment: PostComment = {
          id: `cm_${now}`,
          postId,
          authorName: prev.preferences.myDisplayName,
          authorUsername: prev.preferences.myUsername,
          text: clean,
          likesCount: 0,
          isLiked: false,
          createdAtLabel: 'Just now',
          parentCommentId,
          createdAtEpoch: now,
        };
        return {
          ...prev,
          comments: [...prev.comments, newComment],
          posts: prev.posts.map((p) =>
            p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p
          ),
          genreAffinity:
            targetPost && gKey
              ? { ...prev.genreAffinity, [gKey]: (prev.genreAffinity[gKey] ?? 0) + 1.5 }
              : prev.genreAffinity,
          creatorAffinity: targetPost
            ? {
                ...prev.creatorAffinity,
                [targetPost.creatorId]: (prev.creatorAffinity[targetPost.creatorId] ?? 0) + 2,
              }
            : prev.creatorAffinity,
        };
      });
      showMessage('Comment posted');
    },
    [showMessage]
  );

  const toggleCommentLike = useCallback((commentId: string) => {
    setState((prev) => ({
      ...prev,
      comments: prev.comments.map((c) => {
        if (c.id !== commentId) return c;
        const nextLiked = !c.isLiked;
        return {
          ...c,
          isLiked: nextLiked,
          likesCount: Math.max(0, c.likesCount + (nextLiked ? 1 : -1)),
        };
      }),
    }));
  }, []);

  const toggleFollow = useCallback(
    (creatorId: string) => {
      let targetName = '';
      let nowFollowing = false;
      setState((prev) => {
        const targetCreator = prev.creators.find((c) => c.id === creatorId);
        const gKey = targetCreator?.genreKey.toLowerCase();
        return {
          ...prev,
          creators: prev.creators.map((c) => {
            if (c.id !== creatorId) return c;
            nowFollowing = !c.isFollowing;
            targetName = c.displayName;
            return {
              ...c,
              isFollowing: nowFollowing,
              followersCount: Math.max(0, c.followersCount + (nowFollowing ? 1 : -1)),
            };
          }),
          creatorAffinity: targetCreator
            ? {
                ...prev.creatorAffinity,
                [creatorId]: Math.max(
                  0,
                  (prev.creatorAffinity[creatorId] ?? 0) + (nowFollowing ? 4 : -2)
                ),
              }
            : prev.creatorAffinity,
          genreAffinity:
            targetCreator && gKey && nowFollowing
              ? { ...prev.genreAffinity, [gKey]: (prev.genreAffinity[gKey] ?? 0) + 2 }
              : prev.genreAffinity,
        };
      });
      if (targetName) {
        showMessage(nowFollowing ? `Following ${targetName}` : `Unfollowed ${targetName}`);
      }
    },
    [showMessage]
  );

  const blockCreator = useCallback(
    (creatorId: string) => {
      setState((prev) => ({
        ...prev,
        creators: prev.creators.map((c) =>
          c.id === creatorId ? { ...c, isBlocked: true, isFollowing: false } : c
        ),
      }));
      showMessage('Creator blocked');
    },
    [showMessage]
  );

  const unblockCreator = useCallback(
    (creatorId: string) => {
      setState((prev) => ({
        ...prev,
        creators: prev.creators.map((c) => (c.id === creatorId ? { ...c, isBlocked: false } : c)),
      }));
      showMessage('Creator unblocked');
    },
    [showMessage]
  );

  const reportContent = useCallback(
    (targetLabel: string, reason: string) => {
      showMessage(`Reported ${targetLabel} (${reason}). Our safety team will review.`);
    },
    [showMessage]
  );

  const publishOrSavePost = useCallback(
    ({
      caption,
      hashtags,
      soundTitle,
      soundArtist,
      genreKey,
      visibility,
      durationSec,
      videoUri,
      filterPreset,
      textOverlay,
      isDraft,
      isTemporary = false,
      existingPostId,
    }: {
      caption: string;
      hashtags: string[];
      soundTitle: string;
      soundArtist: string;
      genreKey: string;
      visibility: string;
      durationSec: number;
      videoUri: string | null;
      filterPreset?: string;
      textOverlay?: string;
      isDraft: boolean;
      isTemporary?: boolean;
      existingPostId?: string;
    }): VideoPost => {
      const now = Date.now();
      let updatedPost: VideoPost | null = null;
      setState((prev) => {
        const prevPost = existingPostId ? prev.posts.find((p) => p.id === existingPostId) : undefined;
        const post: VideoPost = {
          id: existingPostId ?? `p_user_${now}`,
          creatorId: prevPost?.creatorId ?? MY_USER_ID,
          creatorUsername: prevPost?.creatorUsername ?? prev.preferences.myUsername,
          creatorDisplayName: prevPost?.creatorDisplayName ?? prev.preferences.myDisplayName,
          creatorVerified: prevPost?.creatorVerified ?? false,
          caption: caption.trim() || 'Fresh clip from Kathmandu ✨',
          hashtags: hashtags.length > 0 ? hashtags : ['#TikNP', '#Nepal'],
          soundTitle: soundTitle || 'Original Sound',
          soundArtist: soundArtist || prev.preferences.myDisplayName,
          durationSec: durationSec || 18,
          likesCount: prevPost?.likesCount ?? 0,
          commentsCount: prevPost?.commentsCount ?? 0,
          sharesCount: prevPost?.sharesCount ?? 0,
          savesCount: prevPost?.savesCount ?? 0,
          viewsCount: prevPost ? (isDraft ? prevPost.viewsCount : Math.max(1, prevPost.viewsCount)) : isDraft ? 0 : 1,
          isLiked: prevPost?.isLiked ?? false,
          isSaved: prevPost?.isSaved ?? false,
          genreKey: genreKey || 'lifestyle',
          videoUri: videoUri ?? prevPost?.videoUri ?? DEMO_VIDEO_URL,
          filterPreset,
          textOverlay,
          isDraft,
          visibility: isDraft ? 'Private' : visibility,
          isTemporary: !isDraft && isTemporary,
          expiresAtEpoch: !isDraft && isTemporary ? now + 24 * 60 * 60 * 1000 : null,
          createdAtLabel: isDraft
            ? 'Draft'
            : prevPost && !prevPost.isDraft
              ? 'Edited'
              : isTemporary
                ? '24h Story'
                : 'Just now',
          createdAtEpoch: prevPost?.createdAtEpoch ?? now,
        };
        updatedPost = post;
        return {
          ...prev,
          posts: existingPostId && prevPost
            ? prev.posts.map((p) => (p.id === existingPostId ? post : p))
            : [post, ...prev.posts],
        };
      });
      showMessage(
        isDraft
          ? 'Saved to Drafts'
          : existingPostId
            ? 'Short video edits saved!'
            : isTemporary
              ? '24h Temporary Reel published!'
              : 'Video published permanently to your feed!'
      );
      return (
        updatedPost ?? {
          id: existingPostId ?? `p_user_${now}`,
          creatorId: MY_USER_ID,
          creatorUsername: state.preferences.myUsername,
          creatorDisplayName: state.preferences.myDisplayName,
          creatorVerified: false,
          caption: caption.trim() || 'Fresh clip from Kathmandu ✨',
          hashtags: hashtags.length > 0 ? hashtags : ['#TikNP', '#Nepal'],
          soundTitle: soundTitle || 'Original Sound',
          soundArtist: soundArtist || state.preferences.myDisplayName,
          durationSec: durationSec || 18,
          likesCount: 0,
          commentsCount: 0,
          sharesCount: 0,
          savesCount: 0,
          viewsCount: isDraft ? 0 : 1,
          isLiked: false,
          isSaved: false,
          genreKey: genreKey || 'lifestyle',
          videoUri: videoUri ?? DEMO_VIDEO_URL,
          filterPreset,
          textOverlay,
          isDraft,
          visibility: isDraft ? 'Private' : visibility,
          isTemporary: !isDraft && isTemporary,
          expiresAtEpoch: !isDraft && isTemporary ? now + 24 * 60 * 60 * 1000 : null,
          createdAtLabel: isDraft ? 'Draft' : isTemporary ? '24h Story' : 'Just now',
          createdAtEpoch: now,
        }
      );
    },
    [showMessage, state.preferences.myDisplayName, state.preferences.myUsername]
  );

  const deletePost = useCallback(
    (postId: string) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.filter((p) => p.id !== postId),
      }));
      showMessage('Video removed');
    },
    [showMessage]
  );

  const purchaseCoins = useCallback(
    async (pkg: CoinPackage, provider: PaymentProvider): Promise<boolean> => {
      setIsProcessingPayment(true);
      await new Promise((r) => setTimeout(r, 450));
      const now = Date.now();
      const promoStatus = getBonusPromoWindowStatus(
        state.preferences.bonusPromoStartedAt,
        state.preferences.bonusPromoExpiresAt,
        now
      );
      const effectiveBonusCoins = promoStatus.isActive ? pkg.bonusCoins : 0;
      const totalCredited = pkg.coins + effectiveBonusCoins;
      const bonusLabel =
        effectiveBonusCoins > 0 ? ` + ${effectiveBonusCoins} Promo Bonus` : '';
      const feeBreakdown = computeCoinPurchaseBreakdown(pkg.priceNpr, {
        baseCoins: pkg.coins,
        bonusCoins: effectiveBonusCoins,
        providerName: provider,
      });
      const tx: WalletTransaction = {
        id: `tx_${now}`,
        title: `Coin Recharge (${pkg.coins.toLocaleString()}${bonusLabel})`,
        subtitle: `Paid via ${provider} • NPR ${pkg.priceNpr.toLocaleString()} (10% fee: NPR ${feeBreakdown.platformFeeNpr.toLocaleString()} · Spend-only)`,
        coinDelta: totalCredited,
        amountNpr: pkg.priceNpr,
        provider,
        txType: 'credit',
        status: 'Completed',
        createdAtLabel: 'Just now',
        timestamp: now,
        platformFeeNpr: feeBreakdown.platformFeeNpr,
        netCoinValueNpr: feeBreakdown.remainingCoinValueNpr,
        purchasedCoinsDelta: pkg.coins,
        bonusCoinsDelta: effectiveBonusCoins,
      };
      setState((prev) => {
        const nextPurchased =
          (prev.preferences.purchasedCoinBalance ??
            Math.max(0, prev.preferences.coinBalance - (prev.preferences.bonusCoinBalance ?? 0))) +
          pkg.coins;
        const nextBonus = (prev.preferences.bonusCoinBalance ?? 0) + effectiveBonusCoins;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            coinBalance: nextPurchased + nextBonus,
            purchasedCoinBalance: nextPurchased,
            bonusCoinBalance: nextBonus,
            totalPurchasedCoins: prev.preferences.totalPurchasedCoins + pkg.coins,
          },
          walletTransactions: [tx, ...prev.walletTransactions],
        };
      });
      setIsProcessingPayment(false);
      showMessage(
        effectiveBonusCoins > 0
          ? `+${pkg.coins.toLocaleString()} coins (+${effectiveBonusCoins.toLocaleString()} 2-mo non-withdrawable bonus) added!`
          : `+${pkg.coins.toLocaleString()} spend-only coins added via ${provider}!`
      );
      return true;
    },
    [
      showMessage,
      state.preferences.bonusPromoExpiresAt,
      state.preferences.bonusPromoStartedAt,
    ]
  );

  const addCustomGift = useCallback(
    (input: {
      name: string;
      emoji: string;
      coinCost: number;
      category: GiftCategory;
      tier: 'short_feed' | 'live_premium';
      archetype: Gift3DArchetype;
      accentHex: string;
      description?: string;
    }): GiftItem => {
      const clampedCost = Math.max(1, Math.min(50000, Math.round(input.coinCost)));
      const rarity =
        clampedCost >= 2000
          ? GiftRarity.EXCLUSIVE
          : clampedCost >= 500
            ? GiftRarity.LEGENDARY
            : clampedCost >= 75
              ? GiftRarity.EPIC
              : clampedCost >= 20
                ? GiftRarity.RARE
                : GiftRarity.COMMON;
      const newGift: GiftItem = {
        id: `g_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: input.name.trim() || 'Custom Nepal Gift',
        emoji: input.emoji.trim() || '✨',
        coinCost: clampedCost,
        category: input.category,
        tier: input.tier,
        recommendedFor: 'all',
        animated: input.tier === 'live_premium' || clampedCost >= 20,
        rarity,
        description:
          input.description?.trim() ||
          `Custom ${clampedCost}-coin ${input.category} 3D celebration gift.`,
        archetype: input.archetype,
        accentHex: input.accentHex || '#F23868',
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        customGifts: [newGift, ...prev.customGifts],
      }));
      showMessage(`Created custom gift ${newGift.emoji} ${newGift.name} (${newGift.coinCost} 🪙)`);
      return newGift;
    },
    [showMessage]
  );

  const removeCustomGift = useCallback(
    (giftId: string) => {
      setState((prev) => ({
        ...prev,
        customGifts: prev.customGifts.filter((g) => g.id !== giftId),
      }));
      showMessage('Custom gift removed from catalog.');
    },
    [showMessage]
  );

  const sendGift = useCallback(
    ({
      gift,
      recipientName,
      recipientUsername,
      recipientGender,
      liveSessionId,
      pkSide,
      quantity = 1,
      message,
    }: {
      gift: GiftItem;
      recipientName: string;
      recipientUsername: string;
      recipientGender?: CreatorGender;
      liveSessionId?: string;
      pkSide?: 'host' | 'opponent';
      quantity?: number;
      message?: string;
    }): boolean => {
      const qty = Math.max(1, Math.min(99, Math.round(quantity)));
      const totalCost = gift.coinCost * qty;
      const cleanMessage = message ? message.trim().slice(0, 100) : '';
      if (totalCost > MAX_GIFT_COINS) {
        showMessage(`Gifts are capped at ${MAX_GIFT_COINS.toLocaleString()} coins per send.`);
        return false;
      }
      const quotaCheck = giftScheduler.canSendGiftWithinQuota(
        state.preferences.myUsername,
        totalCost
      );
      if (!quotaCheck.allowed) {
        giftScheduler.notifyQuotaBlocked(state.preferences.myUsername, totalCost);
        return false;
      }
      const currentBonusBal = state.preferences.bonusCoinBalance ?? 0;
      const currentPurchasedBal =
        state.preferences.purchasedCoinBalance ??
        Math.max(0, state.preferences.coinBalance - currentBonusBal);
      const totalSpendable = currentBonusBal + currentPurchasedBal;
      if (totalSpendable < totalCost) {
        showMessage(`Need ${totalCost.toLocaleString()} coins — recharge in Wallet`);
        return false;
      }
      const now = Date.now();
      const qtySuffix = qty > 1 ? ` ×${qty}` : '';
      const resolvedGender =
        recipientGender ?? resolveCreatorGender(recipientUsername, state.creators);
      const genderLabel =
        resolvedGender === 'female' ? 'Female' : resolvedGender === 'male' ? 'Male' : 'Duo';
      const split = computeGiftCoinSplit(totalCost);
      const bucketPlan = computeDualBucketGiftSpend(
        split.senderDebitCoins,
        currentBonusBal,
        currentPurchasedBal,
        split.receiverCreditCoins,
        split.platformFeeCoins
      );
      const targetSession = liveSessionId
        ? state.liveSessions.find((s) => s.id === liveSessionId)
        : undefined;
      const pkCalc = computePkPoints(totalCost, targetSession);
      const senderBalanceAfter = totalSpendable - split.senderDebitCoins;
      const cleanRecipientKey = recipientUsername.trim().toLowerCase().replace(/^@/, '');
      const isSelfRecipient =
        cleanRecipientKey === state.preferences.myUsername.trim().toLowerCase();

      const msgNote = cleanMessage ? ` • "${cleanMessage}"` : '';
      const bonusNote =
        bucketPlan.bonusUsed > 0
          ? ` (${bucketPlan.bonusUsed.toLocaleString()} promo non-withdrawable)`
          : '';
      const tx: WalletTransaction = {
        id: `tx_${now}`,
        title: `Sent ${gift.name}${qtySuffix} ${gift.emoji}`,
        subtitle: `-${split.senderDebitCoins} 🪙 → @${cleanRecipientKey} (+${bucketPlan.creatorWithdrawableCoins} withdrawable${bucketPlan.creatorBonusCoins > 0 ? ` +${bucketPlan.creatorBonusCoins} bonus` : ''}) • ${genderLabel}${bonusNote}${msgNote}`,
        coinDelta: -split.senderDebitCoins,
        amountNpr: null,
        provider: null,
        txType: 'debit',
        status: 'Completed',
        createdAtLabel: 'Just now',
        timestamp: now,
        senderUsername: state.preferences.myUsername,
        receiverUsername: cleanRecipientKey,
        receiverCreditedCoins: split.receiverCreditCoins,
        platformFeeCoins: split.platformFeeCoins,
        senderBalanceAfter,
        bonusCoinsDelta: -bucketPlan.bonusUsed,
        purchasedCoinsDelta: -bucketPlan.purchasedUsed,
        creatorWithdrawableDelta: bucketPlan.creatorWithdrawableCoins,
        creatorBonusDelta: bucketPlan.creatorBonusCoins,
        giftMessage: cleanMessage || undefined,
      };
      const gh: GiftHistoryRecord = {
        id: `gh_${now}`,
        giftName: `${gift.name}${qtySuffix}`,
        giftEmoji: gift.emoji,
        giftCategory: gift.category,
        coinCost: split.senderDebitCoins,
        receiverCreditedCoins: split.receiverCreditCoins,
        bonusCoinsUsed: bucketPlan.bonusUsed,
        purchasedCoinsUsed: bucketPlan.purchasedUsed,
        message: cleanMessage || undefined,
        peerUsername: cleanRecipientKey,
        recipientGender: resolvedGender,
        direction: 'sent',
        createdAtLabel: 'Just now',
        timestamp: now,
      };
      const receivedGh: GiftHistoryRecord | null = isSelfRecipient
        ? {
            id: `gh_rx_${now}`,
            giftName: `${gift.name}${qtySuffix}`,
            giftEmoji: gift.emoji,
            giftCategory: gift.category,
            coinCost: split.senderDebitCoins,
            receiverCreditedCoins: split.receiverCreditCoins,
            bonusCoinsUsed: bucketPlan.bonusUsed,
            purchasedCoinsUsed: bucketPlan.purchasedUsed,
            message: cleanMessage || undefined,
            peerUsername: state.preferences.myUsername,
            recipientGender: resolvedGender,
            direction: 'received',
            createdAtLabel: 'Just now',
            timestamp: now,
          }
        : null;

      setState((prev) => {
        const nextLiveChats = { ...prev.liveChats };
        const nextSupporters = { ...prev.supportersByRoom };
        const nextSessions = prev.liveSessions.map((s) => {
          if (s.id !== liveSessionId) return s;
          const sessionPkCalc = computePkPoints(totalCost, s);
          const updatedPk =
            s.pkBattle && s.pkBattle.isActive && s.pkBattle.status === 'active'
              ? {
                  ...s.pkBattle,
                  hostScore:
                    (pkSide ?? 'host') === 'host'
                      ? s.pkBattle.hostScore + sessionPkCalc.points
                      : s.pkBattle.hostScore,
                  opponentScore:
                    pkSide === 'opponent'
                      ? s.pkBattle.opponentScore + sessionPkCalc.points
                      : s.pkBattle.opponentScore,
                }
              : s.pkBattle;
          return {
            ...s,
            giftGoalCurrent: s.giftGoalCurrent + totalCost,
            pkBattle: updatedPk,
          };
        });

        if (liveSessionId) {
          const multBadge = pkCalc.multiplier > 1 ? ` ⚡${pkCalc.multiplier}× SURGE` : '';
          const pkNote = pkSide
            ? pkSide === 'opponent'
              ? ` [PK Team Cyan${multBadge}]`
              : ` [PK Team Red${multBadge}]`
            : '';
          const quotePart = cleanMessage ? ` — "${cleanMessage}"` : '';
          const chatEntry: LiveChatMessage = {
            id: `lc_${now}`,
            senderName: prev.preferences.myUsername,
            message: `sent ${gift.name}${qtySuffix} (-${split.senderDebitCoins} 🪙)${pkNote}${quotePart}`,
            isGift: true,
            giftEmoji: gift.emoji,
          };
          nextLiveChats[liveSessionId] = [...(nextLiveChats[liveSessionId] ?? []), chatEntry];

          const existingList = nextSupporters[liveSessionId] ?? [];
          const idx = existingList.findIndex((s) => s.username === prev.preferences.myUsername);
          if (idx >= 0) {
            nextSupporters[liveSessionId] = existingList
              .map((s, i) =>
                i === idx
                  ? { ...s, coinsContributed: s.coinsContributed + totalCost, topGiftEmoji: gift.emoji }
                  : s
              )
              .sort((a, b) => b.coinsContributed - a.coinsContributed);
          } else {
            nextSupporters[liveSessionId] = [
              ...existingList,
              {
                username: prev.preferences.myUsername,
                displayName: prev.preferences.myDisplayName,
                coinsContributed: totalCost,
                topGiftEmoji: gift.emoji,
              },
            ].sort((a, b) => b.coinsContributed - a.coinsContributed);
          }
        }

        const existingReceiverAcc = prev.creatorCoinAccounts[cleanRecipientKey];
        const matchedCreator = prev.creators.find(
          (c) => c.username.toLowerCase() === cleanRecipientKey
        );
        const nextCreatorCoinAccounts: Record<string, CreatorCoinAccount> = {
          ...prev.creatorCoinAccounts,
          [cleanRecipientKey]: {
            username: cleanRecipientKey,
            displayName: existingReceiverAcc?.displayName ?? recipientName,
            grossGiftedCoins: (existingReceiverAcc?.grossGiftedCoins ?? 0) + split.senderDebitCoins,
            netEarnedCoins: (existingReceiverAcc?.netEarnedCoins ?? 0) + split.receiverCreditCoins,
            withdrawableEarnedCoins:
              (existingReceiverAcc?.withdrawableEarnedCoins ?? existingReceiverAcc?.netEarnedCoins ?? 0) +
              bucketPlan.creatorWithdrawableCoins,
            nonWithdrawableBonusCoins:
              (existingReceiverAcc?.nonWithdrawableBonusCoins ?? 0) +
              bucketPlan.creatorBonusCoins,
            giftsReceivedCount: (existingReceiverAcc?.giftsReceivedCount ?? 0) + qty,
            lastGiftEmoji: gift.emoji,
            lastUpdatedAt: now,
          },
        };

        const gKey = matchedCreator?.genreKey.toLowerCase();
        const prevBonus = prev.preferences.bonusCoinBalance ?? 0;
        const prevPurchased =
          prev.preferences.purchasedCoinBalance ??
          Math.max(0, prev.preferences.coinBalance - prevBonus);
        const nextBonusBal = Math.max(0, prevBonus - bucketPlan.bonusUsed);
        const nextPurchasedBal = Math.max(0, prevPurchased - bucketPlan.purchasedUsed);

        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            coinBalance: nextBonusBal + nextPurchasedBal,
            bonusCoinBalance: nextBonusBal,
            purchasedCoinBalance: nextPurchasedBal,
            totalSpentCoins: prev.preferences.totalSpentCoins + split.senderDebitCoins,
            creatorEarnedCoins: isSelfRecipient
              ? prev.preferences.creatorEarnedCoins + split.receiverCreditCoins
              : prev.preferences.creatorEarnedCoins,
            creatorWithdrawableCoins: isSelfRecipient
              ? (prev.preferences.creatorWithdrawableCoins ?? prev.preferences.creatorEarnedCoins) +
                bucketPlan.creatorWithdrawableCoins
              : prev.preferences.creatorWithdrawableCoins,
            creatorBonusEarnedCoins: isSelfRecipient
              ? (prev.preferences.creatorBonusEarnedCoins ?? 0) + bucketPlan.creatorBonusCoins
              : prev.preferences.creatorBonusEarnedCoins,
          },
          creatorCoinAccounts: nextCreatorCoinAccounts,
          creatorAffinity: matchedCreator
            ? {
                ...prev.creatorAffinity,
                [matchedCreator.id]: (prev.creatorAffinity[matchedCreator.id] ?? 0) + 3,
              }
            : prev.creatorAffinity,
          genreAffinity: gKey
            ? { ...prev.genreAffinity, [gKey]: (prev.genreAffinity[gKey] ?? 0) + 1.5 }
            : prev.genreAffinity,
          walletTransactions: [tx, ...prev.walletTransactions],
          giftHistory: receivedGh ? [gh, receivedGh, ...prev.giftHistory] : [gh, ...prev.giftHistory],
          liveSessions: nextSessions,
          liveChats: nextLiveChats,
          supportersByRoom: nextSupporters,
        };
      });
      giftAnimationEngine.enqueue({
        id: now,
        giftId: gift.id,
        category: gift.category,
        rarity: gift.rarity,
        coinCost: gift.coinCost,
        archetype: inferGiftArchetype(gift),
        accentHex: gift.accentHex,
        senderUsername: state.preferences.myUsername,
        recipientName,
        recipientUsername: cleanRecipientKey,
        giftName: gift.name,
        giftEmoji: gift.emoji,
        quantity: qty,
        totalCoins: split.senderDebitCoins,
        receiverCreditedCoins: split.receiverCreditCoins,
        platformFeeCoins: split.platformFeeCoins,
        pkMultiplierApplied: liveSessionId && targetSession?.pkBattle?.status === 'active' ? pkCalc.multiplier : undefined,
        isPremium: gift.tier === 'live_premium',
        message: cleanMessage || undefined,
      });
      if (liveSessionId) {
        liveBattleFeed.publishGiftStreak({
          sessionId: liveSessionId,
          senderUsername: state.preferences.myUsername,
          giftEmoji: gift.emoji,
          giftName: gift.name,
          coins: split.senderDebitCoins,
          pointsDelta: pkCalc.points,
          side: pkSide ?? 'host',
          pkMultiplier: pkCalc.multiplier,
          quantity: qty,
        });
      }
      const quotaResult = giftScheduler.recordGiftUsage(
        state.preferences.myUsername,
        split.senderDebitCoins
      );
      if (!quotaResult.shouldNotifyLimitReached) {
        showMessage(
          cleanMessage
            ? `Sent ${gift.emoji} "${cleanMessage}" to @${cleanRecipientKey}!`
            : `-${split.senderDebitCoins} 🪙 from your wallet • +${split.receiverCreditCoins} 🪙 to @${cleanRecipientKey}!`
        );
      }
      return true;
    },
    [
      showMessage,
      state.creators,
      state.liveSessions,
      state.preferences.bonusCoinBalance,
      state.preferences.coinBalance,
      state.preferences.myUsername,
      state.preferences.purchasedCoinBalance,
    ]
  );

  const sendGiftPackage = useCallback(
    ({
      pkg,
      recipientName,
      recipientUsername,
      recipientGender,
      liveSessionId,
      pkSide,
      message,
    }: {
      pkg: ExpenseGiftPackage;
      recipientName: string;
      recipientUsername: string;
      recipientGender?: CreatorGender;
      liveSessionId?: string;
      pkSide?: 'host' | 'opponent';
      message?: string;
    }): boolean => {
      const cleanMessage = message ? message.trim().slice(0, 100) : '';
      if (pkg.totalCoins > MAX_GIFT_COINS) {
        showMessage(`Gifts are capped at ${MAX_GIFT_COINS.toLocaleString()} coins per send.`);
        return false;
      }
      const quotaCheck = giftScheduler.canSendGiftWithinQuota(
        state.preferences.myUsername,
        pkg.totalCoins
      );
      if (!quotaCheck.allowed) {
        giftScheduler.notifyQuotaBlocked(state.preferences.myUsername, pkg.totalCoins);
        return false;
      }
      const currentBonusBal = state.preferences.bonusCoinBalance ?? 0;
      const currentPurchasedBal =
        state.preferences.purchasedCoinBalance ??
        Math.max(0, state.preferences.coinBalance - currentBonusBal);
      const totalSpendable = currentBonusBal + currentPurchasedBal;
      if (totalSpendable < pkg.totalCoins) {
        showMessage(`Need ${pkg.totalCoins.toLocaleString()} coins for ${pkg.name} — recharge in Wallet`);
        return false;
      }
      const allGifts = [...GIFT_CATALOG, ...state.customGifts];
      const items = pkg.giftIds
        .map((id) => allGifts.find((g) => g.id === id))
        .filter((g): g is GiftItem => Boolean(g));
      if (items.length === 0) return false;

      const now = Date.now();
      const resolvedGender =
        recipientGender ?? resolveCreatorGender(recipientUsername, state.creators);
      const genderLabel =
        resolvedGender === 'female' ? 'Female' : resolvedGender === 'male' ? 'Male' : 'Duo';
      const leadEmoji = items[0].emoji;
      const split = computeGiftCoinSplit(pkg.totalCoins);
      const bucketPlan = computeDualBucketGiftSpend(
        split.senderDebitCoins,
        currentBonusBal,
        currentPurchasedBal,
        split.receiverCreditCoins,
        split.platformFeeCoins
      );
      const targetSession = liveSessionId
        ? state.liveSessions.find((s) => s.id === liveSessionId)
        : undefined;
      const pkCalc = computePkPoints(pkg.totalCoins, targetSession);
      const cleanRecipientKey = recipientUsername.trim().toLowerCase().replace(/^@/, '');
      const isSelfRecipient =
        cleanRecipientKey === state.preferences.myUsername.trim().toLowerCase();
      const senderBalanceAfter = totalSpendable - split.senderDebitCoins;

      const msgNote = cleanMessage ? ` • "${cleanMessage}"` : '';
      const tx: WalletTransaction = {
        id: `tx_${now}`,
        title: `Sent ${pkg.name} Pack ${leadEmoji}`,
        subtitle: `-${split.senderDebitCoins} 🪙 → @${cleanRecipientKey} (+${bucketPlan.creatorWithdrawableCoins} withdrawable${bucketPlan.creatorBonusCoins > 0 ? ` +${bucketPlan.creatorBonusCoins} bonus` : ''}) • ${genderLabel}${msgNote}`,
        coinDelta: -split.senderDebitCoins,
        amountNpr: null,
        provider: null,
        txType: 'debit',
        status: 'Completed',
        createdAtLabel: 'Just now',
        timestamp: now,
        senderUsername: state.preferences.myUsername,
        receiverUsername: cleanRecipientKey,
        receiverCreditedCoins: split.receiverCreditCoins,
        platformFeeCoins: split.platformFeeCoins,
        senderBalanceAfter,
        bonusCoinsDelta: -bucketPlan.bonusUsed,
        purchasedCoinsDelta: -bucketPlan.purchasedUsed,
        creatorWithdrawableDelta: bucketPlan.creatorWithdrawableCoins,
        creatorBonusDelta: bucketPlan.creatorBonusCoins,
        giftMessage: cleanMessage || undefined,
      };

      const historyEntries: GiftHistoryRecord[] = items.map((item, idx) => {
        const itemSplit = computeGiftCoinSplit(item.coinCost);
        return {
          id: `gh_${now}_${idx}`,
          giftName: item.name,
          giftEmoji: item.emoji,
          giftCategory: item.category,
          coinCost: item.coinCost,
          receiverCreditedCoins: itemSplit.receiverCreditCoins,
          message: idx === 0 && cleanMessage ? cleanMessage : undefined,
          peerUsername: cleanRecipientKey,
          recipientGender: resolvedGender,
          direction: 'sent',
          createdAtLabel: 'Just now',
          timestamp: now + idx,
        };
      });

      setState((prev) => {
        const nextLiveChats = { ...prev.liveChats };
        const nextSupporters = { ...prev.supportersByRoom };
        const nextSessions = prev.liveSessions.map((s) => {
          if (s.id !== liveSessionId) return s;
          const sessionPkCalc = computePkPoints(pkg.totalCoins, s);
          const updatedPk =
            s.pkBattle && s.pkBattle.isActive && s.pkBattle.status === 'active'
              ? {
                  ...s.pkBattle,
                  hostScore:
                    (pkSide ?? 'host') === 'host'
                      ? s.pkBattle.hostScore + sessionPkCalc.points
                      : s.pkBattle.hostScore,
                  opponentScore:
                    pkSide === 'opponent'
                      ? s.pkBattle.opponentScore + sessionPkCalc.points
                      : s.pkBattle.opponentScore,
                }
              : s.pkBattle;
          return {
            ...s,
            giftGoalCurrent: s.giftGoalCurrent + pkg.totalCoins,
            pkBattle: updatedPk,
          };
        });

        if (liveSessionId) {
          const multBadge = pkCalc.multiplier > 1 ? ` ⚡${pkCalc.multiplier}× SURGE` : '';
          const quotePart = cleanMessage ? ` — "${cleanMessage}"` : '';
          const chatEntry: LiveChatMessage = {
            id: `lc_${now}`,
            senderName: prev.preferences.myUsername,
            message: `sent ${pkg.name} Pack (-${split.senderDebitCoins} 🪙)${multBadge}${quotePart}`,
            isGift: true,
            giftEmoji: leadEmoji,
          };
          nextLiveChats[liveSessionId] = [...(nextLiveChats[liveSessionId] ?? []), chatEntry];

          const existingList = nextSupporters[liveSessionId] ?? [];
          const idx = existingList.findIndex((s) => s.username === prev.preferences.myUsername);
          if (idx >= 0) {
            nextSupporters[liveSessionId] = existingList
              .map((s, i) =>
                i === idx
                  ? {
                      ...s,
                      coinsContributed: s.coinsContributed + pkg.totalCoins,
                      topGiftEmoji: leadEmoji,
                    }
                  : s
              )
              .sort((a, b) => b.coinsContributed - a.coinsContributed);
          } else {
            nextSupporters[liveSessionId] = [
              ...existingList,
              {
                username: prev.preferences.myUsername,
                displayName: prev.preferences.myDisplayName,
                coinsContributed: pkg.totalCoins,
                topGiftEmoji: leadEmoji,
              },
            ].sort((a, b) => b.coinsContributed - a.coinsContributed);
          }
        }

        const existingReceiverAcc = prev.creatorCoinAccounts[cleanRecipientKey];
        const matchedCreator = prev.creators.find(
          (c) => c.username.toLowerCase() === cleanRecipientKey
        );
        const nextCreatorCoinAccounts: Record<string, CreatorCoinAccount> = {
          ...prev.creatorCoinAccounts,
          [cleanRecipientKey]: {
            username: cleanRecipientKey,
            displayName: existingReceiverAcc?.displayName ?? recipientName,
            grossGiftedCoins: (existingReceiverAcc?.grossGiftedCoins ?? 0) + split.senderDebitCoins,
            netEarnedCoins: (existingReceiverAcc?.netEarnedCoins ?? 0) + split.receiverCreditCoins,
            withdrawableEarnedCoins:
              (existingReceiverAcc?.withdrawableEarnedCoins ?? existingReceiverAcc?.netEarnedCoins ?? 0) +
              bucketPlan.creatorWithdrawableCoins,
            nonWithdrawableBonusCoins:
              (existingReceiverAcc?.nonWithdrawableBonusCoins ?? 0) +
              bucketPlan.creatorBonusCoins,
            giftsReceivedCount: (existingReceiverAcc?.giftsReceivedCount ?? 0) + items.length,
            lastGiftEmoji: leadEmoji,
            lastUpdatedAt: now,
          },
        };
        const gKey = matchedCreator?.genreKey.toLowerCase();
        const prevBonus = prev.preferences.bonusCoinBalance ?? 0;
        const prevPurchased =
          prev.preferences.purchasedCoinBalance ??
          Math.max(0, prev.preferences.coinBalance - prevBonus);
        const nextBonusBal = Math.max(0, prevBonus - bucketPlan.bonusUsed);
        const nextPurchasedBal = Math.max(0, prevPurchased - bucketPlan.purchasedUsed);

        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            coinBalance: nextBonusBal + nextPurchasedBal,
            bonusCoinBalance: nextBonusBal,
            purchasedCoinBalance: nextPurchasedBal,
            totalSpentCoins: prev.preferences.totalSpentCoins + split.senderDebitCoins,
            creatorEarnedCoins: isSelfRecipient
              ? prev.preferences.creatorEarnedCoins + split.receiverCreditCoins
              : prev.preferences.creatorEarnedCoins,
            creatorWithdrawableCoins: isSelfRecipient
              ? (prev.preferences.creatorWithdrawableCoins ?? prev.preferences.creatorEarnedCoins) +
                bucketPlan.creatorWithdrawableCoins
              : prev.preferences.creatorWithdrawableCoins,
            creatorBonusEarnedCoins: isSelfRecipient
              ? (prev.preferences.creatorBonusEarnedCoins ?? 0) + bucketPlan.creatorBonusCoins
              : prev.preferences.creatorBonusEarnedCoins,
          },
          creatorCoinAccounts: nextCreatorCoinAccounts,
          creatorAffinity: matchedCreator
            ? {
                ...prev.creatorAffinity,
                [matchedCreator.id]: (prev.creatorAffinity[matchedCreator.id] ?? 0) + 4,
              }
            : prev.creatorAffinity,
          genreAffinity: gKey
            ? { ...prev.genreAffinity, [gKey]: (prev.genreAffinity[gKey] ?? 0) + 2 }
            : prev.genreAffinity,
          walletTransactions: [tx, ...prev.walletTransactions],
          giftHistory: [...historyEntries, ...prev.giftHistory],
          liveSessions: nextSessions,
          liveChats: nextLiveChats,
          supportersByRoom: nextSupporters,
        };
      });

      giftAnimationEngine.enqueue({
        id: now,
        giftId: pkg.id,
        category: pkg.dominantCategory,
        rarity:
          pkg.expenseBand === 'Monthly VIP'
            ? GiftRarity.LEGENDARY
            : pkg.expenseBand === 'Weekly Social'
              ? GiftRarity.EPIC
              : GiftRarity.RARE,
        coinCost: pkg.totalCoins,
        accentHex: pkg.accentColor,
        isPackage: true,
        packageEmojis: items.map((i) => i.emoji),
        senderUsername: state.preferences.myUsername,
        recipientName,
        recipientUsername: cleanRecipientKey,
        giftName: `${pkg.name} (${items.length})`,
        giftEmoji: leadEmoji,
        quantity: 1,
        totalCoins: split.senderDebitCoins,
        receiverCreditedCoins: split.receiverCreditCoins,
        platformFeeCoins: split.platformFeeCoins,
        pkMultiplierApplied: liveSessionId && targetSession?.pkBattle?.status === 'active' ? pkCalc.multiplier : undefined,
        isPremium: pkg.expenseBand !== 'Daily Micro',
        message: cleanMessage || undefined,
      });
      if (liveSessionId) {
        liveBattleFeed.publishGiftStreak({
          sessionId: liveSessionId,
          senderUsername: state.preferences.myUsername,
          giftEmoji: leadEmoji,
          giftName: pkg.name,
          coins: split.senderDebitCoins,
          pointsDelta: pkCalc.points,
          side: pkSide ?? 'host',
          pkMultiplier: pkCalc.multiplier,
          quantity: items.length,
        });
      }
      const quotaResult = giftScheduler.recordGiftUsage(
        state.preferences.myUsername,
        split.senderDebitCoins
      );
      if (!quotaResult.shouldNotifyLimitReached) {
        showMessage(
          cleanMessage
            ? `Sent ${leadEmoji} "${cleanMessage}" to @${cleanRecipientKey}!`
            : `-${split.senderDebitCoins} 🪙 from wallet • +${split.receiverCreditCoins} 🪙 to @${cleanRecipientKey}!`
        );
      }
      return true;
    },
    [
      showMessage,
      state.creators,
      state.customGifts,
      state.liveSessions,
      state.preferences.bonusCoinBalance,
      state.preferences.coinBalance,
      state.preferences.myUsername,
      state.preferences.purchasedCoinBalance,
    ]
  );

  const triggerAutonomousGiftDispatchNow = useCallback(
    (ruleId: string): boolean => {
      const rule = state.autonomousGiftRules.find((r) => r.id === ruleId);
      if (!rule) return false;

      const gift =
        [...GIFT_CATALOG, ...state.customGifts].find((g) => g.id === rule.giftId) ??
        GIFT_CATALOG[0];
      const qty = Math.max(1, Math.min(99, Math.round(rule.quantity)));
      const totalCost = (gift?.coinCost ?? rule.unitCoinCost) * qty;
      if (totalCost > MAX_GIFT_COINS) {
        showMessage(`Autonomous gift exceeds ${MAX_GIFT_COINS.toLocaleString()} coin single-gift limit.`);
        return false;
      }
      const split = computeGiftCoinSplit(totalCost);
      const currentBonusBal = state.preferences.bonusCoinBalance ?? 0;
      const currentPurchasedBal =
        state.preferences.purchasedCoinBalance ??
        Math.max(0, state.preferences.coinBalance - currentBonusBal);
      const bucketPlan = computeDualBucketGiftSpend(
        split.senderDebitCoins,
        currentBonusBal,
        currentPurchasedBal,
        split.receiverCreditCoins,
        split.platformFeeCoins
      );
      const now = Date.now();
      const todayIso = toIsoDateKey(new Date(now));
      const cleanRecipientKey = rule.recipientUsername
        .trim()
        .toLowerCase()
        .replace(/^@/, '');
      const cleanRuleNote = rule.note ? rule.note.trim().slice(0, 100) : '';

      const quotaCheck = giftScheduler.canSendGiftWithinQuota(
        state.preferences.myUsername,
        split.senderDebitCoins
      );
      if (!quotaCheck.allowed) {
        giftScheduler.notifyQuotaBlocked(
          state.preferences.myUsername,
          split.senderDebitCoins
        );
        return false;
      }

      if (
        state.preferences.coinBalance < split.senderDebitCoins ||
        state.preferences.coinBalance - split.senderDebitCoins <
          rule.guardrails.minReserveCoins
      ) {
        const reason =
          state.preferences.coinBalance < split.senderDebitCoins
            ? `Insufficient coins (${state.preferences.coinBalance}/${split.senderDebitCoins})`
            : `Skipped to protect reserve floor (${rule.guardrails.minReserveCoins} 🪙)`;
        const skippedLog: AutonomousGiftLogRecord = {
          id: `auto_log_skip_${now}`,
          ruleId: rule.id,
          ruleTitle: rule.title,
          direction: 'dispatched',
          status: 'skipped_guardrail',
          giftName: qty > 1 ? `${rule.giftName} ×${qty}` : rule.giftName,
          giftEmoji: rule.giftEmoji,
          giftCategory: rule.giftCategory,
          coinCost: split.senderDebitCoins,
          creatorCreditedCoins: split.receiverCreditCoins,
          platformFeeCoins: split.platformFeeCoins,
          quantity: qty,
          peerUsername: cleanRecipientKey,
          peerDisplayName: rule.recipientName,
          triggerMode: rule.triggerMode,
          scheduledDateKey: todayIso,
          scheduledTimeLocal: rule.sendTimeLocal,
          timestamp: now,
          reason,
          festivalId: rule.festivalId,
        };
        setState((prev) => ({
          ...prev,
          autonomousGiftLogs: [skippedLog, ...prev.autonomousGiftLogs],
        }));
        showMessage(reason);
        return false;
      }

      const qtySuffix = qty > 1 ? ` ×${qty}` : '';
      const tx: WalletTransaction = {
        id: `tx_auto_${now}`,
        title: `Auto Gift: ${rule.giftName}${qtySuffix} ${rule.giftEmoji}`,
        subtitle: `${rule.title} • -${split.senderDebitCoins} 🪙 → @${cleanRecipientKey} (+${bucketPlan.creatorWithdrawableCoins} withdrawable${bucketPlan.creatorBonusCoins > 0 ? ` +${bucketPlan.creatorBonusCoins} bonus` : ''})`,
        coinDelta: -split.senderDebitCoins,
        amountNpr: null,
        provider: null,
        txType: 'debit',
        status: 'Completed',
        createdAtLabel: 'Just now',
        timestamp: now,
        senderUsername: state.preferences.myUsername,
        receiverUsername: cleanRecipientKey,
        receiverCreditedCoins: split.receiverCreditCoins,
        platformFeeCoins: split.platformFeeCoins,
        senderBalanceAfter: state.preferences.coinBalance - split.senderDebitCoins,
        bonusCoinsDelta: -bucketPlan.bonusUsed,
        purchasedCoinsDelta: -bucketPlan.purchasedUsed,
        creatorWithdrawableDelta: bucketPlan.creatorWithdrawableCoins,
        creatorBonusDelta: bucketPlan.creatorBonusCoins,
        giftMessage: cleanRuleNote || undefined,
      };
      const gh: GiftHistoryRecord = {
        id: `gh_auto_${now}`,
        giftName: `${rule.giftName}${qtySuffix}`,
        giftEmoji: rule.giftEmoji,
        giftCategory: rule.giftCategory,
        coinCost: split.senderDebitCoins,
        receiverCreditedCoins: split.receiverCreditCoins,
        bonusCoinsUsed: bucketPlan.bonusUsed,
        purchasedCoinsUsed: bucketPlan.purchasedUsed,
        message: cleanRuleNote || undefined,
        peerUsername: cleanRecipientKey,
        recipientGender: rule.recipientGender,
        direction: 'sent',
        createdAtLabel: 'Autonomous',
        timestamp: now,
      };
      const logEntry: AutonomousGiftLogRecord = {
        id: `auto_log_${now}`,
        ruleId: rule.id,
        ruleTitle: rule.title,
        direction: 'dispatched',
        status: 'processed',
        giftName: `${rule.giftName}${qtySuffix}`,
        giftEmoji: rule.giftEmoji,
        giftCategory: rule.giftCategory,
        coinCost: split.senderDebitCoins,
        creatorCreditedCoins: split.receiverCreditCoins,
        platformFeeCoins: split.platformFeeCoins,
        quantity: qty,
        peerUsername: cleanRecipientKey,
        peerDisplayName: rule.recipientName,
        triggerMode: rule.triggerMode,
        scheduledDateKey: todayIso,
        scheduledTimeLocal: rule.sendTimeLocal,
        timestamp: now,
        reason: 'Autonomous gift rule processed and delivered.',
        festivalId: rule.festivalId,
      };

      setState((prev) => {
        const existingReceiverAcc = prev.creatorCoinAccounts[cleanRecipientKey];
        const nextCreatorCoinAccounts: Record<string, CreatorCoinAccount> = {
          ...prev.creatorCoinAccounts,
          [cleanRecipientKey]: {
            username: cleanRecipientKey,
            displayName: existingReceiverAcc?.displayName ?? rule.recipientName,
            grossGiftedCoins:
              (existingReceiverAcc?.grossGiftedCoins ?? 0) + split.senderDebitCoins,
            netEarnedCoins:
              (existingReceiverAcc?.netEarnedCoins ?? 0) + split.receiverCreditCoins,
            withdrawableEarnedCoins:
              (existingReceiverAcc?.withdrawableEarnedCoins ?? existingReceiverAcc?.netEarnedCoins ?? 0) +
              bucketPlan.creatorWithdrawableCoins,
            nonWithdrawableBonusCoins:
              (existingReceiverAcc?.nonWithdrawableBonusCoins ?? 0) +
              bucketPlan.creatorBonusCoins,
            giftsReceivedCount: (existingReceiverAcc?.giftsReceivedCount ?? 0) + qty,
            lastGiftEmoji: rule.giftEmoji,
            lastUpdatedAt: now,
          },
        };

        const nextRules = prev.autonomousGiftRules.map((r) => {
          if (r.id !== rule.id) return r;
          const nextStatus = r.recurrence === 'once' ? ('completed' as const) : r.status;
          const nextDate =
            r.recurrence === 'once'
              ? r.nextTriggerDateIso
              : resolveNextTriggerDateIso(
                  {
                    triggerMode: r.triggerMode,
                    recurrence: r.recurrence,
                    targetDateIso: r.targetDateIso,
                    bsMonthIndex: r.bsMonthIndex,
                    bsDay: r.bsDay,
                    festivalId: r.festivalId,
                    lastExecutedDateKey: todayIso,
                  },
                  new Date(now)
                );
          return {
            ...r,
            status: nextStatus,
            nextTriggerDateIso: nextDate,
            lastExecutedDateKey: todayIso,
            lastExecutedAt: now,
            executionCount: r.executionCount + 1,
            totalCoinsSpent: r.totalCoinsSpent + split.senderDebitCoins,
            updatedAt: now,
          };
        });

        const prevBonus = prev.preferences.bonusCoinBalance ?? 0;
        const prevPurchased =
          prev.preferences.purchasedCoinBalance ??
          Math.max(0, prev.preferences.coinBalance - prevBonus);
        const nextBonusBal = Math.max(0, prevBonus - bucketPlan.bonusUsed);
        const nextPurchasedBal = Math.max(0, prevPurchased - bucketPlan.purchasedUsed);

        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            coinBalance: nextBonusBal + nextPurchasedBal,
            bonusCoinBalance: nextBonusBal,
            purchasedCoinBalance: nextPurchasedBal,
            totalSpentCoins:
              prev.preferences.totalSpentCoins + split.senderDebitCoins,
          },
          creatorCoinAccounts: nextCreatorCoinAccounts,
          walletTransactions: [tx, ...prev.walletTransactions],
          giftHistory: [gh, ...prev.giftHistory],
          autonomousGiftRules: nextRules,
          autonomousGiftLogs: [logEntry, ...prev.autonomousGiftLogs],
        };
      });

      if (gift) {
        if (rule.festivalId) {
          giftAnimationEngine.enqueueFestiveGift({
            id: now,
            giftId: gift.id,
            category: gift.category,
            rarity: gift.rarity,
            coinCost: gift.coinCost,
            archetype: inferGiftArchetype(gift),
            accentHex: gift.accentHex,
            senderUsername: state.preferences.myUsername,
            recipientName: rule.recipientName,
            recipientUsername: cleanRecipientKey,
            giftName: gift.name,
            giftEmoji: gift.emoji,
            quantity: qty,
            totalCoins: split.senderDebitCoins,
            receiverCreditedCoins: split.receiverCreditCoins,
            platformFeeCoins: split.platformFeeCoins,
            isPremium: gift.tier === 'live_premium',
            festiveEventId: rule.festivalId,
            festiveEventName: rule.title,
            message: cleanRuleNote || undefined,
          });
        } else {
          giftAnimationEngine.enqueue({
            id: now,
            giftId: gift.id,
            category: gift.category,
            rarity: gift.rarity,
            coinCost: gift.coinCost,
            archetype: inferGiftArchetype(gift),
            accentHex: gift.accentHex,
            senderUsername: state.preferences.myUsername,
            recipientName: rule.recipientName,
            recipientUsername: cleanRecipientKey,
            giftName: gift.name,
            giftEmoji: gift.emoji,
            quantity: qty,
            totalCoins: split.senderDebitCoins,
            receiverCreditedCoins: split.receiverCreditCoins,
            platformFeeCoins: split.platformFeeCoins,
            isPremium: gift.tier === 'live_premium',
            message: cleanRuleNote || undefined,
          });
        }
      }

      if (rule.festivalId) {
        festivalRitualEngine.triggerDeliverySoundscape(
          rule.festivalId,
          state.preferences.soundEffectsEnabled
        );
      }

      setLatestAutonomousGiftSend({
        id: now + Math.floor(Math.random() * 1000) + 1,
        giftId: rule.giftId,
        giftName: rule.giftName,
        giftEmoji: rule.giftEmoji,
        quantity: qty,
        totalCoins: split.senderDebitCoins,
        recipientUsername: cleanRecipientKey,
        recipientName: rule.recipientName,
        ruleTitle: rule.title,
        festivalId: rule.festivalId,
        message: cleanRuleNote || undefined,
      });

      const quotaResult = giftScheduler.recordGiftUsage(
        state.preferences.myUsername,
        split.senderDebitCoins
      );
      if (!quotaResult.shouldNotifyLimitReached) {
        showMessage(
          `Autonomous gift ${rule.giftEmoji} ${rule.giftName}${qtySuffix} dispatched to @${cleanRecipientKey}!`
        );
      }
      return true;
    },
    [
      showMessage,
      state.autonomousGiftRules,
      state.customGifts,
      state.preferences.bonusCoinBalance,
      state.preferences.coinBalance,
      state.preferences.myUsername,
      state.preferences.purchasedCoinBalance,
      state.preferences.soundEffectsEnabled,
    ]
  );

  const toggleAutonomousRuleStatus = useCallback(
    (ruleId: string) => {
      setState((prev) => ({
        ...prev,
        autonomousGiftRules: prev.autonomousGiftRules.map((r) => {
          if (r.id !== ruleId || r.status === 'completed') return r;
          const nextStatus = r.status === 'active' ? ('paused' as const) : ('active' as const);
          return { ...r, status: nextStatus, updatedAt: Date.now() };
        }),
      }));
      showMessage('Autonomous gift schedule updated');
    },
    [showMessage]
  );

  const scheduleBatchGifts = useCallback(
    (params: {
      title: string;
      creatorIds: string[];
      gift: GiftItem;
      quantity: number;
      recurrence: 'weekly' | 'monthly' | 'yearly';
      startDateIso: string;
      sendTimeLocal: string;
      note?: string;
      triggerMode?: AutonomousGiftRule['triggerMode'];
    }): { ok: boolean; count: number; totalCoinsPerCycle: number } => {
      const selectedCreators = state.creators.filter((c) =>
        params.creatorIds.includes(c.id)
      );
      if (selectedCreators.length === 0) {
        showMessage('Select at least one creator to schedule gifts');
        return { ok: false, count: 0, totalCoinsPerCycle: 0 };
      }

      const plan = giftScheduler.buildBatchGiftRules({
        title: params.title,
        creators: selectedCreators,
        gift: params.gift,
        quantity: params.quantity,
        recurrence: params.recurrence,
        startDateIso: params.startDateIso,
        sendTimeLocal: params.sendTimeLocal,
        myUsername: state.preferences.myUsername,
        note: params.note,
        triggerMode: params.triggerMode,
      });

      if (plan.rules.length === 0) {
        showMessage('No eligible recipients in selection');
        return { ok: false, count: 0, totalCoinsPerCycle: 0 };
      }

      setState((prev) => ({
        ...prev,
        autonomousGiftRules: [...plan.rules, ...prev.autonomousGiftRules],
      }));

      const quotaStatus = giftScheduler.getDailyQuotaStatus(state.preferences.myUsername);
      const quotaWarn =
        plan.totalCoinsPerCycle > quotaStatus.dailyLimitCoins
          ? ` (heads up: ${plan.totalCoinsPerCycle} 🪙/cycle exceeds daily quota ${quotaStatus.dailyLimitCoins} 🪙)`
          : '';
      showMessage(
        `Scheduled ${plan.batchLabel} for ${plan.creatorCount} creator${plan.creatorCount > 1 ? 's' : ''} (${plan.totalCoinsPerCycle.toLocaleString()} 🪙/cycle)${quotaWarn}`
      );
      return {
        ok: true,
        count: plan.creatorCount,
        totalCoinsPerCycle: plan.totalCoinsPerCycle,
      };
    },
    [showMessage, state.creators, state.preferences.myUsername]
  );

  const toggleBatchGroupStatus = useCallback(
    (batchId: string) => {
      setState((prev) => {
        const matching = prev.autonomousGiftRules.filter(
          (r) => (r.batchId || `single_${r.id}`) === batchId
        );
        const anyActive = matching.some((r) => r.status === 'active');
        const nextStatus = anyActive ? ('paused' as const) : ('active' as const);
        return {
          ...prev,
          autonomousGiftRules: prev.autonomousGiftRules.map((r) =>
            (r.batchId || `single_${r.id}`) === batchId && r.status !== 'completed'
              ? { ...r, status: nextStatus, updatedAt: Date.now() }
              : r
          ),
        };
      });
      showMessage('Batch gifting schedule updated');
    },
    [showMessage]
  );

  const dispatchBatchGroupNow = useCallback(
    (batchId: string): number => {
      const groupRules = state.autonomousGiftRules.filter(
        (r) =>
          (r.batchId || `single_${r.id}`) === batchId && r.status === 'active'
      );
      let dispatchedCount = 0;
      for (const r of groupRules) {
        const ok = triggerAutonomousGiftDispatchNow(r.id);
        if (!ok) break;
        dispatchedCount += 1;
      }
      if (dispatchedCount > 1) {
        showMessage(`Batch dispatched ${dispatchedCount} autonomous gifts!`);
      }
      return dispatchedCount;
    },
    [showMessage, state.autonomousGiftRules, triggerAutonomousGiftDispatchNow]
  );

  const armFestivalAutoGift = useCallback(
    (
      festival: UpcomingNepaliFestival,
      creator?: CreatorProfile,
      customGift?: GiftItem,
      sendTimeLocal?: string
    ): { ok: boolean; alreadyArmed: boolean; ruleId: string; ruleTitle: string } => {
      const targetGift =
        customGift ??
        GIFT_CATALOG.find((g) => g.id === festival.recommendedGiftId) ??
        GIFT_CATALOG[0];
      const targetCreator =
        creator ??
        state.creators.find((c) => !c.isBlocked && c.isFollowing) ??
        state.creators[0];

      if (!targetCreator || !targetGift) {
        return { ok: false, alreadyArmed: false, ruleId: '', ruleTitle: '' };
      }

      const existing = state.autonomousGiftRules.find(
        (r) =>
          r.status === 'active' &&
          r.triggerMode === 'bs_festival' &&
          r.festivalId === festival.id &&
          r.giftId === targetGift.id &&
          r.recipientUsername.toLowerCase() === targetCreator.username.toLowerCase()
      );
      if (existing) {
        showMessage(
          `Already armed: ${targetGift.emoji} ${targetGift.name} for ${festival.nameEn.split(' (')[0]} (${existing.nextTriggerDateIso})`
        );
        return {
          ok: true,
          alreadyArmed: true,
          ruleId: existing.id,
          ruleTitle: existing.title,
        };
      }

      const curation = giftScheduler.getCurationForFestival(festival.id);
      const cronParts = (curation?.cronExpression ?? '30 8 * * *').split(' ');
      const defaultTime = `${String(Number(cronParts[1] ?? 8)).padStart(2, '0')}:${String(Number(cronParts[0] ?? 30)).padStart(2, '0')}`;
      const baseInput = buildFestivalAutoRuleInput(
        festival,
        targetGift,
        targetCreator,
        sendTimeLocal ?? defaultTime
      );
      const now = Date.now();
      const newRule: AutonomousGiftRule = {
        ...baseInput,
        id: `auto_rule_fest_${festival.id}_${now}`,
        nextTriggerDateIso: baseInput.targetDateIso,
        lastExecutedDateKey: null,
        lastExecutedAt: null,
        executionCount: 0,
        totalCoinsSpent: 0,
        createdAt: now,
        updatedAt: now,
      };

      setState((prev) => {
        const nextRules = [newRule, ...prev.autonomousGiftRules];
        syncAutonomousRulesToServer(nextRules).catch(() => {});
        return {
          ...prev,
          autonomousGiftRules: nextRules,
        };
      });

      const shortFest = festival.nameEn.split(' (')[0];
      showMessage(
        `Armed ${targetGift.emoji} ${targetGift.name} for ${shortFest} (${newRule.nextTriggerDateIso}) → @${targetCreator.username}`
      );
      return {
        ok: true,
        alreadyArmed: false,
        ruleId: newRule.id,
        ruleTitle: newRule.title,
      };
    },
    [showMessage, state.autonomousGiftRules, state.creators]
  );

  const scheduleFestiveBundleStaggered = useCallback(
    (
      bundleId: string,
      creator?: CreatorProfile
    ): { ok: boolean; stepsCount: number; totalCoins: number; bundleName: string } => {
      const targetCreator =
        creator ??
        state.creators.find((c) => !c.isBlocked && c.isFollowing) ??
        state.creators[0];
      if (!targetCreator) {
        return { ok: false, stepsCount: 0, totalCoins: 0, bundleName: '' };
      }

      const built = festivalGiftEngine.buildStaggeredBundleRuleInputs(
        bundleId,
        targetCreator,
        new Date()
      );
      if (!built || built.rules.length === 0) {
        return { ok: false, stepsCount: 0, totalCoins: 0, bundleName: '' };
      }

      const now = Date.now();
      const newRules: AutonomousGiftRule[] = built.rules.map((input, idx) => ({
        ...input,
        id: `auto_rule_pack_${built.bundle.id}_${now}_${idx}`,
        nextTriggerDateIso: input.targetDateIso,
        lastExecutedDateKey: null,
        lastExecutedAt: null,
        executionCount: 0,
        totalCoinsSpent: 0,
        createdAt: now + idx,
        updatedAt: now + idx,
      }));

      setState((prev) => {
        const nextRules = [...newRules, ...prev.autonomousGiftRules];
        syncAutonomousRulesToServer(nextRules).catch(() => {});
        return {
          ...prev,
          autonomousGiftRules: nextRules,
        };
      });

      showMessage(
        `Scheduled ${built.bundle.nameEn} (${newRules.length} staggered gifts) → @${targetCreator.username}`
      );
      return {
        ok: true,
        stepsCount: newRules.length,
        totalCoins: built.totalCoins,
        bundleName: built.bundle.nameEn,
      };
    },
    [showMessage, state.creators]
  );

  const evaluateDueAutonomousRulesForDate = useCallback(
    (
      evalDate: Date = new Date(),
      options?: { ignoreTimeWindow?: boolean; festivalIdFilter?: string }
    ): number => {
      const dateKey = toIsoDateKey(evalDate);
      const blockedSet = new Set(
        state.creators
          .filter((c) => c.isBlocked)
          .map((c) => c.username.trim().toLowerCase())
      );
      const executedKeys = new Set<string>(autoDispatchedKeysRef.current);
      for (const log of state.autonomousGiftLogs) {
        if (log.ruleId && log.status === 'processed') {
          executedKeys.add(`${log.ruleId}:${log.scheduledDateKey}`);
        }
      }
      for (const r of state.autonomousGiftRules) {
        if (r.lastExecutedDateKey) {
          executedKeys.add(`${r.id}:${r.lastExecutedDateKey}`);
        }
      }

      const todayAutoSpentCoins = computeDailyAutoSpentCoins(
        state.autonomousGiftLogs.map((l) => ({
          id: l.id,
          ruleId: l.ruleId ?? l.id,
          ruleTitle: l.ruleTitle,
          giftId: '',
          giftName: l.giftName,
          giftEmoji: l.giftEmoji,
          quantity: l.quantity,
          coinsDebited: l.coinCost,
          creatorCreditedCoins: l.creatorCreditedCoins,
          platformFeeCoins: l.platformFeeCoins,
          recipientUsername: l.peerUsername,
          scheduledDateKey: l.scheduledDateKey,
          executedAt: l.timestamp,
          status:
            l.status === 'processed'
              ? 'executed'
              : l.status === 'failed'
                ? 'failed'
                : 'skipped_guardrail',
          reason: l.reason ?? '',
          idempotencyKey: `${l.ruleId ?? l.id}:${l.scheduledDateKey}`,
        })),
        dateKey
      );

      let runningBalance = state.preferences.coinBalance;
      let runningSpent = todayAutoSpentCoins;
      let dispatched = 0;

      for (const rule of state.autonomousGiftRules) {
        if (options?.festivalIdFilter && rule.festivalId !== options.festivalIdFilter) {
          continue;
        }
        const evaluation = evaluateAutonomousRuleForDate(rule, {
          now: evalDate,
          coinBalance: runningBalance,
          todayAutoSpentCoins: runningSpent,
          myUsername: state.preferences.myUsername,
          blockedCreatorUsernames: blockedSet,
          executedIdempotencyKeys: executedKeys,
          ignoreTimeWindow: options?.ignoreTimeWindow ?? false,
        });

        if (evaluation.shouldExecute) {
          if (autoDispatchedKeysRef.current.has(evaluation.idempotencyKey)) {
            continue;
          }
          autoDispatchedKeysRef.current.add(evaluation.idempotencyKey);
          const ok = triggerAutonomousGiftDispatchNow(rule.id);
          if (ok) {
            runningBalance = Math.max(0, runningBalance - evaluation.grossCoins);
            runningSpent += evaluation.grossCoins;
            dispatched += 1;
          }
        }
      }

      return dispatched;
    },
    [
      state.autonomousGiftLogs,
      state.autonomousGiftRules,
      state.creators,
      state.preferences.coinBalance,
      state.preferences.myUsername,
      triggerAutonomousGiftDispatchNow,
    ]
  );

  const simulateFestivalDateDispatch = useCallback(
    (festival: UpcomingNepaliFestival): number => {
      const targetIso = findNextAdDateForBsDay(
        festival.bsMonthIndex,
        festival.bsDay,
        new Date(),
        true
      );
      const simDate = parseIsoDateLocal(targetIso);

      // Check if an active rule for this festival already exists; if not, arm one cleanly
      const hasRule = state.autonomousGiftRules.some(
        (r) => r.status === 'active' && r.festivalId === festival.id
      );
      if (!hasRule) {
        const armed = armFestivalAutoGift(festival);
        if (armed.ok && armed.ruleId) {
          // Dispatch immediately on next tick or fall through with direct trigger for instant preview
          return triggerAutonomousGiftDispatchNow(armed.ruleId) ? 1 : 0;
        }
      }

      const count = evaluateDueAutonomousRulesForDate(simDate, {
        ignoreTimeWindow: true,
        festivalIdFilter: festival.id,
      });

      if (count === 0) {
        // Re-trigger the matching active festival rule for visual date-test demonstration
        const matchingRule = state.autonomousGiftRules.find(
          (r) => r.status === 'active' && r.festivalId === festival.id
        );
        if (matchingRule && triggerAutonomousGiftDispatchNow(matchingRule.id)) {
          return 1;
        }
      }
      return count;
    },
    [
      armFestivalAutoGift,
      evaluateDueAutonomousRulesForDate,
      state.autonomousGiftRules,
      triggerAutonomousGiftDispatchNow,
    ]
  );

  // Automatic Date-Based Autonomous Gift Scheduler (runs on mount + every 60s)
  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      evaluateDueAutonomousRulesForDate(new Date());
    }, 1200);
    const intervalId = window.setInterval(() => {
      evaluateDueAutonomousRulesForDate(new Date());
    }, 60_000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [evaluateDueAutonomousRulesForDate]);

  const getLiveChat = useCallback(
    (sessionId: string): LiveChatMessage[] => state.liveChats[sessionId] ?? INITIAL_LIVE_CHAT,
    [state.liveChats]
  );

  const getSupporters = useCallback(
    (sessionId: string): SupporterEntry[] => state.supportersByRoom[sessionId] ?? INITIAL_SUPPORTERS,
    [state.supportersByRoom]
  );

  const sendLiveChat = useCallback((sessionId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => {
      const msg: LiveChatMessage = {
        id: `lc_${Date.now()}`,
        senderName: prev.preferences.myUsername,
        message: clean,
      };
      return {
        ...prev,
        liveChats: {
          ...prev.liveChats,
          [sessionId]: [...(prev.liveChats[sessionId] ?? INITIAL_LIVE_CHAT), msg],
        },
      };
    });
  }, []);

  const startLiveBroadcast = useCallback(
    ({
      title,
      category,
      giftGoalTarget,
      genreKey,
      templateId,
      filterPreset,
      maxParticipants,
      pinnedNotice,
      startWithPk,
    }: {
      title: string;
      category: string;
      giftGoalTarget: number;
      genreKey?: string;
      templateId?: string;
      filterPreset?: string;
      maxParticipants?: number;
      pinnedNotice?: string | null;
      startWithPk?: boolean;
    }): LiveSession => {
      const now = Date.now();
      const id = `live_host_${now}`;
      const defaultOpponent = state.creators.find((c) => !c.isBlocked) ?? SEED_CREATORS[0];
      const initialPk: LivePkBattle | null = startWithPk
        ? {
            isActive: true,
            status: 'active',
            opponentId: defaultOpponent.id,
            opponentName: defaultOpponent.displayName,
            opponentUsername: defaultOpponent.username,
            opponentVerified: defaultOpponent.verified,
            opponentGenreKey: defaultOpponent.genreKey,
            hostScore: 0,
            opponentScore: 0,
            remainingSec: PK_RULES.DEFAULT_DURATION_SEC,
            durationSec: PK_RULES.DEFAULT_DURATION_SEC,
            roundNumber: 1,
            winnerSide: null,
            surgeWindowSec: PK_RULES.SURGE_WINDOW_SEC,
            surgeMultiplier: PK_RULES.SURGE_MULTIPLIER,
            hostWinStreak: 0,
          }
        : null;

      const resolvedMaxSeats = Math.min(MAX_STAGE_SEATS, Math.max(2, maxParticipants ?? MAX_STAGE_SEATS));

      const newSession: LiveSession = {
        id,
        hostId: MY_USER_ID,
        hostName: state.preferences.myDisplayName,
        hostUsername: state.preferences.myUsername,
        hostVerified: false,
        title: title.trim() || `${state.preferences.myDisplayName}'s LIVE Studio`,
        category,
        viewerCount: 24,
        giftGoalCurrent: 0,
        giftGoalTarget: giftGoalTarget || 2000,
        isScheduled: false,
        genreKey: genreKey || category.toLowerCase(),
        streamKey: id,
        isBackendLive: true,
        maxParticipants: resolvedMaxSeats,
        participants: [
          {
            userId: MY_USER_ID,
            username: state.preferences.myUsername,
            displayName: state.preferences.myDisplayName,
            role: 'HOST',
            micMuted: false,
            cameraOff: false,
            seatIndex: 0,
            isLocal: true,
          },
        ],
        publishReady: true,
        templateId: templateId ?? 'tpl_acoustic',
        filterPreset: filterPreset ?? 'Original',
        pinnedNotice: pinnedNotice ?? null,
        hostMicMuted: false,
        slowChatMode: false,
        stageRules: { ...DEFAULT_STAGE_RULES, pkLockedSeats: Boolean(startWithPk) },
        pendingRequests: [],
        pkBattle: initialPk,
        activePoll: null,
      };
      setState((prev) => ({
        ...prev,
        liveSessions: [newSession, ...prev.liveSessions],
        liveChats: {
          ...prev.liveChats,
          [id]: [
            {
              id: `lc_${now}`,
              senderName: 'tiknp_studio',
              message: startWithPk
                ? `Studio Room LIVE + PK Battle vs @${defaultOpponent.username} started! ⚡`
                : `Studio Room is LIVE with ${resolvedMaxSeats}-seat stage! Say namaste 👋`,
            },
          ],
        },
        supportersByRoom: {
          ...prev.supportersByRoom,
          [id]: [],
        },
      }));
      showMessage(startWithPk ? 'You are LIVE in PK Battle Arena!' : 'Studio Room is LIVE now!');
      return newSession;
    },
    [showMessage, state.creators, state.preferences.myDisplayName, state.preferences.myUsername]
  );

  const endLiveBroadcast = useCallback(
    (sessionId: string) => {
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.filter((s) => s.id !== sessionId),
      }));
      showMessage('LIVE broadcast ended');
    },
    [showMessage]
  );

  const updateStageRules = useCallback(
    (sessionId: string, patch: Partial<LiveStageRules>) => {
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                stageRules: {
                  ...DEFAULT_STAGE_RULES,
                  ...(s.stageRules ?? {}),
                  ...patch,
                },
              }
            : s
        ),
      }));
      showMessage('16-seat stage rules updated');
    },
    [showMessage]
  );

  const inviteCreatorToStage = useCallback(
    (sessionId: string, creator: CreatorProfile) => {
      const targetSession = state.liveSessions.find((s) => s.id === sessionId);
      if (!targetSession) return;
      const decision = evaluateStageJoinEligibility({
        session: targetSession,
        userId: creator.id,
        isBlocked: creator.isBlocked,
        bypassApproval: true,
      });
      if (!decision.allowed) {
        showMessage(decision.reason);
        return;
      }
      const rules = { ...DEFAULT_STAGE_RULES, ...(targetSession.stageRules ?? {}) };
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) => {
          if (s.id !== sessionId) return s;
          if (s.participants.some((p) => p.userId === creator.id)) return s;
          const nextParticipant: LiveStageParticipant = {
            userId: creator.id,
            username: creator.username,
            displayName: creator.displayName,
            role: 'GUEST',
            micMuted: rules.muteOnEntry,
            cameraOff: false,
            seatIndex: decision.seatIndex,
            isLocal: false,
          };
          return {
            ...s,
            participants: [...s.participants, nextParticipant],
            pendingRequests: (s.pendingRequests ?? []).filter((r) => r.userId !== creator.id),
          };
        }),
      }));
      showMessage(`Seated @${creator.username} at Seat #${decision.seatIndex + 1}`);
    },
    [showMessage, state.liveSessions]
  );

  const approveStageRequest = useCallback(
    (sessionId: string, userId: string) => {
      const session = state.liveSessions.find((s) => s.id === sessionId);
      const req = session?.pendingRequests?.find((r) => r.userId === userId);
      if (!session || !req) return;
      const decision = evaluateStageJoinEligibility({
        session,
        userId,
        bypassApproval: true,
      });
      if (!decision.allowed) {
        showMessage(decision.reason);
        return;
      }
      const rules = { ...DEFAULT_STAGE_RULES, ...(session.stageRules ?? {}) };
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) => {
          if (s.id !== sessionId) return s;
          return {
            ...s,
            participants: [
              ...s.participants,
              {
                userId: req.userId,
                username: req.username,
                displayName: req.displayName,
                role: 'GUEST',
                micMuted: rules.muteOnEntry,
                cameraOff: false,
                seatIndex: decision.seatIndex,
                isLocal: req.userId === MY_USER_ID,
              },
            ],
            pendingRequests: (s.pendingRequests ?? []).filter((r) => r.userId !== userId),
          };
        }),
      }));
      showMessage(`Approved @${req.username} for Seat #${decision.seatIndex + 1}`);
    },
    [showMessage, state.liveSessions]
  );

  const declineStageRequest = useCallback(
    (sessionId: string, userId: string) => {
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                pendingRequests: (s.pendingRequests ?? []).filter((r) => r.userId !== userId),
              }
            : s
        ),
      }));
      showMessage('Stage join request declined');
    },
    [showMessage]
  );

  const removeStageParticipant = useCallback(
    (sessionId: string, userId: string) => {
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) =>
          s.id === sessionId
            ? { ...s, participants: s.participants.filter((p) => p.userId !== userId) }
            : s
        ),
      }));
      showMessage('Updated LIVE stage roster');
    },
    [showMessage]
  );

  const toggleParticipantMic = useCallback((sessionId: string, userId: string) => {
    setState((prev) => ({
      ...prev,
      liveSessions: prev.liveSessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              participants: s.participants.map((p) =>
                p.userId === userId ? { ...p, micMuted: !p.micMuted } : p
              ),
            }
          : s
      ),
    }));
  }, []);

  const joinLiveStageAsGuest = useCallback(
    (sessionId: string) => {
      const targetSession = state.liveSessions.find((s) => s.id === sessionId);
      if (!targetSession) return;
      const decision = evaluateStageJoinEligibility({
        session: targetSession,
        userId: MY_USER_ID,
        bypassApproval: targetSession.hostId === MY_USER_ID,
      });
      if (!decision.allowed) {
        showMessage(decision.reason);
        return;
      }
      const rules = { ...DEFAULT_STAGE_RULES, ...(targetSession.stageRules ?? {}) };
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) => {
          if (s.id !== sessionId) return s;
          if (decision.mode === 'queue_request') {
            const existingQueue = s.pendingRequests ?? [];
            if (existingQueue.some((r) => r.userId === MY_USER_ID)) return s;
            return {
              ...s,
              pendingRequests: [
                ...existingQueue,
                {
                  userId: MY_USER_ID,
                  username: prev.preferences.myUsername,
                  displayName: prev.preferences.myDisplayName,
                  requestedAt: Date.now(),
                },
              ],
            };
          }
          if (s.participants.some((p) => p.userId === MY_USER_ID)) return s;
          return {
            ...s,
            participants: [
              ...s.participants,
              {
                userId: MY_USER_ID,
                username: prev.preferences.myUsername,
                displayName: prev.preferences.myDisplayName,
                role: 'GUEST',
                micMuted: rules.muteOnEntry,
                cameraOff: false,
                seatIndex: decision.seatIndex,
                isLocal: true,
              },
            ],
          };
        }),
      }));
      showMessage(decision.reason);
    },
    [showMessage, state.liveSessions]
  );

  const leaveLiveStage = useCallback(
    (sessionId: string) => {
      removeStageParticipant(sessionId, MY_USER_ID);
    },
    [removeStageParticipant]
  );

  const updateLiveRoomSettings = useCallback(
    (
      sessionId: string,
      patch: Partial<
        Pick<
          LiveSession,
          'title' | 'giftGoalTarget' | 'templateId' | 'filterPreset' | 'pinnedNotice' | 'hostMicMuted' | 'slowChatMode' | 'category'
        >
      >
    ) => {
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) => (s.id === sessionId ? { ...s, ...patch } : s)),
      }));
    },
    []
  );

  const startPkBattle = useCallback(
    (sessionId: string, opponent: CreatorProfile, durationSec = PK_RULES.DEFAULT_DURATION_SEC) => {
      const now = Date.now();
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) => {
          if (s.id !== sessionId) return s;
          const nextRound = (s.pkBattle?.roundNumber ?? 0) + 1;
          return {
            ...s,
            templateId: 'tpl_pk',
            pkBattle: {
              isActive: true,
              status: 'active',
              opponentId: opponent.id,
              opponentName: opponent.displayName,
              opponentUsername: opponent.username,
              opponentVerified: opponent.verified,
              opponentGenreKey: opponent.genreKey,
              hostScore: 0,
              opponentScore: 0,
              remainingSec: durationSec,
              durationSec,
              roundNumber: nextRound,
              winnerSide: null,
              surgeWindowSec: PK_RULES.SURGE_WINDOW_SEC,
              surgeMultiplier: PK_RULES.SURGE_MULTIPLIER,
              hostWinStreak: s.pkBattle?.hostWinStreak ?? 0,
            },
          };
        }),
        liveChats: {
          ...prev.liveChats,
          [sessionId]: [
            ...(prev.liveChats[sessionId] ?? INITIAL_LIVE_CHAT),
            {
              id: `lc_pk_${now}`,
              senderName: 'pk_arena',
              message: `PK Battle Round started vs @${opponent.username} (${Math.round(durationSec / 60)}m • Final 30s 2× Surge)! ⚡`,
              isGift: true,
              giftEmoji: '⚡',
            },
          ],
        },
      }));
      showMessage(`PK Battle started vs @${opponent.username}!`);
    },
    [showMessage]
  );

  const boostPkScore = useCallback(
    (sessionId: string, side: 'host' | 'opponent', points: number) => {
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) => {
          if (s.id !== sessionId || !s.pkBattle || s.pkBattle.status !== 'active') return s;
          return {
            ...s,
            pkBattle: {
              ...s.pkBattle,
              hostScore: side === 'host' ? s.pkBattle.hostScore + points : s.pkBattle.hostScore,
              opponentScore:
                side === 'opponent' ? s.pkBattle.opponentScore + points : s.pkBattle.opponentScore,
            },
          };
        }),
      }));
      liveBattleFeed.publishScoreImpact({
        sessionId,
        side,
        pointsDelta: points,
        contributorUsername: state.preferences.myUsername,
        giftEmoji: '⚡',
        multiplier: points >= 2 ? 2 : 1,
      });
    },
    [state.preferences.myUsername]
  );

  const triggerPkSurgeWindow = useCallback(
    (sessionId: string) => {
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) => {
          if (s.id !== sessionId || !s.pkBattle || s.pkBattle.status !== 'active') return s;
          const surgeSec = s.pkBattle.surgeWindowSec ?? PK_RULES.SURGE_WINDOW_SEC;
          return {
            ...s,
            pkBattle: {
              ...s.pkBattle,
              remainingSec: Math.min(s.pkBattle.remainingSec, surgeSec),
              surgeMultiplier: s.pkBattle.surgeMultiplier ?? PK_RULES.SURGE_MULTIPLIER,
            },
          };
        }),
      }));
      showMessage('⚡ Final 30s 2× Power Surge active!');
    },
    [showMessage]
  );

  const completePkRound = useCallback(
    (sessionId: string) => {
      setState((prev) => {
        const target = prev.liveSessions.find((s) => s.id === sessionId);
        const pk = target?.pkBattle;
        if (!target || !pk || !pk.isActive || pk.status === 'ended') return prev;
        const winnerSide: 'host' | 'opponent' | 'draw' =
          pk.hostScore > pk.opponentScore
            ? 'host'
            : pk.opponentScore > pk.hostScore
              ? 'opponent'
              : 'draw';
        const nextStreak =
          winnerSide === 'host'
            ? (pk.hostWinStreak ?? 0) + 1
            : winnerSide === 'opponent'
              ? 0
              : pk.hostWinStreak ?? 0;
        const topSup = prev.supportersByRoom[sessionId]?.[0]?.username ?? prev.preferences.myUsername;
        const histRecord: PkBattleHistoryRecord = {
          id: `pk_hist_${Date.now()}_${sessionId}`,
          sessionId,
          hostName: target.hostName,
          hostUsername: target.hostUsername,
          opponentName: pk.opponentName,
          opponentUsername: pk.opponentUsername,
          hostScore: pk.hostScore,
          opponentScore: pk.opponentScore,
          winnerSide,
          durationSec: pk.durationSec,
          totalCoins: pk.hostScore + pk.opponentScore,
          topContributor: topSup,
          endedAt: Date.now(),
        };
        return {
          ...prev,
          pkBattleHistory: [histRecord, ...prev.pkBattleHistory].slice(0, 30),
          liveSessions: prev.liveSessions.map((s) =>
            s.id === sessionId && s.pkBattle
              ? {
                  ...s,
                  pkBattle: {
                    ...s.pkBattle,
                    remainingSec: 0,
                    status: 'ended' as const,
                    winnerSide,
                    hostWinStreak: nextStreak,
                    endedAt: Date.now(),
                  },
                }
              : s
          ),
        };
      });
      showMessage('🏆 PK Round finished! Winner crowned.');
    },
    [showMessage]
  );

  const endPkBattle = useCallback(
    (sessionId: string) => {
      setState((prev) => {
        const target = prev.liveSessions.find((s) => s.id === sessionId);
        const pk = target?.pkBattle;
        const nextHist =
          target && pk && pk.isActive && pk.status !== 'ended'
            ? [
                {
                  id: `pk_hist_${Date.now()}_${sessionId}`,
                  sessionId,
                  hostName: target.hostName,
                  hostUsername: target.hostUsername,
                  opponentName: pk.opponentName,
                  opponentUsername: pk.opponentUsername,
                  hostScore: pk.hostScore,
                  opponentScore: pk.opponentScore,
                  winnerSide:
                    pk.hostScore > pk.opponentScore
                      ? ('host' as const)
                      : pk.opponentScore > pk.hostScore
                        ? ('opponent' as const)
                        : ('draw' as const),
                  durationSec: pk.durationSec,
                  totalCoins: pk.hostScore + pk.opponentScore,
                  topContributor: prev.supportersByRoom[sessionId]?.[0]?.username ?? prev.preferences.myUsername,
                  endedAt: Date.now(),
                },
                ...prev.pkBattleHistory,
              ].slice(0, 30)
            : prev.pkBattleHistory;
        return {
          ...prev,
          pkBattleHistory: nextHist,
          liveSessions: prev.liveSessions.map((s) =>
            s.id === sessionId ? { ...s, pkBattle: null } : s
          ),
        };
      });
      showMessage('PK Battle closed & archived to Battle History');
    },
    [showMessage]
  );

  const launchLivePoll = useCallback(
    (sessionId: string, question: string, options: string[]) => {
      const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
      if (!question.trim() || cleanOpts.length < 2) return;
      const poll: LivePoll = {
        id: `poll_${Date.now()}`,
        question: question.trim(),
        options: cleanOpts.slice(0, 3).map((label) => ({ label, votes: 0 })),
        votedOptionIndex: null,
      };
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) =>
          s.id === sessionId ? { ...s, activePoll: poll } : s
        ),
      }));
      showMessage('LIVE Poll launched!');
    },
    [showMessage]
  );

  const voteLivePoll = useCallback(
    (sessionId: string, optionIndex: number) => {
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) => {
          if (s.id !== sessionId || !s.activePoll) return s;
          const prevVote = s.activePoll.votedOptionIndex;
          if (prevVote === optionIndex) return s;
          return {
            ...s,
            activePoll: {
              ...s.activePoll,
              votedOptionIndex: optionIndex,
              options: s.activePoll.options.map((opt, idx) => {
                if (idx === optionIndex) return { ...opt, votes: opt.votes + 1 };
                if (idx === prevVote) return { ...opt, votes: Math.max(0, opt.votes - 1) };
                return opt;
              }),
            },
          };
        }),
      }));
      showMessage('Vote recorded');
    },
    [showMessage]
  );

  const closeLivePoll = useCallback(
    (sessionId: string) => {
      setState((prev) => ({
        ...prev,
        liveSessions: prev.liveSessions.map((s) =>
          s.id === sessionId ? { ...s, activePoll: null } : s
        ),
      }));
      showMessage('LIVE Poll closed');
    },
    [showMessage]
  );

  const triggerStudioSfx = useCallback(
    (sessionId: string, label: string, emoji: string) => {
      const now = Date.now();
      setState((prev) => ({
        ...prev,
        liveChats: {
          ...prev.liveChats,
          [sessionId]: [
            ...(prev.liveChats[sessionId] ?? INITIAL_LIVE_CHAT),
            {
              id: `lc_sfx_${now}`,
              senderName: 'studio_sfx',
              message: `played ${label} soundboard effect`,
              isGift: true,
              giftEmoji: emoji,
            },
          ],
        },
      }));
      showMessage(`${emoji} ${label} played on stage`);
    },
    [showMessage]
  );

  const openOrCreateConversation = useCallback(
    (creator: CreatorProfile): Conversation => {
      const existing = state.conversations.find((c) => c.peerId === creator.id);
      if (existing) return existing;
      const now = Date.now();
      const conv: Conversation = {
        id: `conv_${creator.id}_${now}`,
        peerId: creator.id,
        peerName: creator.displayName,
        peerUsername: creator.username,
        lastMessage: 'Say Namaste to start chatting 👋',
        lastTimestampLabel: 'Just now',
        unreadCount: 0,
        isMuted: false,
        isOnline: creator.isLiveNow,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        conversations: [conv, ...prev.conversations],
      }));
      return conv;
    },
    [state.conversations]
  );

  const markConversationRead = useCallback((conversationId: string) => {
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      ),
    }));
  }, []);

  const sendChatMessage = useCallback((conversationId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const now = Date.now();
    const timeStr = new Date(now).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const msg: ChatMessage = {
      id: `msg_${now}`,
      conversationId,
      senderIsMe: true,
      text: clean,
      timestampLabel: timeStr,
      dayGroup: 'Today',
      createdAt: now,
    };
    setState((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, msg],
      conversations: prev.conversations
        .map((c) =>
          c.id === conversationId
            ? { ...c, lastMessage: clean, lastTimestampLabel: 'Just now', unreadCount: 0, updatedAt: now }
            : c
        )
        .sort((a, b) => b.updatedAt - a.updatedAt),
    }));
  }, []);

  const sendDirectMediaShare = useCallback(
    (targetCreator: CreatorProfile, shareText: string): Conversation => {
      const now = Date.now();
      const timeStr = new Date(now).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const existing = state.conversations.find((c) => c.peerId === targetCreator.id);
      const convId = existing?.id ?? `conv_${targetCreator.id}_${now}`;
      const convObj: Conversation = existing
        ? { ...existing, lastMessage: shareText, lastTimestampLabel: 'Just now', updatedAt: now }
        : {
            id: convId,
            peerId: targetCreator.id,
            peerName: targetCreator.displayName,
            peerUsername: targetCreator.username,
            lastMessage: shareText,
            lastTimestampLabel: 'Just now',
            unreadCount: 0,
            isMuted: false,
            isOnline: targetCreator.isLiveNow,
            updatedAt: now,
          };
      const msg: ChatMessage = {
        id: `msg_share_${now}`,
        conversationId: convId,
        senderIsMe: true,
        text: shareText,
        timestampLabel: timeStr,
        dayGroup: 'Today',
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        chatMessages: [...prev.chatMessages, msg],
        conversations: [
          convObj,
          ...prev.conversations.filter((c) => c.id !== convId),
        ].sort((a, b) => b.updatedAt - a.updatedAt),
      }));
      showMessage(`Sent to @${targetCreator.username} in Inbox!`);
      return convObj;
    },
    [showMessage, state.conversations]
  );

  const toggleMuteConversation = useCallback(
    (conversationId: string) => {
      let mutedNow = false;
      setState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) => {
          if (c.id !== conversationId) return c;
          mutedNow = !c.isMuted;
          return { ...c, isMuted: mutedNow };
        }),
      }));
      showMessage(mutedNow ? 'Conversation muted' : 'Conversation unmuted');
    },
    [showMessage]
  );

  const deleteConversation = useCallback(
    (conversationId: string) => {
      setState((prev) => ({
        ...prev,
        conversations: prev.conversations.filter((c) => c.id !== conversationId),
        chatMessages: prev.chatMessages.filter((m) => m.conversationId !== conversationId),
      }));
      showMessage('Conversation deleted');
    },
    [showMessage]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    showMessage('All notifications marked read');
  }, [showMessage]);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  }, []);

  const updateBackendConfig = useCallback((patch: Partial<UserPreferencesState>) => {
    setState((prev) => {
      const nextPrefs = { ...prev.preferences, ...patch };
      setBackendHealth(buildDefaultHealthReport(nextPrefs));
      return { ...prev, preferences: nextPrefs };
    });
  }, []);

  const applyBackendPreset = useCallback(
    (preset: 'local' | 'lan' | 'staging' | 'prod', lanHost = '192.168.1.100') => {
      const patch: Partial<UserPreferencesState> =
        preset === 'local'
          ? { backendHost: 'localhost', backendUseTls: false, apiPort: 3001, wsPort: 3001, webrtcPort: 8889, hlsPort: 8888 }
          : preset === 'lan'
            ? { backendHost: lanHost.trim() || '192.168.1.100', backendUseTls: false, apiPort: 3001, wsPort: 3001, webrtcPort: 8889, hlsPort: 8888 }
            : preset === 'staging'
              ? { backendHost: 'staging-api.tiknp.np', backendUseTls: true, apiPort: 443, wsPort: 443, webrtcPort: 443, hlsPort: 443 }
              : { backendHost: 'api.tiknp.np', backendUseTls: true, apiPort: 443, wsPort: 443, webrtcPort: 443, hlsPort: 443 };
      updateBackendConfig(patch);
      showMessage(`Applied ${preset.toUpperCase()} backend preset`);
    },
    [showMessage, updateBackendConfig]
  );

  const probeBackendHealth = useCallback(async () => {
    setIsProbingBackend(true);
    const prefsSnap = state.preferences;
    const baseReport = buildDefaultHealthReport(prefsSnap);
    const httpPortsToProbe = [0, 2, 3, 6, 7];

    const updatedPorts = await Promise.all(
      baseReport.ports.map(async (p, idx) => {
        if (!httpPortsToProbe.includes(idx)) {
          return { ...p, detail: 'TCP/Stream port (browser HTTP probe skipped)' };
        }
        const started = performance.now();
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 1800);
        try {
          const target = idx === 0 ? `${p.url}/health` : p.url;
          const res = await fetch(target, { method: 'GET', mode: 'cors', signal: controller.signal });
          window.clearTimeout(timer);
          const ms = Math.round(performance.now() - started);
          return {
            ...p,
            reachable: res.ok || res.status < 500,
            httpCode: res.status,
            latencyMs: ms,
            detail: `HTTP ${res.status} in ${ms}ms`,
          };
        } catch {
          window.clearTimeout(timer);
          return {
            ...p,
            reachable: false,
            httpCode: null,
            latencyMs: null,
            detail: 'Unreachable from browser (using local preview state)',
          };
        }
      })
    );

    const apiOk = updatedPorts[0].reachable;
    const webrtcOk = updatedPorts[2].reachable;
    const hlsOk = updatedPorts[3].reachable;
    const minioOk = updatedPorts[7].reachable;

    setBackendHealth({
      ...baseReport,
      checkedAtEpochMs: Date.now(),
      apiReachable: apiOk,
      socketConnected: apiOk,
      socketStatusLabel: apiOk ? 'Connected' : 'Local Preview Mode',
      webrtcReachable: webrtcOk,
      hlsReachable: hlsOk,
      minioReachable: minioOk,
      ports: updatedPorts,
      summary: apiOk
        ? `Connected to ${prefsSnap.backendHost}:${prefsSnap.apiPort}`
        : `Offline / Local Preview Mode (${prefsSnap.backendHost}:${prefsSnap.apiPort} not reachable from browser)`,
    });
    setIsProbingBackend(false);
    showMessage(apiOk ? 'Backend services online' : 'Offline — local TikNP preview active');
  }, [showMessage, state.preferences]);

  const value = useMemo<TikNpContextValue>(
    () => ({
      state,
      preferences,
      authUiState,
      toast,
      latestGiftCelebration,
      pendingGiftQueueCount,
      clearGiftCelebration,
      latestAutonomousGiftSend,
      clearAutonomousGiftSend,
      backendHealth,
      isProbingBackend,
      isProcessingPayment,
      publishedPosts,
      followingPosts,
      rankedForYouFeed,
      rankedFollowingFeed,
      rankedLiveSessions,
      draftPosts,
      myPublishedPosts,
      savedPosts,
      likedPosts,
      unreadMessagesCount,
      unreadNotificationsCount,
      unreadTotalCount,
      getCreatorCoinAccount,
      showMessage,
      clearToast,
      festiveThemeOverrideId,
      setFestiveThemeOverrideId,
      setThemeMode,
      toggleHideBalance,
      updateProfile,
      updatePrivacyAndPrefs,
      resetDemoData,
      deactivateAccountTemporarily,
      permanentlyDeleteAccount,
      clearAuthNotice,
      authenticateUser,
      requestPasswordReset,
      confirmPasswordReset,
      verifyEmailCode,
      signInSocialDemo,
      signOut,
      toggleLike,
      toggleSave,
      incrementShare,
      addComment,
      toggleCommentLike,
      toggleFollow,
      blockCreator,
      unblockCreator,
      reportContent,
      publishOrSavePost,
      deletePost,
      purchaseCoins,
      sendGift,
      sendGiftPackage,
      addCustomGift,
      removeCustomGift,
      triggerAutonomousGiftDispatchNow,
      toggleAutonomousRuleStatus,
      scheduleBatchGifts,
      toggleBatchGroupStatus,
      dispatchBatchGroupNow,
      armFestivalAutoGift,
      scheduleFestiveBundleStaggered,
      evaluateDueAutonomousRulesForDate,
      simulateFestivalDateDispatch,
      getLiveChat,
      getSupporters,
      sendLiveChat,
      startLiveBroadcast,
      endLiveBroadcast,
      updateLiveRoomSettings,
      startPkBattle,
      boostPkScore,
      triggerPkSurgeWindow,
      completePkRound,
      endPkBattle,
      launchLivePoll,
      voteLivePoll,
      closeLivePoll,
      triggerStudioSfx,
      updateStageRules,
      approveStageRequest,
      declineStageRequest,
      inviteCreatorToStage,
      removeStageParticipant,
      toggleParticipantMic,
      joinLiveStageAsGuest,
      leaveLiveStage,
      openOrCreateConversation,
      markConversationRead,
      sendChatMessage,
      sendDirectMediaShare,
      toggleMuteConversation,
      deleteConversation,
      markAllNotificationsRead,
      markNotificationRead,
      updateBackendConfig,
      applyBackendPreset,
      probeBackendHealth,
    }),
    [
      state,
      preferences,
      authUiState,
      toast,
      latestGiftCelebration,
      pendingGiftQueueCount,
      clearGiftCelebration,
      latestAutonomousGiftSend,
      clearAutonomousGiftSend,
      backendHealth,
      isProbingBackend,
      isProcessingPayment,
      publishedPosts,
      followingPosts,
      rankedForYouFeed,
      rankedFollowingFeed,
      rankedLiveSessions,
      draftPosts,
      myPublishedPosts,
      savedPosts,
      likedPosts,
      unreadMessagesCount,
      unreadNotificationsCount,
      unreadTotalCount,
      getCreatorCoinAccount,
      showMessage,
      clearToast,
      festiveThemeOverrideId,
      setFestiveThemeOverrideId,
      setThemeMode,
      toggleHideBalance,
      updateProfile,
      updatePrivacyAndPrefs,
      resetDemoData,
      deactivateAccountTemporarily,
      permanentlyDeleteAccount,
      clearAuthNotice,
      authenticateUser,
      requestPasswordReset,
      confirmPasswordReset,
      verifyEmailCode,
      signInSocialDemo,
      signOut,
      toggleLike,
      toggleSave,
      incrementShare,
      addComment,
      toggleCommentLike,
      toggleFollow,
      blockCreator,
      unblockCreator,
      reportContent,
      publishOrSavePost,
      deletePost,
      purchaseCoins,
      sendGift,
      sendGiftPackage,
      addCustomGift,
      removeCustomGift,
      triggerAutonomousGiftDispatchNow,
      toggleAutonomousRuleStatus,
      scheduleBatchGifts,
      toggleBatchGroupStatus,
      dispatchBatchGroupNow,
      armFestivalAutoGift,
      scheduleFestiveBundleStaggered,
      evaluateDueAutonomousRulesForDate,
      simulateFestivalDateDispatch,
      getLiveChat,
      getSupporters,
      sendLiveChat,
      startLiveBroadcast,
      endLiveBroadcast,
      updateLiveRoomSettings,
      startPkBattle,
      boostPkScore,
      triggerPkSurgeWindow,
      completePkRound,
      endPkBattle,
      launchLivePoll,
      voteLivePoll,
      closeLivePoll,
      triggerStudioSfx,
      updateStageRules,
      approveStageRequest,
      declineStageRequest,
      inviteCreatorToStage,
      removeStageParticipant,
      toggleParticipantMic,
      joinLiveStageAsGuest,
      leaveLiveStage,
      openOrCreateConversation,
      markConversationRead,
      sendChatMessage,
      sendDirectMediaShare,
      toggleMuteConversation,
      deleteConversation,
      markAllNotificationsRead,
      markNotificationRead,
      updateBackendConfig,
      applyBackendPreset,
      probeBackendHealth,
    ]
  );

  return <TikNpContext.Provider value={value}>{children}</TikNpContext.Provider>;
};

export function useTikNp(): TikNpContextValue {
  const ctx = useContext(TikNpContext);
  if (!ctx) throw new Error('useTikNp must be used inside TikNpProvider');
  return ctx;
}

export { COIN_PACKAGES, EXPENSE_GIFT_PACKAGES, GIFT_CATALOG, GIFT_CATEGORIES, NotificationCategory };
