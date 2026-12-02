import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Edit3,
  FolderPlus,
  ListVideo,
  Lock,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useTikNp } from '../context/TikNpContext';
import { useFrontendGaps } from '../context/FrontendGapsContext';
import { AppRoute, VideoPost } from '../types/tiknp';
import { formatCompactCount, getGenreCoverUrl } from '../data/seedData';
import { formatT, useTikNpI18n } from '../i18n/translations';
import { TikNpButton, TikNpCard, TikNpStatusBanner } from './DesignSystem';

export const AddToPlaylistModal: React.FC<{
  post: VideoPost | null;
  onClose: () => void;
}> = ({ post, onClose }) => {
  const { preferences, showMessage } = useTikNp();
  const { playlists, togglePostInPlaylist, createPlaylist } = useFrontendGaps();
  const { t } = useTikNpI18n();
  const [newTitle, setNewTitle] = useState('');

  if (!post || typeof document === 'undefined') return null;

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createPlaylist({
      title: newTitle,
      description: 'Curated TikNP short video playlist',
      creatorUsername: preferences.myUsername,
      visibility: 'Public',
      coverGenre: post.genreKey,
      initialPostId: post.id,
    });
    showMessage(`Created "${newTitle.trim()}"`);
    setNewTitle('');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[93] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl tiknp-surface-5 overflow-hidden gift-pop-3d"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-color)]">
          <div className="min-w-0">
            <h3 className="font-display text-base font-extrabold text-[var(--text-primary)]">
              {t.playlistsAddBtn}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] truncate">{post.caption}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modalCloseAria}
            className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-secondary)] flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          <form onSubmit={handleQuickCreate} className="flex items-center gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t.playlistsCreateBtn}
              className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
            />
            <TikNpButton type="submit" size="sm" disabled={!newTitle.trim()}>
              <Plus size={14} /> {t.playlistsCreateBtn}
            </TikNpButton>
          </form>

          <div className="space-y-2">
            {playlists.map((pl) => {
              const includes = pl.postIds.includes(post.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    const added = togglePostInPlaylist(pl.id, post.id);
                    showMessage(added ? `Added to ${pl.title}` : `Removed from ${pl.title}`);
                  }}
                  className={`w-full flex items-center justify-between gap-3 p-3 rounded-2xl border text-left cursor-pointer ${
                    includes
                      ? 'border-[#25F4EE] bg-[#25F4EE]/10'
                      : 'border-[var(--border-color)] bg-[var(--bg-primary)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={getGenreCoverUrl(pl.coverGenre)}
                      alt={pl.title}
                      className="w-11 h-11 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {pl.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {formatT(t.playlistsEpisodesCount, { count: pl.postIds.length })} · {pl.visibility}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      includes ? 'bg-[#25F4EE] text-[#0B0C10]' : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {includes ? <Check size={14} /> : <Plus size={14} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const PlaylistDetailScreen: React.FC<{
  playlistId: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ playlistId, onBack, onNavigate }) => {
  const { state, preferences, showMessage } = useTikNp();
  const { playlists, updatePlaylist, togglePostInPlaylist, reorderPlaylistPost } = useFrontendGaps();
  const { t } = useTikNpI18n();

  const playlist = useMemo(
    () => playlists.find((p) => p.id === playlistId),
    [playlists, playlistId]
  );

  const [editing, setEditing] = useState(false);
  const [titleInput, setTitleInput] = useState(playlist?.title ?? '');
  const [visInput, setVisInput] = useState<'Public' | 'Followers' | 'Private'>(
    playlist?.visibility ?? 'Public'
  );

  if (!playlist) {
    return (
      <div className="tiknp-page-container space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
        >
          <ArrowLeft size={16} /> {t.back}
        </button>
        <TikNpCard className="p-8 text-center text-sm text-[var(--text-secondary)]">
          {t.playlistsEmpty}
        </TikNpCard>
      </div>
    );
  }

  const isOwner = playlist.creatorUsername === preferences.myUsername;
  const episodes = playlist.postIds
    .map((id) => state.posts.find((p) => p.id === id))
    .filter((p): p is VideoPost => Boolean(p));

  return (
    <div className="tiknp-page-container space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold cursor-pointer"
        >
          <ArrowLeft size={15} /> {t.back}
        </button>
        {isOwner && (
          <TikNpButton
            variant="secondary"
            size="sm"
            onClick={() => {
              setTitleInput(playlist.title);
              setVisInput(playlist.visibility);
              setEditing((e) => !e);
            }}
          >
            <Edit3 size={13} /> {t.editVideoBtn}
          </TikNpButton>
        )}
      </div>

      <TikNpStatusBanner tone="preview" message={t.localPreviewNotice} />

      <TikNpCard level={2} className="p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <img
          src={getGenreCoverUrl(playlist.coverGenre)}
          alt={playlist.title}
          className="w-24 h-24 rounded-2xl object-cover shrink-0 border border-[var(--border-color)]"
        />
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#25F4EE]">
              <ListVideo size={13} /> {t.playlistsTitle}
            </span>
            <span className="text-[11px] text-[var(--text-secondary)] inline-flex items-center gap-1">
              <Lock size={11} /> {playlist.visibility}
            </span>
          </div>
          <h1 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
            {playlist.title}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">{playlist.description}</p>
          <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
            @{playlist.creatorUsername} · {formatT(t.playlistsEpisodesCount, { count: episodes.length })} ·{' '}
            {formatCompactCount(playlist.totalViewsEst)} views
          </div>
        </div>
        {episodes[0] && (
          <TikNpButton
            onClick={() => onNavigate({ name: 'VideoDetail', postId: episodes[0].id })}
          >
            <Play size={14} fill="currentColor" /> {t.previewOnlyLabel}
          </TikNpButton>
        )}
      </TikNpCard>

      {editing && (
        <TikNpCard level={2} className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs"
            />
            <select
              value={visInput}
              onChange={(e) =>
                setVisInput(e.target.value as 'Public' | 'Followers' | 'Private')
              }
              className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs"
            >
              <option value="Public">Public</option>
              <option value="Followers">Followers</option>
              <option value="Private">Private</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <TikNpButton variant="secondary" size="sm" onClick={() => setEditing(false)}>
              {t.cancel}
            </TikNpButton>
            <TikNpButton
              size="sm"
              onClick={() => {
                updatePlaylist(playlist.id, {
                  title: titleInput.trim() || playlist.title,
                  visibility: visInput,
                });
                setEditing(false);
                showMessage('Playlist updated');
              }}
            >
              {t.save}
            </TikNpButton>
          </div>
        </TikNpCard>
      )}

      <div className="space-y-2.5">
        {episodes.length === 0 ? (
          <TikNpCard className="p-8 text-center text-xs text-[var(--text-secondary)]">
            {t.playlistsEmpty}
          </TikNpCard>
        ) : (
          episodes.map((ep, idx) => (
            <TikNpCard
              key={ep.id}
              level={1}
              className="p-3 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => onNavigate({ name: 'VideoDetail', postId: ep.id })}
                className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
              >
                <span className="font-mono-num text-xs font-extrabold text-[var(--text-secondary)] w-6 text-center shrink-0">
                  #{idx + 1}
                </span>
                <img
                  src={getGenreCoverUrl(ep.genreKey)}
                  alt={ep.caption}
                  className="w-12 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--text-primary)] line-clamp-1">
                    {ep.caption}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    @{ep.creatorUsername} · {formatCompactCount(ep.viewsCount)} views · {ep.durationSec}s
                  </div>
                </div>
              </button>

              {isOwner && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => reorderPlaylistPost(playlist.id, ep.id, 'up')}
                    title={t.playlistsReorderUp}
                    className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-primary)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === episodes.length - 1}
                    onClick={() => reorderPlaylistPost(playlist.id, ep.id, 'down')}
                    title={t.playlistsReorderDown}
                    className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-primary)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      togglePostInPlaylist(playlist.id, ep.id);
                      showMessage(t.playlistsRemoveVideo);
                    }}
                    title={t.playlistsRemoveVideo}
                    className="w-8 h-8 rounded-full bg-[#EF4444]/15 text-[#EF4444] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
            </TikNpCard>
          ))
        )}
      </div>
    </div>
  );
};

export const PlaylistsGridSection: React.FC<{
  username?: string;
  allowCreate?: boolean;
  onNavigate: (route: AppRoute) => void;
}> = ({ username, allowCreate = false, onNavigate }) => {
  const { preferences, showMessage } = useTikNp();
  const { playlists, createPlaylist } = useFrontendGaps();
  const { t } = useTikNpI18n();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');

  const list = useMemo(() => {
    if (!username) return playlists;
    const filtered = playlists.filter((p) => p.creatorUsername === username);
    return filtered.length > 0 ? filtered : playlists.slice(0, 1);
  }, [playlists, username]);

  return (
    <div className="space-y-3">
      {allowCreate && (
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-[var(--text-secondary)]">
            {t.playlistsTitle} ({list.length})
          </div>
          <TikNpButton size="sm" variant="secondary" onClick={() => setCreating((c) => !c)}>
            <FolderPlus size={13} /> {t.playlistsCreateBtn}
          </TikNpButton>
        </div>
      )}

      {creating && (
        <TikNpCard level={2} className="p-4 space-y-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Playlist title (e.g. Mustang Bike Diaries)"
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs"
          />
          <input
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Short description..."
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs"
          />
          <div className="flex justify-end gap-2">
            <TikNpButton size="sm" variant="secondary" onClick={() => setCreating(false)}>
              {t.cancel}
            </TikNpButton>
            <TikNpButton
              size="sm"
              disabled={!title.trim()}
              onClick={() => {
                createPlaylist({
                  title,
                  description: desc || 'TikNP curated series',
                  creatorUsername: preferences.myUsername,
                  visibility: 'Public',
                  coverGenre: 'travel',
                });
                setTitle('');
                setDesc('');
                setCreating(false);
                showMessage('Playlist created');
              }}
            >
              {t.playlistsCreateBtn}
            </TikNpButton>
          </div>
        </TikNpCard>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((pl) => (
          <TikNpCard
            key={pl.id}
            level={2}
            interactive
            onClick={() => onNavigate({ name: 'PlaylistDetail', playlistId: pl.id })}
            className="p-3.5 flex items-center gap-3"
          >
            <img
              src={getGenreCoverUrl(pl.coverGenre)}
              alt={pl.title}
              className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[var(--border-color)]"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                {pl.title}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1 mt-0.5">
                {pl.description}
              </p>
              <div className="text-[10px] font-mono-num text-[#25F4EE] mt-1">
                {formatT(t.playlistsEpisodesCount, { count: pl.postIds.length })} · {pl.visibility}
              </div>
            </div>
          </TikNpCard>
        ))}
      </div>
    </div>
  );
};
