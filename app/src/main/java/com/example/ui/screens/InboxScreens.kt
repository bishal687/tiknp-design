package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AddComment
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.DoneAll
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.NotificationsOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.data.model.NotificationCategory
import com.example.ui.components.CreatorAvatar
import com.example.ui.components.TikNpEmptyState
import com.example.ui.components.TikNpGlassCard
import com.example.ui.components.TikNpResponsiveContainer
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.SuccessGreen
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun InboxScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onOpenNotifications: () -> Unit,
    onOpenChat: (String) -> Unit,
    onOpenAuth: () -> Unit = {}
) {
    val colors = LocalTikNpColors.current
    val wsConnected by viewModel.wsConnected.collectAsStateWithLifecycle()
    var unreadOnly by remember { mutableStateOf(false) }
    var showNewMessageSheet by remember { mutableStateOf(false) }

    val conversations = remember(uiState.conversations, unreadOnly) {
        if (unreadOnly) uiState.conversations.filter { it.unreadCount > 0 } else uiState.conversations
    }

    LaunchedEffect(uiState.prefs.isLoggedIn, uiState.prefs.isGuest) {
        if (uiState.prefs.isLoggedIn && !uiState.prefs.isGuest) {
            viewModel.syncInboxAndNotifications()
        }
    }

    TikNpResponsiveContainer(maxWidth = 760.dp) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
        ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(stringResource(R.string.inbox_title), style = MaterialTheme.typography.headlineMedium, color = colors.textPrimary)
                Surface(
                    color = (if (wsConnected) SuccessGreen else NeonCyan).copy(alpha = 0.14f),
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Text(
                        text = if (wsConnected) "WS :${uiState.backendConfig.wsPort}" else "Sync Ready",
                        fontFamily = JetBrainsMonoFontFamily,
                        fontSize = 10.sp,
                        color = if (wsConnected) SuccessGreen else NeonCyan,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                    )
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                IconButton(
                    onClick = { showNewMessageSheet = true },
                    modifier = Modifier
                        .size(48.dp)
                        .testTag("inbox_new_message_button")
                ) {
                    Icon(Icons.Filled.AddComment, contentDescription = stringResource(R.string.inbox_new_message), tint = colors.textPrimary)
                }
            }
        }

        if (!uiState.prefs.isLoggedIn || uiState.prefs.isGuest) {
            TikNpGlassCard(
                accentGlow = true,
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                        Text("Sign in to sync DMs & notifications", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                        Text("Real-time messaging and activity alerts require an active account.", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                    }
                    TextButton(
                        onClick = onOpenAuth,
                        modifier = Modifier.testTag("inbox_signin_button")
                    ) {
                        Text("Sign In", color = NeonCyan, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Activity / Notifications Banner Row
        TikNpGlassCard(
            accentGlow = uiState.unreadNotificationsCount > 0,
            onClick = onOpenNotifications,
            modifier = Modifier
                .padding(horizontal = 16.dp, vertical = 4.dp)
                .testTag("inbox_activity_banner")
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(Brush.linearGradient(listOf(NeonPink.copy(alpha = 0.25f), NeonCyan.copy(alpha = 0.2f)))),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Filled.Notifications, contentDescription = null, tint = NeonPink)
                }
                Spacer(Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text("Activity & Notifications", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                    Text("Likes, comments, new followers & LIVE alerts", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                }
                if (uiState.unreadNotificationsCount > 0) {
                    Surface(color = NeonPink, shape = CircleShape) {
                        Text(
                            text = uiState.unreadNotificationsCount.toString(),
                            fontFamily = JetBrainsMonoFontFamily,
                            color = Color.White,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                }
            }
        }

        // All / Unread filter chips
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            FilterChip(
                selected = !unreadOnly,
                onClick = { unreadOnly = false },
                label = { Text(stringResource(R.string.inbox_filter_all)) },
                modifier = Modifier.testTag("inbox_filter_all")
            )
            FilterChip(
                selected = unreadOnly,
                onClick = { unreadOnly = true },
                label = { Text("${stringResource(R.string.inbox_filter_unread)} (${uiState.unreadMessagesCount})") },
                modifier = Modifier.testTag("inbox_filter_unread")
            )
        }

        if (conversations.isEmpty()) {
            TikNpEmptyState(
                title = "No conversations",
                subtitle = if (unreadOnly) "All messages are read!" else "Start a conversation with a Nepal creator.",
                actionLabel = stringResource(R.string.inbox_new_message),
                onAction = { showNewMessageSheet = true }
            )
        } else {
            LazyColumn(
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(conversations, key = { it.id }) { conv ->
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = colors.bgSecondary,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, colors.border, RoundedCornerShape(16.dp))
                            .clickable {
                                viewModel.markConversationRead(conv.id)
                                onOpenChat(conv.id)
                            }
                            .testTag("conversation_row_${conv.id}")
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box {
                                CreatorAvatar(displayName = conv.peerName, size = 48.dp)
                                if (conv.isOnline) {
                                    Box(
                                        modifier = Modifier
                                            .size(12.dp)
                                            .align(Alignment.BottomEnd)
                                            .clip(CircleShape)
                                            .background(Color(0xFF22C55E))
                                            .border(2.dp, colors.bgSecondary, CircleShape)
                                    )
                                }
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(
                                        text = conv.peerName,
                                        style = MaterialTheme.typography.titleSmall,
                                        color = colors.textPrimary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    if (conv.isMuted) {
                                        Spacer(Modifier.width(6.dp))
                                        Icon(Icons.Filled.NotificationsOff, contentDescription = "Muted", tint = colors.textSecondary, modifier = Modifier.size(14.dp))
                                    }
                                }
                                Text(
                                    text = conv.lastMessage,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = if (conv.unreadCount > 0) colors.textPrimary else colors.textSecondary,
                                    fontWeight = if (conv.unreadCount > 0) FontWeight.SemiBold else FontWeight.Normal,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(conv.lastTimestampLabel, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    if (conv.unreadCount > 0) {
                                        Surface(color = NeonPink, shape = CircleShape) {
                                            Text(
                                                text = conv.unreadCount.toString(),
                                                color = Color.White,
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Bold,
                                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                            )
                                        }
                                    }
                                    IconButton(
                                        onClick = { viewModel.toggleMuteConversation(conv.id) },
                                        modifier = Modifier.size(36.dp)
                                    ) {
                                        Icon(
                                            imageVector = if (conv.isMuted) Icons.Filled.Notifications else Icons.Filled.NotificationsOff,
                                            contentDescription = "Mute toggle",
                                            tint = colors.textSecondary,
                                            modifier = Modifier.size(16.dp)
                                        )
                                    }
                                    IconButton(
                                        onClick = { viewModel.deleteConversation(conv.id) },
                                        modifier = Modifier.size(36.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Filled.DeleteOutline,
                                            contentDescription = "Delete conversation",
                                            tint = colors.textSecondary,
                                            modifier = Modifier.size(16.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        }
    }

    if (showNewMessageSheet) {
        ModalBottomSheet(
            onDismissRequest = { showNewMessageSheet = false },
            containerColor = colors.bgSecondary,
            contentColor = colors.textPrimary
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(16.dp)
            ) {
                Text("Start New Chat", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Spacer(Modifier.height(10.dp))
                uiState.creators.forEach { creator ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .clickable {
                                showNewMessageSheet = false
                                viewModel.openChatWithCreator(creator, onOpenChat)
                            }
                            .padding(vertical = 10.dp, horizontal = 8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        CreatorAvatar(displayName = creator.displayName, size = 40.dp)
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text(creator.displayName, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                            Text("@${creator.username}", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ChatThreadScreen(
    conversationId: String,
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit
) {
    val colors = LocalTikNpColors.current
    val conv = uiState.conversations.firstOrNull { it.id == conversationId }
    val messages by viewModel.observeMessages(conversationId).collectAsStateWithLifecycle(initialValue = emptyList())
    var draft by remember { mutableStateOf("") }

    LaunchedEffect(conversationId, uiState.prefs.isLoggedIn, uiState.prefs.isGuest) {
        if (uiState.prefs.isLoggedIn && !uiState.prefs.isGuest) {
            viewModel.syncConversationMessages(conversationId)
        }
        viewModel.markConversationRead(conversationId)
    }

    TikNpResponsiveContainer(maxWidth = 760.dp) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
        ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack, modifier = Modifier.testTag("chat_back_button")) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
            }
            CreatorAvatar(displayName = conv?.peerName ?: "Creator", size = 36.dp)
            Spacer(Modifier.width(10.dp))
            Column {
                Text(conv?.peerName ?: "Direct Message", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Text(
                    text = if (conv?.isOnline == true) "Online now" else "@${conv?.peerUsername ?: "creator"}",
                    style = MaterialTheme.typography.labelSmall,
                    color = if (conv?.isOnline == true) NeonCyan else colors.textSecondary
                )
            }
        }
        HorizontalDivider(color = colors.border)

        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            var lastDay: String? = null
            messages.forEach { msg ->
                val showDay = msg.dayGroup != lastDay
                lastDay = msg.dayGroup
                if (showDay) {
                    item(key = "day_${msg.id}") {
                        Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                            Surface(color = colors.bgTertiary, shape = RoundedCornerShape(10.dp)) {
                                Text(
                                    text = msg.dayGroup,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = colors.textSecondary,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                        }
                    }
                }
                item(key = msg.id) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = if (msg.senderIsMe) Alignment.End else Alignment.Start
                    ) {
                        Surface(
                            color = if (msg.senderIsMe) colors.accent else colors.bgSecondary,
                            shape = RoundedCornerShape(18.dp),
                            modifier = Modifier
                                .widthIn(max = 280.dp)
                                .then(if (!msg.senderIsMe) Modifier.border(1.dp, colors.border, RoundedCornerShape(18.dp)) else Modifier)
                        ) {
                            Text(
                                text = msg.text,
                                color = if (msg.senderIsMe) Color.White else colors.textPrimary,
                                style = MaterialTheme.typography.bodyMedium,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                            )
                        }
                        Spacer(Modifier.height(2.dp))
                        Text(msg.timestampLabel, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                    }
                }
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = draft,
                onValueChange = { draft = it },
                placeholder = { Text(stringResource(R.string.inbox_type_message)) },
                singleLine = true,
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier
                    .weight(1f)
                    .testTag("chat_message_input")
            )
            IconButton(
                onClick = {
                    viewModel.sendDirectMessage(conversationId, draft)
                    draft = ""
                },
                enabled = draft.isNotBlank(),
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(if (draft.isNotBlank()) colors.accent else colors.bgTertiary)
                    .testTag("chat_send_button")
            ) {
                Icon(
                    Icons.AutoMirrored.Filled.Send,
                    contentDescription = "Send",
                    tint = if (draft.isNotBlank()) Color.White else colors.textSecondary
                )
            }
        }
        }
    }
}

@Composable
fun NotificationsScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenCreatorProfile: (String) -> Unit,
    onOpenVideoDetail: (String) -> Unit = {},
    onOpenLiveRoom: (String) -> Unit = {}
) {
    val colors = LocalTikNpColors.current
    var selectedCategory by remember { mutableStateOf(NotificationCategory.ALL) }
    val notificationTargets by viewModel.notificationTargets.collectAsStateWithLifecycle()

    val items = remember(uiState.notifications, selectedCategory) {
        if (selectedCategory == NotificationCategory.ALL) {
            uiState.notifications
        } else {
            uiState.notifications.filter { it.category == selectedCategory }
        }
    }

    LaunchedEffect(uiState.prefs.isLoggedIn, uiState.prefs.isGuest) {
        if (uiState.prefs.isLoggedIn && !uiState.prefs.isGuest) {
            viewModel.syncInboxAndNotifications()
        }
    }

    TikNpResponsiveContainer(maxWidth = 760.dp) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
        ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("notifications_back")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                }
                Text(stringResource(R.string.notifications_title), style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
            }
            TextButton(
                onClick = { viewModel.markAllNotificationsRead() },
                modifier = Modifier.testTag("notifications_mark_all")
            ) {
                Icon(Icons.Filled.DoneAll, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(4.dp))
                Text(stringResource(R.string.notifications_mark_all))
            }
        }

        LazyRow(
            contentPadding = PaddingValues(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(NotificationCategory.entries) { category ->
                FilterChip(
                    selected = selectedCategory == category,
                    onClick = { selectedCategory = category },
                    label = { Text(category.label) }
                )
            }
        }

        Spacer(Modifier.height(8.dp))
        LazyColumn(
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            if (items.isEmpty()) {
                item {
                    TikNpEmptyState(
                        title = "All caught up",
                        subtitle = "No notifications in ${selectedCategory.label}."
                    )
                }
            } else {
                items(items, key = { it.id }) { item ->
                    val isFollowing = item.actorId in uiState.followingCreatorIds
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = if (item.isRead) colors.bgSecondary else colors.accent.copy(alpha = 0.09f),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, if (item.isRead) colors.border else colors.accent.copy(alpha = 0.4f), RoundedCornerShape(16.dp))
                            .clickable {
                                viewModel.markNotificationRead(item)
                                val target = notificationTargets[item.id]
                                when {
                                    target?.liveSessionId != null -> onOpenLiveRoom(target.liveSessionId)
                                    target?.postId != null -> onOpenVideoDetail(target.postId)
                                    item.category == NotificationCategory.LIVE -> {
                                        val liveSession = uiState.liveSessions.firstOrNull {
                                            it.hostId == item.actorId ||
                                                it.hostName.equals(item.actorName, ignoreCase = true)
                                        }
                                        if (liveSession != null) {
                                            onOpenLiveRoom(liveSession.id)
                                        } else {
                                            onOpenCreatorProfile(item.actorId)
                                        }
                                    }
                                    item.category == NotificationCategory.LIKES ||
                                    item.category == NotificationCategory.COMMENTS ||
                                    item.category == NotificationCategory.MENTIONS -> {
                                        val matchedPost = uiState.publishedPosts.firstOrNull { post ->
                                            val previewMatch = item.previewText?.takeIf { it.length >= 4 }?.let { snippet ->
                                                post.caption.contains(snippet.take(18), ignoreCase = true)
                                            } == true
                                            previewMatch || post.creatorId == item.actorId
                                        }
                                        if (matchedPost != null) {
                                            onOpenVideoDetail(matchedPost.id)
                                        } else {
                                            onOpenCreatorProfile(item.actorId)
                                        }
                                    }
                                    else -> onOpenCreatorProfile(item.actorId)
                                }
                            }
                            .testTag("notification_item_${item.id}")
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            CreatorAvatar(displayName = item.actorName, size = 44.dp)
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "${item.actorName} ${item.message}",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = colors.textPrimary
                                )
                                item.previewText?.let { preview ->
                                    Text(
                                        text = preview,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = colors.textSecondary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                Text(item.timeLabel, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                            }
                            if (item.category == NotificationCategory.FOLLOWERS) {
                                Button(
                                    onClick = { viewModel.toggleFollowCreator(item.actorId) },
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = if (isFollowing) colors.bgTertiary else NeonPink
                                    ),
                                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                                ) {
                                    Text(
                                        text = if (isFollowing) "Following" else "Follow Back",
                                        color = if (isFollowing) colors.textPrimary else Color.White,
                                        fontSize = 12.sp
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
        }
    }
}
