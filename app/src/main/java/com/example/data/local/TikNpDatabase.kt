package com.example.data.local

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "video_posts")
data class VideoPostEntity(
    @PrimaryKey val id: String,
    val creatorId: String,
    val creatorUsername: String,
    val creatorDisplayName: String,
    val creatorVerified: Boolean,
    val caption: String,
    val hashtagsCsv: String,
    val soundTitle: String,
    val soundArtist: String,
    val durationSec: Int,
    val likesCount: Int,
    val commentsCount: Int,
    val sharesCount: Int,
    val savesCount: Int,
    val viewsCount: Int,
    val isLiked: Boolean,
    val isSaved: Boolean,
    val genreKey: String,
    val videoUri: String?,
    val isDraft: Boolean,
    val visibility: String,
    val createdAtLabel: String,
    val createdAtEpoch: Long
)

@Entity(tableName = "post_comments")
data class PostCommentEntity(
    @PrimaryKey val id: String,
    val postId: String,
    val authorName: String,
    val authorUsername: String,
    val text: String,
    val likesCount: Int,
    val isLiked: Boolean,
    val createdAtLabel: String,
    val parentCommentId: String?,
    val createdAtEpoch: Long
)

@Entity(tableName = "creator_relations")
data class CreatorRelationEntity(
    @PrimaryKey val creatorId: String,
    val isFollowing: Boolean,
    val isBlocked: Boolean
)

@Entity(tableName = "wallet_transactions")
data class WalletTransactionEntity(
    @PrimaryKey val id: String,
    val title: String,
    val subtitle: String,
    val coinDelta: Int,
    val amountNpr: Int?,
    val provider: String?,
    val txType: String,
    val status: String,
    val createdAtLabel: String,
    val timestamp: Long
)

@Entity(tableName = "gift_history")
data class GiftHistoryEntity(
    @PrimaryKey val id: String,
    val giftName: String,
    val giftEmoji: String,
    val coinCost: Int,
    val peerUsername: String,
    val direction: String,
    val createdAtLabel: String,
    val timestamp: Long
)

@Entity(tableName = "conversations")
data class ConversationEntity(
    @PrimaryKey val id: String,
    val peerId: String,
    val peerName: String,
    val peerUsername: String,
    val lastMessage: String,
    val lastTimestampLabel: String,
    val unreadCount: Int,
    val isMuted: Boolean,
    val isOnline: Boolean,
    val updatedAt: Long
)

@Entity(tableName = "chat_messages")
data class ChatMessageEntity(
    @PrimaryKey val id: String,
    val conversationId: String,
    val senderIsMe: Boolean,
    val text: String,
    val timestampLabel: String,
    val dayGroup: String,
    val createdAt: Long
)

@Entity(tableName = "notifications")
data class NotificationEntity(
    @PrimaryKey val id: String,
    val categoryName: String,
    val actorId: String,
    val actorName: String,
    val actorUsername: String,
    val message: String,
    val previewText: String?,
    val timeLabel: String,
    val isRead: Boolean,
    val createdAt: Long
)

@Dao
interface VideoPostDao {
    @Query("SELECT * FROM video_posts ORDER BY createdAtEpoch DESC")
    fun observeAllPosts(): Flow<List<VideoPostEntity>>

    @Query("SELECT COUNT(*) FROM video_posts")
    suspend fun countPosts(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertPosts(posts: List<VideoPostEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertPost(post: VideoPostEntity)

    @Query("SELECT * FROM video_posts WHERE id = :postId LIMIT 1")
    suspend fun getPostById(postId: String): VideoPostEntity?

    @Query("DELETE FROM video_posts WHERE id = :postId")
    suspend fun deletePost(postId: String)
}

@Dao
interface PostCommentDao {
    @Query("SELECT * FROM post_comments WHERE postId = :postId ORDER BY createdAtEpoch ASC")
    fun observeCommentsForPost(postId: String): Flow<List<PostCommentEntity>>

    @Query("SELECT COUNT(*) FROM post_comments")
    suspend fun countComments(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertComments(comments: List<PostCommentEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertComment(comment: PostCommentEntity)

    @Query("SELECT * FROM post_comments WHERE id = :commentId LIMIT 1")
    suspend fun getCommentById(commentId: String): PostCommentEntity?
}

@Dao
interface CreatorRelationDao {
    @Query("SELECT * FROM creator_relations")
    fun observeRelations(): Flow<List<CreatorRelationEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertRelations(relations: List<CreatorRelationEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertRelation(relation: CreatorRelationEntity)

    @Query("SELECT * FROM creator_relations WHERE creatorId = :creatorId LIMIT 1")
    suspend fun getRelation(creatorId: String): CreatorRelationEntity?
}

@Dao
interface WalletDao {
    @Query("SELECT * FROM wallet_transactions ORDER BY timestamp DESC")
    fun observeTransactions(): Flow<List<WalletTransactionEntity>>

    @Query("SELECT COUNT(*) FROM wallet_transactions")
    suspend fun countTransactions(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTransactions(items: List<WalletTransactionEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTransaction(item: WalletTransactionEntity)

    @Query("SELECT * FROM gift_history ORDER BY timestamp DESC")
    fun observeGiftHistory(): Flow<List<GiftHistoryEntity>>

    @Query("SELECT COUNT(*) FROM gift_history")
    suspend fun countGiftHistory(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertGiftHistory(items: List<GiftHistoryEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertGiftRecord(item: GiftHistoryEntity)
}

@Dao
interface InboxDao {
    @Query("SELECT * FROM conversations ORDER BY updatedAt DESC")
    fun observeConversations(): Flow<List<ConversationEntity>>

    @Query("SELECT COUNT(*) FROM conversations")
    suspend fun countConversations(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertConversations(items: List<ConversationEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertConversation(item: ConversationEntity)

    @Query("SELECT * FROM conversations WHERE id = :id LIMIT 1")
    suspend fun getConversation(id: String): ConversationEntity?

    @Query("DELETE FROM conversations WHERE id = :id")
    suspend fun deleteConversation(id: String)

    @Query("SELECT * FROM chat_messages WHERE conversationId = :conversationId ORDER BY createdAt ASC")
    fun observeMessages(conversationId: String): Flow<List<ChatMessageEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMessages(items: List<ChatMessageEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMessage(item: ChatMessageEntity)

    @Query("DELETE FROM chat_messages WHERE conversationId = :conversationId")
    suspend fun deleteMessagesForConversation(conversationId: String)

    @Query("SELECT * FROM notifications ORDER BY createdAt DESC")
    fun observeNotifications(): Flow<List<NotificationEntity>>

    @Query("SELECT COUNT(*) FROM notifications")
    suspend fun countNotifications(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertNotifications(items: List<NotificationEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertNotification(item: NotificationEntity)

    @Query("UPDATE notifications SET isRead = 1")
    suspend fun markAllNotificationsRead()
}

@Database(
    entities = [
        VideoPostEntity::class,
        PostCommentEntity::class,
        CreatorRelationEntity::class,
        WalletTransactionEntity::class,
        GiftHistoryEntity::class,
        ConversationEntity::class,
        ChatMessageEntity::class,
        NotificationEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun videoPostDao(): VideoPostDao
    abstract fun postCommentDao(): PostCommentDao
    abstract fun creatorRelationDao(): CreatorRelationDao
    abstract fun walletDao(): WalletDao
    abstract fun inboxDao(): InboxDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "tiknp_local.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
