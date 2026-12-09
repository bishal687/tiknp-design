import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Eye,
  Film,
  Flag,
  Flame,
  Gift,
  Heart,
  HelpCircle,
  LayoutGrid,
  LayoutTemplate,
  Lock,
  MessageCircle,
  Mic,
  MicOff,
  PhoneOff,
  Play,
  Radio,
  RotateCcw,
  Search,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  SwitchCamera,
  Swords,
  Target,
  Trophy,
  UserPlus,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Vote,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { AppRoute, CreatorProfile, LiveSession, LiveTemplate } from '../types/tiknp';
import type { MultiGuestGridMode } from '../types/frontendGaps';
import {
  DEMO_VIDEO_URL,
  formatCompactCount,
  getGenreCoverUrl,
  GIFT_CATALOG,
  LIVE_CATEGORIES,
  LIVE_TEMPLATES,
  MY_USER_ID,
} from '../data/seedData';
import { CURATED_PHOTO_PRESETS } from '../data/previewFixtures';
import { useTikNp } from '../context/TikNpContext';
import { useFrontendGaps } from '../context/FrontendGapsContext';
import {
  DEFAULT_STAGE_RULES,
  getActivePkMultiplier,
  MAX_STAGE_SEATS,
} from '../engine/tiknpAlgorithms';
import { GamingStudioWorkspace } from '../components/GamingStudioWorkspace';
import {
  CreatorAvatar,
  getFilterCssClass,
  LivePulseBadge,
  TikNpEmptyState,
  TikNpVideoPlayer,
  VerifiedBadge,
} from '../components/CommonComponents';
import { TikNpButton, TikNpPageHeader } from '../components/DesignSystem';
import { LiveEligibilityNotice } from '../components/BusinessRuleCards';
import { getLiveAccessEligibility } from '../engine/businessRules';
import {
  ReportBottomSheet,
  SendCoinsBottomSheet,
  SupportersBottomSheet,
} from '../components/ModalsAndSheets';
import { ShareSheetModal, ShareTargetPayload } from '../components/ShareSheetModal';
import {
  FloatingPkReactions,
  FloatingReactionItem,
  LiveSkeletonStage,
  PkBattleBanner,
  PkBattleChatOverlay,
  PkBattleHistoryTab,
  PkBattleInvitationModal,
  PkBattleRecapModal,
  PkDesktopScoreboardCard,
  PkLeaderboardCard,
  PkPowerSurgeMeter,
  PkReactionPanel,
  PkTutorialOverlay,
} from '../components/LivePkSuite';
import { LiveInteractionLayer } from '../components/LiveInteractionLayer';
import { PKBattleWinnerCelebration } from '../components/PKBattleWinnerCelebration';
import { liveBattleFeed, useLiveBattleFeed } from '../engine/liveBattleFeed';
import {
  formatT,
  translateFilterPreset,
  Translations,
  useTikNpI18n,
} from '../i18n/translations';
import {
  playPkSpatialSfx,
  triggerHaptic,
  useFpsPerformance,
  usePowerEfficiency,
} from '../services/tiknpEffects';
import {
  createMicLevelMonitor,
  MediaPermissionsStatus,
  queryMediaPermissions,
  requestDeviceStream,
  stopMediaStream,
} from '../services/mediaPermissions';

function translateLiveCategory(cat: string, t: Translations): string {
  switch (cat) {
    case 'For You':
      return t.liveCatForYou;
    case 'Music':
      return t.liveCatMusic;
    case 'Travel':
      return t.liveCatTravel;
    case 'Gaming':
      return t.liveCatGaming;
    case 'Technology':
      return t.liveCatTech;
    case 'Food':
      return t.liveCatFood;
    case 'Comedy':
      return t.liveCatComedy;
    default:
      return cat;
  }
}

const LIVE_FILTER_PRESETS = [
  'Original',
  'Himalayan Crisp',
  'Kathmandu Neon',
  'Warm Chiya',
  'Monochrome',
];

const STUDIO_SFX_PADS = [
  { id: 'sfx_applause', labelKey: 'liveSfxApplause' as const, emoji: '👏' },
  { id: 'sfx_dholak', labelKey: 'liveSfxDholak' as const, emoji: '🥁' },
  { id: 'sfx_horn', labelKey: 'liveSfxHorn' as const, emoji: '📣' },
  { id: 'sfx_laugh', labelKey: 'liveSfxLaugh' as const, emoji: '😂' },
  { id: 'sfx_fire', labelKey: 'liveSfxFire' as const, emoji: '🎆' },
];

function formatMmSs(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Visual Studio Frame Overlay based on chosen LIVE Template
 */
const LiveTemplateOverlay: React.FC<{
  templateId?: string;
  hideBadge?: boolean;
}> = ({ templateId, hideBadge = false }) => {
  const tpl = LIVE_TEMPLATES.find((item) => item.id === templateId);
  if (!tpl) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-[var(--z-stage)] overflow-hidden">
      {tpl.layoutStyle === 'spotlight' && (
        <>
          <div
            className="absolute inset-2 rounded-2xl border"
            style={{ borderColor: `${tpl.accentColor}45` }}
          />
          <div
            className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-44 rounded-full blur-3xl opacity-30"
            style={{ backgroundColor: tpl.accentColor }}
          />
        </>
      )}

      {tpl.layoutStyle === 'pk_arena' && (
        <div className="absolute inset-2 rounded-2xl border border-[#F23868]/45 shadow-[inset_0_0_24px_rgba(242,56,104,0.18)]" />
      )}

      {tpl.layoutStyle === 'podcast' && (
        <div className="absolute inset-x-3 top-24 bottom-28 rounded-2xl border border-[#25F4EE]/35 bg-gradient-to-b from-[#25F4EE]/5 via-transparent to-[#9B5DE5]/10" />
      )}

      {tpl.layoutStyle === 'travel_hud' && (
        <>
          <div className="absolute top-24 left-3 w-5 h-5 border-t-2 border-l-2 border-[#38BDF8]/80 rounded-tl-md" />
          <div className="absolute top-24 right-3 w-5 h-5 border-t-2 border-r-2 border-[#38BDF8]/80 rounded-tr-md" />
          <div className="absolute bottom-24 left-3 w-5 h-5 border-b-2 border-l-2 border-[#38BDF8]/80 rounded-bl-md" />
          <div className="absolute bottom-24 right-3 w-5 h-5 border-b-2 border-r-2 border-[#38BDF8]/80 rounded-br-md" />
        </>
      )}

      {tpl.layoutStyle === 'food_board' && (
        <div className="absolute inset-2 rounded-2xl border-2 border-dashed border-[#FF7B54]/45" />
      )}

      {tpl.layoutStyle === 'esports_hud' && (
        <>
          <div className="absolute inset-2 rounded-2xl border border-[#9B5DE5]/55 shadow-[inset_0_0_26px_rgba(155,93,229,0.22)]" />
          <div className="absolute top-20 left-1/2 -translate-x-1/2 w-24 h-0.5 bg-gradient-to-r from-transparent via-[#25F4EE] to-transparent" />
        </>
      )}

      {!hideBadge && (
        <div
          className="absolute bottom-[132px] right-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border text-[10px] font-extrabold tracking-wider uppercase flex items-center gap-1"
          style={{ borderColor: `${tpl.accentColor}70`, color: tpl.accentColor }}
        >
          <Sparkles size={10} />
          <span>{tpl.badgeLabel}</span>
        </div>
      )}
    </div>
  );
};

/**
 * Split-Screen 50/50 PK Battle Arena Stage + Real-Time Score Impact Overlays
 */
const LivePkSplitStage: React.FC<{
  session: LiveSession;
  isHost: boolean;
  filterPreset: string;
  onGiftSide: (side: 'host' | 'opponent') => void;
  onQuickCheer?: (side: 'host' | 'opponent') => void;
  onRematch?: () => void;
  onEndPk?: () => void;
  onShareResult?: () => void;
  hostMediaStream?: MediaStream | null;
  isHostCamActive?: boolean;
  hostFacingMode?: 'user' | 'environment';
  hideTopScoreBar?: boolean;
  hasRightToolRail?: boolean;
  boostBottomClass?: string;
  hideBuiltInEndedCard?: boolean;
}> = ({
  session,
  isHost,
  filterPreset,
  onGiftSide,
  onQuickCheer,
  onRematch,
  onEndPk,
  onShareResult,
  hostMediaStream = null,
  isHostCamActive = false,
  hostFacingMode = 'user',
  hideTopScoreBar = false,
  hasRightToolRail = false,
  boostBottomClass = 'bottom-[104px]',
  hideBuiltInEndedCard = false,
}) => {
  const { t } = useTikNpI18n();
  const pk = session.pkBattle;
  const pkHostVideoRef = useRef<HTMLVideoElement | null>(null);
  const prevScoresRef = useRef<{ host: number; opp: number; round: number }>({
    host: pk?.hostScore ?? 0,
    opp: pk?.opponentScore ?? 0,
    round: pk?.roundNumber ?? 0,
  });
  const [hostPop, setHostPop] = useState<{ id: number; delta: number } | null>(null);
  const [oppPop, setOppPop] = useState<{ id: number; delta: number } | null>(null);

  useEffect(() => {
    if (isHost && isHostCamActive && hostMediaStream && pkHostVideoRef.current) {
      pkHostVideoRef.current.srcObject = hostMediaStream;
      pkHostVideoRef.current.play().catch(() => {});
    }
  }, [isHost, isHostCamActive, hostMediaStream]);

  useEffect(() => {
    if (!pk || !pk.isActive) return;
    const prev = prevScoresRef.current;
    if (prev.round === pk.roundNumber) {
      if (pk.hostScore > prev.host) {
        setHostPop({ id: Date.now() + Math.random(), delta: pk.hostScore - prev.host });
      }
      if (pk.opponentScore > prev.opp) {
        setOppPop({ id: Date.now() + Math.random() + 0.1, delta: pk.opponentScore - prev.opp });
      }
    }
    prevScoresRef.current = {
      host: pk.hostScore,
      opp: pk.opponentScore,
      round: pk.roundNumber,
    };
  }, [pk?.hostScore, pk?.opponentScore, pk?.roundNumber, pk?.isActive]);

  useEffect(() => {
    if (!hostPop) return;
    const timer = window.setTimeout(() => setHostPop(null), 1300);
    return () => window.clearTimeout(timer);
  }, [hostPop]);

  useEffect(() => {
    if (!oppPop) return;
    const timer = window.setTimeout(() => setOppPop(null), 1300);
    return () => window.clearTimeout(timer);
  }, [oppPop]);

  if (!pk || !pk.isActive) return null;

  const totalScore = pk.hostScore + pk.opponentScore;
  const hostPct =
    totalScore === 0
      ? 50
      : Math.max(8, Math.min(92, Math.round((pk.hostScore / totalScore) * 100)));
  const oppPct = 100 - hostPct;
  const surgeMultiplier = getActivePkMultiplier(session);
  const inSurgeWindow = surgeMultiplier > 1;
  const hostStreak = pk.hostWinStreak ?? 0;
  const hostLeading = pk.hostScore > pk.opponentScore;
  const oppLeading = pk.opponentScore > pk.hostScore;
  const tagTopClass = hideTopScoreBar
    ? 'top-[160px] sm:top-[166px]'
    : 'top-[174px] md:top-[198px]';

  return (
    <div className="relative w-full h-full flex flex-col bg-[#08080D]">
      {/* Split Video Panels */}
      <div className="relative flex-1 grid grid-cols-2 overflow-hidden">
        {/* Team Host (Red) */}
        <div
          className={`relative h-full overflow-hidden border-r border-white/15 ${
            hostLeading ? 'ring-1 ring-inset ring-[#FFD166]/45' : ''
          }`}
        >
          {isHost && isHostCamActive && hostMediaStream ? (
            <video
              ref={pkHostVideoRef}
              muted
              playsInline
              autoPlay
              className={`w-full h-full object-cover ${
                hostFacingMode === 'user' ? '-scale-x-100' : ''
              } ${getFilterCssClass(filterPreset)}`}
            />
          ) : (
            <img
              src={getGenreCoverUrl(session.genreKey)}
              alt={session.hostName}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover opacity-90 ${getFilterCssClass(filterPreset)}`}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/26 via-transparent to-black/38" />
          <div className="absolute inset-0 shadow-[inset_0_0_28px_rgba(242,56,104,0.3)] pointer-events-none" />

          {/* Host Battle Tag */}
          <div className={`absolute ${tagTopClass} left-2.5 right-2 flex items-center justify-between gap-1 z-[var(--z-fx)]`}>
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#F23868]/90 border border-white/25 text-white text-[10px] font-extrabold shadow-lg min-w-0 max-w-full">
              <CreatorAvatar displayName={session.hostName} size={18} />
              <span className="truncate">@{session.hostUsername}</span>
              {hostLeading && <Crown size={11} className="text-[#FFD166] shrink-0" />}
            </div>
          </div>

          {/* Floating Live Score Impact Badge (Red) */}
          {hostPop && (
            <div
              key={hostPop.id}
              className="absolute top-[36%] left-1/2 -translate-x-1/2 z-[var(--z-controls)] pointer-events-none pk-delta-rise"
            >
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F23868] border border-[#FFD166]/70 text-white font-mono-num text-xs font-black shadow-[0_8px_24px_rgba(242,56,104,0.65)] whitespace-nowrap">
                +{hostPop.delta.toLocaleString()} ⚡
              </span>
            </div>
          )}

          {/* Quick Support & Cheer Buttons (Red) */}
          {pk.status === 'active' && (
            <div className={`absolute ${boostBottomClass} left-2 right-2 flex items-center justify-center gap-1.5 z-[var(--z-fx)]`}>
              <button
                type="button"
                onClick={() => onGiftSide('host')}
                className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-full bg-[#F23868]/95 hover:bg-[#F23868] text-white text-[11px] font-extrabold btn-3d cursor-pointer whitespace-nowrap"
              >
                <Gift size={12} /> {t.liveBoostRed}
                {inSurgeWindow ? ` ${surgeMultiplier}×` : ''}
              </button>
              {onQuickCheer && (
                <button
                  type="button"
                  onClick={() => onQuickCheer('host')}
                  aria-label={`${t.liveBoostRed} ${t.pkQuickCheer}`}
                  className="inline-flex items-center justify-center min-h-[36px] px-2.5 py-1.5 rounded-full feed-glass-pill border-[#F23868]/65 text-[#FF8FB1] text-[10px] font-black font-mono-num feed-text-shadow cursor-pointer active:scale-90 transition-transform whitespace-nowrap"
                >
                  ⚡+1
                </button>
              )}
            </div>
          )}
        </div>

        {/* Team Opponent (Cyan) */}
        <div
          className={`relative h-full overflow-hidden ${
            oppLeading ? 'ring-1 ring-inset ring-[#FFD166]/45' : ''
          }`}
        >
          <img
            src={getGenreCoverUrl(pk.opponentGenreKey)}
            alt={pk.opponentName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/26 via-transparent to-black/38" />
          <div className="absolute inset-0 shadow-[inset_0_0_28px_rgba(37,244,238,0.26)] pointer-events-none" />

          {/* Opponent Battle Tag — cleared from Right Studio Tool Rail */}
          <div
            className={`absolute ${tagTopClass} ${
              hasRightToolRail ? 'left-2.5 right-14 justify-start' : 'left-2 right-2.5 justify-end'
            } flex items-center gap-1 z-[var(--z-fx)]`}
          >
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#25F4EE]/92 border border-white/25 text-[#090612] text-[10px] font-extrabold shadow-lg min-w-0 max-w-full">
              {oppLeading && <Crown size={11} className="text-[#9A6700] shrink-0" />}
              <CreatorAvatar displayName={pk.opponentName} size={18} />
              <span className="truncate">@{pk.opponentUsername}</span>
            </div>
          </div>

          {/* Floating Live Score Impact Badge (Cyan) */}
          {oppPop && (
            <div
              key={oppPop.id}
              className="absolute top-[36%] left-1/2 -translate-x-1/2 z-[var(--z-controls)] pointer-events-none pk-delta-rise"
            >
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#25F4EE] border border-white/75 text-[#090612] font-mono-num text-xs font-black shadow-[0_8px_24px_rgba(37,244,238,0.65)] whitespace-nowrap">
                +{oppPop.delta.toLocaleString()} ⚡
              </span>
            </div>
          )}

          {/* Quick Support & Cheer Buttons (Cyan) */}
          {pk.status === 'active' && (
            <div
              className={`absolute ${boostBottomClass} left-2 ${
                hasRightToolRail ? 'right-14' : 'right-2'
              } flex items-center justify-center gap-1.5 z-[var(--z-fx)]`}
            >
              <button
                type="button"
                onClick={() => onGiftSide('opponent')}
                className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-full bg-[#25F4EE]/95 hover:bg-[#25F4EE] text-[#0A0A0F] text-[11px] font-extrabold btn-3d cursor-pointer whitespace-nowrap"
              >
                <Zap size={12} /> {t.liveBoostCyan}
                {inSurgeWindow ? ` ${surgeMultiplier}×` : ''}
              </button>
              {onQuickCheer && (
                <button
                  type="button"
                  onClick={() => onQuickCheer('opponent')}
                  aria-label={`${t.liveBoostCyan} ${t.pkQuickCheer}`}
                  className="inline-flex items-center justify-center min-h-[36px] px-2.5 py-1.5 rounded-full feed-glass-pill border-[#25F4EE]/65 text-[#25F4EE] text-[10px] font-black font-mono-num feed-text-shadow cursor-pointer active:scale-90 transition-transform whitespace-nowrap"
                >
                  ⚡+1
                </button>
              )}
            </div>
          )}
        </div>

        {/* Center Glowing Split Seam */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-gradient-to-b from-[#F23868] via-[#FFD166] to-[#25F4EE] opacity-75 pointer-events-none z-[var(--z-stage)]"
        />

        {/* Center 3D VS Core */}
        <div className="absolute top-[43%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-[var(--z-fx)] flex flex-col items-center gap-1 pointer-events-none">
          <div
            className={`w-12 h-12 rounded-full bg-gradient-to-br from-[#F23868] via-[#FFD166] to-[#25F4EE] p-0.5 shadow-2xl float-3d ${
              inSurgeWindow ? 'pk-surge-glow' : ''
            }`}
          >
            <div className="w-full h-full rounded-full bg-[#0A0A0F] flex items-center justify-center font-display font-black text-xs text-white tracking-tight">
              {inSurgeWindow ? `${surgeMultiplier}×` : 'VS'}
            </div>
          </div>
          {!hideTopScoreBar && (
            <span
              className={`px-2.5 py-0.5 rounded-full font-mono-num text-[11px] font-extrabold border shadow ${
                pk.status === 'ended'
                  ? 'bg-[#FFD166] text-[#0A0A0F] border-white/40'
                  : inSurgeWindow
                    ? 'bg-[#EF4444] text-white border-[#FFD166]/60'
                    : 'feed-glass-pill text-white border-white/25 feed-text-shadow'
              }`}
            >
              {pk.status === 'ended' ? t.liveTimeUp : formatMmSs(pk.remainingSec)}
            </span>
          )}
        </div>

        {/* Standalone Top PK Score Tug-of-War Bar (used in LiveFeedScreen where header meter isn't mounted) */}
        {!hideTopScoreBar && (
          <div className="absolute top-[108px] md:top-[146px] inset-x-3 z-[var(--z-fx)] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-white feed-text-shadow gap-1">
              <span className="px-2 py-0.5 rounded-full bg-[#F23868]/95 font-mono-num tilt-badge-3d">
                {hostLeading ? '👑 ' : ''}
                {pk.hostScore.toLocaleString()} {t.livePts}
              </span>
              <div className="flex items-center gap-1">
                <span className="px-2 py-0.5 rounded-full feed-glass-pill text-[#FFD166] text-[10px]">
                  {t.liveRound} {pk.roundNumber}
                </span>
                {hostStreak > 0 && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#FF7B54]/90 text-white text-[10px]">
                    <Flame size={10} /> {hostStreak}
                  </span>
                )}
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#25F4EE]/95 text-[#0A0A0F] font-mono-num tilt-badge-3d">
                {oppLeading ? '👑 ' : ''}
                {pk.opponentScore.toLocaleString()} {t.livePts}
              </span>
            </div>
            <div
              className={`relative h-3 w-full rounded-full overflow-hidden flex border border-white/25 bg-black/35 backdrop-blur-sm shadow-lg ${
                inSurgeWindow ? 'pk-surge-glow' : ''
              }`}
            >
              <div
                className="h-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] transition-[width] duration-300"
                style={{ width: `${hostPct}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-[#38BDF8] to-[#25F4EE] transition-[width] duration-300"
                style={{ width: `${oppPct}%` }}
              />
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_8px_#fff] transition-[left] duration-300"
                style={{ left: `calc(${hostPct}% - 2px)` }}
              />
            </div>
            {inSurgeWindow && (
              <div className="flex justify-center">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF7B54] text-[#0A0A0F] text-[10px] font-black tracking-wide shadow-lg">
                  <Zap size={10} />{' '}
                  {formatT(t.livePkFinalSurgeFull, {
                    sec: pk.surgeWindowSec ?? 30,
                    mult: surgeMultiplier,
                  })}
                </span>
              </div>
            )}
          </div>
        )}

        {/* 3D Winner Avatar Victory Celebration Sequence when Match Ends */}
        {pk.status === 'ended' && !hideBuiltInEndedCard && (() => {
          const isDraw = pk.winnerSide === 'draw';
          const isHostWin = pk.winnerSide === 'host';
          const winnerName = isHostWin ? session.hostName : pk.opponentName;
          const winnerUsername = isHostWin ? session.hostUsername : pk.opponentUsername;
          const teamGlow = isDraw
            ? 'rgba(255,209,102,0.42)'
            : isHostWin
              ? 'rgba(242,56,104,0.48)'
              : 'rgba(37,244,238,0.42)';

          return (
            <div className="absolute inset-x-4 top-[44%] -translate-y-1/2 z-[var(--z-controls)] scene-3d pointer-events-auto">
              <div
                className="relative mx-auto max-w-[330px] rounded-3xl feed-glass-surface gift-pop-3d border border-[#FFD166]/70 p-4 text-center text-white space-y-3 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden"
                style={{
                  boxShadow: `0 22px 60px ${teamGlow}, inset 0 1px 0 rgba(255,255,255,0.22)`,
                }}
              >
                <div
                  aria-hidden="true"
                  className="absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-40 rounded-full blur-2xl pointer-events-none"
                  style={{ background: teamGlow }}
                />

                {/* 3D Avatar Pedestal with Crown & Winner Badge */}
                <div className="relative flex flex-col items-center pt-1">
                  <div className="mb-1 float-3d">
                    <Crown
                      size={26}
                      className="text-[#FFD166] drop-shadow-[0_4px_14px_rgba(255,209,102,0.85)]"
                      fill="currentColor"
                    />
                  </div>
                  {isDraw ? (
                    <div className="flex items-center justify-center -space-x-3">
                      <div className="p-1 rounded-full bg-gradient-to-br from-[#F23868] to-[#FFD166] shadow-xl">
                        <CreatorAvatar displayName={session.hostName} size={58} isLive />
                      </div>
                      <div className="p-1 rounded-full bg-gradient-to-br from-[#25F4EE] to-[#FFD166] shadow-xl">
                        <CreatorAvatar displayName={pk.opponentName} size={58} isLive />
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`p-1 rounded-full shadow-2xl float-3d ${
                        isHostWin
                          ? 'bg-gradient-to-br from-[#FFD166] via-[#F23868] to-[#FF7B54]'
                          : 'bg-gradient-to-br from-[#FFD166] via-[#25F4EE] to-[#38BDF8]'
                      }`}
                    >
                      <CreatorAvatar displayName={winnerName} size={74} isLive />
                    </div>
                  )}
                  <span className="-mt-2.5 z-[var(--z-stage)] inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF7B54] text-[#090612] text-[11px] font-black uppercase tracking-wider shadow-lg tilt-badge-3d">
                    <Trophy size={11} />
                    <span>{isDraw ? t.pkDrawBadge : t.pkWinnerBadge}</span>
                  </span>
                </div>

                <div className="space-y-1 relative z-[var(--z-stage)]">
                  <div className="font-display text-base font-extrabold tracking-tight text-white">
                    {isDraw ? t.livePkDrawBanner : `@${winnerUsername}`}
                  </div>
                  <div className="flex items-center justify-center gap-2 text-[10px] font-bold">
                    <span className="text-[#FF8FB1]">{t.liveTeamALabel}</span>
                    <span className="text-white/40">·</span>
                    <span className="text-[#25F4EE]">{t.liveTeamBLabel}</span>
                  </div>
                  <div className="text-xs text-white/80 font-mono-num">
                    <span className="text-[#FF8FB1] font-bold">{pk.hostScore.toLocaleString()}</span>
                    <span className="mx-1.5 text-white/45">vs</span>
                    <span className="text-[#25F4EE] font-bold">{pk.opponentScore.toLocaleString()}</span>{' '}
                    <span className="text-[#FFD166]">{t.coins}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 relative z-[var(--z-stage)]">
                  {onShareResult && (
                    <button
                      type="button"
                      onClick={onShareResult}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#25F4EE] text-[#090612] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 size={12} /> {t.liveBattleShareCard}
                    </button>
                  )}
                  {isHost && onRematch && (
                    <button
                      type="button"
                      onClick={onRematch}
                      className="min-h-[36px] px-4 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-xs font-extrabold cursor-pointer btn-3d"
                    >
                      {t.liveRematch} ⚡
                    </button>
                  )}
                  {isHost && onEndPk && (
                    <button
                      type="button"
                      onClick={onEndPk}
                      className="min-h-[36px] px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                    >
                      {t.liveClosePk}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};

/**
 * Interactive LIVE Poll Floating Card
 */
const LivePollWidget: React.FC<{
  session: LiveSession;
  isHost: boolean;
  onVote: (optionIndex: number) => void;
  onClosePoll?: () => void;
}> = ({ session, isHost, onVote, onClosePoll }) => {
  const { t } = useTikNpI18n();
  const poll = session.activePoll;
  if (!poll) return null;
  const totalVotes = poll.options.reduce((sum, o) => sum + o.votes, 0);

  return (
    <div className="p-2.5 rounded-2xl feed-glass-surface border border-[#25F4EE]/40 text-white space-y-1.5 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#25F4EE] truncate">
          <Vote size={12} /> {poll.question}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-mono-num text-white/70">
            {totalVotes} {t.liveVotes}
          </span>
          {isHost && onClosePoll && (
            <button
              type="button"
              onClick={onClosePoll}
              aria-label={t.close}
              className="text-white/60 hover:text-white cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {poll.options.map((opt, idx) => {
          const pct = totalVotes === 0 ? 0 : Math.round((opt.votes / totalVotes) * 100);
          const picked = poll.votedOptionIndex === idx;
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => onVote(idx)}
              className={`relative overflow-hidden px-2.5 py-1.5 rounded-xl text-left text-[11px] border transition-colors cursor-pointer ${
                picked
                  ? 'border-[#25F4EE] bg-[#25F4EE]/20 font-bold'
                  : 'border-white/15 bg-white/10 hover:bg-white/15'
              }`}
            >
              <div
                className="absolute inset-y-0 left-0 bg-[#25F4EE]/25 transition-all"
                style={{ width: `${pct}%` }}
              />
              <div className="relative z-[var(--z-stage)] flex items-center justify-between gap-1">
                <span className="truncate">{opt.label}</span>
                <span className="font-mono-num text-[10px] text-white/80 shrink-0">{pct}%</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Shared 16-Seat Multi-Guest Stage Roster, Rules & Join Queue Modal
 */
const StageRosterModal: React.FC<{
  open: boolean;
  session: LiveSession | null;
  onClose: () => void;
}> = ({ open, session, onClose }) => {
  const { t } = useTikNpI18n();
  const {
    state,
    inviteCreatorToStage,
    removeStageParticipant,
    toggleParticipantMic,
    updateStageRules,
    approveStageRequest,
    declineStageRequest,
  } = useTikNp();
  const { preferredMultiGuestGrid, setPreferredMultiGuestGrid } = useFrontendGaps();

  if (!open || !session) return null;

  const isHost = session.hostId === MY_USER_ID;
  const maxSeats = Math.min(
    MAX_STAGE_SEATS,
    Math.max(1, session.maxParticipants || MAX_STAGE_SEATS)
  );
  const displaySeats = Math.min(maxSeats, Math.max(session.participants.length, preferredMultiGuestGrid));
  const gridColsClass =
    preferredMultiGuestGrid <= 2
      ? 'grid-cols-2'
      : preferredMultiGuestGrid === 6 || preferredMultiGuestGrid === 9
        ? 'grid-cols-3'
        : 'grid-cols-4';
  const rules = {
    ...DEFAULT_STAGE_RULES,
    ...(session.stageRules ?? {}),
  };
  const pendingRequests = session.pendingRequests ?? [];

  const availableCreatorsToInvite = state.creators.filter(
    (c) => !c.isBlocked && !session.participants.some((p) => p.userId === c.id)
  );

  const modalNode = (
    <div
      className="fixed inset-0 z-[var(--z-modal-base)] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[86vh] flex flex-col rounded-3xl lg-frosted gift-pop-3d overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
              {t.liveStageModalTitle}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {formatT(t.liveStageOccupancy, {
                used: session.participants.length,
                max: maxSeats,
                joinMode: rules.allowGuestJoin ? t.liveStageOpenJoin : t.liveStageInviteOnly,
                approval: rules.requireHostApproval ? t.liveStageHostApprovalTag : '',
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Multi-Guest Grid Switcher (2 / 4 / 6 / 9 / 16) */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
              <LayoutGrid size={13} className="text-[#25F4EE]" /> {t.liveGridModeLabel}
            </span>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
              {([2, 4, 6, 9, 16] as MultiGuestGridMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPreferredMultiGuestGrid(mode)}
                  className={`px-2.5 py-1 rounded-lg font-mono-num text-[11px] font-bold cursor-pointer ${
                    preferredMultiGuestGrid === mode
                      ? 'bg-[#25F4EE] text-[#0B0C10]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Multi-Guest Visual Matrix */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[var(--text-secondary)]">
              <span>{formatT(t.liveStageGridHeading, { max: displaySeats })}</span>
              <span className="font-mono-num text-[#25F4EE]">
                {maxSeats - session.participants.length} {t.liveStageOpenSeats}
              </span>
            </div>
            <div className={`grid ${gridColsClass} gap-2`}>
              {Array.from({ length: displaySeats }, (_, seatIdx) => {
                const occupant = session.participants.find((p) => p.seatIndex === seatIdx);
                const qualityLabel = occupant
                  ? occupant.isLocal || occupant.role === 'HOST'
                    ? t.liveGuestQualityGood
                    : t.liveGuestQualityFair
                  : t.liveGuestQualityWaiting;
                return (
                  <div
                    key={seatIdx}
                    className={`p-2 rounded-xl border text-center flex flex-col items-center justify-center gap-1 min-h-[76px] ${
                      occupant
                        ? occupant.role === 'HOST'
                          ? 'border-[#F23868]/60 bg-[#F23868]/10'
                          : 'border-[#25F4EE]/45 bg-[#25F4EE]/10'
                        : 'border-dashed border-[var(--border-color)] bg-[var(--bg-primary)]/60 opacity-80'
                    }`}
                  >
                    {occupant ? (
                      <>
                        <CreatorAvatar displayName={occupant.displayName} size={26} />
                        <span className="text-[10px] font-bold text-[var(--text-primary)] truncate w-full">
                          @{occupant.username}
                        </span>
                        <span className="text-[9px] font-mono-num text-[var(--text-secondary)]">
                          #{seatIdx + 1} {occupant.micMuted ? '🔇' : '🎙️'}
                        </span>
                        <span
                          className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${
                            occupant.isLocal || occupant.role === 'HOST'
                              ? 'bg-[#22C55E]/15 text-[#22C55E]'
                              : 'bg-[#FFD166]/15 text-[#FFD166]'
                          }`}
                        >
                          {qualityLabel}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[10px] font-mono-num font-bold text-[var(--text-secondary)]">
                          {formatT(t.liveStageSeatLabel, { num: seatIdx + 1 })}
                        </span>
                        <span className="text-[9px] text-[var(--text-secondary)]">
                          {t.liveStageSeatOpen}
                        </span>
                        <span className="text-[9px] text-[#25F4EE]/80">{qualityLabel}</span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stage Rules Console */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-primary)]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[#25F4EE]" />{' '}
                {t.liveStageJoinRulesTitle}
              </span>
              {!isHost && (
                <span className="text-[10px] text-[var(--text-secondary)] font-normal">
                  {t.liveStageHostControlled}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {[
                {
                  key: 'allowGuestJoin' as const,
                  label: rules.allowGuestJoin
                    ? t.liveStageRuleOpenGuest
                    : t.liveStageRuleInviteOnly,
                  active: rules.allowGuestJoin,
                },
                {
                  key: 'requireHostApproval' as const,
                  label: t.liveStageRuleApprovalQueue,
                  active: rules.requireHostApproval,
                },
                {
                  key: 'pkLockedSeats' as const,
                  label: t.liveStageRuleLockSeats,
                  active: rules.pkLockedSeats,
                },
                {
                  key: 'muteOnEntry' as const,
                  label: t.liveStageRuleMuteGuests,
                  active: rules.muteOnEntry,
                },
              ].map((rule) => (
                <button
                  key={rule.key}
                  type="button"
                  disabled={!isHost}
                  onClick={() => updateStageRules(session.id, { [rule.key]: !rule.active })}
                  className={`px-3 py-2 rounded-xl border text-left font-semibold flex items-center justify-between gap-1.5 transition-colors ${
                    isHost ? 'cursor-pointer' : 'opacity-80 cursor-default'
                  } ${
                    rule.active
                      ? 'border-[#25F4EE]/55 bg-[#25F4EE]/15 text-[var(--text-primary)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="truncate">{rule.label}</span>
                  {rule.key === 'pkLockedSeats' && rule.active ? (
                    <Lock size={12} className="text-[#FFD166] shrink-0" />
                  ) : (
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        rule.active ? 'bg-[#22C55E]' : 'bg-white/25'
                      }`}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Pending Host Approval Queue */}
          {pendingRequests.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-[#FFD166]">
                {formatT(t.liveStagePendingCount, { count: pendingRequests.length })}
              </div>
              {pendingRequests.map((req) => (
                <div
                  key={req.userId}
                  className="flex items-center justify-between p-2.5 rounded-2xl bg-[var(--bg-primary)] border border-[#FFD166]/40"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CreatorAvatar displayName={req.displayName} size={30} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {req.displayName}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)]">
                        @{req.username} · {t.liveStageRequestingText}
                      </div>
                    </div>
                  </div>
                  {isHost && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => approveStageRequest(session.id, req.userId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#22C55E] text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Check size={11} /> {t.liveStageApprove}
                      </button>
                      <button
                        type="button"
                        onClick={() => declineStageRequest(session.id, req.userId)}
                        className="px-2.5 py-1 rounded-full bg-white/10 text-[var(--text-secondary)] text-[11px] font-bold cursor-pointer"
                      >
                        {t.liveStageDecline}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Seated Participants Controls */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-[var(--text-secondary)]">
              {t.liveStageSeatedControls}
            </div>
            {session.participants.map((p) => (
              <div
                key={p.userId}
                className="flex items-center justify-between p-2.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CreatorAvatar displayName={p.displayName} size={32} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {formatT(t.liveStageSeatLabel, { num: p.seatIndex + 1 })} · {p.displayName} ({p.role})
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      @{p.username}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleParticipantMic(session.id, p.userId)}
                    className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center cursor-pointer"
                  >
                    {p.micMuted ? <MicOff size={14} className="text-[#EF4444]" /> : <Mic size={14} />}
                  </button>
                  {p.role !== 'HOST' && (
                    <button
                      type="button"
                      onClick={() => removeStageParticipant(session.id, p.userId)}
                      className="px-2.5 py-1 rounded-full bg-[#EF4444]/15 text-[#EF4444] text-[11px] font-bold cursor-pointer"
                    >
                      {t.liveStageRemove}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {isHost && availableCreatorsToInvite.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-[var(--text-secondary)]">
                {t.liveStageInviteTitle}
              </div>
              {availableCreatorsToInvite.slice(0, 6).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-2.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CreatorAvatar displayName={c.displayName} size={30} />
                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      @{c.username}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => inviteCreatorToStage(session.id, c)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--accent)] text-white text-[11px] font-bold btn-3d cursor-pointer"
                  >
                    <UserPlus size={12} /> {t.liveStageInviteBtn}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};

/**
 * Compact Circular SVG Progress Ring Button for LIVE Gift Goals
 */
const GoalRingButton: React.FC<{
  pct: number;
  active: boolean;
  onClick: () => void;
  label: string;
  className?: string;
}> = ({ pct, active, onClick, label, className = '' }) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex items-center gap-1.5 min-h-[40px] pl-1.5 pr-2.5 py-1 rounded-full backdrop-blur-md border text-[11px] font-bold font-mono-num transition-all active:scale-95 cursor-pointer ${
        active
          ? 'bg-[#FFD166] text-[#090612] border-[#FFD166] shadow-[0_0_18px_rgba(255,209,102,0.45)]'
          : 'bg-black/55 border-white/15 text-white hover:border-[#FFD166]/60'
      } ${className}`}
    >
      <span className="relative w-7 h-7 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 36 36" className="w-7 h-7 -rotate-90" aria-hidden="true">
          <circle
            cx="18"
            cy="18"
            r={radius}
            fill="none"
            stroke={active ? 'rgba(9,6,18,0.2)' : 'rgba(255,255,255,0.18)'}
            strokeWidth="3"
          />
          <circle
            cx="18"
            cy="18"
            r={radius}
            fill="none"
            stroke={active ? '#090612' : '#FFD166'}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-300"
          />
        </svg>
        <Target
          size={12}
          className={`absolute ${active ? 'text-[#090612]' : 'text-[#FFD166]'}`}
        />
      </span>
      <span>{clamped}%</span>
    </button>
  );
};

/**
 * TikNP LIVE Hub & Discovery Directory (Active Ranked Streams + Scheduled Events)
 */
export const LiveDiscoveryScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
}> = ({ onNavigate }) => {
  const { t } = useTikNpI18n();
  const { state, rankedLiveSessions, showMessage } = useTikNp();
  const [selectedCategory, setSelectedCategory] = useState<string>('For You');
  const [liveModeFilter, setLiveModeFilter] = useState<'all' | 'pk' | 'multiguest' | 'scheduled'>('all');
  const [remindedIds, setRemindedIds] = useState<Record<string, boolean>>({});

  const activeRanked = useMemo(
    () =>
      rankedLiveSessions.filter(({ session }) => {
        if (session.isScheduled) return false;
        if (selectedCategory !== 'For You' && session.category !== selectedCategory) return false;
        if (liveModeFilter === 'pk') return Boolean(session.pkBattle?.isActive);
        if (liveModeFilter === 'multiguest') return session.maxParticipants > 2;
        if (liveModeFilter === 'scheduled') return false;
        return true;
      }),
    [rankedLiveSessions, selectedCategory, liveModeFilter]
  );

  const activePkBattles = useMemo(
    () =>
      rankedLiveSessions
        .map((r) => r.session)
        .filter(
          (s) =>
            !s.isScheduled &&
            s.pkBattle?.isActive &&
            (selectedCategory === 'For You' || s.category === selectedCategory)
        ),
    [rankedLiveSessions, selectedCategory]
  );

  const scheduledStreams = useMemo(
    () =>
      state.liveSessions.filter(
        (s) =>
          s.isScheduled &&
          (selectedCategory === 'For You' || s.category === selectedCategory) &&
          (liveModeFilter === 'all' || liveModeFilter === 'scheduled')
      ),
    [state.liveSessions, selectedCategory, liveModeFilter]
  );

  return (
    <div className="h-full overflow-y-auto px-4 md:px-6 py-4 pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-8 space-y-5 max-w-7xl mx-auto">
      <TikNpPageHeader
        title={t.liveDiscoveryTitle}
        subtitle={t.liveHubSub}
        actions={
          <div className="flex items-center gap-2">
            <TikNpButton
              variant="secondary"
              size="sm"
              onClick={() => onNavigate({ name: 'LiveFeed' })}
            >
              <Play size={14} /> {t.liveWatchAll}
            </TikNpButton>
            <TikNpButton
              variant="primary"
              size="sm"
              onClick={() => onNavigate({ name: 'GoLivePreview' })}
            >
              <Radio size={14} /> {t.liveGoLive}
            </TikNpButton>
          </div>
        }
      />

      {/* Hero Spotlight */}
      <div className="rounded-3xl lg-crystal p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="text-[11px] font-extrabold tracking-wider uppercase text-[#FF8FB1] flex items-center gap-1.5">
            <Flame size={12} />
            <span>{t.liveDiscoveryHeroBadge}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#25F4EE] font-mono-num">{activePkBattles.length} PK LIVE</span>
          </div>
          <h2 className="font-display text-xl md:text-2xl font-extrabold text-[var(--text-primary)]">
            {t.liveHubHeroTitle}
          </h2>
          <p className="text-xs md:text-sm text-[var(--text-secondary)]">
            {t.liveHubHeroSub}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <TikNpButton
            variant="primary"
            onClick={() => onNavigate({ name: 'GoLivePreview' })}
          >
            <Radio size={15} /> {t.liveGoLive}
          </TikNpButton>
          <TikNpButton
            variant="secondary"
            onClick={() => {
              if (activePkBattles[0]) {
                onNavigate({ name: 'LiveRoom', sessionId: activePkBattles[0].id });
              } else {
                onNavigate({ name: 'LiveFeed' });
              }
            }}
          >
            <Swords size={15} /> {t.livePkArena}
          </TikNpButton>
        </div>
      </div>

      {/* Mode Segmented Filter + Category Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] w-fit overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: t.liveWatchAll },
              { id: 'pk', label: t.livePkArena },
              { id: 'multiguest', label: t.goLiveMultiGuest },
              { id: 'scheduled', label: t.liveScheduled },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setLiveModeFilter(mode.id)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                liveModeFilter === mode.id
                  ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white shadow'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {LIVE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#25F4EE] text-[#090612] shadow'
                  : 'lg-floating text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {translateLiveCategory(cat, t)}
            </button>
          ))}
        </div>
      </div>

      {/* PK Live Battles Arena Spotlight */}
      {activePkBattles.length > 0 && (liveModeFilter === 'all' || liveModeFilter === 'pk') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
              <Swords size={15} className="text-[#F23868]" />
              <span>{t.livePkArena}</span>
              <span className="font-mono-num text-xs text-[#FFD166]">
                ({activePkBattles.length})
              </span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'LiveFeed', initialSessionId: activePkBattles[0].id })}
              className="text-xs font-bold text-[#25F4EE] hover:underline cursor-pointer whitespace-nowrap"
            >
              {t.liveWatchAll} →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activePkBattles.map((pkSession) => {
              const pk = pkSession.pkBattle!;
              const total = pk.hostScore + pk.opponentScore;
              const hostPct =
                total === 0 ? 50 : Math.max(8, Math.min(92, Math.round((pk.hostScore / total) * 100)));
              const oppPct = 100 - hostPct;
              const inSurge = pk.status === 'active' && pk.remainingSec > 0 && pk.remainingSec <= (pk.surgeWindowSec ?? 30);

              return (
                <div
                  key={`pk-spot-${pkSession.id}`}
                  className="rounded-3xl lg-primary overflow-hidden border border-[#F23868]/35 card-3d flex flex-col"
                >
                  {/* 50/50 Split Preview */}
                  <div className="relative h-44 grid grid-cols-2 bg-black overflow-hidden">
                    <div className="relative h-full border-r border-white/15">
                      <img
                        src={getGenreCoverUrl(pkSession.genreKey)}
                        alt={pkSession.hostName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-90"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35" />
                      <div className="absolute bottom-2 left-2.5 right-2">
                        <div className="text-[11px] font-extrabold text-[#FF8FB1] truncate">
                          @{pkSession.hostUsername}
                        </div>
                        <div className="font-mono-num tabular-nums text-sm font-black text-white">
                          {pk.hostScore.toLocaleString()} {t.livePts}
                        </div>
                      </div>
                    </div>
                    <div className="relative h-full">
                      <img
                        src={getGenreCoverUrl(pk.opponentGenreKey)}
                        alt={pk.opponentName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-90"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35" />
                      <div className="absolute bottom-2 left-2 right-2.5 text-right">
                        <div className="text-[11px] font-extrabold text-[#25F4EE] truncate">
                          @{pk.opponentUsername}
                        </div>
                        <div className="font-mono-num tabular-nums text-sm font-black text-white">
                          {pk.opponentScore.toLocaleString()} {t.livePts}
                        </div>
                      </div>
                    </div>

                    {/* Top status & VS badge */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                      <span className="px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-white/20 text-[10px] font-extrabold text-white font-mono-num">
                        R{pk.roundNumber} · {pk.status === 'ended' ? t.liveTimeUp : formatMmSs(pk.remainingSec)}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          inSurge
                            ? 'bg-gradient-to-r from-[#FFD166] to-[#FF7B54] text-[#090612]'
                            : 'bg-[#F23868] text-white'
                        }`}
                      >
                        {inSurge ? `⚡ 2× ${t.liveSurgeActive}` : t.pkLiveTag}
                      </span>
                    </div>

                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-gradient-to-br from-[#F23868] via-[#FFD166] to-[#25F4EE] p-0.5 shadow-xl pointer-events-none">
                      <div className="w-full h-full rounded-full bg-[#0A0A0F] flex items-center justify-center font-display font-black text-[11px] text-white">
                        VS
                      </div>
                    </div>
                  </div>

                  {/* Tug-of-war Progress + Actions */}
                  <div className="p-3.5 space-y-3">
                    <div className="h-2.5 rounded-full bg-black/50 overflow-hidden flex border border-white/15">
                      <div
                        className="h-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] transition-[width] duration-300"
                        style={{ width: `${hostPct}%` }}
                      />
                      <div
                        className="h-full bg-gradient-to-r from-[#38BDF8] to-[#25F4EE] transition-[width] duration-300"
                        style={{ width: `${oppPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {pkSession.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                          {formatCompactCount(pkSession.viewerCount)} {t.liveViewers} · {translateLiveCategory(pkSession.category, t)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onNavigate({ name: 'LiveFeed', initialSessionId: pkSession.id })}
                          className="min-h-[38px] px-3 py-1.5 rounded-full lg-floating text-[var(--text-primary)] text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {t.liveFeedRoomBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate({ name: 'LiveRoom', sessionId: pkSession.id })}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-xs font-extrabold cursor-pointer btn-3d whitespace-nowrap"
                        >
                          {t.livePkArena}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Active Streams */}
      {liveModeFilter !== 'scheduled' && (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
            <LivePulseBadge />
            <span>{t.liveNow}</span>
            <span className="font-mono-num text-xs text-[var(--text-secondary)]">
              ({activeRanked.length})
            </span>
          </h3>
        </div>

        {activeRanked.length === 0 ? (
          <TikNpEmptyState
            title={formatT(t.liveFeedEmptyCat, { category: translateLiveCategory(selectedCategory, t) })}
            subtitle={t.liveHubEmptySub}
            actionLabel={t.liveFeedShowAll}
            onAction={() => {
              setSelectedCategory('For You');
              setLiveModeFilter('all');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeRanked.map(({ session }) => {
              const goalPct = Math.min(
                100,
                Math.round((session.giftGoalCurrent / Math.max(1, session.giftGoalTarget)) * 100)
              );
              return (
                <div
                  key={session.id}
                  onClick={() => onNavigate({ name: 'LiveRoom', sessionId: session.id })}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) =>
                    e.key === 'Enter' && onNavigate({ name: 'LiveRoom', sessionId: session.id })
                  }
                  className="group rounded-3xl lg-primary overflow-hidden card-3d cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[16/10] bg-black overflow-hidden">
                    <img
                      src={getGenreCoverUrl(session.genreKey)}
                      alt={session.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35" />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <LivePulseBadge />
                      {session.pkBattle?.isActive && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FFD166] text-[#090612] text-[10px] font-black uppercase flex items-center gap-1">
                          <Swords size={10} /> {t.pkLiveTag}
                        </span>
                      )}
                    </div>
                    <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-mono-num font-bold flex items-center gap-1">
                      <Eye size={11} className="text-[#25F4EE]" />
                      {formatCompactCount(session.viewerCount)}
                    </div>
                    <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between gap-2 text-white">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/55">
                        {translateLiveCategory(session.category, t)}
                      </span>
                      <span className="text-[10px] font-mono-num text-[#25F4EE] flex items-center gap-1">
                        <Users size={11} /> {session.participants.length}/{session.maxParticipants} {t.liveOnStage}
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="flex items-start gap-2.5">
                      <CreatorAvatar displayName={session.hostName} size={36} isLive />
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm font-bold text-[var(--text-primary)] line-clamp-1">
                          {session.title}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1">
                          <span className="truncate">@{session.hostUsername}</span>
                          {session.hostVerified && <VerifiedBadge size={12} />}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono-num text-[var(--text-secondary)]">
                        <span>{t.liveGoal}</span>
                        <span className="text-[#FFD166] font-bold">{goalPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--bg-tertiary)] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#F23868] to-[#FFD166]"
                          style={{ width: `${goalPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* Scheduled Upcoming Streams */}
      {scheduledStreams.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
            <Clock size={15} className="text-[#25F4EE]" />
            <span>{t.liveScheduled}</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {scheduledStreams.map((session) => {
              const reminded = Boolean(remindedIds[session.id]);
              return (
                <div
                  key={session.id}
                  className="p-3.5 rounded-2xl lg-frosted flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CreatorAvatar displayName={session.hostName} size={42} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {session.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        @{session.hostUsername} · {session.scheduledTimeLabel ?? 'Soon'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !reminded;
                      setRemindedIds((prev) => ({ ...prev, [session.id]: next }));
                      showMessage(
                        next
                          ? formatT(t.liveReminderSetFor, { username: session.hostUsername })
                          : t.liveReminderRemoved
                      );
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                      reminded
                        ? 'bg-[#22C55E]/20 border border-[#22C55E]/50 text-[#22C55E]'
                        : 'lg-floating text-[var(--text-primary)]'
                    }`}
                  >
                    {reminded ? t.liveRemindedBtn : t.liveRemindMeBtn}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

/**
 * Vertical Snap-Scroll LIVE Videos Feed for Viewers (launched when clicking Home -> LIVE)
 */
export const LiveFeedScreen: React.FC<{
  initialSessionId?: string;
  onNavigate: (route: AppRoute) => void;
}> = ({ initialSessionId, onNavigate }) => {
  const { t } = useTikNpI18n();
  const {
    state,
    rankedLiveSessions,
    preferences,
    getLiveChat,
    getSupporters,
    sendLiveChat,
    toggleFollow,
    joinLiveStageAsGuest,
    leaveLiveStage,
    voteLivePoll,
    boostPkScore,
    sendGift,
  } = useTikNp();

  const [selectedCategory, setSelectedCategory] = useState<string>('For You');
  const [isMuted, setIsMuted] = useState(true);
  const [isLoadingStage, setIsLoadingStage] = useState(true);
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({});
  const [extraLikes, setExtraLikes] = useState<Record<string, number>>({});
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; rightOffset: number }[]>([]);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReactionItem[]>([]);
  const [giftTarget, setGiftTarget] = useState<{
    session: LiveSession;
    pkSide?: 'host' | 'opponent';
  } | null>(null);
  const [supportersSessionId, setSupportersSessionId] = useState<string | null>(null);
  const [stageSessionId, setStageSessionId] = useState<string | null>(null);
  const [goalPopoverSessionId, setGoalPopoverSessionId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);
  const [dismissedFeedCelebrations, setDismissedFeedCelebrations] = useState<Record<string, number>>({});
  const [showMobileChatDrawer, setShowMobileChatDrawer] = useState(false);
  const [showFeedTutorial, setShowFeedTutorial] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLoadingStage(false), 360);
    return () => window.clearTimeout(timer);
  }, []);

  const containerRef = useRef<HTMLDivElement | null>(null);

  const rankedFilteredLive = useMemo(
    () =>
      rankedLiveSessions.filter(
        ({ session }) => selectedCategory === 'For You' || session.category === selectedCategory
      ),
    [rankedLiveSessions, selectedCategory]
  );

  const liveStreams = useMemo(
    () => rankedFilteredLive.map((r) => r.session),
    [rankedFilteredLive]
  );

  const initialIdx = useMemo(() => {
    if (!initialSessionId) return 0;
    const found = liveStreams.findIndex((s) => s.id === initialSessionId);
    return found >= 0 ? found : 0;
  }, [initialSessionId, liveStreams]);

  const [activeIndex, setActiveIndex] = useState(initialIdx);
  const prevFeedPkStatusRef = useRef<'active' | 'ended' | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || initialIdx <= 0) return;
    el.scrollTo({ top: initialIdx * el.clientHeight });
  }, [initialIdx]);

  const creatorsById = useMemo(() => {
    const map: Record<string, (typeof state.creators)[number]> = {};
    for (const c of state.creators) map[c.id] = c;
    return map;
  }, [state.creators]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < liveStreams.length) {
      setActiveIndex(idx);
    }
  };

  const scrollToIndex = (nextIdx: number) => {
    const el = containerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(liveStreams.length - 1, nextIdx));
    el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
    setActiveIndex(clamped);
  };

  const triggerHeartReaction = (sessionId: string) => {
    triggerHaptic('tap', preferences.hapticsEnabled);
    setExtraLikes((prev) => ({ ...prev, [sessionId]: (prev[sessionId] ?? 0) + 1 }));
    liveBattleFeed.publishLike({
      sessionId,
      senderUsername: preferences.myUsername,
      emoji: '❤️',
    });
    const id = Date.now() + Math.random();
    const rightOffset = 18 + Math.round(Math.random() * 24);
    setFloatingHearts((prev) => [...prev.slice(-8), { id, rightOffset }]);
    window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
    }, 820);
  };

  const handleSendPkReaction = (emoji: string) => {
    triggerHaptic('tap', preferences.hapticsEnabled);
    playPkSpatialSfx('reaction', preferences.soundEffectsEnabled, Math.random() * 1.4 - 0.7);
    if (liveStreams[activeIndex]?.id) {
      liveBattleFeed.publishLike({
        sessionId: liveStreams[activeIndex].id,
        senderUsername: preferences.myUsername,
        emoji,
      });
    }
    const id = Date.now() + Math.random();
    const leftPct = 14 + Math.round(Math.random() * 72);
    const tiltDeg = Math.round(Math.random() * 24 - 12);
    setFloatingReactions((prev) => [...prev.slice(-14), { id, emoji, leftPct, tiltDeg }]);
    window.setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2150);
  };

  const activeStageSession =
    liveStreams.find((s) => s.id === stageSessionId) ?? null;

  const activeLiveSession = liveStreams[activeIndex] ?? null;

  useEffect(() => {
    const status = activeLiveSession?.pkBattle?.isActive
      ? activeLiveSession.pkBattle.status
      : null;
    if (status === 'ended' && prevFeedPkStatusRef.current === 'active') {
      playPkSpatialSfx('victory', preferences.soundEffectsEnabled);
      triggerHaptic('victory', preferences.hapticsEnabled);
    }
    prevFeedPkStatusRef.current = status;
  }, [
    activeLiveSession?.id,
    activeLiveSession?.pkBattle?.isActive,
    activeLiveSession?.pkBattle?.status,
    preferences.soundEffectsEnabled,
    preferences.hapticsEnabled,
  ]);
  const activeSessionChat = activeLiveSession ? getLiveChat(activeLiveSession.id) : [];
  const activeGoalPct = activeLiveSession
    ? Math.min(
        100,
        Math.round(
          (activeLiveSession.giftGoalCurrent / Math.max(1, activeLiveSession.giftGoalTarget)) * 100
        )
      )
    : 0;
  const activeDraftText = activeLiveSession ? chatDrafts[activeLiveSession.id] ?? '' : '';

  return (
    <div className="relative w-full h-full bg-[#06040C] flex items-center justify-center overflow-hidden">
      <div className="w-full h-full max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-center lg:gap-6 lg:px-6">
        {/* Vertical LIVE Video Stage */}
        <div className="relative w-full max-w-[460px] h-full lg:h-[calc(100%-24px)] bg-black lg:rounded-3xl lg:border lg:border-white/15 overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
          {/* Top Overlay Header (Back + Active Host Detail Pill on Left, Goal + Search on Right) */}
          <div className="absolute top-0 inset-x-0 z-[var(--z-controls)] px-2.5 sm:px-3 pt-[max(10px,env(safe-area-inset-top))] pb-3 bg-gradient-to-b from-black/55 via-black/15 to-transparent space-y-2 pointer-events-none">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'Home' })}
                  aria-label={t.back}
                  className="w-10 h-10 rounded-full feed-glass-pill text-white flex items-center justify-center feed-text-shadow active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <ArrowLeft size={16} />
                </button>

                {activeLiveSession && (() => {
                  const activeCreator = creatorsById[activeLiveSession.hostId];
                  const activeFollowing = Boolean(activeCreator?.isFollowing);
                  return (
                    <div className="flex items-center gap-1.5 p-1 pr-2 rounded-full feed-glass-pill min-w-0 max-w-full shadow-lg">
                      <CreatorAvatar
                        displayName={activeLiveSession.hostName}
                        size={30}
                        isLive
                        onClick={() =>
                          onNavigate({ name: 'UserProfile', creatorId: activeLiveSession.hostId })
                        }
                      />
                      <div
                        className="min-w-0 cursor-pointer"
                        onClick={() =>
                          onNavigate({ name: 'UserProfile', creatorId: activeLiveSession.hostId })
                        }
                      >
                        <div className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-white truncate">
                          <span className="truncate">@{activeLiveSession.hostUsername}</span>
                          {activeLiveSession.hostVerified && <VerifiedBadge size={11} />}
                        </div>
                        <div className="text-[10px] font-mono-num text-white/80 flex items-center gap-1">
                          <Eye size={10} className="text-[#25F4EE] shrink-0" />
                          <span className="truncate">
                            {formatCompactCount(
                              activeLiveSession.viewerCount + (extraLikes[activeLiveSession.id] ?? 0)
                            )}
                          </span>
                        </div>
                      </div>
                      {activeLiveSession.hostId !== MY_USER_ID && (
                        <button
                          type="button"
                          onClick={() => toggleFollow(activeLiveSession.hostId)}
                          className={`ml-0.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold cursor-pointer shrink-0 whitespace-nowrap transition-colors ${
                            activeFollowing
                              ? 'bg-white/15 text-white hover:bg-white/25'
                              : 'bg-[#F23868] text-white hover:brightness-110'
                          }`}
                        >
                          {activeFollowing ? t.following : t.follow}
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                {activeLiveSession && (
                  <GoalRingButton
                    pct={activeGoalPct}
                    active={goalPopoverSessionId === activeLiveSession.id}
                    onClick={() =>
                      setGoalPopoverSessionId((prev) =>
                        prev === activeLiveSession.id ? null : activeLiveSession.id
                      )
                    }
                    label={t.liveGoal}
                  />
                )}
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'Discover' })}
                  title={t.feedAriaSearch}
                  aria-label={t.feedAriaSearch}
                  className="w-10 h-10 rounded-full feed-glass-pill text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                >
                  <Search size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'GoLivePreview' })}
                  title={t.liveGoLive}
                  aria-label={t.liveGoLive}
                  className="hidden md:flex w-10 h-10 rounded-full bg-gradient-to-br from-[#F23868] to-[#9B5DE5] text-white items-center justify-center shadow-lg active:scale-95 transition-all cursor-pointer"
                >
                  <Radio size={16} />
                </button>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <div className="hidden md:inline-flex items-center gap-1.5 min-h-[28px] px-2.5 py-1 rounded-full bg-gradient-to-r from-[#F23868]/90 to-[#FF3B7F]/90 backdrop-blur-md text-white text-[10px] font-extrabold shadow whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-live-dot" />
                <span>
                  {formatT(t.liveFeedTitleCount, { count: liveStreams.length })}
                </span>
              </div>
              {['For You', 'Music', 'Travel', 'Gaming', 'Technology', 'Food', 'Comedy'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setActiveIndex(0);
                  }}
                  className={`px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selectedCategory === cat
                      ? 'bg-[#25F4EE] text-[#090612]'
                      : 'feed-glass-pill text-white/85 hover:text-white'
                  }`}
                >
                  {translateLiveCategory(cat, t)}
                </button>
              ))}
            </div>
          </div>

          {/* Snap-Scroll LIVE Stages */}
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="w-full h-full overflow-y-auto snap-y snap-mandatory no-scrollbar"
          >
            {isLoadingStage ? (
              <LiveSkeletonStage />
            ) : liveStreams.length === 0 ? (
              <div className="w-full h-full flex items-center justify-center p-6">
                <TikNpEmptyState
                  title={formatT(t.liveFeedEmptyCat, {
                    category: translateLiveCategory(selectedCategory, t),
                  })}
                  subtitle={t.liveFeedEmptySub}
                  actionLabel={t.liveFeedShowAll}
                  onAction={() => setSelectedCategory('For You')}
                />
              </div>
            ) : (
              liveStreams.map((session, idx) => {
                const hasPk = Boolean(session.pkBattle?.isActive);
                const supporters = getSupporters(session.id);
                const goalPct = Math.min(
                  100,
                  Math.round(
                    (session.giftGoalCurrent / Math.max(1, session.giftGoalTarget)) * 100
                  )
                );
                const isSeated = session.participants.some((p) => p.userId === MY_USER_ID);
                const kissGift =
                  GIFT_CATALOG.find((g) => g.id === 'g_flying_kiss') ??
                  GIFT_CATALOG.find((g) => g.tier === 'live_premium');
                const dhakaGift =
                  GIFT_CATALOG.find((g) => g.id === 'g_dhaka') ??
                  GIFT_CATALOG.filter((g) => g.tier === 'live_premium')[1];
                const sessionChat = getLiveChat(session.id);
                const sessionPkSurge = Boolean(
                  hasPk && getActivePkMultiplier(session) > 1
                );

                return (
                  <div
                    key={session.id}
                    className="relative w-full h-full snap-start shrink-0 bg-black overflow-hidden"
                  >
                    {hasPk ? (
                      <LivePkSplitStage
                        session={session}
                        isHost={false}
                        filterPreset={session.filterPreset ?? 'Original'}
                        onGiftSide={(side) => setGiftTarget({ session, pkSide: side })}
                        onQuickCheer={(side) => boostPkScore(session.id, side, 1)}
                        onShareResult={() =>
                          setShareTarget({
                            kind: 'live',
                            id: session.id,
                            title: session.title,
                            subtitle: `@${session.hostUsername} LIVE PK`,
                            shareUrl: `https://tiknp.np/live/${session.id}`,
                          })
                        }
                        hasRightToolRail
                        boostBottomClass="bottom-[132px]"
                        hideBuiltInEndedCard
                      />
                    ) : (
                      <TikNpVideoPlayer
                        videoUri={DEMO_VIDEO_URL}
                        genreKey={session.genreKey}
                        isActive={idx === activeIndex}
                        isMuted={isMuted}
                        onToggleMute={() => setIsMuted((m) => !m)}
                        onDoubleTapLike={() => triggerHeartReaction(session.id)}
                        filterPreset={session.filterPreset}
                        hideMuteControl
                      />
                    )}

                    <LiveTemplateOverlay templateId={session.templateId} hideBadge={hasPk} />

                    {idx === activeIndex && (
                      <LiveInteractionLayer
                        sessionId={session.id}
                        hasPk={hasPk}
                        isCompact
                        soundEnabled={preferences.soundEffectsEnabled}
                      />
                    )}

                    {idx === activeIndex &&
                      hasPk &&
                      session.pkBattle?.status === 'ended' &&
                      dismissedFeedCelebrations[session.id] !== session.pkBattle.roundNumber && (
                        <PKBattleWinnerCelebration
                          session={session}
                          supporters={supporters}
                          compact
                          soundEnabled={preferences.soundEffectsEnabled}
                          onShareResult={() =>
                            setShareTarget({
                              kind: 'live',
                              id: session.id,
                              title: session.title,
                              subtitle: `@${session.hostUsername} LIVE PK`,
                              shareUrl: `https://tiknp.np/live/${session.id}`,
                            })
                          }
                          onClosePk={() =>
                            setDismissedFeedCelebrations((prev) => ({
                              ...prev,
                              [session.id]: session.pkBattle?.roundNumber ?? 1,
                            }))
                          }
                        />
                      )}

                    {idx === activeIndex &&
                      hasPk &&
                      session.pkBattle?.status === 'ended' &&
                      dismissedFeedCelebrations[session.id] === session.pkBattle.roundNumber && (
                        <button
                          type="button"
                          onClick={() =>
                            setDismissedFeedCelebrations((prev) => {
                              const next = { ...prev };
                              delete next[session.id];
                              return next;
                            })
                          }
                          className="absolute top-[64px] left-3 z-[var(--z-controls)] inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF7B54] text-[#090612] text-[11px] font-extrabold shadow-lg cursor-pointer hover:brightness-105"
                        >
                          <Trophy size={12} />
                          <span>PK Result</span>
                        </button>
                      )}

                    {goalPopoverSessionId === session.id && (
                      <div className="absolute top-[62px] right-3 z-[var(--z-drawer)] w-56 rounded-2xl feed-glass-surface p-3 text-xs text-white space-y-1.5 shadow-2xl">
                        <div className="flex items-center justify-between font-bold">
                          <span>{t.liveGoal}</span>
                          <span className="font-mono-num text-[#FFD166]">{goalPct}%</span>
                        </div>
                        <div className="text-[11px] font-mono-num text-white/80">
                          {session.giftGoalCurrent.toLocaleString()} /{' '}
                          {session.giftGoalTarget.toLocaleString()} {t.coins}
                        </div>
                      </div>
                    )}

                    {/* Right-Side Vertical Action Icon Rail */}
                    <div className="absolute right-2.5 bottom-16 z-[var(--z-controls)] flex flex-col items-center gap-2 text-white max-h-[calc(100%-132px)] overflow-y-auto no-scrollbar py-1">
                      {!hasPk && (
                        <button
                          type="button"
                          onClick={() => setIsMuted((m) => !m)}
                          aria-label={isMuted ? t.unmuteVideo : t.muteVideo}
                          className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                        >
                          <span className="w-10 h-10 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                            {isMuted ? (
                              <VolumeX size={17} className="text-white/90" />
                            ) : (
                              <Volume2 size={17} className="text-[#25F4EE]" />
                            )}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setSupportersSessionId(session.id)}
                        aria-label={t.liveFeedTopBtn}
                        className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-10 h-10 rounded-full feed-glass-pill text-[#FFD166] flex items-center justify-center shadow-lg">
                          <Trophy size={17} />
                        </span>
                        <span className="text-[10px] font-bold feed-text-shadow">{t.liveFeedTopBtn}</span>
                      </button>

                      {kissGift && (
                        <button
                          type="button"
                          title={kissGift.name}
                          aria-label={kissGift.name}
                          onClick={() =>
                            sendGift({
                              gift: kissGift,
                              recipientName: session.hostName,
                              recipientUsername: session.hostUsername,
                              liveSessionId: session.id,
                              quantity: 1,
                            })
                          }
                          className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                        >
                          <span className="w-10 h-10 rounded-full feed-glass-pill flex items-center justify-center text-lg shadow-lg">
                            {kissGift.emoji}
                          </span>
                        </button>
                      )}

                      {dhakaGift && (
                        <button
                          type="button"
                          title={dhakaGift.name}
                          aria-label={dhakaGift.name}
                          onClick={() =>
                            sendGift({
                              gift: dhakaGift,
                              recipientName: session.hostName,
                              recipientUsername: session.hostUsername,
                              liveSessionId: session.id,
                              quantity: 1,
                            })
                          }
                          className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                        >
                          <span className="w-10 h-10 rounded-full feed-glass-pill flex items-center justify-center text-lg shadow-lg">
                            {dhakaGift.emoji}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setGiftTarget({ session })}
                        aria-label={t.feedSendGift}
                        className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F23868] to-[#FF7B54] text-white flex items-center justify-center shadow-lg border border-white/25">
                          <Gift size={18} />
                        </span>
                        <span className="text-[10px] font-bold feed-text-shadow">{t.feedSendGift}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerHeartReaction(session.id)}
                        aria-label={t.liveSendHeartAria}
                        className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-10 h-10 rounded-full feed-glass-pill text-[#FF5E7E] flex items-center justify-center shadow-lg">
                          <Heart size={18} fill="#FF5E7E" />
                        </span>
                        {(extraLikes[session.id] ?? 0) > 0 && (
                          <span className="text-[10px] font-mono-num font-bold feed-text-shadow">
                            {extraLikes[session.id]}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setShareTarget({
                            kind: 'live',
                            id: session.id,
                            title: session.title,
                            subtitle: `@${session.hostUsername} LIVE`,
                            shareUrl: `https://tiknp.np/live/${session.id}`,
                          })
                        }
                        aria-label={t.liveShareStreamAria}
                        className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-10 h-10 rounded-full feed-glass-pill text-white flex items-center justify-center shadow-lg">
                          <Share2 size={16} />
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setReportTarget(`LIVE @${session.hostUsername}`)}
                        aria-label={t.liveReportStreamAria}
                        className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-9 h-9 rounded-full feed-glass-pill text-white/80 flex items-center justify-center shadow-lg">
                          <Flag size={14} />
                        </span>
                      </button>
                    </div>

                    {idx === activeIndex && hasPk && session.pkBattle?.status === 'active' && (
                      <div className="lg:hidden absolute top-[94px] inset-x-3 z-[var(--z-controls)] pointer-events-auto">
                        <PkPowerSurgeMeter
                          pk={session.pkBattle}
                          inSurge={sessionPkSurge}
                          leadChangedPulse={false}
                          glowIntensityClass=""
                          hostUsername={session.hostUsername}
                        />
                      </div>
                    )}

                    {/* Streamlined Bottom-Left Safe Bar (Pinned Notice, Floating Mobile Chat, Reactions, Room, Stage, + Join Stage & Poll) */}
                    <div className="absolute bottom-3 left-3 right-16 z-[var(--z-controls)] space-y-2">
                      {session.pinnedNotice && (
                        <div className="inline-flex items-center gap-1.5 max-w-full px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-[#FFD166]/35 text-[11px] font-semibold text-[#FEF6E4] truncate">
                          <Sparkles size={11} className="text-[#FFD166] shrink-0" />
                          <span className="truncate">{session.pinnedNotice}</span>
                        </div>
                      )}

                      {session.activePoll && (
                        <LivePollWidget
                          session={session}
                          isHost={false}
                          onVote={(optIdx) => voteLivePoll(session.id, optIdx)}
                        />
                      )}

                      {/* Compact floating recent chat on mobile */}
                      {!showMobileChatDrawer && sessionChat.length > 0 && (
                        <div className="lg:hidden space-y-1 max-w-[290px]">
                          {sessionChat.slice(-2).map((msg) => (
                            <div
                              key={msg.id}
                              onClick={() => setShowMobileChatDrawer(true)}
                              className={`px-2.5 py-1 rounded-xl text-[11px] leading-snug backdrop-blur-md cursor-pointer ${
                                msg.isGift
                                  ? 'bg-[#FFD166]/20 border border-[#FFD166]/45 text-white'
                                  : 'bg-black/45 border border-white/10 text-white/95'
                              }`}
                            >
                              <span className="font-bold text-[#25F4EE] mr-1">@{msg.senderName}</span>
                              {msg.giftEmoji && <span className="mr-1">{msg.giftEmoji}</span>}
                              <span className="line-clamp-1">{msg.message}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Mobile expanded chat composer drawer */}
                      {showMobileChatDrawer && idx === activeIndex && (
                        <div className="lg:hidden rounded-2xl feed-glass-surface p-2.5 space-y-2 max-w-[320px] shadow-2xl">
                          <div className="flex items-center justify-between text-[11px] font-bold text-white/85">
                            <span className="inline-flex items-center gap-1">
                              <MessageCircle size={12} className="text-[#25F4EE]" />
                              {t.liveChatTitle}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowMobileChatDrawer(false)}
                              aria-label={t.close}
                              className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                            >
                              <X size={12} />
                            </button>
                          </div>
                          <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                            {sessionChat.slice(-8).map((msg) => (
                              <div key={msg.id} className="text-[11px] text-white/90">
                                <span className="font-bold text-[#25F4EE] mr-1">@{msg.senderName}</span>
                                {msg.giftEmoji && <span className="mr-1">{msg.giftEmoji}</span>}
                                <span>{msg.message}</span>
                              </div>
                            ))}
                          </div>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const draft = (chatDrafts[session.id] ?? '').trim();
                              if (!draft) return;
                              sendLiveChat(session.id, draft);
                              setChatDrafts((prev) => ({ ...prev, [session.id]: '' }));
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={chatDrafts[session.id] ?? ''}
                              onChange={(e) =>
                                setChatDrafts((prev) => ({
                                  ...prev,
                                  [session.id]: e.target.value,
                                }))
                              }
                              placeholder={formatT(t.liveFeedCommentAs, {
                                username: preferences.myUsername,
                              })}
                              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-full bg-black/55 border border-white/15 text-xs text-white focus:outline-none focus:border-[#25F4EE]"
                            />
                            <button
                              type="submit"
                              aria-label={t.send}
                              className="w-8 h-8 rounded-full bg-[#F23868] text-white flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Send size={13} />
                            </button>
                          </form>
                        </div>
                      )}

                      {hasPk && idx === activeIndex && (
                        <div className="lg:hidden">
                          <PkReactionPanel onSendReaction={handleSendPkReaction} />
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        <button
                          type="button"
                          onClick={() => onNavigate({ name: 'LiveRoom', sessionId: session.id })}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-white text-[#090612] text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
                        >
                          <Radio size={13} className="text-[#F23868]" />
                          <span>{t.liveFeedRoomBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowMobileChatDrawer((v) => !v)}
                          aria-label={t.liveChatTitle}
                          className="lg:hidden inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-full feed-glass-pill text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <MessageCircle size={13} className="text-[#25F4EE]" />
                          <span>{sessionChat.length}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStageSessionId(session.id)}
                          className="inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-full feed-glass-pill text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Users size={13} className="text-[#25F4EE]" />
                          <span className="font-mono-num">{session.participants.length}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            isSeated ? leaveLiveStage(session.id) : joinLiveStageAsGuest(session.id)
                          }
                          className={`min-h-[40px] px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                            isSeated
                              ? 'bg-[#22C55E]/25 border border-[#22C55E]/60 text-[#22C55E]'
                              : 'feed-glass-pill text-white'
                          }`}
                        >
                          {isSeated ? t.liveFeedOnStageBtn : t.liveFeedJoinStageBtn}
                        </button>
                        {hasPk && (
                          <button
                            type="button"
                            onClick={() => setShowFeedTutorial(true)}
                            aria-label={t.pkGuideTitle}
                            className="inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-full feed-glass-pill text-[#FFD166] text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <HelpCircle size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {floatingHearts.map((h) => (
                      <span
                        key={h.id}
                        className="absolute bottom-24 z-[var(--z-fx)] pointer-events-none text-2xl animate-heart-burst"
                        style={{ right: `${h.rightOffset}px` }}
                      >
                        ❤️
                      </span>
                    ))}
                  </div>
                );
              })
            )}
          </div>

          <FloatingPkReactions items={floatingReactions} />
        </div>

        {/* Desktop LIVE Chat & Reactions Companion Panel */}
        <div className="hidden lg:flex flex-col w-80 xl:w-96 h-[calc(100%-24px)] rounded-3xl lg-primary overflow-hidden shrink-0">
          <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                {activeLiveSession?.title ?? t.liveDiscoveryTitle}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {activeLiveSession
                  ? `@${activeLiveSession.hostUsername} · ${activeGoalPct}% ${t.liveGoal}`
                  : t.liveHubSub}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollToIndex(activeIndex - 1)}
                disabled={activeIndex <= 0}
                aria-label={t.liveFeedPrevAria}
                className="w-8 h-8 rounded-full lg-floating flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronUp size={15} />
              </button>
              <button
                type="button"
                onClick={() => scrollToIndex(activeIndex + 1)}
                disabled={activeIndex >= liveStreams.length - 1}
                aria-label={t.liveFeedNextAria}
                className="w-8 h-8 rounded-full lg-floating flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronDown size={15} />
              </button>
            </div>
          </div>

          <div className="p-3 border-b border-[var(--border-color)] flex justify-center">
            <PkReactionPanel onSendReaction={handleSendPkReaction} />
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {activeSessionChat.map((msg) => (
              <div
                key={msg.id}
                className={`px-3 py-2 rounded-2xl text-xs ${
                  msg.isGift
                    ? 'bg-[#FFD166]/15 border border-[#FFD166]/40 text-[var(--text-primary)]'
                    : 'lg-floating text-[var(--text-primary)]'
                }`}
              >
                <span className="font-bold text-[#25F4EE] mr-1.5">@{msg.senderName}</span>
                {msg.giftEmoji && <span className="mr-1">{msg.giftEmoji}</span>}
                <span>{msg.message}</span>
              </div>
            ))}
          </div>

          {activeLiveSession && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!activeDraftText.trim()) return;
                sendLiveChat(activeLiveSession.id, activeDraftText);
                setChatDrafts((prev) => ({ ...prev, [activeLiveSession.id]: '' }));
              }}
              className="p-3 border-t border-[var(--border-color)] flex items-center gap-2"
            >
              <input
                type="text"
                value={activeDraftText}
                onChange={(e) =>
                  setChatDrafts((prev) => ({
                    ...prev,
                    [activeLiveSession.id]: e.target.value,
                  }))
                }
                placeholder={formatT(t.liveFeedCommentAs, {
                  username: preferences.myUsername,
                })}
                className="flex-1 px-3 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#25F4EE]"
              />
              <button
                type="submit"
                disabled={!activeDraftText.trim()}
                aria-label={t.send}
                className="w-9 h-9 rounded-full bg-[#F23868] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Send size={14} />
              </button>
            </form>
          )}
        </div>
      </div>

      <StageRosterModal
        open={Boolean(activeStageSession)}
        session={activeStageSession}
        onClose={() => setStageSessionId(null)}
      />
      {giftTarget && (
        <SendCoinsBottomSheet
          open
          recipientName={giftTarget.session.hostName}
          recipientUsername={giftTarget.session.hostUsername}
          liveSessionId={giftTarget.session.id}
          defaultTier="live_premium"
          pkSide={giftTarget.pkSide}
          pkOpponentName={giftTarget.session.pkBattle?.opponentName}
          pkOpponentUsername={giftTarget.session.pkBattle?.opponentUsername}
          onClose={() => setGiftTarget(null)}
          onNavigateWallet={() => onNavigate({ name: 'Wallet' })}
        />
      )}
      {supportersSessionId && (
        <SupportersBottomSheet
          open
          sessionId={supportersSessionId}
          onClose={() => setSupportersSessionId(null)}
        />
      )}
      <ReportBottomSheet
        open={Boolean(reportTarget)}
        targetLabel={reportTarget ?? ''}
        onClose={() => setReportTarget(null)}
      />
      <ShareSheetModal target={shareTarget} onClose={() => setShareTarget(null)} />
      <PkTutorialOverlay open={showFeedTutorial} onClose={() => setShowFeedTutorial(false)} />
    </div>
  );
};

/**
 * Interactive LIVE Room & Multi-Guest / PK Battle Studio
 */
export const LiveRoomScreen: React.FC<{
  sessionId: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ sessionId, onBack, onNavigate }) => {
  const { t } = useTikNpI18n();
  const {
    state,
    preferences,
    getLiveChat,
    getSupporters,
    sendLiveChat,
    endLiveBroadcast,
    updateLiveRoomSettings,
    updateStageRules,
    startPkBattle,
    boostPkScore,
    triggerPkSurgeWindow,
    completePkRound,
    endPkBattle,
    launchLivePoll,
    voteLivePoll,
    closeLivePoll,
    triggerStudioSfx,
    joinLiveStageAsGuest,
    leaveLiveStage,
    showMessage,
  } = useTikNp();

  const session = state.liveSessions.find((s) => s.id === sessionId);
  const [chatText, setChatText] = useState('');
  const [showStageDialog, setShowStageDialog] = useState(false);
  const [showSupporters, setShowSupporters] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showGoalPopover, setShowGoalPopover] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showRecapModal, setShowRecapModal] = useState(false);
  const [dismissedRoomPkRound, setDismissedRoomPkRound] = useState<number | null>(null);
  const [giftTargetSide, setGiftTargetSide] = useState<'host' | 'opponent' | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);
  const [pendingInviteChallenger, setPendingInviteChallenger] =
    useState<CreatorProfile | null>(null);
  const [outgoingInviteOpp, setOutgoingInviteOpp] = useState<CreatorProfile | null>(null);
  const [outgoingInviteSec, setOutgoingInviteSec] = useState<number>(15);
  const [pkDuration, setPkDuration] = useState<number>(180);
  const [activeDrawer, setActiveDrawer] = useState<
    'none' | 'pk' | 'templates' | 'filters' | 'studio'
  >('none');
  const [pkDrawerTab, setPkDrawerTab] = useState<'opponents' | 'history'>('opponents');
  const [studioTitleDraft, setStudioTitleDraft] = useState(session?.title ?? '');
  const [studioNoticeDraft, setStudioNoticeDraft] = useState(session?.pinnedNotice ?? '');
  const [pollQDraft, setPollQDraft] = useState(t.liveRoomDefaultPollQ);
  const [pollADraft, setPollADraft] = useState(t.liveRoomDefaultPollA);
  const [pollBDraft, setPollBDraft] = useState(t.liveRoomDefaultPollB);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReactionItem[]>([]);
  const [showEndSummary, setShowEndSummary] = useState(false);
  const [finalDurationSec, setFinalDurationSec] = useState(0);
  const liveStartedAtRef = useRef<number>(Date.now());

  const [hostStream, setHostStream] = useState<MediaStream | null>(null);
  const [isHostCamActive, setIsHostCamActive] = useState(false);
  const [hostFacingMode, setHostFacingMode] = useState<'user' | 'environment'>('user');
  const hostVideoRef = useRef<HTMLVideoElement | null>(null);

  const { fps } = useFpsPerformance(Boolean(session?.pkBattle?.isActive));
  const { isPowerSaving } = usePowerEfficiency(
    preferences.powerEfficiencyAuto,
    preferences.powerEfficiencyForced
  );
  const qualityTier = isPowerSaving ? 'eco' : fps < 40 ? 'balanced' : 'high';
  const { lastImpact } = useLiveBattleFeed(sessionId);

  useEffect(() => {
    if (!outgoingInviteOpp) return;
    setOutgoingInviteSec(15);
    const timer = window.setInterval(() => {
      setOutgoingInviteSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [outgoingInviteOpp]);

  const stopHostMedia = () => {
    stopMediaStream(hostStream);
    setHostStream(null);
    setIsHostCamActive(false);
  };

  useEffect(() => {
    return () => {
      stopMediaStream(hostStream);
    };
  }, [hostStream]);

  useEffect(() => {
    if (session?.pkBattle?.status === 'active') {
      setDismissedRoomPkRound(null);
    }
  }, [session?.pkBattle?.status, session?.pkBattle?.roundNumber]);

  useEffect(() => {
    if (hostVideoRef.current && hostStream) {
      hostVideoRef.current.srcObject = hostStream;
      hostVideoRef.current.play().catch(() => {});
    }
  }, [hostStream, isHostCamActive]);

  if (!session) {
    return (
      <div className="h-full w-full flex items-center justify-center p-6 bg-[var(--bg-primary)]">
        <TikNpEmptyState
          title={t.liveRoomEndedTitle}
          subtitle={t.liveRoomEndedSub}
          actionLabel={t.liveRoomBackFeed}
          onAction={() => onNavigate({ name: 'LiveFeed' })}
        />
      </div>
    );
  }

  const isHost = session.hostId === MY_USER_ID;
  const hasPk = Boolean(session.pkBattle?.isActive);
  const chatMessages = getLiveChat(session.id);
  const supporters = getSupporters(session.id);
  const isSeated = session.participants.some((p) => p.userId === MY_USER_ID);
  const inSurge = Boolean(
    session.pkBattle?.isActive && getActivePkMultiplier(session) > 1
  );
  const opponents = state.creators.filter(
    (c) => c.id !== session.hostId && !c.isBlocked
  );

  const toggleHostCamera = async () => {
    if (isHostCamActive) {
      stopHostMedia();
      return;
    }
    const res = await requestDeviceStream({
      video: true,
      audio: true,
      facingMode: hostFacingMode,
    });
    if (!res.stream) {
      showMessage(t.createCamUnavailable);
      return;
    }
    setHostStream(res.stream);
    setIsHostCamActive(res.hasVideo);
    setHostFacingMode(hostFacingMode);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendLiveChat(session.id, chatText);
    setChatText('');
  };

  const handleSendReaction = (emoji: string) => {
    triggerHaptic('tap', preferences.hapticsEnabled);
    playPkSpatialSfx('reaction', preferences.soundEffectsEnabled, Math.random() * 1.4 - 0.7);
    liveBattleFeed.publishLike({
      sessionId: session.id,
      senderUsername: preferences.myUsername,
      emoji,
    });
    const id = Date.now() + Math.random();
    setFloatingReactions((prev) => [
      ...prev.slice(-14),
      { id, emoji, leftPct: 16 + Math.round(Math.random() * 68), tiltDeg: Math.round(Math.random() * 24 - 12) },
    ]);
    window.setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2000);
  };

  const handleRematch = () => {
    const opp =
      state.creators.find((c) => c.id === session.pkBattle?.opponentId) ?? opponents[0];
    if (opp) {
      startPkBattle(session.id, opp, pkDuration);
    }
  };

  return (
    <div className="relative w-full h-full bg-[#06040C] flex items-center justify-center overflow-hidden">
      <div className="w-full h-full max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-center lg:gap-6 lg:px-6">
        {/* Left: Interactive LIVE Stage */}
        <div className="relative w-full max-w-[460px] h-full lg:h-[calc(100%-24px)] bg-black lg:rounded-3xl lg:border lg:border-white/15 overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
          {hasPk ? (
            <LivePkSplitStage
              session={session}
              isHost={isHost}
              filterPreset={session.filterPreset ?? 'Original'}
              onGiftSide={(side) => setGiftTargetSide(side)}
              onQuickCheer={(side) => boostPkScore(session.id, side, 1)}
              onRematch={handleRematch}
              onEndPk={() => endPkBattle(session.id)}
              onShareResult={() =>
                setShareTarget({
                  kind: 'live',
                  id: session.id,
                  title: session.title,
                  subtitle: `@${session.hostUsername} PK Battle`,
                  shareUrl: `https://tiknp.np/live/${session.id}`,
                })
              }
              hostMediaStream={hostStream}
              isHostCamActive={isHostCamActive}
              hostFacingMode={hostFacingMode}
              hideTopScoreBar
              hasRightToolRail
              boostBottomClass="bottom-[104px]"
              hideBuiltInEndedCard
            />
          ) : isHost && isHostCamActive && hostStream ? (
            <video
              ref={hostVideoRef}
              muted
              playsInline
              autoPlay
              className={`w-full h-full object-cover ${
                hostFacingMode === 'user' ? '-scale-x-100' : ''
              } ${getFilterCssClass(session.filterPreset)}`}
            />
          ) : (
            <img
              src={getGenreCoverUrl(session.genreKey)}
              alt={session.title}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover opacity-90 ${getFilterCssClass(
                session.filterPreset
              )}`}
            />
          )}

          <LiveTemplateOverlay templateId={session.templateId} hideBadge={hasPk} />
          <LiveInteractionLayer
            sessionId={session.id}
            hasPk={hasPk}
            soundEnabled={preferences.soundEffectsEnabled}
          />
          <FloatingPkReactions items={floatingReactions} />

          {/* Unified Top Room HUD */}
          <div className="absolute top-0 inset-x-0 z-[var(--z-controls)] px-3 pt-[max(12px,env(safe-area-inset-top))] space-y-2 pointer-events-none">
            <div className="flex items-center justify-between gap-2">
              <div className="pointer-events-auto flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    stopHostMedia();
                    onBack();
                  }}
                  aria-label={t.back}
                  className="w-10 h-10 rounded-full feed-glass-pill text-white flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ArrowLeft size={16} />
                </button>
                <div className="flex items-center gap-1.5 p-1 pr-2.5 rounded-full feed-glass-pill min-w-0">
                  <CreatorAvatar displayName={session.hostName} size={28} isLive />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                      <span className="truncate">@{session.hostUsername}</span>
                      {session.hostVerified && <VerifiedBadge size={11} />}
                    </div>
                    <div className="text-[10px] font-mono-num text-white/75 flex items-center gap-1">
                      <Eye size={10} className="text-[#25F4EE]" />
                      <span>{formatCompactCount(session.viewerCount)}</span>
                      {session.hostMicMuted && (
                        <span className="text-[#EF4444] font-bold ml-1">{t.liveBadgeMuted}</span>
                      )}
                      {session.slowChatMode && (
                        <span className="text-[#FFD166] font-bold ml-1">{t.liveBadgeSlow}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                {hasPk &&
                  session.pkBattle?.status === 'ended' &&
                  dismissedRoomPkRound === session.pkBattle.roundNumber && (
                    <button
                      type="button"
                      onClick={() => setDismissedRoomPkRound(null)}
                      className="min-h-[36px] px-2.5 py-1 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF7B54] text-[#090612] text-[10px] font-extrabold inline-flex items-center gap-1 shadow-lg cursor-pointer whitespace-nowrap"
                    >
                      <Trophy size={12} />
                      <span>PK Result</span>
                    </button>
                  )}
                <GoalRingButton
                  pct={Math.min(
                    100,
                    Math.round((session.giftGoalCurrent / Math.max(1, session.giftGoalTarget)) * 100)
                  )}
                  active={showGoalPopover}
                  onClick={() => setShowGoalPopover((v) => !v)}
                  label={t.liveGoal}
                />
                {isHost && (
                  <button
                    type="button"
                    onClick={() => {
                      setFinalDurationSec(
                        Math.max(1, Math.round((Date.now() - liveStartedAtRef.current) / 1000))
                      );
                      setShowEndSummary(true);
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-full bg-[#EF4444] text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <PhoneOff size={12} /> {t.liveEndStream}
                  </button>
                )}
              </div>
            </div>

            {showGoalPopover && (
              <div className="pointer-events-auto ml-auto w-56 rounded-2xl feed-glass-surface p-3 text-xs text-white space-y-1 shadow-2xl">
                <div className="flex items-center justify-between font-bold">
                  <span>{t.liveGoal}</span>
                  <span className="font-mono-num text-[#FFD166]">
                    {Math.min(
                      100,
                      Math.round((session.giftGoalCurrent / Math.max(1, session.giftGoalTarget)) * 100)
                    )}%
                  </span>
                </div>
                <div className="text-[11px] font-mono-num text-white/80">
                  {session.giftGoalCurrent.toLocaleString()} / {session.giftGoalTarget.toLocaleString()} {t.coins}
                </div>
              </div>
            )}

            {session.pkBattle?.isActive && (
              <div className="pointer-events-auto space-y-1.5">
                <PkBattleBanner
                  pk={session.pkBattle}
                  inSurge={inSurge}
                  fps={fps}
                  qualityTier={qualityTier}
                  onOpenTutorial={() => setShowTutorial(true)}
                />
                <PkPowerSurgeMeter
                  pk={session.pkBattle}
                  inSurge={inSurge}
                  leadChangedPulse={false}
                  glowIntensityClass=""
                  hostUsername={session.hostUsername}
                  lastImpact={lastImpact}
                />
              </div>
            )}
          </div>

          {hasPk &&
            session.pkBattle?.status === 'ended' &&
            dismissedRoomPkRound !== session.pkBattle.roundNumber && (
              <PKBattleWinnerCelebration
                session={session}
                supporters={supporters}
                isHost={isHost}
                soundEnabled={preferences.soundEffectsEnabled}
                onOpenRecap={() => setShowRecapModal(true)}
                onRematch={handleRematch}
                onShareResult={() =>
                  setShareTarget({
                    kind: 'live',
                    id: session.id,
                    title: session.title,
                    subtitle: `@${session.hostUsername} PK Result`,
                    shareUrl: `https://tiknp.np/live/${session.id}`,
                  })
                }
                onClosePk={() => setDismissedRoomPkRound(session.pkBattle?.roundNumber ?? 1)}
              />
            )}

          {/* Right-Side Vertical Action Icon Rail (Host Studio Controls OR Viewer Actions) */}
          {isHost ? (
            <div className="absolute right-2.5 bottom-20 z-[var(--z-controls)] flex flex-col items-center gap-2 text-white max-h-[calc(100%-250px)] overflow-y-auto no-scrollbar py-1">
              <button
                type="button"
                onClick={toggleHostCamera}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                title={isHostCamActive ? t.liveCamOn : t.liveCamOff}
              >
                <span className="w-10 h-10 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                  {isHostCamActive ? <Video size={17} className="text-[#22C55E]" /> : <VideoOff size={17} />}
                </span>
                <span className="text-[9px] font-bold feed-text-shadow">
                  {isHostCamActive ? t.liveCamOn : t.liveCamOff}
                </span>
              </button>

              {isHostCamActive && (
                <button
                  type="button"
                  onClick={() => {
                    const nextFacing = hostFacingMode === 'user' ? 'environment' : 'user';
                    setHostFacingMode(nextFacing);
                  }}
                  className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                  title={t.permFlipCam}
                >
                  <span className="w-10 h-10 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                    <SwitchCamera size={17} className="text-[#25F4EE]" />
                  </span>
                  <span className="text-[9px] font-bold feed-text-shadow">{t.permFlipCam}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  updateLiveRoomSettings(session.id, { hostMicMuted: !session.hostMicMuted })
                }
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                title={session.hostMicMuted ? t.liveBtnMuted : t.liveBtnMic}
              >
                <span className="w-10 h-10 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                  {session.hostMicMuted ? (
                    <MicOff size={17} className="text-[#EF4444]" />
                  ) : (
                    <Mic size={17} className="text-[#25F4EE]" />
                  )}
                </span>
                <span className="text-[9px] font-bold feed-text-shadow">
                  {session.hostMicMuted ? t.liveBtnMuted : t.liveBtnMic}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveDrawer((d) => (d === 'pk' ? 'none' : 'pk'))}
                className="relative flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                title={t.liveBtnPkLive}
              >
                <span
                  className={`w-10 h-10 rounded-full border flex items-center justify-center shadow-lg ${
                    hasPk || outgoingInviteOpp || activeDrawer === 'pk'
                      ? 'bg-[#F23868]/85 border-white/50 text-white backdrop-blur-md'
                      : 'feed-glass-pill text-white'
                  }`}
                >
                  <Swords size={17} className={hasPk || activeDrawer === 'pk' ? 'text-white' : 'text-[#F23868]'} />
                </span>
                <span className="text-[9px] font-bold feed-text-shadow">{t.liveBtnPkLive}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSupporters(true)}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                title={t.liveFeedTopBtn}
              >
                <span className="w-10 h-10 rounded-full feed-glass-pill text-[#FFD166] flex items-center justify-center shadow-lg">
                  <Trophy size={16} />
                </span>
                <span className="text-[9px] font-bold feed-text-shadow">{t.liveFeedTopBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveDrawer((d) => (d === 'templates' ? 'none' : 'templates'))}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                title={t.liveBtnTemplates}
              >
                <span className="w-10 h-10 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                  <LayoutTemplate size={17} className="text-[#25F4EE]" />
                </span>
                <span className="text-[9px] font-bold feed-text-shadow">{t.liveBtnTemplates}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveDrawer((d) => (d === 'filters' ? 'none' : 'filters'))}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                title={t.liveBtnEnhance}
              >
                <span className="w-10 h-10 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                  <Sun size={17} className="text-[#FFD166]" />
                </span>
                <span className="text-[9px] font-bold feed-text-shadow">{t.liveBtnEnhance}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveDrawer((d) => (d === 'studio' ? 'none' : 'studio'))}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
                title={t.liveBtnStudio}
              >
                <span className="w-10 h-10 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                  <SlidersHorizontal size={17} className="text-[#B388FF]" />
                </span>
                <span className="text-[9px] font-bold feed-text-shadow">{t.liveBtnStudio}</span>
              </button>
            </div>
          ) : (
            <div className="absolute right-2.5 bottom-20 z-[var(--z-controls)] flex flex-col items-center gap-2.5 text-white">
              <button
                type="button"
                onClick={() => setShowSupporters(true)}
                aria-label={t.liveFeedTopBtn}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
              >
                <span className="w-10 h-10 rounded-full feed-glass-pill text-[#FFD166] flex items-center justify-center shadow-lg">
                  <Trophy size={17} />
                </span>
                <span className="text-[10px] font-bold feed-text-shadow">{t.liveFeedTopBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setGiftTargetSide('host')}
                aria-label={t.feedSendGift}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
              >
                <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F23868] to-[#FF7B54] text-white flex items-center justify-center shadow-lg border border-white/25">
                  <Gift size={18} />
                </span>
                <span className="text-[10px] font-bold feed-text-shadow">{t.feedSendGift}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSendReaction('❤️')}
                aria-label={t.liveRoomSendHeart}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
              >
                <span className="w-10 h-10 rounded-full feed-glass-pill text-[#FF5E7E] flex items-center justify-center shadow-lg">
                  <Heart size={18} fill="#FF5E7E" />
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setShareTarget({
                    kind: 'live',
                    id: session.id,
                    title: session.title,
                    subtitle: `@${session.hostUsername} LIVE`,
                    shareUrl: `https://tiknp.np/live/${session.id}`,
                  })
                }
                aria-label={t.liveShareStreamAria}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
              >
                <span className="w-10 h-10 rounded-full feed-glass-pill text-white flex items-center justify-center shadow-lg">
                  <Share2 size={16} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowReport(true)}
                aria-label={t.liveRoomReportAria}
                className="flex flex-col items-center gap-0.5 min-w-[44px] cursor-pointer active:scale-90 transition-transform"
              >
                <span className="w-9 h-9 rounded-full feed-glass-pill text-white/80 flex items-center justify-center shadow-lg">
                  <ShieldAlert size={15} />
                </span>
              </button>
            </div>
          )}

          {/* Room Tool Drawers (with Complete 4-Step PK Battle Flow) */}
          {activeDrawer !== 'none' && (
            <div className="absolute inset-x-3 bottom-24 z-[var(--z-drawer)] rounded-3xl lg-frosted lg-dark bg-[#140F24]/94 border border-white/20 p-4 text-white space-y-3 max-h-[62%] overflow-y-auto shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-extrabold">
                  {activeDrawer === 'pk'
                    ? t.liveRoomPkDrawerTitle
                    : activeDrawer === 'templates'
                      ? t.liveRoomTemplatesDrawerTitle
                      : activeDrawer === 'filters'
                        ? t.liveRoomFiltersDrawerTitle
                        : t.liveRoomStudioDrawerTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveDrawer('none')}
                  aria-label={t.close}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              {activeDrawer === 'pk' && (() => {
                const pk = session.pkBattle;
                const pkFlowStep: 'setup' | 'invite' | 'battle' | 'result' =
                  pk?.status === 'ended'
                    ? 'result'
                    : pk?.isActive && pk.status === 'active'
                      ? 'battle'
                      : outgoingInviteOpp || pendingInviteChallenger
                        ? 'invite'
                        : 'setup';

                const flowSteps = [
                  { id: 'setup', label: '1. Setup' },
                  { id: 'invite', label: '2. Invite' },
                  { id: 'battle', label: '3. Battle' },
                  { id: 'result', label: '4. Result' },
                ] as const;
                const activeStepIdx = flowSteps.findIndex((st) => st.id === pkFlowStep);
                const lockSeatsActive = Boolean(session.stageRules?.pkLockedSeats);

                return (
                  <div className="space-y-3">
                    {/* 4-Step PK Battle Page Flow Indicator */}
                    <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-black/45 border border-white/10">
                      {flowSteps.map((step, sIdx) => {
                        const isCurrent = sIdx === activeStepIdx;
                        const isPast = sIdx < activeStepIdx;
                        return (
                          <div
                            key={step.id}
                            className={`px-1.5 py-1.5 rounded-xl text-center text-[10px] font-extrabold whitespace-nowrap truncate transition-colors ${
                              isCurrent
                                ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white shadow'
                                : isPast
                                  ? 'bg-[#25F4EE]/20 text-[#25F4EE]'
                                  : 'text-white/45'
                            }`}
                          >
                            {step.label}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPkDrawerTab('opponents')}
                          className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                            pkDrawerTab === 'opponents'
                              ? 'bg-[#F23868] text-white'
                              : 'bg-white/10 text-white/75'
                          }`}
                        >
                          {t.liveTabOpponents}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPkDrawerTab('history')}
                          className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                            pkDrawerTab === 'history'
                              ? 'bg-[#25F4EE] text-[#090612]'
                              : 'bg-white/10 text-white/75'
                          }`}
                        >
                          {formatT(t.liveRoomHistoryCount, { count: state.pkBattleHistory.length })}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowTutorial(true)}
                        className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold text-[#25F4EE] cursor-pointer"
                      >
                        <HelpCircle size={12} /> {t.pkGuideTitle}
                      </button>
                    </div>

                    {pkDrawerTab === 'history' ? (
                      <PkBattleHistoryTab history={state.pkBattleHistory} />
                    ) : pkFlowStep === 'invite' && outgoingInviteOpp ? (
                      /* Step 2: Outgoing PK Challenge Waiting State */
                      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#F23868]/15 to-[#25F4EE]/12 border border-[#F23868]/45 space-y-3 text-center">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#25F4EE]">
                          {t.liveBattleInviteTitle} · {Math.round(pkDuration / 60)}m · 2× Surge
                        </div>
                        <div className="flex items-center justify-center gap-4">
                          <div className="flex flex-col items-center gap-1">
                            <CreatorAvatar displayName={session.hostName} size={42} isLive />
                            <span className="text-[10px] font-bold text-[#FF8FB1]">
                              @{session.hostUsername}
                            </span>
                          </div>
                          <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#F23868] to-[#25F4EE] flex items-center justify-center font-black text-[10px]">
                            VS
                          </span>
                          <div className="flex flex-col items-center gap-1">
                            <CreatorAvatar displayName={outgoingInviteOpp.displayName} size={42} isLive />
                            <span className="text-[10px] font-bold text-[#25F4EE]">
                              @{outgoingInviteOpp.username}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#25F4EE] to-[#F23868] transition-all duration-1000"
                              style={{ width: `${Math.round((outgoingInviteSec / 15) * 100)}%` }}
                            />
                          </div>
                          <div className="text-[11px] font-mono-num text-white/75">
                            Waiting for @{outgoingInviteOpp.username} · {outgoingInviteSec}s
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setOutgoingInviteOpp(null);
                              showMessage(t.liveRoomPkDeclined);
                            }}
                            className="min-h-[40px] py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                          >
                            {t.cancel}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const acceptedOpp = outgoingInviteOpp;
                              setOutgoingInviteOpp(null);
                              triggerHaptic('surge', preferences.hapticsEnabled);
                              playPkSpatialSfx('surge', preferences.soundEffectsEnabled);
                              startPkBattle(session.id, acceptedOpp, pkDuration);
                              setActiveDrawer('none');
                            }}
                            className="min-h-[40px] py-2 rounded-full bg-gradient-to-r from-[#F23868] to-[#25F4EE] text-white text-xs font-extrabold cursor-pointer btn-3d"
                          >
                            {t.liveBattleAccept} ⚡
                          </button>
                        </div>
                      </div>
                    ) : pkFlowStep === 'battle' && pk ? (
                      /* Step 3: Active PK Battle Host Controls */
                      <div className="space-y-2.5">
                        <div className="p-3 rounded-2xl bg-black/45 border border-white/15 space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-[#FF8FB1]">
                              @{session.hostUsername} · {pk.hostScore.toLocaleString()}
                            </span>
                            <span className="font-mono-num text-[#FFD166]">
                              {formatMmSs(pk.remainingSec)}
                            </span>
                            <span className="text-[#25F4EE]">
                              {pk.opponentScore.toLocaleString()} · @{pk.opponentUsername}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => boostPkScore(session.id, 'host', 10)}
                              className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#F23868]/25 border border-[#F23868]/60 text-[#FF8FB1] text-xs font-extrabold cursor-pointer"
                            >
                              +10 {t.liveBoostRed}
                            </button>
                            <button
                              type="button"
                              onClick={() => boostPkScore(session.id, 'opponent', 10)}
                              className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#25F4EE]/20 border border-[#25F4EE]/55 text-[#25F4EE] text-xs font-extrabold cursor-pointer"
                            >
                              +10 {t.liveBoostCyan}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => triggerPkSurgeWindow(session.id)}
                            className="min-h-[40px] px-3 py-2 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF7B54] text-[#090612] text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Zap size={13} /> 2× {t.liveSurgeActive}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              completePkRound(session.id);
                              setActiveDrawer('none');
                            }}
                            className="min-h-[40px] px-3 py-2 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer btn-3d"
                          >
                            <Trophy size={13} /> {t.pkWinnerBadge}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            endPkBattle(session.id);
                            setActiveDrawer('none');
                          }}
                          className="w-full min-h-[38px] py-2 rounded-full bg-white/10 hover:bg-white/20 text-white/85 text-xs font-bold cursor-pointer"
                        >
                          {t.liveClosePk}
                        </button>
                      </div>
                    ) : pkFlowStep === 'result' && pk ? (
                      /* Step 4: Post-Match PK Flow Controls */
                      <div className="p-3.5 rounded-2xl bg-black/45 border border-[#FFD166]/45 space-y-3">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-[#FFD166] flex items-center gap-1.5">
                            <Trophy size={14} /> {t.pkPostMortemLabel}
                          </span>
                          <span className="font-mono-num">
                            {pk.hostScore.toLocaleString()} : {pk.opponentScore.toLocaleString()}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveDrawer('none');
                              setShowRecapModal(true);
                            }}
                            className="min-h-[40px] py-2 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
                          >
                            {t.pkRecapReplayBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleRematch();
                              setActiveDrawer('none');
                            }}
                            className="min-h-[40px] py-2 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer btn-3d"
                          >
                            <RotateCcw size={13} /> {t.liveRematch} ⚡
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => endPkBattle(session.id)}
                          className="w-full min-h-[38px] py-2 rounded-full bg-white/10 text-xs font-bold cursor-pointer"
                        >
                          {t.liveClosePk}
                        </button>
                      </div>
                    ) : (
                      /* Step 1: Setup & Opponent Challenge Selection */
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="text-white/75">{t.livePkMatchTimer}</span>
                          <div className="flex gap-1">
                            {[60, 180, 300].map((sec) => (
                              <button
                                key={sec}
                                type="button"
                                onClick={() => setPkDuration(sec)}
                                className={`min-h-[32px] px-2.5 py-1 rounded-full font-mono-num text-[11px] font-bold cursor-pointer ${
                                  pkDuration === sec ? 'bg-[#FFD166] text-[#090612]' : 'bg-white/10'
                                }`}
                              >
                                {formatT(t.liveRoomMinShort, { min: Math.round(sec / 60) })}
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            updateStageRules(session.id, { pkLockedSeats: !lockSeatsActive })
                          }
                          className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                            lockSeatsActive
                              ? 'bg-[#25F4EE]/15 border-[#25F4EE]/55 text-white'
                              : 'bg-white/5 border-white/15 text-white/75'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Lock size={12} className="text-[#FFD166]" /> {t.liveStageRuleLockSeats}
                          </span>
                          <span className="font-mono-num text-[10px]">
                            {lockSeatsActive ? 'ON' : 'OFF'}
                          </span>
                        </button>

                        {opponents.slice(0, 5).map((opp) => (
                          <div
                            key={opp.id}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/5 border border-white/10"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <CreatorAvatar displayName={opp.displayName} size={32} isLive />
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">@{opp.username}</div>
                                <div className="text-[10px] text-white/60 truncate">{opp.location}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setOutgoingInviteOpp(opp)}
                                className="min-h-[34px] px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/20 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                {t.liveRoomInviteBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingInviteChallenger(opp)}
                                title={t.liveBattleInviteTitle}
                                className="min-h-[34px] px-2 py-1 rounded-full bg-[#25F4EE]/15 border border-[#25F4EE]/45 text-[#25F4EE] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                ⇄
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic('surge', preferences.hapticsEnabled);
                                  playPkSpatialSfx('surge', preferences.soundEffectsEnabled);
                                  startPkBattle(session.id, opp, pkDuration);
                                  setActiveDrawer('none');
                                }}
                                className="min-h-[34px] px-3 py-1 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] text-white text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                              >
                                {t.livePkBattleBtn}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {activeDrawer === 'templates' && (
                <div className="grid grid-cols-2 gap-2">
                  {LIVE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        updateLiveRoomSettings(session.id, {
                          templateId: tpl.id,
                          filterPreset: tpl.filterPreset,
                        });
                        showMessage(formatT(t.liveRoomSwitchedTpl, { name: tpl.name }));
                      }}
                      className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-left text-xs font-bold cursor-pointer"
                    >
                      <div style={{ color: tpl.accentColor }}>{tpl.name}</div>
                      <div className="text-[10px] text-white/65 truncate">{tpl.tagline}</div>
                    </button>
                  ))}
                </div>
              )}

              {activeDrawer === 'filters' && (
                <div className="flex flex-wrap gap-2">
                  {LIVE_FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateLiveRoomSettings(session.id, { filterPreset: preset })}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                        (session.filterPreset ?? 'Original') === preset
                          ? 'bg-[#F23868] text-white'
                          : 'bg-white/10 text-white/80'
                      }`}
                    >
                      {translateFilterPreset(preset, t)}
                    </button>
                  ))}
                </div>
              )}

              {activeDrawer === 'studio' && (
                <div className="space-y-3 text-xs">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={studioTitleDraft}
                      onChange={(e) => setStudioTitleDraft(e.target.value)}
                      placeholder={t.liveInputTitlePlaceholder}
                      className="flex-1 px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        updateLiveRoomSettings(session.id, {
                          title: studioTitleDraft,
                          pinnedNotice: studioNoticeDraft || null,
                        });
                        showMessage(t.liveRoomStudioUpdated);
                      }}
                      className="px-3 py-2 rounded-xl bg-[#25F4EE] text-[#090612] font-bold cursor-pointer"
                    >
                      {t.save}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={studioNoticeDraft}
                      onChange={(e) => setStudioNoticeDraft(e.target.value)}
                      placeholder={t.liveInputNoticePlaceholder}
                      className="flex-1 px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = !session.slowChatMode;
                        updateLiveRoomSettings(session.id, { slowChatMode: next });
                        showMessage(next ? t.liveRoomSlowEnabled : t.liveRoomSlowDisabled);
                      }}
                      className="px-3 py-2 rounded-xl bg-white/10 font-bold cursor-pointer"
                    >
                      {session.slowChatMode ? t.liveSlowModeOn : t.liveSlowModeOff}
                    </button>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                    <input
                      type="text"
                      value={pollQDraft}
                      onChange={(e) => setPollQDraft(e.target.value)}
                      placeholder={t.livePollQPlaceholder}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={pollADraft}
                        onChange={(e) => setPollADraft(e.target.value)}
                        placeholder={t.livePollOptA}
                        className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs"
                      />
                      <input
                        type="text"
                        value={pollBDraft}
                        onChange={(e) => setPollBDraft(e.target.value)}
                        placeholder={t.livePollOptB}
                        className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => launchLivePoll(session.id, pollQDraft, [pollADraft, pollBDraft])}
                      className="w-full py-2 rounded-full bg-gradient-to-r from-[#25F4EE] to-[#9B5DE5] text-[#090612] font-extrabold cursor-pointer"
                    >
                      {t.liveLaunchPollBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Streamlined Bottom-Left Safe Controls & Mobile Chat */}
          <div className="absolute bottom-3 left-3 right-16 z-[var(--z-controls)] space-y-2">
            {session.activePoll && (
              <LivePollWidget
                session={session}
                isHost={isHost}
                onVote={(optIdx) => voteLivePoll(session.id, optIdx)}
                onClosePoll={() => closeLivePoll(session.id)}
              />
            )}
            <PkBattleChatOverlay messages={chatMessages} />
            {supporters.length > 0 && <PkLeaderboardCard supporters={supporters} compact />}

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setShowStageDialog(true)}
                className="inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-full feed-glass-pill text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Users size={13} className="text-[#25F4EE]" />
                <span>{t.liveStageBtn}</span>
                <span className="font-mono-num text-[#25F4EE]">{session.participants.length}</span>
              </button>

              {isHost ? (
                <button
                  type="button"
                  onClick={() => setActiveDrawer((d) => (d === 'pk' ? 'none' : 'pk'))}
                  className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${
                    hasPk
                      ? 'bg-[#F23868] text-white shadow'
                      : 'feed-glass-pill text-[#FFD166]'
                  }`}
                >
                  <Swords size={13} />
                  <span>{t.liveBtnPkLive}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    isSeated ? leaveLiveStage(session.id) : joinLiveStageAsGuest(session.id)
                  }
                  className="min-h-[40px] px-3 py-1.5 rounded-full feed-glass-pill text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isSeated ? t.liveLeaveSeat : t.liveRequestSeat}
                </button>
              )}

              <form onSubmit={handleChatSubmit} className="lg:hidden flex-1 min-w-[140px] flex items-center gap-1">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={formatT(t.liveRoomChatPlaceholder, {
                    username: preferences.myUsername,
                  })}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-xs text-white placeholder:text-white/60 focus:outline-none focus:border-[#25F4EE]"
                />
                {chatText.trim() && (
                  <button
                    type="submit"
                    aria-label={t.send}
                    className="w-9 h-9 rounded-full bg-[#F23868] text-white flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Send size={13} />
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>

        {/* Right: Desktop Live Chat, Scoreboard & Soundboard */}
        <div className="hidden lg:flex flex-col w-80 xl:w-96 h-[calc(100%-24px)] rounded-3xl lg-primary bg-[#140F24]/88 border border-white/15 overflow-hidden text-white shrink-0">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#25F4EE]">
                {t.liveStudioRoomBadge}
              </span>
              <div className="font-display text-sm font-bold truncate">{session.title}</div>
            </div>
            <PkReactionPanel onSendReaction={handleSendReaction} />
          </div>

          {hasPk && (
            <PkDesktopScoreboardCard
              session={session}
              onGiftSide={(side) => setGiftTargetSide(side)}
            />
          )}

          {isHost && (
            <div className="px-4 py-2.5 border-b border-white/10 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                {t.liveSfxHeading}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {STUDIO_SFX_PADS.map((pad) => {
                  const padLabel = t[pad.labelKey];
                  return (
                    <button
                      key={pad.id}
                      type="button"
                      onClick={() => triggerStudioSfx(session.id, padLabel, pad.emoji)}
                      className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium whitespace-nowrap cursor-pointer"
                    >
                      {pad.emoji} {padLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full Scrollable Live Chat Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`px-3 py-2 rounded-2xl text-xs ${
                  msg.isGift
                    ? 'bg-gradient-to-r from-[#FFD166]/20 to-[#F23868]/20 border border-[#FFD166]/40 text-white'
                    : 'bg-white/5 border border-white/10 text-white/95'
                }`}
              >
                <span className="font-bold text-[#25F4EE] mr-1.5">@{msg.senderName}</span>
                {msg.giftEmoji && <span className="mr-1">{msg.giftEmoji}</span>}
                <span>{msg.message}</span>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="p-3.5 border-t border-white/10 bg-black/35 flex items-center gap-2"
          >
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={formatT(t.liveRoomChatPlaceholder, {
                username: preferences.myUsername,
              })}
              className="flex-1 px-3.5 py-2 rounded-full bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/55 focus:outline-none focus:border-[#25F4EE]"
            />
            <button
              type="submit"
              disabled={!chatText.trim()}
              aria-label={t.send}
              className="w-9 h-9 rounded-full bg-[#F23868] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      </div>

      {/* Room Modals */}
      <StageRosterModal
        open={showStageDialog}
        session={session}
        onClose={() => setShowStageDialog(false)}
      />
      <SendCoinsBottomSheet
        open={Boolean(giftTargetSide)}
        recipientName={session.hostName}
        recipientUsername={session.hostUsername}
        liveSessionId={session.id}
        defaultTier="live_premium"
        pkSide={giftTargetSide ?? undefined}
        pkOpponentName={hasPk ? session.pkBattle?.opponentName : undefined}
        pkOpponentUsername={hasPk ? session.pkBattle?.opponentUsername : undefined}
        onClose={() => setGiftTargetSide(null)}
        onNavigateWallet={() => onNavigate({ name: 'Wallet' })}
      />
      <SupportersBottomSheet
        open={showSupporters}
        sessionId={session.id}
        onClose={() => setShowSupporters(false)}
      />
      <ReportBottomSheet
        open={showReport}
        targetLabel={`LIVE studio @${session.hostUsername}`}
        onClose={() => setShowReport(false)}
      />
      <PkTutorialOverlay open={showTutorial} onClose={() => setShowTutorial(false)} />
      <PkBattleInvitationModal
        challenger={pendingInviteChallenger}
        durationSec={pkDuration}
        onDecline={() => {
          showMessage(t.liveRoomPkDeclined);
          setPendingInviteChallenger(null);
        }}
        onAccept={() => {
          if (pendingInviteChallenger) {
            triggerHaptic('surge', preferences.hapticsEnabled);
            playPkSpatialSfx('surge', preferences.soundEffectsEnabled);
            startPkBattle(session.id, pendingInviteChallenger, pkDuration);
            setActiveDrawer('none');
          }
          setPendingInviteChallenger(null);
        }}
      />
      <PkBattleRecapModal
        open={showRecapModal}
        session={session}
        supporters={supporters}
        onClose={() => setShowRecapModal(false)}
        onRematch={handleRematch}
      />
      <ShareSheetModal target={shareTarget} onClose={() => setShareTarget(null)} />

      {/* Host End-LIVE Session Summary Modal */}
      {showEndSummary &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[var(--z-modal-top)] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
            onClick={() => setShowEndSummary(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl lg-frosted p-6 space-y-5 gift-pop-3d"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                    {t.liveEndSummaryTitle}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] truncate">{session.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEndSummary(false)}
                  aria-label={t.modalCloseAria}
                  className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
                  <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
                    <Clock size={12} className="text-[#25F4EE]" /> {t.liveEndSummaryTitle}
                  </div>
                  <div className="font-mono-num text-lg font-extrabold text-[var(--text-primary)] mt-1">
                    {formatMmSs(finalDurationSec)}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
                  <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
                    <Eye size={12} className="text-[#B388FF]" /> {t.liveViewers}
                  </div>
                  <div className="font-mono-num text-lg font-extrabold text-[var(--text-primary)] mt-1">
                    {formatCompactCount(session.viewerCount)}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
                  <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
                    <Gift size={12} className="text-[#FFD166]" /> {t.liveGoal}
                  </div>
                  <div className="font-mono-num text-lg font-extrabold text-[#FFD166] mt-1">
                    {session.giftGoalCurrent.toLocaleString()} / {session.giftGoalTarget.toLocaleString()}
                  </div>
                </div>

              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    stopHostMedia();
                    endLiveBroadcast(session.id);
                    setShowEndSummary(false);
                    onNavigate({ name: 'LiveFeed' });
                  }}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-xs font-extrabold btn-3d cursor-pointer"
                >
                  {t.liveEndSummaryBtn}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

/**
 * LIVE Creator Page (Camera & Mic Permissions + Live Video Preview + VU Meter + Templates + PK Ready)
 */
export const GoLivePreviewScreen: React.FC<{
  initialMode?: 'studio' | 'gaming' | 'obs';
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ initialMode, onBack, onNavigate }) => {
  const { t } = useTikNpI18n();
  const { preferences, startLiveBroadcast, updateLiveRoomSettings, showMessage } = useTikNp();
  const { preferredMultiGuestGrid, setPreferredMultiGuestGrid } = useFrontendGaps();
  const [studioWorkspaceActive, setStudioWorkspaceActive] = useState(
    initialMode === 'gaming' || initialMode === 'obs'
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(LIVE_TEMPLATES[0].id);
  const [title, setTitle] = useState(LIVE_TEMPLATES[0].suggestedTitle);
  const [category, setCategory] = useState(LIVE_TEMPLATES[0].category);
  const [giftGoal, setGiftGoal] = useState(LIVE_TEMPLATES[0].suggestedGoal);
  const [filterPreset, setFilterPreset] = useState(LIVE_TEMPLATES[0].filterPreset);
  const [multiGuestEnabled, setMultiGuestEnabled] = useState(true);
  const [startWithPk, setStartWithPk] = useState(false);
  const [liveModeTab, setLiveModeTab] = useState<'live' | 'template'>('live');
  const [activeToolDrawer, setActiveToolDrawer] = useState<
    'none' | 'templates' | 'enhance' | 'goal' | 'setup' | 'ai'
  >('none');
  const [coverUrl, setCoverUrl] = useState<string>(CURATED_PHOTO_PRESETS[0]?.imageUrl ?? '');
  const [streamQuality, setStreamQuality] = useState<'720p' | '1080p' | 'Low-Latency'>('1080p');
  const [streamAudience, setStreamAudience] = useState<'Public' | 'Followers'>('Public');

  // Camera & Mic permission + hardware states
  const [camActive, setCamActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [hasAudioTrack, setHasAudioTrack] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [permStatus, setPermStatus] = useState<MediaPermissionsStatus>({
    camera: 'prompt',
    microphone: 'prompt',
  });
  const [permDenied, setPermDenied] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);

  const mountedRef = useRef(true);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const micStopRef = useRef<(() => void) | null>(null);
  const previewTimeoutRef = useRef<number | null>(null);

  const activeTemplate: LiveTemplate =
    LIVE_TEMPLATES.find((tpl) => tpl.id === selectedTemplateId) ?? LIVE_TEMPLATES[0];
  const liveEligibility = getLiveAccessEligibility(
    preferences.myFollowersCount ?? 4200,
    preferences.accountStatus
  );

  const stopPreviewMedia = () => {
    if (previewTimeoutRef.current !== null) {
      window.clearTimeout(previewTimeoutRef.current);
      previewTimeoutRef.current = null;
    }
    micStopRef.current?.();
    micStopRef.current = null;
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    setCamActive(false);
    setHasAudioTrack(false);
    setMicLevel(0);
  };

  useEffect(() => {
    mountedRef.current = true;
    queryMediaPermissions().then((res) => {
      if (!mountedRef.current) return;
      setPermStatus(res);
      if (res.camera === 'denied' || res.microphone === 'denied') {
        setPermDenied(true);
      }
    });
    return () => {
      mountedRef.current = false;
      if (previewTimeoutRef.current !== null) {
        window.clearTimeout(previewTimeoutRef.current);
        previewTimeoutRef.current = null;
      }
      micStopRef.current?.();
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  const enableCameraAndMic = async (overrideFacing?: 'user' | 'environment') => {
    const targetFacing = overrideFacing ?? facingMode;
    setIsRequesting(true);
    micStopRef.current?.();
    micStopRef.current = null;
    stopMediaStream(streamRef.current);

    const res = await requestDeviceStream({
      video: true,
      audio: true,
      facingMode: targetFacing,
    });
    if (!mountedRef.current) {
      stopMediaStream(res.stream);
      return;
    }
    setIsRequesting(false);

    if (!res.stream || (!res.hasVideo && !res.hasAudio)) {
      setCamActive(false);
      setHasAudioTrack(false);
      if (res.errorKind === 'denied') {
        setPermStatus({ camera: 'denied', microphone: 'denied' });
        setPermDenied(true);
        showMessage(t.permDeniedHint);
      } else {
        showMessage(t.createCamUnavailable);
      }
      return;
    }

    streamRef.current = res.stream;
    setPermDenied(false);
    setPermStatus({
      camera: res.hasVideo ? 'granted' : permStatus.camera,
      microphone: res.hasAudio ? 'granted' : permStatus.microphone,
    });
    setFacingMode(targetFacing);
    setCamActive(res.hasVideo);
    setHasAudioTrack(res.hasAudio);

    res.stream.getAudioTracks().forEach((track) => {
      track.enabled = !micMuted;
    });

    if (res.hasAudio) {
      micStopRef.current = createMicLevelMonitor(res.stream, (lvl) => {
        if (mountedRef.current) setMicLevel(lvl);
      });
    }

    if (previewTimeoutRef.current !== null) {
      window.clearTimeout(previewTimeoutRef.current);
    }
    previewTimeoutRef.current = window.setTimeout(() => {
      previewTimeoutRef.current = null;
      if (mountedRef.current && previewVideoRef.current && streamRef.current) {
        previewVideoRef.current.srcObject = streamRef.current;
        previewVideoRef.current.play().catch(() => {});
      }
    }, 50);
  };

  const toggleMic = async () => {
    if (!streamRef.current || !hasAudioTrack) {
      await enableCameraAndMic();
      return;
    }
    const next = !micMuted;
    streamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
    setMicMuted(next);
    showMessage(next ? t.permMicMuted : t.permMicOn);
  };

  const applyLiveTemplate = (tpl: LiveTemplate) => {
    setSelectedTemplateId(tpl.id);
    setTitle(tpl.suggestedTitle);
    setCategory(tpl.category);
    setGiftGoal(tpl.suggestedGoal);
    setFilterPreset(tpl.filterPreset);
    setMultiGuestEnabled(tpl.stageMode !== 'Solo');
    setStartWithPk(tpl.stageMode === 'PK Battle');
    setLiveModeTab('live');
    setActiveToolDrawer('none');
    showMessage(formatT(t.goLiveTplApplied, { name: tpl.name }));
  };

  const handleGoLive = () => {
    if (!liveEligibility.eligible) {
      showMessage(liveEligibility.reason);
      return;
    }
    stopPreviewMedia();
    const created = startLiveBroadcast({
      title,
      category,
      giftGoalTarget: giftGoal,
      genreKey: activeTemplate.genreKey || category.toLowerCase(),
      templateId: activeTemplate.id,
      filterPreset,
      maxParticipants: multiGuestEnabled ? 16 : 1,
      pinnedNotice: activeTemplate.bannerText,
      startWithPk,
    });
    if (micMuted) {
      updateLiveRoomSettings(created.id, { hostMicMuted: true });
    }
    onNavigate({ name: 'LiveRoom', sessionId: created.id });
  };

  if (studioWorkspaceActive) {
    return (
      <GamingStudioWorkspace
        initialMode={initialMode}
        onBack={() => setStudioWorkspaceActive(false)}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="h-full w-full bg-black flex flex-col items-center justify-center overflow-hidden">
      <div className="w-full h-full max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-center lg:gap-8 lg:px-6">
        {/* Full-Bleed Vertical LIVE Studio Preview */}
        <div className="relative w-full max-w-[440px] h-full lg:h-[calc(100%-24px)] bg-[#0A0A0F] lg:rounded-3xl lg:border lg:border-white/15 overflow-hidden shadow-2xl">
          {camActive ? (
            <video
              ref={previewVideoRef}
              muted
              playsInline
              autoPlay
              className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''} ${getFilterCssClass(filterPreset)}`}
            />
          ) : (
            <img
              src={coverUrl || getGenreCoverUrl(activeTemplate.genreKey || category.toLowerCase())}
              alt="LIVE Studio Stage"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover opacity-80 ${getFilterCssClass(filterPreset)}`}
            />
          )}

          <LiveTemplateOverlay templateId={activeTemplate.id} hideBadge />

          <div className="absolute inset-0 z-[var(--z-scrim)] pointer-events-none bg-gradient-to-b from-black/24 via-transparent to-black/38" />

          {/* Top Bar */}
          <div className="absolute top-0 inset-x-0 z-[var(--z-controls)] flex items-center justify-between px-4 pt-[max(14px,env(safe-area-inset-top))]">
            <button
              type="button"
              onClick={() => {
                stopPreviewMedia();
                onBack();
              }}
              aria-label={t.close}
              className="w-10 h-10 rounded-full feed-glass-pill text-white flex items-center justify-center cursor-pointer"
            >
              <X size={20} />
            </button>

            <LivePulseBadge
              label={startWithPk ? t.goLivePkReady : t.goLiveStudioBadge}
            />

            <span className="w-10 h-10 shrink-0" aria-hidden="true" />
          </div>

          {/* Floating Setup Card + Camera/Mic Permission Controls */}
          <div className="absolute top-[66px] left-3 right-[68px] z-[var(--z-controls)] space-y-2.5">
            <div className="rounded-2xl feed-glass-surface p-3.5 text-white space-y-2.5 shadow-2xl">
              <div className="flex items-center gap-2.5">
                <CreatorAvatar displayName={preferences.myDisplayName} size={36} />
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.goLiveStreamTitle}
                  className="flex-1 min-w-0 bg-transparent text-sm font-bold text-white placeholder:text-white/55 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {LIVE_CATEGORIES.filter((c) => c !== 'For You').map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-[#F23868] text-white shadow'
                        : 'bg-white/10 text-white/75 hover:text-white'
                    }`}
                  >
                    {translateLiveCategory(cat, t)}
                  </button>
                ))}
              </div>

              {/* 3-Mode Stage Switcher (Solo | Multi-Guest | PK Arena) */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/35 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMultiGuestEnabled(false);
                    setStartWithPk(false);
                  }}
                  className={`min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    !multiGuestEnabled && !startWithPk
                      ? 'bg-white text-[#090612] shadow'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {t.goLiveSoloStudio}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMultiGuestEnabled(true);
                    setStartWithPk(false);
                  }}
                  className={`min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    multiGuestEnabled && !startWithPk
                      ? 'bg-[#25F4EE] text-[#090612] shadow'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {t.goLiveGuests}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStartWithPk(true);
                    setMultiGuestEnabled(true);
                    setSelectedTemplateId('tpl_pk');
                  }}
                  className={`min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    startWithPk
                      ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white shadow'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Swords size={11} /> {t.goLivePkMatch}
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-white/80 pt-1.5 border-t border-white/10 gap-2">
                <span className="font-mono-num text-[#FFD166] font-bold shrink-0">
                  {t.liveGoal}: {giftGoal.toLocaleString()}
                </span>
                <span
                  className="text-[11px] font-bold truncate"
                  style={{ color: activeTemplate.accentColor }}
                >
                  {activeTemplate.name}
                </span>
              </div>
            </div>

            <LiveEligibilityNotice
              followersCount={preferences.myFollowersCount ?? 4200}
              accountStatus={preferences.accountStatus}
              compact
              className="lg:hidden"
            />

            {!camActive ? (
              <div className="rounded-2xl feed-glass-surface p-3 text-white flex items-center justify-between gap-2.5 shadow-xl">
                <div className="min-w-0">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    {permDenied ? (
                      <AlertCircle size={14} className="text-[#FFD166] shrink-0" />
                    ) : (
                      <Camera size={14} className="text-[#25F4EE] shrink-0" />
                    )}
                    <span className="truncate">{t.permCamMicTitle}</span>
                  </div>
                  <p className="text-[11px] text-white/70 line-clamp-1 mt-0.5">
                    {permDenied ? t.permDeniedHint : t.liveEnableCamMic}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isRequesting}
                  onClick={() => enableCameraAndMic()}
                  className="shrink-0 min-h-[40px] px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#25F4EE] to-[#0EA5E9] text-[#090612] text-[11px] font-extrabold active:scale-95 transition-transform cursor-pointer disabled:opacity-60"
                >
                  {t.permGrantBtn}
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-3 px-3.5 py-1.5 rounded-full feed-glass-pill text-[11px] text-white feed-text-shadow">
                <span className="inline-flex items-center gap-1.5 text-[#22C55E] font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                  {t.liveCamOn}
                </span>
                {hasAudioTrack && (
                  <span className="inline-flex items-center gap-1.5">
                    {micMuted ? (
                      <MicOff size={12} className="text-[#EF4444]" />
                    ) : (
                      <Mic size={12} className="text-[#25F4EE]" />
                    )}
                    <span className="w-12 h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <span
                        className="block h-full bg-[#25F4EE] transition-all duration-75"
                        style={{ width: `${micMuted ? 0 : Math.max(8, micLevel)}%` }}
                      />
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right Vertical Creator Tool Rail */}
          <div className="absolute right-2.5 top-[106px] z-[var(--z-controls)] flex flex-col items-center gap-2.5 text-white max-h-[calc(100%-240px)] overflow-y-auto no-scrollbar py-1">
            <button
              type="button"
              onClick={() => (camActive ? stopPreviewMedia() : enableCameraAndMic())}
              className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
            >
              <span
                className={`w-11 h-11 rounded-full border flex items-center justify-center shadow-lg ${
                  camActive
                    ? 'bg-[#22C55E]/25 border-[#22C55E]/70 text-[#22C55E] backdrop-blur-md'
                    : 'feed-glass-pill text-white'
                }`}
              >
                {camActive ? <Video size={18} /> : <VideoOff size={18} />}
              </span>
              <span className="text-[10px] font-bold feed-text-shadow">
                {camActive ? t.liveCamOn : t.liveCamOff}
              </span>
            </button>

            {camActive && (
              <button
                type="button"
                onClick={() =>
                  enableCameraAndMic(facingMode === 'user' ? 'environment' : 'user')
                }
                className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
              >
                <span className="w-11 h-11 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                  <SwitchCamera size={18} className="text-[#25F4EE]" />
                </span>
                <span className="text-[10px] font-bold feed-text-shadow">{t.permFlipCam}</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleMic}
              className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
            >
              <span
                className={`w-11 h-11 rounded-full border flex items-center justify-center shadow-lg ${
                  micMuted
                    ? 'bg-[#EF4444]/20 border-[#EF4444]/50 backdrop-blur-md'
                    : 'feed-glass-pill'
                }`}
              >
                {micMuted || !hasAudioTrack ? (
                  <MicOff size={18} className={micMuted ? 'text-[#EF4444]' : 'text-white/85'} />
                ) : (
                  <Mic size={18} className="text-[#25F4EE]" />
                )}
              </span>
              <span className="text-[10px] font-bold feed-text-shadow">
                {micMuted ? t.permMicMuted : t.permMicOn}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLiveModeTab('live');
                setActiveToolDrawer(activeToolDrawer === 'templates' ? 'none' : 'templates');
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
            >
              <span className="w-11 h-11 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                <LayoutTemplate size={18} className="text-[#25F4EE]" />
              </span>
              <span className="text-[10px] font-bold feed-text-shadow">
                {t.liveBtnTemplates}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveToolDrawer(activeToolDrawer === 'enhance' ? 'none' : 'enhance')
              }
              className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
            >
              <span className="w-11 h-11 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                <Wand2 size={18} className={filterPreset !== 'Original' ? 'text-[#FFD166]' : ''} />
              </span>
              <span className="text-[10px] font-bold feed-text-shadow">{t.liveBtnEnhance}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveToolDrawer(activeToolDrawer === 'goal' ? 'none' : 'goal')}
              className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
            >
              <span className="w-11 h-11 rounded-full feed-glass-pill flex items-center justify-center shadow-lg">
                <Target size={18} className="text-[#FFD166]" />
              </span>
              <span className="text-[10px] font-bold feed-text-shadow">{t.liveGoal}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMultiGuestEnabled((v) => !v);
                showMessage(
                  !multiGuestEnabled
                    ? t.goLiveMultiGuestEnabled
                    : t.goLiveSoloEnabled
                );
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
            >
              <span
                className={`w-11 h-11 rounded-full border flex items-center justify-center shadow-lg ${
                  multiGuestEnabled
                    ? 'bg-[#25F4EE]/15 border-[#25F4EE]/45 backdrop-blur-md'
                    : 'feed-glass-pill'
                }`}
              >
                <Users size={18} className={multiGuestEnabled ? 'text-[#25F4EE]' : ''} />
              </span>
              <span className="text-[10px] font-bold feed-text-shadow">{t.goLiveGuests}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const nextPk = !startWithPk;
                setStartWithPk(nextPk);
                if (nextPk) {
                  setSelectedTemplateId('tpl_pk');
                }
                showMessage(nextPk ? t.goLivePkArmed : t.goLiveStandardMode);
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
            >
              <span
                className={`w-11 h-11 rounded-full border flex items-center justify-center shadow-lg ${
                  startWithPk
                    ? 'bg-[#F23868]/85 border-white/40 text-white backdrop-blur-md'
                    : 'feed-glass-pill text-white'
                }`}
              >
                <Swords size={18} />
              </span>
              <span className="text-[10px] font-bold feed-text-shadow">
                {t.goLivePkMatch}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveToolDrawer(activeToolDrawer === 'setup' ? 'none' : 'setup')}
              className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
            >
              <span
                className={`w-11 h-11 rounded-full border flex items-center justify-center shadow-lg ${
                  activeToolDrawer === 'setup'
                    ? 'bg-[#B388FF]/35 border-[#B388FF] text-white backdrop-blur-md'
                    : 'feed-glass-pill text-white'
                }`}
              >
                <SlidersHorizontal size={18} className="text-[#B388FF]" />
              </span>
              <span className="text-[10px] font-bold feed-text-shadow">{t.liveQualityLabel}</span>
            </button>
          </div>

          {/* LIVE Templates Grid Overlay when bottom Template tab or right Templates rail is open */}
          {(liveModeTab === 'template' || activeToolDrawer === 'templates') && (
            <div className="absolute inset-x-4 top-20 bottom-36 z-[var(--z-drawer)] rounded-2xl lg-frosted lg-dark bg-[#101018]/86 border border-white/18 p-4 flex flex-col text-white shadow-2xl overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-display font-bold text-sm">{t.goLiveTemplate}</h3>
                  <p className="text-[11px] text-white/65">
                    {t.goLiveTemplatesDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLiveModeTab('live');
                    setActiveToolDrawer('none');
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {LIVE_TEMPLATES.map((tpl) => {
                  const selected = tpl.id === selectedTemplateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyLiveTemplate(tpl)}
                      className={`relative aspect-[4/3] rounded-xl overflow-hidden border text-left cursor-pointer group ${
                        selected ? 'border-[#25F4EE] ring-2 ring-[#25F4EE]/40' : 'border-white/15'
                      }`}
                    >
                      <img
                        src={getGenreCoverUrl(tpl.genreKey)}
                        alt={tpl.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/25" />
                      <span
                        className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-black/70"
                        style={{ color: tpl.accentColor }}
                      >
                        {tpl.stageMode}
                      </span>
                      <div className="absolute bottom-2 inset-x-2">
                        <div className="text-xs font-bold text-white leading-tight">
                          {tpl.name}
                        </div>
                        <div className="text-[10px] text-white/70 line-clamp-1 mt-0.5">
                          {tpl.tagline}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Inline Enhance / Gift Goal / Broadcast Setup / AI Prep Drawer */}
          {(activeToolDrawer === 'enhance' ||
            activeToolDrawer === 'goal' ||
            activeToolDrawer === 'setup' ||
            activeToolDrawer === 'ai') && (
            <div className="absolute inset-x-4 bottom-36 z-[var(--z-drawer)] rounded-2xl lg-frosted lg-dark bg-[#14141C]/86 border border-white/18 p-4 text-white space-y-3 shadow-2xl max-h-[55%] overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold flex items-center gap-1.5">
                  {activeToolDrawer === 'enhance'
                    ? t.goLiveBroadcastLook
                    : activeToolDrawer === 'goal'
                      ? t.goLiveGoalTarget
                      : t.liveReadinessTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveToolDrawer('none')}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              {activeToolDrawer === 'enhance' ? (
                <div className="flex flex-wrap gap-2">
                  {LIVE_FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFilterPreset(preset)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                        filterPreset === preset
                          ? 'bg-[#F23868] text-white'
                          : 'bg-white/10 text-white/80'
                      }`}
                    >
                      {translateFilterPreset(preset, t)}
                    </button>
                  ))}
                </div>
              ) : activeToolDrawer === 'goal' ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/70">
                      {t.goLiveTargetCoins}
                    </span>
                    <span className="font-mono-num font-bold text-[#FFD166]">
                      {giftGoal.toLocaleString()} {t.coins}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={500}
                    max={10000}
                    step={500}
                    value={giftGoal}
                    onChange={(e) => setGiftGoal(Number(e.target.value))}
                    className="w-full accent-[#FFD166]"
                  />
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="text-[11px] font-bold text-white/75 mb-1.5">
                      {t.liveCoverPickerLabel}
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                      {CURATED_PHOTO_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setCoverUrl(p.imageUrl)}
                          className={`w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                            coverUrl === p.imageUrl ? 'border-[#25F4EE]' : 'border-white/15'
                          }`}
                        >
                          <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] text-white/65 mb-1">{t.liveQualityLabel}</div>
                      <select
                        value={streamQuality}
                        onChange={(e) => setStreamQuality(e.target.value as '720p' | '1080p' | 'Low-Latency')}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                      >
                        <option value="1080p">1080p HD</option>
                        <option value="720p">720p Balanced</option>
                        <option value="Low-Latency">Low-Latency Preview</option>
                      </select>
                    </div>
                    <div>
                      <div className="text-[10px] text-white/65 mb-1">{t.liveAudienceLabel}</div>
                      <select
                        value={streamAudience}
                        onChange={(e) => setStreamAudience(e.target.value as 'Public' | 'Followers')}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                      >
                        <option value="Public">Public</option>
                        <option value="Followers">Followers</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-white/75">{t.liveGridModeLabel}</span>
                    <div className="flex gap-1">
                      {([2, 4, 6, 9, 16] as MultiGuestGridMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPreferredMultiGuestGrid(mode)}
                          className={`px-2 py-0.5 rounded-md font-mono-num text-[10px] font-bold cursor-pointer ${
                            preferredMultiGuestGrid === mode
                              ? 'bg-[#25F4EE] text-[#090612]'
                              : 'bg-white/10 text-white/75'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bottom Go LIVE Button + Template | LIVE Tabs */}
          <div className="absolute bottom-0 inset-x-0 z-[var(--z-controls)] pb-[max(18px,env(safe-area-inset-bottom))] pt-4 px-5 flex flex-col items-center gap-3 text-white">
            <button
              type="button"
              disabled={!liveEligibility.eligible}
              onClick={handleGoLive}
              title={!liveEligibility.eligible ? liveEligibility.reason : undefined}
              className="w-full min-h-[48px] py-3.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] text-white font-display font-extrabold text-sm shadow-xl hover:opacity-95 active:scale-[0.99] transition-transform cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {liveEligibility.eligible ? <Radio size={16} /> : <Lock size={16} />}
              <span>
                {!liveEligibility.eligible
                  ? `Requires 1,000+ Followers (${(preferences.myFollowersCount ?? 4200).toLocaleString()} / 1,000)`
                  : startWithPk
                    ? t.goLiveLaunchPk
                    : t.goLiveLaunch}
              </span>
            </button>

            <div className="flex items-center gap-8 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setLiveModeTab('template');
                  setActiveToolDrawer('none');
                }}
                className={`min-h-[32px] pb-1 border-b-2 transition-colors cursor-pointer ${
                  liveModeTab === 'template'
                    ? 'border-[#25F4EE] text-white'
                    : 'border-transparent text-white/60 hover:text-white'
                }`}
              >
                {t.createTemplateBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLiveModeTab('live');
                  setActiveToolDrawer('none');
                }}
                className={`min-h-[32px] pb-1 border-b-2 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  liveModeTab === 'live'
                    ? 'border-[#F23868] text-white'
                    : 'border-transparent text-white/60 hover:text-white'
                }`}
              >
                <Radio size={12} className="text-[#F23868]" /> {t.live}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Companion Checklist Card */}
        <div className="hidden lg:flex flex-col w-80 rounded-3xl lg-dark lg-primary bg-[#14141C]/88 border border-white/15 p-5 text-white space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold">{t.goLiveTitle}</h2>
            <p className="text-xs text-white/65 mt-1">
              {t.goLiveDesktopDesc}
            </p>
          </div>

          <LiveEligibilityNotice
            followersCount={preferences.myFollowersCount ?? 4200}
            accountStatus={preferences.accountStatus}
          />

          {/* Host Readiness Checklist */}
          <div className="p-3 rounded-2xl bg-black/40 border border-white/10 space-y-2">
            <div className="text-[11px] font-bold text-[#25F4EE]">{t.liveReadinessTitle}</div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {[
                { label: t.onboardingStepPerms, ok: camActive },
                { label: t.liveBtnMic, ok: hasAudioTrack && !micMuted },
                { label: t.goLiveStreamTitle, ok: title.trim().length > 2 },
                { label: t.liveCoverPickerLabel, ok: Boolean(coverUrl) },
              ].map((chk) => (
                <div key={chk.label} className="flex items-center gap-1.5 text-white/80">
                  <CheckCircle2
                    size={12}
                    className={chk.ok ? 'text-[#22C55E] shrink-0' : 'text-white/30 shrink-0'}
                  />
                  <span className="truncate">{chk.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-white/10">
              <span className="text-white/60">{t.goLiveTemplate}</span>
              <span className="font-semibold" style={{ color: activeTemplate.accentColor }}>
                {activeTemplate.name}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/10">
              <span className="text-white/60">{t.liveQualityLabel}</span>
              <span className="font-semibold font-mono-num">{streamQuality}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/10">
              <span className="text-white/60">{t.liveAudienceLabel}</span>
              <span className="font-semibold">{streamAudience}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/10">
              <span className="text-white/60">{t.liveGoal}</span>
              <span className="font-mono-num font-bold text-[#FFD166]">
                {giftGoal.toLocaleString()} {t.coins}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/10">
              <span className="text-white/60">{t.goLiveStageModeLabel}</span>
              <span className="font-semibold text-[#25F4EE]">
                {startWithPk
                  ? t.goLivePkArenaValue
                  : multiGuestEnabled
                    ? `${t.goLiveMultiGuest} (${preferredMultiGuestGrid})`
                    : t.goLiveSoloStudio}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (camActive ? stopPreviewMedia() : enableCameraAndMic())}
            className="w-full py-2.5 rounded-full bg-[#25F4EE]/15 border border-[#25F4EE]/40 text-[#25F4EE] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Camera size={13} />{' '}
            {camActive ? t.liveCamOn : t.permGrantBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              setLiveModeTab('template');
              setActiveToolDrawer('templates');
            }}
            className="w-full py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <LayoutTemplate size={14} className="text-[#25F4EE]" />{' '}
            {t.goLiveBrowseTemplates}
          </button>

          <button
            type="button"
            onClick={() => {
              stopPreviewMedia();
              setStudioWorkspaceActive(true);
            }}
            className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#B388FF]/25 to-[#F23868]/25 border border-[#B388FF]/50 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Film size={14} className="text-[#25F4EE]" /> Open Gaming &amp; OBS 3-Zone Studio
          </button>

        </div>
      </div>
    </div>
  );
};
