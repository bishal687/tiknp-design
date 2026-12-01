import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Bell,
  BellOff,
  CheckCheck,
  MessageSquarePlus,
  Send,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { AppRoute, NotificationCategory } from '../types/tiknp';
import { useTikNp } from '../context/TikNpContext';
import {
  formatT,
  translateNotificationCategory,
  useTikNpI18n,
} from '../i18n/translations';
import { CreatorAvatar, TikNpEmptyState, VerifiedBadge } from '../components/CommonComponents';

export const InboxScreen: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({
  onNavigate,
}) => {
  const {
    state,
    unreadNotificationsCount,
    openOrCreateConversation,
    toggleMuteConversation,
    deleteConversation,
  } = useTikNp();
  const { t } = useTikNpI18n();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [showNewChat, setShowNewChat] = useState(false);

  const visibleConversations = useMemo(() => {
    if (filter === 'unread') return state.conversations.filter((c) => c.unreadCount > 0);
    return state.conversations;
  }, [state.conversations, filter]);

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 pb-24 md:pb-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">{t.inbox}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {t.inboxTitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Notifications' })}
            className="relative inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <Bell size={14} className="text-[#F23868]" />
            <span>{t.alerts}</span>
            {unreadNotificationsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#F23868] text-white text-[10px]">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowNewChat(true)}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
          >
            <MessageSquarePlus size={14} /> {t.inboxNewChat}
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        {(['all', 'unread'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-all cursor-pointer ${
              filter === tab
                ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_12px_rgba(242,56,104,0.45)]'
                : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
            }`}
          >
            {tab === 'all' ? t.all : t.inboxUnreadOnly}
          </button>
        ))}
      </div>

      {visibleConversations.length === 0 ? (
        <TikNpEmptyState
          title={filter === 'unread' ? t.notificationsEmpty : t.inboxEmpty}
          subtitle={t.inboxEmptySubtitle}
          actionLabel={t.inboxStartNewChat}
          onAction={() => setShowNewChat(true)}
        />
      ) : (
        <div className="space-y-2.5">
          {visibleConversations.map((conv) => (
            <div
              key={conv.id}
              className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[var(--accent)] flex items-center justify-between gap-3 transition-colors"
            >
              <button
                type="button"
                onClick={() => onNavigate({ name: 'ChatThread', conversationId: conv.id })}
                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="relative">
                  <CreatorAvatar displayName={conv.peerName} size={46} />
                  {conv.isOnline && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-[var(--bg-secondary)]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                      {conv.peerName}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)] shrink-0">
                      {conv.lastTimestampLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-[var(--text-secondary)] truncate">
                      {conv.lastMessage}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F23868] text-white font-mono-num text-[10px] font-bold shrink-0">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleMuteConversation(conv.id)}
                  title={conv.isMuted ? t.inboxUnmute : t.inboxMute}
                  className="w-8 h-8 rounded-full bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
                >
                  {conv.isMuted ? <BellOff size={14} /> : <Volume2 size={14} />}
                </button>
                <button
                  type="button"
                  onClick={() => deleteConversation(conv.id)}
                  title={t.inboxDeleteConv}
                  className="w-8 h-8 rounded-full bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[#EF4444] flex items-center justify-center cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showNewChat &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 p-4"
            onClick={() => setShowNewChat(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[80vh] flex flex-col rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] overflow-hidden shadow-2xl"
            >
              <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
                  {t.inboxMsgCreator}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNewChat(false)}
                  aria-label={t.modalCloseAria}
                  className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="p-4 space-y-2 overflow-y-auto">
                {state.creators
                  .filter((c) => !c.isBlocked)
                  .map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        const conv = openOrCreateConversation(c);
                        setShowNewChat(false);
                        onNavigate({ name: 'ChatThread', conversationId: conv.id });
                      }}
                      className="w-full p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[var(--accent)] flex items-center gap-3 text-left cursor-pointer"
                    >
                      <CreatorAvatar displayName={c.displayName} size={38} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 text-sm font-bold text-[var(--text-primary)]">
                          <span className="truncate">{c.displayName}</span>
                          {c.verified && <VerifiedBadge size={13} />}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">
                          @{c.username} • {c.location}
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export const ChatThreadScreen: React.FC<{
  conversationId: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ conversationId, onBack, onNavigate }) => {
  const { state, markConversationRead, sendChatMessage } = useTikNp();
  const { t } = useTikNpI18n();
  const [text, setText] = useState('');

  const conv = state.conversations.find((c) => c.id === conversationId);
  const messages = useMemo(
    () =>
      state.chatMessages
        .filter((m) => m.conversationId === conversationId)
        .sort((a, b) => a.createdAt - b.createdAt),
    [state.chatMessages, conversationId]
  );

  React.useEffect(() => {
    if (conv && conv.unreadCount > 0) {
      markConversationRead(conv.id);
    }
  }, [conv, markConversationRead]);

  if (!conv) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <TikNpEmptyState
          title={t.inboxConvNotFound}
          subtitle={t.inboxConvDeletedDesc}
          actionLabel={t.back}
          onAction={onBack}
        />
      </div>
    );
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendChatMessage(conv.id, text);
    setText('');
  };

  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-6 py-2 sm:py-4 pb-[calc(16px+env(safe-area-inset-bottom))] md:pb-6 flex flex-col h-[calc(100dvh-16px)]">
      <div className="p-3.5 rounded-t-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-[var(--bg-primary)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'UserProfile', creatorId: conv.peerId })}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          >
            <CreatorAvatar displayName={conv.peerName} size={38} />
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                {conv.peerName}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                @{conv.peerUsername} {conv.isOnline ? `• ${t.online}` : ''}
              </div>
            </div>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--bg-primary)] border-x border-[var(--border-color)]">
        {messages.map((msg, idx) => {
          const showGroup = idx === 0 || messages[idx - 1].dayGroup !== msg.dayGroup;
          return (
            <React.Fragment key={msg.id}>
              {showGroup && (
                <div className="text-center">
                  <span className="px-3 py-1 rounded-full bg-[var(--bg-secondary)] text-[10px] font-semibold text-[var(--text-secondary)]">
                    {msg.dayGroup}
                  </span>
                </div>
              )}
              <div className={`flex ${msg.senderIsMe ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm ${
                    msg.senderIsMe
                      ? 'bg-[var(--accent)] text-white rounded-br-sm'
                      : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-bl-sm'
                  }`}
                >
                  <p className="break-words">{msg.text}</p>
                  <div
                    className={`text-[10px] mt-1 ${
                      msg.senderIsMe ? 'text-white/75 text-right' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {msg.timestampLabel}
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <form
        onSubmit={handleSend}
        className="p-3 rounded-b-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center gap-2"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={formatT(t.chatMessageTo, { username: conv.peerUsername })}
          className="flex-1 px-4 py-2.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="w-10 h-10 rounded-full bg-[var(--accent)] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export const NotificationsScreen: React.FC<{
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ onBack, onNavigate }) => {
  const { state, markAllNotificationsRead, markNotificationRead, toggleFollow } = useTikNp();
  const { t } = useTikNpI18n();
  const [category, setCategory] = useState<NotificationCategory>(NotificationCategory.ALL);

  const categories = Object.values(NotificationCategory);
  const filtered = useMemo(() => {
    if (category === NotificationCategory.ALL) return state.notifications;
    return state.notifications.filter((n) => n.category === category);
  }, [state.notifications, category]);

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 pb-24 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
          </button>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)] truncate">
            {t.notificationsTitle}
          </h1>
        </div>
        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          <CheckCheck size={14} className="text-[#22C55E]" /> {t.notificationsMarkAllRead}
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              category === cat
                ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_12px_rgba(242,56,104,0.45)]'
                : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
            }`}
          >
            {translateNotificationCategory(cat, t)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <TikNpEmptyState
          title={t.notificationsEmpty}
          subtitle={t.notifEmptySubtitle}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const creator = state.creators.find((c) => c.id === item.actorId);
            return (
              <div
                key={item.id}
                onClick={() => markNotificationRead(item.id)}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  item.isRead
                    ? 'bg-[var(--bg-secondary)] border-[var(--border-color)]'
                    : 'bg-[var(--accent)]/10 border-[var(--accent)]/45'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CreatorAvatar displayName={item.actorName} size={42} />
                  <div className="min-w-0">
                    <div className="text-sm text-[var(--text-primary)]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigate({ name: 'UserProfile', creatorId: item.actorId });
                        }}
                        className="font-bold hover:underline cursor-pointer"
                      >
                        {item.actorName}
                      </button>{' '}
                      <span className="text-[var(--text-secondary)]">{item.message}</span>
                    </div>
                    {item.previewText && (
                      <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                        {item.previewText}
                      </p>
                    )}
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      {item.timeLabel} • {translateNotificationCategory(item.category, t)}
                    </div>
                  </div>
                </div>

                {item.category === NotificationCategory.FOLLOWERS && creator && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFollow(creator.id);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                      creator.isFollowing
                        ? 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)]'
                        : 'bg-[var(--accent)] text-white'
                    }`}
                  >
                    {creator.isFollowing ? t.inboxFriends : t.inboxFollowBack}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
