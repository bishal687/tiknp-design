package com.example.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Dns
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.LiveTv
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.ui.graphics.Brush
import com.example.ui.theme.AuroraOrange
import com.example.ui.theme.ElectricViolet
import com.example.ui.theme.NeonCyan
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.data.model.GiftItem
import com.example.data.model.PostComment
import com.example.data.model.VideoPost
import com.example.data.remote.PortHealthStatus
import com.example.ui.theme.CoinGold
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonPink
import com.example.ui.viewmodel.TikNpViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CommentsBottomSheet(
    post: VideoPost,
    viewModel: TikNpViewModel,
    onDismiss: () -> Unit
) {
    val colors = LocalTikNpColors.current
    val comments by viewModel.observeComments(post.id).collectAsStateWithLifecycle(initialValue = emptyList())
    var commentText by remember { mutableStateOf("") }
    var replyTarget by remember { mutableStateOf<PostComment?>(null) }
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)

    LaunchedEffect(post.id) {
        viewModel.syncPostComments(post.id)
    }

    val topLevel = remember(comments) { comments.filter { it.parentCommentId == null } }
    val repliesByParent = remember(comments) {
        comments.filter { it.parentCommentId != null }.groupBy { it.parentCommentId }
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = colors.bgSecondary,
        contentColor = colors.textPrimary
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "${comments.size} Comments",
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.textPrimary
                )
                IconButton(onClick = onDismiss, modifier = Modifier.testTag("close_comments_sheet")) {
                    Icon(Icons.Filled.Close, contentDescription = "Close comments", tint = colors.textSecondary)
                }
            }
            HorizontalDivider(color = colors.border)

            if (topLevel.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(200.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "No comments yet. Start the conversation!",
                        color = colors.textSecondary,
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
            } else {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 200.dp, max = 380.dp),
                    contentPadding = PaddingValues(vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    items(topLevel, key = { it.id }) { comment ->
                        CommentRow(
                            comment = comment,
                            onLike = { viewModel.toggleLikeComment(comment.id) },
                            onReply = { replyTarget = comment }
                        )
                        val replies = repliesByParent[comment.id].orEmpty()
                        replies.forEach { reply ->
                            Spacer(Modifier.height(8.dp))
                            CommentRow(
                                comment = reply,
                                onLike = { viewModel.toggleLikeComment(reply.id) },
                                onReply = { replyTarget = comment },
                                modifier = Modifier.padding(start = 36.dp)
                            )
                        }
                    }
                }
            }

            replyTarget?.let { target ->
                Surface(
                    color = colors.bgTertiary,
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 8.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Replying to @${target.authorUsername}",
                            style = MaterialTheme.typography.labelMedium,
                            color = colors.accent
                        )
                        Text(
                            text = "Cancel",
                            style = MaterialTheme.typography.labelMedium,
                            color = colors.textSecondary,
                            modifier = Modifier.clickable { replyTarget = null }
                        )
                    }
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = commentText,
                    onValueChange = { commentText = it },
                    placeholder = { Text("Add a comment…") },
                    singleLine = true,
                    shape = RoundedCornerShape(24.dp),
                    modifier = Modifier
                        .weight(1f)
                        .testTag("comment_input")
                )
                IconButton(
                    onClick = {
                        viewModel.addComment(post.id, commentText, replyTarget?.id)
                        commentText = ""
                        replyTarget = null
                    },
                    enabled = commentText.isNotBlank(),
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .background(if (commentText.isNotBlank()) colors.accent else colors.bgTertiary)
                        .testTag("send_comment_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.Send,
                        contentDescription = "Send comment",
                        tint = if (commentText.isNotBlank()) Color.White else colors.textSecondary
                    )
                }
            }
        }
    }
}

@Composable
private fun CommentRow(
    comment: PostComment,
    onLike: () -> Unit,
    onReply: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = LocalTikNpColors.current
    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.Top
    ) {
        CreatorAvatar(displayName = comment.authorName, size = 34.dp)
        Spacer(Modifier.width(10.dp))
        Column(modifier = Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = comment.authorName,
                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                    color = colors.textPrimary
                )
                Spacer(Modifier.width(6.dp))
                Text(
                    text = comment.createdAtLabel,
                    style = MaterialTheme.typography.labelSmall,
                    color = colors.textSecondary
                )
            }
            Spacer(Modifier.height(2.dp))
            Text(
                text = comment.text,
                style = MaterialTheme.typography.bodyMedium,
                color = colors.textPrimary
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Reply",
                style = MaterialTheme.typography.labelSmall,
                color = colors.textSecondary,
                modifier = Modifier
                    .clickable(onClick = onReply)
                    .padding(vertical = 2.dp)
            )
        }
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .clickable(onClick = onLike)
                .padding(horizontal = 6.dp, vertical = 2.dp)
        ) {
            Icon(
                imageVector = if (comment.isLiked) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder,
                contentDescription = "Like comment",
                tint = if (comment.isLiked) NeonPink else colors.textSecondary,
                modifier = Modifier.size(18.dp)
            )
            Text(
                text = comment.likesCount.toString(),
                style = MaterialTheme.typography.labelSmall,
                color = colors.textSecondary
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SendCoinsBottomSheet(
    recipientUsername: String,
    coinBalance: Int,
    gifts: List<GiftItem>,
    onSendGift: (GiftItem) -> Unit,
    onGoToRecharge: () -> Unit,
    onDismiss: () -> Unit
) {
    val colors = LocalTikNpColors.current
    var selectedGift by remember { mutableStateOf(gifts.firstOrNull()) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = colors.bgSecondary,
        contentColor = colors.textPrimary
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Send Gift to @$recipientUsername",
                        style = MaterialTheme.typography.titleMedium,
                        color = colors.textPrimary
                    )
                    Text(
                        text = "Balance: $coinBalance coins",
                        style = MaterialTheme.typography.bodySmall,
                        color = CoinGold
                    )
                }
                OutlinedButton(
                    onClick = {
                        onDismiss()
                        onGoToRecharge()
                    },
                    modifier = Modifier.testTag("sheet_recharge_button")
                ) {
                    Text("Recharge")
                }
            }

            Spacer(Modifier.height(12.dp))
            LazyVerticalGrid(
                columns = GridCells.Fixed(3),
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 280.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(gifts, key = { it.id }) { gift ->
                    val isSelected = selectedGift?.id == gift.id
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = if (isSelected) colors.accent.copy(alpha = 0.16f) else colors.bgTertiary,
                        modifier = Modifier
                            .border(
                                width = if (isSelected) 1.5.dp else 1.dp,
                                color = if (isSelected) colors.accent else colors.border,
                                shape = RoundedCornerShape(14.dp)
                            )
                            .clickable { selectedGift = gift }
                            .testTag("gift_pick_${gift.id}")
                    ) {
                        Column(
                            modifier = Modifier.padding(10.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text(gift.emoji, fontSize = 28.sp)
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = gift.name,
                                style = MaterialTheme.typography.labelSmall,
                                color = colors.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "${gift.coinCost} 🪙",
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = CoinGold
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(14.dp))
            Button(
                onClick = {
                    selectedGift?.let {
                        onSendGift(it)
                        onDismiss()
                    }
                },
                enabled = selectedGift != null,
                colors = ButtonDefaults.buttonColors(containerColor = colors.accent),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("confirm_send_gift_button")
            ) {
                val label = selectedGift?.let { "Send ${it.emoji} ${it.name} (${it.coinCost} coins)" } ?: "Select a Gift"
                Text(label, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(8.dp))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MoreMenuBottomSheet(
    themeKey: String,
    coinBalance: Int,
    unreadNotifications: Int,
    backendHost: String,
    portStatuses: List<PortHealthStatus>,
    onSelectTheme: (String) -> Unit,
    onNavigateLive: () -> Unit,
    onNavigateGoLive: () -> Unit,
    onNavigateBackend: () -> Unit,
    onNavigateNotifications: () -> Unit,
    onNavigateWallet: () -> Unit,
    onNavigateGifts: () -> Unit,
    onNavigateEarnings: () -> Unit,
    onNavigateStudio: () -> Unit,
    onNavigateSettings: () -> Unit,
    onNavigateAuth: () -> Unit,
    onDismiss: () -> Unit
) {
    val colors = LocalTikNpColors.current
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = colors.bgSecondary,
        contentColor = colors.textPrimary
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                TikNpWordmark()
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    BackendHealthBadge(
                        host = backendHost,
                        portStatuses = portStatuses,
                        onClick = {
                            onDismiss()
                            onNavigateBackend()
                        },
                        modifier = Modifier.testTag("more_backend_badge")
                    )
                    Surface(
                        color = colors.bgTertiary,
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier.clickable {
                            onDismiss()
                            onNavigateWallet()
                        }
                    ) {
                        Text(
                            text = "$coinBalance 🪙",
                            style = MaterialTheme.typography.labelMedium,
                            color = CoinGold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                        )
                    }
                }
            }

            Spacer(Modifier.height(14.dp))
            Text(
                text = "Appearance",
                style = MaterialTheme.typography.labelMedium,
                color = colors.textSecondary
            )
            Spacer(Modifier.height(8.dp))
            ThemeSelectorRow(selectedKey = themeKey, onSelect = onSelectTheme)

            Spacer(Modifier.height(14.dp))
            HorizontalDivider(color = colors.border)
            Spacer(Modifier.height(8.dp))

            MoreActionItem(Icons.Filled.LiveTv, "LIVE Discovery", "Watch active Nepal streams", "more_live") {
                onDismiss(); onNavigateLive()
            }
            MoreActionItem(Icons.Filled.Videocam, "Go LIVE Studio", "Start WebRTC WHIP live broadcast", "more_go_live") {
                onDismiss(); onNavigateGoLive()
            }
            MoreActionItem(Icons.Filled.Dns, "Backend & MediaMTX Ports", "Probe & configure all 8 server ports", "more_backend_hub") {
                onDismiss(); onNavigateBackend()
            }
            MoreActionItem(
                Icons.Filled.Notifications,
                "Activity & Notifications",
                if (unreadNotifications > 0) "$unreadNotifications unread updates" else "All caught up",
                "more_notifications"
            ) {
                onDismiss(); onNavigateNotifications()
            }
            MoreActionItem(Icons.Filled.AccountBalanceWallet, "Coin Wallet & Khalti/eSewa", "$coinBalance coins available", "more_wallet") {
                onDismiss(); onNavigateWallet()
            }
            MoreActionItem(Icons.Filled.CardGiftcard, "Gift Catalog", "Browse rarity gifts & history", "more_gifts") {
                onDismiss(); onNavigateGifts()
            }
            MoreActionItem(Icons.Filled.MonetizationOn, "Creator Earnings", "Revenue & policy status", "more_earnings") {
                onDismiss(); onNavigateEarnings()
            }
            MoreActionItem(Icons.Filled.BarChart, "Creator Studio", "Analytics & top videos", "more_studio") {
                onDismiss(); onNavigateStudio()
            }
            MoreActionItem(Icons.Filled.Settings, "Settings & Privacy", "Account, privacy & language", "more_settings") {
                onDismiss(); onNavigateSettings()
            }
            MoreActionItem(Icons.Filled.Person, "Account & Sign In", "Manage demo/guest session", "more_auth") {
                onDismiss(); onNavigateAuth()
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
private fun MoreActionItem(
    icon: ImageVector,
    title: String,
    subtitle: String,
    tag: String,
    onClick: () -> Unit
) {
    val colors = LocalTikNpColors.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp, horizontal = 8.dp)
            .testTag(tag),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            modifier = Modifier
                .size(40.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(colors.bgTertiary),
            contentAlignment = Alignment.Center
        ) {
            Icon(icon, contentDescription = title, tint = colors.accent, modifier = Modifier.size(20.dp))
        }
        Spacer(Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.SemiBold), color = colors.textPrimary)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CreateMenuBottomSheet(
    isSignedIn: Boolean,
    onCreateShort: () -> Unit,
    onGoLive: () -> Unit,
    onOpenAuth: () -> Unit,
    onDismiss: () -> Unit
) {
    val colors = LocalTikNpColors.current
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = colors.bgSecondary,
        contentColor = colors.textPrimary
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 18.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Create",
                        style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                        color = colors.textPrimary
                    )
                    Text(
                        text = "Choose how you want to share on TikNP",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textSecondary
                    )
                }
                IconButton(
                    onClick = onDismiss,
                    modifier = Modifier
                        .size(48.dp)
                        .testTag("create_menu_close")
                ) {
                    Icon(Icons.Filled.Close, contentDescription = "Close create menu", tint = colors.textSecondary)
                }
            }

            CreateMenuOptionCard(
                icon = Icons.Filled.Videocam,
                title = "Create Short",
                subtitle = "Record or upload a video",
                gradient = listOf(NeonPink, ElectricViolet),
                tag = "create_menu_short_button",
                onClick = {
                    onDismiss()
                    onCreateShort()
                }
            )

            CreateMenuOptionCard(
                icon = Icons.Filled.LiveTv,
                title = "Go LIVE",
                subtitle = "Start a live broadcast",
                gradient = listOf(AuroraOrange, NeonPink),
                tag = "create_menu_live_button",
                onClick = {
                    onDismiss()
                    onGoLive()
                }
            )

            if (!isSignedIn) {
                Surface(
                    color = colors.bgTertiary,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, colors.border, RoundedCornerShape(14.dp))
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Filled.Lock, contentDescription = null, tint = NeonCyan, modifier = Modifier.size(18.dp))
                            Text(
                                text = "Sign in to publish shorts or start a LIVE stream.",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textSecondary
                            )
                        }
                        OutlinedButton(
                            onClick = {
                                onDismiss()
                                onOpenAuth()
                            },
                            modifier = Modifier.testTag("create_menu_auth_button")
                        ) {
                            Text("Sign In")
                        }
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
        }
    }
}

@Composable
private fun CreateMenuOptionCard(
    icon: ImageVector,
    title: String,
    subtitle: String,
    gradient: List<Color>,
    tag: String,
    onClick: () -> Unit
) {
    val colors = LocalTikNpColors.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.98f else 1f,
        animationSpec = spring(stiffness = 500f),
        label = "createCardScale"
    )
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = colors.bgTertiary,
        tonalElevation = 2.dp,
        modifier = Modifier
            .scale(scale)
            .fillMaxWidth()
            .border(
                width = 1.dp,
                brush = Brush.horizontalGradient(listOf(gradient.first().copy(alpha = 0.45f), colors.border)),
                shape = RoundedCornerShape(18.dp)
            )
            .clip(RoundedCornerShape(18.dp))
            .clickable(interactionSource = interactionSource, indication = androidx.compose.material3.ripple(), onClick = onClick)
            .testTag(tag)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(52.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Brush.linearGradient(gradient)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = title, tint = Color.White, modifier = Modifier.size(26.dp))
            }
            Spacer(Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = colors.textPrimary
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.textSecondary
                )
            }
            Icon(
                imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                contentDescription = null,
                tint = colors.textSecondary
            )
        }
    }
}
