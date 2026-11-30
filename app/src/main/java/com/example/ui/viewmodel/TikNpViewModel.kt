package com.example.ui.viewmodel

import android.content.Context
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.BuildConfig
import com.example.data.local.TikNpSeedData
import com.example.data.model.ChatMessage
import com.example.data.model.CoinPackage
import com.example.data.model.Conversation
import com.example.data.model.CreatorProfile
import com.example.data.model.GiftHistoryRecord
import com.example.data.model.GiftItem
import com.example.data.model.LiveChatMessage
import com.example.data.model.LiveSession
import com.example.data.model.LiveStageParticipant
import com.example.data.model.MusicTrack
import com.example.data.model.NotificationItem
import com.example.data.model.PaymentProvider
import com.example.data.model.PostComment
import com.example.data.model.SupporterEntry
import com.example.data.model.UserPreferencesState
import com.example.data.model.VideoPost
import com.example.data.model.WalletTransaction
import com.example.data.remote.BackendConfig
import com.example.data.remote.GoogleSignInCredentialResult
import com.example.data.remote.LiveRealtimeEvent
import com.example.data.remote.MediaMtxWebRtcEngine
import com.example.data.remote.PortHealthStatus
import com.example.data.remote.ShortUploadProgress
import com.example.data.remote.ShortUploadStage
import com.example.data.remote.SocialAuthHelper
import com.example.data.remote.SocketConnectionState
import com.example.data.remote.TikNpApiClient
import com.example.data.remote.TikNpWebSocketClient
import com.example.data.remote.WebRtcConnectionState
import com.example.data.remote.network.ApiResult
import com.example.data.remote.network.AuthSessionResponseDto
import com.example.data.remote.network.CreateDraftRequestDto
import com.example.data.remote.network.DraftDto
import com.example.data.remote.network.JoinLiveResponseDto
import com.example.data.remote.network.StageInviteAcceptResponseDto
import com.example.data.remote.network.StartLiveSessionResponseDto
import com.example.data.remote.network.StreamingUriRequestBody
import com.example.data.repository.TikNpRepository
import com.facebook.FacebookSdk
import com.facebook.login.LoginManager
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID

enum class StartupDestination {
    CHECKING,
    AUTH,
    HOME
}

data class AuthUiState(
    val isSubmitting: Boolean = false,
    val errorMessage: String? = null,
    val infoMessage: String? = null,
    val pendingVerificationEmail: String? = null,
    val resetRequestedEmail: String? = null
)

data class PendingStageInvite(
    val sessionId: String,
    val hostUsername: String,
    val seatIndex: Int
)

data class LiveStageUiState(
    val isStartingLive: Boolean = false,
    val liveStartError: String? = null,
    val activeRoomError: String? = null,
    val endedSessionNotice: String? = null,
    val publishReadySent: Boolean = false,
    val isOnStageAsGuest: Boolean = false,
    val pendingStageInvite: PendingStageInvite? = null,
    val lastIceServers: List<com.example.data.remote.network.IceServerDto> = emptyList(),
    val lastViewerToken: String = ""
)

data class PaymentUiState(
    val isInitiating: Boolean = false,
    val isVerifying: Boolean = false,
    val pendingTransactionId: String? = null,
    val pendingProvider: PaymentProvider? = null,
    val pendingPackage: CoinPackage? = null,
    val pendingPaymentUrl: String? = null,
    val pendingPidx: String? = null,
    val errorMessage: String? = null,
    val successMessage: String? = null
)

data class CreatorAnalyticsUiState(
    val isLoading: Boolean = false,
    val isServerSynced: Boolean = false,
    val views7d: Int? = null,
    val totalLikes: Int? = null,
    val totalComments: Int? = null,
    val earnedCoins: Int? = null,
    val dailyViews: List<Pair<String, Int>> = emptyList(),
    val statusDetail: String = ""
)

data class EarningsUiState(
    val isLoading: Boolean = false,
    val isServerSynced: Boolean = false,
    val earnedCoins: Int? = null,
    val estimatedNpr: Int? = null,
    val availableNpr: Int = 0,
    val pendingNpr: Int = 0,
    val minimumCoinsThreshold: Int = 2000,
    val payoutStatus: String = "Policy Pending",
    val policyNotice: String = "",
    val supportedRails: List<String> = emptyList()
)

data class NotificationTargetRef(
    val postId: String? = null,
    val liveSessionId: String? = null
)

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
    val backendConfig: BackendConfig
        get() = BackendConfig.fromPreferences(prefs)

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
    private val repository: TikNpRepository,
    val apiClient: TikNpApiClient,
    val webSocketClient: TikNpWebSocketClient,
    val webRtcEngine: MediaMtxWebRtcEngine
) : ViewModel() {

    private val _isMuted = MutableStateFlow(true)
    private val _isSeeded = MutableStateFlow(false)
    private val _liveSessions = MutableStateFlow(TikNpSeedData.liveSessions)

    private val _liveChats = MutableStateFlow<Map<String, List<LiveChatMessage>>>(
        TikNpSeedData.liveSessions.associate { it.id to TikNpSeedData.initialLiveChat }
    )
    val liveChats: StateFlow<Map<String, List<LiveChatMessage>>> = _liveChats.asStateFlow()

    private val _liveGoalProgress = MutableStateFlow<Map<String, Int>>(
        TikNpSeedData.liveSessions.associate { it.id to it.giftGoalCurrent }
    )
    val liveGoalProgress: StateFlow<Map<String, Int>> = _liveGoalProgress.asStateFlow()

    private val _liveSupporters = MutableStateFlow<Map<String, List<SupporterEntry>>>(
        TikNpSeedData.liveSessions.associate { session ->
            session.id to listOf(
                SupporterEntry("ktm_comedy_club", "Roshni & Niraj", 1500, "🔥"),
                SupporterEntry("sita_pokhara", "Sita Gurung", 700, "👑"),
                SupporterEntry("momo_dai", "Bikash Tamang", 350, "🎻")
            )
        }
    )
    val liveSupporters: StateFlow<Map<String, List<SupporterEntry>>> = _liveSupporters.asStateFlow()

    private val _portStatuses = MutableStateFlow<List<PortHealthStatus>>(emptyList())
    val portStatuses: StateFlow<List<PortHealthStatus>> = _portStatuses.asStateFlow()

    private val _isProbingPorts = MutableStateFlow(false)
    val isProbingPorts: StateFlow<Boolean> = _isProbingPorts.asStateFlow()

    private val _uploadProgress = MutableStateFlow(ShortUploadProgress())
    val uploadProgress: StateFlow<ShortUploadProgress> = _uploadProgress.asStateFlow()

    private val _authUiState = MutableStateFlow(AuthUiState())
    val authUiState: StateFlow<AuthUiState> = _authUiState.asStateFlow()

    private val _startupDestination = MutableStateFlow(StartupDestination.CHECKING)
    val startupDestination: StateFlow<StartupDestination> = _startupDestination.asStateFlow()

    private val _liveStageUiState = MutableStateFlow(LiveStageUiState())
    val liveStageUiState: StateFlow<LiveStageUiState> = _liveStageUiState.asStateFlow()

    private val _paymentUiState = MutableStateFlow(PaymentUiState())
    val paymentUiState: StateFlow<PaymentUiState> = _paymentUiState.asStateFlow()

    private val _remoteProfiles = MutableStateFlow<Map<String, CreatorProfile>>(emptyMap())
    private val _creatorAnalyticsState = MutableStateFlow(CreatorAnalyticsUiState())
    val creatorAnalyticsState: StateFlow<CreatorAnalyticsUiState> = _creatorAnalyticsState.asStateFlow()

    private val _earningsUiState = MutableStateFlow(EarningsUiState())
    val earningsUiState: StateFlow<EarningsUiState> = _earningsUiState.asStateFlow()

    private val _notificationTargets = MutableStateFlow<Map<String, NotificationTargetRef>>(emptyMap())
    val notificationTargets: StateFlow<Map<String, NotificationTargetRef>> = _notificationTargets.asStateFlow()

    private val tokenStorage get() = apiClient.networkModule.tokenStorage

    val wsConnected: StateFlow<Boolean> = webSocketClient.isConnected
    val socketState: StateFlow<SocketConnectionState> = webSocketClient.connectionState
    val webRtcState: StateFlow<WebRtcConnectionState> = webRtcEngine.connectionState
    val webRtcDetail: StateFlow<String> = webRtcEngine.statusDetail
    val participantTrackVersions: StateFlow<Map<String, Int>> = webRtcEngine.participantTrackVersions

    private val _toastEvents = MutableSharedFlow<String>(extraBufferCapacity = 8)
    val toastEvents: SharedFlow<String> = _toastEvents.asSharedFlow()

    private val _sessionExpiredNav = MutableSharedFlow<Unit>(extraBufferCapacity = 4)
    val sessionExpiredNav: SharedFlow<Unit> = _sessionExpiredNav.asSharedFlow()

    val uiState: StateFlow<TikNpUiState> = combine(
        repository.preferences,
        repository.creators,
        repository.allPosts,
        repository.walletTransactions,
        repository.giftHistory,
        repository.conversations,
        repository.notifications,
        _liveSessions,
        _isMuted,
        _isSeeded,
        _remoteProfiles
    ) { values ->
        @Suppress("UNCHECKED_CAST")
        val repoCreators = values[1] as List<CreatorProfile>
        @Suppress("UNCHECKED_CAST")
        val remoteMap = values[10] as Map<String, CreatorProfile>
        val mergedCreators = repoCreators.map { existing ->
            remoteMap[existing.id]?.copy(
                isFollowing = existing.isFollowing,
                isBlocked = existing.isBlocked
            ) ?: existing
        } + remoteMap.values.filter { remote -> repoCreators.none { it.id == remote.id } }

        @Suppress("UNCHECKED_CAST")
        TikNpUiState(
            prefs = values[0] as UserPreferencesState,
            creators = mergedCreators,
            posts = values[2] as List<VideoPost>,
            transactions = values[3] as List<WalletTransaction>,
            giftHistory = values[4] as List<GiftHistoryRecord>,
            conversations = values[5] as List<Conversation>,
            notifications = values[6] as List<NotificationItem>,
            liveSessions = values[7] as List<LiveSession>,
            isMuted = values[8] as Boolean,
            isSeeded = values[9] as Boolean
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = TikNpUiState()
    )

    init {
        viewModelScope.launch {
            restoreStartupSession()
        }
        viewModelScope.launch {
            repository.ensureSeeded()
            _isSeeded.value = true
            val prefs = repository.preferences.first()
            val config = BackendConfig.fromPreferences(prefs)
            apiClient.networkModule.updateEnvironment(config.toEnvironment())
            probeBackendPorts()
            syncRemoteFeed()
            refreshLiveSessions()
        }
        viewModelScope.launch {
            apiClient.networkModule.tokenRefreshAuthenticator.sessionExpiredEvents.collect {
                webSocketClient.disconnect()
                webRtcEngine.stop()
                repository.signOut()
                _paymentUiState.value = PaymentUiState()
                _authUiState.value = AuthUiState(
                    errorMessage = "Your session expired. Please sign in again."
                )
                if (_startupDestination.value == StartupDestination.HOME) {
                    _startupDestination.value = StartupDestination.AUTH
                    _sessionExpiredNav.tryEmit(Unit)
                }
                _toastEvents.emit("Session expired — please sign in again")
            }
        }
        viewModelScope.launch {
            webSocketClient.events.collect { event ->
                when (event) {
                    is LiveRealtimeEvent.ChatReceived -> {
                        _liveChats.update { map ->
                            val current = map[event.sessionId].orEmpty()
                            map + (event.sessionId to (current + LiveChatMessage(
                                id = "lc_ws_${UUID.randomUUID().toString().take(6)}",
                                senderName = event.senderName,
                                message = event.message,
                                isGift = event.isGift,
                                giftEmoji = event.giftEmoji
                            )))
                        }
                    }
                    is LiveRealtimeEvent.ViewerCountUpdated -> {
                        _liveSessions.update { list ->
                            list.map { s -> if (s.id == event.sessionId) s.copy(viewerCount = event.viewerCount) else s }
                        }
                    }
                    is LiveRealtimeEvent.StageParticipantsUpdated -> {
                        val capped = event.participants.take(MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS)
                        _liveSessions.update { list ->
                            list.map { s ->
                                if (s.id == event.sessionId) s.copy(participants = capped) else s
                            }
                        }
                        syncRemoteGuestSubscribers(capped)
                    }
                    is LiveRealtimeEvent.StageInviteReceived -> {
                        _liveStageUiState.update {
                            it.copy(
                                pendingStageInvite = PendingStageInvite(
                                    sessionId = event.sessionId,
                                    hostUsername = event.hostUsername,
                                    seatIndex = event.seatIndex
                                )
                            )
                        }
                    }
                    is LiveRealtimeEvent.LiveSessionEnded -> {
                        webRtcEngine.stop()
                        _liveSessions.update { list -> list.filterNot { it.id == event.sessionId } }
                        _liveStageUiState.update {
                            it.copy(
                                endedSessionNotice = event.reason,
                                isOnStageAsGuest = false,
                                pendingStageInvite = null
                            )
                        }
                        _toastEvents.emit(event.reason)
                    }
                    is LiveRealtimeEvent.DirectMessageReceived -> {
                        repository.receiveRemoteDirectMessage(
                            conversationId = event.conversationId,
                            senderName = event.senderName,
                            text = event.text,
                            messageId = event.messageId
                        )
                    }
                    is LiveRealtimeEvent.NotificationReceived -> {
                        if (event.targetPostId != null || event.targetLiveSessionId != null) {
                            _notificationTargets.update { map ->
                                map + (event.id to NotificationTargetRef(event.targetPostId, event.targetLiveSessionId))
                            }
                        }
                        repository.receiveRemoteNotification(
                            id = event.id,
                            category = event.category,
                            actorId = event.actorId,
                            actorName = event.actorName,
                            actorUsername = event.actorUsername,
                            message = event.message,
                            previewText = event.previewText
                        )
                    }
                    is LiveRealtimeEvent.ConnectionChanged -> Unit
                }
            }
        }
    }

    fun probeBackendPorts() {
        if (_isProbingPorts.value) return
        viewModelScope.launch {
            _isProbingPorts.value = true
            val config = uiState.value.backendConfig
            _portStatuses.value = apiClient.probeAllPorts(config)
            _isProbingPorts.value = false
        }
    }

    fun updateBackendConfig(config: BackendConfig) {
        viewModelScope.launch {
            apiClient.networkModule.updateEnvironment(config.toEnvironment())
            repository.updateBackendConfig(
                host = config.host,
                useTls = config.useTls,
                apiPort = config.apiPort,
                wsPort = config.wsPort,
                webrtcPort = config.webrtcPort,
                hlsPort = config.hlsPort,
                rtspPort = config.rtspPort,
                rtmpPort = config.rtmpPort,
                mediamtxApiPort = config.mediamtxApiPort,
                minioPort = config.minioPort
            )
            _toastEvents.emit("Saved backend endpoints — probing all 8 ports…")
            _isProbingPorts.value = true
            _portStatuses.value = apiClient.probeAllPorts(config)
            _isProbingPorts.value = false
        }
    }

    fun observeComments(postId: String): Flow<List<PostComment>> = repository.observeComments(postId)
    fun observeMessages(conversationId: String): Flow<List<ChatMessage>> = repository.observeMessages(conversationId)

    fun toggleMute() {
        _isMuted.update { !it }
    }

    fun syncRemoteFeed(tab: String = "for_you", cursor: String? = null, query: String? = null) {
        viewModelScope.launch {
            val result = apiClient.fetchFeed(uiState.value.backendConfig, tab = tab, cursor = cursor, limit = 10, sid = query)
            if (result is ApiResult.Success) {
                repository.syncFeedFromRemote(result.data.items)
            }
        }
    }

    fun fetchRemoteVideoDetail(postId: String) {
        if (postId.isBlank()) return
        viewModelScope.launch {
            val result = apiClient.fetchVideoByIdRemote(uiState.value.backendConfig, postId)
            if (result is ApiResult.Success) {
                repository.syncFeedFromRemote(emptyList())
            }
        }
    }

    fun syncPostComments(postId: String) {
        if (postId.isBlank()) return
        viewModelScope.launch {
            val result = apiClient.fetchCommentsRemote(uiState.value.backendConfig, postId)
            if (result is ApiResult.Success) {
                repository.syncCommentsFromRemote(postId, result.data.items)
            }
        }
    }

    fun loadCreatorProfile(creatorId: String) {
        if (creatorId.isBlank() || creatorId == TikNpSeedData.MY_USER_ID) return
        viewModelScope.launch {
            val result = apiClient.fetchUserProfileRemote(uiState.value.backendConfig, creatorId)
            if (result is ApiResult.Success) {
                val dto = result.data
                val resolvedId = dto.id.ifBlank { creatorId }
                val profile = CreatorProfile(
                    id = resolvedId,
                    username = dto.username.ifBlank { resolvedId },
                    displayName = dto.displayName.ifBlank { dto.username.ifBlank { "Creator" } },
                    bio = dto.bio.ifBlank { "TikNP Creator" },
                    location = dto.location.ifBlank { "Nepal" },
                    verified = dto.verified,
                    followersCount = dto.followersCount,
                    followingCount = dto.followingCount,
                    likesCount = dto.likesCount,
                    isFollowing = dto.isFollowing,
                    isBlocked = dto.isBlocked,
                    isLiveNow = uiState.value.liveSessions.any { it.hostId == resolvedId }
                )
                _remoteProfiles.update { it + (resolvedId to profile) }
                repository.syncCreatorRelation(resolvedId, dto.isFollowing, dto.isBlocked)
            }
        }
    }

    fun toggleLikePost(postId: String) {
        viewModelScope.launch {
            repository.toggleLikePost(postId)
            if (uiState.value.prefs.isLoggedIn && !uiState.value.prefs.isGuest) {
                val res = apiClient.postVideoLike(uiState.value.backendConfig, postId)
                if (!res.isSuccess) {
                    repository.toggleLikePost(postId) // rollback optimistic change
                    _toastEvents.emit("Could not sync like with server")
                }
            }
        }
    }

    fun toggleSavePost(postId: String) {
        viewModelScope.launch {
            repository.toggleSavePost(postId)
            if (uiState.value.prefs.isLoggedIn && !uiState.value.prefs.isGuest) {
                val res = apiClient.postVideoSave(uiState.value.backendConfig, postId)
                if (!res.isSuccess) {
                    repository.toggleSavePost(postId) // rollback optimistic change
                    _toastEvents.emit("Could not sync bookmark with server")
                }
            }
        }
    }

    fun sharePost(postId: String) {
        viewModelScope.launch {
            repository.incrementSharePost(postId)
            if (uiState.value.prefs.isLoggedIn && !uiState.value.prefs.isGuest) {
                apiClient.postVideoShare(uiState.value.backendConfig, postId)
            }
            _toastEvents.emit("Share sheet opened for TikNP video")
        }
    }

    fun addComment(postId: String, text: String, parentCommentId: String? = null) {
        val prefs = uiState.value.prefs
        viewModelScope.launch {
            if (prefs.isLoggedIn && !prefs.isGuest) {
                when (val res = apiClient.createCommentRemote(uiState.value.backendConfig, postId, text, parentCommentId)) {
                    is ApiResult.Success -> {
                        repository.syncCommentsFromRemote(postId, listOf(res.data))
                        return@launch
                    }
                    is ApiResult.HttpError -> {
                        _toastEvents.emit(res.message)
                        return@launch
                    }
                    is ApiResult.Unauthorized -> {
                        _toastEvents.emit("Sign in required to comment")
                        return@launch
                    }
                    is ApiResult.NetworkError -> {
                        _toastEvents.emit("Comment failed (${res.message})")
                        return@launch
                    }
                }
            }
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
        viewModelScope.launch {
            repository.toggleLikeComment(commentId)
        }
    }

    fun toggleFollowCreator(creatorId: String) {
        viewModelScope.launch {
            repository.toggleFollowCreator(creatorId)
            if (uiState.value.prefs.isLoggedIn && !uiState.value.prefs.isGuest) {
                val res = apiClient.toggleFollowRemote(uiState.value.backendConfig, creatorId)
                if (!res.isSuccess) {
                    repository.toggleFollowCreator(creatorId) // rollback optimistic toggle
                    _toastEvents.emit("Follow sync failed")
                }
            }
        }
    }

    fun toggleBlockCreator(creatorId: String, currentlyBlocked: Boolean) {
        viewModelScope.launch {
            if (uiState.value.prefs.isLoggedIn && !uiState.value.prefs.isGuest) {
                val res = apiClient.setBlockedRemote(uiState.value.backendConfig, creatorId, !currentlyBlocked)
                if (!res.isSuccess) {
                    _toastEvents.emit("Could not update block list on server")
                    return@launch
                }
            }
            repository.setCreatorBlocked(creatorId, !currentlyBlocked)
            _toastEvents.emit(if (!currentlyBlocked) "Creator blocked" else "Creator unblocked")
        }
    }

    fun publishShortFullPipeline(
        context: Context,
        caption: String,
        hashtagsRaw: String,
        sound: MusicTrack,
        genreKey: String,
        videoUri: Uri?,
        isDraft: Boolean,
        visibility: String,
        filterPreset: String,
        playbackSpeed: Float,
        trimRange: ClosedFloatingPointRange<Float>,
        textOverlay: String,
        allowComments: Boolean,
        allowDuets: Boolean,
        onComplete: () -> Unit
    ) {
        val prefs = uiState.value.prefs
        val config = uiState.value.backendConfig
        val tags = hashtagsRaw.split(" ", ",")
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .map { if (it.startsWith("#")) it else "#$it" }

        if (isDraft) {
            viewModelScope.launch {
                repository.createOrSavePost(
                    displayName = prefs.myDisplayName,
                    username = prefs.myUsername,
                    caption = caption,
                    hashtags = tags,
                    sound = sound,
                    genreKey = genreKey,
                    videoUri = videoUri?.toString(),
                    isDraft = true,
                    visibility = visibility
                )
                _toastEvents.emit("Saved to local Device Drafts")
                onComplete()
            }
            return
        }

        viewModelScope.launch {
            _uploadProgress.value = ShortUploadProgress(
                stage = ShortUploadStage.VALIDATING,
                progress = 0.08f,
                detail = "Inspecting video stream, trim (${trimRange.start.toInt()}s–${trimRange.endInclusive.toInt()}s) & $filterPreset"
            )

            if (!prefs.isLoggedIn || prefs.isGuest || tokenStorage.currentAccessToken().isBlank()) {
                _uploadProgress.value = ShortUploadProgress(
                    stage = ShortUploadStage.FAILED,
                    progress = 0f,
                    detail = "Authentication required",
                    errorMessage = "Sign in with a TikNP account to upload videos, or save a local draft."
                )
                return@launch
            }

            if (videoUri == null) {
                _uploadProgress.value = ShortUploadProgress(
                    stage = ShortUploadStage.FAILED,
                    progress = 0f,
                    detail = "No video file selected",
                    errorMessage = "Record with CameraX or pick an MP4 clip before publishing."
                )
                return@launch
            }

            val inspected = StreamingUriRequestBody.inspect(context, videoUri)
            if (inspected == null) {
                _uploadProgress.value = ShortUploadProgress(
                    stage = ShortUploadStage.FAILED,
                    progress = 0f,
                    detail = "Unreadable media URI",
                    errorMessage = "Could not open selected video file for streaming upload."
                )
                return@launch
            }

            // Step 1: Create draft post to obtain postId, then request presigned S3 upload
            _uploadProgress.value = ShortUploadProgress(
                stage = ShortUploadStage.REQUESTING_AUTH,
                progress = 0.16f,
                detail = "POST ${config.apiBaseUrl()}/api/v1/posts (draft)"
            )
            val draftResult = apiClient.createDraft(
                config = config,
                caption = caption.ifBlank { "Fresh short from Nepal" },
                visibility = visibility
            )
            val draft = when (draftResult) {
                is ApiResult.Success -> draftResult.data
                is ApiResult.Unauthorized -> {
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.FAILED,
                        progress = 0.16f,
                        detail = "Session unauthorized",
                        errorMessage = "Please sign in again before uploading."
                    )
                    return@launch
                }
                is ApiResult.HttpError -> {
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.FAILED,
                        progress = 0.16f,
                        detail = "Draft error HTTP ${draftResult.httpCode}",
                        errorMessage = draftResult.message
                    )
                    return@launch
                }
                is ApiResult.NetworkError -> {
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.FAILED,
                        progress = 0.16f,
                        detail = "API :${config.apiPort} unreachable",
                        errorMessage = "Cannot reach NestJS: ${draftResult.message}"
                    )
                    return@launch
                }
            }
            val postId = draft.postId

            // Step 2: Request presigned media upload for this post
            _uploadProgress.value = ShortUploadProgress(
                stage = ShortUploadStage.REQUESTING_AUTH,
                progress = 0.17f,
                detail = "POST ${config.apiBaseUrl()}/api/v1/posts/$postId/media (${inspected.sizeBytes / 1024} KB)"
            )
            val presignResult = apiClient.requestPresignedUpload(config, inspected, postId, 0)
            val presign = when (presignResult) {
                is ApiResult.Success -> presignResult.data
                is ApiResult.Unauthorized -> {
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.FAILED,
                        progress = 0.16f,
                        detail = "Session unauthorized",
                        errorMessage = "Please sign in again before uploading."
                    )
                    return@launch
                }
                is ApiResult.HttpError -> {
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.FAILED,
                        progress = 0.16f,
                        detail = "Presign error HTTP ${presignResult.httpCode}",
                        errorMessage = presignResult.message
                    )
                    return@launch
                }
                is ApiResult.NetworkError -> {
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.FAILED,
                        progress = 0.16f,
                        detail = "API :${config.apiPort} unreachable",
                        errorMessage = "Cannot reach NestJS upload authorization: ${presignResult.message}"
                    )
                    return@launch
                }
            }

            // Step 2: Stream MP4 bytes directly to presigned S3/MinIO URL (no Bearer header leaked)
            val storageResult = apiClient.uploadStreamToPresignedUrl(
                context = context,
                media = inspected,
                presign = presign,
                onProgress = { pct ->
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.UPLOADING,
                        progress = 0.20f + (pct * 0.55f),
                        detail = "PUT S3 presigned stream (${(pct * 100).toInt()}%)"
                    )
                }
            )
            if (storageResult !is ApiResult.Success) {
                val errMsg = when (storageResult) {
                    is ApiResult.HttpError -> storageResult.message
                    is ApiResult.NetworkError -> storageResult.message
                    else -> "Storage upload failed"
                }
                _uploadProgress.value = ShortUploadProgress(
                    stage = ShortUploadStage.FAILED,
                    progress = 0.55f,
                    detail = "S3 storage upload failed",
                    errorMessage = errMsg
                )
                return@launch
            }

            // Step 3: Publish post & metadata with NestJS
            _uploadProgress.value = ShortUploadProgress(
                stage = ShortUploadStage.FINALIZING,
                progress = 0.80f,
                detail = "POST ${config.apiBaseUrl()}/api/v1/posts/$postId/publish"
            )
            val finalizeResult = apiClient.finalizePresignedUpload(config = config, postId = postId)
            val finalized = when (finalizeResult) {
                is ApiResult.Success -> finalizeResult.data
                is ApiResult.HttpError -> {
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.FAILED,
                        progress = 0.80f,
                        detail = "Finalize HTTP ${finalizeResult.httpCode}",
                        errorMessage = finalizeResult.message
                    )
                    return@launch
                }
                is ApiResult.Unauthorized -> {
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.FAILED,
                        progress = 0.80f,
                        detail = "Unauthorized",
                        errorMessage = "Session expired while finalizing upload."
                    )
                    return@launch
                }
                is ApiResult.NetworkError -> {
                    _uploadProgress.value = ShortUploadProgress(
                        stage = ShortUploadStage.FAILED,
                        progress = 0.80f,
                        detail = "Finalize network error",
                        errorMessage = finalizeResult.message
                    )
                    return@launch
                }
            }

            // Step 4: Bounded transcoding status check before refreshing feed
            val remotePostId = postId
            _uploadProgress.value = ShortUploadProgress(
                stage = ShortUploadStage.TRANSCODING,
                progress = 0.90f,
                detail = "Server processing HLS & feed index…",
                remoteVideoId = remotePostId
            )
            if (remotePostId.isNotBlank()) {
                repeat(4) {
                    delay(1200)
                    val statusRes = apiClient.getVideoTranscodeStatus(config, remotePostId)
                    if (statusRes is ApiResult.Success) {
                        if (statusRes.data.allProcessed) {
                            return@repeat
                        } else if (statusRes.data.media.any { it.processingStatus.equals("failed", ignoreCase = true) }) {
                            _uploadProgress.value = ShortUploadProgress(
                                stage = ShortUploadStage.FAILED,
                                progress = 0.90f,
                                detail = "Transcoding failed",
                                errorMessage = statusRes.data.media.firstOrNull { it.processingStatus.equals("failed", ignoreCase = true) }?.error ?: "Server transcoding failed."
                            )
                            return@launch
                        }
                    }
                }
            }

            repository.createOrSavePost(
                displayName = prefs.myDisplayName,
                username = prefs.myUsername,
                caption = if (textOverlay.isNotBlank()) "$caption [$textOverlay]" else caption,
                hashtags = tags,
                sound = sound,
                genreKey = genreKey,
                videoUri = videoUri.toString(),
                isDraft = false,
                visibility = visibility
            )
            syncRemoteFeed()

            _uploadProgress.value = ShortUploadProgress(
                stage = ShortUploadStage.SYNCED,
                progress = 1f,
                detail = "Synced to NestJS & S3 storage",
                remoteVideoId = remotePostId
            )
            _toastEvents.emit("Published & synced to TikNP backend!")
            delay(500)
            _uploadProgress.value = ShortUploadProgress()
            onComplete()
        }
    }

    fun resetUploadProgress() {
        _uploadProgress.value = ShortUploadProgress()
    }

    fun publishDraft(postId: String) {
        viewModelScope.launch {
            repository.publishDraft(postId)
            _toastEvents.emit("Draft published!")
        }
    }

    fun deletePost(postId: String) {
        viewModelScope.launch {
            val prefs = uiState.value.prefs
            if (prefs.isLoggedIn && !prefs.isGuest && !postId.startsWith("p_user_") && tokenStorage.currentAccessToken().isNotBlank()) {
                val res = apiClient.deleteVideoRemote(uiState.value.backendConfig, postId)
                if (!res.isSuccess) {
                    _toastEvents.emit("Could not delete video from server")
                    return@launch
                }
            }
            repository.deletePost(postId)
            _toastEvents.emit("Video deleted")
        }
    }

    fun clearPaymentError() {
        _paymentUiState.update { it.copy(errorMessage = null) }
    }

    fun clearPaymentSuccess() {
        _paymentUiState.update { it.copy(successMessage = null) }
    }

    fun cancelPendingPayment() {
        _paymentUiState.value = PaymentUiState()
    }

    private fun validateCheckoutUrl(rawUrl: String, config: BackendConfig): String? {
        val trimmed = rawUrl.trim()
        if (trimmed.isEmpty()) return null
        val parsed = runCatching { Uri.parse(trimmed) }.getOrNull() ?: return null
        val scheme = parsed.scheme?.lowercase().orEmpty()
        val host = parsed.host?.lowercase().orEmpty()
        if (host.isBlank()) return null
        return when {
            scheme == "https" -> trimmed
            scheme == "http" && BuildConfig.DEBUG && host == config.host.lowercase() -> trimmed
            else -> null
        }
    }

    fun syncWalletAndTransactions() {
        val prefs = uiState.value.prefs
        if (!prefs.isLoggedIn || prefs.isGuest || tokenStorage.currentAccessToken().isBlank()) return
        val config = uiState.value.backendConfig
        viewModelScope.launch {
            when (val summary = apiClient.fetchWalletSummary(config)) {
                is ApiResult.Success -> repository.syncWalletSummaryFromRemote(summary.data)
                else -> Unit
            }
            when (val txRes = apiClient.fetchWalletTransactions(config)) {
                is ApiResult.Success -> repository.syncWalletTransactionsFromRemote(txRes.data)
                else -> Unit
            }
        }
    }

    fun syncEarningsAndGiftHistory() {
        val prefs = uiState.value.prefs
        if (!prefs.isLoggedIn || prefs.isGuest || tokenStorage.currentAccessToken().isBlank()) {
            _earningsUiState.update {
                it.copy(isLoading = false, isServerSynced = false)
            }
            return
        }
        val config = uiState.value.backendConfig
        viewModelScope.launch {
            _earningsUiState.update { it.copy(isLoading = true) }
            when (val historyRes = apiClient.fetchSentGiftHistoryRemote(config)) {
                is ApiResult.Success -> repository.syncGiftHistoryFromRemote(historyRes.data)
                else -> Unit
            }
            when (val earnRes = apiClient.fetchEarningsSummaryRemote(config)) {
                is ApiResult.Success -> {
                    val dto = earnRes.data
                    _earningsUiState.value = EarningsUiState(
                        isLoading = false,
                        isServerSynced = true,
                        earnedCoins = dto.earnedCoins,
                        estimatedNpr = dto.estimatedNpr,
                        availableNpr = dto.availableNpr,
                        pendingNpr = dto.pendingNpr,
                        minimumCoinsThreshold = dto.minimumCoinsThreshold.coerceAtLeast(1),
                        payoutStatus = dto.payoutStatus.ifBlank { "Policy Pending" },
                        policyNotice = dto.policyNotice,
                        supportedRails = dto.supportedRails
                    )
                }
                else -> {
                    _earningsUiState.update { it.copy(isLoading = false, isServerSynced = false) }
                }
            }
        }
    }

    fun refreshCreatorAnalytics() {
        val prefs = uiState.value.prefs
        if (!prefs.isLoggedIn || prefs.isGuest || tokenStorage.currentAccessToken().isBlank()) {
            _creatorAnalyticsState.value = CreatorAnalyticsUiState(
                isLoading = false,
                isServerSynced = false,
                statusDetail = "Sign in to sync Creator Studio analytics"
            )
            return
        }
        val config = uiState.value.backendConfig
        viewModelScope.launch {
            _creatorAnalyticsState.update { it.copy(isLoading = true, statusDetail = "Syncing with NestJS…") }
            when (val res = apiClient.fetchCreatorAnalyticsRemote(config)) {
                is ApiResult.Success -> {
                    val dto = res.data
                    _creatorAnalyticsState.value = CreatorAnalyticsUiState(
                        isLoading = false,
                        isServerSynced = true,
                        views7d = 0,
                        totalLikes = 0,
                        totalComments = 0,
                        earnedCoins = dto.creatorEarnedCoins,
                        dailyViews = emptyList(),
                        statusDetail = "Synced • NestJS :${config.apiPort}"
                    )
                }
                else -> {
                    _creatorAnalyticsState.value = CreatorAnalyticsUiState(
                        isLoading = false,
                        isServerSynced = false,
                        statusDetail = "Showing published post totals (analytics API unavailable)"
                    )
                }
            }
        }
    }

    fun initiateCoinRecharge(
        pkg: CoinPackage,
        provider: PaymentProvider,
        onLaunchUrl: (String) -> Unit
    ) {
        val prefs = uiState.value.prefs
        val config = uiState.value.backendConfig
        if (!prefs.isLoggedIn || prefs.isGuest || tokenStorage.currentAccessToken().isBlank()) {
            val msg = "Sign in with a TikNP account to recharge coins."
            _paymentUiState.update { it.copy(isInitiating = false, errorMessage = msg) }
            _toastEvents.tryEmit(msg)
            return
        }

        viewModelScope.launch {
            _paymentUiState.update {
                it.copy(
                    isInitiating = true,
                    errorMessage = null,
                    successMessage = null
                )
            }
            val providerPath = if (provider == PaymentProvider.KHALTI) "khalti" else "esewa"
            val idempotencyKey = java.util.UUID.randomUUID().toString()
            when (val res = apiClient.initiatePaymentRemote(config, pkg.id, providerPath, idempotencyKey)) {
                is ApiResult.Success -> {
                    val dto = res.data
                    if (dto.orderId.isBlank()) {
                        _paymentUiState.update {
                            it.copy(
                                isInitiating = false,
                                errorMessage = "Server returned an empty payment order reference."
                            )
                        }
                        return@launch
                    }
                    val rawUrl = dto.status
                    val safeUrl = if (rawUrl.isNotEmpty()) validateCheckoutUrl(rawUrl, config) else null
                    _paymentUiState.value = PaymentUiState(
                        isInitiating = false,
                        pendingTransactionId = dto.orderId,
                        pendingProvider = provider,
                        pendingPackage = pkg,
                        pendingPaymentUrl = safeUrl,
                        pendingPidx = null
                    )
                    if (safeUrl != null) {
                        onLaunchUrl(safeUrl)
                    } else {
                        _toastEvents.emit("Checkout initiated (${dto.orderId}) — tap Verify Payment after completing ${provider.displayName}.")
                    }
                }
                is ApiResult.Unauthorized -> {
                    _paymentUiState.update {
                        it.copy(isInitiating = false, errorMessage = "Session expired — sign in again to recharge coins.")
                    }
                }
                is ApiResult.HttpError -> {
                    _paymentUiState.update {
                        it.copy(isInitiating = false, errorMessage = "Checkout failed (HTTP ${res.httpCode}): ${res.message}")
                    }
                }
                is ApiResult.NetworkError -> {
                    _paymentUiState.update {
                        it.copy(isInitiating = false, errorMessage = "Cannot reach NestJS payment gateway: ${res.message}")
                    }
                }
            }
        }
    }

    fun verifyPendingPayment(
        transactionIdOverride: String? = null,
        pidxOverride: String? = null,
        refId: String? = null,
        onVerified: () -> Unit = {}
    ) {
        val current = _paymentUiState.value
        val prefs = uiState.value.prefs
        val config = uiState.value.backendConfig
        if (!prefs.isLoggedIn || prefs.isGuest || tokenStorage.currentAccessToken().isBlank()) {
            _paymentUiState.update { it.copy(errorMessage = "Sign in required to verify payment.") }
            return
        }
        val txId = transactionIdOverride?.takeIf { it.isNotBlank() } ?: current.pendingTransactionId
        val provider = current.pendingProvider
        val pkg = current.pendingPackage
        if (txId.isNullOrBlank() || provider == null || pkg == null) {
            _paymentUiState.update { it.copy(errorMessage = "No pending payment transaction to verify.") }
            return
        }

        viewModelScope.launch {
            _paymentUiState.update { it.copy(isVerifying = true, errorMessage = null) }
            val providerPath = if (provider == PaymentProvider.KHALTI) "khalti" else "esewa"
            val verifyPayload = mapOf(
                "pidx" to (pidxOverride?.takeIf { it.isNotBlank() } ?: current.pendingPidx ?: ""),
                "refId" to (refId?.takeIf { it.isNotBlank() } ?: "")
            )
            when (val res = apiClient.verifyPaymentRemote(
                config = config,
                orderId = txId,
                provider = providerPath,
                data = verifyPayload
            )) {
                is ApiResult.Success -> {
                    val verifyResp = res.data
                    val verified = verifyResp["verified"] as? Boolean ?: false
                    if (verified) {
                        repository.recordServerVerifiedRecharge(pkg, provider, verifyResp)
                        syncWalletAndTransactions()
                        val credited = verifyResp["creditedCoins"]?.toString()?.toInt() ?: (pkg.coins + pkg.bonusCoins)
                        _paymentUiState.value = PaymentUiState(
                            successMessage = "Verified! Added $credited coins via ${provider.displayName}."
                        )
                        _toastEvents.emit("Verified +$credited coins via ${provider.displayName}")
                        onVerified()
                    } else {
                        _paymentUiState.update {
                            it.copy(
                                isVerifying = false,
                                errorMessage = verifyResp["message"]?.toString()?.ifBlank {
                                    "Gateway status: ${verifyResp["status"]}. Complete checkout and tap Verify again."
                                }
                            )
                        }
                    }
                }
                is ApiResult.Unauthorized -> {
                    _paymentUiState.update {
                        it.copy(isVerifying = false, errorMessage = "Session expired — sign in again to verify payment.")
                    }
                }
                is ApiResult.HttpError -> {
                    _paymentUiState.update {
                        it.copy(isVerifying = false, errorMessage = "Verification failed (HTTP ${res.httpCode}): ${res.message}")
                    }
                }
                is ApiResult.NetworkError -> {
                    _paymentUiState.update {
                        it.copy(isVerifying = false, errorMessage = "Cannot reach NestJS verify endpoint: ${res.message}")
                    }
                }
            }
        }
    }

    fun handlePaymentCallbackUri(uri: Uri) {
        if (!uri.scheme.equals("tiknp", ignoreCase = true) ||
            !uri.host.equals("payment", ignoreCase = true)
        ) {
            return
        }
        val status = uri.getQueryParameter("status").orEmpty()
        if (status.equals("User canceled", ignoreCase = true) ||
            status.equals("FAILED", ignoreCase = true) ||
            status.equals("CANCELED", ignoreCase = true)
        ) {
            _paymentUiState.update {
                it.copy(
                    isInitiating = false,
                    isVerifying = false,
                    errorMessage = "Payment cancelled by user ($status)."
                )
            }
            _toastEvents.tryEmit("Payment cancelled")
            return
        }
        val txId = uri.getQueryParameter("transactionId")
            ?: uri.getQueryParameter("transaction_id")
            ?: uri.getQueryParameter("purchase_order_id")
            ?: uri.getQueryParameter("oid")
        val pidx = uri.getQueryParameter("pidx")
        val refId = uri.getQueryParameter("refId")
            ?: uri.getQueryParameter("ref_id")
            ?: uri.getQueryParameter("transaction_code")
        verifyPendingPayment(
            transactionIdOverride = txId,
            pidxOverride = pidx,
            refId = refId
        )
    }

    fun sendGift(
        gift: GiftItem,
        recipientUsername: String,
        liveSessionId: String? = null,
        onInsufficientCoins: () -> Unit = {}
    ) {
        val prefs = uiState.value.prefs
        val config = uiState.value.backendConfig
        if (!prefs.isLoggedIn || prefs.isGuest || tokenStorage.currentAccessToken().isBlank()) {
            _toastEvents.tryEmit("Sign in with a TikNP account to send gifts")
            return
        }

        viewModelScope.launch {
            val giftPostId = liveSessionId ?: "gift_${UUID.randomUUID().toString()}"
            when (val res = apiClient.sendGiftRemote(
                config = config,
                postId = giftPostId,
                giftId = gift.id,
                idempotencyKey = UUID.randomUUID().toString()
            )) {
                is ApiResult.Success -> {
                    repository.recordServerVerifiedGift(gift, recipientUsername, emptyMap())
                    if (liveSessionId != null) {
                        val sender = prefs.myUsername
                        webSocketClient.sendLiveGift(liveSessionId, sender, gift.name, gift.emoji, gift.coinCost)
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
                        val displayName = prefs.myDisplayName
                        _liveSupporters.update { map ->
                            val currentList = map[liveSessionId].orEmpty()
                            val existing = currentList.firstOrNull { it.username == sender }
                            val updated = if (existing != null) {
                                currentList.map {
                                    if (it.username == sender) {
                                        it.copy(
                                            coinsContributed = it.coinsContributed + gift.coinCost,
                                            topGiftEmoji = gift.emoji
                                        )
                                    } else {
                                        it
                                    }
                                }
                            } else {
                                currentList + SupporterEntry(sender, displayName, gift.coinCost, gift.emoji)
                            }.sortedByDescending { it.coinsContributed }
                            map + (liveSessionId to updated)
                        }
                    }
                    _toastEvents.emit("Sent ${gift.emoji} ${gift.name} to @$recipientUsername")
                }
                is ApiResult.HttpError -> {
                    if (res.httpCode == 400 || res.httpCode == 402 ||
                        res.message.contains("insufficient", ignoreCase = true) ||
                        res.message.contains("balance", ignoreCase = true)
                    ) {
                        _toastEvents.emit("Insufficient coins — recharge in Wallet")
                        onInsufficientCoins()
                    } else {
                        _toastEvents.emit("Gift rejected: ${res.message}")
                    }
                }
                is ApiResult.Unauthorized -> {
                    _toastEvents.emit("Session expired — sign in again to send gifts")
                }
                is ApiResult.NetworkError -> {
                    _toastEvents.emit("Cannot reach server to send gift: ${res.message}")
                }
            }
        }
    }

    fun clearLiveStartError() {
        _liveStageUiState.update { it.copy(liveStartError = null) }
    }

    fun refreshLiveSessions() {
        viewModelScope.launch {
            val result = apiClient.fetchLiveSessions(uiState.value.backendConfig)
            if (result is ApiResult.Success) {
                val sessionsData = result.data
                val sessionsList = when (val raw = sessionsData["sessions"] ?: sessionsData["items"] ?: sessionsData["data"]) {
                    is List<*> -> raw
                    else -> emptyList<Any>()
                }
                val remoteSessions = sessionsList.map { dto ->
                    val map = dto as? Map<*, *> ?: emptyMap<String, Any>()
                    LiveSession(
                        id = map["id"]?.toString() ?: "",
                        hostId = map["hostId"]?.toString() ?: map["host_id"]?.toString() ?: "",
                        hostName = map["hostName"]?.toString() ?: map["host_username"]?.toString() ?: "",
                        hostUsername = map["hostUsername"]?.toString() ?: map["host_username"]?.toString() ?: "",
                        hostVerified = (map["hostVerified"] ?: map["host_verified"] ?: false) as? Boolean ?: false,
                        title = map["title"]?.toString() ?: "",
                        category = map["category"]?.toString() ?: "",
                        viewerCount = (map["viewerCount"] ?: map["viewer_count"] ?: 0) as? Int ?: 0,
                        giftGoalCurrent = (map["giftGoalCurrent"] ?: map["gift_goal_current"] ?: 0) as? Int ?: 0,
                        giftGoalTarget = ((map["giftGoalTarget"] ?: map["gift_goal_target"] ?: 1000) as? Int ?: 1000).coerceAtLeast(100),
                        isScheduled = (map["isScheduled"] ?: map["is_scheduled"] ?: false) as? Boolean ?: false,
                        scheduledTimeLabel = map["scheduledTimeLabel"]?.toString() ?: map["scheduled_time_label"]?.toString(),
                        genreKey = map["genreKey"]?.toString() ?: map["genre_key"]?.toString() ?: "",
                        streamKey = map["streamKey"]?.toString() ?: map["stream_key"]?.toString() ?: map["id"]?.toString() ?: "",
                        whipUrl = map["whipUrl"]?.toString() ?: map["whip_url"]?.toString(),
                        whepUrl = map["whepUrl"]?.toString() ?: map["whep_url"]?.toString(),
                        hlsUrl = map["hlsUrl"]?.toString() ?: map["hls_url"]?.toString(),
                        isBackendLive = !((map["isScheduled"] ?: map["is_scheduled"] ?: false) as? Boolean ?: false),
                        maxParticipants = ((map["maxParticipants"] ?: map["max_participants"] ?: 16) as? Int ?: 16).coerceIn(1, MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS),
                        participants = emptyList()
                    )
                }
                if (remoteSessions.isNotEmpty()) {
                    _liveSessions.value = remoteSessions
                }
            }
        }
    }

    fun startHostLiveBroadcast(
        title: String,
        category: String,
        giftGoalTarget: Int,
        useFrontCamera: Boolean = true,
        onSessionCreated: (String) -> Unit
    ) {
        val prefs = uiState.value.prefs
        val config = uiState.value.backendConfig
        val accessToken = tokenStorage.currentAccessToken()

        if (!prefs.isLoggedIn || prefs.isGuest || accessToken.isBlank()) {
            val msg = "Sign in with a TikNP account so NestJS can authorize your MediaMTX publish token."
            _liveStageUiState.update { it.copy(isStartingLive = false, liveStartError = msg) }
            _toastEvents.tryEmit(msg)
            return
        }

        val genreKey = when (category.lowercase()) {
            "music", "gaming", "travel", "food", "comedy", "fashion", "sports", "technology" -> category.lowercase()
            else -> "lifestyle"
        }

        viewModelScope.launch {
            _liveStageUiState.update {
                it.copy(
                    isStartingLive = true,
                    liveStartError = null,
                    activeRoomError = null,
                    endedSessionNotice = null,
                    publishReadySent = false
                )
            }

            val finalTitle = title.ifBlank { "Live with @${prefs.myUsername}" }
            when (val res = apiClient.startBackendLiveSession(
                config = config,
                title = finalTitle,
                description = "",
                visibility = "public",
                category = category,
                scheduledAt = null
            )) {
                is ApiResult.Success -> {
                    val dto = res.data
                    val sessionId = dto.resolvedSessionId()
                    val finalKey = dto.streamKey
                    val whipUrl = dto.whipUrl?.takeIf { it.isNotBlank() } ?: config.whipUrl(finalKey)
                    val whepUrl = dto.whepUrl?.takeIf { it.isNotBlank() } ?: config.whepUrl(finalKey)
                    val hlsUrl = dto.hlsUrl?.takeIf { it.isNotBlank() } ?: config.hlsUrl(finalKey)
                    val maxParticipants = dto.maxParticipants

                    if (sessionId.isBlank() || finalKey.isBlank()) {
                        val err = "NestJS returned incomplete LIVE publish credentials."
                        _liveStageUiState.update { it.copy(isStartingLive = false, liveStartError = err) }
                        _toastEvents.emit(err)
                        return@launch
                    }

                    val hostParticipant = LiveStageParticipant(
                        userId = TikNpSeedData.MY_USER_ID,
                        username = prefs.myUsername,
                        displayName = prefs.myDisplayName,
                        role = "HOST",
                        streamKey = finalKey,
                        whepUrl = whepUrl,
                        seatIndex = 0,
                        isLocal = true
                    )

                    val hostSession = LiveSession(
                        id = sessionId,
                        hostId = TikNpSeedData.MY_USER_ID,
                        hostName = prefs.myDisplayName,
                        hostUsername = prefs.myUsername,
                        hostVerified = false,
                        title = finalTitle,
                        category = category,
                        viewerCount = 1,
                        giftGoalCurrent = 0,
                        giftGoalTarget = giftGoalTarget.coerceAtLeast(500),
                        isScheduled = false,
                        genreKey = genreKey,
                        streamKey = finalKey,
                        whipUrl = whipUrl,
                        whepUrl = whepUrl,
                        hlsUrl = hlsUrl,
                        isBackendLive = true,
                        maxParticipants = maxParticipants.coerceIn(1, MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS),
                        participants = listOf(hostParticipant),
                        publishReady = false
                    )

                    _liveSessions.update { listOf(hostSession) + it.filterNot { s -> s.hostId == TikNpSeedData.MY_USER_ID } }
                    _liveChats.update { it + (sessionId to emptyList()) }
                    _liveGoalProgress.update { it + (sessionId to 0) }
                    _liveSupporters.update { it + (sessionId to emptyList()) }

                    _liveStageUiState.update {
                        it.copy(
                            isStartingLive = false,
                            liveStartError = null,
                            lastIceServers = dto.iceServers
                        )
                    }

                    webSocketClient.connect(config, accessToken, sessionId)
                    webRtcEngine.startWhipPublish(
                        whipUrl = whipUrl,
                        useFrontCamera = useFrontCamera,
                        micMuted = false,
                        authToken = dto.publishToken,
                        iceServers = dto.iceServers,
                        onPublishConnected = {
                            viewModelScope.launch {
                                val readyRes = apiClient.markLivePublishReady(config, sessionId, finalKey)
                                val ok = readyRes.isSuccess
                                _liveStageUiState.update { it.copy(publishReadySent = ok) }
                                _liveSessions.update { list ->
                                    list.map { s -> if (s.id == sessionId) s.copy(publishReady = ok) else s }
                                }
                            }
                        }
                    )
                    _toastEvents.emit("Authorized by NestJS — publishing MediaMTX WHIP")
                    onSessionCreated(sessionId)
                }
                is ApiResult.Unauthorized -> {
                    val err = "Session expired or unauthorized (HTTP 401). Sign in again to Go LIVE."
                    _liveStageUiState.update { it.copy(isStartingLive = false, liveStartError = err) }
                    _toastEvents.emit(err)
                }
                is ApiResult.HttpError -> {
                    val err = "NestJS rejected LIVE start (HTTP ${res.httpCode}): ${res.message}"
                    _liveStageUiState.update { it.copy(isStartingLive = false, liveStartError = err) }
                    _toastEvents.emit(err)
                }
                is ApiResult.NetworkError -> {
                    val err = "Cannot reach NestJS LIVE gateway at ${config.apiBaseUrl()}: ${res.message}"
                    _liveStageUiState.update { it.copy(isStartingLive = false, liveStartError = err) }
                    _toastEvents.emit(err)
                }
            }
        }
    }

    fun joinLiveRoomAsViewer(session: LiveSession) {
        val config = uiState.value.backendConfig
        val accessToken = tokenStorage.currentAccessToken()

        _liveStageUiState.update {
            it.copy(
                activeRoomError = null,
                endedSessionNotice = null,
                isOnStageAsGuest = false,
                pendingStageInvite = null
            )
        }

        if (!session.isBackendLive) {
            webRtcEngine.stop()
            return
        }

        viewModelScope.launch {
            webSocketClient.connect(config, accessToken, session.id)
            when (val res = apiClient.joinLiveAsViewer(config, session.id, "webrtc")) {
                is ApiResult.Success -> {
                    val dto = res.data
                    val whep = dto.whepUrl?.takeIf { it.isNotBlank() } ?: session.whepUrl ?: config.whepUrl(session.streamKey)
                    val hls = dto.hlsUrl?.takeIf { it.isNotBlank() } ?: session.hlsUrl ?: config.hlsUrl(session.streamKey)
                    val mappedParticipants = dto.participants
                        .take(MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS)
                        .map { p ->
                            LiveStageParticipant(
                                userId = p.userId,
                                username = p.userUsername,
                                displayName = p.userDisplayName.ifBlank { p.userUsername },
                                role = p.role,
                                streamKey = "",
                                whepUrl = null,
                                micMuted = p.mediaState?.get("micMuted") ?: false,
                                cameraOff = p.mediaState?.get("cameraOff") ?: false,
                                seatIndex = 0
                            )
                        }

                    _liveSessions.update { list ->
                        list.map { s ->
                            if (s.id == session.id) {
                                s.copy(
                                    whepUrl = whep,
                                    hlsUrl = hls,
                                    maxParticipants = dto.maxParticipants.coerceIn(1, MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS),
                                    participants = if (mappedParticipants.isNotEmpty()) mappedParticipants else s.participants
                                )
                            } else {
                                s
                            }
                        }
                    }

                    _liveStageUiState.update {
                        it.copy(
                            lastIceServers = dto.iceServers,
                            lastViewerToken = dto.viewerToken
                        )
                    }

                    webRtcEngine.startWhepSubscribe(
                        whepUrl = whep,
                        authToken = dto.viewerToken,
                        iceServers = dto.iceServers,
                        fallbackHlsUrl = hls
                    )
                    syncRemoteGuestSubscribers(mappedParticipants, dto.viewerToken, dto.iceServers)
                }
                is ApiResult.Unauthorized -> {
                    _liveStageUiState.update {
                        it.copy(activeRoomError = "Sign in to watch authorized LIVE streams (HTTP 401).")
                    }
                }
                is ApiResult.HttpError -> {
                    _liveStageUiState.update {
                        it.copy(activeRoomError = "LIVE authorization failed (HTTP ${res.httpCode}): ${res.message}")
                    }
                }
                is ApiResult.NetworkError -> {
                    val fallbackHls = session.hlsUrl
                    if (!fallbackHls.isNullOrBlank()) {
                        webRtcEngine.switchToHlsFallback("NestJS unreachable — trying HLS playback")
                    }
                    _liveStageUiState.update {
                        it.copy(activeRoomError = "Cannot reach NestJS LIVE endpoint: ${res.message}")
                    }
                }
            }
        }
    }

    private fun syncRemoteGuestSubscribers(
        participants: List<LiveStageParticipant>,
        tokenOverride: String = _liveStageUiState.value.lastViewerToken,
        iceServersOverride: List<com.example.data.remote.network.IceServerDto> = _liveStageUiState.value.lastIceServers
    ) {
        val guests = participants
            .filter { !it.isLocal && !it.role.equals("HOST", ignoreCase = true) }
            .take(MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS - 1)
        val config = uiState.value.backendConfig
        guests.forEach { guest ->
            val guestWhep = guest.whepUrl ?: guest.streamKey?.let { config.whepUrl(it) }
            if (!guestWhep.isNullOrBlank()) {
                webRtcEngine.subscribeGuestWhep(
                    participantId = guest.userId,
                    whepUrl = guestWhep,
                    authToken = tokenOverride,
                    iceServers = iceServersOverride
                )
            }
        }
    }

    fun retryWhepPlayback(session: LiveSession) {
        joinLiveRoomAsViewer(session)
    }

    fun switchToHlsPlayback() {
        webRtcEngine.switchToHlsFallback("Switched manually to MediaMTX HLS playback")
    }

    fun inviteStageGuest(sessionId: String, targetUserId: String) {
        viewModelScope.launch {
            when (val res = apiClient.inviteStageGuest(uiState.value.backendConfig, sessionId, targetUserId, "guest")) {
                is ApiResult.Success -> _toastEvents.emit("Invited guest to multi-guest stage")
                is ApiResult.HttpError -> _toastEvents.emit(res.message)
                is ApiResult.Unauthorized -> _toastEvents.emit("Sign in required to manage stage")
                is ApiResult.NetworkError -> _toastEvents.emit("Stage invite failed: ${res.message}")
            }
        }
    }

    fun acceptStageInvite(sessionId: String, useFrontCamera: Boolean = true, accept: Boolean = true) {
        viewModelScope.launch {
            val config = uiState.value.backendConfig
            when (val res = apiClient.acceptStageInvite(config, sessionId, accept)) {
                is ApiResult.Success -> {
                    val dto = res.data
                    val whip = dto.whipUrl?.takeIf { it.isNotBlank() } ?: config.whipUrl(dto.streamKey)
                    _liveStageUiState.update {
                        it.copy(
                            pendingStageInvite = null,
                            isOnStageAsGuest = true,
                            lastIceServers = dto.iceServers
                        )
                    }
                    webRtcEngine.startWhipPublish(
                        whipUrl = whip,
                        useFrontCamera = useFrontCamera,
                        micMuted = false,
                        authToken = dto.publishToken,
                        iceServers = dto.iceServers
                    )
                    _toastEvents.emit("Joined LIVE stage (Seat ${dto.seatIndex + 1}/16)")
                }
                is ApiResult.HttpError -> _toastEvents.emit(res.message)
                is ApiResult.Unauthorized -> _toastEvents.emit("Sign in required to join stage")
                is ApiResult.NetworkError -> _toastEvents.emit("Could not join stage: ${res.message}")
            }
        }
    }

    fun declineStageInvite() {
        _liveStageUiState.update { it.copy(pendingStageInvite = null) }
    }

    fun leaveStage(session: LiveSession) {
        viewModelScope.launch {
            apiClient.leaveStage(uiState.value.backendConfig, session.id)
            _liveStageUiState.update { it.copy(isOnStageAsGuest = false) }
            joinLiveRoomAsViewer(session)
            _toastEvents.emit("Left multi-guest stage")
        }
    }

    fun removeStageGuest(sessionId: String, userId: String) {
        viewModelScope.launch {
            when (val res = apiClient.removeStageGuest(uiState.value.backendConfig, sessionId, userId)) {
                is ApiResult.Success -> {
                    webRtcEngine.unsubscribeGuest(userId)
                    _liveSessions.update { list ->
                        list.map { s ->
                            if (s.id == sessionId) {
                                s.copy(participants = s.participants.filterNot { it.userId == userId })
                            } else {
                                s
                            }
                        }
                    }
                    _toastEvents.emit("Removed participant from stage")
                }
                else -> Unit
            }
        }
    }

    fun leaveLiveRoom(sessionId: String? = null) {
        if (!sessionId.isNullOrBlank()) {
            webSocketClient.leaveLiveRoom(sessionId)
        }
        webRtcEngine.stop()
        _liveStageUiState.update {
            it.copy(
                activeRoomError = null,
                endedSessionNotice = null,
                isOnStageAsGuest = false,
                pendingStageInvite = null
            )
        }
    }

    fun endHostLiveBroadcast(sessionId: String) {
        webRtcEngine.stop()
        webSocketClient.leaveLiveRoom(sessionId)
        viewModelScope.launch {
            apiClient.stopBackendLiveSession(uiState.value.backendConfig, sessionId)
        }
        _liveSessions.update { list -> list.filterNot { it.id == sessionId && it.hostId == TikNpSeedData.MY_USER_ID } }
        _liveStageUiState.update { it.copy(publishReadySent = false) }
        _toastEvents.tryEmit("LIVE broadcast ended")
    }

    fun reportContent(postId: String, reason: String) {
        viewModelScope.launch {
            when (val res = apiClient.submitReport(uiState.value.backendConfig, postId, reason)) {
                is ApiResult.Success -> {
                    _toastEvents.emit("Reported $postId ($reason). Thank you for keeping TikNP safe.")
                }
                else -> {
                    _toastEvents.emit("Could not deliver report to server — please retry")
                }
            }
        }
    }

    fun sendLiveChatMessage(sessionId: String, text: String) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return
        val sender = uiState.value.prefs.myUsername
        webSocketClient.sendLiveChat(sessionId, sender, trimmed)
        _liveChats.update { map ->
            val list = map[sessionId].orEmpty() + LiveChatMessage(
                id = "lc_${UUID.randomUUID().toString().take(6)}",
                senderName = sender,
                message = trimmed
            )
            map + (sessionId to list)
        }
    }

    fun syncInboxAndNotifications() {
        val prefs = uiState.value.prefs
        if (!prefs.isLoggedIn || prefs.isGuest || tokenStorage.currentAccessToken().isBlank()) return
        val config = uiState.value.backendConfig
        viewModelScope.launch {
            when (val convRes = apiClient.fetchConversations(config)) {
                is ApiResult.Success -> repository.syncConversationsFromRemote(convRes.data.items)
                else -> Unit
            }
            when (val notifRes = apiClient.fetchNotifications(config)) {
                is ApiResult.Success -> {
                    val items = notifRes.data.items
                    val targetMap = items
                        .filter { it.targetId != null }
                        .associate { it.id to NotificationTargetRef(it.postId?.toString(), it.targetId?.toString()) }
                    if (targetMap.isNotEmpty()) {
                        _notificationTargets.update { it + targetMap }
                    }
                    repository.syncNotificationsFromRemote(items)
                }
                else -> Unit
            }
        }
    }

    fun syncConversationMessages(conversationId: String) {
        val prefs = uiState.value.prefs
        if (!prefs.isLoggedIn || prefs.isGuest || tokenStorage.currentAccessToken().isBlank()) return
        val config = uiState.value.backendConfig
        viewModelScope.launch {
            when (val msgRes = apiClient.fetchMessages(config, conversationId)) {
                is ApiResult.Success -> repository.syncMessagesFromRemote(conversationId, msgRes.data.items)
                else -> Unit
            }
        }
    }

    fun sendDirectMessage(conversationId: String, text: String) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return
        val prefs = uiState.value.prefs
        val sender = prefs.myUsername
        val config = uiState.value.backendConfig
        viewModelScope.launch {
            if (prefs.isLoggedIn && !prefs.isGuest && tokenStorage.currentAccessToken().isNotBlank()) {
                val peerId = uiState.value.conversations.firstOrNull { it.id == conversationId }?.peerId
                when (val res = apiClient.sendDirectMessageRemote(config, conversationId, trimmed, peerId)) {
                    is ApiResult.Success -> {
                        repository.sendDirectMessage(conversationId, trimmed)
                        webSocketClient.sendDirectMessage(conversationId, sender, trimmed)
                    }
                    is ApiResult.Unauthorized -> _toastEvents.emit("Sign in again to send messages")
                    is ApiResult.HttpError -> _toastEvents.emit("Message rejected: ${res.message}")
                    is ApiResult.NetworkError -> _toastEvents.emit("Message failed: cannot reach server")
                }
            } else {
                repository.sendDirectMessage(conversationId, trimmed)
                _toastEvents.emit("Saved locally (sign in to send over server)")
            }
        }
    }

    fun openChatWithCreator(creator: CreatorProfile, onOpened: (String) -> Unit) {
        viewModelScope.launch {
            val convId = repository.startOrOpenConversation(creator)
            onOpened(convId)
        }
    }

    fun markConversationRead(conversationId: String) {
        viewModelScope.launch {
            repository.markConversationRead(conversationId)
            val prefs = uiState.value.prefs
            if (prefs.isLoggedIn && !prefs.isGuest && tokenStorage.currentAccessToken().isNotBlank()) {
                apiClient.markConversationReadRemote(uiState.value.backendConfig, conversationId)
            }
        }
    }

    fun toggleMuteConversation(conversationId: String) {
        viewModelScope.launch { repository.toggleMuteConversation(conversationId) }
    }

    fun deleteConversation(conversationId: String) {
        viewModelScope.launch { repository.deleteConversation(conversationId) }
    }

    fun markNotificationRead(item: NotificationItem) {
        viewModelScope.launch {
            repository.markNotificationReadItem(item)
            val prefs = uiState.value.prefs
            if (prefs.isLoggedIn && !prefs.isGuest && tokenStorage.currentAccessToken().isNotBlank()) {
                apiClient.markNotificationReadRemote(uiState.value.backendConfig, item.id)
            }
        }
    }

    fun markAllNotificationsRead() {
        viewModelScope.launch {
            repository.markAllNotificationsRead()
            val prefs = uiState.value.prefs
            if (prefs.isLoggedIn && !prefs.isGuest && tokenStorage.currentAccessToken().isNotBlank()) {
                apiClient.markAllNotificationsReadRemote(uiState.value.backendConfig)
            }
        }
    }

    fun setTheme(themeKey: String) {
        viewModelScope.launch { repository.setTheme(themeKey) }
    }

    fun toggleHideBalance() {
        viewModelScope.launch { repository.toggleHideBalance() }
    }

    fun updateProfile(caption: String? = null, visibility: String? = null) {
        viewModelScope.launch {
            if (uiState.value.prefs.isLoggedIn && !uiState.value.prefs.isGuest) {
                when (val res = apiClient.updateProfileRemote(uiState.value.backendConfig, caption = caption, visibility = visibility)) {
                    is ApiResult.Success -> {
                        val dto = res.data
                        repository.updateProfile(
                            displayName = dto.fullName.ifBlank { dto.username.ifBlank { "TikNP User" } },
                            username = dto.username,
                            bio = dto.bio,
                            location = dto.location
                        )
                        _toastEvents.emit("Profile synced with TikNP server")
                    }
                    is ApiResult.HttpError -> _toastEvents.emit(res.message)
                    is ApiResult.Unauthorized -> _toastEvents.emit("Please sign in again to edit profile")
                    is ApiResult.NetworkError -> _toastEvents.emit("Profile update failed: ${res.message}")
                }
            } else {
                repository.updateProfile(displayName = caption ?: "", username = "", bio = "", location = "")
                _toastEvents.emit("Profile updated locally (Guest)")
            }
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
            if (uiState.value.prefs.isLoggedIn && !uiState.value.prefs.isGuest &&
                (privateAccount != null || allowComments != null || allowDuets != null || showActivityStatus != null)
            ) {
                val res = apiClient.updatePrivacyRemote(
                    config = uiState.value.backendConfig,
                    muted = privateAccount,
                    pinned = allowComments,
                    archived = showActivityStatus
                )
                if (!res.isSuccess) {
                    _toastEvents.emit("Could not sync privacy settings with server")
                    return@launch
                }
            }
            repository.updatePrivacy(
                privateAccount, allowComments, allowDuets, showActivityStatus,
                pushLikes, pushComments, pushFollowers, pushLive, language
            )
        }
    }

    private suspend fun restoreStartupSession() {
        tokenStorage.ensureHydrated()
        val prefs = repository.preferences.first()
        val config = BackendConfig.fromPreferences(prefs)
        apiClient.networkModule.updateEnvironment(config.toEnvironment())

        var tokens = tokenStorage.currentTokens()
        if (tokens.accessToken.isBlank() && tokens.refreshToken.isBlank()) {
            if (prefs.isLoggedIn) {
                repository.signOut()
            }
            _startupDestination.value = StartupDestination.AUTH
            return
        }

        // If access token is missing but refresh token exists, try refreshing before calling auth/me
        if (tokens.accessToken.isBlank() && tokens.refreshToken.isNotBlank()) {
            val refreshed = runCatching {
                apiClient.networkModule.tokenRefreshAuthenticator.refreshHandler?.refresh()
            }.getOrNull()
            if (refreshed != null && refreshed.accessToken.isNotBlank()) {
                tokenStorage.saveTokens(
                    accessToken = refreshed.accessToken,
                    userId = refreshed.userId,
                    expiresAtEpochMs = refreshed.expiresAtEpochMs
                )
                tokens = tokenStorage.currentTokens()
            } else {
                repository.signOut()
                _authUiState.value = AuthUiState(errorMessage = "Your session expired. Please sign in again.")
                _startupDestination.value = StartupDestination.AUTH
                return
            }
        }

        when (val meResult = apiClient.fetchCurrentProfile(config)) {
            is ApiResult.Success -> {
                val profile = meResult.data
                val latestTokens = tokenStorage.currentTokens()
                repository.signInAuthenticated(
                    email = profile.email.ifBlank { prefs.authEmail },
                    displayName = profile.displayName.ifBlank { prefs.myDisplayName },
                    username = profile.username.ifBlank { prefs.myUsername },
                    bio = profile.bio.ifBlank { prefs.myBio },
                    location = profile.location.ifBlank { prefs.myLocation },
                    accessToken = latestTokens.accessToken,
                    refreshToken = latestTokens.refreshToken,
                    userId = profile.id.ifBlank { latestTokens.userId },
                    expiresAtEpochMs = latestTokens.expiresAtEpochMs
                )
                _startupDestination.value = StartupDestination.HOME
                if (latestTokens.accessToken.isNotBlank()) {
                    webSocketClient.connect(config, latestTokens.accessToken)
                    syncInboxAndNotifications()
                    syncWalletAndTransactions()
                    syncEarningsAndGiftHistory()
                }
            }
            is ApiResult.Unauthorized -> {
                repository.signOut()
                _authUiState.value = AuthUiState(errorMessage = "Your session expired. Please sign in again.")
                _startupDestination.value = StartupDestination.AUTH
            }
            is ApiResult.HttpError -> {
                if (meResult.httpCode == 401 || meResult.httpCode == 403) {
                    repository.signOut()
                    _authUiState.value = AuthUiState(errorMessage = "Your session expired. Please sign in again.")
                    _startupDestination.value = StartupDestination.AUTH
                } else if (prefs.isLoggedIn && !prefs.isGuest && tokens.accessToken.isNotBlank()) {
                    _startupDestination.value = StartupDestination.HOME
                    _toastEvents.emit("Using cached TikNP session (server ${meResult.httpCode})")
                } else {
                    _startupDestination.value = StartupDestination.AUTH
                }
            }
            is ApiResult.NetworkError -> {
                if (prefs.isLoggedIn && !prefs.isGuest && tokens.accessToken.isNotBlank()) {
                    _startupDestination.value = StartupDestination.HOME
                    _toastEvents.emit("Offline mode — restored cached TikNP session")
                } else {
                    _startupDestination.value = StartupDestination.AUTH
                }
            }
        }
    }

    fun clearAuthError() {
        _authUiState.update { it.copy(errorMessage = null) }
    }

    fun clearAuthNotice() {
        _authUiState.update { it.copy(errorMessage = null, infoMessage = null) }
    }

    fun reportAuthError(message: String) {
        _authUiState.update { it.copy(isSubmitting = false, errorMessage = message, infoMessage = null) }
    }

    private suspend fun applyAuthenticatedSession(
        config: BackendConfig,
        dto: AuthSessionResponseDto,
        fallbackEmail: String,
        fallbackDisplayName: String?,
        fallbackUsername: String?,
        successToast: String,
        onDone: () -> Unit
    ) {
        val token = dto.resolvedAccessToken()
        if (dto.requiresEmailVerification || token.isBlank()) {
            val pendingEmail = dto.user?.email?.ifBlank { fallbackEmail } ?: fallbackEmail
            if (dto.requiresEmailVerification) {
                _authUiState.value = AuthUiState(
                    isSubmitting = false,
                    infoMessage = dto.message?.ifBlank { null }
                        ?: "Verification code sent to $pendingEmail. Enter your code to continue.",
                    pendingVerificationEmail = pendingEmail
                )
            } else {
                _authUiState.value = AuthUiState(
                    isSubmitting = false,
                    errorMessage = dto.message?.ifBlank { null }
                        ?: "Server returned an empty access token. Verify backend auth contract."
                )
            }
            return
        }
        val expiresAt = if (dto.expiresInSec() > 0L) {
            System.currentTimeMillis() + (dto.expiresInSec() * 1000L)
        } else {
            0L
        }
        val resolvedEmail = dto.user?.email?.ifBlank { fallbackEmail } ?: fallbackEmail
        val resolvedDisplayName = dto.user?.displayName?.ifBlank { fallbackDisplayName } ?: fallbackDisplayName
        val resolvedUsername = dto.user?.username?.ifBlank { fallbackUsername }
            ?: fallbackUsername
            ?: resolvedEmail.substringBefore("@").ifBlank { "tiknp_user" }

        val currentRefreshToken = apiClient.networkModule.tokenStorage.currentRefreshToken()
        repository.signInAuthenticated(
            email = resolvedEmail,
            displayName = resolvedDisplayName,
            username = resolvedUsername,
            bio = dto.user?.bio,
            location = dto.user?.location,
            accessToken = token,
            refreshToken = currentRefreshToken,
            userId = dto.user?.id.orEmpty(),
            expiresAtEpochMs = expiresAt
        )
        _startupDestination.value = StartupDestination.HOME
        webSocketClient.connect(config, token)
        syncRemoteFeed()
        refreshLiveSessions()
        syncInboxAndNotifications()
        syncWalletAndTransactions()
        syncEarningsAndGiftHistory()
        _authUiState.value = AuthUiState(isSubmitting = false)
        _toastEvents.emit(successToast)
        onDone()
    }

    fun authenticateUser(
        isSignUp: Boolean,
        email: String,
        password: String,
        displayName: String?,
        username: String? = null,
        asGuest: Boolean = false,
        onDone: () -> Unit = {}
    ) {
        viewModelScope.launch {
            if (asGuest) {
                _authUiState.value = AuthUiState()
                repository.continueAsGuest()
                _startupDestination.value = StartupDestination.HOME
                _toastEvents.emit("Browsing as Guest")
                onDone()
                return@launch
            }
            val cleanEmail = email.trim()
            if (cleanEmail.isBlank() || !android.util.Patterns.EMAIL_ADDRESS.matcher(cleanEmail).matches()) {
                _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Enter a valid email address.")
                return@launch
            }
            if (isSignUp && displayName.isNullOrBlank()) {
                _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Enter a display name.")
                return@launch
            }
            val cleanUsername = username?.trim()?.lowercase()?.removePrefix("@")
            if (isSignUp && !cleanUsername.isNullOrBlank() && !cleanUsername.matches(Regex("^[a-z0-9_]{3,24}$"))) {
                _authUiState.value = AuthUiState(
                    isSubmitting = false,
                    errorMessage = "Username must be 3–24 characters using lowercase letters, numbers, or _."
                )
                return@launch
            }
            if (password.length < 6) {
                _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Password must be at least 6 characters.")
                return@launch
            }

            _authUiState.value = AuthUiState(isSubmitting = true, errorMessage = null, infoMessage = null)
            val config = BackendConfig.fromPreferences(repository.preferences.first())
            when (
                val remote = apiClient.authenticateWithResult(
                    config = config,
                    isSignUp = isSignUp,
                    email = cleanEmail,
                    password = password,
                    displayName = displayName,
                    username = cleanUsername
                )
            ) {
                is ApiResult.Success -> {
                    applyAuthenticatedSession(
                        config = config,
                        dto = remote.data,
                        fallbackEmail = cleanEmail,
                        fallbackDisplayName = displayName,
                        fallbackUsername = cleanUsername,
                        successToast = "Signed in via TikNP API :${config.apiPort}",
                        onDone = onDone
                    )
                }
                is ApiResult.HttpError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "${remote.message} (HTTP ${remote.httpCode})"
                    )
                }
                is ApiResult.Unauthorized -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Invalid email or password (HTTP 401)."
                    )
                }
                is ApiResult.NetworkError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Cannot reach NestJS API at ${config.apiBaseUrl()}: ${remote.message}"
                    )
                }
            }
        }
    }

    fun signInWithGoogle(
        activityContext: Context,
        onDone: () -> Unit = {}
    ) {
        viewModelScope.launch {
            _authUiState.value = AuthUiState(isSubmitting = true)
            when (val cred = SocialAuthHelper.requestGoogleIdToken(activityContext)) {
                is GoogleSignInCredentialResult.Cancelled -> {
                    _authUiState.value = AuthUiState(isSubmitting = false)
                }
                is GoogleSignInCredentialResult.Error -> {
                    _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = cred.message)
                }
                is GoogleSignInCredentialResult.Success -> {
                    val config = BackendConfig.fromPreferences(repository.preferences.first())
                    when (val remote = apiClient.loginWithGoogleRemote(config, cred.idToken, cred.nonce)) {
                        is ApiResult.Success -> {
                            applyAuthenticatedSession(
                                config = config,
                                dto = remote.data,
                                fallbackEmail = remote.data.user?.email.orEmpty(),
                                fallbackDisplayName = remote.data.user?.displayName,
                                fallbackUsername = remote.data.user?.username,
                                successToast = "Signed in with Google",
                                onDone = onDone
                            )
                        }
                        is ApiResult.HttpError -> {
                            _authUiState.value = AuthUiState(
                                isSubmitting = false,
                                errorMessage = "Google sign-in failed: ${remote.message} (HTTP ${remote.httpCode})"
                            )
                        }
                        is ApiResult.Unauthorized -> {
                            _authUiState.value = AuthUiState(
                                isSubmitting = false,
                                errorMessage = "Google ID token rejected by TikNP backend (HTTP 401)."
                            )
                        }
                        is ApiResult.NetworkError -> {
                            _authUiState.value = AuthUiState(
                                isSubmitting = false,
                                errorMessage = "Cannot verify Google sign-in at ${config.apiBaseUrl()}: ${remote.message}"
                            )
                        }
                    }
                }
            }
        }
    }

    fun signInWithFacebookAccessToken(
        accessToken: String,
        onDone: () -> Unit = {}
    ) {
        val cleanToken = accessToken.trim()
        if (cleanToken.isBlank()) {
            _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Facebook returned an empty access token.")
            return
        }
        viewModelScope.launch {
            _authUiState.value = AuthUiState(isSubmitting = true)
            val config = BackendConfig.fromPreferences(repository.preferences.first())
            when (val remote = apiClient.loginWithFacebookRemote(config, cleanToken)) {
                is ApiResult.Success -> {
                    applyAuthenticatedSession(
                        config = config,
                        dto = remote.data,
                        fallbackEmail = remote.data.user?.email.orEmpty(),
                        fallbackDisplayName = remote.data.user?.displayName,
                        fallbackUsername = remote.data.user?.username,
                        successToast = "Signed in with Facebook",
                        onDone = onDone
                    )
                }
                is ApiResult.HttpError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Facebook sign-in failed: ${remote.message} (HTTP ${remote.httpCode})"
                    )
                }
                is ApiResult.Unauthorized -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Facebook token rejected by TikNP backend (HTTP 401)."
                    )
                }
                is ApiResult.NetworkError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Cannot verify Facebook sign-in at ${config.apiBaseUrl()}: ${remote.message}"
                    )
                }
            }
        }
    }

    fun requestPasswordReset(
        email: String,
        onSent: () -> Unit = {}
    ) {
        val cleanEmail = email.trim()
        if (cleanEmail.isBlank() || !android.util.Patterns.EMAIL_ADDRESS.matcher(cleanEmail).matches()) {
            _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Enter a valid email address.")
            return
        }
        viewModelScope.launch {
            _authUiState.value = AuthUiState(isSubmitting = true)
            val config = BackendConfig.fromPreferences(repository.preferences.first())
            when (val remote = apiClient.forgotPasswordRemote(config, cleanEmail)) {
                is ApiResult.Success -> {
                    val msg = remote.data.message.ifBlank {
                        "If an account exists for $cleanEmail, a reset code has been sent."
                    }
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        infoMessage = msg,
                        resetRequestedEmail = cleanEmail
                    )
                    onSent()
                }
                is ApiResult.HttpError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "${remote.message} (HTTP ${remote.httpCode})"
                    )
                }
                is ApiResult.Unauthorized -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Password reset rejected (HTTP 401)."
                    )
                }
                is ApiResult.NetworkError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Cannot reach NestJS API at ${config.apiBaseUrl()}: ${remote.message}"
                    )
                }
            }
        }
    }

    fun confirmPasswordReset(
        email: String,
        token: String,
        newPassword: String,
        onResetDone: () -> Unit = {}
    ) {
        val cleanEmail = email.trim()
        val cleanToken = token.trim()
        if (cleanEmail.isBlank() || !android.util.Patterns.EMAIL_ADDRESS.matcher(cleanEmail).matches()) {
            _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Enter a valid email address.")
            return
        }
        if (cleanToken.isBlank()) {
            _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Enter the reset token or code.")
            return
        }
        if (newPassword.length < 6) {
            _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "New password must be at least 6 characters.")
            return
        }
        viewModelScope.launch {
            _authUiState.value = AuthUiState(isSubmitting = true)
            val config = BackendConfig.fromPreferences(repository.preferences.first())
            when (val remote = apiClient.resetPasswordRemote(config, cleanToken, newPassword)) {
                is ApiResult.Success -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        infoMessage = remote.data.message.ifBlank { "Password updated. Sign in with your new password." }
                    )
                    onResetDone()
                }
                is ApiResult.HttpError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "${remote.message} (HTTP ${remote.httpCode})"
                    )
                }
                is ApiResult.Unauthorized -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Invalid or expired reset code (HTTP 401)."
                    )
                }
                is ApiResult.NetworkError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Cannot reach NestJS API at ${config.apiBaseUrl()}: ${remote.message}"
                    )
                }
            }
        }
    }

    fun verifyEmailCode(
        email: String,
        code: String,
        onVerified: () -> Unit = {}
    ) {
        val cleanEmail = email.trim()
        val cleanCode = code.trim()
        if (cleanEmail.isBlank() || !android.util.Patterns.EMAIL_ADDRESS.matcher(cleanEmail).matches()) {
            _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Enter a valid email address.")
            return
        }
        if (cleanCode.isBlank()) {
            _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Enter the verification code.")
            return
        }
        viewModelScope.launch {
            _authUiState.value = AuthUiState(isSubmitting = true, pendingVerificationEmail = cleanEmail)
            val config = BackendConfig.fromPreferences(repository.preferences.first())
            when (val remote = apiClient.verifyEmailRemote(config, cleanCode)) {
                is ApiResult.Success -> {
                    applyAuthenticatedSession(
                        config = config,
                        dto = remote.data,
                        fallbackEmail = cleanEmail,
                        fallbackDisplayName = remote.data.user?.displayName,
                        fallbackUsername = remote.data.user?.username,
                        successToast = "Email verified — welcome to TikNP!",
                        onDone = onVerified
                    )
                }
                is ApiResult.HttpError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "${remote.message} (HTTP ${remote.httpCode})",
                        pendingVerificationEmail = cleanEmail
                    )
                }
                is ApiResult.Unauthorized -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Verification code rejected (HTTP 401).",
                        pendingVerificationEmail = cleanEmail
                    )
                }
                is ApiResult.NetworkError -> {
                    _authUiState.value = AuthUiState(
                        isSubmitting = false,
                        errorMessage = "Cannot reach NestJS API at ${config.apiBaseUrl()}: ${remote.message}",
                        pendingVerificationEmail = cleanEmail
                    )
                }
            }
        }
    }

    fun signOut(context: Context? = null) {
        webSocketClient.disconnect()
        webRtcEngine.stop()
        viewModelScope.launch {
            val config = BackendConfig.fromPreferences(repository.preferences.first())
            if (tokenStorage.currentAccessToken().isNotBlank()) {
                apiClient.logoutRemote(config)
            }
            if (context != null) {
                SocialAuthHelper.clearGoogleCredentialState(context)
            }
            if (FacebookSdk.isInitialized()) {
                runCatching { LoginManager.getInstance().logOut() }
            }
            repository.signOut()
            _authUiState.value = AuthUiState()
            _paymentUiState.value = PaymentUiState()
            _startupDestination.value = StartupDestination.AUTH
            _toastEvents.emit("Signed out")
        }
    }

    fun showMessage(msg: String) {
        _toastEvents.tryEmit(msg)
    }

    override fun onCleared() {
        super.onCleared()
        webRtcEngine.stop()
        webSocketClient.disconnect()
    }

    class Factory(
        private val repository: TikNpRepository,
        private val apiClient: TikNpApiClient,
        private val webSocketClient: TikNpWebSocketClient,
        private val webRtcEngine: MediaMtxWebRtcEngine
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return TikNpViewModel(repository, apiClient, webSocketClient, webRtcEngine) as T
        }
    }
}
