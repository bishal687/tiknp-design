package com.example.ui.screens

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.material.icons.filled.Cameraswitch
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.Dns
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.LiveTv
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MicOff
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.StopCircle
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.data.local.TikNpSeedData
import com.example.data.model.formatCompactCount
import com.example.data.model.genreCoverRes
import com.example.data.remote.WebRtcConnectionState
import com.example.ui.components.CreatorAvatar
import com.example.ui.components.LivePulseBadge
import com.example.ui.components.SendCoinsBottomSheet
import com.example.ui.components.SupportersBottomSheet
import com.example.ui.components.TikNpAuroraBackdrop
import com.example.ui.components.TikNpCameraPreview
import com.example.ui.components.TikNpGlassCard
import com.example.ui.components.TikNpGradientButton
import com.example.ui.components.TikNpVideoPlayer
import com.example.ui.components.TikNpWebRtcSurface
import com.example.ui.components.VerifiedBadge
import com.example.ui.theme.AuroraOrange
import com.example.ui.theme.CoinGold
import com.example.ui.theme.ElectricViolet
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.SuccessGreen
import com.example.ui.theme.WarningAmber
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel

@Composable
fun LiveDiscoveryScreen(
    uiState: TikNpUiState,
    onBack: () -> Unit,
    onRefresh: () -> Unit = {},
    onJoinRoom: (String) -> Unit,
    onGoLive: () -> Unit
) {
    val colors = LocalTikNpColors.current
    var selectedCategory by remember { mutableStateOf("For You") }

    LaunchedEffect(Unit) {
        onRefresh()
    }

    val activeStreams = remember(uiState.liveSessions, selectedCategory) {
        uiState.liveSessions.filter { !it.isScheduled }.filter {
            selectedCategory == "For You" || it.category.equals(selectedCategory, ignoreCase = true)
        }
    }
    val scheduledStreams = remember(uiState.liveSessions) {
        uiState.liveSessions.filter { it.isScheduled }
    }

    TikNpAuroraBackdrop(
        contentAlignment = Alignment.TopCenter
    ) {
        LazyColumn(
            modifier = Modifier
                .widthIn(max = 680.dp)
                .fillMaxSize()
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
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        IconButton(
                            onClick = onBack,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .testTag("live_back_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                        }
                        Column {
                            Text(stringResource(R.string.live_title), style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
                            Text(
                                text = "MediaMTX WebRTC :${uiState.backendConfig.webrtcPort} • HLS :${uiState.backendConfig.hlsPort}",
                                fontFamily = JetBrainsMonoFontFamily,
                                fontSize = 10.sp,
                                color = NeonCyan
                            )
                        }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        IconButton(
                            onClick = onRefresh,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .testTag("live_refresh_button")
                        ) {
                            Icon(Icons.Filled.Refresh, contentDescription = "Refresh LIVE streams", tint = colors.textSecondary)
                        }
                        TikNpGradientButton(
                            text = "Go LIVE",
                            icon = Icons.Filled.Videocam,
                            gradientColors = listOf(NeonPink, AuroraOrange),
                            onClick = onGoLive,
                            modifier = Modifier
                                .width(114.dp)
                                .testTag("live_discovery_go_live")
                        )
                    }
                }
            }

            // Hero Banner
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp)
                        .height(184.dp)
                        .clip(RoundedCornerShape(22.dp))
                        .border(
                            1.5.dp,
                            Brush.linearGradient(listOf(NeonPink.copy(alpha = 0.65f), NeonCyan.copy(alpha = 0.55f))),
                            RoundedCornerShape(22.dp)
                        )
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
                            .background(Brush.verticalGradient(listOf(Color.Black.copy(alpha = 0.25f), Color.Black.copy(alpha = 0.84f))))
                    )
                    Column(
                        modifier = Modifier
                            .align(Alignment.BottomStart)
                            .padding(16.dp)
                    ) {
                        LivePulseBadge(label = stringResource(R.string.live_featured))
                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = uiState.liveSessions.firstOrNull()?.title ?: "TikNP LIVE Arena",
                            color = Color.White,
                            style = MaterialTheme.typography.titleMedium,
                            maxLines = 2
                        )
                        Text(
                            text = "NestJS token auth • MediaMTX WHEP/HLS • 16-participant stage",
                            color = Color.White.copy(alpha = 0.8f),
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
                TikNpGlassCard(
                    accentGlow = stream.isBackendLive,
                    onClick = { onJoinRoom(stream.id) },
                    modifier = Modifier
                        .padding(horizontal = 16.dp, vertical = 6.dp)
                        .testTag("live_stream_card_${stream.id}")
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(90.dp)
                                .clip(RoundedCornerShape(14.dp))
                        ) {
                            Image(
                                painter = painterResource(id = genreCoverRes(stream.genreKey)),
                                contentDescription = stream.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                            LivePulseBadge(
                                label = if (stream.hostId == TikNpSeedData.MY_USER_ID) "YOUR LIVE" else "LIVE",
                                modifier = Modifier
                                    .padding(6.dp)
                                    .align(Alignment.TopStart)
                            )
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
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Filled.People, contentDescription = null, tint = NeonCyan, modifier = Modifier.size(14.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text(
                                        text = formatCompactCount(stream.viewerCount),
                                        fontFamily = JetBrainsMonoFontFamily,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = colors.textPrimary
                                    )
                                }
                                Surface(color = colors.bgTertiary, shape = RoundedCornerShape(6.dp)) {
                                    Text(
                                        text = "${stream.participants.size.coerceAtLeast(1)}/${stream.maxParticipants}",
                                        fontFamily = JetBrainsMonoFontFamily,
                                        fontSize = 10.sp,
                                        color = NeonCyan,
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                    )
                                }
                                Surface(
                                    color = if (stream.isBackendLive) SuccessGreen.copy(alpha = 0.16f) else WarningAmber.copy(alpha = 0.16f),
                                    shape = RoundedCornerShape(6.dp)
                                ) {
                                    Text(
                                        text = if (stream.isBackendLive) "WHEP" else "PREVIEW",
                                        fontFamily = JetBrainsMonoFontFamily,
                                        fontSize = 9.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (stream.isBackendLive) SuccessGreen else WarningAmber,
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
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
                    TikNpGlassCard(
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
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
}

@Composable
fun LiveRoomScreen(
    sessionId: String,
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenRecharge: () -> Unit,
    onOpenAuth: () -> Unit = {}
) {
    val session = uiState.liveSessions.firstOrNull { it.id == sessionId } ?: uiState.liveSessions.first()
    val isHostMode = session.hostId == TikNpSeedData.MY_USER_ID
    val liveChatsMap by viewModel.liveChats.collectAsStateWithLifecycle()
    val goalProgressMap by viewModel.liveGoalProgress.collectAsStateWithLifecycle()
    val supportersMap by viewModel.liveSupporters.collectAsStateWithLifecycle()
    val webRtcState by viewModel.webRtcState.collectAsStateWithLifecycle()
    val webRtcDetail by viewModel.webRtcDetail.collectAsStateWithLifecycle()
    val wsConnected by viewModel.wsConnected.collectAsStateWithLifecycle()
    val liveStageState by viewModel.liveStageUiState.collectAsStateWithLifecycle()
    val participantTrackVersions by viewModel.participantTrackVersions.collectAsStateWithLifecycle()

    val messages = liveChatsMap[session.id].orEmpty()
    val goalCurrent = goalProgressMap[session.id] ?: session.giftGoalCurrent
    val supporters = supportersMap[session.id].orEmpty()

    var chatInput by remember { mutableStateOf("") }
    var heartCount by remember { mutableIntStateOf(0) }
    var showGiftSheet by remember { mutableStateOf(false) }
    var showSupportersSheet by remember { mutableStateOf(false) }
    var showStageRosterDialog by remember { mutableStateOf(false) }
    var showEndDialog by remember { mutableStateOf(false) }
    var useFrontCamera by remember { mutableStateOf(true) }
    var micMuted by remember { mutableStateOf(false) }

    val isFollowing = session.hostId in uiState.followingCreatorIds

    LaunchedEffect(session.id) {
        if (!isHostMode) {
            viewModel.joinLiveRoomAsViewer(session)
        }
    }

    DisposableEffect(session.id) {
        onDispose {
            viewModel.leaveLiveRoom(session.id)
        }
    }

    val useWebRtcVideo = webRtcState == WebRtcConnectionState.SIGNALING ||
        webRtcState == WebRtcConnectionState.ICE_CHECKING ||
        webRtcState == WebRtcConnectionState.CONNECTED

    val useHlsPlayback = webRtcState == WebRtcConnectionState.HLS_FALLBACK && !session.hlsUrl.isNullOrBlank()

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
    ) {
        when {
            useWebRtcVideo -> {
                TikNpWebRtcSurface(
                    engine = viewModel.webRtcEngine,
                    mirror = (isHostMode || liveStageState.isOnStageAsGuest) && useFrontCamera,
                    modifier = Modifier.fillMaxSize()
                )
            }
            isHostMode || liveStageState.isOnStageAsGuest -> {
                TikNpCameraPreview(
                    useFrontCamera = useFrontCamera,
                    enableVideoCapture = false,
                    modifier = Modifier.fillMaxSize()
                )
            }
            useHlsPlayback -> {
                TikNpVideoPlayer(
                    videoUri = session.hlsUrl,
                    fallbackCoverRes = genreCoverRes(session.genreKey),
                    isActive = !showGiftSheet && !showSupportersSheet,
                    isMuted = false,
                    isPausedByUser = false,
                    modifier = Modifier.fillMaxSize()
                )
            }
            else -> {
                TikNpVideoPlayer(
                    videoUri = null,
                    fallbackCoverRes = genreCoverRes(session.genreKey),
                    isActive = false,
                    isMuted = false,
                    isPausedByUser = false,
                    modifier = Modifier.fillMaxSize()
                )
            }
        }

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        listOf(
                            Color.Black.copy(alpha = 0.58f),
                            Color.Transparent,
                            Color.Black.copy(alpha = 0.88f)
                        )
                    )
                )
        )

        // Top host bar + telemetry + multi-guest stage + gift goal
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
                        .weight(1f, fill = false)
                        .clip(RoundedCornerShape(24.dp))
                        .background(Color.Black.copy(alpha = 0.55f))
                        .padding(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    CreatorAvatar(displayName = session.hostName, size = 34.dp, isLive = true)
                    Spacer(Modifier.width(8.dp))
                    Column {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = session.hostName,
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (session.hostVerified) {
                                Spacer(Modifier.width(4.dp))
                                VerifiedBadge()
                            }
                        }
                        Text(
                            text = "${formatCompactCount(session.viewerCount + heartCount)} viewers",
                            fontFamily = JetBrainsMonoFontFamily,
                            color = Color.White.copy(alpha = 0.78f),
                            fontSize = 10.sp
                        )
                    }
                    Spacer(Modifier.width(8.dp))
                    if (!isHostMode) {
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
                    } else {
                        LivePulseBadge(label = if (liveStageState.publishReadySent) "LIVE • READY" else "HOST")
                    }
                }

                Spacer(Modifier.width(6.dp))

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Surface(
                        color = Color.Black.copy(alpha = 0.55f),
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier
                            .clickable { showStageRosterDialog = true }
                            .testTag("live_stage_roster_button")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Filled.Groups, contentDescription = "Stage participants", tint = NeonCyan, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = "${session.participants.size.coerceAtLeast(1)}/${session.maxParticipants}",
                                fontFamily = JetBrainsMonoFontFamily,
                                color = Color.White,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    Surface(
                        color = Color.Black.copy(alpha = 0.55f),
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier
                            .clickable { showSupportersSheet = true }
                            .testTag("live_supporters_button")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Filled.EmojiEvents, contentDescription = "Supporters", tint = CoinGold, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("${supporters.size}", fontFamily = JetBrainsMonoFontFamily, color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    if (isHostMode) {
                        IconButton(
                            onClick = { showEndDialog = true },
                            modifier = Modifier
                                .size(48.dp)
                                .clip(CircleShape)
                                .background(Color.Red.copy(alpha = 0.85f))
                                .testTag("live_end_broadcast_button")
                        ) {
                            Icon(Icons.Filled.StopCircle, contentDescription = stringResource(R.string.live_end_broadcast), tint = Color.White)
                        }
                    } else {
                        IconButton(
                            onClick = onBack,
                            modifier = Modifier
                                .size(48.dp)
                                .clip(CircleShape)
                                .background(Color.Black.copy(alpha = 0.5f))
                                .testTag("live_room_close")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Leave LIVE", tint = Color.White)
                        }
                    }
                }
            }

            Spacer(Modifier.height(8.dp))

            // Real-time WebRTC & Socket.IO Telemetry Bar + HLS Fallback Controls
            Row(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                val telemetryColor = when (webRtcState) {
                    WebRtcConnectionState.CONNECTED -> SuccessGreen
                    WebRtcConnectionState.HLS_FALLBACK -> WarningAmber
                    WebRtcConnectionState.ERROR -> NeonPink
                    else -> NeonCyan
                }
                Surface(
                    color = Color.Black.copy(alpha = 0.58f),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier
                        .weight(1f, fill = false)
                        .border(1.dp, telemetryColor.copy(alpha = 0.5f), RoundedCornerShape(10.dp))
                ) {
                    Text(
                        text = if (!session.isBackendLive) {
                            "Offline Preview Room"
                        } else {
                            webRtcDetail.ifBlank { webRtcState.label }
                        },
                        fontFamily = JetBrainsMonoFontFamily,
                        color = telemetryColor,
                        fontSize = 10.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                    )
                }
                Surface(
                    color = Color.Black.copy(alpha = 0.58f),
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Text(
                        text = if (wsConnected) "WS :${uiState.backendConfig.wsPort} Live" else "WS Offline",
                        fontFamily = JetBrainsMonoFontFamily,
                        color = if (wsConnected) SuccessGreen else WarningAmber,
                        fontSize = 10.sp,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                    )
                }
                if (!isHostMode && session.isBackendLive && !session.hlsUrl.isNullOrBlank()) {
                    val isHls = webRtcState == WebRtcConnectionState.HLS_FALLBACK
                    Surface(
                        color = Color.Black.copy(alpha = 0.65f),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier
                            .clickable {
                                if (isHls) viewModel.retryWhepPlayback(session) else viewModel.switchToHlsPlayback()
                            }
                            .testTag("live_toggle_hls_fallback")
                    ) {
                        Text(
                            text = if (isHls) "Retry WHEP" else "Use HLS",
                            fontFamily = JetBrainsMonoFontFamily,
                            color = if (isHls) NeonCyan else Color.White,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                        )
                    }
                }
            }

            if (liveStageState.activeRoomError != null) {
                Spacer(Modifier.height(6.dp))
                Surface(
                    color = NeonPink.copy(alpha = 0.22f),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, NeonPink.copy(alpha = 0.55f), RoundedCornerShape(10.dp))
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = liveStageState.activeRoomError.orEmpty(),
                            color = Color.White,
                            fontSize = 11.sp,
                            modifier = Modifier.weight(1f)
                        )
                        val errText = liveStageState.activeRoomError.orEmpty()
                        if (!uiState.prefs.isLoggedIn || uiState.prefs.isGuest || errText.contains("sign in", ignoreCase = true) || errText.contains("401")) {
                            TextButton(
                                onClick = onOpenAuth,
                                modifier = Modifier.testTag("live_error_signin")
                            ) {
                                Text("Sign In", color = NeonCyan, fontSize = 11.sp)
                            }
                        }
                        TextButton(onClick = { viewModel.retryWhepPlayback(session) }) {
                            Text("Retry", color = NeonCyan, fontSize = 11.sp)
                        }
                    }
                }
            }

            liveStageState.pendingStageInvite?.let { invite ->
                if (invite.sessionId == session.id) {
                    Spacer(Modifier.height(8.dp))
                    StageInviteBanner(
                        invite = invite,
                        onAccept = { viewModel.acceptStageInvite(session.id, useFrontCamera) },
                        onDecline = { viewModel.declineStageInvite() }
                    )
                }
            }

            Spacer(Modifier.height(8.dp))
            Surface(
                color = Color.Black.copy(alpha = 0.52f),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.border(1.dp, Color.White.copy(alpha = 0.14f), RoundedCornerShape(14.dp))
            ) {
                Column(modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(session.title, color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = "$goalCurrent / ${session.giftGoalTarget} 🪙",
                            fontFamily = JetBrainsMonoFontFamily,
                            color = CoinGold,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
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

            if (isHostMode || liveStageState.isOnStageAsGuest) {
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Surface(
                        color = Color.Black.copy(alpha = 0.58f),
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier
                            .clickable {
                                useFrontCamera = !useFrontCamera
                                viewModel.webRtcEngine.switchCamera()
                            }
                            .testTag("live_host_flip_camera")
                    ) {
                        Row(modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.Cameraswitch, contentDescription = "Flip camera", tint = Color.White, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Flip", color = Color.White, fontSize = 11.sp)
                        }
                    }
                    Surface(
                        color = if (micMuted) NeonPink.copy(alpha = 0.85f) else Color.Black.copy(alpha = 0.58f),
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier
                            .clickable {
                                micMuted = !micMuted
                                viewModel.webRtcEngine.setMicMuted(micMuted)
                                viewModel.webSocketClient.sendStageMuteState(session.id, micMuted)
                            }
                            .testTag("live_host_toggle_mic")
                    ) {
                        Row(modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(if (micMuted) Icons.Filled.MicOff else Icons.Filled.Mic, contentDescription = "Toggle mic", tint = Color.White, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(if (micMuted) "Muted" else "Mic On", color = Color.White, fontSize = 11.sp)
                        }
                    }
                    if (liveStageState.isOnStageAsGuest && !isHostMode) {
                        Surface(
                            color = NeonPink.copy(alpha = 0.82f),
                            shape = RoundedCornerShape(20.dp),
                            modifier = Modifier.clickable { viewModel.leaveStage(session) }
                        ) {
                            Text("Leave Stage", color = Color.White, fontSize = 11.sp, modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp))
                        }
                    }
                }
            }
        }

        // Bottom multi-guest stage strip + live chat + gift + heart controls
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 12.dp, vertical = 10.dp)
        ) {
            MultiGuestStageStrip(
                participants = session.participants,
                trackVersions = participantTrackVersions,
                webRtcEngine = viewModel.webRtcEngine,
                isHostMode = isHostMode,
                onRemoveGuest = { uid -> viewModel.removeStageGuest(session.id, uid) }
            )
            if (session.participants.size > 1) {
                Spacer(Modifier.height(8.dp))
            }

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(176.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                items(messages, key = { it.id }) { msg ->
                    Surface(
                        color = if (msg.isGift) NeonPink.copy(alpha = 0.35f) else Color.Black.copy(alpha = 0.50f),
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

    if (showSupportersSheet) {
        SupportersBottomSheet(
            supporters = supporters,
            onDismiss = { showSupportersSheet = false }
        )
    }

    if (showStageRosterDialog) {
        StageRosterDialog(
            participants = session.participants,
            maxParticipants = session.maxParticipants,
            invitableCreators = uiState.creators,
            isHostMode = isHostMode,
            isOnStageAsGuest = liveStageState.isOnStageAsGuest,
            onInviteCreator = { uid -> viewModel.inviteStageGuest(session.id, uid) },
            onRemoveGuest = { uid -> viewModel.removeStageGuest(session.id, uid) },
            onLeaveStage = { viewModel.leaveStage(session) },
            onDismiss = { showStageRosterDialog = false }
        )
    }

    liveStageState.endedSessionNotice?.let { notice ->
        AlertDialog(
            onDismissRequest = onBack,
            title = { Text("LIVE Broadcast Ended") },
            text = { Text(notice) },
            confirmButton = {
                Button(
                    onClick = onBack,
                    colors = ButtonDefaults.buttonColors(containerColor = NeonPink)
                ) {
                    Text("Back to LIVE")
                }
            }
        )
    }

    if (showEndDialog) {
        AlertDialog(
            onDismissRequest = { showEndDialog = false },
            title = { Text("End LIVE Broadcast?") },
            text = {
                Text("Viewers reached: ${session.viewerCount + heartCount}\nGift goal progress: $goalCurrent / ${session.giftGoalTarget} coins")
            },
            confirmButton = {
                Button(
                    onClick = {
                        showEndDialog = false
                        viewModel.endHostLiveBroadcast(session.id)
                        onBack()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = NeonPink)
                ) {
                    Text("End LIVE")
                }
            },
            dismissButton = {
                TextButton(onClick = { showEndDialog = false }) { Text("Keep Streaming") }
            }
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun GoLivePreviewScreen(
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenBackendCenter: () -> Unit,
    onOpenAuth: () -> Unit = {},
    onBroadcastStarted: (String) -> Unit
) {
    val context = LocalContext.current
    val colors = LocalTikNpColors.current
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val portStatuses by viewModel.portStatuses.collectAsStateWithLifecycle()
    val liveStageState by viewModel.liveStageUiState.collectAsStateWithLifecycle()

    var streamTitle by remember { mutableStateOf("Kathmandu Rooftop Hangout ✨") }
    var selectedCategory by remember { mutableStateOf("Music") }
    var selectedGoal by remember { mutableIntStateOf(1500) }
    var useFrontCamera by remember { mutableStateOf(true) }
    var selectedFilter by remember { mutableStateOf("Original") }

    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
        )
    }
    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { result ->
        hasCameraPermission = result[Manifest.permission.CAMERA] == true || hasCameraPermission
    }

    val goals = listOf(500, 1500, 3000, 5000)
    val filters = listOf("Original", "Himalayan Crisp", "Kathmandu Neon", "Warm Chiya")
    val isSignedInAccount = uiState.prefs.isLoggedIn && !uiState.prefs.isGuest

    LaunchedEffect(Unit) {
        viewModel.clearLiveStartError()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.bgPrimary),
        contentAlignment = Alignment.TopCenter
    ) {
        LazyColumn(
            modifier = Modifier
                .widthIn(max = 680.dp)
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(
                            onClick = onBack,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .testTag("go_live_back")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                        }
                        Column {
                            Text("Go LIVE Studio", style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
                            Text(
                                text = "1. NestJS Auth -> 2. WHIP :${uiState.backendConfig.webrtcPort} -> 3. Publish-Ready",
                                fontFamily = JetBrainsMonoFontFamily,
                                fontSize = 10.sp,
                                color = NeonCyan
                            )
                        }
                    }
                    if (hasCameraPermission) {
                        IconButton(onClick = { useFrontCamera = !useFrontCamera }) {
                            Icon(Icons.Filled.Cameraswitch, contentDescription = "Flip camera", tint = colors.textPrimary)
                        }
                    }
                }
            }

            if (!isSignedInAccount) {
                item {
                    TikNpGlassCard(accentGlow = false) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Account Sign-In Required", style = MaterialTheme.typography.titleSmall, color = WarningAmber)
                                Text(
                                    text = "NestJS issues short-lived MediaMTX publish credentials per authenticated creator.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textSecondary
                                )
                            }
                            Spacer(Modifier.width(8.dp))
                            Button(
                                onClick = onOpenAuth,
                                colors = ButtonDefaults.buttonColors(containerColor = NeonPink),
                                modifier = Modifier.testTag("go_live_sign_in_button")
                            ) {
                                Text("Sign In")
                            }
                        }
                    }
                }
            }

            liveStageState.liveStartError?.let { errMsg ->
                item {
                    Surface(
                        color = NeonPink.copy(alpha = 0.16f),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, NeonPink.copy(alpha = 0.55f), RoundedCornerShape(14.dp))
                            .testTag("go_live_error_banner")
                    ) {
                        Text(
                            text = errMsg,
                            color = colors.textPrimary,
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }
            }

            // MediaMTX & Backend Port Readiness Bar
            item {
                val cfg = uiState.backendConfig
                val requiredIds = listOf("api" to cfg.apiPort, "ws" to cfg.wsPort, "webrtc" to cfg.webrtcPort, "hls" to cfg.hlsPort, "mediamtx_api" to cfg.mediamtxApiPort)
                TikNpGlassCard(
                    accentGlow = true,
                    onClick = onOpenBackendCenter,
                    modifier = Modifier.testTag("go_live_backend_readiness")
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.Dns, contentDescription = null, tint = NeonCyan, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("MediaMTX WebRTC & API Mesh", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                        }
                        Text("Configure ->", style = MaterialTheme.typography.labelSmall, color = NeonPink, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(8.dp))
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        requiredIds.forEach { (id, port) ->
                            val status = portStatuses.firstOrNull { it.id == id }
                            val up = status?.isReachable == true
                            val pillColor = if (up) SuccessGreen else WarningAmber
                            val shortLabel = when (id) {
                                "api" -> "API :$port"
                                "ws" -> "WS :$port"
                                "webrtc" -> "WHIP :$port"
                                "hls" -> "HLS :$port"
                                else -> "Ctrl :$port"
                            }
                            Surface(
                                color = pillColor.copy(alpha = 0.14f),
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier.border(1.dp, pillColor.copy(alpha = 0.35f), RoundedCornerShape(8.dp))
                            ) {
                                Text(
                                    text = shortLabel,
                                    fontFamily = JetBrainsMonoFontFamily,
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = pillColor,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                )
                            }
                        }
                    }
                }
            }

            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(240.dp)
                        .clip(RoundedCornerShape(22.dp))
                        .border(1.5.dp, colors.border, RoundedCornerShape(22.dp))
                ) {
                    if (hasCameraPermission) {
                        TikNpCameraPreview(
                            useFrontCamera = useFrontCamera,
                            filterPreset = selectedFilter,
                            enableVideoCapture = false,
                            modifier = Modifier.fillMaxSize()
                        )
                    } else {
                        Image(
                            painter = painterResource(id = R.drawable.img_live_portal),
                            contentDescription = "Broadcast preview",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                        Button(
                            onClick = {
                                permissionLauncher.launch(arrayOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO))
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = NeonPink),
                            modifier = Modifier.align(Alignment.Center).testTag("go_live_enable_camera")
                        ) {
                            Text("Enable Camera Preview")
                        }
                    }
                    Surface(
                        color = Color.Black.copy(alpha = 0.65f),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.padding(12.dp)
                    ) {
                        Text(
                            text = if (hasCameraPermission) "WHIP CAMERA READY • 16-SEAT STAGE • $selectedFilter" else "STAGE READY",
                            fontFamily = JetBrainsMonoFontFamily,
                            color = Color.White,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                }
            }

            item {
                OutlinedTextField(
                    value = streamTitle,
                    onValueChange = { streamTitle = it },
                    label = { Text("Stream Title") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("go_live_title_input")
                )
            }

            item {
                Text("Category", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Spacer(Modifier.height(6.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(TikNpSeedData.liveCategories.drop(1)) { cat ->
                        FilterChip(
                            selected = selectedCategory == cat,
                            onClick = { selectedCategory = cat },
                            label = { Text(cat) }
                        )
                    }
                }
            }

            item {
                Text("Stream Gift Goal", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    goals.forEach { goal ->
                        FilterChip(
                            selected = selectedGoal == goal,
                            onClick = { selectedGoal = goal },
                            label = { Text("$goal 🪙") }
                        )
                    }
                }
            }

            item {
                Text("Look Filter", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Spacer(Modifier.height(6.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(filters) { f ->
                        FilterChip(
                            selected = selectedFilter == f,
                            onClick = { selectedFilter = f },
                            label = { Text(f) }
                        )
                    }
                }
            }

            item {
                TikNpGradientButton(
                    text = if (liveStageState.isStartingLive) "Authorizing LIVE Session…" else "Start LIVE Broadcast",
                    icon = Icons.Filled.LiveTv,
                    enabled = !liveStageState.isStartingLive,
                    gradientColors = listOf(NeonPink, ElectricViolet),
                    onClick = {
                        viewModel.startHostLiveBroadcast(
                            title = streamTitle,
                            category = selectedCategory,
                            giftGoalTarget = selectedGoal,
                            useFrontCamera = useFrontCamera,
                            onSessionCreated = onBroadcastStarted
                        )
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("start_live_broadcast_button")
                )
            }
        }
    }
}
