package com.example.data.model

import androidx.annotation.DrawableRes
import com.example.R

enum class GiftRarity(val label: String) {
    COMMON("Common"),
    RARE("Rare"),
    EPIC("Epic"),
    LEGENDARY("Legendary"),
    EXCLUSIVE("Exclusive")
}

enum class PaymentProvider(val displayName: String) {
    KHALTI("Khalti"),
    ESEWA("eSewa")
}

enum class NotificationCategory(val label: String) {
    ALL("All"),
    LIKES("Likes"),
    COMMENTS("Comments"),
    FOLLOWERS("Followers"),
    LIVE("LIVE"),
    MENTIONS("Mentions")
}

data class CreatorProfile(
    val id: String,
    val username: String,
    val displayName: String,
    val bio: String,
    val location: String,
    val verified: Boolean = false,
    val followersCount: Int,
    val followingCount: Int,
    val likesCount: Int,
    val isFollowing: Boolean = false,
    val isBlocked: Boolean = false,
    val genreKey: String = "lifestyle",
    val isLiveNow: Boolean = false
)

data class VideoPost(
    val id: String,
    val creatorId: String,
    val creatorUsername: String,
    val creatorDisplayName: String,
    val creatorVerified: Boolean,
    val caption: String,
    val hashtags: List<String>,
    val soundTitle: String,
    val soundArtist: String,
    val durationSec: Int,
    val likesCount: Int,
    val commentsCount: Int,
    val sharesCount: Int,
    val savesCount: Int,
    val viewsCount: Int,
    val isLiked: Boolean = false,
    val isSaved: Boolean = false,
    val genreKey: String = "lifestyle",
    val videoUri: String? = null,
    val isDraft: Boolean = false,
    val visibility: String = "Public",
    val createdAtLabel: String = "Just now",
    val createdAtEpoch: Long = System.currentTimeMillis()
)

data class PostComment(
    val id: String,
    val postId: String,
    val authorName: String,
    val authorUsername: String,
    val text: String,
    val likesCount: Int,
    val isLiked: Boolean = false,
    val createdAtLabel: String,
    val parentCommentId: String? = null
)

data class LiveChatMessage(
    val id: String,
    val senderName: String,
    val message: String,
    val isGift: Boolean = false,
    val giftEmoji: String? = null
)

data class LiveSession(
    val id: String,
    val hostId: String,
    val hostName: String,
    val hostUsername: String,
    val hostVerified: Boolean,
    val title: String,
    val category: String,
    val viewerCount: Int,
    val giftGoalCurrent: Int,
    val giftGoalTarget: Int,
    val isScheduled: Boolean = false,
    val scheduledTimeLabel: String? = null,
    val genreKey: String = "music"
)

data class MusicTrack(
    val id: String,
    val title: String,
    val artist: String,
    val durationSec: Int,
    val usesCount: Int,
    val genreKey: String
)

data class CoinPackage(
    val id: String,
    val coins: Int,
    val bonusCoins: Int,
    val priceNpr: Int,
    val badge: String? = null,
    val isPopular: Boolean = false
)

data class GiftItem(
    val id: String,
    val name: String,
    val emoji: String,
    val coinCost: Int,
    val category: String,
    val rarity: GiftRarity,
    val description: String
)

data class WalletTransaction(
    val id: String,
    val title: String,
    val subtitle: String,
    val coinDelta: Int,
    val amountNpr: Int? = null,
    val provider: String? = null,
    val txType: String, // "credit" | "debit"
    val status: String, // "Completed" | "Pending Policy"
    val createdAtLabel: String,
    val timestamp: Long
)

data class GiftHistoryRecord(
    val id: String,
    val giftName: String,
    val giftEmoji: String,
    val coinCost: Int,
    val peerUsername: String,
    val direction: String, // "sent" | "received"
    val createdAtLabel: String,
    val timestamp: Long
)

data class Conversation(
    val id: String,
    val peerId: String,
    val peerName: String,
    val peerUsername: String,
    val lastMessage: String,
    val lastTimestampLabel: String,
    val unreadCount: Int,
    val isMuted: Boolean = false,
    val isOnline: Boolean = false,
    val updatedAt: Long
)

data class ChatMessage(
    val id: String,
    val conversationId: String,
    val senderIsMe: Boolean,
    val text: String,
    val timestampLabel: String,
    val dayGroup: String,
    val createdAt: Long
)

data class NotificationItem(
    val id: String,
    val category: NotificationCategory,
    val actorId: String,
    val actorName: String,
    val actorUsername: String,
    val message: String,
    val previewText: String? = null,
    val timeLabel: String,
    val isRead: Boolean = false,
    val createdAt: Long
)

data class UserPreferencesState(
    val themeKey: String = "dark",
    val isLoggedIn: Boolean = true,
    val isGuest: Boolean = false,
    val authEmail: String = "aarav.shrestha@tiknp.np",
    val myDisplayName: String = "Aarav Shrestha",
    val myUsername: String = "aarav_ktm",
    val myBio: String = "Kathmandu storyteller • Travel, momo hunts & mountain beats 🇳🇵",
    val myLocation: String = "Kathmandu, Nepal",
    val coinBalance: Int = 2450,
    val totalPurchasedCoins: Int = 3500,
    val totalSpentCoins: Int = 1050,
    val creatorEarnedCoins: Int = 4820,
    val hideBalance: Boolean = false,
    val privateAccount: Boolean = false,
    val allowComments: Boolean = true,
    val allowDuets: Boolean = true,
    val showActivityStatus: Boolean = true,
    val pushLikes: Boolean = true,
    val pushComments: Boolean = true,
    val pushFollowers: Boolean = true,
    val pushLive: Boolean = true,
    val language: String = "English (Nepal)"
)

data class HashtagSummary(
    val tag: String,
    val postsCount: Int,
    val viewsCount: Int,
    val genreKey: String
)

@DrawableRes
fun genreCoverRes(genreKey: String): Int = when (genreKey.lowercase()) {
    "comedy" -> R.drawable.img_genre_comedy
    "fashion" -> R.drawable.img_genre_fashion
    "food" -> R.drawable.img_genre_food
    "gaming" -> R.drawable.img_genre_gaming
    "music" -> R.drawable.img_genre_music
    "sports" -> R.drawable.img_genre_sports
    "technology", "tech" -> R.drawable.img_genre_technology
    "travel" -> R.drawable.img_genre_travel
    else -> R.drawable.img_genre_lifestyle
}

fun formatCompactCount(count: Int): String = when {
    count >= 1_000_000 -> String.format("%.1fM", count / 1_000_000f).replace(".0M", "M")
    count >= 1_000 -> String.format("%.1fK", count / 1_000f).replace(".0K", "K")
    else -> count.toString()
}
