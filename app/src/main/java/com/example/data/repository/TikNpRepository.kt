package com.example.data.repository

import com.example.data.local.AppDatabase
import com.example.data.local.ChatMessageEntity
import com.example.data.local.ConversationEntity
import com.example.data.local.CreatorRelationEntity
import com.example.data.local.GiftHistoryEntity
import com.example.data.local.NotificationEntity
import com.example.data.local.PostCommentEntity
import com.example.data.local.TikNpPreferences
import com.example.data.local.TikNpSeedData
import com.example.data.local.TokenStorage
import com.example.data.local.VideoPostEntity
import com.example.data.local.WalletTransactionEntity
import com.example.data.model.ChatMessage
import com.example.data.model.CoinPackage
import com.example.data.model.Conversation
import com.example.data.model.CreatorProfile
import com.example.data.model.GiftHistoryRecord
import com.example.data.model.GiftItem
import com.example.data.model.LiveSession
import com.example.data.model.MusicTrack
import com.example.data.model.NotificationCategory
import com.example.data.model.NotificationItem
import com.example.data.model.PaymentProvider
import com.example.data.model.PostComment
import com.example.data.model.UserPreferencesState
import com.example.data.model.VideoPost
import com.example.data.model.WalletTransaction
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

class TikNpRepository(
    private val db: AppDatabase,
    private val prefs: TikNpPreferences,
    private val tokenStorage: TokenStorage
) {
    private val postDao = db.videoPostDao()
    private val commentDao = db.postCommentDao()
    private val relationDao = db.creatorRelationDao()
    private val walletDao = db.walletDao()
    private val inboxDao = db.inboxDao()

    val preferences: Flow<UserPreferencesState> = prefs.preferencesFlow

    private fun parseEpoch(raw: String?): Long {
        if (raw.isNullOrBlank()) return 0L
        return runCatching { java.time.OffsetDateTime.parse(raw).toInstant().toEpochMilli() }
            .recoverCatching { java.time.Instant.parse(raw).toEpochMilli() }
            .getOrDefault(0L)
    }

    private fun JsonObject.str(vararg keys: String): String? {
        for (k in keys) {
            val v = (this[k] as? kotlinx.serialization.json.JsonPrimitive)?.content
            if (!v.isNullOrBlank()) return v
        }
        return null
    }

    private fun JsonElement?.asObject(): JsonObject =
        this?.let { runCatching { it.jsonObject }.getOrNull() } ?: JsonObject(emptyMap())

    val creators: Flow<List<CreatorProfile>> = combine(
        relationDao.observeRelations(),
        postDao.observeAllPosts()
    ) { relations, posts ->
        val relMap = relations.associateBy { it.creatorId }
        val seeded = TikNpSeedData.creators.map { creator ->
            val rel = relMap[creator.id]
            if (rel != null) {
                creator.copy(isFollowing = rel.isFollowing, isBlocked = rel.isBlocked)
            } else {
                creator
            }
        }
        val knownIds = seeded.map { it.id }.toSet()
        val remoteFromPosts = posts
            .filter { it.creatorId.isNotBlank() && it.creatorId != TikNpSeedData.MY_USER_ID && it.creatorId !in knownIds }
            .groupBy { it.creatorId }
            .map { (creatorId, creatorPosts) ->
                val sample = creatorPosts.first()
                val rel = relMap[creatorId]
                CreatorProfile(
                    id = creatorId,
                    username = sample.creatorUsername,
                    displayName = sample.creatorDisplayName.ifBlank { sample.creatorUsername },
                    bio = "TikNP Creator",
                    location = "Nepal",
                    verified = sample.creatorVerified,
                    followersCount = 0,
                    followingCount = 0,
                    likesCount = creatorPosts.sumOf { it.likesCount },
                    isFollowing = rel?.isFollowing ?: false,
                    isBlocked = rel?.isBlocked ?: false,
                    isLiveNow = false
                )
            }
        seeded + remoteFromPosts
    }

    val allPosts: Flow<List<VideoPost>> = combine(
        postDao.observeAllPosts(),
        relationDao.observeRelations()
    ) { entities, relations ->
        val blockedIds = relations.filter { it.isBlocked }.map { it.creatorId }.toSet()
        entities
            .filterNot { it.creatorId in blockedIds }
            .map { it.toDomain() }
    }

    val walletTransactions: Flow<List<WalletTransaction>> =
        walletDao.observeTransactions().map { list -> list.map { it.toDomain() } }

    val giftHistory: Flow<List<GiftHistoryRecord>> =
        walletDao.observeGiftHistory().map { list -> list.map { it.toDomain() } }

    val conversations: Flow<List<Conversation>> =
        inboxDao.observeConversations().map { list -> list.map { it.toDomain() } }

    val notifications: Flow<List<NotificationItem>> =
        inboxDao.observeNotifications().map { list -> list.map { it.toDomain() } }

    val liveSessions: List<LiveSession> = TikNpSeedData.liveSessions
    val musicTracks: List<MusicTrack> = TikNpSeedData.musicTracks
    val coinPackages: List<CoinPackage> = TikNpSeedData.coinPackages
    val giftCatalog: List<GiftItem> = TikNpSeedData.giftCatalog

    fun observeComments(postId: String): Flow<List<PostComment>> =
        commentDao.observeCommentsForPost(postId).map { list -> list.map { it.toDomain() } }

    fun observeMessages(conversationId: String): Flow<List<ChatMessage>> =
        inboxDao.observeMessages(conversationId).map { list -> list.map { it.toDomain() } }

    suspend fun ensureSeeded() {
        val now = System.currentTimeMillis()
        if (postDao.countPosts() == 0) {
            postDao.insertPosts(TikNpSeedData.seedPostEntities(now))
        }
        if (commentDao.countComments() == 0) {
            commentDao.insertComments(TikNpSeedData.seedComments(now))
        }
        val seedRelations = TikNpSeedData.creators.map {
            CreatorRelationEntity(
                creatorId = it.id,
                isFollowing = it.isFollowing,
                isBlocked = it.isBlocked
            )
        }
        seedRelations.forEach { rel ->
            if (relationDao.getRelation(rel.creatorId) == null) {
                relationDao.upsertRelation(rel)
            }
        }
        if (walletDao.countTransactions() == 0) {
            walletDao.insertTransactions(TikNpSeedData.seedWalletTransactions(now))
        }
        if (walletDao.countGiftHistory() == 0) {
            walletDao.insertGiftHistory(TikNpSeedData.seedGiftHistory(now))
        }
        if (inboxDao.countConversations() == 0) {
            inboxDao.insertConversations(TikNpSeedData.seedConversations(now))
            inboxDao.insertMessages(TikNpSeedData.seedChatMessages(now))
        }
        if (inboxDao.countNotifications() == 0) {
            inboxDao.insertNotifications(TikNpSeedData.seedNotifications(now))
        }
    }

    suspend fun toggleLikePost(postId: String) {
        val existing = postDao.getPostById(postId) ?: return
        val liked = !existing.isLiked
        val delta = if (liked) 1 else -1
        postDao.upsertPost(
            existing.copy(
                isLiked = liked,
                likesCount = (existing.likesCount + delta).coerceAtLeast(0)
            )
        )
    }

    suspend fun toggleSavePost(postId: String) {
        val existing = postDao.getPostById(postId) ?: return
        val saved = !existing.isSaved
        val delta = if (saved) 1 else -1
        postDao.upsertPost(
            existing.copy(
                isSaved = saved,
                savesCount = (existing.savesCount + delta).coerceAtLeast(0)
            )
        )
    }

    suspend fun incrementSharePost(postId: String) {
        val existing = postDao.getPostById(postId) ?: return
        postDao.upsertPost(existing.copy(sharesCount = existing.sharesCount + 1))
    }

    suspend fun addComment(
        postId: String,
        authorName: String,
        authorUsername: String,
        text: String,
        parentCommentId: String? = null
    ) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return
        val now = System.currentTimeMillis()
        commentDao.upsertComment(
            PostCommentEntity(
                id = "cm_${UUID.randomUUID().toString().take(8)}",
                postId = postId,
                authorName = authorName,
                authorUsername = authorUsername,
                text = trimmed,
                likesCount = 0,
                isLiked = false,
                createdAtLabel = "Just now",
                parentCommentId = parentCommentId,
                createdAtEpoch = now
            )
        )
        postDao.getPostById(postId)?.let { post ->
            postDao.upsertPost(post.copy(commentsCount = post.commentsCount + 1))
        }
    }

    suspend fun toggleLikeComment(commentId: String) {
        val existing = commentDao.getCommentById(commentId) ?: return
        val liked = !existing.isLiked
        commentDao.upsertComment(
            existing.copy(
                isLiked = liked,
                likesCount = (existing.likesCount + if (liked) 1 else -1).coerceAtLeast(0)
            )
        )
    }

    suspend fun toggleFollowCreator(creatorId: String) {
        val current = relationDao.getRelation(creatorId)
        val defaultFollow = TikNpSeedData.creators.firstOrNull { it.id == creatorId }?.isFollowing ?: false
        val newFollow = !(current?.isFollowing ?: defaultFollow)
        relationDao.upsertRelation(
            CreatorRelationEntity(
                creatorId = creatorId,
                isFollowing = newFollow,
                isBlocked = current?.isBlocked ?: false
            )
        )
    }

    suspend fun setCreatorBlocked(creatorId: String, blocked: Boolean) {
        val current = relationDao.getRelation(creatorId)
        relationDao.upsertRelation(
            CreatorRelationEntity(
                creatorId = creatorId,
                isFollowing = if (blocked) false else (current?.isFollowing ?: false),
                isBlocked = blocked
            )
        )
    }

    suspend fun syncCreatorRelation(creatorId: String, isFollowing: Boolean, isBlocked: Boolean) {
        if (creatorId.isBlank()) return
        relationDao.upsertRelation(
            CreatorRelationEntity(
                creatorId = creatorId,
                isFollowing = isFollowing,
                isBlocked = isBlocked
            )
        )
    }

    suspend fun createOrSavePost(
        displayName: String,
        username: String,
        caption: String,
        hashtags: List<String>,
        sound: MusicTrack,
        genreKey: String,
        videoUri: String?,
        isDraft: Boolean,
        visibility: String
    ): String {
        val now = System.currentTimeMillis()
        val id = "p_user_${UUID.randomUUID().toString().take(8)}"
        val cleanTags = hashtags.ifEmpty { listOf("#TikNP", "#Nepal") }
        postDao.upsertPost(
            VideoPostEntity(
                id = id,
                creatorId = TikNpSeedData.MY_USER_ID,
                creatorUsername = username,
                creatorDisplayName = displayName,
                creatorVerified = false,
                caption = caption.ifBlank { "Fresh clip from Nepal 🇳🇵" },
                hashtagsCsv = cleanTags.joinToString(","),
                soundTitle = sound.title,
                soundArtist = sound.artist,
                durationSec = sound.durationSec,
                likesCount = if (isDraft) 0 else 1,
                commentsCount = 0,
                sharesCount = 0,
                savesCount = 0,
                viewsCount = if (isDraft) 0 else 1,
                isLiked = false,
                isSaved = false,
                genreKey = genreKey,
                videoUri = videoUri,
                isDraft = isDraft,
                visibility = visibility,
                createdAtLabel = if (isDraft) "Draft" else "Just now",
                createdAtEpoch = now
            )
        )
        return id
    }

    suspend fun publishDraft(postId: String) {
        val existing = postDao.getPostById(postId) ?: return
        postDao.upsertPost(
            existing.copy(
                isDraft = false,
                visibility = "Public",
                createdAtLabel = "Just now",
                createdAtEpoch = System.currentTimeMillis()
            )
        )
    }

    suspend fun deletePost(postId: String) {
        postDao.deletePost(postId)
    }

    suspend fun syncWalletSummaryFromRemote(summary: com.example.data.remote.network.WalletSummaryDto) {
        prefs.syncWalletSummary(
            coinBalance = summary.coinBalance,
            totalPurchasedCoins = summary.totalPurchasedCoins,
            totalSpentCoins = summary.totalSpentCoins,
            creatorEarnedCoins = summary.creatorEarnedCoins
        )
    }

    suspend fun syncWalletTransactionsFromRemote(items: com.example.data.remote.network.WalletTransactionsResponseDto) {
        val txList = items.items
        if (txList.isEmpty()) return
        val now = System.currentTimeMillis()
        walletDao.insertTransactions(
            txList.mapIndexed { idx, dto ->
                WalletTransactionEntity(
                    id = dto.id,
                    title = dto.title,
                    subtitle = dto.subtitle,
                    coinDelta = dto.coinDelta,
                    amountNpr = dto.amountNpr,
                    provider = dto.provider,
                    txType = dto.txType,
                    status = dto.status,
                    createdAtLabel = dto.createdAtLabel.ifBlank { "Verified" },
                    timestamp = if (dto.timestampEpoch > 0L) dto.timestampEpoch else now - (idx * 1000L)
                )
            }
        )
    }

    suspend fun syncGiftHistoryFromRemote(items: com.example.data.remote.network.GiftHistoryResponseDto) {
        val historyList = items.items
        if (historyList.isEmpty()) return
        val now = System.currentTimeMillis()
        walletDao.insertGiftHistory(
            historyList.mapIndexed { idx, dto ->
                GiftHistoryEntity(
                    id = dto.id,
                    giftName = dto.giftName,
                    giftEmoji = dto.giftEmoji.ifBlank { "🎁" },
                    coinCost = dto.coinCost,
                    peerUsername = dto.peerUsername,
                    direction = dto.direction.ifBlank { "sent" },
                    createdAtLabel = dto.createdAtLabel.ifBlank { "Synced" },
                    timestamp = if (dto.timestampEpoch > 0L) dto.timestampEpoch else now - (idx * 1000L)
                )
            }
        )
    }

    suspend fun recordServerVerifiedRecharge(
        pkg: CoinPackage,
        provider: PaymentProvider,
        verifyResp: Map<String, Any>
    ) {
        val coinBalance = verifyResp["coinBalance"]?.toString()?.toInt() ?: 0
        val totalPurchasedCoins = verifyResp["totalPurchasedCoins"]?.toString()?.toInt() ?: 0
        prefs.updateCoinBalanceFromServer(
            coinBalance = coinBalance,
            totalPurchasedCoins = totalPurchasedCoins
        )
        val credited = verifyResp["creditedCoins"]?.toString()?.toInt()?.takeIf { it > 0 } ?: (pkg.coins + pkg.bonusCoins)
        val status = verifyResp["status"]?.toString()?.ifBlank { "Completed" } ?: "Completed"
        val now = System.currentTimeMillis()
        walletDao.insertTransaction(
            WalletTransactionEntity(
                id = "tx_${UUID.randomUUID().toString().take(8)}",
                title = "Coin Recharge ($credited coins)",
                subtitle = "Verified ${provider.displayName} payment • NPR ${pkg.priceNpr}",
                coinDelta = credited,
                amountNpr = pkg.priceNpr,
                provider = provider.displayName,
                txType = "credit",
                status = status,
                createdAtLabel = "Just now",
                timestamp = now
            )
        )
    }

    suspend fun recordServerVerifiedGift(
        gift: GiftItem,
        recipientUsername: String,
        response: Map<String, Any>
    ) {
        val coinBalance = response["coinBalance"]?.toString()?.toInt() ?: 0
        val totalSpentCoins = response["totalSpentCoins"]?.toString()?.toInt() ?: 0
        val creatorEarnedCoins = response["creatorEarnedCoins"]?.toString()?.toInt() ?: 0
        prefs.updateCoinBalanceFromServer(
            coinBalance = coinBalance,
            totalSpentCoins = totalSpentCoins,
            creatorEarnedCoins = creatorEarnedCoins
        )
        val now = System.currentTimeMillis()
        val transactionId = response["transactionId"]?.toString()?.ifBlank { "tx_${UUID.randomUUID().toString().take(8)}" } ?: "tx_${UUID.randomUUID().toString().take(8)}"
        walletDao.insertTransaction(
            WalletTransactionEntity(
                id = transactionId,
                title = "Sent ${gift.name} ${gift.emoji}",
                subtitle = "Verified gift to @$recipientUsername",
                coinDelta = -gift.coinCost,
                amountNpr = null,
                provider = null,
                txType = "debit",
                status = "Completed",
                createdAtLabel = "Just now",
                timestamp = now
            )
        )
        walletDao.insertGiftRecord(
            GiftHistoryEntity(
                id = "gh_${UUID.randomUUID().toString().take(8)}",
                giftName = gift.name,
                giftEmoji = gift.emoji,
                coinCost = gift.coinCost,
                peerUsername = recipientUsername,
                direction = "sent",
                createdAtLabel = "Just now",
                timestamp = now
            )
        )
    }

    suspend fun sendDirectMessage(conversationId: String, text: String) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return
        val now = System.currentTimeMillis()
        val timeFmt = SimpleDateFormat("h:mm a", Locale.getDefault()).format(Date(now))
        inboxDao.insertMessage(
            ChatMessageEntity(
                id = "msg_${UUID.randomUUID().toString().take(8)}",
                conversationId = conversationId,
                senderIsMe = true,
                text = trimmed,
                timestampLabel = timeFmt,
                dayGroup = "Today",
                createdAt = now
            )
        )
        inboxDao.getConversation(conversationId)?.let { conv ->
            inboxDao.upsertConversation(
                conv.copy(
                    lastMessage = trimmed,
                    lastTimestampLabel = "Now",
                    unreadCount = 0,
                    updatedAt = now
                )
            )
        }
    }

    suspend fun startOrOpenConversation(creator: CreatorProfile): String {
        val existingId = "conv_${creator.id}"
        val legacyConv = when (creator.id) {
            "c1" -> inboxDao.getConversation("conv1")
            "c2" -> inboxDao.getConversation("conv2")
            "c3" -> inboxDao.getConversation("conv3")
            "c5" -> inboxDao.getConversation("conv4")
            else -> inboxDao.getConversation(existingId)
        }
        if (legacyConv != null) {
            inboxDao.upsertConversation(legacyConv.copy(unreadCount = 0))
            return legacyConv.id
        }
        val now = System.currentTimeMillis()
        inboxDao.upsertConversation(
            ConversationEntity(
                id = existingId,
                peerId = creator.id,
                peerName = creator.displayName,
                peerUsername = creator.username,
                lastMessage = "Say namaste to @${creator.username}",
                lastTimestampLabel = "Now",
                unreadCount = 0,
                isMuted = false,
                isOnline = creator.isLiveNow,
                updatedAt = now
            )
        )
        return existingId
    }

    suspend fun markConversationRead(conversationId: String) {
        inboxDao.getConversation(conversationId)?.let { conv ->
            if (conv.unreadCount > 0) {
                inboxDao.upsertConversation(conv.copy(unreadCount = 0))
            }
        }
    }

    suspend fun toggleMuteConversation(conversationId: String) {
        inboxDao.getConversation(conversationId)?.let { conv ->
            inboxDao.upsertConversation(conv.copy(isMuted = !conv.isMuted))
        }
    }

    suspend fun deleteConversation(conversationId: String) {
        inboxDao.deleteMessagesForConversation(conversationId)
        inboxDao.deleteConversation(conversationId)
    }

    suspend fun syncConversationsFromRemote(items: List<com.example.data.remote.network.ConversationDto>) {
        if (items.isEmpty()) return
        val now = System.currentTimeMillis()
        inboxDao.insertConversations(
            items.mapIndexed { idx, dto ->
                val peer = dto.otherParticipant.asObject()
                val last = dto.lastMessage.asObject()
                val peerUsername = peer.str("username").orEmpty()
                val peerId = peer.str("id", "userId") ?: "remote_$peerUsername"
                val peerName = peer.str("displayName", "name") ?: peerUsername.ifBlank { "Unknown" }
                ConversationEntity(
                    id = dto.id,
                    peerId = peerId,
                    peerName = peerName,
                    peerUsername = peerUsername,
                    lastMessage = last.str("text", "content", "body").orEmpty(),
                    lastTimestampLabel = dto.lastMessageAt?.takeIf { it.isNotBlank() } ?: "Synced",
                    unreadCount = dto.unreadCount,
                    isMuted = false,
                    isOnline = false,
                    updatedAt = parseEpoch(dto.createdAt).let { if (it > 0L) it else now - (idx * 1000L) }
                )
            }
        )
    }

    suspend fun syncMessagesFromRemote(conversationId: String, items: List<com.example.data.remote.network.ChatMessageDto>) {
        if (items.isEmpty()) return
        val now = System.currentTimeMillis()
        val myId = tokenStorage.currentTokens().userId
        inboxDao.insertMessages(
            items.mapIndexed { idx, dto ->
                val content = dto.content.asObject()
                ChatMessageEntity(
                    id = dto.id,
                    conversationId = dto.conversationId.ifBlank { conversationId },
                    senderIsMe = myId.isNotBlank() && dto.senderId == myId,
                    text = content.str("text", "body", "content").orEmpty(),
                    timestampLabel = dto.createdAt?.takeIf { it.isNotBlank() } ?: "Synced",
                    dayGroup = "Today",
                    createdAt = parseEpoch(dto.createdAt).let { if (it > 0L) it else now - ((items.size - idx) * 1000L) }
                )
            }
        )
    }

    suspend fun receiveRemoteDirectMessage(
        conversationId: String,
        senderName: String,
        text: String,
        messageId: String = ""
    ) {
        val cleanText = text.trim()
        if (conversationId.isBlank() || cleanText.isBlank()) return
        val now = System.currentTimeMillis()
        val timeFmt = SimpleDateFormat("h:mm a", Locale.getDefault()).format(Date(now))
        inboxDao.insertMessage(
            ChatMessageEntity(
                id = messageId.ifBlank { "msg_ws_${UUID.randomUUID().toString().take(8)}" },
                conversationId = conversationId,
                senderIsMe = false,
                text = cleanText,
                timestampLabel = timeFmt,
                dayGroup = "Today",
                createdAt = now
            )
        )
        val existing = inboxDao.getConversation(conversationId)
        if (existing != null) {
            inboxDao.upsertConversation(
                existing.copy(
                    lastMessage = cleanText,
                    lastTimestampLabel = "Now",
                    unreadCount = existing.unreadCount + 1,
                    updatedAt = now
                )
            )
        } else {
            inboxDao.upsertConversation(
                ConversationEntity(
                    id = conversationId,
                    peerId = "remote_$senderName",
                    peerName = senderName,
                    peerUsername = senderName.lowercase().replace(" ", "_"),
                    lastMessage = cleanText,
                    lastTimestampLabel = "Now",
                    unreadCount = 1,
                    isMuted = false,
                    isOnline = true,
                    updatedAt = now
                )
            )
        }
    }

    suspend fun syncNotificationsFromRemote(items: List<com.example.data.remote.network.NotificationItemDto>) {
        if (items.isEmpty()) return
        val now = System.currentTimeMillis()
        inboxDao.insertNotifications(
            items.mapIndexed { idx, dto ->
                val actor = dto.actor.asObject()
                NotificationEntity(
                    id = dto.id,
                    categoryName = NotificationCategory.entries
                        .firstOrNull { it.name.equals(dto.type, ignoreCase = true) }?.name
                        ?: NotificationCategory.LIKES.name,
                    actorId = actor.str("id") ?: "remote",
                    actorName = actor.str("name") ?: actor.str("username").orEmpty(),
                    actorUsername = actor.str("username").orEmpty(),
                    message = dto.targetType ?: dto.type,
                    previewText = null,
                    timeLabel = dto.createdAt?.takeIf { it.isNotBlank() } ?: "Recent",
                    isRead = dto.read,
                    createdAt = now - (idx * 1000L)
                )
            }
        )
    }

    suspend fun receiveRemoteNotification(
        id: String,
        category: String,
        actorId: String,
        actorName: String,
        actorUsername: String,
        message: String,
        previewText: String?
    ) {
        val catName = NotificationCategory.entries
            .firstOrNull { it.name.equals(category, ignoreCase = true) }?.name
            ?: NotificationCategory.LIKES.name
        inboxDao.upsertNotification(
            NotificationEntity(
                id = id,
                categoryName = catName,
                actorId = actorId,
                actorName = actorName,
                actorUsername = actorUsername,
                message = message,
                previewText = previewText,
                timeLabel = "Now",
                isRead = false,
                createdAt = System.currentTimeMillis()
            )
        )
    }

    suspend fun markNotificationReadItem(item: NotificationItem) {
        if (!item.isRead) {
            inboxDao.upsertNotification(
                NotificationEntity(
                    id = item.id,
                    categoryName = item.category.name,
                    actorId = item.actorId,
                    actorName = item.actorName,
                    actorUsername = item.actorUsername,
                    message = item.message,
                    previewText = item.previewText,
                    timeLabel = item.timeLabel,
                    isRead = true,
                    createdAt = item.createdAt
                )
            )
        }
    }

    suspend fun markAllNotificationsRead() {
        inboxDao.markAllNotificationsRead()
    }

    suspend fun setTheme(themeKey: String) = prefs.setTheme(themeKey)
    suspend fun toggleHideBalance() = prefs.toggleHideBalance()
    suspend fun updateProfile(displayName: String, username: String, bio: String, location: String) =
        prefs.updateProfile(displayName, username, bio, location)

    suspend fun updatePrivacy(
        privateAccount: Boolean? = null,
        allowComments: Boolean? = null,
        allowDuets: Boolean? = null,
        showActivityStatus: Boolean? = null,
        pushLikes: Boolean? = null,
        pushComments: Boolean? = null,
        pushFollowers: Boolean? = null,
        pushLive: Boolean? = null,
        language: String? = null
    ) = prefs.updatePrivacy(
        privateAccount, allowComments, allowDuets, showActivityStatus,
        pushLikes, pushComments, pushFollowers, pushLive, language
    )

    suspend fun updateBackendConfig(
        host: String,
        useTls: Boolean,
        apiPort: Int,
        wsPort: Int,
        webrtcPort: Int,
        hlsPort: Int,
        rtspPort: Int,
        rtmpPort: Int,
        mediamtxApiPort: Int,
        minioPort: Int
    ) = prefs.updateBackendConfig(
        host, useTls, apiPort, wsPort, webrtcPort, hlsPort, rtspPort, rtmpPort, mediamtxApiPort, minioPort
    )

    suspend fun syncFeedFromRemote(remotePosts: List<com.example.data.remote.network.FeedItemDto>) {
        if (remotePosts.isEmpty()) return
        val entities = remotePosts.mapIndexed { idx, dto ->
            VideoPostEntity(
                id = dto.id,
                creatorId = dto.creatorId.ifBlank { "remote_${dto.creatorUsername}" },
                creatorUsername = dto.creatorUsername.ifBlank { "creator" },
                creatorDisplayName = dto.creatorDisplayName.ifBlank { dto.creatorUsername.ifBlank { "Creator" } },
                creatorVerified = dto.creatorVerified,
                caption = dto.caption,
                hashtagsCsv = "",
                soundTitle = "",
                soundArtist = "",
                durationSec = dto.durationSeconds.coerceAtLeast(5),
                likesCount = dto.likesCount,
                commentsCount = dto.commentsCount,
                sharesCount = dto.sharesCount,
                savesCount = dto.savesCount,
                viewsCount = dto.viewsCount,
                isLiked = dto.isLiked,
                isSaved = dto.isSaved,
                genreKey = "",
                videoUri = dto.hlsUrl ?: dto.mediaUrl,
                isDraft = false,
                visibility = "public",
                createdAtLabel = dto.createdAt.ifBlank { "Synced" },
                createdAtEpoch = System.currentTimeMillis() - (idx * 1000L)
            )
        }
        postDao.insertPosts(entities)
    }

    suspend fun syncCommentsFromRemote(
        postId: String,
        remoteComments: List<com.example.data.remote.network.CommentDto>
    ) {
        if (remoteComments.isEmpty()) return
        val entities = remoteComments.mapIndexed { idx, dto ->
            PostCommentEntity(
                id = dto.id,
                postId = postId,
                authorName = dto.authorDisplayName.ifBlank { dto.authorUsername },
                authorUsername = dto.authorUsername.ifBlank { "user" },
                text = dto.content.orEmpty(),
                likesCount = dto.likeCount,
                isLiked = dto.isLiked,
                createdAtLabel = dto.createdAt?.takeIf { it.isNotBlank() } ?: "Synced",
                parentCommentId = null,
                createdAtEpoch = parseEpoch(dto.createdAt).let { if (it > 0L) it else System.currentTimeMillis() - (idx * 500L) }
            )
        }
        commentDao.insertComments(entities)
    }

    suspend fun signInAuthenticated(
        email: String,
        displayName: String?,
        username: String?,
        bio: String? = null,
        location: String? = null,
        accessToken: String,
        refreshToken: String = "",
        userId: String = "",
        expiresAtEpochMs: Long = 0L
    ) {
        tokenStorage.saveTokens(
            accessToken = accessToken,
            refreshToken = refreshToken,
            userId = userId,
            expiresAtEpochMs = expiresAtEpochMs
        )
        prefs.setAuthState(
            isLoggedIn = true,
            isGuest = false,
            email = email,
            displayName = displayName,
            username = username,
            bio = bio,
            location = location
        )
    }

    suspend fun continueAsGuest() {
        tokenStorage.clearTokens()
        prefs.setAuthState(
            isLoggedIn = false,
            isGuest = true,
            email = ""
        )
    }

    suspend fun signOut() {
        tokenStorage.clearTokens()
        prefs.setAuthState(
            isLoggedIn = false,
            isGuest = true,
            email = ""
        )
    }
}

private fun VideoPostEntity.toDomain() = VideoPost(
    id = id,
    creatorId = creatorId,
    creatorUsername = creatorUsername,
    creatorDisplayName = creatorDisplayName,
    creatorVerified = creatorVerified,
    caption = caption,
    hashtags = hashtagsCsv.split(",").filter { it.isNotBlank() },
    soundTitle = soundTitle,
    soundArtist = soundArtist,
    durationSec = durationSec,
    likesCount = likesCount,
    commentsCount = commentsCount,
    sharesCount = sharesCount,
    savesCount = savesCount,
    viewsCount = viewsCount,
    isLiked = isLiked,
    isSaved = isSaved,
    genreKey = genreKey,
    videoUri = videoUri,
    isDraft = isDraft,
    visibility = visibility,
    createdAtLabel = createdAtLabel,
    createdAtEpoch = createdAtEpoch
)

private fun PostCommentEntity.toDomain() = PostComment(
    id = id,
    postId = postId,
    authorName = authorName,
    authorUsername = authorUsername,
    text = text,
    likesCount = likesCount,
    isLiked = isLiked,
    createdAtLabel = createdAtLabel,
    parentCommentId = parentCommentId
)

private fun WalletTransactionEntity.toDomain() = WalletTransaction(
    id = id,
    title = title,
    subtitle = subtitle,
    coinDelta = coinDelta,
    amountNpr = amountNpr,
    provider = provider,
    txType = txType,
    status = status,
    createdAtLabel = createdAtLabel,
    timestamp = timestamp
)

private fun GiftHistoryEntity.toDomain() = GiftHistoryRecord(
    id = id,
    giftName = giftName,
    giftEmoji = giftEmoji,
    coinCost = coinCost,
    peerUsername = peerUsername,
    direction = direction,
    createdAtLabel = createdAtLabel,
    timestamp = timestamp
)

private fun ConversationEntity.toDomain() = Conversation(
    id = id,
    peerId = peerId,
    peerName = peerName,
    peerUsername = peerUsername,
    lastMessage = lastMessage,
    lastTimestampLabel = lastTimestampLabel,
    unreadCount = unreadCount,
    isMuted = isMuted,
    isOnline = isOnline,
    updatedAt = updatedAt
)

private fun ChatMessageEntity.toDomain() = ChatMessage(
    id = id,
    conversationId = conversationId,
    senderIsMe = senderIsMe,
    text = text,
    timestampLabel = timestampLabel,
    dayGroup = dayGroup,
    createdAt = createdAt
)

private fun NotificationEntity.toDomain() = NotificationItem(
    id = id,
    category = NotificationCategory.entries.firstOrNull { it.name == categoryName } ?: NotificationCategory.LIKES,
    actorId = actorId,
    actorName = actorName,
    actorUsername = actorUsername,
    message = message,
    previewText = previewText,
    timeLabel = timeLabel,
    isRead = isRead,
    createdAt = createdAt
)
