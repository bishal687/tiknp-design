package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.data.local.TikNpSeedData
import com.example.data.model.ChatMessage
import com.example.data.model.CoinPackage
import com.example.data.model.Conversation
import com.example.data.model.CreatorProfile
import com.example.data.model.GiftHistoryRecord
import com.example.data.model.GiftItem
import com.example.data.model.LiveChatMessage
import com.example.data.model.LiveSession
import com.example.data.model.MusicTrack
import com.example.data.model.NotificationItem
import com.example.data.model.PaymentProvider
import com.example.data.model.PostComment
import com.example.data.model.UserPreferencesState
import com.example.data.model.VideoPost
import com.example.data.model.WalletTransaction
import com.example.data.repository.TikNpRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID

data class TikNpUiState(
    val prefs: UserPreferencesState = UserPreferencesState(),
    val creators: List<CreatorProfile> = emptyList(),
    val posts: List<VideoPost> = emptyList(),
    val transactions: List<WalletTransaction> = emptyList(),
    val giftHistory: List<GiftHistoryRecord> = emptyList(),
    val conversations: List<Conversation> = emptyList(),
    val notifications: List<NotificationItem> = emptyList(),
    val liveSessions: List<LiveSession> = TikNpSeedData.liveSessions,
    val musicTracks: List<MusicTrack> = TikNpSeedData.musicTracks,
    val coinPackages: List<CoinPackage> = TikNpSeedData.coinPackages,
    val giftCatalog: List<GiftItem> = TikNpSeedData.giftCatalog,
    val isMuted: Boolean = true,
    val isSeeded: Boolean = false
) {
    val publishedPosts: List<VideoPost>
        get() = posts.filter { !it.isDraft }

    val draftPosts: List<VideoPost>
        get() = posts.filter { it.isDraft && it.creatorId == TikNpSeedData.MY_USER_ID }

    val myPublishedPosts: List<VideoPost>
        get() = posts.filter { !it.isDraft && it.creatorId == TikNpSeedData.MY_USER_ID }

    val followingCreatorIds: Set<String>
        get() = creators.filter { it.isFollowing }.map { it.id }.toSet()

    val unreadMessagesCount: Int
        get() = conversations.sumOf { it.unreadCount }

    val unreadNotificationsCount: Int
        get() = notifications.count { !it.isRead }

    val totalInboxBadge: Int
        get() = unreadMessagesCount + unreadNotificationsCount
}

class TikNpViewModel(
    private val repository: TikNpRepository
) : ViewModel() {

    private val _isMuted = MutableStateFlow(true)
    private val _isSeeded = MutableStateFlow(false)

    private val _liveChats = MutableStateFlow<Map<String, List<LiveChatMessage>>>(
        TikNpSeedData.liveSessions.associate { it.id to TikNpSeedData.initialLiveChat }
    )
    val liveChats: StateFlow<Map<String, List<LiveChatMessage>>> = _liveChats.asStateFlow()

    private val _liveGoalProgress = MutableStateFlow<Map<String, Int>>(
        TikNpSeedData.liveSessions.associate { it.id to it.giftGoalCurrent }
    )
    val liveGoalProgress: StateFlow<Map<String, Int>> = _liveGoalProgress.asStateFlow()

    private val _toastEvents = MutableSharedFlow<String>(extraBufferCapacity = 8)
    val toastEvents: SharedFlow<String> = _toastEvents.asSharedFlow()

    val uiState: StateFlow<TikNpUiState> = combine(
        repository.preferences,
        repository.creators,
        repository.allPosts,
        repository.walletTransactions,
        repository.giftHistory,
        repository.conversations,
        repository.notifications,
        _isMuted,
        _isSeeded
    ) { values ->
        @Suppress("UNCHECKED_CAST")
        TikNpUiState(
            prefs = values[0] as UserPreferencesState,
            creators = values[1] as List<CreatorProfile>,
            posts = values[2] as List<VideoPost>,
            transactions = values[3] as List<WalletTransaction>,
            giftHistory = values[4] as List<GiftHistoryRecord>,
            conversations = values[5] as List<Conversation>,
            notifications = values[6] as List<NotificationItem>,
            isMuted = values[7] as Boolean,
            isSeeded = values[8] as Boolean
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = TikNpUiState()
    )

    init {
        viewModelScope.launch {
            repository.ensureSeeded()
            _isSeeded.value = true
        }
    }

    fun observeComments(postId: String): Flow<List<PostComment>> = repository.observeComments(postId)
    fun observeMessages(conversationId: String): Flow<List<ChatMessage>> = repository.observeMessages(conversationId)

    fun toggleMute() {
        _isMuted.update { !it }
    }

    fun toggleLikePost(postId: String) {
        viewModelScope.launch { repository.toggleLikePost(postId) }
    }

    fun toggleSavePost(postId: String) {
        viewModelScope.launch {
            repository.toggleSavePost(postId)
        }
    }

    fun sharePost(postId: String) {
        viewModelScope.launch {
            repository.incrementSharePost(postId)
            _toastEvents.emit("Share link copied for TikNP video")
        }
    }

    fun addComment(postId: String, text: String, parentCommentId: String? = null) {
        val prefs = uiState.value.prefs
        viewModelScope.launch {
            repository.addComment(
                postId = postId,
                authorName = prefs.myDisplayName,
                authorUsername = prefs.myUsername,
                text = text,
                parentCommentId = parentCommentId
            )
        }
    }

    fun toggleLikeComment(commentId: String) {
        viewModelScope.launch { repository.toggleLikeComment(commentId) }
    }

    fun toggleFollowCreator(creatorId: String) {
        viewModelScope.launch { repository.toggleFollowCreator(creatorId) }
    }

    fun toggleBlockCreator(creatorId: String, currentlyBlocked: Boolean) {
        viewModelScope.launch {
            repository.setCreatorBlocked(creatorId, !currentlyBlocked)
            _toastEvents.emit(if (!currentlyBlocked) "Creator blocked" else "Creator unblocked")
        }
    }

    fun createOrSavePost(
        caption: String,
        hashtagsRaw: String,
        sound: MusicTrack,
        genreKey: String,
        videoUri: String?,
        isDraft: Boolean,
        visibility: String,
        onComplete: () -> Unit
    ) {
        val prefs = uiState.value.prefs
        val tags = hashtagsRaw.split(" ", ",")
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .map { if (it.startsWith("#")) it else "#$it" }
        viewModelScope.launch {
            repository.createOrSavePost(
                displayName = prefs.myDisplayName,
                username = prefs.myUsername,
                caption = caption,
                hashtags = tags,
                sound = sound,
                genreKey = genreKey,
                videoUri = videoUri,
                isDraft = isDraft,
                visibility = visibility
            )
            _toastEvents.emit(if (isDraft) "Saved to Drafts" else "Video published to TikNP!")
            onComplete()
        }
    }

    fun publishDraft(postId: String) {
        viewModelScope.launch {
            repository.publishDraft(postId)
            _toastEvents.emit("Draft published!")
        }
    }

    fun deletePost(postId: String) {
        viewModelScope.launch {
            repository.deletePost(postId)
            _toastEvents.emit("Video deleted")
        }
    }

    fun rechargeCoins(pkg: CoinPackage, provider: PaymentProvider, onDone: () -> Unit = {}) {
        viewModelScope.launch {
            repository.rechargeCoins(pkg, provider)
            _toastEvents.emit("Added ${pkg.coins + pkg.bonusCoins} coins (${provider.displayName} stub)")
            onDone()
        }
    }

    fun sendGift(
        gift: GiftItem,
        recipientUsername: String,
        liveSessionId: String? = null,
        onInsufficientCoins: () -> Unit = {}
    ) {
        viewModelScope.launch {
            val ok = repository.sendGift(gift, recipientUsername)
            if (!ok) {
                _toastEvents.emit("Insufficient coins — recharge in Wallet")
                onInsufficientCoins()
                return@launch
            }
            if (liveSessionId != null) {
                val sender = uiState.value.prefs.myUsername
                _liveChats.update { map ->
                    val list = map[liveSessionId].orEmpty() + LiveChatMessage(
                        id = "lc_${UUID.randomUUID().toString().take(6)}",
                        senderName = sender,
                        message = "sent ${gift.name}",
                        isGift = true,
                        giftEmoji = gift.emoji
                    )
                    map + (liveSessionId to list)
                }
                _liveGoalProgress.update { map ->
                    val current = map[liveSessionId] ?: 0
                    map + (liveSessionId to (current + gift.coinCost))
                }
            }
            _toastEvents.emit("Sent ${gift.emoji} ${gift.name} to @$recipientUsername")
        }
    }

    fun sendLiveChatMessage(sessionId: String, text: String) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return
        val sender = uiState.value.prefs.myUsername
        _liveChats.update { map ->
            val list = map[sessionId].orEmpty() + LiveChatMessage(
                id = "lc_${UUID.randomUUID().toString().take(6)}",
                senderName = sender,
                message = trimmed
            )
            map + (sessionId to list)
        }
    }

    fun sendDirectMessage(conversationId: String, text: String) {
        viewModelScope.launch { repository.sendDirectMessage(conversationId, text) }
    }

    fun openChatWithCreator(creator: CreatorProfile, onOpened: (String) -> Unit) {
        viewModelScope.launch {
            val convId = repository.startOrOpenConversation(creator)
            onOpened(convId)
        }
    }

    fun markConversationRead(conversationId: String) {
        viewModelScope.launch { repository.markConversationRead(conversationId) }
    }

    fun toggleMuteConversation(conversationId: String) {
        viewModelScope.launch { repository.toggleMuteConversation(conversationId) }
    }

    fun deleteConversation(conversationId: String) {
        viewModelScope.launch { repository.deleteConversation(conversationId) }
    }

    fun markNotificationRead(item: NotificationItem) {
        viewModelScope.launch { repository.markNotificationReadItem(item) }
    }

    fun markAllNotificationsRead() {
        viewModelScope.launch { repository.markAllNotificationsRead() }
    }

    fun setTheme(themeKey: String) {
        viewModelScope.launch { repository.setTheme(themeKey) }
    }

    fun toggleHideBalance() {
        viewModelScope.launch { repository.toggleHideBalance() }
    }

    fun updateProfile(displayName: String, username: String, bio: String, location: String) {
        viewModelScope.launch {
            repository.updateProfile(displayName, username, bio, location)
            _toastEvents.emit("Profile updated")
        }
    }

    fun updatePrivacy(
        privateAccount: Boolean? = null,
        allowComments: Boolean? = null,
        allowDuets: Boolean? = null,
        showActivityStatus: Boolean? = null,
        pushLikes: Boolean? = null,
        pushComments: Boolean? = null,
        pushFollowers: Boolean? = null,
        pushLive: Boolean? = null,
        language: String? = null
    ) {
        viewModelScope.launch {
            repository.updatePrivacy(
                privateAccount, allowComments, allowDuets, showActivityStatus,
                pushLikes, pushComments, pushFollowers, pushLive, language
            )
        }
    }

    fun signInStub(email: String, displayName: String? = null, asGuest: Boolean = false, onDone: () -> Unit = {}) {
        viewModelScope.launch {
            repository.signInStub(email, displayName, asGuest)
            _toastEvents.emit(if (asGuest) "Browsing as Guest" else "Signed in to TikNP (local demo)")
            onDone()
        }
    }

    fun signOutStub() {
        viewModelScope.launch {
            repository.signOutStub()
            _toastEvents.emit("Signed out")
        }
    }

    fun showMessage(msg: String) {
        _toastEvents.tryEmit(msg)
    }

    class Factory(private val repository: TikNpRepository) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return TikNpViewModel(repository) as T
        }
    }
}
