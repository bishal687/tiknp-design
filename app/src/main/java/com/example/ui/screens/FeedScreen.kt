package com.example.ui.screens

import android.content.Intent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.gestures.detectTapGestures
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.VerticalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Reply
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.ChatBubble
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.model.VideoPost
import com.example.data.model.formatCompactCount
import com.example.data.model.genreCoverRes
import com.example.ui.components.CommentsBottomSheet
import com.example.ui.components.CreatorAvatar
import com.example.ui.components.LivePulseBadge
import com.example.ui.components.ReportBottomSheet
import com.example.ui.components.SendCoinsBottomSheet
import com.example.ui.components.TikNpEmptyState
import com.example.ui.components.TikNpVideoPlayer
import com.example.ui.components.VerifiedBadge
import com.example.ui.theme.CoinGold
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel
import kotlinx.coroutines.delay

@Composable
fun FeedScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onOpenDiscover: () -> Unit,
    onOpenLive: () -> Unit,
    onOpenCreatorProfile: (String) -> Unit,
    onOpenHashtag: (String) -> Unit,
    onOpenSound: (String) -> Unit = {},
    onOpenRecharge: () -> Unit,
    onOpenMoreMenu: () -> Unit
) {
    val context = LocalContext.current
    var selectedTab by remember { mutableIntStateOf(0) } // 0 = For You, 1 = Following
    var activeCommentPost by remember { mutableStateOf<VideoPost?>(null) }
    var activeGiftPost by remember { mutableStateOf<VideoPost?>(null) }
    var activeReportPost by remember { mutableStateOf<VideoPost?>(null) }

    LaunchedEffect(selectedTab, uiState.prefs.isLoggedIn, uiState.prefs.isGuest) {
        viewModel.syncRemoteFeed(if (selectedTab == 1) "following" else "for_you")
    }

    val posts = remember(uiState.publishedPosts, uiState.followingCreatorIds, selectedTab) {
        if (selectedTab == 1) {
            uiState.publishedPosts.filter { it.creatorId in uiState.followingCreatorIds }
        } else {
            uiState.publishedPosts
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
    ) {
        if (posts.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0xFF121212)),
                contentAlignment = Alignment.Center
            ) {
                TikNpEmptyState(
                    title = "Your Following Feed is Quiet",
                    subtitle = stringResource(R.string.feed_empty_following),
                    actionLabel = "Explore Creators",
                    onAction = onOpenDiscover
                )
            }
        } else {
            val pagerState = rememberPagerState(pageCount = { posts.size })

            VerticalPager(
                state = pagerState,
                modifier = Modifier
                    .fillMaxSize()
                    .testTag("feed_vertical_pager"),
                beyondViewportPageCount = 1
            ) { page ->
                val post = posts[page]
                val isCurrentPage = pagerState.currentPage == page
                val isFollowing = post.creatorId in uiState.followingCreatorIds || post.creatorId == "me"

                FeedVideoPage(
                    post = post,
                    isActive = isCurrentPage && activeCommentPost == null && activeGiftPost == null && activeReportPost == null,
                    isMuted = uiState.isMuted,
                    isFollowing = isFollowing,
                    onToggleMute = { viewModel.toggleMute() },
                    onLike = { viewModel.toggleLikePost(post.id) },
                    onDoubleTapLike = {
                        if (!post.isLiked) viewModel.toggleLikePost(post.id)
                    },
                    onOpenComments = { activeCommentPost = post },
                    onSave = { viewModel.toggleSavePost(post.id) },
                    onShare = {
                        viewModel.sharePost(post.id)
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(
                                Intent.EXTRA_TEXT,
                                "Watch @${post.creatorUsername} on TikNP: \"${post.caption}\""
                            )
                        }
                        context.startActivity(Intent.createChooser(shareIntent, "Share TikNP Video"))
                    },
                    onOpenGift = { activeGiftPost = post },
                    onReport = { activeReportPost = post },
                    onFollow = { viewModel.toggleFollowCreator(post.creatorId) },
                    onOpenCreator = { onOpenCreatorProfile(post.creatorId) },
                    onOpenHashtag = onOpenHashtag,
                    onOpenSound = {
                        val matchedId = uiState.musicTracks
                            .firstOrNull { it.title.equals(post.soundTitle, ignoreCase = true) }
                            ?.id ?: post.soundTitle
                        onOpenSound(matchedId)
                    }
                )
            }
        }

        // Top Bar: LIVE | Following | For You + Search + More
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            IconButton(
                onClick = onOpenLive,
                modifier = Modifier
                    .size(56.dp, 48.dp)
                    .testTag("feed_top_live_button")
            ) {
                LivePulseBadge(label = stringResource(R.string.feed_tab_live))
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .clip(RoundedCornerShape(24.dp))
                    .background(Color.Black.copy(alpha = 0.36f))
                    .border(1.dp, Color.White.copy(alpha = 0.14f), RoundedCornerShape(24.dp))
                    .padding(horizontal = 12.dp, vertical = 2.dp)
            ) {
                FeedTabLabel(
                    title = stringResource(R.string.feed_tab_following),
                    selected = selectedTab == 1,
                    testTag = "feed_tab_following",
                    onClick = { selectedTab = 1 }
                )
                FeedTabLabel(
                    title = stringResource(R.string.feed_tab_for_you),
                    selected = selectedTab == 0,
                    testTag = "feed_tab_for_you",
                    onClick = { selectedTab = 0 }
                )
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(
                    onClick = onOpenDiscover,
                    modifier = Modifier
                        .size(48.dp)
                        .testTag("feed_search_button")
                ) {
                    Icon(
                        imageVector = Icons.Filled.Search,
                        contentDescription = "Search TikNP",
                        tint = Color.White
                    )
                }
                IconButton(
                    onClick = onOpenMoreMenu,
                    modifier = Modifier
                        .size(48.dp)
                        .testTag("feed_more_button")
                ) {
                    Icon(
                        imageVector = Icons.Filled.Menu,
                        contentDescription = stringResource(R.string.action_more),
                        tint = Color.White
                    )
                }
            }
        }
    }

    activeCommentPost?.let { post ->
        CommentsBottomSheet(
            post = post,
            viewModel = viewModel,
            onDismiss = { activeCommentPost = null }
        )
    }

    activeGiftPost?.let { post ->
        SendCoinsBottomSheet(
            recipientUsername = post.creatorUsername,
            coinBalance = uiState.prefs.coinBalance,
            gifts = uiState.giftCatalog,
            onSendGift = { gift ->
                viewModel.sendGift(
                    gift = gift,
                    recipientUsername = post.creatorUsername,
                    onInsufficientCoins = onOpenRecharge
                )
            },
            onGoToRecharge = onOpenRecharge,
            onDismiss = { activeGiftPost = null }
        )
    }

    activeReportPost?.let { post ->
        ReportBottomSheet(
            targetLabel = "@${post.creatorUsername}'s video",
            onSubmitReport = { reason ->
                viewModel.reportContent("@${post.creatorUsername}'s video", reason)
            },
            onDismiss = { activeReportPost = null }
        )
    }
}

@Composable
private fun FeedTabLabel(
    title: String,
    selected: Boolean,
    testTag: String,
    onClick: () -> Unit
) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 8.dp, vertical = 6.dp)
            .testTag(testTag)
    ) {
        Text(
            text = title,
            color = if (selected) Color.White else Color.White.copy(alpha = 0.65f),
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
            fontSize = 15.sp
        )
        Spacer(Modifier.height(4.dp))
        Box(
            modifier = Modifier
                .width(if (selected) 26.dp else 0.dp)
                .height(3.dp)
                .clip(RoundedCornerShape(2.dp))
                .background(
                    if (selected) Brush.horizontalGradient(listOf(NeonPink, NeonCyan))
                    else Brush.horizontalGradient(listOf(Color.Transparent, Color.Transparent))
                )
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun FeedVideoPage(
    post: VideoPost,
    isActive: Boolean,
    isMuted: Boolean,
    isFollowing: Boolean,
    onToggleMute: () -> Unit,
    onLike: () -> Unit,
    onDoubleTapLike: () -> Unit,
    onOpenComments: () -> Unit,
    onSave: () -> Unit,
    onShare: () -> Unit,
    onOpenGift: () -> Unit,
    onReport: () -> Unit,
    onFollow: () -> Unit,
    onOpenCreator: () -> Unit,
    onOpenHashtag: (String) -> Unit,
    onOpenSound: () -> Unit = {}
) {
    var isPausedByUser by remember(post.id) { mutableStateOf(false) }
    var showHeartBurst by remember { mutableStateOf(false) }
    var expandCaption by remember(post.id) { mutableStateOf(false) }

    LaunchedEffect(showHeartBurst) {
        if (showHeartBurst) {
            delay(650)
            showHeartBurst = false
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .pointerInput(post.id) {
                detectTapGestures(
                    onTap = { isPausedByUser = !isPausedByUser },
                    onDoubleTap = {
                        onDoubleTapLike()
                        showHeartBurst = true
                    }
                )
            }
    ) {
        TikNpVideoPlayer(
            videoUri = post.videoUri,
            fallbackCoverRes = genreCoverRes(post.genreKey),
            isActive = isActive,
            isMuted = isMuted,
            isPausedByUser = isPausedByUser,
            modifier = Modifier.fillMaxSize()
        )

        // Bottom readability scrim
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(290.dp)
                .align(Alignment.BottomCenter)
                .background(
                    Brush.verticalGradient(
                        listOf(Color.Transparent, Color.Black.copy(alpha = 0.82f))
                    )
                )
        )

        // Double-tap heart animation
        AnimatedVisibility(
            visible = showHeartBurst,
            enter = scaleIn(tween(180)) + fadeIn(),
            exit = scaleOut(tween(220)) + fadeOut(),
            modifier = Modifier.align(Alignment.Center)
        ) {
            Icon(
                imageVector = Icons.Filled.Favorite,
                contentDescription = null,
                tint = NeonPink,
                modifier = Modifier.size(104.dp)
            )
        }

        // Mute / Unmute floating control
        IconButton(
            onClick = onToggleMute,
            modifier = Modifier
                .align(Alignment.TopEnd)
                .statusBarsPadding()
                .padding(top = 58.dp, end = 12.dp)
                .size(48.dp)
                .clip(CircleShape)
                .background(Color.Black.copy(alpha = 0.45f))
                .testTag("feed_mute_button")
        ) {
            Icon(
                imageVector = if (isMuted) Icons.AutoMirrored.Filled.VolumeOff else Icons.AutoMirrored.Filled.VolumeUp,
                contentDescription = if (isMuted) "Unmute video" else "Mute video",
                tint = Color.White,
                modifier = Modifier.size(20.dp)
            )
        }

        // Right Action Rail
        Column(
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 10.dp, bottom = 22.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .padding(bottom = 6.dp)
                    .clickable(onClick = onOpenCreator)
                    .testTag("feed_creator_avatar_${post.id}"),
                contentAlignment = Alignment.BottomCenter
            ) {
                CreatorAvatar(
                    displayName = post.creatorDisplayName,
                    size = 48.dp,
                    modifier = Modifier.border(2.dp, Color.White, CircleShape)
                )
                if (!isFollowing) {
                    Box(
                        modifier = Modifier
                            .size(22.dp)
                            .clip(CircleShape)
                            .background(NeonPink)
                            .clickable(onClick = onFollow)
                            .testTag("feed_quick_follow_${post.id}"),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Add,
                            contentDescription = "Follow creator",
                            tint = Color.White,
                            modifier = Modifier.size(14.dp)
                        )
                    }
                }
            }

            FeedActionButton(
                icon = if (post.isLiked) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder,
                countText = formatCompactCount(post.likesCount),
                tint = if (post.isLiked) NeonPink else Color.White,
                contentDesc = "Like video",
                tag = "feed_like_${post.id}",
                onClick = onLike
            )

            FeedActionButton(
                icon = Icons.Filled.ChatBubble,
                countText = formatCompactCount(post.commentsCount),
                tint = Color.White,
                contentDesc = "Open comments",
                tag = "feed_comments_${post.id}",
                onClick = onOpenComments
            )

            FeedActionButton(
                icon = if (post.isSaved) Icons.Filled.Bookmark else Icons.Filled.BookmarkBorder,
                countText = formatCompactCount(post.savesCount),
                tint = if (post.isSaved) CoinGold else Color.White,
                contentDesc = "Save video",
                tag = "feed_save_${post.id}",
                onClick = onSave
            )

            FeedActionButton(
                icon = Icons.Filled.CardGiftcard,
                countText = "Gift",
                tint = NeonCyan,
                contentDesc = "Send coins or gift",
                tag = "feed_gift_${post.id}",
                onClick = onOpenGift
            )

            FeedActionButton(
                icon = Icons.AutoMirrored.Filled.Reply,
                countText = formatCompactCount(post.sharesCount),
                tint = Color.White,
                contentDesc = "Share video",
                tag = "feed_share_${post.id}",
                onClick = onShare
            )

            FeedActionButton(
                icon = Icons.Filled.Flag,
                countText = "Report",
                tint = Color.White.copy(alpha = 0.85f),
                contentDesc = "Report video",
                tag = "feed_report_${post.id}",
                onClick = onReport
            )
        }

        // Bottom-left Creator Info, Caption, Hashtags & Sound Pill
        Column(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(start = 14.dp, end = 84.dp, bottom = 22.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(
                    text = "@${post.creatorUsername}",
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                    modifier = Modifier
                        .clickable(onClick = onOpenCreator)
                        .testTag("feed_username_${post.id}")
                )
                if (post.creatorVerified) {
                    VerifiedBadge()
                }
                if (post.creatorId != "me") {
                    Surface(
                        color = if (isFollowing) Color.White.copy(alpha = 0.16f) else NeonPink,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier
                            .clickable(onClick = onFollow)
                            .testTag("feed_follow_pill_${post.id}")
                    ) {
                        Text(
                            text = if (isFollowing) stringResource(R.string.feed_following) else stringResource(R.string.feed_follow),
                            color = Color.White,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                }
            }

            Spacer(Modifier.height(6.dp))
            Text(
                text = post.caption,
                color = Color.White,
                fontSize = 14.sp,
                lineHeight = 19.sp,
                maxLines = if (expandCaption) 6 else 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.clickable { expandCaption = !expandCaption }
            )

            if (post.hashtags.isNotEmpty()) {
                Spacer(Modifier.height(6.dp))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    post.hashtags.take(4).forEach { tag ->
                        Text(
                            text = tag,
                            color = NeonCyan,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp,
                            modifier = Modifier.clickable { onOpenHashtag(tag) }
                        )
                    }
                }
            }

            Spacer(Modifier.height(8.dp))
            Surface(
                color = Color.Black.copy(alpha = 0.52f),
                shape = RoundedCornerShape(20.dp),
                modifier = Modifier
                    .border(1.dp, Color.White.copy(alpha = 0.16f), RoundedCornerShape(20.dp))
                    .clip(RoundedCornerShape(20.dp))
                    .clickable(onClick = onOpenSound)
                    .testTag("feed_sound_${post.id}")
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Filled.MusicNote,
                        contentDescription = "Open sound",
                        tint = NeonCyan,
                        modifier = Modifier.size(14.dp)
                    )
                    Spacer(Modifier.width(6.dp))
                    Text(
                        text = "${post.soundTitle} • ${post.soundArtist}",
                        color = Color.White,
                        fontSize = 12.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}

@Composable
private fun FeedActionButton(
    icon: ImageVector,
    countText: String,
    tint: Color,
    contentDesc: String,
    tag: String,
    onClick: () -> Unit
) {
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.88f else 1f,
        animationSpec = spring(stiffness = 550f),
        label = "feedActionScale"
    )
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier
            .scale(scale)
            .clip(RoundedCornerShape(12.dp))
            .clickable(interactionSource = interactionSource, indication = null, onClick = onClick)
            .padding(horizontal = 6.dp, vertical = 4.dp)
            .testTag(tag)
    ) {
        Box(
            modifier = Modifier
                .size(48.dp)
                .clip(CircleShape)
                .background(Color.Black.copy(alpha = 0.44f))
                .border(1.dp, Color.White.copy(alpha = 0.18f), CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = contentDesc,
                tint = tint,
                modifier = Modifier.size(24.dp)
            )
        }
        Spacer(Modifier.height(2.dp))
        Text(
            text = countText,
            fontFamily = JetBrainsMonoFontFamily,
            color = Color.White,
            fontSize = 11.sp,
            fontWeight = FontWeight.SemiBold
        )
    }
}
