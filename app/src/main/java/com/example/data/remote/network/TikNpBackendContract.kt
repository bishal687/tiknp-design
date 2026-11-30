package com.example.data.remote.network

import kotlinx.serialization.Serializable
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Headers
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

/**
 * Contract verification status against the shared TikNP NestJS backend & React Web app.
 * Any route marked BLOCKED has NOT been verified against backend source (absent from workspace)
 * and must be confirmed before production rollout.
 */
enum class BackendContractStatus {
    VERIFIED,
    BLOCKED
}

object TikNpContractAudit {
    val authLogin = BackendContractStatus.BLOCKED
    val authRegister = BackendContractStatus.BLOCKED
    val authRefresh = BackendContractStatus.BLOCKED
    val authLogout = BackendContractStatus.BLOCKED
    val authMe = BackendContractStatus.BLOCKED
    val authGoogle = BackendContractStatus.BLOCKED
    val authFacebook = BackendContractStatus.BLOCKED
    val authForgotPassword = BackendContractStatus.BLOCKED
    val authResetPassword = BackendContractStatus.BLOCKED
    val authVerifyEmail = BackendContractStatus.BLOCKED
    val userProfile = BackendContractStatus.BLOCKED
    val userFollow = BackendContractStatus.BLOCKED
    val userBlock = BackendContractStatus.BLOCKED
    val feedVideos = BackendContractStatus.BLOCKED
    val videoEngagement = BackendContractStatus.BLOCKED
    val videoComments = BackendContractStatus.BLOCKED
    val videoPresignUpload = BackendContractStatus.BLOCKED
    val videoFinalizeUpload = BackendContractStatus.BLOCKED
    val videoTranscodeStatus = BackendContractStatus.BLOCKED
    val liveList = BackendContractStatus.BLOCKED
    val liveStart = BackendContractStatus.BLOCKED
    val livePublishReady = BackendContractStatus.BLOCKED
    val liveJoinViewer = BackendContractStatus.BLOCKED
    val liveStop = BackendContractStatus.BLOCKED
    val liveStageParticipants = BackendContractStatus.BLOCKED
    val liveStageInvite = BackendContractStatus.BLOCKED
    val liveStageAccept = BackendContractStatus.BLOCKED
    val liveStageLeave = BackendContractStatus.BLOCKED
    val liveStageKick = BackendContractStatus.BLOCKED
    val inboxConversations = BackendContractStatus.BLOCKED
    val inboxMessages = BackendContractStatus.BLOCKED
    val inboxSendMessage = BackendContractStatus.BLOCKED
    val inboxMarkRead = BackendContractStatus.BLOCKED
    val notificationsList = BackendContractStatus.BLOCKED
    val notificationsRead = BackendContractStatus.BLOCKED
    val notificationsReadAll = BackendContractStatus.BLOCKED
    val walletSummary = BackendContractStatus.BLOCKED
    val walletTransactions = BackendContractStatus.BLOCKED
    val walletSendGift = BackendContractStatus.BLOCKED
    val giftHistory = BackendContractStatus.BLOCKED
    val walletEarnings = BackendContractStatus.BLOCKED
    val paymentInitiate = BackendContractStatus.BLOCKED
    val paymentVerify = BackendContractStatus.BLOCKED
    val studioAnalytics = BackendContractStatus.BLOCKED
    val videoSearch = BackendContractStatus.BLOCKED
    val videoDelete = BackendContractStatus.BLOCKED
    val commentLike = BackendContractStatus.BLOCKED
    val reports = BackendContractStatus.BLOCKED
}

// --- Auth DTOs (TODO(BLOCKED): verify exact NestJS field names) ---

@Serializable
data class AuthLoginRequestDto(
    val email: String,
    val password: String
)

@Serializable
data class AuthRegisterRequestDto(
    val email: String,
    val password: String,
    val displayName: String,
    val username: String
)

@Serializable
data class AuthRefreshRequestDto(
    val refreshToken: String
)

@Serializable
data class UserProfileDto(
    val id: String = "",
    val email: String = "",
    val username: String = "",
    val displayName: String = "",
    val bio: String = "",
    val location: String = "",
    val avatarUrl: String? = null,
    val verified: Boolean = false,
    val followersCount: Int = 0,
    val followingCount: Int = 0,
    val likesCount: Int = 0,
    val isFollowing: Boolean = false,
    val isBlocked: Boolean = false
)

@Serializable
data class GoogleAuthRequestDto(
    val idToken: String,
    val nonce: String? = null
)

@Serializable
data class FacebookAuthRequestDto(
    val accessToken: String
)

@Serializable
data class ForgotPasswordRequestDto(
    val email: String
)

@Serializable
data class ResetPasswordRequestDto(
    val email: String,
    val token: String,
    val newPassword: String
)

@Serializable
data class VerifyEmailRequestDto(
    val email: String,
    val code: String
)

@Serializable
data class AuthMessageResponseDto(
    val message: String = "",
    val ok: Boolean = true
)

@Serializable
data class AuthSessionResponseDto(
    val accessToken: String = "",
    val token: String = "",
    val refreshToken: String = "",
    val expiresInSec: Long = 0L,
    val requiresEmailVerification: Boolean = false,
    val message: String? = null,
    val user: UserProfileDto? = null
) {
    fun resolvedAccessToken(): String = accessToken.ifBlank { token }
}

// --- Feed, Profile & Engagement DTOs (TODO(BLOCKED): verify against NestJS controllers) ---

@Serializable
data class VideoPostDto(
    val id: String,
    val creatorId: String = "",
    val creatorUsername: String = "",
    val creatorDisplayName: String = "",
    val creatorVerified: Boolean = false,
    val caption: String = "",
    val hashtags: List<String> = emptyList(),
    val soundTitle: String = "",
    val soundArtist: String = "",
    val durationSec: Int = 0,
    val likesCount: Int = 0,
    val commentsCount: Int = 0,
    val sharesCount: Int = 0,
    val savesCount: Int = 0,
    val viewsCount: Int = 0,
    val isLiked: Boolean = false,
    val isSaved: Boolean = false,
    val genreKey: String = "lifestyle",
    val videoUrl: String? = null,
    val hlsUrl: String? = null,
    val visibility: String = "Public",
    val createdAt: String = ""
)

@Serializable
data class FeedPageResponseDto(
    val items: List<VideoPostDto> = emptyList(),
    val nextCursor: String? = null
)

@Serializable
data class CommentDto(
    val id: String,
    val postId: String = "",
    val authorName: String = "",
    val authorUsername: String = "",
    val text: String = "",
    val likesCount: Int = 0,
    val isLiked: Boolean = false,
    val parentCommentId: String? = null,
    val createdAt: String = ""
)

@Serializable
data class CreateCommentRequestDto(
    val text: String,
    val parentCommentId: String? = null
)

@Serializable
data class UpdateProfileRequestDto(
    val displayName: String,
    val username: String,
    val bio: String,
    val location: String
)

@Serializable
data class UpdatePrivacyRequestDto(
    val privateAccount: Boolean? = null,
    val allowComments: Boolean? = null,
    val allowDuets: Boolean? = null,
    val showActivityStatus: Boolean? = null
)

@Serializable
data class ReportRequestDto(
    val target: String,
    val reason: String
)

// --- Presigned S3 Video Upload DTOs (TODO(BLOCKED): verify exact NestJS upload controller contract) ---

@Serializable
data class VideoPresignRequestDto(
    val fileName: String,
    val contentType: String = "video/mp4",
    val fileSizeBytes: Long
)

@Serializable
data class VideoPresignResponseDto(
    val uploadId: String = "",
    val objectKey: String = "",
    val uploadUrl: String = "",
    val requiredHeaders: Map<String, String> = emptyMap(),
    val expiresInSec: Int = 900
)

@Serializable
data class VideoFinalizeRequestDto(
    val uploadId: String,
    val objectKey: String,
    val caption: String,
    val hashtags: List<String>,
    val soundId: String,
    val genreKey: String,
    val visibility: String,
    val filterPreset: String,
    val playbackSpeed: Float,
    val trimStartSec: Float,
    val trimEndSec: Float,
    val textOverlay: String,
    val allowComments: Boolean,
    val allowDuets: Boolean
)

@Serializable
data class VideoUploadFinalizeResponseDto(
    val postId: String = "",
    val id: String = "",
    val status: String = "PROCESSING",
    val videoUrl: String? = null,
    val hlsUrl: String? = null
) {
    fun resolvedPostId(): String = postId.ifBlank { id }
}

@Serializable
data class VideoTranscodeStatusDto(
    val postId: String = "",
    val status: String = "PROCESSING", // PROCESSING | READY | FAILED
    val progress: Int = 0,
    val videoUrl: String? = null,
    val hlsUrl: String? = null,
    val errorMessage: String? = null
)

// --- LIVE Streaming & 16-Participant Multi-Guest DTOs (TODO(BLOCKED): verify exact NestJS controller DTOs) ---

@Serializable
data class IceServerDto(
    val urls: List<String> = emptyList(),
    val username: String? = null,
    val credential: String? = null
)

@Serializable
data class LiveParticipantDto(
    val userId: String = "",
    val username: String = "",
    val displayName: String = "",
    val role: String = "GUEST", // HOST | GUEST
    val streamKey: String? = null,
    val whepUrl: String? = null,
    val micMuted: Boolean = false,
    val cameraOff: Boolean = false,
    val seatIndex: Int = 0
)

@Serializable
data class LiveSessionDto(
    val id: String,
    val hostId: String = "",
    val hostName: String = "",
    val hostUsername: String = "",
    val hostVerified: Boolean = false,
    val title: String = "",
    val category: String = "Music",
    val viewerCount: Int = 0,
    val giftGoalCurrent: Int = 0,
    val giftGoalTarget: Int = 1000,
    val isScheduled: Boolean = false,
    val scheduledTimeLabel: String? = null,
    val genreKey: String = "music",
    val streamKey: String = "",
    val whipUrl: String? = null,
    val whepUrl: String? = null,
    val hlsUrl: String? = null,
    val maxParticipants: Int = 16,
    val participants: List<LiveParticipantDto> = emptyList()
)

@Serializable
data class StartLiveRequestDto(
    val title: String,
    val category: String,
    val giftGoalTarget: Int,
    val maxParticipants: Int = 16
)

@Serializable
data class StartLiveSessionResponseDto(
    val sessionId: String = "",
    val id: String = "",
    val streamKey: String = "",
    val whipUrl: String = "",
    val whepUrl: String = "",
    val hlsUrl: String = "",
    val publishToken: String = "",
    val tokenExpiresInSec: Int = 300,
    val iceServers: List<IceServerDto> = emptyList(),
    val maxParticipants: Int = 16
) {
    fun resolvedSessionId(): String = sessionId.ifBlank { id }
}

@Serializable
data class PublishReadyRequestDto(
    val streamKey: String,
    val codec: String = "H264"
)

@Serializable
data class JoinLiveResponseDto(
    val sessionId: String = "",
    val streamKey: String = "",
    val whepUrl: String = "",
    val hlsUrl: String = "",
    val viewerToken: String = "",
    val tokenExpiresInSec: Int = 300,
    val iceServers: List<IceServerDto> = emptyList(),
    val maxParticipants: Int = 16,
    val participants: List<LiveParticipantDto> = emptyList()
)

@Serializable
data class StageInviteRequestDto(
    val targetUserId: String,
    val seatIndex: Int? = null
)

@Serializable
data class StageInviteAcceptResponseDto(
    val accepted: Boolean = true,
    val streamKey: String = "",
    val whipUrl: String = "",
    val publishToken: String = "",
    val seatIndex: Int = 1,
    val iceServers: List<IceServerDto> = emptyList()
)

// --- Messaging, Notifications, Wallet & Khalti/eSewa Payment DTOs (TODO(BLOCKED): verify exact NestJS DTOs) ---

@Serializable
data class ConversationDto(
    val id: String,
    val peerId: String = "",
    val peerName: String = "",
    val peerUsername: String = "",
    val lastMessage: String = "",
    val lastTimestampLabel: String = "",
    val unreadCount: Int = 0,
    val isMuted: Boolean = false,
    val isOnline: Boolean = false,
    val updatedAtEpoch: Long = 0L
)

@Serializable
data class ChatMessageDto(
    val id: String,
    val conversationId: String = "",
    val senderId: String = "",
    val senderIsMe: Boolean = false,
    val text: String = "",
    val timestampLabel: String = "",
    val dayGroup: String = "Today",
    val createdAtEpoch: Long = 0L
)

@Serializable
data class SendDirectMessageRequestDto(
    val text: String,
    val recipientUserId: String? = null
)

@Serializable
data class NotificationDto(
    val id: String,
    val category: String = "LIKES",
    val actorId: String = "",
    val actorName: String = "",
    val actorUsername: String = "",
    val message: String = "",
    val previewText: String? = null,
    val targetPostId: String? = null,
    val targetLiveSessionId: String? = null,
    val timeLabel: String = "",
    val isRead: Boolean = false,
    val createdAtEpoch: Long = 0L
)

@Serializable
data class WalletSummaryDto(
    val coinBalance: Int = 0,
    val totalPurchasedCoins: Int = 0,
    val totalSpentCoins: Int = 0,
    val creatorEarnedCoins: Int = 0
)

@Serializable
data class WalletTransactionDto(
    val id: String,
    val title: String = "",
    val subtitle: String = "",
    val coinDelta: Int = 0,
    val amountNpr: Int? = null,
    val provider: String? = null,
    val txType: String = "credit",
    val status: String = "Completed",
    val createdAtLabel: String = "",
    val timestampEpoch: Long = 0L
)

@Serializable
data class SendGiftRequestDto(
    val giftId: String,
    val giftName: String,
    val coinCost: Int,
    val recipientUsername: String,
    val liveSessionId: String? = null
)

@Serializable
data class SendGiftResponseDto(
    val transactionId: String = "",
    val coinBalance: Int = 0,
    val totalSpentCoins: Int = 0,
    val creatorEarnedCoins: Int = 0
)

@Serializable
data class PaymentInitiateRequestDto(
    val packageId: String,
    val amountNpr: Int,
    val returnUrl: String = "tiknp://payment/callback"
)

@Serializable
data class PaymentInitiateResponseDto(
    val transactionId: String = "",
    val paymentUrl: String = "",
    val pidx: String = "",
    val status: String = "INITIATED"
)

@Serializable
data class PaymentVerifyRequestDto(
    val transactionId: String,
    val pidx: String? = null,
    val refId: String? = null
)

@Serializable
data class PaymentVerifyResponseDto(
    val verified: Boolean = false,
    val status: String = "PENDING",
    val creditedCoins: Int = 0,
    val coinBalance: Int = 0,
    val totalPurchasedCoins: Int = 0,
    val message: String = ""
)

@Serializable
data class DailyViewStatDto(
    val label: String = "",
    val views: Int = 0
)

@Serializable
data class CreatorAnalyticsDto(
    val views7d: Int = 0,
    val totalLikes: Int = 0,
    val totalComments: Int = 0,
    val earnedCoins: Int = 0,
    val followersCount: Int = 0,
    val dailyViews: List<DailyViewStatDto> = emptyList()
)

@Serializable
data class GiftHistoryDto(
    val id: String,
    val giftName: String = "",
    val giftEmoji: String = "🎁",
    val coinCost: Int = 0,
    val peerUsername: String = "",
    val direction: String = "sent",
    val createdAtLabel: String = "",
    val timestampEpoch: Long = 0L
)

@Serializable
data class EarningsSummaryDto(
    val earnedCoins: Int = 0,
    val estimatedNpr: Int = 0,
    val availableNpr: Int = 0,
    val pendingNpr: Int = 0,
    val minimumCoinsThreshold: Int = 2000,
    val payoutStatus: String = "Policy Pending",
    val policyNotice: String = "",
    val supportedRails: List<String> = emptyList()
)

// --- Typed Retrofit Service Interfaces (TODO(BLOCKED): verify paths when backend source is available) ---

interface TikNpAuthApi {
    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/login")
    suspend fun login(@Body request: AuthLoginRequestDto): AuthSessionResponseDto

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/register")
    suspend fun register(@Body request: AuthRegisterRequestDto): AuthSessionResponseDto

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/refresh")
    suspend fun refresh(@Body request: AuthRefreshRequestDto): AuthSessionResponseDto

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/google")
    suspend fun loginWithGoogle(@Body request: GoogleAuthRequestDto): AuthSessionResponseDto

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/facebook")
    suspend fun loginWithFacebook(@Body request: FacebookAuthRequestDto): AuthSessionResponseDto

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/forgot-password")
    suspend fun forgotPassword(@Body request: ForgotPasswordRequestDto): AuthMessageResponseDto

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/reset-password")
    suspend fun resetPassword(@Body request: ResetPasswordRequestDto): AuthMessageResponseDto

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/verify-email")
    suspend fun verifyEmail(@Body request: VerifyEmailRequestDto): AuthSessionResponseDto

    @POST("auth/logout")
    suspend fun logout(): Response<Unit>

    @GET("auth/me")
    suspend fun me(): UserProfileDto
}

interface TikNpUserApi {
    @GET("users/{userId}")
    suspend fun getProfile(@Path("userId") userId: String): UserProfileDto

    @PATCH("users/me")
    suspend fun updateProfile(@Body request: UpdateProfileRequestDto): UserProfileDto

    @PATCH("users/me/privacy")
    suspend fun updatePrivacy(@Body request: UpdatePrivacyRequestDto): Response<Unit>

    @POST("users/{userId}/follow")
    suspend fun toggleFollow(@Path("userId") userId: String): Response<Unit>

    @POST("users/{userId}/block")
    suspend fun blockUser(@Path("userId") userId: String): Response<Unit>

    @DELETE("users/{userId}/block")
    suspend fun unblockUser(@Path("userId") userId: String): Response<Unit>

    @GET("studio/analytics")
    suspend fun getStudioAnalytics(): CreatorAnalyticsDto
}

interface TikNpFeedApi {
    @GET("videos")
    suspend fun getFeed(
        @Query("tab") tab: String = "for_you",
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 20,
        @Query("q") query: String? = null
    ): FeedPageResponseDto

    @GET("videos/{videoId}")
    suspend fun getVideo(@Path("videoId") videoId: String): VideoPostDto

    @DELETE("videos/{videoId}")
    suspend fun deleteVideo(@Path("videoId") videoId: String): Response<Unit>
}

interface TikNpEngagementApi {
    @POST("videos/{videoId}/{action}")
    suspend fun postVideoAction(
        @Path("videoId") videoId: String,
        @Path("action") action: String
    ): Response<Unit>

    @GET("videos/{videoId}/comments")
    suspend fun getComments(@Path("videoId") videoId: String): List<CommentDto>

    @POST("videos/{videoId}/comments")
    suspend fun createComment(
        @Path("videoId") videoId: String,
        @Body request: CreateCommentRequestDto
    ): CommentDto

    @POST("comments/{commentId}/like")
    suspend fun toggleLikeComment(@Path("commentId") commentId: String): Response<Unit>
}

interface TikNpUploadApi {
    @POST("videos/upload/presign")
    suspend fun requestPresignedUpload(@Body request: VideoPresignRequestDto): VideoPresignResponseDto

    @POST("videos/upload/finalize")
    suspend fun finalizeUpload(@Body request: VideoFinalizeRequestDto): VideoUploadFinalizeResponseDto

    @GET("videos/{postId}/status")
    suspend fun getTranscodeStatus(@Path("postId") postId: String): VideoTranscodeStatusDto
}

interface TikNpLiveApi {
    @GET("live")
    suspend fun listLiveSessions(): List<LiveSessionDto>

    @POST("live/start")
    suspend fun startLive(@Body request: StartLiveRequestDto): StartLiveSessionResponseDto

    @POST("live/{sessionId}/publish-ready")
    suspend fun markPublishReady(
        @Path("sessionId") sessionId: String,
        @Body request: PublishReadyRequestDto
    ): Response<Unit>

    @POST("live/{sessionId}/join")
    suspend fun joinAsViewer(@Path("sessionId") sessionId: String): JoinLiveResponseDto

    @POST("live/{sessionId}/stop")
    suspend fun stopLive(@Path("sessionId") sessionId: String): Response<Unit>

    @GET("live/{sessionId}/participants")
    suspend fun getStageParticipants(@Path("sessionId") sessionId: String): List<LiveParticipantDto>

    @POST("live/{sessionId}/stage/invite")
    suspend fun inviteToStage(
        @Path("sessionId") sessionId: String,
        @Body request: StageInviteRequestDto
    ): Response<Unit>

    @POST("live/{sessionId}/stage/accept")
    suspend fun acceptStageInvite(@Path("sessionId") sessionId: String): StageInviteAcceptResponseDto

    @POST("live/{sessionId}/stage/leave")
    suspend fun leaveStage(@Path("sessionId") sessionId: String): Response<Unit>

    @DELETE("live/{sessionId}/stage/{userId}")
    suspend fun removeFromStage(
        @Path("sessionId") sessionId: String,
        @Path("userId") userId: String
    ): Response<Unit>
}

interface TikNpInboxApi {
    @GET("conversations")
    suspend fun getConversations(): List<ConversationDto>

    @GET("conversations/{conversationId}/messages")
    suspend fun getMessages(@Path("conversationId") conversationId: String): List<ChatMessageDto>

    @POST("conversations/{conversationId}/messages")
    suspend fun sendMessage(
        @Path("conversationId") conversationId: String,
        @Body request: SendDirectMessageRequestDto
    ): ChatMessageDto

    @POST("conversations/{conversationId}/read")
    suspend fun markConversationRead(@Path("conversationId") conversationId: String): Response<Unit>

    @GET("notifications")
    suspend fun getNotifications(): List<NotificationDto>

    @POST("notifications/{notificationId}/read")
    suspend fun markNotificationRead(@Path("notificationId") notificationId: String): Response<Unit>

    @POST("notifications/read-all")
    suspend fun markAllNotificationsRead(): Response<Unit>
}

interface TikNpWalletApi {
    @GET("wallet")
    suspend fun getWalletSummary(): WalletSummaryDto

    @GET("wallet/transactions")
    suspend fun getTransactions(): List<WalletTransactionDto>

    @GET("wallet/gifts/history")
    suspend fun getGiftHistory(): List<GiftHistoryDto>

    @GET("wallet/earnings")
    suspend fun getEarningsSummary(): EarningsSummaryDto

    @POST("wallet/gifts/send")
    suspend fun sendGift(@Body request: SendGiftRequestDto): SendGiftResponseDto

    @POST("payments/{provider}/initiate")
    suspend fun initiatePayment(
        @Path("provider") provider: String,
        @Body request: PaymentInitiateRequestDto
    ): PaymentInitiateResponseDto

    @POST("payments/{provider}/verify")
    suspend fun verifyPayment(
        @Path("provider") provider: String,
        @Body request: PaymentVerifyRequestDto
    ): PaymentVerifyResponseDto
}

interface TikNpModerationApi {
    @POST("reports")
    suspend fun submitReport(@Body request: ReportRequestDto): Response<Unit>
}
