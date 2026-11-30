package com.example.data.remote

import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow

/**
 * Compatibility facade over [TikNpSocketManager] (Socket.IO client).
 * Replaces raw OkHttp WebSocket + query-string JWT with Socket.IO `auth` handshake.
 */
class TikNpWebSocketClient(
    private val socketManager: TikNpSocketManager
) {
    val connectionState: StateFlow<SocketConnectionState> = socketManager.connectionState
    val isConnected: StateFlow<Boolean> = socketManager.isConnected
    val events: SharedFlow<LiveRealtimeEvent> = socketManager.events

    fun connect(config: BackendConfig, authToken: String = "", sessionId: String? = null) {
        socketManager.connect(
            environment = config.toEnvironment(),
            authTokenOverride = authToken,
            sessionId = sessionId
        )
    }

    fun joinLiveRoom(sessionId: String) {
        socketManager.joinLiveRoom(sessionId)
    }

    fun leaveLiveRoom(sessionId: String) {
        socketManager.leaveLiveRoom(sessionId)
    }

    fun sendStageMuteState(sessionId: String, micMuted: Boolean, cameraOff: Boolean = false) {
        socketManager.sendStageMuteState(sessionId, micMuted, cameraOff)
    }

    fun sendLiveChat(sessionId: String, senderName: String, message: String) {
        socketManager.sendLiveChat(sessionId, senderName, message)
    }

    fun sendLiveGift(sessionId: String, senderName: String, giftName: String, giftEmoji: String, coins: Int) {
        socketManager.sendLiveGift(sessionId, senderName, giftName, giftEmoji, coins)
    }

    fun sendDirectMessage(conversationId: String, senderName: String, text: String) {
        socketManager.sendDirectMessage(conversationId, senderName, text)
    }

    fun disconnect() {
        socketManager.disconnect()
    }
}
