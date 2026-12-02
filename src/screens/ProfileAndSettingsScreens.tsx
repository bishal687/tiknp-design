import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  Award,
  BarChart3,
  BatteryCharging,
  Bookmark,
  ChevronRight,
  Clapperboard,
  Clock,
  Crown,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Film,
  Globe,
  Heart,
  HelpCircle,
  Languages,
  ListVideo,
  Lock,
  LogOut,
  MapPin,
  Moon,
  PauseCircle,
  Play,
  Radio,
  Repeat2,
  RotateCcw,
  Search,
  Send,
  Settings,
  Share2,
  ShieldBan,
  ShieldCheck,
  Sliders,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  UserCheck,
  Video,
  Vibrate,
  Volume2,
  Wallet,
  X,
  Youtube,
  Briefcase,
  Compass,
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
import { useFrontendGaps } from '../context/FrontendGapsContext';
import {
  Coin3DBadge,
  CreatorAvatar,
  LivePulseBadge,
  ThemeSelectorRow,
  TikNpEmptyState,
} from '../components/CommonComponents';
import { CreatorCard } from '../components/creator/CreatorCard';
import {
  ConnectionsBottomSheet,
  HelpGuidelinesDialog,
  ReportBottomSheet,
  SendCoinsBottomSheet,
} from '../components/ModalsAndSheets';
import { ShareSheetModal, ShareTargetPayload } from '../components/ShareSheetModal';
import { CreatorInsightsD3 } from '../components/CreatorInsightsD3';
import { PWAInstallButton } from '../components/PWAComponents';
import { PlaylistsGridSection } from '../components/PlaylistSuite';
import { FeedPersonalizationModal } from '../components/SafetyWellbeingAndEconomySuite';
import { TikNpButton, TikNpIconButton, TikNpPageHeader, TikNpStatusBanner } from '../components/DesignSystem';
import { triggerHaptic, usePowerEfficiency } from '../services/tiknpEffects';
import { formatT, translateCategory, useTikNpI18n } from '../i18n/translations';
import { formatBikramSambatDate, getNepaliTimeContext } from '../utils/nepaliCalendar';
import { useI18n } from '../i18n/I18nContext';
import {
  ENGLISH_LANGUAGE_OPTION,
  NEPAL_LOCAL_LANGUAGES,
  REGISTERED_I18N_LOCALES,
  findLanguageByCode,
  formatLanguageLabel,
  formatSpeakerCount,
} from '../i18n/nepalLanguages';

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
  const { repostedPostIds, playlists, stories, openStoryViewer } = useFrontendGaps();
  const { t, locale } = useTikNpI18n();

  const [tab, setTab] = useState<
    'videos' | 'drafts' | 'saved' | 'liked' | 'reposts' | 'playlists' | 'live_history' | 'badges'
  >('videos');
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

  const repostedPosts = useMemo(
    () => state.posts.filter((p) => !p.isDraft && repostedPostIds.includes(p.id)),
    [state.posts, repostedPostIds]
  );

  const highlightAndArchivedStories = useMemo(
    () => stories.filter((s) => s.isHighlighted || s.isArchived),
    [stories]
  );

  const activePosts =
    tab === 'videos'
      ? myPublishedPosts
      : tab === 'drafts'
        ? draftPosts
        : tab === 'saved'
          ? savedPosts
          : tab === 'liked'
            ? likedPosts
            : tab === 'reposts'
              ? repostedPosts
              : [];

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
    <div className="tiknp-page-container space-y-6">
      {/* Header Toolbar */}
      <TikNpPageHeader
        title={`@${preferences.myUsername}`}
        subtitle={`${preferences.myDisplayName} · ${preferences.myLocation}`}
        metaText={formatBikramSambatDate(locale)}
        actions={
          <>
            {preferences.privateAccount && (
              <Lock size={15} className="text-[var(--text-secondary)] shrink-0 mr-1" />
            )}
            <TikNpButton
              size="sm"
              variant="secondary"
              onClick={() => onNavigate({ name: 'Studio' })}
            >
              <Clapperboard size={14} className="text-[#25F4EE]" /> {t.profileStudio}
            </TikNpButton>
            <TikNpButton
              size="sm"
              variant="gold"
              onClick={() => onNavigate({ name: 'Wallet' })}
            >
              <Wallet size={14} />
              <span className="font-mono-num">
                {preferences.hideBalance ? '••••' : preferences.coinBalance.toLocaleString()}
              </span>
            </TikNpButton>
            <TikNpIconButton
              size="sm"
              variant="surface"
              onClick={() => onNavigate({ name: 'Settings' })}
              aria-label={t.settings}
              title={t.settings}
            >
              <Settings size={16} />
            </TikNpIconButton>
          </>
        }
      />

      {/* Identity Card — 3D Elevation System */}
      <div className="scene-3d">
        <div className="creator-card-3d-hero rounded-3xl overflow-hidden">
          <div
            className="relative h-24 sm:h-28 w-full overflow-hidden"
            style={{
              background:
                'linear-gradient(135deg, rgba(242,56,104,0.26), rgba(155,93,229,0.26), rgba(37,244,238,0.16))',
            }}
          >
            <img
              src={getGenreCoverUrl('travel')}
              alt={preferences.myDisplayName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/30 to-[var(--surface-1)]" />
          </div>

          <div className="px-5 sm:px-7 pb-6 -mt-11 relative z-10 flex flex-col items-center text-center space-y-3.5">
            <div className="creator-avatar-plinth-3d">
              <CreatorAvatar displayName={preferences.myDisplayName} size={84} />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
                {preferences.myDisplayName}
              </h2>
              <div className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] mt-0.5">
                <MapPin size={12} /> @{preferences.myUsername} · {preferences.myLocation}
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

            {/* Quick Stats 3D Stepped Plinth */}
            <div className="creator-plinth-3d w-full max-w-md rounded-2xl grid grid-cols-3 divide-x divide-[var(--border-color)] py-3 px-2">
              <button
                type="button"
                onClick={() => setShowConnections(true)}
                className="text-center cursor-pointer px-2"
              >
                <div className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
                  {followingCount}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">{t.following}</div>
              </button>
              <button
                type="button"
                onClick={() => setShowConnections(true)}
                className="text-center cursor-pointer px-2"
              >
                <div className="font-display font-mono-num text-lg font-extrabold text-[var(--accent)]">
                  4.2K
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">{t.followers}</div>
              </button>
              <div className="text-center px-2">
                <div className="font-display font-mono-num text-lg font-extrabold text-[var(--secondary-accent)]">
                  {formatCompactCount(totalLikes)}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">{t.notifCatLikes}</div>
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
        </div>
      </div>

      {/* Profile Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
        {[
          { id: 'videos' as const, label: `${t.profilePostsTab} (${myPublishedPosts.length})`, icon: <Film size={13} /> },
          { id: 'drafts' as const, label: `${t.profileDraftsTab} (${draftPosts.length})`, icon: <Edit3 size={13} /> },
          { id: 'saved' as const, label: `${t.profileSavedTab} (${savedPosts.length})`, icon: <Bookmark size={13} /> },
          { id: 'liked' as const, label: `${t.profileLikedTab} (${likedPosts.length})`, icon: <Heart size={13} /> },
          { id: 'reposts' as const, label: `${t.profileTabReposts} (${repostedPosts.length})`, icon: <Repeat2 size={13} /> },
          { id: 'playlists' as const, label: `${t.playlistsTabLabel} (${playlists.length})`, icon: <ListVideo size={13} /> },
          { id: 'live_history' as const, label: t.profileTabLiveHistory, icon: <Radio size={13} /> },
          { id: 'badges' as const, label: t.profileTabBadges, icon: <Trophy size={13} /> },
        ].map((tabItem) => (
          <button
            key={tabItem.id}
            type="button"
            onClick={() => setTab(tabItem.id)}
            className={`min-h-[40px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              tab === tabItem.id
                ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_12px_rgba(242,56,104,0.4)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tabItem.icon}
            <span>{tabItem.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'playlists' ? (
        <div className="space-y-4">
          <TikNpStatusBanner tone="preview" message={t.localPreviewNotice} />
          <PlaylistsGridSection
            username={preferences.myUsername}
            allowCreate
            onNavigate={onNavigate}
          />
        </div>
      ) : tab === 'live_history' ? (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Swords size={16} className="text-[#F23868]" />
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {t.profileTabLiveHistory} ({state.pkBattleHistory.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'AiStudio', initialTab: 'live-to-short' })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25F4EE]/15 border border-[#25F4EE]/40 text-[#25F4EE] text-xs font-bold cursor-pointer"
              >
                <Sparkles size={12} /> {t.aiLiveToShortCta}
              </button>
            </div>

            {state.pkBattleHistory.length === 0 ? (
              <TikNpEmptyState
                title={t.profileTabLiveHistory}
                subtitle={t.profilePostsEmptySub}
                actionLabel={t.liveHub}
                onAction={() => onNavigate({ name: 'LiveDiscovery' })}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.pkBattleHistory.map((pk) => {
                  const hostWon = pk.winnerSide === 'host';
                  return (
                    <div
                      key={pk.id}
                      className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[var(--text-primary)] truncate">
                          @{pk.hostUsername} vs @{pk.opponentUsername}
                        </span>
                        <span
                          className={`text-[11px] font-extrabold shrink-0 ${
                            hostWon ? 'text-[#22C55E]' : pk.winnerSide === 'draw' ? 'text-[#FFD166]' : 'text-[#F23868]'
                          }`}
                        >
                          {hostWon ? 'WIN' : pk.winnerSide === 'draw' ? 'DRAW' : 'CHALLENGER'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono-num text-[var(--text-secondary)]">
                        <span>
                          {pk.hostScore.toLocaleString()} — {pk.opponentScore.toLocaleString()}
                        </span>
                        <span className="text-[#FFD166] font-bold">
                          🪙 {pk.totalCoins.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] flex items-center justify-between">
                        <span>Top: @{pk.topContributor}</span>
                        <span>{Math.round(pk.durationSec / 60)}m</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                {t.storiesHighlightsTitle} ({highlightAndArchivedStories.length})
              </h3>
              <span className="text-[11px] text-[var(--text-secondary)]">{t.previewOnlyLabel}</span>
            </div>
            {highlightAndArchivedStories.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">{t.storiesViewersEmpty}</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {highlightAndArchivedStories.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => openStoryViewer(st.id)}
                    className={`relative aspect-[3/4] rounded-2xl overflow-hidden border border-[var(--border-color)] p-3 flex flex-col justify-between text-left cursor-pointer ${st.gradientClass}`}
                  >
                    <span className="text-[10px] font-bold text-white/90">
                      {st.isHighlighted ? t.storiesHighlighted : t.storiesArchived}
                    </span>
                    <div className="text-white space-y-0.5">
                      <div className="text-xs font-extrabold line-clamp-2">
                        {st.textSticker || st.highlightTitle || `@${st.creatorUsername}`}
                      </div>
                      <div className="text-[10px] text-white/75">{st.createdAtLabel}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === 'badges' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                title: t.profileBadgeEarlyCreator,
                earned: true,
                detail: `${myPublishedPosts.length} shorts published · Nepal Creator`,
                icon: <Award size={18} className="text-[#FFD166]" />,
              },
              {
                title: t.profileBadgePkChallenger,
                earned: state.pkBattleHistory.length > 0,
                detail: `${state.pkBattleHistory.length} PK arena matches logged`,
                icon: <Swords size={18} className="text-[#F23868]" />,
              },
              {
                title: t.profileBadgeAiStudio,
                earned: myPublishedPosts.some((p) => Boolean(p.filterPreset || p.textOverlay)),
                detail: 'Used AI filters, overlays, or bilingual captions',
                icon: <Sparkles size={18} className="text-[#25F4EE]" />,
              },
              {
                title: t.profileBadgeSafeHost,
                earned: !preferences.isGuest,
                detail: 'Verified account safety & creator care active',
                icon: <ShieldCheck size={18} className="text-[#22C55E]" />,
              },
            ].map((badge) => (
              <div
                key={badge.title}
                className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-start gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex items-center justify-center shrink-0">
                  {badge.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                      {badge.title}
                    </span>
                    <span
                      className={`text-[11px] font-bold shrink-0 ${
                        badge.earned ? 'text-[#22C55E]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {badge.earned ? '✓ Earned' : 'In Progress'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">{badge.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'CreatorMemberships' })}
              className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[#FFD166] flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Crown size={18} className="text-[#FFD166] shrink-0" />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                    {t.membershipsTitle}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    {t.membershipsSub}
                  </div>
                </div>
              </div>
              <ChevronRight size={16} className="text-[var(--text-secondary)] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ name: 'CreatorMarketplace' })}
              className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[#25F4EE] flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Briefcase size={18} className="text-[#25F4EE] shrink-0" />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                    {t.marketplaceTitle}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    {t.marketplaceSub}
                  </div>
                </div>
              </div>
              <ChevronRight size={16} className="text-[var(--text-secondary)] shrink-0" />
            </button>
          </div>
        </div>
      ) : activePosts.length === 0 ? (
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
                  {tab === 'reposts' && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#25F4EE] text-[#090612] text-[9px] font-black inline-flex items-center gap-0.5">
                      <Repeat2 size={9} /> {t.feedRepostedLabel}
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
    <div className="tiknp-page-container space-y-6">
      <TikNpPageHeader
        onBack={onBack}
        title={creator.displayName}
        subtitle={`@${creator.username}`}
        metaText={creator.location}
        actions={
          <>
            <TikNpButton
              size="sm"
              variant="secondary"
              onClick={() => setShowReport(true)}
            >
              {t.profileReport}
            </TikNpButton>
            <TikNpButton
              size="sm"
              variant="danger"
              onClick={() =>
                creator.isBlocked ? unblockCreator(creator.id) : blockCreator(creator.id)
              }
            >
              <ShieldBan size={13} />{' '}
              {creator.isBlocked ? t.profileUnblock : t.profileBlock}
            </TikNpButton>
          </>
        }
      />

      <CreatorCard
        creator={creator}
        variant="hero"
        onToggleFollow={toggleFollow}
        onMessage={() => {
          const conv = openOrCreateConversation(creator);
          onNavigate({ name: 'ChatThread', conversationId: conv.id });
        }}
        onSendGift={() => setShowGift(true)}
        socialLinks={
          (creator.facebookUrl || creator.youtubeUrl || creator.websiteUrl) ? (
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
          ) : undefined
        }
        extraActions={
          <>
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
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-[var(--surface-2)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#25F4EE] whitespace-nowrap cursor-pointer transition-colors"
            >
              <Send size={13} className="text-[#25F4EE]" /> {t.shareSendFriend}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'CreatorMemberships' })}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-[var(--surface-2)] border border-[#FFD166]/45 text-[#FFD166] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
            >
              <Crown size={13} /> {t.membershipsTitle}
            </button>
          </>
        }
        isLiveAction={
          liveSession ? (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'LiveRoom', sessionId: liveSession.id })}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-[#F23868]/15 border border-[#F23868]/40 text-[#F23868] text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <LivePulseBadge label={t.feedWatchLive} />
            </button>
          ) : undefined
        }
      />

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

      {/* Creator Playlists & Badges */}
      <div className="p-4 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <ListVideo size={15} className="text-[#25F4EE]" /> {t.playlistsTitle}
          </h3>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--text-secondary)]">
            <span>{t.profileBadgeEarlyCreator}</span>
            {creator.verified && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#22C55E]">{t.profileBadgeSafeHost}</span>
              </>
            )}
          </div>
        </div>
        <PlaylistsGridSection username={creator.username} onNavigate={onNavigate} />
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
  const { myPublishedPosts, draftPosts, preferences, showMessage } = useTikNp();
  const { t, locale } = useTikNpI18n();
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('7d');

  const multiplier = range === '7d' ? 1 : range === '30d' ? 3.8 : 9.6;
  const totalViews = Math.round(
    myPublishedPosts.reduce((s, p) => s + p.viewsCount, 0) * multiplier
  );
  const totalLikes = Math.round(
    myPublishedPosts.reduce((s, p) => s + p.likesCount, 0) * multiplier
  );
  const weeklyBars = [
    { day: t.dayMon, views: Math.round(1850 * multiplier) },
    { day: t.dayTue, views: Math.round(2400 * multiplier) },
    { day: t.dayWed, views: Math.round(3100 * multiplier) },
    { day: t.dayThu, views: Math.round(2780 * multiplier) },
    { day: t.dayFri, views: Math.round(4120 * multiplier) },
    { day: t.daySat, views: Math.round(5400 * multiplier) },
    { day: t.daySun, views: Math.max(Math.round(3800 * multiplier), totalViews % 6500) },
  ];
  const maxVal = Math.max(...weeklyBars.map((b) => b.views));

  const retentionCurve = [
    { stage: '0s Hook', pct: 100 },
    { stage: '3s Hold', pct: 76 },
    { stage: '50% Mid', pct: 54 },
    { stage: 'Completion', pct: 39 },
  ];

  const handleExport = (format: 'csv' | 'json') => {
    const rows = myPublishedPosts.map((p) => ({
      id: p.id,
      caption: p.caption,
      views: p.viewsCount,
      likes: p.likesCount,
      comments: p.commentsCount,
      shares: p.sharesCount,
      saves: p.savesCount,
      genre: p.genreKey,
    }));
    let content = '';
    let mime = 'application/json';
    if (format === 'json') {
      content = JSON.stringify({ range, username: preferences.myUsername, totalViews, totalLikes, videos: rows }, null, 2);
    } else {
      mime = 'text/csv;charset=utf-8;';
      const header = 'id,caption,views,likes,comments,shares,saves,genre';
      const lines = rows.map(
        (r) =>
          `"${r.id}","${r.caption.replace(/"/g, '""')}",${r.views},${r.likes},${r.comments},${r.shares},${r.saves},"${r.genre}"`
      );
      content = [header, ...lines].join('\n');
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tiknp-analytics-${range}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    showMessage(`${format.toUpperCase()} exported (${range})`);
  };

  return (
    <div className="tiknp-page-container space-y-6">
      <TikNpPageHeader
        onBack={onBack}
        title={`${t.analyticsTitle} · ${t.studioTitle}`}
        subtitle={`@${preferences.myUsername}`}
        metaText={formatBikramSambatDate(locale)}
        actions={
          <>
            <div className="flex p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
              {(['7d', '30d', '90d'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold uppercase cursor-pointer ${
                    range === r ? 'bg-[#25F4EE] text-[#0B0C10]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <TikNpButton
              size="sm"
              variant="secondary"
              onClick={() => handleExport('csv')}
            >
              <Download size={13} /> {t.analyticsExportCsv}
            </TikNpButton>
            <TikNpButton
              size="sm"
              variant="secondary"
              onClick={() => handleExport('json')}
            >
              <Download size={13} /> {t.analyticsExportJson}
            </TikNpButton>
            <TikNpButton
              size="sm"
              variant="primary"
              onClick={() => onNavigate({ name: 'Create' })}
            >
              + {t.createShortTitle}
            </TikNpButton>
          </>
        }
      />

      <TikNpStatusBanner tone="preview" message={t.localPreviewNotice} />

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

      {/* Views Bar Chart & Audience Retention */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-4 card-3d">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <BarChart3 size={16} className="text-[#25F4EE]" /> {t.profile7DayReach} ({range})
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

        <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-4 card-3d">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {t.analyticsRetentionTitle}
            </h2>
            <span className="text-[11px] text-[var(--text-secondary)]">{t.previewOnlyLabel}</span>
          </div>
          <div className="space-y-3">
            {retentionCurve.map((step) => (
              <div key={step.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">{step.stage}</span>
                  <span className="font-mono-num font-bold text-[#25F4EE]">{step.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#25F4EE] to-[#B388FF]"
                    style={{ width: `${step.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Video Performance Breakdown */}
      <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          {t.analyticsVideoBreakdown}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                <th className="py-2 pr-3 font-semibold">Video</th>
                <th className="py-2 px-2 font-semibold text-right">Views</th>
                <th className="py-2 px-2 font-semibold text-right">Likes</th>
                <th className="py-2 px-2 font-semibold text-right">Comments</th>
                <th className="py-2 px-2 font-semibold text-right">Shares</th>
                <th className="py-2 pl-2 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {myPublishedPosts.map((post) => (
                <tr
                  key={post.id}
                  className="border-b border-[var(--border-color)]/60 hover:bg-[var(--bg-primary)]/50"
                >
                  <td className="py-2.5 pr-3 max-w-[220px]">
                    <div className="font-semibold text-[var(--text-primary)] truncate">
                      {post.caption}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-num">{post.viewsCount.toLocaleString()}</td>
                  <td className="py-2.5 px-2 text-right font-mono-num">{post.likesCount.toLocaleString()}</td>
                  <td className="py-2.5 px-2 text-right font-mono-num">{post.commentsCount.toLocaleString()}</td>
                  <td className="py-2.5 px-2 text-right font-mono-num">{post.sharesCount.toLocaleString()}</td>
                  <td className="py-2.5 pl-2 text-right">
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'VideoDetail', postId: post.id })}
                      className="text-[#25F4EE] font-bold hover:underline cursor-pointer"
                    >
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Monetization & AI Growth Hubs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'CreatorMemberships' })}
          className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[#FFD166] flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
              <Crown size={14} className="text-[#FFD166]" /> {t.membershipsTitle}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
              {t.membershipsSub}
            </div>
          </div>
          <ChevronRight size={15} className="shrink-0 text-[var(--text-secondary)]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ name: 'CreatorMarketplace' })}
          className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[#25F4EE] flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
              <Briefcase size={14} className="text-[#25F4EE]" /> {t.marketplaceTitle}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
              {t.marketplaceSub}
            </div>
          </div>
          <ChevronRight size={15} className="shrink-0 text-[var(--text-secondary)]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ name: 'AiStudio', initialTab: 'assistant' })}
          className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[#F23868] flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#F23868]" /> {t.aiTabAssistant}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
              {t.aiAssistantCalendarTitle}
            </div>
          </div>
          <ChevronRight size={15} className="shrink-0 text-[var(--text-secondary)]" />
        </button>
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
    showMessage,
  } = useTikNp();
  const { t, locale, languageCode, activeLanguageOption, setLanguageCode } = useI18n();
  const [showHelp, setShowHelp] = useState(false);
  const [showPersonalization, setShowPersonalization] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [clearingMediaCache, setClearingMediaCache] = useState(false);
  const [mediaCacheCount, setMediaCacheCount] = useState<number | null>(null);
  const [showLanguageDirectory, setShowLanguageDirectory] = useState(false);
  const [languageSearch, setLanguageSearch] = useState('');

  const registeredLanguageOptions = useMemo(
    () => REGISTERED_I18N_LOCALES.map((code) => findLanguageByCode(code)),
    []
  );

  const filteredNepalLanguages = useMemo(() => {
    const q = languageSearch.trim().toLowerCase();
    if (!q) return NEPAL_LOCAL_LANGUAGES;
    return NEPAL_LOCAL_LANGUAGES.filter(
      (lang) =>
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q) ||
        lang.family.toLowerCase().includes(q)
    );
  }, [languageSearch]);

  useEffect(() => {
    let cancelled = false;
    const inspectMediaCache = async () => {
      if (typeof caches === 'undefined') return;
      try {
        const exists = await caches.has('tiknp-media-cache');
        if (!exists) {
          if (!cancelled) setMediaCacheCount(0);
          return;
        }
        const cache = await caches.open('tiknp-media-cache');
        const keys = await cache.keys();
        if (!cancelled) setMediaCacheCount(keys.length);
      } catch {
        // Ignore storage inspection error
      }
    };
    void inspectMediaCache();
    return () => {
      cancelled = true;
    };
  }, []);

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

  const handleLanguageCodeChange = (nextCode: string) => {
    triggerHaptic('button3d', preferences.hapticsEnabled);
    setLanguageCode(nextCode);
    const chosen = findLanguageByCode(nextCode);
    showMessage(`${formatLanguageLabel(chosen)} · ${chosen.greeting}`);
  };

  const handleClearCachedMedia = async () => {
    if (clearingMediaCache) return;
    triggerHaptic('button3d', preferences.hapticsEnabled);
    if (typeof caches === 'undefined') {
      showMessage(t.settingsMediaCacheUnsupported);
      return;
    }
    setClearingMediaCache(true);
    try {
      const existed = await caches.has('tiknp-media-cache');
      const deleted = await caches.delete('tiknp-media-cache');
      setMediaCacheCount(0);
      showMessage(
        existed && deleted ? t.settingsMediaCacheCleared : t.settingsMediaCacheEmpty
      );
    } catch {
      showMessage(t.settingsMediaCacheError);
    } finally {
      setClearingMediaCache(false);
    }
  };

  return (
    <div className="tiknp-page-container space-y-6">
      <TikNpPageHeader
        onBack={onBack}
        title={t.settingsTitle}
        subtitle={
          activeLanguageOption.code === 'en'
            ? t.settingsLanguageActiveEn
            : `${activeLanguageOption.nativeName} · ${activeLanguageOption.greeting}`
        }
        metaText={`${formatBikramSambatDate(locale)} · ${getNepaliTimeContext(locale).greeting}`}
      />

      {/* Theme Appearance */}
      <div className="p-5 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3 card-3d">
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          {t.themeAppearance}
        </div>
        <ThemeSelectorRow />
      </div>

      {/* Visually Prominent Language & Localization Card */}
      <div className="p-5 rounded-3xl glass-3d bg-gradient-to-br from-[var(--surface-2)] via-[var(--bg-secondary)] to-[var(--surface-1)] border-2 border-[#25F4EE]/35 space-y-4 card-3d">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#25F4EE]/15 border border-[#25F4EE]/40 text-[#25F4EE] flex items-center justify-center shrink-0">
              <Languages size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                  {t.settingsLanguageSection}
                </h2>
                <span className="font-mono-num text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#FFD166]/15 border border-[#FFD166]/40 text-[#FFD166]">
                  {locale.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {t.settingsLanguageHint}
              </p>
            </div>
          </div>

          <div className="text-xs font-bold text-[#25F4EE] sm:text-right shrink-0">
            {activeLanguageOption.code === 'en'
              ? t.settingsLanguageActiveEn
              : `${activeLanguageOption.nativeName} (${activeLanguageOption.name}) · ${activeLanguageOption.greeting}`}
          </div>
        </div>

        {/* Prominent Select Dropdown */}
        <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label
            htmlFor="settings-language-select"
            className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)] shrink-0"
          >
            {t.languageLabel}
          </label>

          <select
            id="settings-language-select"
            aria-label={t.languageLabel}
            value={languageCode}
            onChange={(e) => handleLanguageCodeChange(e.target.value)}
            className="w-full sm:w-auto sm:min-w-[320px] min-h-[48px] px-4 py-2.5 rounded-2xl bg-[var(--surface-2)] border-2 border-[#25F4EE]/45 text-sm font-bold text-[var(--text-primary)] hover:border-[#25F4EE] focus:border-[#25F4EE] cursor-pointer shadow-md"
          >
            <optgroup label={t.settingsLanguageNepalOptGroup}>
              {NEPAL_LOCAL_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  #{lang.censusRank} {lang.nativeName} — {lang.name} ({lang.sharePct} ·{' '}
                  {formatSpeakerCount(lang.speakers2021)})
                </option>
              ))}
            </optgroup>
            <option value={ENGLISH_LANGUAGE_OPTION.code}>
              🇬🇧 {t.settingsLanguageEnglish}
            </option>
          </select>
        </div>

        {/* Primary Registered Locales Ordered by Prevalence */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {registeredLanguageOptions.map((opt) => {
            const active = languageCode === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => handleLanguageCodeChange(opt.code)}
                className={`min-h-[48px] px-3 py-2 rounded-2xl border text-left cursor-pointer transition-all ${
                  active
                    ? 'border-[#25F4EE] bg-[#25F4EE]/15 text-[var(--text-primary)] shadow-[0_0_16px_rgba(37,244,238,0.18)]'
                    : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--secondary-accent)]/60 text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-extrabold truncate">
                    {opt.code === 'en' ? 'English' : opt.nativeName}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold uppercase text-[#FFD166] shrink-0">
                    {opt.code}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                  {opt.code === 'en'
                    ? 'English (Nepal)'
                    : `${opt.name} · ${opt.sharePct}`}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-[11px] text-[var(--text-secondary)]">
            {t.settingsLanguageCensusNote}
          </span>
          <button
            type="button"
            onClick={() => setShowLanguageDirectory((prev) => !prev)}
            className="text-[11px] font-bold text-[#25F4EE] hover:underline whitespace-nowrap cursor-pointer min-h-[32px] px-1"
          >
            {showLanguageDirectory
              ? t.settingsLanguageDirectoryClose
              : formatT(t.settingsLanguageDirectoryToggle, {
                  count: NEPAL_LOCAL_LANGUAGES.length + 1,
                })}
          </button>
        </div>

        {showLanguageDirectory && (
          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-3">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none"
              />
              <input
                type="text"
                value={languageSearch}
                onChange={(e) => setLanguageSearch(e.target.value)}
                placeholder={t.settingsLanguageSearchPlaceholder}
                aria-label={t.settingsLanguageSearchPlaceholder}
                className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
              />
            </div>

            <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
              {!languageSearch.trim() && (
                <button
                  type="button"
                  onClick={() => handleLanguageCodeChange(ENGLISH_LANGUAGE_OPTION.code)}
                  className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-left cursor-pointer transition-colors ${
                    languageCode === ENGLISH_LANGUAGE_OPTION.code
                      ? 'border-[#25F4EE] bg-[#25F4EE]/12 text-[var(--text-primary)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[var(--secondary-accent)]/60 text-[var(--text-primary)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      🇬🇧 {ENGLISH_LANGUAGE_OPTION.nativeName}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {ENGLISH_LANGUAGE_OPTION.family} · {ENGLISH_LANGUAGE_OPTION.greeting}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono-num text-[var(--secondary-accent)] shrink-0">
                    {ENGLISH_LANGUAGE_OPTION.sharePct}
                  </span>
                </button>
              )}

              {filteredNepalLanguages.length === 0 ? (
                <div className="py-4 text-center text-xs text-[var(--text-secondary)]">
                  {t.settingsLanguageNoResults}
                </div>
              ) : (
                filteredNepalLanguages.map((lang) => {
                  const active = languageCode === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleLanguageCodeChange(lang.code)}
                      className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-left cursor-pointer transition-colors ${
                        active
                          ? 'border-[#25F4EE] bg-[#25F4EE]/12 text-[var(--text-primary)]'
                          : 'border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[var(--secondary-accent)]/60 text-[var(--text-primary)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono-num text-[11px] font-bold text-[#FFD166] w-7 shrink-0">
                          {formatT(t.settingsLanguageRankLabel, { rank: lang.censusRank ?? 0 })}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">
                            {lang.nativeName}{' '}
                            <span className="font-normal text-[var(--text-secondary)]">
                              · {lang.name}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">
                            {lang.family} · {lang.greeting}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num text-[11px] text-[var(--secondary-accent)] whitespace-nowrap shrink-0">
                        {formatT(t.settingsLanguageSpeakersLabel, {
                          count: formatSpeakerCount(lang.speakers2021),
                          pct: lang.sharePct,
                        })}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Account Status */}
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
      </div>

      {/* App & Offline PWA Install + Cached Media Control */}
      <div className="p-5 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-4 card-3d">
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
        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={handleClearCachedMedia}
            disabled={clearingMediaCache}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#F23868]/60 text-xs font-bold text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Trash2 size={14} className="text-[#F23868] shrink-0" />
            <span>
              {clearingMediaCache ? t.settingsClearingMediaCache : t.settingsClearMediaCache}
            </span>
          </button>
        </div>
        <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-2 flex-wrap">
          <span>{t.settingsClearMediaCacheDesc}</span>
          {mediaCacheCount !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[var(--text-primary)] font-semibold">
                {formatT(t.settingsMediaCacheCount, { count: mediaCacheCount })}
              </span>
            </>
          )}
        </div>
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

      {/* TikNP Wellbeing, Safety, Personalization & Onboarding Hub */}
      <div className="p-5 rounded-3xl glass-3d bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3 card-3d">
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          {t.wellbeingTitle} · {t.creatorCareTitle}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'DigitalWellbeing' })}
            className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#25F4EE] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <span className="flex items-center gap-2"><Moon size={15} className="text-[#25F4EE]" /> {t.wellbeingTitle}</span>
            <ChevronRight size={14} className="text-[var(--text-secondary)]" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'CreatorSafety' })}
            className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#22C55E] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <span className="flex items-center gap-2"><ShieldCheck size={15} className="text-[#22C55E]" /> {t.creatorCareTitle}</span>
            <ChevronRight size={14} className="text-[var(--text-secondary)]" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'ContentAppeals' })}
            className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#FFD166] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <span className="flex items-center gap-2"><Award size={15} className="text-[#FFD166]" /> {t.appealsTitle}</span>
            <ChevronRight size={14} className="text-[var(--text-secondary)]" />
          </button>
          <button
            type="button"
            onClick={() => setShowPersonalization(true)}
            className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#F23868] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <span className="flex items-center gap-2"><Sliders size={15} className="text-[#F23868]" /> {t.feedManageTopicsTitle}</span>
            <ChevronRight size={14} className="text-[var(--text-secondary)]" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Onboarding' })}
            className="sm:col-span-2 flex items-center justify-between gap-2 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#B388FF] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <span className="flex items-center gap-2"><Compass size={15} className="text-[#B388FF]" /> {t.onboardingReplayBtn}</span>
            <ChevronRight size={14} className="text-[var(--text-secondary)]" />
          </button>
        </div>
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
      <FeedPersonalizationModal
        open={showPersonalization}
        onClose={() => setShowPersonalization(false)}
      />
    </div>
  );
};
