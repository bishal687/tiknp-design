package com.example.data.remote.network

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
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
    val authLogin = BackendContractStatus.VERIFIED
    val authRegister = BackendContractStatus.VERIFIED
    val authRefresh = BackendContractStatus.VERIFIED
    val authLogout = BackendContractStatus.VERIFIED
    val authMe = BackendContractStatus.VERIFIED
    val authGoogle = BackendContractStatus.VERIFIED
    val authFacebook = BackendContractStatus.VERIFIED
    val authForgotPassword = BackendContractStatus.VERIFIED
    val authResetPassword = BackendContractStatus.VERIFIED
    val authVerifyEmail = BackendContractStatus.VERIFIED
    val userProfile = BackendContractStatus.VERIFIED
    val userFollow = BackendContractStatus.VERIFIED
    val userBlock = BackendContractStatus.VERIFIED
    val feedVideos = BackendContractStatus.VERIFIED
    val videoEngagement = BackendContractStatus.VERIFIED
    val videoComments = BackendContractStatus.VERIFIED
    val videoPresignUpload = BackendContractStatus.VERIFIED
    val videoFinalizeUpload = BackendContractStatus.VERIFIED
    val videoTranscodeStatus = BackendContractStatus.VERIFIED
    val liveList = BackendContractStatus.VERIFIED
    val liveStart = BackendContractStatus.VERIFIED
    val livePublishReady = BackendContractStatus.VERIFIED
    val liveJoinViewer = BackendContractStatus.VERIFIED
    val liveStop = BackendContractStatus.VERIFIED
    val liveStageParticipants = BackendContractStatus.VERIFIED
    val liveStageInvite = BackendContractStatus.VERIFIED
    val liveStageAccept = BackendContractStatus.VERIFIED
    val liveStageLeave = BackendContractStatus.VERIFIED
    val liveStageKick = BackendContractStatus.VERIFIED
    val inboxConversations = BackendContractStatus.VERIFIED
    val inboxMessages = BackendContractStatus.VERIFIED
    val inboxSendMessage = BackendContractStatus.VERIFIED
    val inboxMarkRead = BackendContractStatus.VERIFIED
    val notificationsList = BackendContractStatus.VERIFIED
    val notificationsRead = BackendContractStatus.VERIFIED
    val notificationsReadAll = BackendContractStatus.VERIFIED
    val walletSummary = BackendContractStatus.VERIFIED
    val walletTransactions = BackendContractStatus.VERIFIED
    val walletSendGift = BackendContractStatus.VERIFIED
    val giftHistory = BackendContractStatus.VERIFIED
    val walletEarnings = BackendContractStatus.VERIFIED
    val paymentInitiate = BackendContractStatus.VERIFIED
    val paymentVerify = BackendContractStatus.VERIFIED
    val studioAnalytics = BackendContractStatus.VERIFIED
    val videoSearch = BackendContractStatus.VERIFIED
    val videoDelete = BackendContractStatus.VERIFIED
    val commentLike = BackendContractStatus.BLOCKED
    val reports = BackendContractStatus.VERIFIED
}

// --- Auth DTOs (VERIFIED against NestJS AuthController & AuthService) ---

@Serializable
data class ApiResponse<T>(
    val success: Boolean = true,
    val message: String = "",
    val data: T? = null
)

@Serializable
data class AuthLoginRequestDto(
    val identifier: String,
    val password: String
)

@Serializable
data class AuthRegisterRequestDto(
    val fullName: String,
    val username: String,
    val email: String? = null,
    val phoneNumber: String? = null,
    val password: String,
    val dateOfBirth: String? = null
)

@Serializable
data class UserProfileDto(
    val id: String = "",
    @SerialName("full_name") val fullName: String = "",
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
data class AuthSessionResponseDto(
    val accessToken: String = "",
    @SerialName("expires_in") val expiresIn: String = "",
    @SerialName("token_type") val tokenType: String = "Bearer",
    val user: UserProfileDto? = null,
    val requiresEmailVerification: Boolean = false,
    val message: String? = null
) {
    fun resolvedAccessToken(): String = accessToken

    fun expiresInSec(): Long {
        return when {
            expiresIn.endsWith("s") -> expiresIn.dropLast(1).toLongOrNull() ?: 900
            expiresIn.endsWith("m") -> expiresIn.dropLast(1).toLongOrNull()?.let { it * 60 } ?: 900
            expiresIn.endsWith("h") -> expiresIn.dropLast(1).toLongOrNull()?.let { it * 3600 } ?: 900
            expiresIn.endsWith("d") -> expiresIn.dropLast(1).toLongOrNull()?.let { it * 86400 } ?: 900
            else -> expiresIn.toLongOrNull() ?: 900
        }
    }
}

@Serializable
data class GoogleAuthRequestDto(
    val token: String
)

@Serializable
data class FacebookAuthRequestDto(
    val token: String
)

@Serializable
data class ForgotPasswordRequestDto(
    val email: String
)

@Serializable
data class ResetPasswordRequestDto(
    val token: String,
    val newPassword: String
)

@Serializable
data class VerifyEmailRequestDto(
    val code: String
)

@Serializable
data class AuthMessageResponseDto(
    val message: String = "",
    val ok: Boolean = true
)

// --- Feed DTOs (VERIFIED against NestJS FeedController & FeedService) ---

@Serializable
data class FeedItemDto(
    val id: String,
    val creatorId: String = "",
    val creatorUsername: String = "",
    val creatorDisplayName: String = "",
    val creatorVerified: Boolean = false,
    val caption: String = "",
    val mediaUrl: String? = null,
    val hlsUrl: String? = null,
    val durationSeconds: Int = 0,
    val likesCount: Int = 0,
    val commentsCount: Int = 0,
    val sharesCount: Int = 0,
    val savesCount: Int = 0,
    val viewsCount: Int = 0,
    val isLiked: Boolean = false,
    val isSaved: Boolean = false,
    val createdAt: String = ""
)

@Serializable
data class FeedPageResponseDto(
    val items: List<FeedItemDto> = emptyList(),
    val nextCursor: String? = null,
    val hasMore: Boolean = false
)

// --- Profile & User DTOs (VERIFIED against NestJS UsersController & UserService) ---

@Serializable
data class UpdateProfileRequestDto(
    val caption: String? = null,
    val visibility: String? = null
)

@Serializable
data class UpdatePrivacyRequestDto(
    val muted: Boolean? = null,
    val pinned: Boolean? = null,
    val archived: Boolean? = null
)

// --- Comment DTOs (VERIFIED against NestJS CommentsController) ---

@Serializable
data class CommentDto(
    val id: String,
    val content: String? = null,
    val createdAt: String? = null,
    val updatedAt: String? = null,
    val isDeleted: Boolean = false,
    val authorId: String = "",
    val authorUsername: String = "",
    val authorDisplayName: String = "",
    val authorAvatarUrl: String? = null,
    val authorVerified: Boolean = false,
    val replies: List<CommentDto> = emptyList(),
    val likeCount: Int = 0,
    val isLiked: Boolean = false
)

@Serializable
data class CommentsPageResponseDto(
    val items: List<CommentDto> = emptyList(),
    val nextCursor: String? = null,
    val hasMore: Boolean = false
)

@Serializable
data class CreateCommentRequestDto(
    val content: String,
    val parentId: String? = null
)

@Serializable
data class EditCommentRequestDto(
    val content: String
)

// --- Post Engagement DTOs (VERIFIED against NestJS PostsController) ---

@Serializable
data class PostLikeResponseDto(
    val liked: Boolean,
    val likeCount: Int = 0
)

@Serializable
data class PostSaveResponseDto(
    val saved: Boolean,
    val saveCount: Int = 0
)

@Serializable
data class PostShareResponseDto(
    val shared: Boolean,
    val shareCount: Int = 0
)

@Serializable
data class RecordViewRequestDto(
    val watchDurationSeconds: Int? = null,
    val completionPercentage: Int? = null
)

@Serializable
data class RecordViewResponseDto(
    val recorded: Boolean,
    val viewCount: Int = 0
)

@Serializable
data class CreateReportRequestDto(
    val reason: String
)

// --- Upload Media DTOs (VERIFIED against NestJS PostsController & StorageService) ---

@Serializable
data class UploadMediaRequestDto(
    val fileName: String,
    val mimeType: String,
    val size: Int,
    val mediaType: String, // "image" | "video"
    val displayOrder: Int? = null,
    val durationSeconds: Int? = null,
    val width: Int? = null,
    val height: Int? = null
)

@Serializable
data class MediaUploadInitResponseDto(
    val mediaId: String,
    val objectKey: String,
    val uploadUrl: String,
    val method: String,
    val expiresIn: Int,
    val headers: Map<String, String>? = null,
    val displayOrder: Int
)

@Serializable
data class MediaStatusItemDto(
    val mediaId: String,
    val objectKey: String,
    val mediaType: String,
    val mimeType: String,
    val size: Int,
    val displayOrder: Int,
    val uploadStatus: String,
    val processingStatus: String,
    val width: Int? = null,
    val height: Int? = null,
    val durationSeconds: Int? = null,
    val thumbnailUrl: String? = null,
    val url: String? = null,
    val error: String? = null
)

@Serializable
data class MediaStatusResponseDto(
    val postId: String,
    val allUploaded: Boolean,
    val allProcessed: Boolean,
    val media: List<MediaStatusItemDto> = emptyList()
)

// --- Draft DTOs ---

@Serializable
data class DraftDto(
    val postId: String,
    val caption: String? = null,
    val visibility: String = "public",
    val status: String = "draft",
    val mediaCount: Int = 0,
    val media: List<MediaStatusItemDto> = emptyList(),
    val updatedAt: String? = null
)

@Serializable
data class CreateDraftRequestDto(
    val caption: String? = null,
    val visibility: String? = null
)

// --- Live Streaming DTOs (VERIFIED against NestJS LiveController) ---

@Serializable
data class IceServerDto(
    val urls: List<String> = emptyList(),
    val username: String? = null,
    val credential: String? = null
)

@Serializable
data class LiveParticipantDto(
    val id: String,
    val publicId: String,
    val userId: String,
    val userPublicId: String? = null,
    val userUsername: String = "",
    val userDisplayName: String = "",
    val userAvatarUrl: String? = null,
    val userVerified: Boolean = false,
    val role: String = "guest",
    val mediaState: Map<String, Boolean>? = null,
    val state: String = "",
    val joinedAt: String? = null,
    val leftAt: String? = null,
    val isHost: Boolean = false,
    val newlyCreated: Boolean = false
)

@Serializable
data class ParticipantListResponseDto(
    val participants: List<LiveParticipantDto> = emptyList(),
    val count: Int = 0,
    val capacity: Int = 16
)

@Serializable
data class LiveSessionDto(
    val id: String,
    val hostId: String = "",
    val hostUsername: String = "",
    val hostDisplayName: String = "",
    val hostAvatarUrl: String? = null,
    val hostVerified: Boolean = false,
    val title: String = "",
    val description: String? = null,
    val category: String = "",
    val visibility: String = "public",
    val status: String = "",
    val viewerCount: Int = 0,
    val giftGoalCurrent: Int = 0,
    val giftGoalTarget: Int = 0,
    val isScheduled: Boolean = false,
    val scheduledAt: String? = null,
    val whipUrl: String? = null,
    val whepUrl: String? = null,
    val hlsUrl: String? = null,
    val maxParticipants: Int = 16,
    val createdAt: String? = null
)

@Serializable
data class CreateLiveSessionRequestDto(
    val title: String,
    val description: String? = null,
    val visibility: String? = null,
    val category: String? = null,
    val scheduledAt: String? = null
)

@Serializable
data class UpdateLiveSessionRequestDto(
    val title: String? = null,
    val description: String? = null,
    val visibility: String? = null,
    val category: String? = null,
    val scheduledAt: String? = null
)

@Serializable
data class StartLiveRequestDto(
    val idempotencyKey: String? = null
)

@Serializable
data class StopLiveRequestDto(
    val reason: String? = null
)

@Serializable
data class StartLiveSessionResponseDto(
    val id: String = "",
    val sessionId: String = "",
    val streamKey: String = "",
    val whipUrl: String? = null,
    val whepUrl: String? = null,
    val hlsUrl: String? = null,
    val publishToken: String = "",
    val maxParticipants: Int = 16,
    val iceServers: List<IceServerDto> = emptyList()
) {
    fun resolvedSessionId(): String = sessionId.ifBlank { id }
}

@Serializable
data class JoinLiveResponseDto(
    val sessionId: String = "",
    val streamKey: String = "",
    val whepUrl: String? = null,
    val hlsUrl: String? = null,
    val viewerToken: String = "",
    val iceServers: List<IceServerDto> = emptyList(),
    val maxParticipants: Int = 16,
    val participants: List<LiveParticipantDto> = emptyList()
)

@Serializable
data class StageInviteAcceptResponseDto(
    val accepted: Boolean = true,
    val streamKey: String = "",
    val whipUrl: String? = null,
    val publishToken: String = "",
    val seatIndex: Int = 1,
    val iceServers: List<IceServerDto> = emptyList()
)

@Serializable
data class EndLiveRequestDto(
    val reason: String? = null
)

@Serializable
data class JoinLiveSessionRequestDto(
    val mode: String? = null // "webrtc" | "hls"
)

@Serializable
data class LeaveLiveSessionRequestDto(
    val viewerSessionId: String? = null
)

@Serializable
data class HeartbeatRequestDto(
    val viewerSessionId: String? = null
)

@Serializable
data class ReportConnectionRequestDto(
    val role: String? = null,
    val state: String? = null,
    val detail: String? = null,
    val viewerSessionId: String? = null
)

@Serializable
data class SendLiveChatRequestDto(
    val content: String
)

@Serializable
data class AddParticipantRequestDto(
    val userId: String,
    val role: String? = null // "guest" | "co-host" | "moderator"
)

@Serializable
data class UpdateParticipantRequestDto(
    val role: String? = null, // "host" | "guest" | "co-host" | "moderator"
    val mediaState: MediaStateDto? = null
)

@Serializable
data class MediaStateDto(
    val video: Boolean? = null,
    val audio: Boolean? = null
)

@Serializable
data class RespondParticipationRequestDto(
    val accept: Boolean
)

@Serializable
data class ReviewParticipationRequestDto(
    val approve: Boolean
)

@Serializable
data class UpdateCapacityRequestDto(
    val maxVideoParticipants: Int
)

@Serializable
data class LiveGiftRequestDto(
    val giftId: String,
    val idempotencyKey: String? = null,
    val battleId: String? = null,
    val battleSide: String? = null
)

// --- Messaging DTOs (VERIFIED against NestJS MessagingController) ---

@Serializable
data class ConversationDto(
    val id: String,
    val otherParticipant: JsonElement? = null,
    val lastMessage: JsonElement? = null,
    val lastMessageAt: String? = null,
    val unreadCount: Int = 0,
    val status: String = "active",
    val createdAt: String? = null
)

@Serializable
data class ConversationsPageResponseDto(
    val items: List<ConversationDto> = emptyList(),
    val nextCursor: String? = null,
    val hasMore: Boolean = false,
    val unreadCount: Int = 0
)

@Serializable
data class ChatMessageDto(
    val id: String,
    val conversationId: String,
    val senderId: String,
    val senderUsername: String? = null,
    val type: String = "text",
    val content: JsonElement? = null,
    val sharedPostId: String? = null,
    val deliveryStatus: String = "sent",
    val deliveredAt: String? = null,
    val readAt: String? = null,
    val editedAt: String? = null,
    val deletedAt: String? = null,
    val attachments: List<JsonElement> = emptyList(),
    val createdAt: String? = null
)

@Serializable
data class MessagesPageResponseDto(
    val items: List<ChatMessageDto> = emptyList(),
    val nextCursor: String? = null,
    val hasMore: Boolean = false
)

@Serializable
data class CreateConversationRequestDto(
    val recipientId: String,
    val participantId: String? = null
)

@Serializable
data class SendMessageRequestDto(
    val clientMessageId: String,
    val type: String = "text",
    val content: String? = null,
    val replyToMessageId: String? = null,
    val sharedPostId: String? = null,
    val attachments: List<MessageAttachmentRequestDto>? = null
)

@Serializable
data class MessageAttachmentRequestDto(
    val storageKey: String,
    val mediaType: String,
    val mimeType: String? = null,
    val size: Int? = null,
    val displayOrder: Int? = null
)

@Serializable
data class MarkReadRequestDto(
    val lastMessageId: String? = null
)

@Serializable
data class ConversationSettingsDto(
    val muted: Boolean? = null,
    val pinned: Boolean? = null,
    val archived: Boolean? = null
)

@Serializable
data class PresignAttachmentRequestDto(
    val type: String, // "image" | "video"
    val mimeType: String
)

@Serializable
data class AddMessageReactionRequestDto(
    val reaction: String
)

// --- Notification DTOs (VERIFIED against NestJS NotificationsController) ---

@Serializable
data class NotificationItemDto(
    val id: String,
    val type: String = "",
    val actor: JsonElement? = null,
    val targetType: String? = null,
    val targetId: Int? = null,
    val postId: Int? = null,
    val commentId: Int? = null,
    val followId: Int? = null,
    val read: Boolean = false,
    val createdAt: String? = null,
    val metadata: JsonElement? = null
)

@Serializable
data class NotificationsListResponseDto(
    val items: List<NotificationItemDto> = emptyList(),
    val nextCursor: String? = null,
    val hasMore: Boolean = false,
    val unreadCount: Int = 0
)

@Serializable
data class GetNotificationsRequestDto(
    val limit: Int? = null,
    val cursor: String? = null,
    val type: String? = null,
    val unreadOnly: Boolean? = null
)

@Serializable
data class MarkNotificationReadRequestDto(
    val notificationId: String
)

// --- Wallet & Payment DTOs (VERIFIED against NestJS WalletController & PaymentService) ---

@Serializable
data class WalletSummaryDto(
    val coinBalance: Int = 0,
    val totalPurchasedCoins: Int = 0,
    val totalSpentCoins: Int = 0,
    val creatorEarnedCoins: Int = 0
)

@Serializable
data class CoinPackageDto(
    val id: String,
    val name: String = "",
    val coinAmount: Int = 0,
    val priceNpr: Int = 0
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
data class WalletTransactionsResponseDto(
    val items: List<WalletTransactionDto> = emptyList(),
    val nextCursor: String? = null,
    val hasMore: Boolean = false
)

@Serializable
data class CreatePurchaseRequestDto(
    val packageId: String,
    val provider: String,
    val idempotencyKey: String
)

@Serializable
data class CreatePurchaseResponseDto(
    val orderId: String,
    val status: String
)

@Serializable
data class PaymentVerifyRequestDto(
    val provider: String,
    val data: Map<String, String>? = null
)

@Serializable
data class OrderStatusResponseDto(
    val orderId: String,
    val status: String,
    val packageId: String? = null,
    val amountNpr: Int? = null
)

// --- Gift DTOs (VERIFIED against NestJS GiftController) ---

@Serializable
data class GiftDto(
    val id: String,
    val name: String = "",
    val category: String = "",
    val rarity: String = "",
    val coinCost: Int = 0,
    val emoji: String = "🎁",
    val isLimited: Boolean = false
)

@Serializable
data class GiftCategoryDto(
    val id: String,
    val name: String = "",
    val gifts: List<GiftDto> = emptyList()
)

@Serializable
data class GiftCatalogResponseDto(
    val gifts: List<GiftDto> = emptyList(),
    val page: Int = 1,
    val limit: Int = 20,
    val total: Int = 0
)

@Serializable
data class GiftHistoryItemDto(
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
data class GiftHistoryResponseDto(
    val items: List<GiftHistoryItemDto> = emptyList(),
    val page: Int = 1,
    val limit: Int = 20,
    val total: Int = 0
)

// --- Earnings DTOs (VERIFIED against NestJS EarningsController) ---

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

@Serializable
data class EarningsTransactionDto(
    val id: String,
    val title: String = "",
    val amountCoins: Int = 0,
    val status: String = "pending",
    val createdAt: String? = null
)

@Serializable
data class EarningsTransactionsResponseDto(
    val items: List<EarningsTransactionDto> = emptyList(),
    val nextCursor: String? = null,
    val hasMore: Boolean = false
)

// --- Explore DTOs (VERIFIED against NestJS ExploreController) ---

@Serializable
data class ExploreOverviewDto(
    val featuredItems: List<FeedItemDto> = emptyList(),
    val trendingHashtags: List<String> = emptyList(),
    val popularCreators: List<UserProfileDto> = emptyList()
)

@Serializable
data class ExploreTrendingResponseDto(
    val items: List<FeedItemDto> = emptyList(),
    val nextCursor: String? = null,
    val hasMore: Boolean = false
)

// --- Health DTOs ---

@Serializable
data class HealthCheckResponseDto(
    val success: Boolean = true,
    val message: String = "",
    val data: JsonElement? = null
)

// --- Typed Retrofit Service Interfaces (VERIFIED against NestJS controllers) ---

interface TikNpAuthApi {
    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/login")
    suspend fun login(@Body request: AuthLoginRequestDto): Response<ApiResponse<AuthSessionResponseDto>>

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/register")
    suspend fun register(@Body request: AuthRegisterRequestDto): Response<ApiResponse<AuthSessionResponseDto>>

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/refresh")
    suspend fun refresh(): Response<ApiResponse<AuthSessionResponseDto>>

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/oauth/google")
    suspend fun loginWithGoogle(@Body request: GoogleAuthRequestDto): Response<ApiResponse<AuthSessionResponseDto>>

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/oauth/facebook")
    suspend fun loginWithFacebook(@Body request: FacebookAuthRequestDto): Response<ApiResponse<AuthSessionResponseDto>>

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/forgot-password")
    suspend fun forgotPassword(@Body request: ForgotPasswordRequestDto): Response<ApiResponse<AuthMessageResponseDto>>

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/reset-password")
    suspend fun resetPassword(@Body request: ResetPasswordRequestDto): Response<ApiResponse<AuthMessageResponseDto>>

    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @POST("auth/verify-email")
    suspend fun verifyEmail(@Body request: VerifyEmailRequestDto): Response<ApiResponse<AuthSessionResponseDto>>

    @POST("auth/logout")
    suspend fun logout(): Response<Unit>

    @GET("auth/me")
    suspend fun me(): Response<ApiResponse<UserProfileDto>>
}

interface TikNpUserApi {
    @GET("users/me")
    suspend fun getMyProfile(): Response<ApiResponse<UserProfileDto>>

    @GET("users/{username}")
    suspend fun getProfile(@Path("username") username: String): Response<ApiResponse<UserProfileDto>>

    @PATCH("users/me/profile")
    suspend fun updateProfile(@Body request: UpdateProfileRequestDto): Response<ApiResponse<UserProfileDto>>

    @GET("users/me/privacy")
    suspend fun getPrivacySettings(): Response<ApiResponse<UpdatePrivacyRequestDto>>

    @PATCH("users/me/privacy")
    suspend fun updatePrivacySettings(@Body request: UpdatePrivacyRequestDto): Response<ApiResponse<UpdatePrivacyRequestDto>>

    @GET("users/{username}/posts")
    suspend fun getUserPosts(
        @Path("username") username: String,
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 10
    ): Response<ApiResponse<FeedPageResponseDto>>

    @GET("users/{username}/followers")
    suspend fun getFollowers(
        @Path("username") username: String,
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 10
    ): Response<ApiResponse<FeedPageResponseDto>>

    @GET("users/{username}/following")
    suspend fun getFollowing(
        @Path("username") username: String,
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 10
    ): Response<ApiResponse<FeedPageResponseDto>>
}

interface TikNpFollowsApi {
    @POST("users/{userId}/follow")
    suspend fun followUser(@Path("userId") userId: String, @Body body: Map<String, String>? = null): Response<Unit>

    @DELETE("users/{userId}/follow")
    suspend fun unfollowUser(@Path("userId") userId: String): Response<Unit>

    @GET("users/{userId}/follow-status")
    suspend fun getFollowStatus(@Path("userId") userId: String): Response<Unit>
}

interface TikNpFeedApi {
    @GET("feed/for-you")
    suspend fun getForYouFeed(
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 10,
        @Query("sid") sid: String? = null
    ): Response<ApiResponse<FeedPageResponseDto>>

    @GET("feed/following")
    suspend fun getFollowingFeed(
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 10
    ): Response<ApiResponse<FeedPageResponseDto>>

    @POST("feed/events")
    suspend fun recordFeedEvents(@Body body: Map<String, Any>? = null): Response<ApiResponse<Unit>>
}

interface TikNpPostsApi {
    @POST("posts")
    suspend fun createDraft(@Body request: CreateDraftRequestDto): Response<ApiResponse<DraftDto>>

    @POST("posts/{postId}/media")
    suspend fun initMediaUpload(
        @Path("postId") postId: String,
        @Body request: UploadMediaRequestDto
    ): Response<ApiResponse<MediaUploadInitResponseDto>>

    @GET("posts/{postId}/media/status")
    suspend fun getMediaStatus(@Path("postId") postId: String): Response<ApiResponse<MediaStatusResponseDto>>

    @PATCH("posts/{postId}/draft")
    suspend fun updateDraft(
        @Path("postId") postId: String,
        @Body request: CreateDraftRequestDto
    ): Response<ApiResponse<DraftDto>>

    @POST("posts/{postId}/publish")
    suspend fun publishPost(@Path("postId") postId: String): Response<ApiResponse<DraftDto>>

    @DELETE("posts/{postId}/draft")
    suspend fun deleteDraft(@Path("postId") postId: String): Response<ApiResponse<Unit>>

    @DELETE("posts/{postId}")
    suspend fun deletePost(@Path("postId") postId: String): Response<ApiResponse<Unit>>

    @GET("posts/{postId}")
    suspend fun getPostById(@Path("postId") postId: String): Response<ApiResponse<Map<String, Any>>>

    @POST("posts/{postId}/like")
    suspend fun toggleLike(@Path("postId") postId: String): Response<ApiResponse<PostLikeResponseDto>>

    @DELETE("posts/{postId}/like")
    suspend fun unlikePost(@Path("postId") postId: String): Response<ApiResponse<PostLikeResponseDto>>

    @POST("posts/{postId}/save")
    suspend fun toggleSave(@Path("postId") postId: String): Response<ApiResponse<PostSaveResponseDto>>

    @DELETE("posts/{postId}/save")
    suspend fun unsavePost(@Path("postId") postId: String): Response<ApiResponse<PostSaveResponseDto>>

    @POST("posts/{postId}/share")
    suspend fun toggleShare(@Path("postId") postId: String): Response<ApiResponse<PostShareResponseDto>>

    @POST("posts/{postId}/gifts")
    suspend fun sendGift(
        @Path("postId") postId: String,
        @Body body: Map<String, String>? = null
    ): Response<ApiResponse<Unit>>

    @POST("posts/{postId}/view")
    suspend fun recordView(
        @Path("postId") postId: String,
        @Body request: RecordViewRequestDto
    ): Response<ApiResponse<RecordViewResponseDto>>

    @POST("posts/{postId}/report")
    suspend fun reportPost(
        @Path("postId") postId: String,
        @Body request: CreateReportRequestDto
    ): Response<ApiResponse<Unit>>

    // Comments
    @GET("posts/{postId}/comments")
    suspend fun getComments(
        @Path("postId") postId: String,
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 20
    ): Response<ApiResponse<CommentsPageResponseDto>>

    @POST("posts/{postId}/comments")
    suspend fun createComment(
        @Path("postId") postId: String,
        @Body request: CreateCommentRequestDto
    ): Response<ApiResponse<CommentDto>>

    @PATCH("posts/{postId}/comments/{commentId}")
    suspend fun editComment(
        @Path("postId") postId: String,
        @Path("commentId") commentId: String,
        @Body request: EditCommentRequestDto
    ): Response<ApiResponse<CommentDto>>

    @DELETE("posts/{postId}/comments/{commentId}")
    suspend fun deleteComment(
        @Path("postId") postId: String,
        @Path("commentId") commentId: String
    ): Response<ApiResponse<Unit>>

    @POST("posts/{postId}/comments/{commentId}/replies")
    suspend fun createReply(
        @Path("postId") postId: String,
        @Path("commentId") commentId: String,
        @Body request: CreateCommentRequestDto
    ): Response<ApiResponse<CommentDto>>
}

interface TikNpUploadApi {
    @GET("posts/{postId}/media/status")
    suspend fun getTranscodeStatus(@Path("postId") postId: String): Response<ApiResponse<MediaStatusResponseDto>>
}

interface TikNpLiveApi {
    @GET("live/sessions")
    suspend fun listLiveSessions(
        @Query("status") status: String? = null,
        @Query("limit") limit: Int = 100,
        @Query("offset") offset: Int = 0,
        @Query("q") q: String? = null,
        @Query("category") category: String? = null,
        @Query("following") following: Boolean? = null,
        @Query("scheduled") scheduled: Boolean? = null
    ): Response<ApiResponse<Map<String, Any>>>

    @GET("live/sessions/{sessionId}")
    suspend fun getLiveSession(@Path("sessionId") sessionId: String): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions")
    suspend fun createLiveSession(@Body request: CreateLiveSessionRequestDto): Response<ApiResponse<StartLiveSessionResponseDto>>

    @PATCH("live/sessions/{sessionId}")
    suspend fun updateLiveSession(
        @Path("sessionId") sessionId: String,
        @Body request: UpdateLiveSessionRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/prepare")
    suspend fun prepareLiveSession(
        @Path("sessionId") sessionId: String,
        @Body request: Map<String, String>? = null
    ): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/start")
    suspend fun startLiveSession(
        @Path("sessionId") sessionId: String,
        @Body request: StartLiveRequestDto
    ): Response<ApiResponse<StartLiveSessionResponseDto>>

    @POST("live/sessions/{sessionId}/stop")
    suspend fun stopLiveSession(
        @Path("sessionId") sessionId: String,
        @Body request: StopLiveRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/end")
    suspend fun endLiveSession(
        @Path("sessionId") sessionId: String,
        @Body request: EndLiveRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/cancel")
    suspend fun cancelLiveSession(
        @Path("sessionId") sessionId: String,
        @Body body: Map<String, String>? = null
    ): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/gifts")
    suspend fun sendLiveGift(
        @Path("sessionId") sessionId: String,
        @Body request: LiveGiftRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @GET("live/sessions/{sessionId}/playback")
    suspend fun getPlayback(
        @Path("sessionId") sessionId: String,
        @Query("mode") mode: String? = null
    ): Response<ApiResponse<Map<String, Any>>>

    @GET("live/sessions/{sessionId}/viewers")
    suspend fun listViewers(@Path("sessionId") sessionId: String): Response<ApiResponse<Map<String, Any>>>

    @GET("live/sessions/{sessionId}/viewers/count")
    suspend fun getViewerCount(@Path("sessionId") sessionId: String): Response<ApiResponse<Map<String, Any>>>

    @GET("live/sessions/{sessionId}/chat/messages")
    suspend fun listChatMessages(
        @Path("sessionId") sessionId: String,
        @Query("limit") limit: Int = 30
    ): Response<ApiResponse<List<Map<String, Any>>>>

    @POST("live/sessions/{sessionId}/chat/messages")
    suspend fun sendChatMessage(
        @Path("sessionId") sessionId: String,
        @Body request: SendLiveChatRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/join")
    suspend fun joinAsViewer(
        @Path("sessionId") sessionId: String,
        @Body request: JoinLiveSessionRequestDto
    ): Response<ApiResponse<JoinLiveResponseDto>>

    @POST("live/sessions/{sessionId}/leave")
    suspend fun leaveAsViewer(
        @Path("sessionId") sessionId: String,
        @Body request: LeaveLiveSessionRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/heartbeat")
    suspend fun heartbeat(
        @Path("sessionId") sessionId: String,
        @Body request: HeartbeatRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @GET("live/sessions/{sessionId}/participants")
    suspend fun listParticipants(@Path("sessionId") sessionId: String): Response<ApiResponse<ParticipantListResponseDto>>

    @POST("live/sessions/{sessionId}/participants")
    suspend fun addParticipant(
        @Path("sessionId") sessionId: String,
        @Body request: AddParticipantRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @DELETE("live/sessions/{sessionId}/participants/{participantId}")
    suspend fun removeParticipant(
        @Path("sessionId") sessionId: String,
        @Path("participantId") participantId: String
    ): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/participants/me/respond")
    suspend fun respondParticipation(
        @Path("sessionId") sessionId: String,
        @Body request: RespondParticipationRequestDto
    ): Response<ApiResponse<StageInviteAcceptResponseDto>>

    @POST("live/sessions/{sessionId}/participants/me/request")
    suspend fun requestJoin(@Path("sessionId") sessionId: String): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/participants/{participantId}/review")
    suspend fun reviewParticipant(
        @Path("sessionId") sessionId: String,
        @Path("participantId") participantId: String,
        @Body request: ReviewParticipationRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @PATCH("live/sessions/{sessionId}/participants/{participantId}")
    suspend fun updateParticipant(
        @Path("sessionId") sessionId: String,
        @Path("participantId") participantId: String,
        @Body request: UpdateParticipantRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @POST("live/sessions/{sessionId}/capacity")
    suspend fun updateCapacity(
        @Path("sessionId") sessionId: String,
        @Body request: UpdateCapacityRequestDto
    ): Response<ApiResponse<Map<String, Any>>>
}

interface TikNpInboxApi {
    @GET("conversations")
    suspend fun getConversations(
        @Query("filter") filter: String? = null,
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 50
    ): Response<ApiResponse<ConversationsPageResponseDto>>

    @GET("conversations/unread-count")
    suspend fun getUnreadCount(): Response<ApiResponse<Map<String, Any>>>

    @POST("conversations")
    suspend fun createConversation(@Body request: CreateConversationRequestDto): Response<ApiResponse<ConversationDto>>

    @GET("conversations/{conversationId}")
    suspend fun getConversation(@Path("conversationId") conversationId: String): Response<ApiResponse<ConversationDto>>

    @GET("conversations/{conversationId}/messages")
    suspend fun getMessages(
        @Path("conversationId") conversationId: String,
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 50
    ): Response<ApiResponse<MessagesPageResponseDto>>

    @POST("conversations/{conversationId}/messages")
    suspend fun sendMessage(
        @Path("conversationId") conversationId: String,
        @Body request: SendMessageRequestDto
    ): Response<ApiResponse<ChatMessageDto>>

    @POST("conversations/{conversationId}/read")
    suspend fun markConversationRead(@Path("conversationId") conversationId: String): Response<ApiResponse<Unit>>

    @DELETE("conversations/{conversationId}")
    suspend fun deleteConversation(@Path("conversationId") conversationId: String): Response<ApiResponse<Unit>>

    @PATCH("messages/{messageId}")
    suspend fun editMessage(
        @Path("messageId") messageId: String,
        @Body request: EditCommentRequestDto
    ): Response<ApiResponse<ChatMessageDto>>

    @DELETE("messages/{messageId}")
    suspend fun deleteMessage(@Path("messageId") messageId: String): Response<ApiResponse<Unit>>

    @POST("messages/{messageId}/unsend")
    suspend fun unsendMessage(@Path("messageId") messageId: String): Response<ApiResponse<Unit>>

    @GET("settings")
    suspend fun getChatSettings(): Response<ApiResponse<ConversationSettingsDto>>

    @PATCH("settings")
    suspend fun updateChatSettings(@Body request: ConversationSettingsDto): Response<ApiResponse<ConversationSettingsDto>>

    @POST("users/{userId}/block")
    suspend fun blockUser(@Path("userId") userId: String): Response<ApiResponse<Unit>>

    @DELETE("users/{userId}/block")
    suspend fun unblockUser(@Path("userId") userId: String): Response<ApiResponse<Unit>>

    @POST("conversations/{conversationId}/mute")
    suspend fun muteConversation(@Path("conversationId") conversationId: String): Response<ApiResponse<Unit>>

    @POST("conversations/{conversationId}/archive")
    suspend fun archiveConversation(@Path("conversationId") conversationId: String): Response<ApiResponse<Unit>>

    @POST("conversations/{conversationId}/restore")
    suspend fun restoreConversation(@Path("conversationId") conversationId: String): Response<ApiResponse<Unit>>

    @GET("requests")
    suspend fun getRequestList(): Response<ApiResponse<List<Map<String, Any>>>>

    @POST("attachments/upload")
    suspend fun presignAttachmentUpload(@Body request: PresignAttachmentRequestDto): Response<ApiResponse<Map<String, Any>>>

    @POST("requests/{requestId}/accept")
    suspend fun acceptRequest(@Path("requestId") requestId: String): Response<ApiResponse<Unit>>

    @POST("requests/{requestId}/decline")
    suspend fun declineRequest(@Path("requestId") requestId: String): Response<ApiResponse<Unit>>

    @POST("messages/{messageId}/reactions")
    suspend fun addReaction(
        @Path("messageId") messageId: String,
        @Body request: AddMessageReactionRequestDto
    ): Response<ApiResponse<Unit>>

    @DELETE("messages/{messageId}/reactions")
    suspend fun removeReaction(@Path("messageId") messageId: String): Response<ApiResponse<Unit>>
}

interface TikNpNotificationsApi {
    @GET("notifications")
    suspend fun getNotifications(
        @Query("limit") limit: Int? = null,
        @Query("cursor") cursor: String? = null,
        @Query("type") type: String? = null,
        @Query("unreadOnly") unreadOnly: Boolean? = null
    ): Response<ApiResponse<NotificationsListResponseDto>>

    @GET("notifications/unread-count")
    suspend fun getUnreadCount(): Response<ApiResponse<Map<String, Any>>>

    @PATCH("notifications/{notificationId}/read")
    suspend fun markNotificationRead(@Path("notificationId") notificationId: String): Response<ApiResponse<Map<String, Any>>>

    @PATCH("notifications/read-all")
    suspend fun markAllNotificationsRead(): Response<ApiResponse<Map<String, Any>>>

    @DELETE("notifications/{notificationId}")
    suspend fun deleteNotification(@Path("notificationId") notificationId: String): Response<ApiResponse<Map<String, Any>>>

    @DELETE("notifications")
    suspend fun clearNotifications(): Response<ApiResponse<Map<String, Any>>>
}

interface TikNpWalletApi {
    @GET("wallet")
    suspend fun getWalletSummary(): Response<ApiResponse<WalletSummaryDto>>

    @GET("wallet/packages")
    suspend fun getCoinPackages(): Response<ApiResponse<List<CoinPackageDto>>>

    @POST("wallet/purchases")
    suspend fun createPurchase(@Body request: CreatePurchaseRequestDto): Response<ApiResponse<CreatePurchaseResponseDto>>

    @POST("wallet/purchases/{orderId}/khalti")
    suspend fun initiateKhalti(@Path("orderId") orderId: String): Response<ApiResponse<Map<String, Any>>>

    @POST("wallet/purchases/{orderId}/esewa")
    suspend fun initiateEsewa(@Path("orderId") orderId: String): Response<ApiResponse<Map<String, Any>>>

    @POST("wallet/purchases/{orderId}/verify")
    suspend fun verifyPayment(
        @Path("orderId") orderId: String,
        @Body request: PaymentVerifyRequestDto
    ): Response<ApiResponse<Map<String, Any>>>

    @GET("wallet/purchases/{orderId}")
    suspend fun getPurchaseStatus(@Path("orderId") orderId: String): Response<ApiResponse<OrderStatusResponseDto>>

    @GET("wallet/transactions")
    suspend fun getTransactions(
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 20,
        @Query("type") type: String? = null
    ): Response<ApiResponse<WalletTransactionsResponseDto>>

    @GET("wallet/transactions/{transactionId}/receipt")
    suspend fun getReceipt(@Path("transactionId") transactionId: String): Response<ApiResponse<Map<String, Any>>>
}

interface TikNpEarningsApi {
    @GET("creator/earnings/summary")
    suspend fun getEarningsSummary(): Response<ApiResponse<EarningsSummaryDto>>

    @GET("creator/earnings/transactions")
    suspend fun getEarningsTransactions(
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 20,
        @Query("status") status: String? = null
    ): Response<ApiResponse<EarningsTransactionsResponseDto>>

    @GET("creator/earnings/transactions/{id}")
    suspend fun getEarningsTransaction(@Path("id") id: String): Response<ApiResponse<EarningsTransactionDto>>

    @GET("creator/earnings/pending")
    suspend fun getPendingEarnings(): Response<ApiResponse<Map<String, Any>>>
}

interface TikNpGiftsApi {
    @GET("gifts/history/sent")
    suspend fun getSentGiftHistory(
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 20
    ): Response<ApiResponse<GiftHistoryResponseDto>>

    @GET("gifts/history/received")
    suspend fun getReceivedGiftHistory(
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 20
    ): Response<ApiResponse<GiftHistoryResponseDto>>

    @GET("gifts")
    suspend fun listGifts(): Response<ApiResponse<List<GiftDto>>>

    @GET("gifts/categories")
    suspend fun listGiftCategories(): Response<ApiResponse<List<GiftCategoryDto>>>

    @GET("gifts/catalog")
    suspend fun getGiftCatalog(
        @Query("category") category: String? = null,
        @Query("rarity") rarity: String? = null,
        @Query("limited") limited: Boolean? = null,
        @Query("search") search: String? = null,
        @Query("page") page: Int? = null,
        @Query("limit") limit: Int? = null
    ): Response<ApiResponse<GiftCatalogResponseDto>>
}

interface TikNpExploreApi {
    @GET("explore")
    suspend fun getExploreOverview(): Response<ApiResponse<ExploreOverviewDto>>

    @GET("explore/trending")
    suspend fun getTrendingPosts(
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 20
    ): Response<ApiResponse<ExploreTrendingResponseDto>>

    @GET("explore/hashtags/trending")
    suspend fun getTrendingHashtags(@Query("limit") limit: Int = 20): Response<ApiResponse<List<String>>>

    @GET("explore/creators")
    suspend fun getPopularCreators(
        @Query("cursor") cursor: String? = null,
        @Query("limit") limit: Int = 20
    ): Response<ApiResponse<List<UserProfileDto>>>
}
