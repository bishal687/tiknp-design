package com.example.data.remote

import com.example.data.local.TokenStorage
import com.example.data.model.LiveStageParticipant
import io.socket.client.IO
import io.socket.client.Socket
import io.socket.engineio.client.transports.Polling
import io.socket.engineio.client.transports.WebSocket
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONArray
import org.json.JSONObject

enum class SocketConnectionState(val label: String) {
    DISCONNECTED("Disconnected"),
    CONNECTING("Connecting"),
    CONNECTED("Connected"),
    RECONNECTING("Reconnecting"),
    AUTH_ERROR("Auth Error")
}

/**
 * Socket.IO client manager targeting the shared NestJS Socket.IO gateway (port 3001 in dev).
 * Passes JWT via Socket.IO `auth` handshake map instead of URL query parameters.
 */
class TikNpSocketManager(
    private val tokenStorage: TokenStorage
) {
    /**
     * TODO(BLOCKED): Verify exact NestJS @WebSocketGateway() event names & payload keys against
     * backend gateway source before enabling Stage 4/5 production live/chat/DM handlers.
     */
    object SocketContractEvents {
        const val JOIN_LIVE = "join_live"
        const val LEAVE_LIVE = "leave_live"
        const val LIVE_CHAT = "live_chat"
        const val LIVE_GIFT = "live_gift"
        const val VIEWER_COUNT = "viewer_count"
        const val LIVE_ENDED = "live_ended"
        const val STAGE_PARTICIPANTS = "stage_participants"
        const val STAGE_INVITE = "stage_invite"
        const val STAGE_MUTE_UPDATED = "stage_mute_updated"
        const val DIRECT_MESSAGE = "direct_message"
        const val NOTIFICATION_RECEIVED = "notification"
    }

    private var socket: Socket? = null
    private var connectedBaseUrl: String? = null
    private var connectedToken: String? = null
    private var activeLiveSessionId: String? = null

    private val _connectionState = MutableStateFlow(SocketConnectionState.DISCONNECTED)
    val connectionState: StateFlow<SocketConnectionState> = _connectionState.asStateFlow()

    private val _isConnected = MutableStateFlow(false)
    val isConnected: StateFlow<Boolean> = _isConnected.asStateFlow()

    private val _events = MutableSharedFlow<LiveRealtimeEvent>(extraBufferCapacity = 64)
    val events: SharedFlow<LiveRealtimeEvent> = _events.asSharedFlow()

    @Synchronized
    fun connect(
        environment: TikNpEnvironment,
        authTokenOverride: String? = null,
        sessionId: String? = null
    ) {
        val token = authTokenOverride?.takeIf { it.isNotBlank() } ?: tokenStorage.currentAccessToken()
        val baseUrl = environment.socketUrl.trimEnd('/')
        if (sessionId != null) {
            activeLiveSessionId = sessionId
        }

        val currentSocket = socket
        if (currentSocket != null &&
            connectedBaseUrl == baseUrl &&
            connectedToken == token &&
            (currentSocket.connected() || _connectionState.value == SocketConnectionState.CONNECTING)
        ) {
            if (sessionId != null && currentSocket.connected()) {
                joinLiveRoom(sessionId)
            }
            return
        }

        disconnect()
        connectedBaseUrl = baseUrl
        connectedToken = token
        _connectionState.value = SocketConnectionState.CONNECTING

        val options = IO.Options().apply {
            forceNew = true
            reconnection = true
            reconnectionAttempts = Int.MAX_VALUE
            reconnectionDelay = 1_000L
            reconnectionDelayMax = 15_000L
            timeout = 10_000L
            transports = arrayOf(WebSocket.NAME, Polling.NAME)
            if (token.isNotBlank()) {
                auth = mapOf("token" to token)
            }
        }

        val newSocket = runCatching { IO.socket(baseUrl, options) }.getOrElse { err ->
            _connectionState.value = SocketConnectionState.DISCONNECTED
            _isConnected.value = false
            _events.tryEmit(LiveRealtimeEvent.ConnectionChanged(false, err.message ?: "Invalid Socket.IO URI"))
            return
        }

        registerLifecycleListeners(newSocket, baseUrl)
        registerDomainListeners(newSocket)
        socket = newSocket
        newSocket.connect()
    }

    fun joinLiveRoom(sessionId: String) {
        activeLiveSessionId = sessionId
        val payload = JSONObject().apply {
            put("sessionId", sessionId)
        }
        socket?.emit(SocketContractEvents.JOIN_LIVE, payload)
    }

    fun leaveLiveRoom(sessionId: String) {
        if (activeLiveSessionId == sessionId) {
            activeLiveSessionId = null
        }
        val payload = JSONObject().apply {
            put("sessionId", sessionId)
        }
        socket?.emit(SocketContractEvents.LEAVE_LIVE, payload)
    }

    fun sendStageMuteState(sessionId: String, micMuted: Boolean, cameraOff: Boolean = false) {
        val payload = JSONObject().apply {
            put("sessionId", sessionId)
            put("micMuted", micMuted)
            put("cameraOff", cameraOff)
        }
        socket?.emit(SocketContractEvents.STAGE_MUTE_UPDATED, payload)
    }

    fun sendLiveChat(sessionId: String, senderName: String, message: String) {
        val payload = JSONObject().apply {
            put("sessionId", sessionId)
            put("senderName", senderName)
            put("message", message)
        }
        socket?.emit(SocketContractEvents.LIVE_CHAT, payload)
    }

    fun sendLiveGift(sessionId: String, senderName: String, giftName: String, giftEmoji: String, coins: Int) {
        val payload = JSONObject().apply {
            put("sessionId", sessionId)
            put("senderName", senderName)
            put("giftName", giftName)
            put("giftEmoji", giftEmoji)
            put("coins", coins)
        }
        socket?.emit(SocketContractEvents.LIVE_GIFT, payload)
    }

    fun sendDirectMessage(conversationId: String, senderName: String, text: String) {
        val payload = JSONObject().apply {
            put("conversationId", conversationId)
            put("senderName", senderName)
            put("text", text)
        }
        socket?.emit(SocketContractEvents.DIRECT_MESSAGE, payload)
    }

    @Synchronized
    fun disconnect() {
        activeLiveSessionId = null
        connectedBaseUrl = null
        connectedToken = null
        socket?.let { s ->
            s.off()
            s.disconnect()
            s.close()
        }
        socket = null
        _isConnected.value = false
        _connectionState.value = SocketConnectionState.DISCONNECTED
    }

    private fun registerLifecycleListeners(target: Socket, baseUrl: String) {
        target.on(Socket.EVENT_CONNECT) {
            _isConnected.value = true
            _connectionState.value = SocketConnectionState.CONNECTED
            _events.tryEmit(LiveRealtimeEvent.ConnectionChanged(true, "Socket.IO connected ($baseUrl)"))
            activeLiveSessionId?.let { joinLiveRoom(it) }
        }
        target.on(Socket.EVENT_DISCONNECT) { args ->
            _isConnected.value = false
            val reason = args.firstOrNull()?.toString() ?: "Disconnected"
            _connectionState.value = SocketConnectionState.DISCONNECTED
            _events.tryEmit(LiveRealtimeEvent.ConnectionChanged(false, reason))
        }
        target.on("reconnect_attempt") {
            _isConnected.value = false
            _connectionState.value = SocketConnectionState.RECONNECTING
        }
        target.on(Socket.EVENT_CONNECT_ERROR) { args ->
            _isConnected.value = false
            val detail = args.firstOrNull()?.toString() ?: "Socket.IO connection error"
            val isAuthError = detail.contains("unauthorized", ignoreCase = true) ||
                detail.contains("401") ||
                detail.contains("jwt", ignoreCase = true)
            _connectionState.value = if (isAuthError) {
                SocketConnectionState.AUTH_ERROR
            } else {
                SocketConnectionState.RECONNECTING
            }
            _events.tryEmit(LiveRealtimeEvent.ConnectionChanged(false, detail.take(80)))
        }
    }

    private fun registerDomainListeners(target: Socket) {
        target.on(SocketContractEvents.LIVE_CHAT) { args ->
            val obj = (args.firstOrNull() as? JSONObject) ?: return@on
            val sessionId = obj.optString("sessionId")
            val sender = obj.optString("senderName", "viewer")
            val message = obj.optString("message")
            if (sessionId.isNotBlank() && message.isNotBlank()) {
                _events.tryEmit(
                    LiveRealtimeEvent.ChatReceived(
                        sessionId = sessionId,
                        senderName = sender,
                        message = message,
                        isGift = obj.optBoolean("isGift", false),
                        giftEmoji = obj.optString("giftEmoji").takeIf { it.isNotBlank() }
                    )
                )
            }
        }
        target.on(SocketContractEvents.LIVE_GIFT) { args ->
            val obj = (args.firstOrNull() as? JSONObject) ?: return@on
            val sessionId = obj.optString("sessionId")
            val sender = obj.optString("senderName", "viewer")
            val giftName = obj.optString("giftName")
            val message = obj.optString("message").ifBlank {
                if (giftName.isNotBlank()) "sent $giftName" else ""
            }
            if (sessionId.isNotBlank() && message.isNotBlank()) {
                _events.tryEmit(
                    LiveRealtimeEvent.ChatReceived(
                        sessionId = sessionId,
                        senderName = sender,
                        message = message,
                        isGift = true,
                        giftEmoji = obj.optString("giftEmoji").takeIf { it.isNotBlank() }
                    )
                )
            }
        }
        target.on(SocketContractEvents.VIEWER_COUNT) { args ->
            val obj = (args.firstOrNull() as? JSONObject) ?: return@on
            val sessionId = obj.optString("sessionId")
            if (sessionId.isNotBlank() && obj.has("viewerCount")) {
                _events.tryEmit(LiveRealtimeEvent.ViewerCountUpdated(sessionId, obj.optInt("viewerCount")))
            }
        }
        target.on(SocketContractEvents.LIVE_ENDED) { args ->
            val obj = (args.firstOrNull() as? JSONObject) ?: return@on
            val sessionId = obj.optString("sessionId")
            val reason = obj.optString("reason", "Host ended LIVE broadcast")
            if (sessionId.isNotBlank()) {
                if (activeLiveSessionId == sessionId) {
                    activeLiveSessionId = null
                }
                _events.tryEmit(LiveRealtimeEvent.LiveSessionEnded(sessionId, reason))
            }
        }
        target.on(SocketContractEvents.STAGE_PARTICIPANTS) { args ->
            val obj = (args.firstOrNull() as? JSONObject) ?: return@on
            val sessionId = obj.optString("sessionId")
            val arr: JSONArray = obj.optJSONArray("participants") ?: return@on
            if (sessionId.isBlank()) return@on
            val parsed = buildList {
                val capped = minOf(arr.length(), 16)
                for (i in 0 until capped) {
                    val p = arr.optJSONObject(i) ?: continue
                    val uid = p.optString("userId")
                    if (uid.isBlank()) continue
                    add(
                        LiveStageParticipant(
                            userId = uid,
                            username = p.optString("username", uid),
                            displayName = p.optString("displayName", p.optString("username", "Creator")),
                            role = p.optString("role", "GUEST"),
                            streamKey = p.optString("streamKey").takeIf { it.isNotBlank() },
                            whepUrl = p.optString("whepUrl").takeIf { it.isNotBlank() },
                            micMuted = p.optBoolean("micMuted", false),
                            cameraOff = p.optBoolean("cameraOff", false),
                            seatIndex = p.optInt("seatIndex", i)
                        )
                    )
                }
            }
            _events.tryEmit(LiveRealtimeEvent.StageParticipantsUpdated(sessionId, parsed))
        }
        target.on(SocketContractEvents.STAGE_INVITE) { args ->
            val obj = (args.firstOrNull() as? JSONObject) ?: return@on
            val sessionId = obj.optString("sessionId")
            val hostUsername = obj.optString("hostUsername", "host")
            val seatIndex = obj.optInt("seatIndex", 1)
            if (sessionId.isNotBlank()) {
                _events.tryEmit(LiveRealtimeEvent.StageInviteReceived(sessionId, hostUsername, seatIndex))
            }
        }
        target.on(SocketContractEvents.DIRECT_MESSAGE) { args ->
            val obj = (args.firstOrNull() as? JSONObject) ?: return@on
            val convId = obj.optString("conversationId")
            val sender = obj.optString("senderName", "creator")
            val text = obj.optString("text")
            val msgId = obj.optString("messageId", obj.optString("id", ""))
            if (convId.isNotBlank() && text.isNotBlank()) {
                _events.tryEmit(LiveRealtimeEvent.DirectMessageReceived(convId, sender, text, msgId))
            }
        }
        target.on(SocketContractEvents.NOTIFICATION_RECEIVED) { args ->
            val obj = (args.firstOrNull() as? JSONObject) ?: return@on
            val id = obj.optString("id")
            val actorName = obj.optString("actorName", obj.optString("actorUsername", "Creator"))
            val message = obj.optString("message")
            if (id.isNotBlank() && message.isNotBlank()) {
                _events.tryEmit(
                    LiveRealtimeEvent.NotificationReceived(
                        id = id,
                        category = obj.optString("category", "LIKES"),
                        actorId = obj.optString("actorId", "remote_actor"),
                        actorName = actorName,
                        actorUsername = obj.optString("actorUsername", actorName.lowercase()),
                        message = message,
                        previewText = obj.optString("previewText").takeIf { it.isNotBlank() },
                        targetPostId = obj.optString("targetPostId").takeIf { it.isNotBlank() },
                        targetLiveSessionId = obj.optString("targetLiveSessionId").takeIf { it.isNotBlank() }
                    )
                )
            }
        }
    }
}
