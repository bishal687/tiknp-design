import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Crown,
  Flame,
  HelpCircle,
  History,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  CreatorProfile,
  LiveChatMessage,
  LivePkBattle,
  LiveSession,
  PkBattleHistoryRecord,
  SupporterEntry,
} from '../types/tiknp';
import { CreatorAvatar } from './CommonComponents';
import { formatT, useTikNpI18n } from '../i18n/translations';

export interface FloatingReactionItem {
  id: number;
  emoji: string;
  leftPct: number;
  tiltDeg: number;
}

export const LiveSkeletonStage: React.FC = () => (
  <div className="relative w-full h-full bg-[#090612] p-4 flex flex-col justify-between overflow-hidden">
    <div className="flex items-center justify-between pt-14">
      <div className="h-9 w-40 rounded-full skeleton-3d" />
      <div className="flex gap-1.5">
        <div className="h-8 w-14 rounded-full skeleton-3d" />
        <div className="h-8 w-14 rounded-full skeleton-3d" />
      </div>
    </div>
    <div className="my-auto mx-auto w-56 h-56 rounded-3xl skeleton-3d flex items-center justify-center">
      <div className="w-14 h-14 rounded-full skeleton-3d" />
    </div>
    <div className="space-y-2.5 pb-4">
      <div className="h-6 w-48 rounded-2xl skeleton-3d" />
      <div className="h-6 w-60 rounded-2xl skeleton-3d" />
      <div className="h-10 w-full rounded-full skeleton-3d" />
    </div>
  </div>
);

export const PkBattleBanner: React.FC<{
  pk: LivePkBattle;
  inSurge: boolean;
  fps: number;
  qualityTier: 'high' | 'balanced' | 'eco';
  onOpenTutorial: () => void;
}> = ({ pk, inSurge, fps, qualityTier, onOpenTutorial }) => {
  const { t } = useTikNpI18n();
  const isEnded = pk.status === 'ended';
  const isMatchPoint = !isEnded && pk.remainingSec <= 15 && pk.remainingSec > 0;
  const label = isEnded
    ? pk.winnerSide === 'host'
      ? t.pkVictoryRed
      : pk.winnerSide === 'opponent'
        ? t.pkVictoryCyan
        : t.pkDrawMatch
    : isMatchPoint
      ? t.pkMatchPoint
      : inSurge
        ? t.pkPowerSurgeActive
        : t.pkBattleInProgress;

  return (
    <div
      className={`mx-auto w-fit max-w-full px-3.5 py-1 rounded-full glass-3d border text-[10px] font-extrabold tracking-wider uppercase flex items-center gap-2 transition-all ${
        isEnded
          ? 'border-[#FFD166]/80 bg-[#FFD166]/20 text-[#FFD166]'
          : inSurge || isMatchPoint
            ? 'border-[#F23868] bg-[#F23868]/30 text-white pk-surge-glow'
            : 'border-[#25F4EE]/45 bg-black/60 text-white'
      }`}
    >
      <Swords size={11} className={inSurge ? 'text-[#FFD166] animate-pulse' : 'text-[#25F4EE]'} />
      <span className="truncate">{label}</span>
      <span className="px-1.5 py-[1px] rounded bg-white/10 font-mono-num text-[9px] text-white/80">
        {fps}fps·{qualityTier}
      </span>
      <button
        type="button"
        onClick={onOpenTutorial}
        aria-label={t.pkOpenTutorialAria}
        className="text-[#25F4EE] hover:text-white cursor-pointer"
      >
        <HelpCircle size={12} />
      </button>
    </div>
  );
};

export const PkPowerSurgeMeter: React.FC<{
  pk: LivePkBattle;
  inSurge: boolean;
  leadChangedPulse: boolean;
  glowIntensityClass: string;
}> = ({ pk, inSurge, leadChangedPulse, glowIntensityClass }) => {
  const { t } = useTikNpI18n();
  const total = pk.hostScore + pk.opponentScore;
  const hostPct = total === 0 ? 50 : Math.max(10, Math.min(90, Math.round((pk.hostScore / total) * 100)));
  const oppPct = 100 - hostPct;

  return (
    <div
      className={`px-3 py-2 rounded-2xl glass-3d border transition-transform duration-300 ${
        leadChangedPulse
          ? 'scale-[1.03] border-[#FFD166] shadow-[0_0_24px_rgba(255,209,102,0.55)]'
          : inSurge
            ? 'border-[#F23868]/70 pk-surge-glow'
            : 'border-white/20'
      }`}
    >
      <div className="flex items-center justify-between text-[10px] font-extrabold mb-1">
        <span className="text-[#FF7AA2] font-mono-num">
          {t.pkRedTeam} {pk.hostScore.toLocaleString()} ⚡
        </span>
        <span className="text-white/80 uppercase tracking-wider">
          {leadChangedPulse
            ? t.pkLeadChange
            : inSurge
              ? t.pkSurgeWindow
              : t.pkPowerSurgeBar}
        </span>
        <span className="text-[#25F4EE] font-mono-num">
          ⚡ {pk.opponentScore.toLocaleString()} {t.pkCyanTeam}
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-black/70 overflow-hidden flex border border-white/15">
        <div
          className={`h-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] transition-all duration-300 ${glowIntensityClass}`}
          style={{ width: `${hostPct}%` }}
        />
        <div
          className={`h-full bg-gradient-to-r from-[#38BDF8] to-[#25F4EE] transition-all duration-300 ${glowIntensityClass}`}
          style={{ width: `${oppPct}%` }}
        />
        <div
          className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_#fff] transition-all duration-300"
          style={{ left: `calc(${hostPct}% - 2px)` }}
        />
      </div>
    </div>
  );
};

export const PkLeaderboardCard: React.FC<{
  supporters: SupporterEntry[];
  compact?: boolean;
}> = ({ supporters, compact = false }) => {
  const { t } = useTikNpI18n();
  const top3 = useMemo(() => supporters.slice(0, 3), [supporters]);
  if (top3.length === 0) return null;

  return (
    <div className="rounded-2xl glass-3d border border-[#FFD166]/35 bg-black/55 px-2.5 py-2 text-white space-y-1">
      <div className="flex items-center justify-between text-[10px] font-extrabold text-[#FFD166]">
        <span className="flex items-center gap-1">
          <Crown size={11} /> {t.pkTopGifters}
        </span>
        <span className="text-white/60 font-mono-num">{t.live}</span>
      </div>
      <div className={`grid ${compact ? 'grid-cols-3 gap-1' : 'grid-cols-1 gap-1'}`}>
        {top3.map((entry, idx) => (
          <div
            key={entry.username}
            className="flex items-center justify-between gap-1 px-2 py-1 rounded-xl bg-white/5 border border-white/10 text-[10px]"
          >
            <span className="truncate font-bold flex items-center gap-1">
              <span className="text-[#FFD166] font-mono-num">#{idx + 1}</span>
              <span>{entry.topGiftEmoji}</span>
              <span className="truncate">@{entry.username}</span>
            </span>
            {!compact && (
              <span className="font-mono-num font-bold text-[#25F4EE] shrink-0">
                {entry.coinsContributed.toLocaleString()}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const PkBattleChatOverlay: React.FC<{ messages: LiveChatMessage[] }> = ({ messages }) => {
  const highlights = messages.filter((m) => m.isGift).slice(-2);
  if (highlights.length === 0) return null;

  return (
    <div className="space-y-1 pointer-events-none">
      {highlights.map((msg) => (
        <div
          key={msg.id}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-2xl glass-3d border border-[#FFD166]/60 bg-gradient-to-r from-[#F23868]/45 to-[#9B5DE5]/45 text-[11px] text-white shadow-lg gift-pop-3d max-w-full"
        >
          <span className="text-sm">{msg.giftEmoji ?? '⚡'}</span>
          <span className="font-extrabold text-[#FFD166] shrink-0">@{msg.senderName}</span>
          <span className="truncate">{msg.message}</span>
        </div>
      ))}
    </div>
  );
};

const REACTION_EMOJIS = ['🔥', '⚡', '👑', '❤️', '🥁', '🏔️'];

export const PkReactionPanel: React.FC<{
  onSendReaction: (emoji: string) => void;
}> = ({ onSendReaction }) => {
  const { t } = useTikNpI18n();
  return (
    <div className="flex items-center gap-1 px-2 py-1 rounded-full glass-3d border border-white/20 bg-black/60 w-fit">
      <span className="text-[9px] font-extrabold uppercase tracking-wider text-white/65 px-1">
        {t.pkReactLabel}
      </span>
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSendReaction(emoji)}
          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 hover:scale-125 active:scale-95 transition-transform flex items-center justify-center text-sm cursor-pointer"
          aria-label={formatT(t.pkSendReactionAria, { emoji })}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
};

export const FloatingPkReactions: React.FC<{ items: FloatingReactionItem[] }> = ({ items }) => (
  <div className="absolute inset-x-0 bottom-28 h-56 pointer-events-none z-30 overflow-hidden">
    {items.map((r) => (
      <div
        key={r.id}
        className="absolute bottom-0 text-3xl pk-float-reaction drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]"
        style={{
          left: `${r.leftPct}%`,
          transform: `rotate(${r.tiltDeg}deg)`,
        }}
      >
        {r.emoji}
      </div>
    ))}
  </div>
);

export const PkConfettiCanvas: React.FC<{
  winnerSide: 'host' | 'opponent' | 'draw';
  particleCount: number;
}> = ({ winnerSide, particleCount }) => {
  const palette =
    winnerSide === 'host'
      ? ['#F23868', '#FF7B54', '#FFD166', '#FFFFFF']
      : winnerSide === 'opponent'
        ? ['#25F4EE', '#38BDF8', '#9B5DE5', '#FFFFFF']
        : ['#FFD166', '#F23868', '#25F4EE'];

  const particles = useMemo(
    () =>
      Array.from({ length: particleCount }).map((_, idx) => ({
        id: idx,
        left: (idx * 37) % 100,
        delay: ((idx * 17) % 90) / 100,
        duration: 1.8 + ((idx * 23) % 12) / 10,
        size: 6 + (idx % 6),
        color: palette[idx % palette.length],
        rotate: (idx * 47) % 360,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [particleCount, winnerSide]
  );

  return (
    <div className="absolute inset-0 pointer-events-none z-40 overflow-hidden">
      <style>{`
        @keyframes tiknpConfettiFall {
          0% { transform: translateY(-10%) rotateX(0deg) rotateZ(0deg); opacity: 1; }
          100% { transform: translateY(115vh) rotateX(360deg) rotateZ(240deg); opacity: 0.15; }
        }
      `}</style>
      {particles.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 rounded-sm shadow"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.4,
            backgroundColor: p.color,
            animation: `tiknpConfettiFall ${p.duration}s linear ${p.delay}s infinite`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
};

export const PkTutorialOverlay: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { t } = useTikNpI18n();
  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[88] flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-[#140F24] glass-3d border border-[#25F4EE]/45 p-5 space-y-4 text-white shadow-2xl gift-pop-3d"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-sm font-display font-extrabold text-[#25F4EE]">
            <Sparkles size={16} className="text-[#FFD166]" /> {t.pkGuideTitle}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modalCloseAria}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <div className="font-bold text-[#F23868] flex items-center gap-1.5">
              <Zap size={13} /> {t.pkGuide1Title}
            </div>
            <p className="text-white/75 leading-relaxed">{t.pkGuide1Desc}</p>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <div className="font-bold text-[#FFD166] flex items-center gap-1.5">
              <Flame size={13} /> {t.pkGuide2Title}
            </div>
            <p className="text-white/75 leading-relaxed">{t.pkGuide2Desc}</p>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <div className="font-bold text-[#25F4EE] flex items-center gap-1.5">
              <Crown size={13} /> {t.pkGuide3Title}
            </div>
            <p className="text-white/75 leading-relaxed">{t.pkGuide3Desc}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#25F4EE] text-white text-xs font-extrabold btn-3d cursor-pointer"
        >
          {t.pkGuideDone}
        </button>
      </div>
    </div>,
    document.body
  );
};

export const PkBattleInvitationModal: React.FC<{
  challenger: CreatorProfile | null;
  onAccept: () => void;
  onDecline: () => void;
}> = ({ challenger, onAccept, onDecline }) => {
  const { t } = useTikNpI18n();
  if (!challenger || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-[#140F24] glass-3d border border-[#F23868]/60 p-6 space-y-4 text-white text-center shadow-[0_24px_60px_rgba(242,56,104,0.45)] gift-pop-3d">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-[#F23868] to-[#9B5DE5] flex items-center justify-center shadow-xl float-3d">
          <Swords size={26} />
        </div>
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#25F4EE]">
            {t.liveBattleInviteTitle}
          </span>
          <h3 className="font-display text-lg font-extrabold mt-1">
            {formatT(t.pkChallengesYou, { name: challenger.displayName })}
          </h3>
          <p className="text-xs text-white/70 mt-1">
            @{challenger.username} · {challenger.location} · {t.pkInviteDetail}
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 py-1">
          <CreatorAvatar displayName={challenger.displayName} size={56} isLive />
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onDecline}
            className="py-2.5 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-white/85 hover:bg-white/20 cursor-pointer btn-3d"
          >
            {t.liveBattleDecline}
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="py-2.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#25F4EE] text-white text-xs font-extrabold cursor-pointer btn-3d"
          >
            {t.liveBattleAccept} ⚡
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const PkPostMortemCard: React.FC<{
  session: LiveSession;
  supporters: SupporterEntry[];
  onOpenRecap: () => void;
  onRematch: () => void;
  onClosePk: () => void;
}> = ({ session, supporters, onOpenRecap, onRematch, onClosePk }) => {
  const { t } = useTikNpI18n();
  const pk = session.pkBattle;
  if (!pk || pk.status !== 'ended') return null;
  const totalGifts = pk.hostScore + pk.opponentScore;
  const winnerLabel =
    pk.winnerSide === 'host'
      ? `🏆 @${session.hostUsername} ${t.pkWinsExcl}`
      : pk.winnerSide === 'opponent'
        ? `🏆 @${pk.opponentUsername} ${t.pkWinsExcl}`
        : t.pkDrawExcl;

  return (
    <div className="mx-3 p-3.5 rounded-3xl glass-3d border border-[#FFD166]/60 bg-black/80 text-white space-y-2.5 shadow-2xl gift-pop-3d">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFD166]">
            {t.pkPostMortemLabel}
          </span>
          <div className="font-display text-sm font-extrabold">{winnerLabel}</div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-white/10 font-mono-num text-[11px] font-bold">
          {formatT(t.pkDurationMinShort, { min: Math.round(pk.durationSec / 60) })} ·{' '}
          {totalGifts.toLocaleString()} 🪙
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div className="p-2 rounded-xl bg-[#F23868]/20 border border-[#F23868]/40">
          <div className="text-white/70">
            {t.pkRedTeam} (@{session.hostUsername})
          </div>
          <div className="font-mono-num font-extrabold text-sm">{pk.hostScore.toLocaleString()}</div>
        </div>
        <div className="p-2 rounded-xl bg-[#25F4EE]/15 border border-[#25F4EE]/40">
          <div className="text-white/70">
            {t.pkCyanTeam} (@{pk.opponentUsername})
          </div>
          <div className="font-mono-num font-extrabold text-sm">{pk.opponentScore.toLocaleString()}</div>
        </div>
      </div>

      {supporters[0] && (
        <div className="text-[11px] text-[#FFD166] flex items-center gap-1.5">
          <Award size={13} /> {t.pkTopContribLabel}{' '}
          <strong>@{supporters[0].username}</strong> ({supporters[0].coinsContributed.toLocaleString()} 🪙)
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={onOpenRecap}
          className="py-2 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer"
        >
          {t.pkRecapReplayBtn}
        </button>
        <button
          type="button"
          onClick={onRematch}
          className="py-2 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-[11px] font-extrabold cursor-pointer btn-3d"
        >
          {t.liveRematch} ⚡
        </button>
        <button
          type="button"
          onClick={onClosePk}
          className="py-2 rounded-full bg-black/60 border border-white/20 text-[11px] font-bold cursor-pointer"
        >
          {t.pkDismissBtn}
        </button>
      </div>
    </div>
  );
};

export const PkBattleRecapModal: React.FC<{
  open: boolean;
  session: LiveSession;
  supporters: SupporterEntry[];
  onClose: () => void;
  onRematch: () => void;
}> = ({ open, session, supporters, onClose, onRematch }) => {
  const { t } = useTikNpI18n();
  const [replayPct, setReplayPct] = useState(0);
  const [isReplaying, setIsReplaying] = useState(false);
  const pk = session.pkBattle;

  useEffect(() => {
    if (!isReplaying) return;
    const timer = window.setInterval(() => {
      setReplayPct((prev) => {
        if (prev >= 100) {
          setIsReplaying(false);
          return 100;
        }
        return prev + 5;
      });
    }, 150);
    return () => window.clearInterval(timer);
  }, [isReplaying]);

  if (!open || !pk || typeof document === 'undefined') return null;

  const total = pk.hostScore + pk.opponentScore;
  const replayHostScore = Math.round((pk.hostScore * replayPct) / 100);
  const replayOppScore = Math.round((pk.opponentScore * replayPct) / 100);

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-[#140F24] glass-3d border border-[#FFD166]/45 p-6 space-y-4 text-white shadow-2xl gift-pop-3d"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy size={18} className="text-[#FFD166]" />
            <h3 className="font-display text-lg font-extrabold">{t.pkRecapReplayTitle}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modalCloseAria}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-black/50 border border-white/15 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#FF7AA2]">@{session.hostUsername}</span>
            <span className="text-[#FFD166] font-mono-num">
              {isReplaying || replayPct > 0
                ? `${replayPct}% ${t.pkReplayTag}`
                : `${t.pkTotalLabel} ${total.toLocaleString()} 🪙`}
            </span>
            <span className="text-[#25F4EE]">@{pk.opponentUsername}</span>
          </div>

          <div className="flex items-center justify-between font-mono-num text-xl font-black">
            <span>{(isReplaying || replayPct > 0 ? replayHostScore : pk.hostScore).toLocaleString()}</span>
            <span className="text-xs text-white/50">VS</span>
            <span>{(isReplaying || replayPct > 0 ? replayOppScore : pk.opponentScore).toLocaleString()}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setReplayPct(0);
                setIsReplaying(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25F4EE] text-[#090612] text-xs font-extrabold cursor-pointer"
            >
              <Play size={12} fill="currentColor" />{' '}
              {isReplaying ? t.pkPlayingBtn : t.pkViewReplayBtn}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={replayPct}
              onChange={(e) => {
                setIsReplaying(false);
                setReplayPct(Number(e.target.value));
              }}
              className="flex-1 accent-[#FFD166]"
              aria-label={t.pkReplayScrubber}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-white/75">{t.pkTopSupporters}</div>
          {supporters.slice(0, 3).map((s, idx) => (
            <div
              key={s.username}
              className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs"
            >
              <span className="font-bold">
                #{idx + 1} {s.topGiftEmoji} @{s.username}
              </span>
              <span className="font-mono-num text-[#FFD166] font-bold">
                {s.coinsContributed.toLocaleString()} 🪙
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 rounded-full bg-white/10 text-xs font-bold cursor-pointer"
          >
            {t.close}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRematch();
            }}
            className="py-2.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer btn-3d"
          >
            <RotateCcw size={13} /> {t.pkRematchNowBtn}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const PkBattleHistoryTab: React.FC<{
  history: PkBattleHistoryRecord[];
}> = ({ history }) => {
  const { t } = useTikNpI18n();
  return (
    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
      <div className="flex items-center justify-between text-xs font-bold text-white/80">
        <span className="flex items-center gap-1.5">
          <History size={13} className="text-[#25F4EE]" /> {t.pkPastWinnersTitle}
        </span>
        <span className="font-mono-num text-[11px] text-white/60">
          {formatT(t.pkMatchesCount, { count: history.length })}
        </span>
      </div>
      {history.length === 0 ? (
        <div className="p-4 rounded-xl bg-white/5 text-center text-xs text-white/60">
          {t.pkNoHistoryMsg}
        </div>
      ) : (
        history.map((item) => (
          <div
            key={item.id}
            className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-white truncate">
                @{item.hostUsername} vs @{item.opponentUsername}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  item.winnerSide === 'host'
                    ? 'bg-[#F23868]/25 text-[#FF7AA2]'
                    : item.winnerSide === 'opponent'
                      ? 'bg-[#25F4EE]/20 text-[#25F4EE]'
                      : 'bg-[#FFD166]/20 text-[#FFD166]'
                }`}
              >
                {item.winnerSide === 'host'
                  ? `@${item.hostUsername} ${t.pkWonShort}`
                  : item.winnerSide === 'opponent'
                    ? `@${item.opponentUsername} ${t.pkWonShort}`
                    : t.pkDrawShort}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/65 font-mono-num">
              <span>
                {item.hostScore.toLocaleString()} : {item.opponentScore.toLocaleString()}
              </span>
              <span>
                {t.pkTotalLabel} {item.totalCoins.toLocaleString()} 🪙 · MVP @{item.topContributor}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
