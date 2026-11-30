package com.example.data.remote

import com.example.data.model.UserPreferencesState

data class BackendConfig(
    val host: String = "10.0.2.2",
    val useTls: Boolean = false,
    val apiPort: Int = 3001,
    val wsPort: Int = 3001,
    val webrtcPort: Int = 8889,
    val hlsPort: Int = 8888,
    val rtspPort: Int = 8554,
    val rtmpPort: Int = 1935,
    val mediamtxApiPort: Int = 9997,
    val minioPort: Int = 9000
) {
    private val httpScheme: String get() = if (useTls) "https" else "http"
    private val wsScheme: String get() = if (useTls) "wss" else "ws"

    fun apiBaseUrl(): String =
        if ((useTls && apiPort == 443) || (!useTls && apiPort == 80)) "$httpScheme://$host" else "$httpScheme://$host:$apiPort"

    fun socketBaseUrl(): String =
        if ((useTls && wsPort == 443) || (!useTls && wsPort == 80)) "$httpScheme://$host" else "$httpScheme://$host:$wsPort"

    fun wsUrl(): String = "$wsScheme://$host:$wsPort"

    fun webrtcBaseUrl(): String =
        if ((useTls && webrtcPort == 443) || (!useTls && webrtcPort == 80)) "$httpScheme://$host" else "$httpScheme://$host:$webrtcPort"

    fun hlsBaseUrl(): String =
        if ((useTls && hlsPort == 443) || (!useTls && hlsPort == 80)) "$httpScheme://$host" else "$httpScheme://$host:$hlsPort"

    fun whipUrl(streamKey: String): String = "${webrtcBaseUrl()}/$streamKey/whip"
    fun whepUrl(streamKey: String): String = "${webrtcBaseUrl()}/$streamKey/whep"
    fun hlsUrl(streamKey: String): String = "${hlsBaseUrl()}/$streamKey/index.m3u8"
    fun rtspUrl(streamKey: String): String = "rtsp://$host:$rtspPort/$streamKey"
    fun rtmpUrl(streamKey: String): String = "rtmp://$host:$rtmpPort/$streamKey"
    fun mediamtxApiUrl(): String = "$httpScheme://$host:$mediamtxApiPort"
    fun minioUrl(): String = "$httpScheme://$host:$minioPort"

    fun toEnvironment(): TikNpEnvironment = TikNpEnvironment.fromBackendConfig(this)

    companion object {
        fun fromPreferences(prefs: UserPreferencesState): BackendConfig = BackendConfig(
            host = prefs.backendHost,
            useTls = prefs.backendUseTls,
            apiPort = prefs.apiPort,
            wsPort = prefs.wsPort,
            webrtcPort = prefs.webrtcPort,
            hlsPort = prefs.hlsPort,
            rtspPort = prefs.rtspPort,
            rtmpPort = prefs.rtmpPort,
            mediamtxApiPort = prefs.mediamtxApiPort,
            minioPort = prefs.minioPort
        )
    }
}

data class PortHealthStatus(
    val id: String,
    val serviceName: String,
    val port: Int,
    val protocol: String,
    val endpointUrl: String,
    val isReachable: Boolean,
    val latencyMs: Long? = null,
    val detail: String,
    val checkedAtEpoch: Long = System.currentTimeMillis()
)

enum class ShortUploadStage(val label: String) {
    IDLE("Ready"),
    VALIDATING("Validating video file & metadata"),
    REQUESTING_AUTH("Requesting presigned S3 upload URL"),
    UPLOADING("Uploading video stream to S3 storage"),
    FINALIZING("Finalizing post metadata with NestJS"),
    TRANSCODING("Transcoding & indexing HLS playback"),
    SYNCED("Published to TikNP Feed"),
    FAILED("Upload failed — retry or save local draft")
}

data class ShortUploadProgress(
    val stage: ShortUploadStage = ShortUploadStage.IDLE,
    val progress: Float = 0f,
    val detail: String = "",
    val remoteVideoId: String? = null,
    val errorMessage: String? = null
)

enum class WebRtcConnectionState(val label: String) {
    IDLE("Idle"),
    SIGNALING("WHIP/WHEP SDP Signaling"),
    ICE_CHECKING("Connecting ICE / DTLS"),
    CONNECTED("WebRTC Live Connected"),
    HLS_FALLBACK("HLS Fallback Playback"),
    LOCAL_FALLBACK("Preview Mode (MediaMTX unreachable)"),
    ERROR("WebRTC Connection Failed"),
    DISCONNECTED("Disconnected")
}

sealed interface LiveRealtimeEvent {
    data class ConnectionChanged(val connected: Boolean, val detail: String) : LiveRealtimeEvent
    data class ChatReceived(
        val sessionId: String,
        val senderName: String,
        val message: String,
        val isGift: Boolean = false,
        val giftEmoji: String? = null
    ) : LiveRealtimeEvent
    data class ViewerCountUpdated(val sessionId: String, val viewerCount: Int) : LiveRealtimeEvent
    data class DirectMessageReceived(
        val conversationId: String,
        val senderName: String,
        val text: String,
        val messageId: String = ""
    ) : LiveRealtimeEvent
    data class NotificationReceived(
        val id: String,
        val category: String,
        val actorId: String,
        val actorName: String,
        val actorUsername: String,
        val message: String,
        val previewText: String? = null,
        val targetPostId: String? = null,
        val targetLiveSessionId: String? = null
    ) : LiveRealtimeEvent
    data class LiveSessionEnded(val sessionId: String, val reason: String = "Host ended LIVE broadcast") : LiveRealtimeEvent
    data class StageParticipantsUpdated(
        val sessionId: String,
        val participants: List<com.example.data.model.LiveStageParticipant>
    ) : LiveRealtimeEvent
    data class StageInviteReceived(
        val sessionId: String,
        val hostUsername: String,
        val seatIndex: Int
    ) : LiveRealtimeEvent
}
