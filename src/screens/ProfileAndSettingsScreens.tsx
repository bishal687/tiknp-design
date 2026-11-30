import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart3,
  Bookmark,
  Clapperboard,
  Edit3,
  Eye,
  Film,
  Gift,
  Heart,
  HelpCircle,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Play,
  RotateCcw,
  Send,
  Settings,
  ShieldBan,
  Sparkles,
  Trash2,
  UserCheck,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { AppRoute } from '../types/tiknp';
import {
  EXPENSE_GIFT_PACKAGES,
  formatCompactCount,
  getGenreCoverUrl,
  MY_USER_ID,
  resolveGiftCategory,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import {
  Coin3DBadge,
  CreatorAvatar,
  LivePulseBadge,
  ThemeSelectorRow,
  TikNpEmptyState,
  VerifiedBadge,
} from '../components/CommonComponents';
import {
  ConnectionsBottomSheet,
  HelpGuidelinesDialog,
  ReportBottomSheet,
  SendCoinsBottomSheet,
} from '../components/ModalsAndSheets';

export const ProfileScreen: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({
  onNavigate,
}) => {
  const {
    state,
    preferences,
    myPublishedPosts,
    draftPosts,
    savedPosts,
    likedPosts,
    updateProfile,
    deletePost,
    publishOrSavePost,
  } = useTikNp();

  const [tab, setTab] = useState<'videos' | 'drafts' | 'saved' | 'liked'>('videos');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConnections, setShowConnections] = useState(false);

  const [editName, setEditName] = useState(preferences.myDisplayName);
  const [editUser, setEditUser] = useState(preferences.myUsername);
  const [editBio, setEditBio] = useState(preferences.myBio);
  const [editLocation, setEditLocation] = useState(preferences.myLocation);

  const followingCount = useMemo(
    () => state.creators.filter((c) => c.isFollowing && !c.isBlocked).length,
    [state.creators]
  );

  const totalLikes = useMemo(
    () => myPublishedPosts.reduce((sum, p) => sum + p.likesCount, 0),
    [myPublishedPosts]
  );

  const activePosts =
    tab === 'videos'
      ? myPublishedPosts
      : tab === 'drafts'
        ? draftPosts
        : tab === 'saved'
          ? savedPosts
          : likedPosts;

  const openEdit = () => {
    setEditName(preferences.myDisplayName);
    setEditUser(preferences.myUsername);
    setEditBio(preferences.myBio);
    setEditLocation(preferences.myLocation);
    setShowEditModal(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-24 md:pb-8 space-y-6">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
            @{preferences.myUsername}
          </h1>
          {preferences.privateAccount && <Lock size={14} className="text-[var(--text-secondary)]" />}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Studio' })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <Clapperboard size={14} className="text-[#25F4EE]" /> Studio
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Wallet' })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#FFD166]/15 border border-[#FFD166]/35 text-xs font-bold text-[#FFD166] cursor-pointer"
          >
            <Wallet size={14} />
            <span className="font-mono-num">
              {preferences.hideBalance ? '••••' : preferences.coinBalance.toLocaleString()}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Settings' })}
            aria-label="Settings"
            className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
          >
            <Settings size={16} />
          </button>
        </div>
      </div>

      {/* Identity Card */}
      <div className="p-6 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex flex-col items-center text-center space-y-3 card-3d scene-3d">
        <CreatorAvatar displayName={preferences.myDisplayName} size={84} />
        <div>
          <h2 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
            {preferences.myDisplayName}
          </h2>
          <div className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] mt-0.5">
            <MapPin size={12} /> {preferences.myLocation}
          </div>
        </div>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">{preferences.myBio}</p>

        {/* Stats */}
        <div className="flex items-center justify-center gap-7 py-2">
          <button
            type="button"
            onClick={() => setShowConnections(true)}
            className="text-center cursor-pointer"
          >
            <div className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
              {followingCount}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">Following</div>
          </button>
          <button
            type="button"
            onClick={() => setShowConnections(true)}
            className="text-center cursor-pointer"
          >
            <div className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
              4.2K
            </div>
            <div className="text-xs text-[var(--text-secondary)]">Followers</div>
          </button>
          <div className="text-center">
            <div className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
              {formatCompactCount(totalLikes)}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">Likes</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={openEdit}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Edit3 size={13} /> Edit Profile
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Create' })}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer btn-3d"
          >
            <Video size={13} /> Create Video
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
        {[
          { id: 'videos' as const, label: `Videos (${myPublishedPosts.length})`, icon: <Film size={13} /> },
          { id: 'drafts' as const, label: `Drafts (${draftPosts.length})`, icon: <Edit3 size={13} /> },
          { id: 'saved' as const, label: `Saved (${savedPosts.length})`, icon: <Bookmark size={13} /> },
          { id: 'liked' as const, label: `Liked (${likedPosts.length})`, icon: <Heart size={13} /> },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              tab === t.id
                ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_12px_rgba(242,56,104,0.4)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.icon}
            <span className="hidden sm:inline">{t.label}</span>
            <span className="sm:hidden">{t.id}</span>
          </button>
        ))}
      </div>

      {/* Video Grid */}
      {activePosts.length === 0 ? (
        <TikNpEmptyState
          title={`No ${tab} yet`}
          subtitle={
            tab === 'drafts'
              ? 'Save clips as drafts inside Create Studio to finish editing later.'
              : 'Videos you create, save, or like will appear here.'
          }
          actionLabel="Open Create Studio"
          onAction={() => onNavigate({ name: 'Create' })}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {activePosts.map((post) => (
            <div
              key={post.id}
              className="group relative aspect-[3/4] rounded-2xl overflow-hidden border border-[var(--border-color)] bg-black card-3d"
            >
              <button
                type="button"
                onClick={() => onNavigate({ name: 'VideoDetail', postId: post.id })}
                className="w-full h-full text-left cursor-pointer"
              >
                <img
                  src={getGenreCoverUrl(post.genreKey)}
                  alt={post.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25" />
                <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-mono-num font-bold flex items-center gap-1">
                  <Play size={10} fill="currentColor" /> {formatCompactCount(post.viewsCount)}
                </div>
                <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                  <p className="text-xs font-medium line-clamp-2">{post.caption}</p>
                </div>
              </button>

              {post.creatorId === MY_USER_ID && (
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                  {post.isDraft && (
                    <button
                      type="button"
                      onClick={() =>
                        publishOrSavePost({
                          caption: post.caption,
                          hashtags: post.hashtags,
                          soundTitle: post.soundTitle,
                          soundArtist: post.soundArtist,
                          genreKey: post.genreKey,
                          visibility: 'Public',
                          durationSec: post.durationSec,
                          videoUri: post.videoUri,
                          isDraft: false,
                          existingPostId: post.id,
                        })
                      }
                      className="px-2 py-1 rounded-full bg-[#22C55E] text-white text-[10px] font-bold cursor-pointer"
                    >
                      Publish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deletePost(post.id)}
                    aria-label="Delete post"
                    className="w-7 h-7 rounded-full bg-black/65 text-white hover:text-[#EF4444] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setShowEditModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
                Edit Profile
              </h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={editUser}
                  onChange={(e) => setEditUser(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                updateProfile(editName, editUser, editBio, editLocation);
                setShowEditModal(false);
              }}
              className="w-full py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}

      <ConnectionsBottomSheet
        open={showConnections}
        onClose={() => setShowConnections(false)}
        onOpenCreator={(c) => onNavigate({ name: 'UserProfile', creatorId: c.id })}
      />
    </div>
  );
};

export const UserProfileScreen: React.FC<{
  creatorId: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ creatorId, onBack, onNavigate }) => {
  const {
    state,
    publishedPosts,
    toggleFollow,
    blockCreator,
    unblockCreator,
    openOrCreateConversation,
    sendGiftPackage,
    getCreatorCoinAccount,
  } = useTikNp();

  const creator = state.creators.find((c) => c.id === creatorId);
  const creatorCoinAccount = creator ? getCreatorCoinAccount(creator.username) : null;
  const [showGift, setShowGift] = useState(false);
  const [showReport, setShowReport] = useState(false);

  const creatorGiftStats = useMemo(() => {
    if (!creator) {
      return {
        totalCoins: 0,
        giftCount: 0,
        topCategory: null as string | null,
        targetGender: 'male' as 'female' | 'male',
        packages: EXPENSE_GIFT_PACKAGES.filter((p) => p.targetGender === 'male'),
      };
    }
    const sentToCreator = state.giftHistory.filter(
      (g) =>
        g.direction === 'sent' &&
        g.peerUsername.toLowerCase() === creator.username.toLowerCase()
    );
    const totalCoins = sentToCreator.reduce((s, g) => s + g.coinCost, 0);
    const catCounts: Record<string, number> = {};
    for (const g of sentToCreator) {
      const cat = g.giftCategory ?? resolveGiftCategory(g.giftName, g.coinCost);
      catCounts[cat] = (catCounts[cat] ?? 0) + g.coinCost;
    }
    const topCategory =
      Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    const targetGender: 'female' | 'male' = creator.gender === 'female' ? 'female' : 'male';
    const packages = EXPENSE_GIFT_PACKAGES.filter((p) => p.targetGender === targetGender);
    return {
      totalCoins,
      giftCount: sentToCreator.length,
      topCategory,
      targetGender,
      packages,
    };
  }, [creator, state.giftHistory]);

  if (!creator) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <TikNpEmptyState
          title="Creator Not Found"
          subtitle="This creator profile is unavailable."
          actionLabel="Go Back"
          onAction={onBack}
        />
      </div>
    );
  }

  const posts = publishedPosts.filter((p) => p.creatorId === creator.id);
  const liveSession = state.liveSessions.find(
    (s) => s.hostId === creator.id && !s.isScheduled
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-24 space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowReport(true)}
            className="px-3 py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
          >
            Report
          </button>
          <button
            type="button"
            onClick={() =>
              creator.isBlocked ? unblockCreator(creator.id) : blockCreator(creator.id)
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EF4444]/15 text-[#EF4444] text-xs font-bold cursor-pointer"
          >
            <ShieldBan size={13} /> {creator.isBlocked ? 'Unblock' : 'Block'}
          </button>
        </div>
      </div>

      <div className="p-6 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex flex-col items-center text-center space-y-3 card-3d scene-3d">
        <CreatorAvatar
          displayName={creator.displayName}
          size={86}
          isLive={creator.isLiveNow}
          genreKey={creator.genreKey}
        />
        <div>
          <div className="flex items-center justify-center gap-1.5">
            <h1 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
              {creator.displayName}
            </h1>
            {creator.verified && <VerifiedBadge size={16} />}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            @{creator.username} • {creator.location}
          </div>
          <div className="flex items-center justify-center gap-1.5 mt-1.5 flex-wrap">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                creator.gender === 'female'
                  ? 'bg-[#F23868]/15 text-[#FF7AA2] border border-[#F23868]/35'
                  : 'bg-[#25F4EE]/15 text-[#25F4EE] border border-[#25F4EE]/35'
              }`}
            >
              {creator.gender === 'female'
                ? '♀ Female Creator'
                : creator.gender === 'duo'
                  ? '👥 Co-Ed Duo'
                  : '♂ Male Creator'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-secondary)] capitalize">
              {creator.genreKey}
            </span>
          </div>
        </div>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">{creator.bio}</p>

        <div className="flex items-center gap-7 py-2">
          <div>
            <div className="font-mono-num text-lg font-extrabold">
              {formatCompactCount(creator.followingCount)}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">Following</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-extrabold">
              {formatCompactCount(creator.followersCount)}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">Followers</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-extrabold">
              {formatCompactCount(creator.likesCount)}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">Likes</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => toggleFollow(creator.id)}
            className={`px-5 py-2 rounded-full text-xs font-bold cursor-pointer btn-3d ${
              creator.isFollowing
                ? 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)]'
                : 'bg-[var(--accent)] text-white'
            }`}
          >
            {creator.isFollowing ? 'Following' : 'Follow'}
          </button>
          <button
            type="button"
            onClick={() => {
              const conv = openOrCreateConversation(creator);
              onNavigate({ name: 'ChatThread', conversationId: conv.id });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <MessageCircle size={14} /> Message
          </button>
          <button
            type="button"
            onClick={() => setShowGift(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFD166] text-[#0A0A0F] text-xs font-bold cursor-pointer btn-3d"
          >
            <Gift size={14} /> Send Gift
          </button>
          {liveSession && (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'LiveRoom', sessionId: liveSession.id })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F23868]/15 border border-[#F23868]/40 text-[#F23868] text-xs font-bold cursor-pointer"
            >
              <LivePulseBadge label="Join LIVE" />
            </button>
          )}
        </div>
      </div>

      {/* Creator Expense & Gift Package Match */}
      <div className="p-4 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3 card-3d">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-[#FFD166]" />
            <span className="font-display text-sm font-bold text-[var(--text-primary)]">
              Gift Analysis & Expense Packages ({creator.gender === 'female' ? '♀ Female' : '♂ Male'})
            </span>
          </div>
          <span className="text-xs font-mono-num text-[#FFD166] font-bold">
            {creatorGiftStats.giftCount > 0
              ? `Gifted ${creatorGiftStats.totalCoins.toLocaleString()}🪙 (${creatorGiftStats.topCategory})`
              : 'No gifts sent yet'}
          </span>
        </div>

        {/* Receiver Coin Account Ledger Balance */}
        <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[#22C55E]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Coin3DBadge size={30} />
            <div>
              <div className="text-xs font-bold text-[var(--text-primary)]">
                @{creator.username} Receiver Coin Ledger
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                {creatorCoinAccount
                  ? `${creatorCoinAccount.giftsReceivedCount} gifts received · Gross ${creatorCoinAccount.grossGiftedCoins.toLocaleString()} 🪙`
                  : 'Ready to receive gifts (70% Creator share)'}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono-num text-sm font-extrabold text-[#22C55E]">
              +{(creatorCoinAccount?.netEarnedCoins ?? 0).toLocaleString()} 🪙
            </div>
            <div className="text-[10px] font-mono-num text-[var(--text-secondary)]">
              Net Creator Balance
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {creatorGiftStats.packages.map((pkg) => (
            <div
              key={pkg.id}
              className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex flex-col justify-between gap-2 card-3d"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="text-[10px] font-extrabold uppercase"
                    style={{ color: pkg.accentColor }}
                  >
                    {pkg.expenseBand}
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)]">
                    {pkg.dominantCategory}
                  </span>
                </div>
                <div className="font-display text-xs font-bold text-[var(--text-primary)] mt-1">
                  {pkg.name}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] line-clamp-2 mt-0.5">
                  {pkg.tagline}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  sendGiftPackage({
                    pkg,
                    recipientName: creator.displayName,
                    recipientUsername: creator.username,
                    recipientGender: creator.gender,
                  })
                }
                className="w-full py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer btn-3d"
              >
                <Send size={11} /> Send • {pkg.totalCoins}🪙
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {posts.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => onNavigate({ name: 'VideoDetail', postId: post.id })}
            className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[var(--border-color)] bg-black text-left cursor-pointer card-3d"
          >
            <img
              src={getGenreCoverUrl(post.genreKey)}
              alt={post.caption}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
            <div className="absolute bottom-2.5 inset-x-2.5 text-white">
              <p className="text-xs font-medium line-clamp-2">{post.caption}</p>
            </div>
          </button>
        ))}
      </div>

      <SendCoinsBottomSheet
        open={showGift}
        recipientName={creator.displayName}
        recipientUsername={creator.username}
        recipientGender={creator.gender}
        defaultTier="short_feed"
        onClose={() => setShowGift(false)}
        onNavigateWallet={() => onNavigate({ name: 'Wallet' })}
      />
      <ReportBottomSheet
        open={showReport}
        targetLabel={`@${creator.username}`}
        onClose={() => setShowReport(false)}
      />
    </div>
  );
};

export const CreatorStudioScreen: React.FC<{
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ onBack, onNavigate }) => {
  const { myPublishedPosts, draftPosts, preferences } = useTikNp();

  const totalViews = myPublishedPosts.reduce((s, p) => s + p.viewsCount, 0);
  const totalLikes = myPublishedPosts.reduce((s, p) => s + p.likesCount, 0);
  const weeklyBars = [
    { day: 'Mon', views: 1850 },
    { day: 'Tue', views: 2400 },
    { day: 'Wed', views: 3100 },
    { day: 'Thu', views: 2780 },
    { day: 'Fri', views: 4120 },
    { day: 'Sat', views: 5400 },
    { day: 'Sun', views: Math.max(3800, totalViews % 6500) },
  ];
  const maxVal = Math.max(...weeklyBars.map((b) => b.views));

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-24 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Creator Studio Analytics
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">@{preferences.myUsername}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'Create' })}
          className="px-4 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer btn-3d"
        >
          + New Video
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Views', value: formatCompactCount(totalViews), icon: <Eye size={16} className="text-[#25F4EE]" /> },
          { label: 'Total Likes', value: formatCompactCount(totalLikes), icon: <Heart size={16} className="text-[#F23868]" /> },
          { label: 'Published', value: String(myPublishedPosts.length), icon: <Film size={16} className="text-[#9B5DE5]" /> },
          { label: 'Drafts', value: String(draftPosts.length), icon: <Award size={16} className="text-[#FFD166]" /> },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] card-3d"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">{kpi.label}</span>
              {kpi.icon}
            </div>
            <div className="font-display font-mono-num text-2xl font-extrabold text-[var(--text-primary)] mt-1.5">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* 7-Day Views Bar Chart */}
      <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-4 card-3d">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <BarChart3 size={16} className="text-[#25F4EE]" /> 7-Day Video Reach
          </h2>
          <span className="text-xs font-mono-num text-[#22C55E] font-bold">+18.4% vs last week</span>
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4">
          {weeklyBars.map((b) => {
            const hPct = Math.max(12, Math.round((b.views / maxVal) * 100));
            return (
              <div key={b.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="font-mono-num text-[10px] text-[var(--text-secondary)]">
                  {formatCompactCount(b.views)}
                </span>
                <div
                  className="w-full max-w-[36px] rounded-t-xl bg-gradient-to-t from-[#F23868] to-[#25F4EE] transition-all"
                  style={{ height: `${hPct}%` }}
                />
                <span className="text-[11px] font-semibold text-[var(--text-primary)]">{b.day}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const SettingsScreen: React.FC<{
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ onBack, onNavigate }) => {
  const {
    preferences,
    updatePrivacyAndPrefs,
    signOut,
    resetDemoData,
  } = useTikNp();
  const [showHelp, setShowHelp] = useState(false);

  const toggleItems: { key: keyof typeof preferences; label: string; desc: string }[] = [
    { key: 'privateAccount', label: 'Private Account', desc: 'Only approved followers can watch your videos' },
    { key: 'allowComments', label: 'Allow Comments', desc: 'Let viewers comment on your short videos' },
    { key: 'allowDuets', label: 'Allow Duets & Stitch', desc: 'Permit creators to remix your clips' },
    { key: 'showActivityStatus', label: 'Show Online Status', desc: 'Display active indicator in Inbox threads' },
    { key: 'pushLikes', label: 'Likes Alerts', desc: 'Notify when creators like your videos' },
    { key: 'pushComments', label: 'Comment Replies', desc: 'Notify on new threaded replies' },
    { key: 'pushLive', label: 'LIVE Broadcast Alerts', desc: 'Alert when followed Nepal creators go LIVE' },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 pb-24 space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft size={16} />
        </button>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Settings & Privacy
        </h1>
      </div>

      {/* Theme Appearance */}
      <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3">
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          Appearance Theme
        </div>
        <ThemeSelectorRow />
      </div>

      {/* Language & Account */}
      <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Account Status</div>
            <div className="text-xs text-[var(--text-secondary)]">
              {preferences.isGuest
                ? 'Guest Preview Mode'
                : `Signed in as ${preferences.authEmail || `@${preferences.myUsername}`}`}
            </div>
          </div>
          <UserCheck size={18} className="text-[#25F4EE]" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
            App Language
          </label>
          <select
            value={preferences.language}
            onChange={(e) => updatePrivacyAndPrefs({ language: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
          >
            <option value="English (Nepal)">English (Nepal)</option>
            <option value="नेपाली (Nepali)">नेपाली (Nepali)</option>
            <option value="Newari / Nepal Bhasa">Newari / Nepal Bhasa</option>
          </select>
        </div>
      </div>

      {/* Privacy & Notification Toggles */}
      <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3">
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          Privacy & Notifications
        </div>
        <div className="space-y-2.5">
          {toggleItems.map((item) => {
            const checked = Boolean(preferences[item.key]);
            return (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)]">{item.label}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    updatePrivacyAndPrefs({ [item.key]: e.target.checked } as Partial<typeof preferences>)
                  }
                  className="w-4 h-4 accent-[#F23868]"
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'BackendCenter' })}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#25F4EE] cursor-pointer"
        >
          <Activity size={15} className="text-[#25F4EE]" /> Backend & Ports Center
        </button>
        <button
          type="button"
          onClick={() => setShowHelp(true)}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
        >
          <HelpCircle size={15} className="text-[#FFD166]" /> Guidelines & Help
        </button>
        <button
          type="button"
          onClick={resetDemoData}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw size={15} /> Reset Demo Data
        </button>
        <button
          type="button"
          onClick={() => {
            signOut();
            onNavigate({ name: 'Auth' });
          }}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-xs font-bold text-[#EF4444] cursor-pointer"
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      <HelpGuidelinesDialog open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
};
