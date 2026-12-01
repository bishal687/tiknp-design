import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Flag,
  Flame,
  Gift,
  Heart,
  LayoutGrid,
  LayoutTemplate,
  Lock,
  Mic,
  MicOff,
  PhoneOff,
  Pin,
  Radio,
  Send,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Target,
  Trophy,
  UserPlus,
  Users,
  Vote,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { AppRoute, CreatorProfile, LiveSession, LiveTemplate } from '../types/tiknp';
import {
  DEMO_VIDEO_URL,
  formatCompactCount,
  getGenreCoverUrl,
  GIFT_CATALOG,
  LIVE_CATEGORIES,
  LIVE_TEMPLATES,
  MY_USER_ID,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import {
  DEFAULT_STAGE_RULES,
  getActivePkMultiplier,
  MAX_STAGE_SEATS,
} from '../engine/tiknpAlgorithms';
import {
  BackendHealthBadge,
  CreatorAvatar,
  getFilterCssClass,
  LivePulseBadge,
  TikNpEmptyState,
  TikNpVideoPlayer,
  VerifiedBadge,
} from '../components/CommonComponents';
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
  PkConfettiCanvas,
  PkLeaderboardCard,
  PkPostMortemCard,
  PkPowerSurgeMeter,
  PkReactionPanel,
  PkTutorialOverlay,
} from '../components/LivePkSuite';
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
    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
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
 * Split-Screen 50/50 PK Battle Arena Stage + Tug-of-War Scoreboard
 */
const LivePkSplitStage: React.FC<{
  session: LiveSession;
  isHost: boolean;
  filterPreset: string;
  onGiftSide: (side: 'host' | 'opponent') => void;
  onRematch?: () => void;
  onEndPk?: () => void;
}> = ({ session, isHost, filterPreset, onGiftSide, onRematch, onEndPk }) => {
  const { t } = useTikNpI18n();
  const pk = session.pkBattle;
  if (!pk || !pk.isActive) return null;

  const totalScore = pk.hostScore + pk.opponentScore;
  const hostPct =
    totalScore === 0
      ? 50
      : Math.max(12, Math.min(88, Math.round((pk.hostScore / totalScore) * 100)));
  const oppPct = 100 - hostPct;
  const surgeMultiplier = getActivePkMultiplier(session);
  const inSurgeWindow = surgeMultiplier > 1;
  const hostStreak = pk.hostWinStreak ?? 0;

  return (
    <div className="relative w-full h-full flex flex-col bg-[#08080D]">
      {/* Split Video Panels */}
      <div className="relative flex-1 grid grid-cols-2 overflow-hidden">
        {/* Team Host (Red) */}
        <div className="relative h-full overflow-hidden border-r border-white/15">
          <img
            src={getGenreCoverUrl(session.genreKey)}
            alt={session.hostName}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover opacity-90 ${getFilterCssClass(filterPreset)}`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/80" />
          <div className="absolute inset-0 shadow-[inset_0_0_30px_rgba(242,56,104,0.35)] pointer-events-none" />

          {/* Host Battle Tag */}
          <div className="absolute top-[168px] left-2.5 right-2 flex items-center justify-between gap-1">
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#F23868]/85 text-white text-[10px] font-extrabold shadow min-w-0">
              <CreatorAvatar displayName={session.hostName} size={18} />
              <span className="truncate">@{session.hostUsername}</span>
            </div>
          </div>

          {/* Center-bottom quick Support button */}
          <div className="absolute bottom-40 left-2.5 right-2.5 flex justify-center z-20">
            <button
              type="button"
              onClick={() => onGiftSide('host')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F23868]/95 hover:bg-[#F23868] text-white text-[11px] font-extrabold btn-3d cursor-pointer"
            >
              <Gift size={12} /> {t.liveBoostRed}{' '}
              {inSurgeWindow ? `(${surgeMultiplier}×)` : ''}
            </button>
          </div>
        </div>

        {/* Team Opponent (Cyan) */}
        <div className="relative h-full overflow-hidden">
          <img
            src={getGenreCoverUrl(pk.opponentGenreKey)}
            alt={pk.opponentName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/80" />
          <div className="absolute inset-0 shadow-[inset_0_0_30px_rgba(37,244,238,0.28)] pointer-events-none" />

          <div className="absolute top-[168px] left-2 right-2.5 flex items-center justify-end gap-1">
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#25F4EE]/90 text-[#0A0A0F] text-[10px] font-extrabold shadow min-w-0">
              <CreatorAvatar displayName={pk.opponentName} size={18} />
              <span className="truncate">@{pk.opponentUsername}</span>
            </div>
          </div>

          <div className="absolute bottom-40 left-2.5 right-2.5 flex justify-center z-20">
            <button
              type="button"
              onClick={() => onGiftSide('opponent')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#25F4EE]/95 hover:bg-[#25F4EE] text-[#0A0A0F] text-[11px] font-extrabold btn-3d cursor-pointer"
            >
              <Zap size={12} /> {t.liveBoostCyan}{' '}
              {inSurgeWindow ? `(${surgeMultiplier}×)` : ''}
            </button>
          </div>
        </div>

        {/* Center 3D VS Emblem & Countdown */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-1.5 pointer-events-none">
          <div
            className={`w-12 h-12 rounded-full bg-gradient-to-br from-[#F23868] via-[#FFD166] to-[#25F4EE] p-0.5 shadow-2xl float-3d ${
              inSurgeWindow ? 'pk-surge-glow' : ''
            }`}
          >
            <div className="w-full h-full rounded-full bg-[#0A0A0F] flex items-center justify-center font-display font-black text-xs text-white tracking-tight">
              {inSurgeWindow ? `${surgeMultiplier}×` : 'VS'}
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full font-mono-num text-[11px] font-extrabold border shadow ${
              pk.status === 'ended'
                ? 'bg-[#FFD166] text-[#0A0A0F] border-white/40'
                : inSurgeWindow
                  ? 'bg-[#EF4444] text-white border-[#FFD166]/60 animate-pulse'
                  : 'bg-black/75 text-white border-white/20'
            }`}
          >
            {pk.status === 'ended' ? t.liveTimeUp : formatMmSs(pk.remainingSec)}
          </span>
        </div>

        {/* Top PK Score Tug-of-War Bar */}
        <div className="absolute top-[118px] inset-x-3 z-20 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-extrabold text-white drop-shadow gap-1">
            <span className="px-2 py-0.5 rounded-full bg-[#F23868] font-mono-num tilt-badge-3d">
              {pk.hostScore.toLocaleString()} {t.livePts}
            </span>
            <div className="flex items-center gap-1">
              <span className="px-2 py-0.5 rounded-full bg-black/75 border border-white/15 text-[#FFD166] text-[10px]">
                {t.liveRound} {pk.roundNumber}
              </span>
              {hostStreak > 0 && (
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#FF7B54]/90 text-white text-[10px]">
                  <Flame size={10} /> {hostStreak}
                </span>
              )}
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#25F4EE] text-[#0A0A0F] font-mono-num tilt-badge-3d">
              {pk.opponentScore.toLocaleString()} {t.livePts}
            </span>
          </div>
          <div
            className={`h-2.5 w-full rounded-full overflow-hidden flex border border-white/25 bg-black/60 shadow-lg ${
              inSurgeWindow ? 'pk-surge-glow' : ''
            }`}
          >
            <div
              className="h-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] transition-all duration-300"
              style={{ width: `${hostPct}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-[#38BDF8] to-[#25F4EE] transition-all duration-300"
              style={{ width: `${oppPct}%` }}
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

        {/* Result Banner when Match Ends */}
        {pk.status === 'ended' && (
          <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 z-30 rounded-2xl bg-[#111119]/95 glass-3d gift-pop-3d border border-[#FFD166]/60 p-4 text-center text-white space-y-2.5 shadow-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD166]/20 text-[#FFD166] text-xs font-extrabold">
              <Trophy size={14} />
              {pk.winnerSide === 'draw'
                ? t.livePkDrawBanner
                : pk.winnerSide === 'host'
                  ? formatT(t.livePkWinnerBanner, { username: session.hostUsername })
                  : formatT(t.livePkWinnerBanner, { username: pk.opponentUsername })}
            </div>
            <div className="text-xs text-white/80 font-mono-num">
              {pk.hostScore.toLocaleString()} vs {pk.opponentScore.toLocaleString()} {t.coins}
            </div>
            {isHost && (
              <div className="flex items-center justify-center gap-2 pt-1">
                {onRematch && (
                  <button
                    type="button"
                    onClick={onRematch}
                    className="px-3.5 py-1.5 rounded-full bg-[#F23868] text-white text-xs font-bold cursor-pointer"
                  >
                    {t.liveRematch} ⚡
                  </button>
                )}
                {onEndPk && (
                  <button
                    type="button"
                    onClick={onEndPk}
                    className="px-3.5 py-1.5 rounded-full bg-white/15 text-white text-xs font-bold cursor-pointer"
                  >
                    {t.liveClosePk}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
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
    <div className="p-2.5 rounded-2xl bg-black/65 backdrop-blur-md border border-[#25F4EE]/40 text-white space-y-1.5 shadow-xl">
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
              <div className="relative z-10 flex items-center justify-between gap-1">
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

  if (!open || !session) return null;

  const isHost = session.hostId === MY_USER_ID;
  const maxSeats = Math.min(
    MAX_STAGE_SEATS,
    Math.max(1, session.maxParticipants || MAX_STAGE_SEATS)
  );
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
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[86vh] flex flex-col rounded-3xl bg-[var(--bg-secondary)] glass-3d gift-pop-3d border border-[var(--border-color)] overflow-hidden"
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
          {/* Interactive 16-Seat Visual Matrix */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[var(--text-secondary)]">
              <span>{formatT(t.liveStageGridHeading, { max: maxSeats })}</span>
              <span className="font-mono-num text-[#25F4EE]">
                {maxSeats - session.participants.length} {t.liveStageOpenSeats}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: maxSeats }, (_, seatIdx) => {
                const occupant = session.participants.find((p) => p.seatIndex === seatIdx);
                return (
                  <div
                    key={seatIdx}
                    className={`p-2 rounded-xl border text-center flex flex-col items-center justify-center gap-1 min-h-[70px] ${
                      occupant
                        ? occupant.role === 'HOST'
                          ? 'border-[#F23868]/60 bg-[#F23868]/10'
                          : 'border-[#25F4EE]/45 bg-[#25F4EE]/10'
                        : 'border-dashed border-[var(--border-color)] bg-[var(--bg-primary)]/60 opacity-75'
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
                      </>
                    ) : (
                      <>
                        <span className="text-[10px] font-mono-num font-bold text-[var(--text-secondary)]">
                          {formatT(t.liveStageSeatLabel, { num: seatIdx + 1 })}
                        </span>
                        <span className="text-[9px] text-[var(--text-secondary)]">
                          {t.liveStageSeatOpen}
                        </span>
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
    sendLiveChat,
    toggleFollow,
    joinLiveStageAsGuest,
    leaveLiveStage,
    voteLivePoll,
    sendGift,
  } = useTikNp();

  const [selectedCategory, setSelectedCategory] = useState<string>('For You');
  const [isMuted, setIsMuted] = useState(true);
  const [isLoadingStage, setIsLoadingStage] = useState(true);
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({});
  const [extraLikes, setExtraLikes] = useState<Record<string, number>>({});
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; rightOffset: number }[]>([]);
  const [giftTarget, setGiftTarget] = useState<{
    session: LiveSession;
    pkSide?: 'host' | 'opponent';
  } | null>(null);
  const [supportersSessionId, setSupportersSessionId] = useState<string | null>(null);
  const [stageSessionId, setStageSessionId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);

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
    const id = Date.now() + Math.random();
    const rightOffset = 14 + Math.round(Math.random() * 26);
    setFloatingHearts((prev) => [...prev.slice(-8), { id, rightOffset }]);
    window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
    }, 820);
  };

  const activeStageSession =
    liveStreams.find((s) => s.id === stageSessionId) ?? null;

  return (
    <div className="relative w-full h-full bg-black flex justify-center overflow-hidden">
      <div className="relative w-full max-w-[460px] h-full bg-black md:my-2 md:h-[calc(100%-16px)] md:rounded-3xl md:border md:border-[var(--border-color)] overflow-hidden shadow-2xl">
        {/* Top Overlay Header */}
        <div className="absolute top-0 inset-x-0 z-30 px-3 pt-3 pb-1.5 space-y-2 pointer-events-none">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'Home' })}
              className="pointer-events-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white text-xs font-bold hover:bg-black/75 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft size={13} /> {t.liveFeedShortBtn}
            </button>

            <div className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F23868]/90 text-white text-xs font-extrabold shadow whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-live-dot" />
              <span>
                {formatT(t.liveFeedTitleCount, { count: liveStreams.length })}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'LiveDiscovery' })}
                title={t.liveFeedBrowseAllTitle}
                aria-label={t.liveFeedBrowseAll}
                className="w-8 h-8 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'GoLivePreview' })}
                title={t.liveGoLive}
                aria-label={t.liveGoLive}
                className="w-8 h-8 rounded-full bg-gradient-to-br from-[#F23868] to-[#9B5DE5] text-white flex items-center justify-center shadow cursor-pointer"
              >
                <Radio size={14} />
              </button>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {['For You', 'Music', 'Travel', 'Gaming', 'Technology', 'Food', 'Comedy'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setActiveIndex(0);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 backdrop-blur-md transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-black'
                    : 'bg-black/50 border border-white/15 text-white/85 hover:text-white'
                }`}
              >
                {cat === 'For You' ? t.liveFeedAll : translateLiveCategory(cat, t)}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Up/Down Prev/Next Controls */}
        {liveStreams.length > 1 && (
          <div className="hidden md:flex flex-col gap-2 absolute right-3 top-1/2 -translate-y-1/2 z-30">
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label={t.liveFeedPrevAria}
              className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/85 cursor-pointer"
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex >= liveStreams.length - 1}
              aria-label={t.liveFeedNextAria}
              className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/85 cursor-pointer"
            >
              <ChevronDown size={16} />
            </button>
          </div>
        )}

        {/* Snap Vertical LIVE Streams */}
        {isLoadingStage ? (
          <LiveSkeletonStage />
        ) : liveStreams.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center p-6 bg-[var(--bg-primary)]">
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
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
          >
            {liveStreams.map((session, idx) => {
              const creator = creatorsById[session.hostId];
              const isMe = session.hostId === MY_USER_ID;
              const isFollowing = creator?.isFollowing ?? false;
              const isOnStage = session.participants.some((p) => p.userId === MY_USER_ID);
              const chatMessages = getLiveChat(session.id).slice(-4);
              const goalPct = Math.min(
                100,
                Math.round((session.giftGoalCurrent / Math.max(1, session.giftGoalTarget)) * 100)
              );
              const draftText = chatDrafts[session.id] ?? '';
              const hasPk = Boolean(session.pkBattle?.isActive);

              return (
                <div
                  key={session.id}
                  className="relative w-full h-full snap-start shrink-0 overflow-hidden"
                >
                  {/* Video or Split-Screen PK Battle Stage */}
                  {hasPk ? (
                    <LivePkSplitStage
                      session={session}
                      isHost={isMe}
                      filterPreset={session.filterPreset ?? 'Original'}
                      onGiftSide={(side) => setGiftTarget({ session, pkSide: side })}
                    />
                  ) : (
                    <>
                      <TikNpVideoPlayer
                        videoUri={DEMO_VIDEO_URL}
                        genreKey={session.genreKey}
                        filterPreset={session.filterPreset}
                        isActive={idx === activeIndex}
                        isMuted={isMuted}
                        onToggleMute={() => setIsMuted((m) => !m)}
                        onDoubleTapLike={() => triggerHeartReaction(session.id)}
                      />
                      <LiveTemplateOverlay templateId={session.templateId} />
                    </>
                  )}

                  {/* Viewer LIVE Header Strip */}
                  <div className="absolute top-[74px] inset-x-3 z-30 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 min-w-0">
                        <CreatorAvatar
                          displayName={session.hostName}
                          size={30}
                          isLive
                          onClick={() =>
                            isMe
                              ? onNavigate({ name: 'Profile' })
                              : onNavigate({ name: 'UserProfile', creatorId: session.hostId })
                          }
                        />
                        <div className="min-w-0 text-white">
                          <div className="flex items-center gap-1 text-xs font-bold truncate">
                            <span className="truncate max-w-[88px]">{session.hostName}</span>
                            {session.hostVerified && <VerifiedBadge size={11} />}
                          </div>
                          <div className="text-[10px] text-white/70 font-mono-num">
                            {formatCompactCount(session.viewerCount + (extraLikes[session.id] ?? 0))}{' '}
                            {t.liveViewers}
                          </div>
                        </div>
                        {!isMe && creator && (
                          <button
                            type="button"
                            onClick={() => toggleFollow(creator.id)}
                            className={`ml-0.5 px-2 py-1 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                              isFollowing
                                ? 'bg-white/15 text-white'
                                : 'bg-[#F23868] text-white'
                            }`}
                          >
                            {isFollowing ? t.following : `+ ${t.follow}`}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ name: 'LiveRoom', sessionId: session.id })
                          }
                          title={t.liveFeedOpenRoomTitle}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white text-[10px] font-bold cursor-pointer"
                        >
                          {t.liveFeedRoomBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSupportersSessionId(session.id)}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[#FFD166] text-[10px] font-bold cursor-pointer"
                        >
                          <Trophy size={11} /> {t.liveFeedTopBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setStageSessionId(session.id)}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[#25F4EE] text-[10px] font-bold cursor-pointer"
                        >
                          <Users size={11} /> {session.participants.length}/{session.maxParticipants}
                        </button>
                      </div>
                    </div>

                    {/* Gift Goal & Stream Title Bar (hidden during PK bar overlap, replaced cleanly below PK bar) */}
                    {!hasPk && (
                      <div className="px-3 py-1.5 rounded-2xl bg-black/50 backdrop-blur-md border border-white/15 text-white space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold truncate">{session.title}</span>
                          <span className="font-mono-num font-bold text-[#FFD166] shrink-0">
                            {session.giftGoalCurrent.toLocaleString()}/{session.giftGoalTarget.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#FFD166] to-[#F23868] transition-all"
                            style={{ width: `${goalPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Pinned Studio Notice or Live Poll */}
                    {!hasPk && session.pinnedNotice && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[10px] text-white/90 max-w-full truncate">
                        <Pin size={10} className="text-[#FFD166] shrink-0" />
                        <span className="truncate">{session.pinnedNotice}</span>
                      </div>
                    )}

                    {session.activePoll && (
                      <LivePollWidget
                        session={session}
                        isHost={isMe}
                        onVote={(optIdx) => voteLivePoll(session.id, optIdx)}
                      />
                    )}
                  </div>

                  {/* Floating Hearts Burst */}
                  {idx === activeIndex &&
                    floatingHearts.map((heart) => (
                      <div
                        key={heart.id}
                        className="absolute bottom-24 z-30 pointer-events-none animate-heart-burst text-[#F23868]"
                        style={{ right: heart.rightOffset }}
                      >
                        <Heart size={28} fill="#F23868" />
                      </div>
                    ))}

                  {/* Bottom Viewer Overlay: Floating LIVE Chat + Interactive Dock */}
                  <div className="absolute bottom-4 inset-x-3 z-30 space-y-2">
                    <div className="max-w-[82%] space-y-1 pointer-events-none">
                      {chatMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`inline-block px-3 py-1 rounded-2xl text-xs backdrop-blur-md ${
                            msg.isGift
                              ? 'bg-gradient-to-r from-[#FFD166]/35 to-[#F23868]/40 border border-[#FFD166]/50 text-white'
                              : 'bg-black/45 border border-white/10 text-white/95'
                          }`}
                        >
                          <span className="font-bold text-[#25F4EE] mr-1.5">
                            @{msg.senderName}
                          </span>
                          {msg.giftEmoji && <span className="mr-1">{msg.giftEmoji}</span>}
                          <span>{msg.message}</span>
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!draftText.trim()) return;
                        sendLiveChat(session.id, draftText);
                        setChatDrafts((prev) => ({ ...prev, [session.id]: '' }));
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={draftText}
                        onChange={(e) =>
                          setChatDrafts((prev) => ({ ...prev, [session.id]: e.target.value }))
                        }
                        placeholder={formatT(t.liveFeedCommentAs, {
                          username: preferences.myUsername,
                        })}
                        className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-xs text-white placeholder:text-white/65 focus:outline-none focus:border-[#25F4EE]"
                      />
                      {draftText.trim() && (
                        <button
                          type="submit"
                          aria-label={t.send}
                          className="w-9 h-9 rounded-full bg-[#F23868] text-white flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Send size={14} />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          isOnStage ? leaveLiveStage(session.id) : joinLiveStageAsGuest(session.id)
                        }
                        className={`px-2.5 h-9 rounded-full backdrop-blur-md border text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap ${
                          isOnStage
                            ? 'bg-[#EF4444]/30 border-[#EF4444]/60 text-white'
                            : 'bg-black/55 border-white/20 text-[#25F4EE]'
                        }`}
                      >
                        {isOnStage ? t.liveFeedOnStageBtn : t.liveFeedJoinStageBtn}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          sendGift({
                            gift: GIFT_CATALOG[0],
                            recipientName: session.hostName,
                            recipientUsername: session.hostUsername,
                            liveSessionId: session.id,
                            quantity: 1,
                          })
                        }
                        title={t.liveQuickChiyaTitle}
                        className="w-8 h-9 rounded-full bg-black/55 backdrop-blur-md border border-[#FFD166]/40 text-sm flex items-center justify-center shrink-0 hover:scale-105 transition-transform cursor-pointer"
                      >
                        ☕
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          sendGift({
                            gift: GIFT_CATALOG[2],
                            recipientName: session.hostName,
                            recipientUsername: session.hostUsername,
                            liveSessionId: session.id,
                            quantity: 1,
                          })
                        }
                        title={t.liveQuickRoseTitle}
                        className="w-8 h-9 rounded-full bg-black/55 backdrop-blur-md border border-[#F23868]/50 text-sm flex items-center justify-center shrink-0 hover:scale-105 transition-transform cursor-pointer"
                      >
                        🌹
                      </button>

                      <button
                        type="button"
                        onClick={() => setGiftTarget({ session })}
                        aria-label={t.feedSendGift}
                        className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F23868] to-[#9B5DE5] border border-[#FFD166]/60 text-white flex items-center justify-center shrink-0 shadow-lg cursor-pointer"
                      >
                        <Gift size={16} className="text-[#FFD166]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerHeartReaction(session.id)}
                        aria-label={t.liveSendHeartAria}
                        className="w-9 h-9 rounded-full bg-[#F23868]/30 backdrop-blur-md border border-[#F23868]/60 text-[#F23868] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Heart size={16} fill="currentColor" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('button3d', preferences.hapticsEnabled);
                          setShareTarget({
                            kind: 'live',
                            id: session.id,
                            title: session.title,
                            subtitle: `Watch @${session.hostUsername} LIVE on TikNP`,
                            shareUrl: `https://tiknp.app/live/${session.id}`,
                          });
                        }}
                        aria-label={t.liveShareStreamAria}
                        className="w-8 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Share2 size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setReportTarget(`LIVE stream @${session.hostUsername}`)}
                        aria-label={t.liveReportStreamAria}
                        className="w-8 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white/75 hover:text-[#EF4444] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Flag size={13} />
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      <StageRosterModal
        open={Boolean(activeStageSession)}
        session={activeStageSession}
        onClose={() => setStageSessionId(null)}
      />
      <SendCoinsBottomSheet
        open={Boolean(giftTarget)}
        recipientName={giftTarget?.session.hostName ?? ''}
        recipientUsername={giftTarget?.session.hostUsername ?? ''}
        liveSessionId={giftTarget?.session.id}
        defaultTier="live_premium"
        pkSide={giftTarget?.pkSide}
        pkOpponentName={
          giftTarget?.session.pkBattle?.isActive
            ? giftTarget.session.pkBattle.opponentName
            : undefined
        }
        pkOpponentUsername={
          giftTarget?.session.pkBattle?.isActive
            ? giftTarget.session.pkBattle.opponentUsername
            : undefined
        }
        onClose={() => setGiftTarget(null)}
        onNavigateWallet={() => onNavigate({ name: 'Wallet' })}
      />
      <SupportersBottomSheet
        open={Boolean(supportersSessionId)}
        sessionId={supportersSessionId ?? ''}
        onClose={() => setSupportersSessionId(null)}
      />
      <ReportBottomSheet
        open={Boolean(reportTarget)}
        targetLabel={reportTarget ?? ''}
        onClose={() => setReportTarget(null)}
      />
      <ShareSheetModal target={shareTarget} onClose={() => setShareTarget(null)} />
    </div>
  );
};

export const LiveDiscoveryScreen: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({
  onNavigate,
}) => {
  const { t } = useTikNpI18n();
  const { state, rankedLiveSessions, showMessage } = useTikNp();
  const [selectedCategory, setSelectedCategory] = useState('For You');
  const [reminders, setReminders] = useState<Record<string, boolean>>({});

  const activeRankedStreams = useMemo(
    () =>
      rankedLiveSessions.filter(
        ({ session }) => selectedCategory === 'For You' || session.category === selectedCategory
      ),
    [rankedLiveSessions, selectedCategory]
  );

  const scheduledStreams = useMemo(
    () => state.liveSessions.filter((s) => s.isScheduled),
    [state.liveSessions]
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 pb-24 md:pb-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            {t.liveDiscoveryTitle}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {t.liveHubSub}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'LiveFeed' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#25F4EE] card-3d whitespace-nowrap cursor-pointer"
          >
            <Eye size={14} className="text-[#25F4EE]" />{' '}
            {t.liveWatchAll}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'GoLivePreview' })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-xs font-bold btn-3d whitespace-nowrap cursor-pointer"
          >
            <Radio size={15} /> {t.liveGoLive}
          </button>
        </div>
      </div>

      {/* Hero Portal Card */}
      <div className="relative rounded-3xl overflow-hidden border border-[var(--border-color)] bg-black min-h-[190px] flex items-end p-6 card-3d">
        <img
          src="/assets/images/img_live_portal.jpg"
          alt="TikNP LIVE Portal"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent" />
        <div className="relative z-10 max-w-lg space-y-2 text-white">
          <LivePulseBadge label={t.liveDiscoveryHeroBadge} />
          <h2 className="font-display text-xl sm:text-2xl font-extrabold">
            {t.liveHubHeroTitle}
          </h2>
          <p className="text-xs text-white/80">
            {t.liveHubHeroSub}
          </p>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {LIVE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[var(--accent)] text-white btn-3d'
                : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {translateLiveCategory(cat, t)}
          </button>
        ))}
      </div>

      {/* Active Streams */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
          {t.liveNow} ({activeRankedStreams.length})
        </h3>
        {activeRankedStreams.length === 0 ? (
          <TikNpEmptyState
            title={formatT(t.liveFeedEmptyCat, {
              category: translateLiveCategory(selectedCategory, t),
            })}
            subtitle={t.liveHubEmptySub}
            actionLabel={t.liveFeedShowAll}
            onAction={() => setSelectedCategory('For You')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 scene-3d">
            {activeRankedStreams.map(({ session, reasonTag }) => {
              const goalPct = Math.min(
                100,
                Math.round((session.giftGoalCurrent / Math.max(1, session.giftGoalTarget)) * 100)
              );
              const isPk = Boolean(session.pkBattle?.isActive);
              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => onNavigate({ name: 'LiveFeed', initialSessionId: session.id })}
                  className="rounded-3xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[var(--accent)] text-left card-3d cursor-pointer group"
                >
                  <div className="relative h-44 bg-black">
                    <img
                      src={getGenreCoverUrl(session.genreKey)}
                      alt={session.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/35" />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <LivePulseBadge label={t.live} />
                      {isPk && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#25F4EE] text-white text-[10px] font-extrabold">
                          <Swords size={10} /> PK
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[11px] font-semibold">
                        {translateLiveCategory(session.category, t)}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/60 text-white text-xs font-mono-num font-bold flex items-center gap-1">
                      <Eye size={12} /> {formatCompactCount(session.viewerCount)}
                    </div>
                    <div className="absolute bottom-3 inset-x-3 text-white space-y-1">
                      <div className="font-display font-bold text-sm line-clamp-1">
                        {session.title}
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#FFD166] to-[#F23868]"
                          style={{ width: `${goalPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CreatorAvatar displayName={session.hostName} size={36} isLive />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 text-sm font-bold text-[var(--text-primary)] truncate">
                          <span className="truncate">{session.hostName}</span>
                          {session.hostVerified && <VerifiedBadge size={13} />}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">
                          @{session.hostUsername} · {reasonTag}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono-num font-bold text-[#FFD166] shrink-0">
                      {session.participants.length}/{session.maxParticipants}{' '}
                      {t.liveOnStage}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Scheduled Streams */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Calendar size={16} className="text-[#25F4EE]" /> {t.liveScheduled}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scheduledStreams.map((s) => {
            const reminded = Boolean(reminders[s.id]);
            return (
              <div
                key={s.id}
                className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CreatorAvatar displayName={s.hostName} size={42} />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {s.title}
                    </div>
                    <div className="text-xs text-[#25F4EE] font-semibold mt-0.5">
                      {s.scheduledTimeLabel}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      @{s.hostUsername} • {translateLiveCategory(s.category, t)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReminders((prev) => ({ ...prev, [s.id]: !reminded }));
                    showMessage(
                      reminded
                        ? t.liveReminderRemoved
                        : formatT(t.liveReminderSetFor, { username: s.hostUsername })
                    );
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    reminded
                      ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                      : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)]'
                  }`}
                >
                  {reminded ? t.liveRemindedBtn : t.liveRemindMeBtn}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

/**
 * Upgraded LIVE Studio Room (matching the full-bleed dark Studio Canvas of CreateScreen,
 * with PK Battle, LIVE Templates, Polls, Soundboard SFX, Pinned Notices, Mic/Filters, & Multi-Guest Stage)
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
    joinLiveStageAsGuest,
    leaveLiveStage,
    endLiveBroadcast,
    updateLiveRoomSettings,
    startPkBattle,
    endPkBattle,
    launchLivePoll,
    voteLivePoll,
    closeLivePoll,
    triggerStudioSfx,
    toggleFollow,
    sendGift,
    showMessage,
  } = useTikNp();

  const session: LiveSession | undefined = state.liveSessions.find((s) => s.id === sessionId);

  const [chatText, setChatText] = useState('');
  const [isVideoMuted, setIsVideoMuted] = useState(true);
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; rightOffset: number }[]>([]);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReactionItem[]>([]);
  const [activeDrawer, setActiveDrawer] = useState<
    'none' | 'pk' | 'templates' | 'filters' | 'studio'
  >('none');
  const [pkDrawerTab, setPkDrawerTab] = useState<'opponents' | 'history'>('opponents');

  const [giftTargetSide, setGiftTargetSide] = useState<'host' | 'opponent' | null>(null);
  const [showSupporters, setShowSupporters] = useState(false);
  const [showStageDialog, setShowStageDialog] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showRecapModal, setShowRecapModal] = useState(false);
  const [postMortemDismissed, setPostMortemDismissed] = useState(false);
  const [pendingInviteChallenger, setPendingInviteChallenger] = useState<CreatorProfile | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);
  const [leadChangedPulse, setLeadChangedPulse] = useState(false);

  // Studio control form states
  const [titleDraft, setTitleDraft] = useState(session?.title ?? '');
  const [pinDraft, setPinDraft] = useState(session?.pinnedNotice ?? '');
  const [goalDraft, setGoalDraft] = useState(session?.giftGoalTarget ?? 2500);
  const [pkDuration, setPkDuration] = useState<60 | 180 | 300>(180);
  const [pollQuestion, setPollQuestion] = useState(t.liveRoomDefaultPollQ);
  const [pollOptA, setPollOptA] = useState(t.liveRoomDefaultPollA);
  const [pollOptB, setPollOptB] = useState(t.liveRoomDefaultPollB);

  const { isPowerSaving } = usePowerEfficiency(
    preferences.powerEfficiencyAuto,
    preferences.powerEfficiencyForced
  );
  const { fps, qualityTier, confettiParticleLimit, glowIntensityClass } = useFpsPerformance(
    Boolean(session),
    isPowerSaving
  );

  const prevLeaderRef = useRef<'host' | 'opponent' | 'tie' | null>(null);
  const prevSurgeRef = useRef<boolean>(false);
  const prevPkStatusRef = useRef<'active' | 'ended' | null>(null);

  useEffect(() => {
    if (!session) return;
    setTitleDraft(session.title);
    setPinDraft(session.pinnedNotice ?? '');
    setGoalDraft(session.giftGoalTarget);
  }, [session?.id]);

  // Watch PK lead changes, 2x surge entry, and PK completion for spatial SFX + haptics
  useEffect(() => {
    const pk = session?.pkBattle;
    if (!session || !pk || !pk.isActive) {
      prevLeaderRef.current = null;
      prevSurgeRef.current = false;
      prevPkStatusRef.current = null;
      return;
    }

    const currentLeader: 'host' | 'opponent' | 'tie' =
      pk.hostScore > pk.opponentScore
        ? 'host'
        : pk.opponentScore > pk.hostScore
          ? 'opponent'
          : 'tie';

    if (
      prevLeaderRef.current &&
      currentLeader !== 'tie' &&
      prevLeaderRef.current !== 'tie' &&
      prevLeaderRef.current !== currentLeader
    ) {
      setLeadChangedPulse(true);
      playPkSpatialSfx('lead_change', preferences.soundEffectsEnabled);
      triggerHaptic('surge', preferences.hapticsEnabled);
      window.setTimeout(() => setLeadChangedPulse(false), 1500);
    }
    prevLeaderRef.current = currentLeader;

    const inSurgeNow = getActivePkMultiplier(session) > 1;
    if (inSurgeNow && !prevSurgeRef.current) {
      playPkSpatialSfx('surge', preferences.soundEffectsEnabled);
      triggerHaptic('surge', preferences.hapticsEnabled);
    }
    prevSurgeRef.current = inSurgeNow;

    if (pk.status === 'ended' && prevPkStatusRef.current !== 'ended') {
      setPostMortemDismissed(false);
      playPkSpatialSfx('victory', preferences.soundEffectsEnabled);
      triggerHaptic('victory', preferences.hapticsEnabled);
    }
    prevPkStatusRef.current = pk.status;
  }, [
    session,
    preferences.soundEffectsEnabled,
    preferences.hapticsEnabled,
  ]);

  if (!session) {
    return (
      <div className="h-full w-full bg-black flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <TikNpEmptyState
            title={t.liveRoomEndedTitle}
            subtitle={t.liveRoomEndedSub}
            actionLabel={t.liveRoomBackFeed}
            onAction={() => onNavigate({ name: 'LiveFeed' })}
          />
        </div>
      </div>
    );
  }

  const isHost = session.hostId === MY_USER_ID;
  const isOnStage = session.participants.some((p) => p.userId === MY_USER_ID);
  const chatMessages = getLiveChat(session.id);
  const supporters = getSupporters(session.id);
  const recentFloatingChat = chatMessages.slice(-4);
  const goalPct = Math.min(
    100,
    Math.round((session.giftGoalCurrent / Math.max(1, session.giftGoalTarget)) * 100)
  );
  const activeFilter = session.filterPreset ?? 'Original';
  const hasPk = Boolean(session.pkBattle?.isActive);
  const inSurge = hasPk && getActivePkMultiplier(session) > 1;
  const activeTemplate = LIVE_TEMPLATES.find((tpl) => tpl.id === session.templateId);
  const pkOpponents = state.creators.filter(
    (c) => !c.isBlocked && c.id !== session.hostId
  );

  const triggerHeartBurst = () => {
    triggerHaptic('tap', preferences.hapticsEnabled);
    const id = Date.now() + Math.random();
    const rightOffset = 16 + Math.round(Math.random() * 24);
    setFloatingHearts((prev) => [...prev.slice(-8), { id, rightOffset }]);
    window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
    }, 820);
  };

  const handleSendPkReaction = (emoji: string) => {
    triggerHaptic('tap', preferences.hapticsEnabled);
    playPkSpatialSfx('reaction', preferences.soundEffectsEnabled, Math.random() * 1.4 - 0.7);
    const id = Date.now() + Math.random();
    const leftPct = 15 + Math.round(Math.random() * 70);
    const tiltDeg = Math.round(Math.random() * 24 - 12);
    setFloatingReactions((prev) => [...prev.slice(-14), { id, emoji, leftPct, tiltDeg }]);
    window.setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
    }, 1500);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendLiveChat(session.id, chatText);
    setChatText('');
  };

  const handleRematch = () => {
    const opponent =
      state.creators.find((c) => c.id === session.pkBattle?.opponentId) ?? pkOpponents[0];
    if (opponent) {
      setPostMortemDismissed(true);
      startPkBattle(session.id, opponent, pkDuration);
    }
  };

  return (
    <div className="h-full w-full bg-black flex flex-col items-center justify-center overflow-hidden">
      <div className="w-full h-full max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-center lg:gap-6 lg:px-6">
        {/* Full-Bleed Dark Studio Room Stage (matches Camera Screen Studio styling) */}
        <div className="relative w-full max-w-[440px] h-full lg:h-[calc(100%-24px)] bg-[#0A0A0F] lg:rounded-3xl lg:border lg:border-white/15 overflow-hidden shadow-2xl">
          {/* Live Stage Video / Split PK Battle */}
          {hasPk ? (
            <LivePkSplitStage
              session={session}
              isHost={isHost}
              filterPreset={activeFilter}
              onGiftSide={(side) => setGiftTargetSide(side)}
              onRematch={handleRematch}
              onEndPk={() => endPkBattle(session.id)}
            />
          ) : (
            <>
              <TikNpVideoPlayer
                videoUri={DEMO_VIDEO_URL}
                genreKey={session.genreKey}
                filterPreset={activeFilter}
                isActive
                isMuted={isVideoMuted}
                onToggleMute={() => setIsVideoMuted((m) => !m)}
                onDoubleTapLike={triggerHeartBurst}
              />
              <LiveTemplateOverlay templateId={session.templateId} hideBadge />
            </>
          )}

          {/* Scrims */}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/65 via-transparent to-black/85" />

          {/* Top Studio Header */}
          <div className="absolute top-0 inset-x-0 z-30 px-3 pt-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onBack}
                  aria-label={t.back}
                  className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center shrink-0 hover:bg-black/75 cursor-pointer"
                >
                  <ArrowLeft size={16} />
                </button>
                <div className="inline-flex items-center gap-2 pl-1 pr-2 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 min-w-0">
                  <CreatorAvatar displayName={session.hostName} size={28} isLive />
                  <div className="min-w-0 text-white">
                    <div className="flex items-center gap-1 text-xs font-bold truncate">
                      <span className="truncate max-w-[84px]">{session.hostName}</span>
                      {session.hostVerified && <VerifiedBadge size={11} />}
                    </div>
                    <div className="text-[10px] text-white/70 font-mono-num flex items-center gap-1.5">
                      <span>{formatCompactCount(session.viewerCount)}</span>
                      {session.hostMicMuted && (
                        <span className="text-[#EF4444] font-bold">
                          • {t.liveBadgeMuted}
                        </span>
                      )}
                      {session.slowChatMode && (
                        <span className="text-[#25F4EE] font-bold">
                          • {t.liveBadgeSlow}
                        </span>
                      )}
                    </div>
                  </div>
                  {!isHost && (() => {
                    const hostCreator = state.creators.find((c) => c.id === session.hostId);
                    if (!hostCreator) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => toggleFollow(hostCreator.id)}
                        className={`ml-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                          hostCreator.isFollowing
                            ? 'bg-white/15 text-white'
                            : 'bg-[#F23868] text-white'
                        }`}
                      >
                        {hostCreator.isFollowing ? t.following : t.follow}
                      </button>
                    );
                  })()}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSupporters(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[#FFD166] text-[11px] font-bold cursor-pointer"
                >
                  <Trophy size={12} /> {t.liveFeedTopBtn}
                </button>
                {isHost ? (
                  <button
                    type="button"
                    onClick={() => {
                      endLiveBroadcast(session.id);
                      onNavigate({ name: 'LiveDiscovery' });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EF4444] text-white text-[11px] font-bold cursor-pointer"
                  >
                    <PhoneOff size={12} /> {t.liveEndStream}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowReport(true)}
                    aria-label={t.liveRoomReportAria}
                    className="w-8 h-8 rounded-full bg-black/55 border border-white/15 text-white/80 flex items-center justify-center cursor-pointer"
                  >
                    <Flag size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Top PK Battle 3D Banner & Power Surge Bar OR Standard Gift Goal */}
            {hasPk && session.pkBattle ? (
              <div className="space-y-1.5">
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
                  leadChangedPulse={leadChangedPulse}
                  glowIntensityClass={glowIntensityClass}
                />
              </div>
            ) : (
              <div className="px-3 py-2 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 text-white space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold truncate">{session.title}</span>
                  <span className="font-mono-num font-bold text-[#FFD166] shrink-0">
                    {session.giftGoalCurrent.toLocaleString()} / {session.giftGoalTarget.toLocaleString()}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FFD166] to-[#F23868] transition-all"
                    style={{ width: `${goalPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Pinned Notice / Active Poll / Multi-Guest Seats */}
            <div className="space-y-1.5 pr-12">
              {!hasPk && session.pinnedNotice && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] text-white/95 max-w-full">
                  <Pin size={10} className="text-[#FFD166] shrink-0" />
                  <span className="truncate">{session.pinnedNotice}</span>
                </div>
              )}

              {session.activePoll && (
                <LivePollWidget
                  session={session}
                  isHost={isHost}
                  onVote={(optIdx) => voteLivePoll(session.id, optIdx)}
                  onClosePoll={isHost ? () => closeLivePoll(session.id) : undefined}
                />
              )}

              {session.participants.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {session.participants.map((p) => (
                    <div
                      key={p.userId}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/60 border border-white/20 text-[10px] text-white shrink-0"
                    >
                      <CreatorAvatar displayName={p.displayName} size={18} />
                      <span className="font-semibold">@{p.username}</span>
                      {p.micMuted && <MicOff size={10} className="text-[#EF4444]" />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Vertical Studio Tool Rail (matching CreateScreen Camera Rail — NO Camera button!) */}
          <div className="absolute right-3 top-24 z-30 flex flex-col items-center gap-3 text-white">
            {isHost && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveDrawer(activeDrawer === 'pk' ? 'none' : 'pk')}
                  className="flex flex-col items-center gap-0.5 cursor-pointer group"
                >
                  <span
                    className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center border ${
                      hasPk
                        ? 'bg-[#F23868]/80 border-white/40 text-white'
                        : 'bg-black/50 border-white/15 group-hover:bg-black/75'
                    }`}
                  >
                    <Swords size={17} />
                  </span>
                  <span className="text-[10px] font-semibold drop-shadow">
                    {hasPk ? t.liveBtnPkLive : 'PK'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setActiveDrawer(activeDrawer === 'templates' ? 'none' : 'templates')
                  }
                  className="flex flex-col items-center gap-0.5 cursor-pointer group"
                >
                  <span className="w-10 h-10 rounded-full bg-black/50 border border-white/15 backdrop-blur-md flex items-center justify-center group-hover:bg-black/75">
                    <LayoutTemplate
                      size={17}
                      className={activeTemplate ? 'text-[#25F4EE]' : ''}
                    />
                  </span>
                  <span className="text-[10px] font-semibold drop-shadow">
                    {t.liveBtnTemplates}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setActiveDrawer(activeDrawer === 'filters' ? 'none' : 'filters')
                  }
                  className="flex flex-col items-center gap-0.5 cursor-pointer group"
                >
                  <span className="w-10 h-10 rounded-full bg-black/50 border border-white/15 backdrop-blur-md flex items-center justify-center group-hover:bg-black/75">
                    <Wand2
                      size={17}
                      className={activeFilter !== 'Original' ? 'text-[#FFD166]' : ''}
                    />
                  </span>
                  <span className="text-[10px] font-semibold drop-shadow">
                    {t.liveBtnEnhance}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowStageDialog(true)}
                  className="flex flex-col items-center gap-0.5 cursor-pointer group"
                >
                  <span className="w-10 h-10 rounded-full bg-black/50 border border-white/15 backdrop-blur-md flex items-center justify-center group-hover:bg-black/75">
                    <Users size={17} className="text-[#25F4EE]" />
                  </span>
                  <span className="text-[10px] font-semibold font-mono-num drop-shadow">
                    {session.participants.length}/{session.maxParticipants}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = !session.hostMicMuted;
                    updateLiveRoomSettings(session.id, { hostMicMuted: nextMuted });
                    showMessage(nextMuted ? t.liveRoomMicMuted : t.liveRoomMicLive);
                  }}
                  className="flex flex-col items-center gap-0.5 cursor-pointer group"
                >
                  <span className="w-10 h-10 rounded-full bg-black/50 border border-white/15 backdrop-blur-md flex items-center justify-center group-hover:bg-black/75">
                    {session.hostMicMuted ? (
                      <MicOff size={17} className="text-[#EF4444]" />
                    ) : (
                      <Mic size={17} />
                    )}
                  </span>
                  <span className="text-[10px] font-semibold drop-shadow">
                    {session.hostMicMuted ? t.liveBtnMuted : t.liveBtnMic}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setActiveDrawer(activeDrawer === 'studio' ? 'none' : 'studio')
                  }
                  className="flex flex-col items-center gap-0.5 cursor-pointer group"
                >
                  <span className="w-10 h-10 rounded-full bg-black/50 border border-white/15 backdrop-blur-md flex items-center justify-center group-hover:bg-black/75">
                    <SlidersHorizontal size={17} className="text-[#FFD166]" />
                  </span>
                  <span className="text-[10px] font-semibold drop-shadow">
                    {t.liveBtnStudio}
                  </span>
                </button>
              </>
            )}

            {!isHost && (
              <>
                <button
                  type="button"
                  onClick={() => setShowStageDialog(true)}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-full bg-black/50 border border-white/15 backdrop-blur-md flex items-center justify-center">
                    <Users size={17} className="text-[#25F4EE]" />
                  </span>
                  <span className="text-[10px] font-semibold font-mono-num">
                    {session.participants.length}/{session.maxParticipants}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setGiftTargetSide('host')}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FFD166] to-[#FF7B54] text-[#0A0A0F] flex items-center justify-center shadow">
                    <Gift size={17} />
                  </span>
                  <span className="text-[10px] font-semibold">{t.feedSendGift}</span>
                </button>
              </>
            )}
          </div>

          {/* Inline Studio Drawers (PK Battle, Templates, Filters, Studio Console) */}
          {activeDrawer !== 'none' && (
            <div className="absolute inset-x-3 bottom-24 z-40 rounded-2xl bg-[#12121A]/95 backdrop-blur-md border border-white/15 p-4 text-white space-y-3 shadow-2xl max-h-[58%] overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#25F4EE]">
                  {activeDrawer === 'pk' && t.liveRoomPkDrawerTitle}
                  {activeDrawer === 'templates' && t.liveRoomTemplatesDrawerTitle}
                  {activeDrawer === 'filters' && t.liveRoomFiltersDrawerTitle}
                  {activeDrawer === 'studio' && t.liveRoomStudioDrawerTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveDrawer('none')}
                  className="text-white/70 hover:text-white cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              {activeDrawer === 'pk' && (
                <div className="space-y-3">
                  {/* PK Drawer Sub-Tabs: Opponents vs Battle History */}
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/45 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setPkDrawerTab('opponents')}
                      className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        pkDrawerTab === 'opponents'
                          ? 'bg-[#F23868] text-white'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      {t.liveTabOpponents}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPkDrawerTab('history')}
                      className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        pkDrawerTab === 'history'
                          ? 'bg-[#25F4EE] text-[#090612]'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      {formatT(t.liveRoomHistoryCount, {
                        count: state.pkBattleHistory.length,
                      })}
                    </button>
                  </div>

                  {pkDrawerTab === 'history' ? (
                    <PkBattleHistoryTab history={state.pkBattleHistory} />
                  ) : hasPk && session.pkBattle ? (
                    <div className="space-y-2.5">
                      <div className="p-3 rounded-xl bg-black/50 border border-white/15 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold">
                            vs @{session.pkBattle.opponentUsername}
                          </div>
                          <div className="text-[11px] text-white/70 font-mono-num">
                            {session.pkBattle.hostScore} : {session.pkBattle.opponentScore}{' '}
                            {t.coins}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#F23868] text-white font-mono-num font-bold text-[11px]">
                          {formatMmSs(session.pkBattle.remainingSec)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleRematch}
                          className="py-2 rounded-full bg-[#F23868] text-white text-xs font-bold cursor-pointer"
                        >
                          {t.livePkRestartRound} ⚡
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            endPkBattle(session.id);
                            setActiveDrawer('none');
                          }}
                          className="py-2 rounded-full bg-white/15 text-white text-xs font-bold cursor-pointer"
                        >
                          {t.livePkEnd}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-white/70">
                          {t.livePkMatchTimer}
                        </span>
                        <div className="flex gap-1.5">
                          {([60, 180, 300] as const).map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => setPkDuration(sec)}
                              className={`px-2.5 py-1 rounded-full font-mono-num font-bold cursor-pointer ${
                                pkDuration === sec
                                  ? 'bg-[#F23868] text-white'
                                  : 'bg-white/10 text-white/75'
                              }`}
                            >
                              {formatT(t.liveRoomMinShort, { min: sec / 60 })}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-white/70 font-semibold">
                          <span>{t.livePkChallengeCreator}</span>
                          {pkOpponents[0] && (
                            <button
                              type="button"
                              onClick={() => {
                                setPendingInviteChallenger(pkOpponents[0]);
                                setActiveDrawer('none');
                              }}
                              className="text-[#25F4EE] underline cursor-pointer"
                            >
                              {t.livePkPreviewInvite}
                            </button>
                          )}
                        </div>
                        {pkOpponents.slice(0, 5).map((opp) => (
                          <div
                            key={opp.id}
                            className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/10"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <CreatorAvatar displayName={opp.displayName} size={28} isLive={opp.isLiveNow} />
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{opp.displayName}</div>
                                <div className="text-[10px] text-white/60 truncate">
                                  @{opp.username}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setPendingInviteChallenger(opp);
                                  setActiveDrawer('none');
                                }}
                                className="px-2 py-1 rounded-full bg-white/10 text-white text-[10px] font-bold cursor-pointer"
                              >
                                {t.liveRoomInviteBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  startPkBattle(session.id, opp, pkDuration);
                                  setActiveDrawer('none');
                                }}
                                className="px-3 py-1 rounded-full bg-gradient-to-r from-[#F23868] to-[#25F4EE] text-white text-[11px] font-extrabold cursor-pointer"
                              >
                                {t.livePkBattleBtn}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeDrawer === 'templates' && (
                <div className="grid grid-cols-2 gap-2">
                  {LIVE_TEMPLATES.map((tpl) => {
                    const selected = session.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          updateLiveRoomSettings(session.id, {
                            templateId: tpl.id,
                            filterPreset: tpl.filterPreset,
                            pinnedNotice: tpl.bannerText,
                          });
                          showMessage(formatT(t.liveRoomSwitchedTpl, { name: tpl.name }));
                          setActiveDrawer('none');
                        }}
                        className={`relative p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[#25F4EE] bg-[#25F4EE]/15'
                            : 'border-white/15 bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        <div
                          className="text-[10px] font-extrabold uppercase"
                          style={{ color: tpl.accentColor }}
                        >
                          {tpl.badgeLabel}
                        </div>
                        <div className="text-xs font-bold text-white mt-0.5 truncate">
                          {tpl.name}
                        </div>
                        <div className="text-[10px] text-white/65 line-clamp-1 mt-0.5">
                          {tpl.stageMode}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeDrawer === 'filters' && (
                <div className="flex flex-wrap gap-2">
                  {LIVE_FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateLiveRoomSettings(session.id, { filterPreset: preset })}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                        activeFilter === preset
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
                  {/* Soundboard SFX */}
                  <div>
                    <div className="text-[11px] font-bold text-white/70 mb-1.5">
                      {t.liveSfxHeading}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {STUDIO_SFX_PADS.map((pad) => {
                        const padLabel = t[pad.labelKey];
                        return (
                          <button
                            key={pad.id}
                            type="button"
                            onClick={() => triggerStudioSfx(session.id, padLabel, pad.emoji)}
                            className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
                          >
                            {pad.emoji} {padLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Title & Pinned Notice */}
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <input
                      type="text"
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      placeholder={t.liveInputTitlePlaceholder}
                      className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#25F4EE]"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={pinDraft}
                        onChange={(e) => setPinDraft(e.target.value)}
                        placeholder={t.liveInputNoticePlaceholder}
                        className="flex-1 px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FFD166]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateLiveRoomSettings(session.id, {
                            title: titleDraft.trim() || session.title,
                            pinnedNotice: pinDraft.trim() || null,
                            giftGoalTarget: goalDraft,
                          });
                          showMessage(t.liveRoomStudioUpdated);
                        }}
                        className="px-3 py-2 rounded-xl bg-[#25F4EE] text-[#0A0A0F] font-bold cursor-pointer"
                      >
                        {t.save}
                      </button>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-white/70">
                        {t.liveGoal}: {goalDraft.toLocaleString()} {t.coins}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          updateLiveRoomSettings(session.id, {
                            slowChatMode: !session.slowChatMode,
                          });
                          showMessage(
                            !session.slowChatMode
                              ? t.liveRoomSlowEnabled
                              : t.liveRoomSlowDisabled
                          );
                        }}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                          session.slowChatMode
                            ? 'bg-[#25F4EE]/20 text-[#25F4EE]'
                            : 'bg-white/10 text-white/70'
                        }`}
                      >
                        {session.slowChatMode ? t.liveSlowModeOn : t.liveSlowModeOff}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={500}
                      max={10000}
                      step={500}
                      value={goalDraft}
                      onChange={(e) => setGoalDraft(Number(e.target.value))}
                      className="w-full accent-[#FFD166]"
                    />
                  </div>

                  {/* Quick Live Poll Launcher */}
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <div className="text-[11px] font-bold text-white/70">
                      {t.livePollTitle}
                    </div>
                    <input
                      type="text"
                      value={pollQuestion}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      placeholder={t.livePollQPlaceholder}
                      className="w-full px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={pollOptA}
                        onChange={(e) => setPollOptA(e.target.value)}
                        placeholder={t.livePollOptA}
                        className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={pollOptB}
                        onChange={(e) => setPollOptB(e.target.value)}
                        placeholder={t.livePollOptB}
                        className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        launchLivePoll(session.id, pollQuestion, [pollOptA, pollOptB]);
                        setActiveDrawer('none');
                      }}
                      className="w-full py-2 rounded-full bg-[#9B5DE5] text-white font-bold cursor-pointer"
                    >
                      {t.liveLaunchPollBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PK Team Confetti + Floating 3D Reactions */}
          {hasPk && session.pkBattle?.status === 'ended' && (
            <PkConfettiCanvas
              winnerSide={session.pkBattle.winnerSide ?? 'draw'}
              particleCount={confettiParticleLimit}
            />
          )}
          <FloatingPkReactions items={floatingReactions} />

          {/* Floating Hearts Burst */}
          {floatingHearts.map((heart) => (
            <div
              key={heart.id}
              className="absolute bottom-24 z-30 pointer-events-none animate-heart-burst text-[#F23868]"
              style={{ right: heart.rightOffset }}
            >
              <Heart size={28} fill="#F23868" />
            </div>
          ))}

          {/* PK Post-Mortem Card (auto shown on match completion) */}
          {hasPk && session.pkBattle?.status === 'ended' && !postMortemDismissed && (
            <div className="absolute bottom-24 inset-x-0 z-40">
              <PkPostMortemCard
                session={session}
                supporters={supporters}
                onOpenRecap={() => setShowRecapModal(true)}
                onRematch={handleRematch}
                onClosePk={() => setPostMortemDismissed(true)}
              />
            </div>
          )}

          {/* Bottom Floating Chat + Studio Interactive Bar */}
          <div className="absolute bottom-4 inset-x-3 z-30 space-y-2">
            {hasPk && (
              <div className="space-y-1.5">
                <div className="grid grid-cols-1 gap-1.5">
                  <PkLeaderboardCard supporters={supporters} compact />
                </div>
                <PkBattleChatOverlay messages={chatMessages} />
                <PkReactionPanel onSendReaction={handleSendPkReaction} />
              </div>
            )}

            <div className="max-w-[82%] space-y-1 pointer-events-none lg:hidden">
              {recentFloatingChat.map((msg) => (
                <div
                  key={msg.id}
                  className={`inline-block px-3 py-1 rounded-2xl text-xs backdrop-blur-md ${
                    msg.isGift
                      ? 'bg-gradient-to-r from-[#FFD166]/35 to-[#F23868]/40 border border-[#FFD166]/50 text-white'
                      : 'bg-black/45 border border-white/10 text-white/95'
                  }`}
                >
                  <span className="font-bold text-[#25F4EE] mr-1.5">@{msg.senderName}</span>
                  {msg.giftEmoji && <span className="mr-1">{msg.giftEmoji}</span>}
                  <span>{msg.message}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleChatSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder={formatT(t.liveRoomChatAs, { username: preferences.myUsername })}
                className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-xs text-white placeholder:text-white/65 focus:outline-none focus:border-[#25F4EE]"
              />
              {chatText.trim() && (
                <button
                  type="submit"
                  aria-label={t.send}
                  className="w-9 h-9 rounded-full bg-[#F23868] text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send size={14} />
                </button>
              )}

              {!isHost && (
                <button
                  type="button"
                  onClick={() =>
                    isOnStage ? leaveLiveStage(session.id) : joinLiveStageAsGuest(session.id)
                  }
                  className={`px-2.5 h-9 rounded-full backdrop-blur-md border text-[11px] font-bold shrink-0 cursor-pointer ${
                    isOnStage
                      ? 'bg-[#EF4444]/30 border-[#EF4444]/60 text-white'
                      : 'bg-black/55 border-white/20 text-[#25F4EE]'
                  }`}
                >
                  {isOnStage ? t.liveFeedOnStageBtn : t.liveFeedJoinStageBtn}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('gift', preferences.hapticsEnabled);
                  playPkSpatialSfx('gift_host', preferences.soundEffectsEnabled);
                  sendGift({
                    gift: GIFT_CATALOG[2],
                    recipientName: session.hostName,
                    recipientUsername: session.hostUsername,
                    liveSessionId: session.id,
                    quantity: 1,
                  });
                }}
                title={t.liveQuickRoseTitle}
                className="w-8 h-9 rounded-full bg-black/55 backdrop-blur-md border border-[#F23868]/50 text-sm flex items-center justify-center shrink-0 hover:scale-105 transition-transform cursor-pointer"
              >
                🌹
              </button>

              <button
                type="button"
                onClick={() => setGiftTargetSide('host')}
                aria-label={t.feedSendGift}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F23868] to-[#9B5DE5] border border-[#FFD166]/60 text-white flex items-center justify-center shrink-0 shadow-lg cursor-pointer"
              >
                <Gift size={16} className="text-[#FFD166]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHeartBurst();
                  showMessage('❤️');
                }}
                aria-label={t.liveRoomSendHeart}
                className="w-9 h-9 rounded-full bg-[#F23868]/30 backdrop-blur-md border border-[#F23868]/60 text-[#F23868] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Heart size={16} fill="currentColor" />
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('button3d', preferences.hapticsEnabled);
                  setShareTarget({
                    kind: 'live',
                    id: session.id,
                    title: session.title,
                    subtitle: `Join @${session.hostUsername}'s LIVE Studio on TikNP`,
                    shareUrl: `https://tiknp.app/live/${session.id}`,
                  });
                }}
                aria-label={t.feedShare}
                className="w-8 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Share2 size={14} />
              </button>
            </form>
          </div>
        </div>

        {/* Desktop Companion Studio Chat & Telemetry Deck */}
        <div className="hidden lg:flex flex-col w-96 h-[calc(100%-24px)] rounded-3xl bg-[#14141C] border border-white/10 text-white overflow-hidden shadow-2xl">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <LivePulseBadge label={t.liveStudioRoomBadge} />
                {activeTemplate && (
                  <span
                    className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white/10"
                    style={{ color: activeTemplate.accentColor }}
                  >
                    {activeTemplate.name}
                  </span>
                )}
              </div>
              <div className="text-xs text-white/65 mt-1 truncate max-w-[260px]">
                {session.title}
              </div>
            </div>
            <BackendHealthBadge onClick={() => onNavigate({ name: 'BackendCenter' })} />
          </div>

          {/* Quick Studio Controls Bar */}
          {isHost && (
            <div className="px-4 py-3 border-b border-white/10 bg-black/30 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDrawer(activeDrawer === 'pk' ? 'none' : 'pk')}
                  className="flex-1 py-2 rounded-full bg-gradient-to-r from-[#F23868] to-[#25F4EE] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Swords size={13} />{' '}
                  {hasPk ? t.livePkControlsBtn : t.liveStartPk}
                </button>
                <button
                  type="button"
                  onClick={() => setShowStageDialog(true)}
                  className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Users size={13} className="text-[#25F4EE]" /> {t.liveStageBtn} (
                  {session.participants.length})
                </button>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {STUDIO_SFX_PADS.map((pad) => {
                  const padLabel = t[pad.labelKey];
                  return (
                    <button
                      key={pad.id}
                      type="button"
                      onClick={() => triggerStudioSfx(session.id, padLabel, pad.emoji)}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] whitespace-nowrap cursor-pointer"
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
        onDecline={() => {
          showMessage(t.liveRoomPkDeclined);
          setPendingInviteChallenger(null);
        }}
        onAccept={() => {
          if (pendingInviteChallenger) {
            triggerHaptic('surge', preferences.hapticsEnabled);
            playPkSpatialSfx('surge', preferences.soundEffectsEnabled);
            startPkBattle(session.id, pendingInviteChallenger, pkDuration);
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
    </div>
  );
};

/**
 * LIVE Creator Page (NO Camera button, built-in LIVE Templates + PK Ready + Gift Goal + Guests)
 */
export const GoLivePreviewScreen: React.FC<{
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ onBack, onNavigate }) => {
  const { t } = useTikNpI18n();
  const { preferences, startLiveBroadcast, showMessage } = useTikNp();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(LIVE_TEMPLATES[0].id);
  const [title, setTitle] = useState(LIVE_TEMPLATES[0].suggestedTitle);
  const [category, setCategory] = useState(LIVE_TEMPLATES[0].category);
  const [giftGoal, setGiftGoal] = useState(LIVE_TEMPLATES[0].suggestedGoal);
  const [filterPreset, setFilterPreset] = useState(LIVE_TEMPLATES[0].filterPreset);
  const [multiGuestEnabled, setMultiGuestEnabled] = useState(true);
  const [startWithPk, setStartWithPk] = useState(false);
  const [liveModeTab, setLiveModeTab] = useState<'live' | 'template'>('live');
  const [activeToolDrawer, setActiveToolDrawer] = useState<
    'none' | 'templates' | 'enhance' | 'goal'
  >('none');

  const activeTemplate: LiveTemplate =
    LIVE_TEMPLATES.find((tpl) => tpl.id === selectedTemplateId) ?? LIVE_TEMPLATES[0];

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
    onNavigate({ name: 'LiveRoom', sessionId: created.id });
  };

  return (
    <div className="h-full w-full bg-black flex flex-col items-center justify-center overflow-hidden">
      <div className="w-full h-full max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-center lg:gap-8 lg:px-6">
        {/* Full-Bleed Vertical LIVE Studio Preview (NO Camera button) */}
        <div className="relative w-full max-w-[440px] h-full lg:h-[calc(100%-24px)] bg-[#0A0A0F] lg:rounded-3xl lg:border lg:border-white/15 overflow-hidden shadow-2xl">
          <img
            src={getGenreCoverUrl(activeTemplate.genreKey || category.toLowerCase())}
            alt="LIVE Studio Stage"
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover opacity-80 ${getFilterCssClass(filterPreset)}`}
          />

          <LiveTemplateOverlay templateId={activeTemplate.id} hideBadge />

          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/70 via-transparent to-black/85" />

          {/* Top Bar */}
          <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-4 pt-4">
            <button
              type="button"
              onClick={onBack}
              aria-label={t.close}
              className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
            >
              <X size={20} />
            </button>

            <LivePulseBadge
              label={startWithPk ? t.goLivePkReady : t.goLiveStudioBadge}
            />

            <BackendHealthBadge onClick={() => onNavigate({ name: 'BackendCenter' })} />
          </div>

          {/* Floating Setup Card: Title + Category Chips + Active Template Badge */}
          <div className="absolute top-16 left-4 right-16 z-30 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 p-3.5 text-white space-y-2.5">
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
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    category === cat
                      ? 'bg-[#F23868] text-white'
                      : 'bg-white/10 text-white/75 hover:text-white'
                  }`}
                >
                  {translateLiveCategory(cat, t)}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/80 pt-0.5 gap-2">
              <span className="font-mono-num text-[#FFD166] font-bold shrink-0">
                {t.liveGoal}: {giftGoal.toLocaleString()}
              </span>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-extrabold truncate"
                style={{
                  backgroundColor: `${activeTemplate.accentColor}25`,
                  color: activeTemplate.accentColor,
                }}
              >
                {activeTemplate.name}
              </span>
            </div>
          </div>

          {/* Right Vertical Creator Tool Rail (Templates, Enhance, Goal, Guests, PK Ready — NO Camera button) */}
          <div className="absolute right-3 top-24 z-30 flex flex-col items-center gap-3.5 text-white">
            <button
              type="button"
              onClick={() => {
                setLiveModeTab('live');
                setActiveToolDrawer(activeToolDrawer === 'templates' ? 'none' : 'templates');
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center">
                <LayoutTemplate size={18} className="text-[#25F4EE]" />
              </span>
              <span className="text-[10px] font-semibold">
                {t.liveBtnTemplates}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveToolDrawer(activeToolDrawer === 'enhance' ? 'none' : 'enhance')
              }
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center">
                <Wand2 size={18} className={filterPreset !== 'Original' ? 'text-[#FFD166]' : ''} />
              </span>
              <span className="text-[10px] font-semibold">{t.liveBtnEnhance}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveToolDrawer(activeToolDrawer === 'goal' ? 'none' : 'goal')}
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center">
                <Target size={18} className="text-[#FFD166]" />
              </span>
              <span className="text-[10px] font-semibold">{t.liveGoal}</span>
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
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center">
                <Users size={18} className={multiGuestEnabled ? 'text-[#25F4EE]' : ''} />
              </span>
              <span className="text-[10px] font-semibold">{t.goLiveGuests}</span>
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
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span
                className={`w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center ${
                  startWithPk
                    ? 'bg-[#F23868]/85 border-white/40 text-white'
                    : 'bg-black/45 border-white/15 text-white'
                }`}
              >
                <Swords size={18} />
              </span>
              <span className="text-[10px] font-semibold">
                {t.goLivePkMatch}
              </span>
            </button>
          </div>

          {/* LIVE Templates Grid Overlay when bottom Template tab or right Templates rail is open */}
          {(liveModeTab === 'template' || activeToolDrawer === 'templates') && (
            <div className="absolute inset-x-4 top-20 bottom-36 z-40 rounded-2xl bg-[#101018]/92 backdrop-blur-md border border-white/15 p-4 flex flex-col text-white shadow-2xl overflow-y-auto">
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
                  className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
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

          {/* Inline Enhance / Gift Goal Drawer */}
          {(activeToolDrawer === 'enhance' || activeToolDrawer === 'goal') && (
            <div className="absolute inset-x-4 bottom-36 z-40 rounded-2xl bg-[#14141C]/95 backdrop-blur-md border border-white/15 p-4 text-white space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">
                  {activeToolDrawer === 'enhance'
                    ? t.goLiveBroadcastLook
                    : t.goLiveGoalTarget}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveToolDrawer('none')}
                  className="text-white/70 hover:text-white cursor-pointer"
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
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                        filterPreset === preset
                          ? 'bg-[#F23868] text-white'
                          : 'bg-white/10 text-white/80'
                      }`}
                    >
                      {translateFilterPreset(preset, t)}
                    </button>
                  ))}
                </div>
              ) : (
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
              )}
            </div>
          )}

          {/* Bottom Go LIVE Button + Template | LIVE Tabs (NO Camera button) */}
          <div className="absolute bottom-0 inset-x-0 z-30 pb-5 pt-4 px-5 flex flex-col items-center gap-4 text-white">
            <button
              type="button"
              onClick={handleGoLive}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] text-white font-display font-extrabold text-sm shadow-xl hover:opacity-95 cursor-pointer flex items-center justify-center gap-2"
            >
              <Radio size={16} />
              <span>{startWithPk ? t.goLiveLaunchPk : t.goLiveLaunch}</span>
            </button>

            <div className="flex items-center gap-8 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setLiveModeTab('template');
                  setActiveToolDrawer('none');
                }}
                className={`pb-1 border-b-2 transition-colors cursor-pointer ${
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
                className={`pb-1 border-b-2 inline-flex items-center gap-1 transition-colors cursor-pointer ${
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
        <div className="hidden lg:flex flex-col w-80 rounded-3xl bg-[#14141C] border border-white/10 p-5 text-white space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold">{t.goLiveTitle}</h2>
            <p className="text-xs text-white/65 mt-1">
              {t.goLiveDesktopDesc}
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-white/60">{t.goLiveTemplate}</span>
              <span className="font-semibold" style={{ color: activeTemplate.accentColor }}>
                {activeTemplate.name}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-white/60">{t.goLiveCategory}</span>
              <span className="font-semibold">{translateLiveCategory(category, t)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-white/60">{t.liveGoal}</span>
              <span className="font-mono-num font-bold text-[#FFD166]">
                {giftGoal.toLocaleString()} {t.coins}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-white/60">{t.goLiveStageModeLabel}</span>
              <span className="font-semibold text-[#25F4EE]">
                {startWithPk
                  ? t.goLivePkArenaValue
                  : multiGuestEnabled
                    ? t.goLiveMultiGuest
                    : t.goLiveSoloStudio}
              </span>
            </div>
          </div>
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
          <div className="p-3 rounded-2xl bg-black/40 border border-white/10 text-[11px] text-white/70 flex items-start gap-2">
            <Sparkles size={14} className="text-[#25F4EE] shrink-0 mt-0.5" />
            <span>{t.goLiveStudioHint}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
