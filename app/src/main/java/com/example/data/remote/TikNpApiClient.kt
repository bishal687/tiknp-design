package com.example.data.remote

import android.content.Context
import android.net.Uri
import com.example.data.remote.network.ApiResult
import com.example.data.remote.network.ApiResponse
import com.example.data.remote.network.AuthLoginRequestDto
import com.example.data.remote.network.AuthMessageResponseDto
import com.example.data.remote.network.AuthRegisterRequestDto
import com.example.data.remote.network.AuthSessionResponseDto
import com.example.data.remote.network.ChatMessageDto
import com.example.data.remote.network.CommentDto
import com.example.data.remote.network.CommentsPageResponseDto
import com.example.data.remote.network.ConversationDto
import com.example.data.remote.network.ConversationsPageResponseDto
import com.example.data.remote.network.CreateCommentRequestDto
import com.example.data.remote.network.CreateConversationRequestDto
import com.example.data.remote.network.CreateDraftRequestDto
import com.example.data.remote.network.CreatePurchaseRequestDto
import com.example.data.remote.network.CreatePurchaseResponseDto
import com.example.data.remote.network.CreateReportRequestDto
import com.example.data.remote.network.CreateLiveSessionRequestDto
import com.example.data.remote.network.AddParticipantRequestDto
import com.example.data.remote.network.PaymentVerifyRequestDto
import com.example.data.remote.network.DraftDto
import com.example.data.remote.network.EarningsSummaryDto
import com.example.data.remote.network.EditCommentRequestDto
import com.example.data.remote.network.FacebookAuthRequestDto
import com.example.data.remote.network.FeedPageResponseDto
import com.example.data.remote.network.ForgotPasswordRequestDto
import com.example.data.remote.network.GiftHistoryResponseDto
import com.example.data.remote.network.GoogleAuthRequestDto
import com.example.data.remote.network.InspectedMediaFile
import com.example.data.remote.network.JoinLiveSessionRequestDto
import com.example.data.remote.network.JoinLiveResponseDto
import com.example.data.remote.network.LeaveLiveSessionRequestDto
import com.example.data.remote.network.LiveParticipantDto
import com.example.data.remote.network.LiveSessionDto
import com.example.data.remote.network.MediaStateDto
import com.example.data.remote.network.MediaStatusResponseDto
import com.example.data.remote.network.MediaUploadInitResponseDto
import com.example.data.remote.network.MessagesPageResponseDto
import com.example.data.remote.network.NotificationsListResponseDto
import com.example.data.remote.network.ParticipantListResponseDto
import com.example.data.remote.network.PostLikeResponseDto
import com.example.data.remote.network.PostSaveResponseDto
import com.example.data.remote.network.PostShareResponseDto
import com.example.data.remote.network.RecordViewRequestDto
import com.example.data.remote.network.RecordViewResponseDto
import com.example.data.remote.network.ResetPasswordRequestDto
import com.example.data.remote.network.RespondParticipationRequestDto
import com.example.data.remote.network.StageInviteAcceptResponseDto
import com.example.data.remote.network.SendMessageRequestDto
import com.example.data.remote.network.StartLiveRequestDto
import com.example.data.remote.network.StartLiveSessionResponseDto
import com.example.data.remote.network.StopLiveRequestDto
import com.example.data.remote.network.StreamingUriRequestBody
import com.example.data.remote.network.TikNpNetworkModule
import com.example.data.remote.network.UploadMediaRequestDto
import com.example.data.remote.network.UpdatePrivacyRequestDto
import com.example.data.remote.network.UpdateProfileRequestDto
import com.example.data.remote.network.UserProfileDto
import com.example.data.remote.network.VerifyEmailRequestDto
import com.example.data.remote.network.WalletSummaryDto
import com.example.data.remote.network.WalletTransactionsResponseDto
import com.example.data.remote.network.safeApiCall
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import retrofit2.Response
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.TimeUnit

@Serializable
data class AuthResponseDto(
    val token: String = "",
    val email: String = "",
    val displayName: String = "",
    val username: String = ""
)

class TikNpApiClient(
    val networkModule: TikNpNetworkModule
) {
    val httpClient: OkHttpClient get() = networkModule.plainHttpClient
    private val apiHttpClient: OkHttpClient get() = networkModule.apiHttpClient
    private val json: Json get() = networkModule.json
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    suspend fun probeAllPorts(config: BackendConfig): List<PortHealthStatus> = coroutineScope {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        val probes = listOf(
            async(Dispatchers.IO) {
                probeNestJsHealth(config, env)
            },
            async(Dispatchers.IO) {
                probeTcp(
                    id = "ws",
                    serviceName = "Socket.IO Realtime Gateway",
                    port = config.wsPort,
                    protocol = if (config.useTls) "Socket.IO (WSS)" else "Socket.IO (WS)",
                    url = env.socketUrl
                )
            },
            async(Dispatchers.IO) {
                probeHttp(
                    id = "webrtc",
                    serviceName = "MediaMTX WebRTC (WHIP/WHEP)",
                    port = config.webrtcPort,
                    protocol = "WebRTC / HTTP",
                    url = config.webrtcBaseUrl()
                )
            },
            async(Dispatchers.IO) {
                probeHttp(
                    id = "hls",
                    serviceName = "MediaMTX HLS Delivery",
                    port = config.hlsPort,
                    protocol = "HLS (.m3u8)",
                    url = "${if (config.useTls) "https" else "http"}://${config.host}:${config.hlsPort}"
                )
            },
            async(Dispatchers.IO) {
                probeTcp(
                    id = "rtsp",
                    serviceName = "MediaMTX RTSP Stream",
                    port = config.rtspPort,
                    protocol = "RTSP",
                    url = config.rtspUrl("live")
                )
            },
            async(Dispatchers.IO) {
                probeTcp(
                    id = "rtmp",
                    serviceName = "MediaMTX RTMP Ingest",
                    port = config.rtmpPort,
                    protocol = "RTMP",
                    url = config.rtmpUrl("live")
                )
            },
            async(Dispatchers.IO) {
                probeMediaMtxControl(config)
            },
            async(Dispatchers.IO) {
                probeHttp(
                    id = "minio",
                    serviceName = "MinIO / S3 Media Bucket",
                    port = config.minioPort,
                    protocol = "S3 HTTP",
                    url = "${config.minioUrl()}/minio/health/live",
                    fallbackUrl = config.minioUrl()
                )
            }
        )
        probes.awaitAll()
    }

    private suspend fun probeNestJsHealth(config: BackendConfig, env: TikNpEnvironment): PortHealthStatus {
        val start = System.currentTimeMillis()
        val retrofitUrl = "${env.apiBaseUrl}health"
        return try {
            val resp = networkModule.healthApi(env).checkHealth()
            val elapsed = System.currentTimeMillis() - start
            if (resp.isSuccessful || resp.code() in 200..405) {
                PortHealthStatus(
                    id = "api",
                    serviceName = "NestJS REST API Gateway",
                    port = config.apiPort,
                    protocol = if (config.useTls) "HTTPS" else "HTTP",
                    endpointUrl = retrofitUrl,
                    isReachable = true,
                    latencyMs = elapsed,
                    detail = "HTTP ${resp.code()} • ${elapsed}ms"
                )
            } else {
                probeHttp(
                    id = "api",
                    serviceName = "NestJS REST API Gateway",
                    port = config.apiPort,
                    protocol = if (config.useTls) "HTTPS" else "HTTP",
                    url = "${config.apiBaseUrl()}/health"
                )
            }
        } catch (e: Exception) {
            probeHttp(
                id = "api",
                serviceName = "NestJS REST API Gateway",
                port = config.apiPort,
                protocol = if (config.useTls) "HTTPS" else "HTTP",
                url = "${config.apiBaseUrl()}/health"
            )
        }
    }

    private fun probeHttp(
        id: String,
        serviceName: String,
        port: Int,
        protocol: String,
        url: String,
        fallbackUrl: String? = null
    ): PortHealthStatus {
        val start = System.currentTimeMillis()
        return try {
            val req = Request.Builder().url(url).get().build()
            httpClient.newCall(req).execute().use { resp ->
                val elapsed = System.currentTimeMillis() - start
                if (resp.isSuccessful || resp.code in 200..405) {
                    PortHealthStatus(
                        id = id,
                        serviceName = serviceName,
                        port = port,
                        protocol = protocol,
                        endpointUrl = url,
                        isReachable = true,
                        latencyMs = elapsed,
                        detail = "HTTP ${resp.code} • ${elapsed}ms"
                    )
                } else if (fallbackUrl != null) {
                    probeHttp(id, serviceName, port, protocol, fallbackUrl, null)
                } else {
                    PortHealthStatus(
                        id = id,
                        serviceName = serviceName,
                        port = port,
                        protocol = protocol,
                        endpointUrl = url,
                        isReachable = false,
                        latencyMs = elapsed,
                        detail = "HTTP ${resp.code}"
                    )
                }
            }
        } catch (e: Exception) {
            if (fallbackUrl != null) {
                probeHttp(id, serviceName, port, protocol, fallbackUrl, null)
            } else {
                PortHealthStatus(
                    id = id,
                    serviceName = serviceName,
                    port = port,
                    protocol = protocol,
                    endpointUrl = url,
                    isReachable = false,
                    detail = e.javaClass.simpleName + ": " + (e.message?.take(42) ?: "Unreachable")
                )
            }
        }
    }

    private fun probeMediaMtxControl(config: BackendConfig): PortHealthStatus {
        val url = "${config.mediamtxApiUrl()}/v3/paths/list"
        val start = System.currentTimeMillis()
        return try {
            val req = Request.Builder().url(url).get().build()
            httpClient.newCall(req).execute().use { resp ->
                val elapsed = System.currentTimeMillis() - start
                val body = resp.body?.string().orEmpty()
                val activeCount = runCatching {
                    val obj = json.parseToJsonElement(body).jsonObject
                    obj["items"]?.jsonArray?.size ?: 0
                }.getOrDefault(0)
                PortHealthStatus(
                    id = "mediamtx_api",
                    serviceName = "MediaMTX Control API",
                    port = config.mediamtxApiPort,
                    protocol = "REST v3",
                    endpointUrl = url,
                    isReachable = resp.isSuccessful,
                    latencyMs = elapsed,
                    detail = if (resp.isSuccessful) "HTTP ${resp.code} • $activeCount active path(s)" else "HTTP ${resp.code}"
                )
            }
        } catch (e: Exception) {
            PortHealthStatus(
                id = "mediamtx_api",
                serviceName = "MediaMTX Control API",
                port = config.mediamtxApiPort,
                protocol = "REST v3",
                endpointUrl = url,
                isReachable = false,
                detail = e.message?.take(48) ?: "Unreachable"
            )
        }
    }

    private fun probeTcp(
        id: String,
        serviceName: String,
        port: Int,
        protocol: String,
        url: String
    ): PortHealthStatus {
        val start = System.currentTimeMillis()
        return try {
            val host = url.substringAfter("://").substringBefore(":").substringBefore("/")
            Socket().use { socket ->
                socket.connect(InetSocketAddress(host, port), 2000)
            }
            val elapsed = System.currentTimeMillis() - start
            PortHealthStatus(
                id = id,
                serviceName = serviceName,
                port = port,
                protocol = protocol,
                endpointUrl = url,
                isReachable = true,
                latencyMs = elapsed,
                detail = "TCP Connected • ${elapsed}ms"
            )
        } catch (e: Exception) {
            PortHealthStatus(
                id = id,
                serviceName = serviceName,
                port = port,
                protocol = protocol,
                endpointUrl = url,
                isReachable = false,
                detail = e.message?.take(48) ?: "Connection refused"
            )
        }
    }

    suspend fun authenticateWithResult(
        config: BackendConfig,
        isSignUp: Boolean,
        email: String,
        password: String,
        displayName: String?,
        username: String? = null
    ): ApiResult<AuthSessionResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val api = networkModule.authApi(env)
            val response: Response<ApiResponse<AuthSessionResponseDto>> = if (isSignUp) {
                val safeName = displayName?.trim().orEmpty().ifBlank { email.substringBefore("@") }
                val safeUsername = username?.trim().orEmpty()
                    .lowercase()
                    .replace(Regex("[^a-z0-9_]"), "_")
                    .trim('_')
                    .ifBlank { safeName.lowercase().replace(Regex("[^a-z0-9_]"), "_").trim('_').ifBlank { "tiknp_user" } }
                api.register(
                    AuthRegisterRequestDto(
                        fullName = safeName,
                        username = safeUsername,
                        email = email.trim().takeIf { it.isNotBlank() },
                        phoneNumber = null,
                        password = password,
                        dateOfBirth = null
                    )
                )
            } else {
                api.login(
                    AuthLoginRequestDto(
                        identifier = email.trim(),
                        password = password
                    )
                )
            }
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from auth endpoint")
        }
    }

    suspend fun loginWithGoogleRemote(
        config: BackendConfig,
        idToken: String,
        nonce: String? = null
    ): ApiResult<AuthSessionResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.authApi(env).loginWithGoogle(
                GoogleAuthRequestDto(token = idToken)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from Google OAuth endpoint")
        }
    }

    suspend fun loginWithFacebookRemote(
        config: BackendConfig,
        accessToken: String
    ): ApiResult<AuthSessionResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.authApi(env).loginWithFacebook(
                FacebookAuthRequestDto(token = accessToken)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from Facebook OAuth endpoint")
        }
    }

    suspend fun forgotPasswordRemote(
        config: BackendConfig,
        email: String
    ): ApiResult<AuthMessageResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.authApi(env).forgotPassword(ForgotPasswordRequestDto(email = email.trim()))
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from forgot-password endpoint")
        }
    }

    suspend fun resetPasswordRemote(
        config: BackendConfig,
        token: String,
        newPassword: String
    ): ApiResult<AuthMessageResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.authApi(env).resetPassword(
                ResetPasswordRequestDto(
                    token = token.trim(),
                    newPassword = newPassword
                )
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from reset-password endpoint")
        }
    }

    suspend fun verifyEmailRemote(
        config: BackendConfig,
        code: String
    ): ApiResult<AuthSessionResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.authApi(env).verifyEmail(
                VerifyEmailRequestDto(code = code.trim())
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from verify-email endpoint")
        }
    }

    suspend fun logoutRemote(config: BackendConfig): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.authApi(env).logout()
            if (!resp.isSuccessful) {
                throw retrofit2.HttpException(resp)
            }
        }
    }

    suspend fun fetchCurrentProfile(config: BackendConfig): ApiResult<UserProfileDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.authApi(env).me()
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from auth/me endpoint")
        }
    }

    suspend fun fetchFeed(
        config: BackendConfig,
        tab: String = "for_you",
        cursor: String? = null,
        limit: Int = 10,
        sid: String? = null
    ): ApiResult<FeedPageResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = when (tab) {
                "following" -> networkModule.feedApi(env).getFollowingFeed(cursor = cursor, limit = limit)
                else -> networkModule.feedApi(env).getForYouFeed(cursor = cursor, limit = limit, sid = sid)
            }
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from feed endpoint")
        }
    }

    suspend fun fetchVideoByIdRemote(
        config: BackendConfig,
        postId: String
    ): ApiResult<Map<String, Any>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).getPostById(postId)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from post endpoint")
        }
    }

    suspend fun deleteVideoRemote(
        config: BackendConfig,
        postId: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.postsApi(env).deletePost(postId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun fetchUserProfileRemote(
        config: BackendConfig,
        username: String
    ): ApiResult<UserProfileDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.userApi(env).getProfile(username)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from user profile endpoint")
        }
    }

    suspend fun fetchCreatorAnalyticsRemote(
        config: BackendConfig
    ): ApiResult<WalletSummaryDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.walletApi(env).getWalletSummary()
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from earnings summary endpoint")
        }
    }

    suspend fun updateProfileRemote(
        config: BackendConfig,
        caption: String? = null,
        visibility: String? = null
    ): ApiResult<UserProfileDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.userApi(env).updateProfile(
                UpdateProfileRequestDto(
                    caption = caption?.trim(),
                    visibility = visibility?.trim()
                )
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from update profile endpoint")
        }
    }

    suspend fun createDraft(
        config: BackendConfig,
        caption: String? = null,
        visibility: String? = null
    ): ApiResult<DraftDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).createDraft(
                CreateDraftRequestDto(
                    caption = caption?.trim(),
                    visibility = visibility?.trim()
                )
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from create draft endpoint")
        }
    }

    suspend fun updatePrivacyRemote(
        config: BackendConfig,
        muted: Boolean? = null,
        pinned: Boolean? = null,
        archived: Boolean? = null
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.userApi(env).updatePrivacySettings(
                UpdatePrivacyRequestDto(
                    muted = muted,
                    pinned = pinned,
                    archived = archived
                )
            )
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun toggleFollowRemote(config: BackendConfig, userId: String): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.followsApi(env).followUser(userId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun setBlockedRemote(config: BackendConfig, userId: String, blocked: Boolean): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val api = networkModule.inboxApi(env)
            val resp = if (blocked) api.blockUser(userId) else api.unblockUser(userId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun fetchCommentsRemote(config: BackendConfig, postId: String): ApiResult<CommentsPageResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).getComments(postId)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from comments endpoint")
        }
    }

    suspend fun createCommentRemote(
        config: BackendConfig,
        postId: String,
        content: String,
        parentId: String? = null
    ): ApiResult<CommentDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).createComment(
                postId = postId,
                request = CreateCommentRequestDto(content = content.trim(), parentId = parentId)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from create comment endpoint")
        }
    }

    suspend fun editCommentRemote(
        config: BackendConfig,
        postId: String,
        commentId: String,
        content: String
    ): ApiResult<CommentDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).editComment(
                postId = postId,
                commentId = commentId,
                request = EditCommentRequestDto(content = content.trim())
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from edit comment endpoint")
        }
    }

    suspend fun deleteCommentRemote(
        config: BackendConfig,
        postId: String,
        commentId: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.postsApi(env).deleteComment(postId, commentId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun createReplyRemote(
        config: BackendConfig,
        postId: String,
        commentId: String,
        content: String
    ): ApiResult<CommentDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).createReply(
                postId = postId,
                commentId = commentId,
                request = CreateCommentRequestDto(content = content.trim())
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from create reply endpoint")
        }
    }

    suspend fun fetchLiveSessions(
        config: BackendConfig,
        status: String? = null,
        limit: Int = 100,
        offset: Int = 0,
        q: String? = null,
        category: String? = null,
        following: Boolean? = null,
        scheduled: Boolean? = null
    ): ApiResult<Map<String, Any>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).listLiveSessions(
                status = status,
                limit = limit,
                offset = offset,
                q = q,
                category = category,
                following = following,
                scheduled = scheduled
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from live sessions endpoint")
        }
    }

    suspend fun startBackendLiveSession(
        config: BackendConfig,
        title: String,
        description: String? = null,
        visibility: String? = null,
        category: String? = null,
        scheduledAt: String? = null
    ): ApiResult<StartLiveSessionResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).createLiveSession(
                CreateLiveSessionRequestDto(
                    title = title,
                    description = description,
                    visibility = visibility,
                    category = category,
                    scheduledAt = scheduledAt
                )
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from create live session endpoint")
        }
    }

    suspend fun markLivePublishReady(
        config: BackendConfig,
        sessionId: String,
        idempotencyKey: String? = null
    ): ApiResult<StartLiveSessionResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).startLiveSession(
                sessionId = sessionId,
                request = StartLiveRequestDto(idempotencyKey = idempotencyKey)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from start live session endpoint")
        }
    }

    suspend fun joinLiveAsViewer(
        config: BackendConfig,
        sessionId: String,
        mode: String? = null
    ): ApiResult<JoinLiveResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).joinAsViewer(
                sessionId = sessionId,
                request = JoinLiveSessionRequestDto(mode = mode)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from join live viewer endpoint")
        }
    }

    suspend fun stopBackendLiveSession(
        config: BackendConfig,
        sessionId: String,
        reason: String? = null
    ): ApiResult<Map<String, Any>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).stopLiveSession(
                sessionId = sessionId,
                request = StopLiveRequestDto(reason = reason)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from stop live session endpoint")
        }
    }

    suspend fun fetchStageParticipants(
        config: BackendConfig,
        sessionId: String
    ): ApiResult<ParticipantListResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).listParticipants(sessionId)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from stage participants endpoint")
        }
    }

    suspend fun inviteStageGuest(
        config: BackendConfig,
        sessionId: String,
        targetUserId: String,
        role: String? = null
    ): ApiResult<Map<String, Any>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).addParticipant(
                sessionId = sessionId,
                request = AddParticipantRequestDto(userId = targetUserId, role = role)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from invite stage guest endpoint")
        }
    }

    suspend fun acceptStageInvite(
        config: BackendConfig,
        sessionId: String,
        accept: Boolean
    ): ApiResult<StageInviteAcceptResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).respondParticipation(
                sessionId = sessionId,
                request = RespondParticipationRequestDto(accept = accept)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from accept stage invite endpoint")
        }
    }

    suspend fun leaveStage(
        config: BackendConfig,
        sessionId: String,
        viewerSessionId: String? = null
    ): ApiResult<Map<String, Any>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).leaveAsViewer(
                sessionId = sessionId,
                request = LeaveLiveSessionRequestDto(viewerSessionId = viewerSessionId)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from leave stage endpoint")
        }
    }

    suspend fun removeStageGuest(
        config: BackendConfig,
        sessionId: String,
        participantId: String
    ): ApiResult<Map<String, Any>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.liveApi(env).removeParticipant(
                sessionId = sessionId,
                participantId = participantId
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from remove stage guest endpoint")
        }
    }

    suspend fun requestPresignedUpload(
        config: BackendConfig,
        media: InspectedMediaFile,
        postId: String,
        displayOrder: Int = 0
    ): ApiResult<MediaUploadInitResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).initMediaUpload(
                postId = postId,
                request = UploadMediaRequestDto(
                    fileName = media.fileName,
                    mimeType = media.mimeType,
                    size = media.sizeBytes.toInt(),
                    mediaType = if (media.mimeType.startsWith("video/")) "video" else "image",
                    displayOrder = displayOrder
                )
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from media upload init endpoint")
        }
    }

    /**
     * Streams video directly to the presigned S3/MinIO URL using plainHttpClient
     * (never sends NestJS Bearer Authorization to object storage).
     */
    suspend fun uploadStreamToPresignedUrl(
        context: Context,
        media: InspectedMediaFile,
        presign: MediaUploadInitResponseDto,
        onProgress: (Float) -> Unit
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        if (presign.uploadUrl.isBlank()) {
            return@withContext ApiResult.HttpError(500, "Backend returned an empty presigned upload URL.")
        }
        try {
            val body = StreamingUriRequestBody(
                context = context,
                uri = media.uri,
                contentType = StreamingUriRequestBody.mediaTypeFor(media.mimeType),
                knownLengthBytes = media.sizeBytes,
                onProgress = onProgress
            )
            val reqBuilder = Request.Builder()
                .url(presign.uploadUrl)
                .put(body)
            presign.headers?.forEach { (k, v) ->
                if (!k.equals("Authorization", ignoreCase = true)) {
                    reqBuilder.header(k, v)
                }
            }
            httpClient.newCall(reqBuilder.build()).execute().use { resp ->
                if (!resp.isSuccessful) {
                    ApiResult.HttpError(resp.code, "Storage upload failed (HTTP ${resp.code})")
                } else {
                    onProgress(1f)
                    ApiResult.Success(Unit)
                }
            }
        } catch (e: Exception) {
            ApiResult.NetworkError(e, e.message ?: "Storage upload interrupted")
        }
    }

    suspend fun finalizePresignedUpload(
        config: BackendConfig,
        postId: String
    ): ApiResult<DraftDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).publishPost(postId)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from publish post endpoint")
        }
    }

    suspend fun getVideoTranscodeStatus(
        config: BackendConfig,
        postId: String
    ): ApiResult<MediaStatusResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).getMediaStatus(postId)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from media status endpoint")
        }
    }

    suspend fun postVideoLike(
        config: BackendConfig,
        postId: String
    ): ApiResult<PostLikeResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).toggleLike(postId)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from post like endpoint")
        }
    }

    suspend fun postVideoSave(
        config: BackendConfig,
        postId: String
    ): ApiResult<PostSaveResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).toggleSave(postId)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from post save endpoint")
        }
    }

    suspend fun postVideoShare(
        config: BackendConfig,
        postId: String
    ): ApiResult<PostShareResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).toggleShare(postId)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from post share endpoint")
        }
    }

    suspend fun postVideoView(
        config: BackendConfig,
        postId: String,
        watchDurationSeconds: Int? = null,
        completionPercentage: Int? = null
    ): ApiResult<RecordViewResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).recordView(
                postId = postId,
                request = RecordViewRequestDto(
                    watchDurationSeconds = watchDurationSeconds,
                    completionPercentage = completionPercentage
                )
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from record view endpoint")
        }
    }

    suspend fun postVideoReport(
        config: BackendConfig,
        postId: String,
        reason: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.postsApi(env).reportPost(
                postId = postId,
                request = CreateReportRequestDto(reason = reason.trim())
            )
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun fetchConversations(config: BackendConfig): ApiResult<ConversationsPageResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.inboxApi(env).getConversations()
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from conversations endpoint")
        }
    }

    suspend fun fetchMessages(config: BackendConfig, conversationId: String): ApiResult<MessagesPageResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.inboxApi(env).getMessages(conversationId)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from messages endpoint")
        }
    }

    suspend fun sendDirectMessageRemote(
        config: BackendConfig,
        conversationId: String,
        text: String,
        recipientUserId: String? = null
    ): ApiResult<ChatMessageDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.inboxApi(env).sendMessage(
                conversationId = conversationId,
                request = SendMessageRequestDto(
                    clientMessageId = java.util.UUID.randomUUID().toString(),
                    type = "text",
                    content = text.trim()
                )
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from send message endpoint")
        }
    }

    suspend fun markConversationReadRemote(config: BackendConfig, conversationId: String): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.inboxApi(env).markConversationRead(conversationId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun fetchNotifications(config: BackendConfig): ApiResult<NotificationsListResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.notificationsApi(env).getNotifications()
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from notifications endpoint")
        }
    }

    suspend fun markNotificationReadRemote(config: BackendConfig, notificationId: String): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.notificationsApi(env).markNotificationRead(notificationId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun markAllNotificationsReadRemote(config: BackendConfig): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.notificationsApi(env).markAllNotificationsRead()
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun fetchWalletSummary(config: BackendConfig): ApiResult<WalletSummaryDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.walletApi(env).getWalletSummary()
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from wallet summary endpoint")
        }
    }

    suspend fun fetchWalletTransactions(config: BackendConfig): ApiResult<WalletTransactionsResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.walletApi(env).getTransactions()
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from wallet transactions endpoint")
        }
    }

    suspend fun fetchSentGiftHistoryRemote(config: BackendConfig, page: Int = 1, limit: Int = 20): ApiResult<GiftHistoryResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.giftsApi(env).getSentGiftHistory(page = page, limit = limit)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from sent gift history endpoint")
        }
    }

    suspend fun fetchReceivedGiftHistoryRemote(config: BackendConfig, page: Int = 1, limit: Int = 20): ApiResult<GiftHistoryResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.giftsApi(env).getReceivedGiftHistory(page = page, limit = limit)
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from received gift history endpoint")
        }
    }

    suspend fun fetchEarningsSummaryRemote(config: BackendConfig): ApiResult<EarningsSummaryDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.earningsApi(env).getEarningsSummary()
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from earnings summary endpoint")
        }
    }

    suspend fun sendGiftRemote(
        config: BackendConfig,
        postId: String,
        giftId: String,
        idempotencyKey: String? = null
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.postsApi(env).sendGift(
                postId = postId,
                body = mapOf("giftId" to giftId, "idempotencyKey" to (idempotencyKey ?: ""))
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
        }
    }

    suspend fun initiatePaymentRemote(
        config: BackendConfig,
        packageId: String,
        provider: String,
        idempotencyKey: String
    ): ApiResult<CreatePurchaseResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.walletApi(env).createPurchase(
                CreatePurchaseRequestDto(
                    packageId = packageId,
                    provider = provider,
                    idempotencyKey = idempotencyKey
                )
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from create purchase endpoint")
        }
    }

    suspend fun verifyPaymentRemote(
        config: BackendConfig,
        orderId: String,
        provider: String,
        data: Map<String, String>? = null
    ): ApiResult<Map<String, Any>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val response = networkModule.walletApi(env).verifyPayment(
                orderId = orderId,
                request = PaymentVerifyRequestDto(provider = provider, data = data)
            )
            if (!response.isSuccessful) {
                throw retrofit2.HttpException(response)
            }
            response.body()?.data
                ?: throw IllegalStateException("Empty response body from verify payment endpoint")
        }
    }

    suspend fun submitReport(
        config: BackendConfig,
        postId: String,
        reason: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.postsApi(env).reportPost(
                postId = postId,
                request = CreateReportRequestDto(reason = reason.trim())
            )
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

}
