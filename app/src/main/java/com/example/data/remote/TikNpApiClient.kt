package com.example.data.remote

import android.content.Context
import android.net.Uri
import com.example.data.remote.network.ApiResult
import com.example.data.remote.network.AuthLoginRequestDto
import com.example.data.remote.network.AuthRegisterRequestDto
import com.example.data.remote.network.AuthSessionResponseDto
import com.example.data.remote.network.CommentDto
import com.example.data.remote.network.CreateCommentRequestDto
import com.example.data.remote.network.FeedPageResponseDto
import com.example.data.remote.network.InspectedMediaFile
import com.example.data.remote.network.JoinLiveResponseDto
import com.example.data.remote.network.LiveParticipantDto
import com.example.data.remote.network.LiveSessionDto
import com.example.data.remote.network.PublishReadyRequestDto
import com.example.data.remote.network.ReportRequestDto
import com.example.data.remote.network.StageInviteAcceptResponseDto
import com.example.data.remote.network.StageInviteRequestDto
import com.example.data.remote.network.StartLiveRequestDto
import com.example.data.remote.network.StartLiveSessionResponseDto
import com.example.data.remote.network.StreamingUriRequestBody
import com.example.data.remote.network.TikNpNetworkModule
import com.example.data.remote.network.UpdatePrivacyRequestDto
import com.example.data.remote.network.UpdateProfileRequestDto
import com.example.data.remote.network.UserProfileDto
import com.example.data.remote.network.VideoFinalizeRequestDto
import com.example.data.remote.network.VideoPresignRequestDto
import com.example.data.remote.network.VideoPresignResponseDto
import com.example.data.remote.network.VideoTranscodeStatusDto
import com.example.data.remote.network.VideoUploadFinalizeResponseDto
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
        displayName: String?
    ): ApiResult<AuthSessionResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val api = networkModule.authApi(env)
            if (isSignUp) {
                val safeName = displayName?.trim().orEmpty().ifBlank { email.substringBefore("@") }
                api.register(
                    AuthRegisterRequestDto(
                        email = email.trim(),
                        password = password,
                        displayName = safeName,
                        username = safeName.lowercase().replace(" ", "_")
                    )
                )
            } else {
                api.login(
                    AuthLoginRequestDto(
                        email = email.trim(),
                        password = password
                    )
                )
            }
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
        safeApiCall(json) { networkModule.authApi(env).me() }
    }

    suspend fun fetchFeed(
        config: BackendConfig,
        tab: String = "for_you",
        cursor: String? = null
    ): ApiResult<FeedPageResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) { networkModule.feedApi(env).getFeed(tab = tab, cursor = cursor) }
    }

    suspend fun updateProfileRemote(
        config: BackendConfig,
        displayName: String,
        username: String,
        bio: String,
        location: String
    ): ApiResult<UserProfileDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            networkModule.userApi(env).updateProfile(
                UpdateProfileRequestDto(
                    displayName = displayName.trim(),
                    username = username.trim().lowercase().replace(" ", "_"),
                    bio = bio.trim(),
                    location = location.trim()
                )
            )
        }
    }

    suspend fun updatePrivacyRemote(
        config: BackendConfig,
        privateAccount: Boolean? = null,
        allowComments: Boolean? = null,
        allowDuets: Boolean? = null,
        showActivityStatus: Boolean? = null
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.userApi(env).updatePrivacy(
                UpdatePrivacyRequestDto(
                    privateAccount = privateAccount,
                    allowComments = allowComments,
                    allowDuets = allowDuets,
                    showActivityStatus = showActivityStatus
                )
            )
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun toggleFollowRemote(config: BackendConfig, userId: String): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.userApi(env).toggleFollow(userId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun setBlockedRemote(config: BackendConfig, userId: String, blocked: Boolean): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val api = networkModule.userApi(env)
            val resp = if (blocked) api.blockUser(userId) else api.unblockUser(userId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun fetchCommentsRemote(config: BackendConfig, videoId: String): ApiResult<List<CommentDto>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) { networkModule.engagementApi(env).getComments(videoId) }
    }

    suspend fun createCommentRemote(
        config: BackendConfig,
        videoId: String,
        text: String,
        parentCommentId: String? = null
    ): ApiResult<CommentDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            networkModule.engagementApi(env).createComment(
                videoId = videoId,
                request = CreateCommentRequestDto(text = text.trim(), parentCommentId = parentCommentId)
            )
        }
    }

    suspend fun fetchLiveSessions(config: BackendConfig): ApiResult<List<LiveSessionDto>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) { networkModule.liveApi(env).listLiveSessions() }
    }

    suspend fun startBackendLiveSession(
        config: BackendConfig,
        title: String,
        category: String,
        giftGoalTarget: Int
    ): ApiResult<StartLiveSessionResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            networkModule.liveApi(env).startLive(
                StartLiveRequestDto(
                    title = title,
                    category = category,
                    giftGoalTarget = giftGoalTarget,
                    maxParticipants = MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS
                )
            )
        }
    }

    suspend fun markLivePublishReady(
        config: BackendConfig,
        sessionId: String,
        streamKey: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.liveApi(env).markPublishReady(
                sessionId = sessionId,
                request = PublishReadyRequestDto(streamKey = streamKey)
            )
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun joinLiveAsViewer(
        config: BackendConfig,
        sessionId: String
    ): ApiResult<JoinLiveResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) { networkModule.liveApi(env).joinAsViewer(sessionId) }
    }

    suspend fun stopBackendLiveSession(
        config: BackendConfig,
        sessionId: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.liveApi(env).stopLive(sessionId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun fetchStageParticipants(
        config: BackendConfig,
        sessionId: String
    ): ApiResult<List<LiveParticipantDto>> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) { networkModule.liveApi(env).getStageParticipants(sessionId) }
    }

    suspend fun inviteStageGuest(
        config: BackendConfig,
        sessionId: String,
        targetUserId: String,
        seatIndex: Int? = null
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.liveApi(env).inviteToStage(
                sessionId = sessionId,
                request = StageInviteRequestDto(targetUserId = targetUserId, seatIndex = seatIndex)
            )
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun acceptStageInvite(
        config: BackendConfig,
        sessionId: String
    ): ApiResult<StageInviteAcceptResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) { networkModule.liveApi(env).acceptStageInvite(sessionId) }
    }

    suspend fun leaveStage(
        config: BackendConfig,
        sessionId: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.liveApi(env).leaveStage(sessionId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun removeStageGuest(
        config: BackendConfig,
        sessionId: String,
        userId: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.liveApi(env).removeFromStage(sessionId, userId)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun requestPresignedUpload(
        config: BackendConfig,
        media: InspectedMediaFile
    ): ApiResult<VideoPresignResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            networkModule.uploadApi(env).requestPresignedUpload(
                VideoPresignRequestDto(
                    fileName = media.fileName,
                    contentType = media.mimeType,
                    fileSizeBytes = media.sizeBytes
                )
            )
        }
    }

    /**
     * Streams video directly to the presigned S3/MinIO URL using plainHttpClient
     * (never sends NestJS Bearer Authorization to object storage).
     */
    suspend fun uploadStreamToPresignedUrl(
        context: Context,
        media: InspectedMediaFile,
        presign: VideoPresignResponseDto,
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
            presign.requiredHeaders.forEach { (k, v) ->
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
        request: VideoFinalizeRequestDto
    ): ApiResult<VideoUploadFinalizeResponseDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            networkModule.uploadApi(env).finalizeUpload(request)
        }
    }

    suspend fun getVideoTranscodeStatus(
        config: BackendConfig,
        postId: String
    ): ApiResult<VideoTranscodeStatusDto> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            networkModule.uploadApi(env).getTranscodeStatus(postId)
        }
    }

    suspend fun postVideoInteraction(
        config: BackendConfig,
        videoId: String,
        action: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.engagementApi(env).postVideoAction(videoId, action)
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

    suspend fun initiatePayment(
        config: BackendConfig,
        token: String,
        providerPath: String,
        packageId: String,
        amountNpr: Int
    ): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = buildJsonObject {
                put("packageId", packageId)
                put("amountNpr", amountNpr)
            }.toString()
            val req = Request.Builder()
                .url("${config.apiBaseUrl()}/api/v1/payments/$providerPath/initiate")
                .apply { if (token.isNotBlank()) header("Authorization", "Bearer $token") }
                .post(payload.toRequestBody(jsonMediaType))
                .build()
            httpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) error("HTTP ${resp.code}")
                val raw = resp.body?.string().orEmpty()
                val obj = json.parseToJsonElement(raw).jsonObject
                obj["paymentUrl"]?.jsonPrimitive?.content ?: obj["transactionId"]?.jsonPrimitive?.content ?: "verified"
            }
        }
    }

    suspend fun submitReport(
        config: BackendConfig,
        targetLabel: String,
        reason: String
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val env = config.toEnvironment()
        networkModule.updateEnvironment(env)
        safeApiCall(json) {
            val resp = networkModule.moderationApi(env).submitReport(
                ReportRequestDto(target = targetLabel, reason = reason)
            )
            if (!resp.isSuccessful) throw retrofit2.HttpException(resp)
        }
    }

}
