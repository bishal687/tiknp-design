import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Flag,
  FlipHorizontal2,
  Gift,
  Heart,
  LayoutGrid,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Send,
  Share2,
  Sparkles,
  Target,
  Trophy,
  UserPlus,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { AppRoute, LiveSession } from '../types/tiknp';
import {
  DEMO_VIDEO_URL,
  formatCompactCount,
  getGenreCoverUrl,
  LIVE_CATEGORIES,
  MY_USER_ID,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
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

/**
 * Shared Stage Roster Modal for both LiveFeedScreen and LiveRoomScreen
 */
const StageRosterModal: React.FC<{
  open: boolean;
  session: LiveSession | null;
  onClose: () => void;
}> = ({ open, session, onClose }) => {
  const {
    state,
    inviteCreatorToStage,
    removeStageParticipant,
    toggleParticipantMic,
  } = useTikNp();

  if (!open || !session) return null;

  const availableCreatorsToInvite = state.creators.filter(
    (c) => !c.isBlocked && !session.participants.some((p) => p.userId === c.id)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[82vh] flex flex-col rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
              Multi-Guest Stage Roster
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {session.participants.length} of {session.maxParticipants} seats occupied
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-[var(--text-secondary)]">
              On Stage Now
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
                      {p.displayName} ({p.role})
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
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {availableCreatorsToInvite.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-[var(--text-secondary)]">
                Invite Creators to Stage
              </div>
              {availableCreatorsToInvite.slice(0, 5).map((c) => (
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
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--accent)] text-white text-[11px] font-bold cursor-pointer"
                  >
                    <UserPlus size={12} /> Invite
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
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
  const {
    state,
    preferences,
    getLiveChat,
    sendLiveChat,
    toggleFollow,
    joinLiveStageAsGuest,
    leaveLiveStage,
    showMessage,
  } = useTikNp();

  const [selectedCategory, setSelectedCategory] = useState<string>('For You');
  const [isMuted, setIsMuted] = useState(true);
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({});
  const [extraLikes, setExtraLikes] = useState<Record<string, number>>({});
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; rightOffset: number }[]>([]);
  const [giftSession, setGiftSession] = useState<LiveSession | null>(null);
  const [supportersSessionId, setSupportersSessionId] = useState<string | null>(null);
  const [stageSessionId, setStageSessionId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);

  const liveStreams = useMemo(
    () =>
      state.liveSessions.filter(
        (s) => !s.isScheduled && (selectedCategory === 'For You' || s.category === selectedCategory)
      ),
    [state.liveSessions, selectedCategory]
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
        {/* Top Overlay Header: [For You] | [LIVE] | [Hub Grid] */}
        <div className="absolute top-0 inset-x-0 z-30 px-3 pt-3 pb-2 space-y-2 pointer-events-none">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'Home' })}
              className="pointer-events-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white text-xs font-bold hover:bg-black/75 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft size={13} /> Short Feed
            </button>

            <div className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F23868]/90 text-white text-xs font-extrabold shadow whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-live-dot" />
              <span>LIVE Videos ({liveStreams.length})</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'LiveDiscovery' })}
                title="Browse All LIVE & Schedule"
                aria-label="Browse All LIVE"
                className="w-8 h-8 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'GoLivePreview' })}
                title="Go LIVE Creator Studio"
                aria-label="Go LIVE"
                className="w-8 h-8 rounded-full bg-gradient-to-br from-[#F23868] to-[#9B5DE5] text-white flex items-center justify-center shadow cursor-pointer"
              >
                <Radio size={14} />
              </button>
            </div>
          </div>

          {/* Compact Horizontal Category Filter Chips */}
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
                {cat === 'For You' ? 'All LIVE' : cat}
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
              aria-label="Previous LIVE stream"
              className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/85 cursor-pointer"
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex >= liveStreams.length - 1}
              aria-label="Next LIVE stream"
              className="w-8 h-8 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/85 cursor-pointer"
            >
              <ChevronDown size={16} />
            </button>
          </div>
        )}

        {/* Snap Vertical LIVE Streams */}
        {liveStreams.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center p-6 bg-[var(--bg-primary)]">
            <TikNpEmptyState
              title={`No LIVE streams in ${selectedCategory}`}
              subtitle="Swipe to All LIVE or open Go LIVE Studio to broadcast now."
              actionLabel="Show All LIVE"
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

              return (
                <div
                  key={session.id}
                  className="relative w-full h-full snap-start shrink-0 overflow-hidden"
                >
                  {/* Full-bleed Live Video Stage */}
                  <TikNpVideoPlayer
                    videoUri={DEMO_VIDEO_URL}
                    genreKey={session.genreKey}
                    isActive={idx === activeIndex}
                    isMuted={isMuted}
                    onToggleMute={() => setIsMuted((m) => !m)}
                    onDoubleTapLike={() => triggerHeartReaction(session.id)}
                  />

                  {/* Viewer LIVE Header Strip (Host Pill + Viewers + Top Supporters) */}
                  <div className="absolute top-20 inset-x-3 z-30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 min-w-0">
                        <CreatorAvatar
                          displayName={session.hostName}
                          size={32}
                          isLive
                          onClick={() =>
                            isMe
                              ? onNavigate({ name: 'Profile' })
                              : onNavigate({ name: 'UserProfile', creatorId: session.hostId })
                          }
                        />
                        <div className="min-w-0 text-white">
                          <div className="flex items-center gap-1 text-xs font-bold truncate">
                            <span className="truncate max-w-[96px]">{session.hostName}</span>
                            {session.hostVerified && <VerifiedBadge size={11} />}
                          </div>
                          <div className="text-[10px] text-white/70 font-mono-num">
                            {formatCompactCount(session.viewerCount + (extraLikes[session.id] ?? 0))} watching
                          </div>
                        </div>
                        {!isMe && creator && (
                          <button
                            type="button"
                            onClick={() => toggleFollow(creator.id)}
                            className={`ml-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                              isFollowing
                                ? 'bg-white/15 text-white'
                                : 'bg-[#F23868] text-white'
                            }`}
                          >
                            {isFollowing ? 'Following' : '+ Follow'}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSupportersSessionId(session.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[#FFD166] text-[11px] font-bold cursor-pointer"
                        >
                          <Trophy size={12} /> Top
                        </button>
                        <button
                          type="button"
                          onClick={() => setStageSessionId(session.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[#25F4EE] text-[11px] font-bold cursor-pointer"
                        >
                          <Users size={12} /> {session.participants.length}/{session.maxParticipants}
                        </button>
                      </div>
                    </div>

                    {/* Gift Goal & Stream Title Bar */}
                    <div className="px-3 py-2 rounded-2xl bg-black/50 backdrop-blur-md border border-white/15 text-white space-y-1">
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
                  </div>

                  {/* Floating Hearts Burst on Right */}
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
                  <div className="absolute bottom-4 md:bottom-4 inset-x-3 z-30 space-y-2.5">
                    {/* Floating Live Chat Stream */}
                    <div className="max-w-[82%] space-y-1.5 pointer-events-none">
                      {chatMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`inline-block px-3 py-1.5 rounded-2xl text-xs backdrop-blur-md ${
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

                    {/* Bottom Interactive Viewer Control Bar */}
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
                        placeholder={`Comment as @${preferences.myUsername}...`}
                        className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-xs text-white placeholder:text-white/65 focus:outline-none focus:border-[#25F4EE]"
                      />
                      {draftText.trim() && (
                        <button
                          type="submit"
                          aria-label="Send LIVE comment"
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
                        title={isOnStage ? 'Leave LIVE stage' : 'Join multi-guest stage'}
                        className={`px-2.5 h-9 rounded-full backdrop-blur-md border text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap ${
                          isOnStage
                            ? 'bg-[#EF4444]/30 border-[#EF4444]/60 text-white'
                            : 'bg-black/55 border-white/20 text-[#25F4EE]'
                        }`}
                      >
                        {isOnStage ? 'On Stage' : '+ Stage'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setGiftSession(session)}
                        aria-label="Send Gift"
                        className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FFD166] to-[#FF7B54] text-[#0A0A0F] flex items-center justify-center shrink-0 shadow-lg cursor-pointer"
                      >
                        <Gift size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerHeartReaction(session.id)}
                        aria-label="Send heart reaction"
                        className="w-9 h-9 rounded-full bg-[#F23868]/30 backdrop-blur-md border border-[#F23868]/60 text-[#F23868] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Heart size={16} fill="currentColor" />
                      </button>

                      <button
                        type="button"
                        onClick={() => showMessage(`Shared @${session.hostUsername}'s LIVE stream`)}
                        aria-label="Share LIVE stream"
                        className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Share2 size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setReportTarget(`LIVE stream @${session.hostUsername}`)}
                        aria-label="Report LIVE stream"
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
        open={Boolean(giftSession)}
        recipientName={giftSession?.hostName ?? ''}
        recipientUsername={giftSession?.hostUsername ?? ''}
        liveSessionId={giftSession?.id}
        onClose={() => setGiftSession(null)}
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
    </div>
  );
};

export const LiveDiscoveryScreen: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({
  onNavigate,
}) => {
  const { state, showMessage } = useTikNp();
  const [selectedCategory, setSelectedCategory] = useState('For You');
  const [reminders, setReminders] = useState<Record<string, boolean>>({});

  const activeStreams = useMemo(
    () =>
      state.liveSessions.filter(
        (s) => !s.isScheduled && (selectedCategory === 'For You' || s.category === selectedCategory)
      ),
    [state.liveSessions, selectedCategory]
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
            TikNP LIVE Hub
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Interactive Nepal creator stages, gift goals & multi-guest rooms
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'LiveFeed' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#25F4EE] whitespace-nowrap cursor-pointer"
          >
            <Eye size={14} className="text-[#25F4EE]" /> Swipe LIVE Feed
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'GoLivePreview' })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-xs font-bold shadow-lg hover:opacity-95 whitespace-nowrap cursor-pointer"
          >
            <Radio size={15} /> Go LIVE Studio
          </button>
        </div>
      </div>

      {/* Hero Portal Card */}
      <div className="relative rounded-3xl overflow-hidden border border-[var(--border-color)] bg-black min-h-[190px] flex items-end p-6">
        <img
          src="/assets/images/img_live_portal.jpg"
          alt="TikNP LIVE Portal"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent" />
        <div className="relative z-10 max-w-lg space-y-2 text-white">
          <LivePulseBadge label="HIMALAYAN STAGE" />
          <h2 className="font-display text-xl sm:text-2xl font-extrabold">
            Host up to 16 creators together on TikNP LIVE
          </h2>
          <p className="text-xs text-white/80">
            Receive Rhododendron Roses, Masala Chiya & Annapurna Galaxies from fans across Nepal.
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
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Active Streams */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
          Broadcasting Now ({activeStreams.length})
        </h3>
        {activeStreams.length === 0 ? (
          <TikNpEmptyState
            title={`No LIVE streams in ${selectedCategory}`}
            subtitle="Switch to For You or start your own broadcast in Go LIVE Studio."
            actionLabel="Show All LIVE"
            onAction={() => setSelectedCategory('For You')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activeStreams.map((session) => {
              const goalPct = Math.min(
                100,
                Math.round((session.giftGoalCurrent / Math.max(1, session.giftGoalTarget)) * 100)
              );
              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => onNavigate({ name: 'LiveFeed', initialSessionId: session.id })}
                  className="rounded-3xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[var(--accent)] text-left transition-all cursor-pointer group"
                >
                  <div className="relative h-44 bg-black">
                    <img
                      src={getGenreCoverUrl(session.genreKey)}
                      alt={session.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/35" />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <LivePulseBadge label="LIVE" />
                      <span className="px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[11px] font-semibold">
                        {session.category}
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
                          @{session.hostUsername}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono-num font-bold text-[#FFD166] shrink-0">
                      {session.participants.length}/{session.maxParticipants} on stage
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
          <Calendar size={16} className="text-[#25F4EE]" /> Upcoming LIVE Events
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
                      @{s.hostUsername} • {s.category}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReminders((prev) => ({ ...prev, [s.id]: !reminded }));
                    showMessage(reminded ? 'Reminder removed' : `Reminder set for @${s.hostUsername}`);
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    reminded
                      ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                      : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)]'
                  }`}
                >
                  {reminded ? 'Reminded ✓' : 'Remind Me'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export const LiveRoomScreen: React.FC<{
  sessionId: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ sessionId, onBack, onNavigate }) => {
  const {
    state,
    preferences,
    getLiveChat,
    sendLiveChat,
    joinLiveStageAsGuest,
    leaveLiveStage,
    endLiveBroadcast,
    showMessage,
  } = useTikNp();

  const session: LiveSession | undefined = state.liveSessions.find((s) => s.id === sessionId);
  const [chatText, setChatText] = useState('');
  const [showGiftSheet, setShowGiftSheet] = useState(false);
  const [showSupporters, setShowSupporters] = useState(false);
  const [showStageDialog, setShowStageDialog] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [heartCount, setHeartCount] = useState(0);

  if (!session) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <TikNpEmptyState
          title="LIVE Stream Ended"
          subtitle="This creator broadcast has ended or moved offline."
          actionLabel="Back to LIVE Feed"
          onAction={() => onNavigate({ name: 'LiveFeed' })}
        />
      </div>
    );
  }

  const isHost = session.hostId === MY_USER_ID;
  const isOnStage = session.participants.some((p) => p.userId === MY_USER_ID);
  const chatMessages = getLiveChat(session.id);
  const goalPct = Math.min(
    100,
    Math.round((session.giftGoalCurrent / Math.max(1, session.giftGoalTarget)) * 100)
  );

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendLiveChat(session.id, chatText);
    setChatText('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-4 pb-24 md:pb-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-4">
        {/* Stage Video Card */}
        <div className="relative rounded-3xl overflow-hidden border border-[var(--border-color)] bg-black min-h-[480px] flex flex-col justify-between">
          <img
            src={getGenreCoverUrl(session.genreKey)}
            alt={session.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/20 to-black/85" />

          {/* Top Bar */}
          <div className="relative z-10 p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBack}
                className="w-9 h-9 rounded-full bg-black/55 border border-white/15 text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeft size={16} />
              </button>
              <CreatorAvatar displayName={session.hostName} size={38} isLive />
              <div className="min-w-0 text-white">
                <div className="flex items-center gap-1 text-sm font-bold truncate">
                  <span className="truncate">{session.hostName}</span>
                  {session.hostVerified && <VerifiedBadge size={13} />}
                </div>
                <div className="text-[11px] text-white/75 truncate">@{session.hostUsername}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowSupporters(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/55 border border-white/15 text-[#FFD166] text-xs font-bold cursor-pointer"
              >
                <Trophy size={13} /> Top
              </button>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/55 text-white text-xs font-mono-num font-bold">
                <Eye size={12} /> {formatCompactCount(session.viewerCount + heartCount)}
              </span>
              {isHost ? (
                <button
                  type="button"
                  onClick={() => {
                    endLiveBroadcast(session.id);
                    onNavigate({ name: 'LiveDiscovery' });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EF4444] text-white text-xs font-bold cursor-pointer"
                >
                  <PhoneOff size={12} /> End
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowReport(true)}
                  aria-label="Report stream"
                  className="w-8 h-8 rounded-full bg-black/55 text-white/80 flex items-center justify-center cursor-pointer"
                >
                  <Flag size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Gift Goal + Multi-Guest Strip */}
          <div className="relative z-10 p-4 space-y-3 text-white">
            <div className="p-3 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold truncate">{session.title}</span>
                <span className="font-mono-num text-[#FFD166] font-bold shrink-0">
                  {session.giftGoalCurrent.toLocaleString()} / {session.giftGoalTarget.toLocaleString()} coins
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FFD166] to-[#F23868] transition-all"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {session.participants.map((p) => (
                  <div
                    key={p.userId}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-black/60 border border-white/20 text-xs shrink-0"
                  >
                    <CreatorAvatar displayName={p.displayName} size={22} />
                    <span className="font-semibold">@{p.username}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/15 uppercase font-bold">
                      {p.role}
                    </span>
                    {p.micMuted && <MicOff size={12} className="text-[#EF4444]" />}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowStageDialog(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25F4EE] text-black text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users size={13} /> Stage ({session.participants.length}/{session.maxParticipants})
              </button>
            </div>
          </div>
        </div>

        {/* Live Chat & Actions Panel */}
        <div className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex flex-col h-[480px] lg:h-[520px] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between">
            <span className="font-display font-bold text-sm text-[var(--text-primary)]">
              LIVE Room Chat
            </span>
            {!isHost && (
              <button
                type="button"
                onClick={() =>
                  isOnStage ? leaveLiveStage(session.id) : joinLiveStageAsGuest(session.id)
                }
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                  isOnStage
                    ? 'bg-[#EF4444]/15 text-[#EF4444]'
                    : 'bg-[#25F4EE]/15 text-[#25F4EE]'
                }`}
              >
                {isOnStage ? 'Leave Stage' : 'Join Stage'}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`px-3 py-2 rounded-2xl text-xs ${
                  msg.isGift
                    ? 'bg-gradient-to-r from-[#FFD166]/20 to-[#F23868]/20 border border-[#FFD166]/40 text-[var(--text-primary)]'
                    : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)]'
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
            className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-primary)] flex items-center gap-2"
          >
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={`Chat as @${preferences.myUsername}...`}
              className="flex-1 px-3.5 py-2 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => setShowGiftSheet(true)}
              aria-label="Send LIVE Gift"
              className="w-9 h-9 rounded-full bg-[#FFD166]/20 border border-[#FFD166]/45 text-[#FFD166] flex items-center justify-center cursor-pointer shrink-0"
            >
              <Gift size={16} />
            </button>
            <button
              type="button"
              onClick={() => {
                setHeartCount((c) => c + 1);
                showMessage('Sent ❤️ reaction');
              }}
              aria-label="Send Heart"
              className="w-9 h-9 rounded-full bg-[#F23868]/20 border border-[#F23868]/45 text-[#F23868] flex items-center justify-center cursor-pointer shrink-0"
            >
              <Heart size={16} fill="currentColor" />
            </button>
            <button
              type="submit"
              disabled={!chatText.trim()}
              aria-label="Send message"
              className="w-9 h-9 rounded-full bg-[var(--accent)] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      </div>

      <StageRosterModal
        open={showStageDialog}
        session={session}
        onClose={() => setShowStageDialog(false)}
      />
      <SendCoinsBottomSheet
        open={showGiftSheet}
        recipientName={session.hostName}
        recipientUsername={session.hostUsername}
        liveSessionId={session.id}
        onClose={() => setShowGiftSheet(false)}
        onNavigateWallet={() => onNavigate({ name: 'Wallet' })}
      />
      <SupportersBottomSheet
        open={showSupporters}
        sessionId={session.id}
        onClose={() => setShowSupporters(false)}
      />
      <ReportBottomSheet
        open={showReport}
        targetLabel={`LIVE room @${session.hostUsername}`}
        onClose={() => setShowReport(false)}
      />
    </div>
  );
};

/**
 * Redesigned LIVE Creator Page matching the full-bleed dark camera canvas of CreateScreen
 */
const LIVE_FILTER_PRESETS = ['Original', 'Himalayan Crisp', 'Kathmandu Neon', 'Warm Chiya'];

export const GoLivePreviewScreen: React.FC<{
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ onBack, onNavigate }) => {
  const { preferences, startLiveBroadcast, showMessage } = useTikNp();
  const [title, setTitle] = useState('Evening Kathmandu Jam & Q&A');
  const [category, setCategory] = useState('Music');
  const [giftGoal, setGiftGoal] = useState(2500);
  const [filterPreset, setFilterPreset] = useState('Original');
  const [multiGuestEnabled, setMultiGuestEnabled] = useState(true);
  const [mirrored, setMirrored] = useState(true);
  const [cameraReady, setCameraReady] = useState(false);
  const [activeToolDrawer, setActiveToolDrawer] = useState<'none' | 'enhance' | 'goal'>('none');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const enablePreview = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      showMessage('Camera unavailable — ready for simulated LIVE room stage');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setCameraReady(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      showMessage('Camera permission declined — stage cover will be used');
    }
  };

  const stopPreview = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraReady(false);
  };

  const handleGoLive = () => {
    const created = startLiveBroadcast({
      title,
      category,
      giftGoalTarget: giftGoal,
      genreKey: category.toLowerCase(),
    });
    stopPreview();
    onNavigate({ name: 'LiveRoom', sessionId: created.id });
  };

  return (
    <div className="h-full w-full bg-black flex flex-col items-center justify-center overflow-hidden">
      <div className="w-full h-full max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-center lg:gap-8 lg:px-6">
        {/* Full-Bleed Vertical LIVE Creator Stage */}
        <div className="relative w-full max-w-[440px] h-full lg:h-[calc(100%-24px)] bg-[#0A0A0F] lg:rounded-3xl lg:border lg:border-white/15 overflow-hidden shadow-2xl">
          {cameraReady ? (
            <video
              ref={videoRef}
              muted
              playsInline
              className={`w-full h-full object-cover ${mirrored ? '-scale-x-100' : ''} ${getFilterCssClass(filterPreset)}`}
            />
          ) : (
            <img
              src={getGenreCoverUrl(category.toLowerCase())}
              alt="LIVE preview"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover opacity-80 ${getFilterCssClass(filterPreset)}`}
            />
          )}

          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/70 via-transparent to-black/85" />

          {/* Top Bar */}
          <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-4 pt-4">
            <button
              type="button"
              onClick={() => {
                stopPreview();
                onBack();
              }}
              aria-label="Close LIVE Studio"
              className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
            >
              <X size={20} />
            </button>

            <LivePulseBadge label="LIVE STUDIO" />

            <BackendHealthBadge onClick={() => onNavigate({ name: 'BackendCenter' })} />
          </div>

          {/* Floating Setup Card: Title + Category Chips */}
          <div className="absolute top-16 left-4 right-16 z-30 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 p-3.5 text-white space-y-2.5">
            <div className="flex items-center gap-2.5">
              <CreatorAvatar displayName={preferences.myDisplayName} size={36} />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add a title to go LIVE..."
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
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/75 pt-0.5">
              <span className="font-mono-num text-[#FFD166] font-bold">
                Goal: {giftGoal.toLocaleString()} coins
              </span>
              <span>{multiGuestEnabled ? 'Multi-Guest (16 seats)' : 'Solo Stage'}</span>
            </div>
          </div>

          {/* Right Vertical Creator Tool Rail */}
          <div className="absolute right-3 top-28 z-30 flex flex-col items-center gap-3.5 text-white">
            <button
              type="button"
              onClick={() => (cameraReady ? setMirrored((m) => !m) : enablePreview())}
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                {cameraReady ? <FlipHorizontal2 size={18} /> : <Camera size={18} />}
              </span>
              <span className="text-[10px] font-semibold">
                {cameraReady ? 'Flip' : 'Cam'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveToolDrawer(activeToolDrawer === 'enhance' ? 'none' : 'enhance')
              }
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                <Wand2 size={18} className={filterPreset !== 'Original' ? 'text-[#FFD166]' : ''} />
              </span>
              <span className="text-[10px] font-semibold">Enhance</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveToolDrawer(activeToolDrawer === 'goal' ? 'none' : 'goal')}
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                <Target size={18} className="text-[#FFD166]" />
              </span>
              <span className="text-[10px] font-semibold">Goal</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMultiGuestEnabled((v) => !v);
                showMessage(
                  !multiGuestEnabled ? 'Multi-guest stage enabled (16 seats)' : 'Solo stage enabled'
                );
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                <Users size={18} className={multiGuestEnabled ? 'text-[#25F4EE]' : ''} />
              </span>
              <span className="text-[10px] font-semibold">Guests</span>
            </button>
          </div>

          {/* Inline Enhance / Gift Goal Drawer */}
          {activeToolDrawer !== 'none' && (
            <div className="absolute inset-x-4 bottom-36 z-40 rounded-2xl bg-[#14141C]/95 backdrop-blur-md border border-white/15 p-4 text-white space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">
                  {activeToolDrawer === 'enhance' ? 'Broadcast Visual Look' : 'Set LIVE Gift Goal'}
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
                      {preset}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/70">Target Coins</span>
                    <span className="font-mono-num font-bold text-[#FFD166]">
                      {giftGoal.toLocaleString()} coins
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

          {/* Bottom Go LIVE Button + Mode Tabs */}
          <div className="absolute bottom-0 inset-x-0 z-30 pb-5 pt-4 px-5 flex flex-col items-center gap-4 text-white">
            <button
              type="button"
              onClick={handleGoLive}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] text-white font-display font-extrabold text-sm shadow-xl hover:opacity-95 cursor-pointer"
            >
              Go LIVE
            </button>

            <div className="flex items-center gap-6 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  stopPreview();
                  onNavigate({ name: 'Create' });
                }}
                className="pb-1 border-b-2 border-transparent text-white/60 hover:text-white cursor-pointer"
              >
                Camera
              </button>
              <button
                type="button"
                onClick={() => {
                  stopPreview();
                  onNavigate({ name: 'Create' });
                }}
                className="pb-1 border-b-2 border-transparent text-white/60 hover:text-white cursor-pointer"
              >
                Template
              </button>
              <button
                type="button"
                className="pb-1 border-b-2 border-[#F23868] text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Radio size={12} className="text-[#F23868]" /> LIVE
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Companion Checklist Card */}
        <div className="hidden lg:flex flex-col w-80 rounded-3xl bg-[#14141C] border border-white/10 p-5 text-white space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold">LIVE Creator Setup</h2>
            <p className="text-xs text-white/65 mt-1">
              Preview your camera, set a Nepal gift goal, and go LIVE with up to 16 stage guests.
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-white/60">Category</span>
              <span className="font-semibold">{category}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-white/60">Gift Goal</span>
              <span className="font-mono-num font-bold text-[#FFD166]">
                {giftGoal.toLocaleString()} coins
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-white/60">Stage Mode</span>
              <span className="font-semibold text-[#25F4EE]">
                {multiGuestEnabled ? 'Multi-Guest (16)' : 'Solo'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={cameraReady ? stopPreview : enablePreview}
            className="w-full py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Camera size={14} /> {cameraReady ? 'Stop Webcam' : 'Enable Webcam'}
          </button>
          <div className="p-3 rounded-2xl bg-black/40 border border-white/10 text-[11px] text-white/70 flex items-start gap-2">
            <Sparkles size={14} className="text-[#25F4EE] shrink-0 mt-0.5" />
            <span>
              Your stream will also appear in the Home LIVE vertical swipe feed for viewers.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
