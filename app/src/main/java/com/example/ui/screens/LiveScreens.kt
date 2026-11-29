package com.example.ui.screens

import androidx.compose.foundation.Image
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.LiveTv
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.data.local.TikNpSeedData
import com.example.data.model.formatCompactCount
import com.example.data.model.genreCoverRes
import com.example.ui.components.CreatorAvatar
import com.example.ui.components.SendCoinsBottomSheet
import com.example.ui.components.TikNpVideoPlayer
import com.example.ui.components.VerifiedBadge
import com.example.ui.theme.CoinGold
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel

@Composable
fun LiveDiscoveryScreen(
    uiState: TikNpUiState,
    onBack: () -> Unit,
    onJoinRoom: (String) -> Unit,
    onGoLive: () -> Unit
) {
    val colors = LocalTikNpColors.current
    var selectedCategory by remember { mutableStateOf("For You") }

    val activeStreams = remember(uiState.liveSessions, selectedCategory) {
        uiState.liveSessions.filter { !it.isScheduled }.filter {
            selectedCategory == "For You" || it.category.equals(selectedCategory, ignoreCase = true)
        }
    }
    val scheduledStreams = remember(uiState.liveSessions) {
        uiState.liveSessions.filter { it.isScheduled }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.bgPrimary)
            .statusBarsPadding(),
        contentPadding = PaddingValues(bottom = 28.dp)
    ) {
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = onBack, modifier = Modifier.testTag("live_back_button")) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                    }
                    Text(stringResource(R.string.live_title), style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
                }
                Button(
                    onClick = onGoLive,
                    colors = ButtonDefaults.buttonColors(containerColor = NeonPink),
                    modifier = Modifier.testTag("live_discovery_go_live")
                ) {
                    Icon(Icons.Filled.Videocam, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Go LIVE", fontWeight = FontWeight.Bold)
                }
            }
        }

        // Hero Banner
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .height(176.dp)
                    .clip(RoundedCornerShape(20.dp))
                    .clickable { activeStreams.firstOrNull()?.let { onJoinRoom(it.id) } }
            ) {
                Image(
                    painter = painterResource(id = R.drawable.img_live_portal),
                    contentDescription = "TikNP LIVE Stage",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Brush.verticalGradient(listOf(Color.Black.copy(alpha = 0.25f), Color.Black.copy(alpha = 0.8f))))
                )
                Column(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .padding(16.dp)
                ) {
                    Surface(color = NeonPink, shape = RoundedCornerShape(6.dp)) {
                        Text(
                            text = stringResource(R.string.live_featured),
                            color = Color.White,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = uiState.liveSessions.first().title,
                        color = Color.White,
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 2
                    )
                    Text(
                        text = "Tap to enter LIVE Stage • Send gifts & chat in real time",
                        color = Color.White.copy(alpha = 0.78f),
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
            Spacer(Modifier.height(14.dp))
        }

        // Category Chips
        item {
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(TikNpSeedData.liveCategories) { category ->
                    FilterChip(
                        selected = selectedCategory == category,
                        onClick = { selectedCategory = category },
                        label = { Text(category) }
                    )
                }
            }
            Spacer(Modifier.height(12.dp))
        }

        items(activeStreams, key = { it.id }) { stream ->
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = colors.bgSecondary,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 6.dp)
                    .border(1.dp, colors.border, RoundedCornerShape(18.dp))
                    .clickable { onJoinRoom(stream.id) }
                    .testTag("live_stream_card_${stream.id}")
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(88.dp)
                            .clip(RoundedCornerShape(14.dp))
                    ) {
                        Image(
                            painter = painterResource(id = genreCoverRes(stream.genreKey)),
                            contentDescription = stream.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                        Surface(
                            color = NeonPink,
                            shape = RoundedCornerShape(4.dp),
                            modifier = Modifier
                                .padding(6.dp)
                                .align(Alignment.TopStart)
                        ) {
                            Text(
                                "LIVE",
                                color = Color.White,
                                fontSize = 9.sp,
                                fontWeight = FontWeight.ExtraBold,
                                modifier = Modifier.padding(horizontal = 5.dp, vertical = 1.dp)
                            )
                        }
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = stream.title,
                            style = MaterialTheme.typography.titleSmall,
                            color = colors.textPrimary,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                        Spacer(Modifier.height(4.dp))
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = "@${stream.hostUsername}",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textSecondary
                            )
                            if (stream.hostVerified) {
                                Spacer(Modifier.width(4.dp))
                                VerifiedBadge()
                            }
                        }
                        Spacer(Modifier.height(6.dp))
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Filled.People, contentDescription = null, tint = NeonCyan, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(formatCompactCount(stream.viewerCount), style = MaterialTheme.typography.labelSmall, color = colors.textPrimary)
                            }
                            Surface(color = colors.bgTertiary, shape = RoundedCornerShape(6.dp)) {
                                Text(
                                    stream.category,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = colors.textSecondary,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                                )
                            }
                        }
                    }
                }
            }
        }

        if (scheduledStreams.isNotEmpty()) {
            item {
                Spacer(Modifier.height(14.dp))
                SectionHeader(title = stringResource(R.string.live_upcoming))
            }
            items(scheduledStreams, key = { it.id }) { stream ->
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = colors.bgSecondary,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 6.dp)
                        .border(1.dp, colors.border, RoundedCornerShape(16.dp))
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        CreatorAvatar(displayName = stream.hostName, size = 44.dp)
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(stream.title, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Filled.Schedule, contentDescription = null, tint = NeonCyan, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(stream.scheduledTimeLabel ?: "Soon", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun LiveRoomScreen(
    sessionId: String,
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenRecharge: () -> Unit
) {
    val session = uiState.liveSessions.firstOrNull { it.id == sessionId } ?: uiState.liveSessions.first()
    val liveChatsMap by viewModel.liveChats.collectAsStateWithLifecycle()
    val goalProgressMap by viewModel.liveGoalProgress.collectAsStateWithLifecycle()
    val messages = liveChatsMap[session.id].orEmpty()
    val goalCurrent = goalProgressMap[session.id] ?: session.giftGoalCurrent

    var chatInput by remember { mutableStateOf("") }
    var heartCount by remember { mutableIntStateOf(0) }
    var showGiftSheet by remember { mutableStateOf(false) }

    val isFollowing = session.hostId in uiState.followingCreatorIds

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
    ) {
        TikNpVideoPlayer(
            videoUri = null,
            fallbackCoverRes = genreCoverRes(session.genreKey),
            isActive = !showGiftSheet,
            isMuted = false,
            isPausedByUser = false,
            modifier = Modifier.fillMaxSize()
        )

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        listOf(
                            Color.Black.copy(alpha = 0.55f),
                            Color.Transparent,
                            Color.Black.copy(alpha = 0.85f)
                        )
                    )
                )
        )

        // Top host bar + gift goal
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 12.dp, vertical = 8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .clip(RoundedCornerShape(24.dp))
                        .background(Color.Black.copy(alpha = 0.5f))
                        .padding(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    CreatorAvatar(displayName = session.hostName, size = 34.dp, isLive = true)
                    Spacer(Modifier.width(8.dp))
                    Column {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(session.hostName, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            if (session.hostVerified) {
                                Spacer(Modifier.width(4.dp))
                                VerifiedBadge()
                            }
                        }
                        Text("${formatCompactCount(session.viewerCount + heartCount)} viewers", color = Color.White.copy(alpha = 0.75f), fontSize = 11.sp)
                    }
                    Spacer(Modifier.width(8.dp))
                    Surface(
                        color = if (isFollowing) Color.White.copy(alpha = 0.2f) else NeonPink,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .clickable { viewModel.toggleFollowCreator(session.hostId) }
                            .testTag("live_follow_host")
                    ) {
                        Text(
                            text = if (isFollowing) "Following" else "Follow",
                            color = Color.White,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                }

                IconButton(
                    onClick = onBack,
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(Color.Black.copy(alpha = 0.5f))
                        .testTag("live_room_close")
                ) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Leave LIVE", tint = Color.White)
                }
            }

            Spacer(Modifier.height(10.dp))
            Surface(
                color = Color.Black.copy(alpha = 0.48f),
                shape = RoundedCornerShape(12.dp)
            ) {
                Column(modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(stringResource(R.string.live_goal_label), color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                        Text("$goalCurrent / ${session.giftGoalTarget} 🪙", color = CoinGold, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(5.dp))
                    LinearProgressIndicator(
                        progress = { (goalCurrent.toFloat() / session.giftGoalTarget.coerceAtLeast(1)).coerceIn(0f, 1f) },
                        color = NeonPink,
                        trackColor = Color.White.copy(alpha = 0.2f),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(3.dp))
                    )
                }
            }
        }

        // Bottom live chat + gift + heart controls
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 12.dp, vertical = 10.dp)
        ) {
            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(190.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                items(messages, key = { it.id }) { msg ->
                    Surface(
                        color = if (msg.isGift) NeonPink.copy(alpha = 0.35f) else Color.Black.copy(alpha = 0.45f),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "@${msg.senderName}",
                                color = if (msg.isGift) CoinGold else NeonCyan,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp
                            )
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = if (msg.giftEmoji != null) "${msg.message} ${msg.giftEmoji}" else msg.message,
                                color = Color.White,
                                fontSize = 12.sp
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = chatInput,
                    onValueChange = { chatInput = it },
                    placeholder = { Text(stringResource(R.string.live_chat_hint), color = Color.White.copy(alpha = 0.65f)) },
                    singleLine = true,
                    shape = RoundedCornerShape(24.dp),
                    modifier = Modifier
                        .weight(1f)
                        .testTag("live_chat_input")
                )
                IconButton(
                    onClick = {
                        viewModel.sendLiveChatMessage(session.id, chatInput)
                        chatInput = ""
                    },
                    enabled = chatInput.isNotBlank(),
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .background(if (chatInput.isNotBlank()) NeonPink else Color.White.copy(alpha = 0.2f))
                        .testTag("live_chat_send")
                ) {
                    Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send chat", tint = Color.White)
                }
                IconButton(
                    onClick = { showGiftSheet = true },
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .background(CoinGold)
                        .testTag("live_send_gift_button")
                ) {
                    Icon(Icons.Filled.CardGiftcard, contentDescription = "Send gift", tint = Color(0xFF1A1200))
                }
                IconButton(
                    onClick = { heartCount++ },
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .background(NeonPink)
                        .testTag("live_heart_reaction")
                ) {
                    Icon(Icons.Filled.Favorite, contentDescription = "Send heart", tint = Color.White)
                }
            }
        }
    }

    if (showGiftSheet) {
        SendCoinsBottomSheet(
            recipientUsername = session.hostUsername,
            coinBalance = uiState.prefs.coinBalance,
            gifts = uiState.giftCatalog,
            onSendGift = { gift ->
                viewModel.sendGift(
                    gift = gift,
                    recipientUsername = session.hostUsername,
                    liveSessionId = session.id,
                    onInsufficientCoins = onOpenRecharge
                )
            },
            onGoToRecharge = onOpenRecharge,
            onDismiss = { showGiftSheet = false }
        )
    }
}

@Composable
fun GoLivePreviewScreen(
    onBack: () -> Unit,
    onStartDemoStream: () -> Unit
) {
    val colors = LocalTikNpColors.current
    var streamTitle by remember { mutableStateOf("Kathmandu Rooftop Hangout ✨") }
    var selectedCategory by remember { mutableStateOf("Music") }
    var isLivePreviewActive by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.bgPrimary)
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack, modifier = Modifier.testTag("go_live_back")) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
            }
            Text("Go LIVE Studio", style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
        }

        Spacer(Modifier.height(12.dp))
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(220.dp)
                .clip(RoundedCornerShape(20.dp))
        ) {
            Image(
                painter = painterResource(id = R.drawable.img_live_portal),
                contentDescription = "Broadcast preview",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
            Surface(
                color = if (isLivePreviewActive) NeonPink else Color.Black.copy(alpha = 0.65f),
                shape = RoundedCornerShape(8.dp),
                modifier = Modifier.padding(12.dp)
            ) {
                Text(
                    text = if (isLivePreviewActive) "ON AIR (Local Preview)" else "READY TO BROADCAST",
                    color = Color.White,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                )
            }
        }

        Spacer(Modifier.height(16.dp))
        OutlinedTextField(
            value = streamTitle,
            onValueChange = { streamTitle = it },
            label = { Text("Stream Title") },
            singleLine = true,
            modifier = Modifier
                .fillMaxWidth()
                .testTag("go_live_title_input")
        )

        Spacer(Modifier.height(12.dp))
        Text("Category", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
        Spacer(Modifier.height(8.dp))
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(TikNpSeedData.liveCategories.drop(1)) { cat ->
                FilterChip(
                    selected = selectedCategory == cat,
                    onClick = { selectedCategory = cat },
                    label = { Text(cat) }
                )
            }
        }

        Spacer(Modifier.height(14.dp))
        Surface(
            color = colors.bgSecondary,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, colors.border, RoundedCornerShape(14.dp))
        ) {
            Text(
                text = "TODO: Connect WebRTC / MediaMTX WHIP ingest pipeline for live camera streaming.",
                style = MaterialTheme.typography.bodySmall,
                color = colors.textSecondary,
                modifier = Modifier.padding(12.dp)
            )
        }

        Spacer(Modifier.weight(1f))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedButton(
                onClick = { isLivePreviewActive = !isLivePreviewActive },
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
                    .testTag("toggle_live_preview_button")
            ) {
                Text(if (isLivePreviewActive) "End Preview" else "Test Stage")
            }
            Button(
                onClick = onStartDemoStream,
                colors = ButtonDefaults.buttonColors(containerColor = NeonPink),
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
                    .testTag("enter_live_room_button")
            ) {
                Icon(Icons.Filled.LiveTv, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Open Room", fontWeight = FontWeight.Bold)
            }
        }
    }
}
