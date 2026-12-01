import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart3,
  BatteryCharging,
  Bookmark,
  Clapperboard,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Film,
  Gift,
  Globe,
  Heart,
  HelpCircle,
  Languages,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  PauseCircle,
  Play,
  RotateCcw,
  Send,
  Settings,
  Share2,
  ShieldBan,
  Sparkles,
  Trash2,
  UserCheck,
  Vibrate,
  Video,
  Volume2,
  Wallet,
  X,
  Youtube,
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
import { ShareSheetModal, ShareTargetPayload } from '../components/ShareSheetModal';
import { CreatorInsightsD3 } from '../components/CreatorInsightsD3';
import { PWAInstallButton } from '../components/PWAComponents';
import { triggerHaptic, usePowerEfficiency } from '../services/tiknpEffects';
import { formatT, translateCategory, useTikNpI18n } from '../i18n/translations';

function ensureSafeHttpUrl(url?: string): string | null {
  const clean = url?.trim();
  if (!clean) return null;
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean}`;
}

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
  const { t } = useTikNpI18n();

  const [tab, setTab] = useState<'videos' | 'drafts' | 'saved' | 'liked'>('videos');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConnections, setShowConnections] = useState(false);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);

  const [editName, setEditName] = useState(preferences.myDisplayName);
  const [editUser, setEditUser] = useState(preferences.myUsername);
  const [editBio, setEditBio] = useState(preferences.myBio);
  const [editLocation, setEditLocation] = useState(preferences.myLocation);
  const [editFacebook, setEditFacebook] = useState(preferences.myFacebookUrl ?? '');
  const [editYoutube, setEditYoutube] = useState(preferences.myYoutubeUrl ?? '');
  const [editWebsite, setEditWebsite] = useState(preferences.myWebsiteUrl ?? '');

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
    setEditFacebook(preferences.myFacebookUrl ?? '');
    setEditYoutube(preferences.myYoutubeUrl ?? '');
    setEditWebsite(preferences.myWebsiteUrl ?? '');
    setShowEditModal(true);
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 pb-24 md:pb-8 space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="font-display text-xl font-extrabold text-[var(--text-primary)] truncate">
            @{preferences.myUsername}
          </h1>
          {preferences.privateAccount && <Lock size={14} className="text-[var(--text-secondary)] shrink-0" />}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Studio' })}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3 py-2 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <Clapperboard size={14} className="text-[#25F4EE]" /> {t.profileStudio}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Wallet' })}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3 py-2 rounded-full bg-[#FFD166]/15 border border-[#FFD166]/35 text-xs font-bold text-[#FFD166] cursor-pointer"
          >
            <Wallet size={14} />
            <span className="font-mono-num">
              {preferences.hideBalance ? '••••' : preferences.coinBalance.toLocaleString()}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Settings' })}
            aria-label={t.settings}
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <Settings size={16} />
          </button>
        </div>
      </div>

      {/* Identity Card */}
      <div className="p-6 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] flex flex-col items-center text-center space-y-3 card-3d scene-3d">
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

        {/* Clickable Social Links */}
        {(preferences.myFacebookUrl || preferences.myYoutubeUrl || preferences.myWebsiteUrl) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
            {ensureSafeHttpUrl(preferences.myFacebookUrl) && (
              <a
                href={ensureSafeHttpUrl(preferences.myFacebookUrl)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1877F2]/15 border border-[#1877F2]/35 text-[11px] font-bold text-[#60A5FA] hover:opacity-85"
              >
                📘 {t.socialFacebook} <ExternalLink size={10} />
              </a>
            )}
            {ensureSafeHttpUrl(preferences.myYoutubeUrl) && (
              <a
                href={ensureSafeHttpUrl(preferences.myYoutubeUrl)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/35 text-[11px] font-bold text-[#F87171] hover:opacity-85"
              >
                <Youtube size={12} /> {t.socialYouTube} <ExternalLink size={10} />
              </a>
            )}
            {ensureSafeHttpUrl(preferences.myWebsiteUrl) && (
              <a
                href={ensureSafeHttpUrl(preferences.myWebsiteUrl)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#25F4EE]/15 border border-[#25F4EE]/35 text-[11px] font-bold text-[#25F4EE] hover:opacity-85"
              >
                <Globe size={11} /> {t.socialWebsite} <ExternalLink size={10} />
              </a>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="flex items-center justify-center gap-4 sm:gap-7 py-2">
          <button
            type="button"
            onClick={() => setShowConnections(true)}
            className="text-center cursor-pointer"
          >
            <div className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
              {followingCount}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">{t.following}</div>
          </button>
          <button
            type="button"
            onClick={() => setShowConnections(true)}
            className="text-center cursor-pointer"
          >
            <div className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
              4.2K
            </div>
            <div className="text-xs text-[var(--text-secondary)]">{t.followers}</div>
          </button>
          <div className="text-center">
            <div className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
              {formatCompactCount(totalLikes)}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">{t.feedLike}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={openEdit}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer btn-3d"
          >
            <Edit3 size={13} /> {t.profileEdit}
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('button3d', preferences.hapticsEnabled);
              setShareTarget({
                kind: 'profile',
                id: MY_USER_ID,
                title: `${preferences.myDisplayName} (@${preferences.myUsername})`,
                subtitle: preferences.myBio,
                shareUrl: `https://tiknp.app/@${preferences.myUsername}`,
              });
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-4 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#25F4EE] cursor-pointer btn-3d"
          >
            <Share2 size={13} className="text-[#25F4EE]" /> {t.profileShareProfile}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Create' })}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-5 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer btn-3d"
          >
            <Video size={13} /> {t.createShortTitle}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
        {[
          { id: 'videos' as const, shortLabel: t.profilePostsTab, label: `${t.profilePostsTab} (${myPublishedPosts.length})`, icon: <Film size={13} /> },
          { id: 'drafts' as const, shortLabel: t.profileDraftsTab, label: `${t.profileDraftsTab} (${draftPosts.length})`, icon: <Edit3 size={13} /> },
          { id: 'saved' as const, shortLabel: t.profileSavedTab, label: `${t.profileSavedTab} (${savedPosts.length})`, icon: <Bookmark size={13} /> },
          { id: 'liked' as const, shortLabel: t.profileLikedTab, label: `${t.profileLikedTab} (${likedPosts.length})`, icon: <Heart size={13} /> },
        ].map((tabItem) => (
          <button
            key={tabItem.id}
            type="button"
            onClick={() => setTab(tabItem.id)}
            className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              tab === tabItem.id
                ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_12px_rgba(242,56,104,0.4)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tabItem.icon}
            <span className="hidden sm:inline">{tabItem.label}</span>
            <span className="sm:hidden">{tabItem.shortLabel}</span>
          </button>
        ))}
      </div>

      {/* Video Grid */}
      {activePosts.length === 0 ? (
        <TikNpEmptyState
          title={t.profileNoPosts}
          subtitle={tab === 'drafts' ? t.profileDraftsEmptySub : t.profilePostsEmptySub}
          actionLabel={t.profileOpenStudio}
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
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1">
                  <span className="px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-mono-num font-bold flex items-center gap-1">
                    <Play size={10} fill="currentColor" /> {formatCompactCount(post.viewsCount)}
                  </span>
                  {post.isTemporary && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#FFD166] text-[#090612] text-[9px] font-black inline-flex items-center gap-0.5">
                      <Clock size={9} /> 24h
                    </span>
                  )}
                </div>
                <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                  <p className="text-xs font-medium line-clamp-2">{post.caption}</p>
                </div>
              </button>

              {post.creatorId === MY_USER_ID && (
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'Create', editPostId: post.id })}
                    aria-label={t.editVideoBtn}
                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-full bg-black/70 border border-white/20 text-white hover:border-[#25F4EE] hover:text-[#25F4EE] text-[10px] font-bold cursor-pointer"
                  >
                    <Edit3 size={11} />
                    <span>{t.editVideoBtn}</span>
                  </button>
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
                          filterPreset: post.filterPreset,
                          textOverlay: post.textOverlay,
                          isDraft: false,
                          existingPostId: post.id,
                        })
                      }
                      className="min-h-[32px] px-2.5 py-1 rounded-full bg-[#22C55E] text-white text-[10px] font-bold cursor-pointer"
                    >
                      {t.profilePublishBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deletePost(post.id)}
                    aria-label={t.profileDeletePost}
                    className="w-8 h-8 rounded-full bg-black/65 text-white hover:text-[#EF4444] flex items-center justify-center cursor-pointer"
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
      {showEditModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 p-4"
            onClick={() => setShowEditModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 space-y-4 shadow-2xl gift-pop-3d"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
                  {t.profileEdit}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  aria-label={t.close}
                  className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {t.authDisplayName}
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
                    {t.authUsername}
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
                    {t.profileLocationLabel}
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
                    {t.profileBioLabel}
                  </label>
                  <textarea
                    rows={2}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {t.profileFacebookLabel}
                  </label>
                  <input
                    type="url"
                    value={editFacebook}
                    onChange={(e) => setEditFacebook(e.target.value)}
                    placeholder={t.profileFacebookPlaceholder}
                    className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {t.profileYouTubeLabel}
                  </label>
                  <input
                    type="url"
                    value={editYoutube}
                    onChange={(e) => setEditYoutube(e.target.value)}
                    placeholder={t.profileYoutubePlaceholder}
                    className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {t.profileWebsiteLabel}
                  </label>
                  <input
                    type="url"
                    value={editWebsite}
                    onChange={(e) => setEditWebsite(e.target.value)}
                    placeholder={t.profileWebsitePlaceholder}
                    className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('button3d', preferences.hapticsEnabled);
                  updateProfile(editName, editUser, editBio, editLocation, {
                    facebookUrl: editFacebook,
                    youtubeUrl: editYoutube,
                    websiteUrl: editWebsite,
                  });
                  setShowEditModal(false);
                }}
                className="w-full py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer btn-3d"
              >
                {t.save}
              </button>
            </div>
          </div>,
          document.body
        )}

      <ConnectionsBottomSheet
        open={showConnections}
        onClose={() => setShowConnections(false)}
        onOpenCreator={(c) => onNavigate({ name: 'UserProfile', creatorId: c.id })}
      />
      <ShareSheetModal target={shareTarget} onClose={() => setShareTarget(null)} />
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
    preferences,
    publishedPosts,
    toggleFollow,
    blockCreator,
    unblockCreator,
    openOrCreateConversation,
    sendGiftPackage,
    getCreatorCoinAccount,
  } = useTikNp();
  const { t } = useTikNpI18n();

  const creator = state.creators.find((c) => c.id === creatorId);
  const creatorCoinAccount = creator ? getCreatorCoinAccount(creator.username) : null;
  const [showGift, setShowGift] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);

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
          title={t.profileCreatorNotFound}
          subtitle={t.profileCreatorNotFoundSub}
          actionLabel={t.back}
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
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 pb-24 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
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
            {t.profileReport}
          </button>
          <button
            type="button"
            onClick={() =>
              creator.isBlocked ? unblockCreator(creator.id) : blockCreator(creator.id)
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EF4444]/15 text-[#EF4444] text-xs font-bold cursor-pointer"
          >
            <ShieldBan size={13} />{' '}
            {creator.isBlocked ? t.profileUnblock : t.profileBlock}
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
                ? t.sendGiftGenderFemale
                : creator.gender === 'duo'
                  ? t.sendGiftGenderDuo
                  : t.sendGiftGenderMale}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-secondary)] capitalize">
              {creator.genreKey}
            </span>
          </div>
        </div>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">{creator.bio}</p>

        {/* Creator Social Links */}
        {(creator.facebookUrl || creator.youtubeUrl || creator.websiteUrl) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
            {ensureSafeHttpUrl(creator.facebookUrl) && (
              <a
                href={ensureSafeHttpUrl(creator.facebookUrl)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1877F2]/15 border border-[#1877F2]/35 text-[11px] font-bold text-[#60A5FA]"
              >
                📘 {t.socialFacebook} <ExternalLink size={10} />
              </a>
            )}
            {ensureSafeHttpUrl(creator.youtubeUrl) && (
              <a
                href={ensureSafeHttpUrl(creator.youtubeUrl)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/35 text-[11px] font-bold text-[#F87171]"
              >
                <Youtube size={12} /> {t.socialYouTube} <ExternalLink size={10} />
              </a>
            )}
            {ensureSafeHttpUrl(creator.websiteUrl) && (
              <a
                href={ensureSafeHttpUrl(creator.websiteUrl)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#25F4EE]/15 border border-[#25F4EE]/35 text-[11px] font-bold text-[#25F4EE]"
              >
                <Globe size={11} /> {t.socialWebsite} <ExternalLink size={10} />
              </a>
            )}
          </div>
        )}

        <div className="flex items-center gap-4 sm:gap-7 py-2">
          <div>
            <div className="font-mono-num text-lg font-extrabold">
              {formatCompactCount(creator.followingCount)}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">{t.following}</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-extrabold">
              {formatCompactCount(creator.followersCount)}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">{t.followers}</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-extrabold">
              {formatCompactCount(creator.likesCount)}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">{t.feedLike}</div>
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
            {creator.isFollowing ? t.following : t.follow}
          </button>
          <button
            type="button"
            onClick={() => {
              const conv = openOrCreateConversation(creator);
              onNavigate({ name: 'ChatThread', conversationId: conv.id });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <MessageCircle size={14} /> {t.profileMessage}
          </button>
          <button
            type="button"
            onClick={() => setShowGift(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFD166] text-[#0A0A0F] text-xs font-bold cursor-pointer btn-3d"
          >
            <Gift size={14} /> {t.feedSendGift}
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('button3d', preferences.hapticsEnabled);
              setShareTarget({
                kind: 'profile',
                id: creator.id,
                title: `${creator.displayName} (@${creator.username})`,
                subtitle: creator.bio,
                shareUrl: `https://tiknp.app/@${creator.username}`,
              });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#25F4EE] cursor-pointer btn-3d"
          >
            <Share2 size={13} className="text-[#25F4EE]" /> {t.feedShare}
          </button>
          {liveSession && (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'LiveRoom', sessionId: liveSession.id })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F23868]/15 border border-[#F23868]/40 text-[#F23868] text-xs font-bold cursor-pointer"
            >
              <LivePulseBadge label={t.feedWatchLive} />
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
              {t.walletPackagesTitle} ({creator.gender === 'female' ? t.catalogFemale : t.catalogMale})
            </span>
          </div>
          <span className="text-xs font-mono-num text-[#FFD166] font-bold">
            {creatorGiftStats.giftCount > 0
              ? formatT(t.profileGiftedSummary, {
                  amount: creatorGiftStats.totalCoins.toLocaleString(),
                  category: translateCategory(creatorGiftStats.topCategory ?? '', t),
                })
              : t.profileNoGiftsSent}
          </span>
        </div>

        {/* Receiver Coin Account Ledger Balance */}
        <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[#22C55E]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Coin3DBadge size={30} />
            <div>
              <div className="text-xs font-bold text-[var(--text-primary)]">
                @{creator.username} {t.profileCoinLedger}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                {creatorCoinAccount
                  ? `${creatorCoinAccount.giftsReceivedCount} ${t.gifts} · ${creatorCoinAccount.grossGiftedCoins.toLocaleString()} 🪙`
                  : t.profileReadyToReceiveSub}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono-num text-sm font-extrabold text-[#22C55E]">
              +{(creatorCoinAccount?.netEarnedCoins ?? 0).toLocaleString()} 🪙
            </div>
            <div className="text-[10px] font-mono-num text-[var(--text-secondary)]">
              {t.earningsNetCoins}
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
                    {translateCategory(pkg.dominantCategory, t)}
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
                <Send size={11} /> {t.send} • {pkg.totalCoins}🪙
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
      <ShareSheetModal target={shareTarget} onClose={() => setShareTarget(null)} />
    </div>
  );
};

export const CreatorStudioScreen: React.FC<{
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ onBack, onNavigate }) => {
  const { myPublishedPosts, draftPosts, preferences } = useTikNp();
  const { t } = useTikNpI18n();

  const totalViews = myPublishedPosts.reduce((s, p) => s + p.viewsCount, 0);
  const totalLikes = myPublishedPosts.reduce((s, p) => s + p.likesCount, 0);
  const weeklyBars = [
    { day: t.dayMon, views: 1850 },
    { day: t.dayTue, views: 2400 },
    { day: t.dayWed, views: 3100 },
    { day: t.dayThu, views: 2780 },
    { day: t.dayFri, views: 4120 },
    { day: t.daySat, views: 5400 },
    { day: t.daySun, views: Math.max(3800, totalViews % 6500) },
  ];
  const maxVal = Math.max(...weeklyBars.map((b) => b.views));

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 pb-24 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
              {t.studioTitle}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">@{preferences.myUsername}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'Create' })}
          className="px-4 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer btn-3d"
        >
          + {t.createShortTitle}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: t.profileTotalViews, value: formatCompactCount(totalViews), icon: <Eye size={16} className="text-[#25F4EE]" /> },
          { label: t.profileTotalLikes, value: formatCompactCount(totalLikes), icon: <Heart size={16} className="text-[#F23868]" /> },
          { label: t.profilePublished, value: String(myPublishedPosts.length), icon: <Film size={16} className="text-[#9B5DE5]" /> },
          { label: t.profileDraftsTab, value: String(draftPosts.length), icon: <Award size={16} className="text-[#FFD166]" /> },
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
            <BarChart3 size={16} className="text-[#25F4EE]" /> {t.profile7DayReach}
          </h2>
          <span className="text-xs font-mono-num text-[#22C55E] font-bold">
            {t.profileReachDelta}
          </span>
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

      {/* D3 Creator Insights Dashboard */}
      <CreatorInsightsD3 totalViews={totalViews} />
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
    deactivateAccountTemporarily,
    permanentlyDeleteAccount,
  } = useTikNp();
  const { t, isNe } = useTikNpI18n();
  const [showHelp, setShowHelp] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const { isPowerSaving, lowBatteryTriggered, batteryPct, batterySupported } = usePowerEfficiency(
    preferences.powerEfficiencyAuto,
    preferences.powerEfficiencyForced
  );

  const toggleItems: { key: keyof typeof preferences; label: string; desc: string }[] = [
    { key: 'privateAccount', label: t.settingsPrivateAcc, desc: t.settingsPrivateAccShort },
    { key: 'allowComments', label: t.settingsAllowComments, desc: t.settingsAllowCommentsShort },
    { key: 'allowDuets', label: t.settingsAllowDuets, desc: t.settingsAllowDuetsShort },
    { key: 'allowDownloads', label: t.settingsAllowDownloads, desc: t.settingsAllowDownloadsShort },
    { key: 'showActivityStatus', label: t.settingsShowActivity, desc: t.settingsShowActivityShort },
    { key: 'pushLikes', label: t.settingsPushLikes, desc: t.settingsPushLikesShort },
    { key: 'pushComments', label: t.settingsPushComments, desc: t.settingsPushCommentsShort },
    { key: 'pushLive', label: t.settingsPushLive, desc: t.settingsPushLiveDesc },
  ];

  const handleLanguageToggle = (targetLang: 'English (Nepal)' | 'नेपाली (Nepali)') => {
    triggerHaptic('button3d', preferences.hapticsEnabled);
    updatePrivacyAndPrefs({ language: targetLang });
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 pb-24 space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft size={16} />
        </button>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
          {t.settingsTitle}
        </h1>
      </div>

      {/* Theme Appearance */}
      <div className="p-5 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3 card-3d">
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          {t.themeAppearance}
        </div>
        <ThemeSelectorRow />
      </div>

      {/* 3D Animated Language Switcher & Account Status */}
      <div className="p-5 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-4 card-3d">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">
              {t.settingsAccountSection}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {preferences.accountStatus === 'deactivated_temp'
                ? t.deactivatedBanner
                : preferences.isGuest
                  ? t.guestPreview
                  : `${t.signedIn}: ${preferences.authEmail || `@${preferences.myUsername}`}`}
            </div>
          </div>
          <UserCheck size={18} className="text-[#25F4EE]" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <Languages size={14} className="text-[#25F4EE]" /> {t.languageLabel}
            </span>
            <span className="text-[11px] font-semibold text-[#FFD166]">
              {isNe ? t.settingsLanguageActiveNe : t.settingsLanguageActiveEn}
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">{t.settingsLanguageHint}</p>

          {/* 3D Animated Switcher Pill */}
          <div className="relative grid grid-cols-2 p-1 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] shadow-inner">
            <div
              className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-xl bg-gradient-to-r from-[#F23868] to-[#9B5DE5] shadow-[0_6px_16px_rgba(242,56,104,0.4)] transition-transform duration-300 ease-out ${
                isNe ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <button
              type="button"
              onClick={() => handleLanguageToggle('English (Nepal)')}
              className={`relative z-10 py-2.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                !isNe ? 'text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              🇬🇧 {t.settingsLanguageEnglish}
            </button>
            <button
              type="button"
              onClick={() => handleLanguageToggle('नेपाली (Nepali)')}
              className={`relative z-10 py-2.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                isNe ? 'text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              🇳🇵 {t.settingsLanguageNepali}
            </button>
          </div>
        </div>
      </div>

      {/* App & Offline PWA Install */}
      <div className="p-5 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3 card-3d">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-display font-bold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
              <Download size={15} className="text-[#25F4EE]" /> {t.settingsPwaTitle}
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {t.settingsPwaDesc}
            </p>
          </div>
        </div>
        <PWAInstallButton />
      </div>

      {/* Power-Efficiency Mode, Haptics & Spatial Audio */}
      <div className="p-5 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3 card-3d">
        <div className="flex items-center justify-between">
          <div className="font-display font-bold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
            <BatteryCharging size={16} className="text-[#22C55E]" /> {t.settingsPowerSection}
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold font-mono-num ${
              isPowerSaving
                ? 'bg-[#FFD166]/20 text-[#FFD166]'
                : 'bg-[#22C55E]/20 text-[#22C55E]'
            }`}
          >
            {isPowerSaving ? t.settingsPowerEcoBadge : t.settingsPowerFullBadge}
            {batterySupported ? ` · ${batteryPct}%` : ''}
          </span>
        </div>
        {lowBatteryTriggered && (
          <div className="text-[11px] text-[#FFD166]">{t.settingsLowBatteryThrottle}</div>
        )}

        <div className="space-y-2">
          <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[var(--text-primary)]">
                {t.settingsPowerAuto}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {t.settingsPowerAutoDesc}
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.powerEfficiencyAuto}
              onChange={(e) => updatePrivacyAndPrefs({ powerEfficiencyAuto: e.target.checked })}
              className="w-4 h-4 accent-[#22C55E]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[var(--text-primary)]">
                {t.settingsPowerManual}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {t.settingsPowerManualDesc}
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.powerEfficiencyForced}
              onChange={(e) => updatePrivacyAndPrefs({ powerEfficiencyForced: e.target.checked })}
              className="w-4 h-4 accent-[#FFD166]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] cursor-pointer">
            <div className="flex items-center gap-2">
              <Vibrate size={15} className="text-[#F23868] shrink-0" />
              <div>
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  {t.settingsHapticsToggle}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {t.settingsHapticsDesc}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.hapticsEnabled}
              onChange={(e) => updatePrivacyAndPrefs({ hapticsEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#F23868]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] cursor-pointer">
            <div className="flex items-center gap-2">
              <Volume2 size={15} className="text-[#25F4EE] shrink-0" />
              <div>
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  {t.settingsAudioToggle}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {t.settingsAudioDesc}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.soundEffectsEnabled}
              onChange={(e) => updatePrivacyAndPrefs({ soundEffectsEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#25F4EE]"
            />
          </label>
        </div>
      </div>

      {/* Privacy & TikTok Settings Toggles */}
      <div className="p-5 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3 card-3d">
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          {t.settingsPrivacySection}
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

          {/* Screen Time Reminder Limit */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
            <div className="flex items-center gap-2">
              <Clock size={15} className="text-[#9B5DE5] shrink-0" />
              <div>
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  {t.settingsScreenTimeLabel}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {t.settingsScreenTimeSub}
                </div>
              </div>
            </div>
            <select
              value={preferences.screenTimeLimitMin}
              onChange={(e) => updatePrivacyAndPrefs({ screenTimeLimitMin: Number(e.target.value) })}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold"
            >
              <option value={0}>{t.settingsScreenTimeOff}</option>
              <option value={30}>{formatT(t.settingsScreenTimeMin, { min: 30 })}</option>
              <option value={60}>{formatT(t.settingsScreenTimeMin, { min: 60 })}</option>
              <option value={90}>{formatT(t.settingsScreenTimeMin, { min: 90 })}</option>
              <option value={120}>{formatT(t.settingsScreenTimeMin, { min: 120 })}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Account Lifecycle: Temporary Deactivate vs Permanent Delete */}
      <div className="p-5 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[#EF4444]/30 space-y-3 card-3d">
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          {t.settingsSafetySection}
        </div>
        <p className="text-xs text-[var(--text-secondary)]">{t.settingsSafetySub}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {preferences.accountStatus === 'deactivated_temp' ? (
            <button
              type="button"
              onClick={() => updatePrivacyAndPrefs({ accountStatus: 'active' })}
              className="flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-xs font-bold text-[#22C55E] cursor-pointer"
            >
              <UserCheck size={14} /> {t.settingsReactivate}
            </button>
          ) : (
            <button
              type="button"
              onClick={deactivateAccountTemporarily}
              className="flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-[#FFD166]/15 border border-[#FFD166]/40 text-xs font-bold text-[#FFD166] cursor-pointer"
            >
              <PauseCircle size={14} /> {t.settingsDeactivate}
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-xs font-bold text-[#EF4444] cursor-pointer"
          >
            <Trash2 size={14} /> {t.settingsDeletePerm}
          </button>
        </div>

        {confirmDeleteOpen && (
          <div className="p-3.5 rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/40 space-y-2.5">
            <div className="text-xs font-bold text-[#EF4444]">
              {t.settingsDeleteConfirmFull}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-3.5 py-1.5 rounded-full bg-[var(--bg-primary)] text-xs font-bold cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  permanentlyDeleteAccount();
                  onNavigate({ name: 'Auth' });
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#EF4444] text-white text-xs font-extrabold cursor-pointer"
              >
                {t.settingsDeleteForever}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'BackendCenter' })}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#25F4EE] cursor-pointer"
        >
          <Activity size={15} className="text-[#25F4EE]" /> {t.backendTitle}
        </button>
        <button
          type="button"
          onClick={() => setShowHelp(true)}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
        >
          <HelpCircle size={15} className="text-[#FFD166]" /> {t.settingsGuidelines}
        </button>
        <button
          type="button"
          onClick={resetDemoData}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <RotateCcw size={15} /> {t.settingsResetDemo}
        </button>
        <button
          type="button"
          onClick={() => {
            signOut();
            onNavigate({ name: 'Auth' });
          }}
          className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-xs font-bold text-[#EF4444] cursor-pointer"
        >
          <LogOut size={15} /> {t.settingsSignOut}
        </button>
      </div>

      <HelpGuidelinesDialog open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
};
