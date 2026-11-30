package com.example.ui.viewmodel

import android.content.Context
import android.net.Uri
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
import com.example.data.remote.LiveRealtimeEvent
import com.example.data.remote.MediaMtxWebRtcEngine
import com.example.data.remote.PortHealthStatus
import com.example.data.remote.ShortUploadProgress
import com.example.data.remote.ShortUploadStage
import com.example.data.remote.SocketConnectionState
import com.example.data.remote.TikNpApiClient
import com.example.data.remote.TikNpWebSocketClient
import com.example.data.remote.WebRtcConnectionState
import com.example.data.remote.network.ApiResult
import com.example.data.remote.network.StreamingUriRequestBody
import com.example.data.remote.network.VideoFinalizeRequestDto
import com.example.data.repository.TikNpRepository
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
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID

data class AuthUiState(
    val isSubmitting: Boolean = false,
    val errorMessage: String? = null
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

    private val _liveStageUiState = MutableStateFlow(LiveStageUiState())
    val liveStageUiState: StateFlow<LiveStageUiState> = _liveStageUiState.asStateFlow()

    private val tokenStorage get() = apiClient.networkModule.tokenStorage

    val wsConnected: StateFlow<Boolean> = webSocketClient.isConnected
    val socketState: StateFlow<SocketConnectionState> = webSocketClient.connectionState
    val webRtcState: StateFlow<WebRtcConnectionState> = webRtcEngine.connectionState
    val webRtcDetail: StateFlow<String> = webRtcEngine.statusDetail
    val participantTrackVersions: StateFlow<Map<String, Int>> = webRtcEngine.participantTrackVersions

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
        _liveSessions,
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
            tokenStorage.ensureHydrated()
            repository.ensureSeeded()
            _isSeeded.value = true
            apiClient.networkModule.updateEnvironment(uiState.value.backendConfig.toEnvironment())
            probeBackendPorts()
            if (tokenStorage.currentAccessToken().isNotBlank()) {
                syncRemoteFeed()
            }
        }
        viewModelScope.launch {
            apiClient.networkModule.tokenRefreshAuthenticator.sessionExpiredEvents.collect {
                webSocketClient.disconnect()
                repository.signOut()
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
                    is LiveRealtimeEvent.ConnectionChanged -> Unit
                    is LiveRealtimeEvent.DirectMessageReceived -> Unit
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

    fun syncRemoteFeed(tab: String = "for_you") {
        viewModelScope.launch {
            val result = apiClient.fetchFeed(uiState.value.backendConfig, tab = tab)
            if (result is ApiResult.Success) {
                repository.syncFeedFromRemote(result.data.items)
            }
        }
    }

    fun toggleLikePost(postId: String) {
        viewModelScope.launch {
            repository.toggleLikePost(postId)
            if (uiState.value.prefs.isLoggedIn && !uiState.value.prefs.isGuest) {
                val res = apiClient.postVideoInteraction(uiState.value.backendConfig, postId, "like")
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
                val res = apiClient.postVideoInteraction(uiState.value.backendConfig, postId, "save")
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
                apiClient.postVideoInteraction(uiState.value.backendConfig, postId, "share")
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
        viewModelScope.launch { repository.toggleLikeComment(commentId) }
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

            // Step 1: Request presigned S3 upload authorization from NestJS
            _uploadProgress.value = ShortUploadProgress(
                stage = ShortUploadStage.REQUESTING_AUTH,
                progress = 0.16f,
                detail = "POST ${config.apiBaseUrl()}/api/v1/videos/upload/presign (${inspected.sizeBytes / 1024} KB)"
            )
            val presignResult = apiClient.requestPresignedUpload(config, inspected)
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

            // Step 3: Finalize post & metadata with NestJS
            _uploadProgress.value = ShortUploadProgress(
                stage = ShortUploadStage.FINALIZING,
                progress = 0.80f,
                detail = "POST ${config.apiBaseUrl()}/api/v1/videos/upload/finalize"
            )
            val finalizeResult = apiClient.finalizePresignedUpload(
                config = config,
                request = VideoFinalizeRequestDto(
                    uploadId = presign.uploadId,
                    objectKey = presign.objectKey,
                    caption = caption.ifBlank { "Fresh short from Nepal" },
                    hashtags = tags,
                    soundId = sound.id,
                    genreKey = genreKey,
                    visibility = visibility,
                    filterPreset = filterPreset,
                    playbackSpeed = playbackSpeed,
                    trimStartSec = trimRange.start,
                    trimEndSec = trimRange.endInclusive,
                    textOverlay = textOverlay,
                    allowComments = allowComments,
                    allowDuets = allowDuets
                )
            )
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
            val remotePostId = finalized.resolvedPostId()
            _uploadProgress.value = ShortUploadProgress(
                stage = ShortUploadStage.TRANSCODING,
                progress = 0.90f,
                detail = "Server processing HLS & feed index…",
                remoteVideoId = remotePostId
            )
            if (remotePostId.isNotBlank() && finalized.status.equals("PROCESSING", ignoreCase = true)) {
                repeat(4) {
                    delay(1200)
                    val statusRes = apiClient.getVideoTranscodeStatus(config, remotePostId)
                    if (statusRes is ApiResult.Success) {
                        if (statusRes.data.status.equals("READY", ignoreCase = true)) {
                            return@repeat
                        } else if (statusRes.data.status.equals("FAILED", ignoreCase = true)) {
                            _uploadProgress.value = ShortUploadProgress(
                                stage = ShortUploadStage.FAILED,
                                progress = 0.90f,
                                detail = "Transcoding failed",
                                errorMessage = statusRes.data.errorMessage ?: "Server transcoding failed."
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
                videoUri = finalized.hlsUrl ?: finalized.videoUrl ?: videoUri.toString(),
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
            repository.deletePost(postId)
            _toastEvents.emit("Video deleted")
        }
    }

    fun rechargeCoins(pkg: CoinPackage, provider: PaymentProvider, onDone: () -> Unit = {}) {
        viewModelScope.launch {
            val providerPath = if (provider == PaymentProvider.KHALTI) "khalti" else "esewa"
            val remote = apiClient.initiatePayment(
                config = uiState.value.backendConfig,
                token = tokenStorage.currentAccessToken(),
                providerPath = providerPath,
                packageId = pkg.id,
                amountNpr = pkg.priceNpr
            )
            repository.rechargeCoins(pkg, provider)
            val modeLabel = if (remote.isSuccess) "${provider.displayName} API" else "${provider.displayName} local"
            _toastEvents.emit("Added ${pkg.coins + pkg.bonusCoins} coins ($modeLabel)")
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
                val displayName = uiState.value.prefs.myDisplayName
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
    }

    fun clearLiveStartError() {
        _liveStageUiState.update { it.copy(liveStartError = null) }
    }

    fun refreshLiveSessions() {
        viewModelScope.launch {
            val result = apiClient.fetchLiveSessions(uiState.value.backendConfig)
            if (result is ApiResult.Success) {
                val remoteSessions = result.data.map { dto ->
                    LiveSession(
                        id = dto.id,
                        hostId = dto.hostId,
                        hostName = dto.hostName.ifBlank { dto.hostUsername },
                        hostUsername = dto.hostUsername,
                        hostVerified = dto.hostVerified,
                        title = dto.title,
                        category = dto.category,
                        viewerCount = dto.viewerCount,
                        giftGoalCurrent = dto.giftGoalCurrent,
                        giftGoalTarget = dto.giftGoalTarget.coerceAtLeast(100),
                        isScheduled = dto.isScheduled,
                        scheduledTimeLabel = dto.scheduledTimeLabel,
                        genreKey = dto.genreKey,
                        streamKey = dto.streamKey.ifBlank { dto.id },
                        whipUrl = dto.whipUrl,
                        whepUrl = dto.whepUrl,
                        hlsUrl = dto.hlsUrl,
                        isBackendLive = !dto.isScheduled,
                        maxParticipants = dto.maxParticipants.coerceIn(1, MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS),
                        participants = dto.participants.take(MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS).map { p ->
                            LiveStageParticipant(
                                userId = p.userId,
                                username = p.username,
                                displayName = p.displayName.ifBlank { p.username },
                                role = p.role,
                                streamKey = p.streamKey,
                                whepUrl = p.whepUrl,
                                micMuted = p.micMuted,
                                cameraOff = p.cameraOff,
                                seatIndex = p.seatIndex
                            )
                        }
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
                category = category,
                giftGoalTarget = giftGoalTarget.coerceAtLeast(500)
            )) {
                is ApiResult.Success -> {
                    val dto = res.data
                    val sessionId = dto.resolvedSessionId()
                    val finalKey = dto.streamKey
                    val whipUrl = dto.whipUrl.ifBlank { config.whipUrl(finalKey) }
                    val whepUrl = dto.whepUrl.ifBlank { config.whepUrl(finalKey) }
                    val hlsUrl = dto.hlsUrl.ifBlank { config.hlsUrl(finalKey) }

                    if (sessionId.isBlank() || finalKey.isBlank() || dto.publishToken.isBlank()) {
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
                        maxParticipants = dto.maxParticipants.coerceIn(1, MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS),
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
            when (val res = apiClient.joinLiveAsViewer(config, session.id)) {
                is ApiResult.Success -> {
                    val dto = res.data
                    val whep = dto.whepUrl.ifBlank { session.whepUrl ?: config.whepUrl(session.streamKey) }
                    val hls = dto.hlsUrl.ifBlank { session.hlsUrl ?: config.hlsUrl(session.streamKey) }
                    val mappedParticipants = dto.participants
                        .take(MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS)
                        .map { p ->
                            LiveStageParticipant(
                                userId = p.userId,
                                username = p.username,
                                displayName = p.displayName.ifBlank { p.username },
                                role = p.role,
                                streamKey = p.streamKey,
                                whepUrl = p.whepUrl,
                                micMuted = p.micMuted,
                                cameraOff = p.cameraOff,
                                seatIndex = p.seatIndex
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
            when (val res = apiClient.inviteStageGuest(uiState.value.backendConfig, sessionId, targetUserId)) {
                is ApiResult.Success -> _toastEvents.emit("Invited guest to multi-guest stage")
                is ApiResult.HttpError -> _toastEvents.emit(res.message)
                is ApiResult.Unauthorized -> _toastEvents.emit("Sign in required to manage stage")
                is ApiResult.NetworkError -> _toastEvents.emit("Stage invite failed: ${res.message}")
            }
        }
    }

    fun acceptStageInvite(sessionId: String, useFrontCamera: Boolean = true) {
        viewModelScope.launch {
            val config = uiState.value.backendConfig
            when (val res = apiClient.acceptStageInvite(config, sessionId)) {
                is ApiResult.Success -> {
                    val dto = res.data
                    val whip = dto.whipUrl.ifBlank { config.whipUrl(dto.streamKey) }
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
            val res = apiClient.removeStageGuest(uiState.value.backendConfig, sessionId, userId)
            if (res.isSuccess) {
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
            } else {
                _toastEvents.emit("Could not remove stage participant")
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

    fun reportContent(targetLabel: String, reason: String) {
        viewModelScope.launch {
            val res = apiClient.submitReport(uiState.value.backendConfig, targetLabel, reason)
            if (res.isSuccess || uiState.value.prefs.isGuest) {
                _toastEvents.emit("Reported $targetLabel ($reason). Thank you for keeping TikNP safe.")
            } else {
                _toastEvents.emit("Could not deliver report to server — please retry")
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

    fun sendDirectMessage(conversationId: String, text: String) {
        val sender = uiState.value.prefs.myUsername
        webSocketClient.sendDirectMessage(conversationId, sender, text)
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
            if (uiState.value.prefs.isLoggedIn && !uiState.value.prefs.isGuest) {
                when (val res = apiClient.updateProfileRemote(uiState.value.backendConfig, displayName, username, bio, location)) {
                    is ApiResult.Success -> {
                        repository.updateProfile(
                            res.data.displayName.ifBlank { displayName },
                            res.data.username.ifBlank { username },
                            res.data.bio.ifBlank { bio },
                            res.data.location.ifBlank { location }
                        )
                        _toastEvents.emit("Profile synced with TikNP server")
                    }
                    is ApiResult.HttpError -> _toastEvents.emit(res.message)
                    is ApiResult.Unauthorized -> _toastEvents.emit("Please sign in again to edit profile")
                    is ApiResult.NetworkError -> _toastEvents.emit("Profile update failed: ${res.message}")
                }
            } else {
                repository.updateProfile(displayName, username, bio, location)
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
                    privateAccount = privateAccount,
                    allowComments = allowComments,
                    allowDuets = allowDuets,
                    showActivityStatus = showActivityStatus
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

    fun clearAuthError() {
        _authUiState.update { it.copy(errorMessage = null) }
    }

    fun authenticateUser(
        isSignUp: Boolean,
        email: String,
        password: String,
        displayName: String?,
        asGuest: Boolean = false,
        onDone: () -> Unit = {}
    ) {
        viewModelScope.launch {
            if (asGuest) {
                _authUiState.value = AuthUiState()
                repository.continueAsGuest()
                _toastEvents.emit("Browsing as Guest")
                onDone()
                return@launch
            }
            val cleanEmail = email.trim()
            if (cleanEmail.isBlank() || !cleanEmail.contains("@")) {
                _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Enter a valid email address.")
                return@launch
            }
            if (password.length < 6) {
                _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = "Password must be at least 6 characters.")
                return@launch
            }

            _authUiState.value = AuthUiState(isSubmitting = true, errorMessage = null)
            val config = uiState.value.backendConfig
            when (val remote = apiClient.authenticateWithResult(config, isSignUp, cleanEmail, password, displayName)) {
                is ApiResult.Success -> {
                    val dto = remote.data
                    val token = dto.resolvedAccessToken()
                    if (token.isBlank()) {
                        _authUiState.value = AuthUiState(
                            isSubmitting = false,
                            errorMessage = "Server returned an empty access token. Verify backend auth contract."
                        )
                        return@launch
                    }
                    val expiresAt = if (dto.expiresInSec > 0L) {
                        System.currentTimeMillis() + (dto.expiresInSec * 1000L)
                    } else {
                        0L
                    }
                    repository.signInAuthenticated(
                        email = dto.user?.email?.ifBlank { cleanEmail } ?: cleanEmail,
                        displayName = dto.user?.displayName?.ifBlank { displayName } ?: displayName,
                        username = dto.user?.username?.ifBlank { cleanEmail.substringBefore("@") }
                            ?: cleanEmail.substringBefore("@"),
                        bio = dto.user?.bio,
                        location = dto.user?.location,
                        accessToken = token,
                        refreshToken = dto.refreshToken,
                        userId = dto.user?.id.orEmpty(),
                        expiresAtEpochMs = expiresAt
                    )
                    webSocketClient.connect(config, token)
                    syncRemoteFeed()
                    _authUiState.value = AuthUiState(isSubmitting = false, errorMessage = null)
                    _toastEvents.emit("Signed in via TikNP API :${config.apiPort}")
                    onDone()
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

    fun signOut() {
        val config = uiState.value.backendConfig
        webSocketClient.disconnect()
        webRtcEngine.stop()
        viewModelScope.launch {
            if (tokenStorage.currentAccessToken().isNotBlank()) {
                apiClient.logoutRemote(config)
            }
            repository.signOut()
            _authUiState.value = AuthUiState()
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
