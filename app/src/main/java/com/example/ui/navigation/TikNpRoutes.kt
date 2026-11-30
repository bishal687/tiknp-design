package com.example.ui.navigation

import kotlinx.serialization.Serializable

sealed interface TikNpRoute {
    @Serializable
    data object Splash : TikNpRoute

    @Serializable
    data object Home : TikNpRoute

    @Serializable
    data object Discover : TikNpRoute

    @Serializable
    data class Create(val initialSoundId: String? = null) : TikNpRoute

    @Serializable
    data object Inbox : TikNpRoute

    @Serializable
    data object Profile : TikNpRoute

    @Serializable
    data object LiveDiscovery : TikNpRoute

    @Serializable
    data class LiveRoom(val sessionId: String) : TikNpRoute

    @Serializable
    data object GoLivePreview : TikNpRoute

    @Serializable
    data object Notifications : TikNpRoute

    @Serializable
    data class ChatThread(val conversationId: String) : TikNpRoute

    @Serializable
    data object Wallet : TikNpRoute

    @Serializable
    data object CoinRecharge : TikNpRoute

    @Serializable
    data object GiftCatalog : TikNpRoute

    @Serializable
    data object Earnings : TikNpRoute

    @Serializable
    data object Studio : TikNpRoute

    @Serializable
    data object Settings : TikNpRoute

    @Serializable
    data object Auth : TikNpRoute

    @Serializable
    data class UserProfile(val creatorId: String) : TikNpRoute

    @Serializable
    data class HashtagDetail(val tag: String) : TikNpRoute

    @Serializable
    data class SoundDetail(val soundId: String) : TikNpRoute

    @Serializable
    data class VideoDetail(val postId: String) : TikNpRoute

    @Serializable
    data object BackendCenter : TikNpRoute
}
