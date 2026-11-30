package com.example.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.ChatBubble
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.LiveTv
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Tag
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.local.TikNpSeedData
import com.example.data.model.VideoPost
import com.example.data.model.formatCompactCount
import com.example.data.model.genreCoverRes
import com.example.ui.components.CommentsBottomSheet
import com.example.ui.components.CreatorAvatar
import com.example.ui.components.LivePulseBadge
import com.example.ui.components.TikNpEmptyState
import com.example.ui.components.TikNpGradientButton
import com.example.ui.components.TikNpResponsiveContainer
import com.example.ui.components.TikNpVideoPlayer
import com.example.ui.components.VerifiedBadge
import com.example.ui.theme.AuroraOrange
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel
import kotlinx.coroutines.delay

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DiscoverScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onOpenLiveDiscovery: () -> Unit,
    onOpenLiveRoom: (String) -> Unit,
    onGoLive: () -> Unit,
    onOpenCreatorProfile: (String) -> Unit,
    onOpenHashtag: (String) -> Unit,
    onOpenSoundDetail: (String) -> Unit = {},
    onOpenVideoDetail: (String) -> Unit
) {
    val colors = LocalTikNpColors.current
    var query by remember { mutableStateOf("") }
    var selectedSort by remember { mutableStateOf("Trending") }
    var selectedGenre by remember { mutableStateOf("All") }

    val sortOptions = listOf("Trending", "Most Viewed", "Most Liked", "Newest")
    val genreOptions = listOf("All", "Travel", "Food", "Music", "Comedy", "Gaming", "Sports", "Fashion", "Technology")

    LaunchedEffect(Unit) {
        viewModel.refreshLiveSessions()
    }

    LaunchedEffect(query) {
        val trimmed = query.trim()
        if (trimmed.isNotEmpty()) {
            delay(350)
            viewModel.syncRemoteFeed(query = trimmed)
        } else {
            viewModel.syncRemoteFeed()
        }
    }

    val filteredPosts = remember(uiState.publishedPosts, query, selectedSort, selectedGenre) {
        uiState.publishedPosts
            .filter { post ->
                val matchesGenre = selectedGenre == "All" || post.genreKey.equals(selectedGenre, ignoreCase = true)
                val q = query.trim().lowercase()
                val matchesQuery = q.isEmpty() ||
                    post.caption.lowercase().contains(q) ||
                    post.creatorUsername.lowercase().contains(q) ||
                    post.creatorDisplayName.lowercase().contains(q) ||
                    post.soundTitle.lowercase().contains(q) ||
                    post.hashtags.any { it.lowercase().contains(q) }
                matchesGenre && matchesQuery
            }
            .let { list ->
                when (selectedSort) {
                    "Most Viewed" -> list.sortedByDescending { it.viewsCount }
                    "Most Liked" -> list.sortedByDescending { it.likesCount }
                    "Newest" -> list.sortedByDescending { it.createdAtEpoch }
                    else -> list.sortedByDescending { it.likesCount + it.viewsCount / 10 }
                }
            }
    }

    val activeStreams = remember(uiState.liveSessions) {
        uiState.liveSessions.filter { !it.isScheduled }
    }

    TikNpResponsiveContainer(maxWidth = 920.dp) {
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val gridColumns = if (maxWidth >= 600.dp) 3 else 2
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .statusBarsPadding(),
                contentPadding = PaddingValues(bottom = 24.dp)
            ) {
                item {
                    Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(
                                    text = "Discover & Explore",
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = colors.textPrimary
                                )
                                Text(
                                    text = "Nepal shorts, sounds & live stages",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textSecondary
                                )
                            }
                    TikNpGradientButton(
                        text = stringResource(R.string.discover_go_live),
                        icon = Icons.Filled.LiveTv,
                        gradientColors = listOf(NeonPink, AuroraOrange),
                        onClick = onGoLive,
                        modifier = Modifier
                            .width(124.dp)
                            .testTag("discover_go_live_button")
                    )
                }

                Spacer(Modifier.height(12.dp))
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    placeholder = { Text(stringResource(R.string.discover_search_hint), maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                    trailingIcon = {
                        if (query.isNotEmpty()) {
                            IconButton(onClick = { query = "" }) {
                                Icon(Icons.Filled.Clear, contentDescription = "Clear search")
                            }
                        }
                    },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("discover_search_input")
                )
            }
        }

        // LIVE Now Carousel
        item {
            SectionHeader(
                title = stringResource(R.string.discover_live_now),
                actionLabel = "See all",
                onAction = onOpenLiveDiscovery
            )
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(activeStreams, key = { it.id }) { stream ->
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = colors.bgSecondary,
                        modifier = Modifier
                            .width(220.dp)
                            .border(1.dp, colors.border, RoundedCornerShape(16.dp))
                            .clickable { onOpenLiveRoom(stream.id) }
                            .testTag("discover_live_card_${stream.id}")
                    ) {
                        Column {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(116.dp)
                            ) {
                                Image(
                                    painter = painterResource(id = genreCoverRes(stream.genreKey)),
                                    contentDescription = stream.title,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.fillMaxSize()
                                )
                                Box(
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.7f))))
                                )
                                Row(
                                    modifier = Modifier
                                        .padding(8.dp)
                                        .align(Alignment.TopStart),
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    LivePulseBadge(label = "LIVE")
                                    Surface(color = Color.Black.copy(alpha = 0.65f), shape = RoundedCornerShape(6.dp)) {
                                        Text(
                                            text = "${formatCompactCount(stream.viewerCount)} watching",
                                            fontFamily = JetBrainsMonoFontFamily,
                                            color = Color.White,
                                            fontSize = 10.sp,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                        )
                                    }
                                }
                            }
                            Column(modifier = Modifier.padding(10.dp)) {
                                Text(
                                    text = stream.title,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = colors.textPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = "@${stream.hostUsername} • ${stream.category}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textSecondary,
                                    maxLines = 1
                                )
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(18.dp))
        }

        // Popular Creators Carousel
        item {
            SectionHeader(title = stringResource(R.string.discover_popular_creators))
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(uiState.creators, key = { it.id }) { creator ->
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = colors.bgSecondary,
                        modifier = Modifier
                            .width(148.dp)
                            .border(1.dp, colors.border, RoundedCornerShape(16.dp))
                            .clickable { onOpenCreatorProfile(creator.id) }
                            .testTag("discover_creator_${creator.id}")
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            CreatorAvatar(
                                displayName = creator.displayName,
                                size = 54.dp,
                                isLive = creator.isLiveNow
                            )
                            Spacer(Modifier.height(8.dp))
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = creator.displayName,
                                    style = MaterialTheme.typography.labelLarge,
                                    color = colors.textPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                if (creator.verified) {
                                    Spacer(Modifier.width(4.dp))
                                    VerifiedBadge()
                                }
                            }
                            Text(
                                text = "${formatCompactCount(creator.followersCount)} followers",
                                style = MaterialTheme.typography.labelSmall,
                                color = colors.textSecondary
                            )
                            Spacer(Modifier.height(8.dp))
                            OutlinedButton(
                                onClick = { viewModel.toggleFollowCreator(creator.id) },
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(34.dp)
                                    .testTag("discover_follow_${creator.id}")
                            ) {
                                Text(
                                    text = if (creator.isFollowing) "Following" else "Follow",
                                    fontSize = 12.sp,
                                    color = if (creator.isFollowing) colors.textSecondary else colors.accent
                                )
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(18.dp))
        }

        // Trending Sounds
        item {
            SectionHeader(title = stringResource(R.string.discover_trending_sounds))
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(uiState.musicTracks, key = { it.id }) { track ->
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = colors.bgSecondary,
                        modifier = Modifier
                            .border(1.dp, colors.border, RoundedCornerShape(14.dp))
                            .clickable { onOpenSoundDetail(track.id) }
                            .testTag("discover_sound_${track.id}")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(colors.accent.copy(alpha = 0.16f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Filled.MusicNote, contentDescription = null, tint = colors.accent, modifier = Modifier.size(18.dp))
                            }
                            Spacer(Modifier.width(10.dp))
                            Column {
                                Text(track.title, style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                                Text("${track.artist} • ${formatCompactCount(track.usesCount)} videos", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(18.dp))
        }

        // Trending Hashtags
        item {
            SectionHeader(title = stringResource(R.string.discover_trending_hashtags))
            FlowRow(
                modifier = Modifier.padding(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                TikNpSeedData.trendingHashtags.forEach { item ->
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = colors.bgSecondary,
                        modifier = Modifier
                            .border(1.dp, colors.border, RoundedCornerShape(20.dp))
                            .clickable { onOpenHashtag(item.tag) }
                            .testTag("discover_hashtag_${item.tag.removePrefix("#")}")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Filled.Tag, contentDescription = null, tint = NeonCyan, modifier = Modifier.size(14.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(item.tag.removePrefix("#"), style = MaterialTheme.typography.labelMedium, color = colors.textPrimary)
                            Spacer(Modifier.width(6.dp))
                            Text(formatCompactCount(item.viewsCount), style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                        }
                    }
                }
            }
            Spacer(Modifier.height(18.dp))
        }

        // Filter & Sort Controls
        item {
            SectionHeader(title = stringResource(R.string.discover_trending_videos))
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(sortOptions) { sort ->
                    FilterChip(
                        selected = selectedSort == sort,
                        onClick = { selectedSort = sort },
                        label = { Text(sort) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = colors.accent.copy(alpha = 0.2f),
                            selectedLabelColor = colors.accent
                        )
                    )
                }
            }
            Spacer(Modifier.height(6.dp))
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(genreOptions) { genre ->
                    FilterChip(
                        selected = selectedGenre == genre,
                        onClick = { selectedGenre = genre },
                        label = { Text(genre) }
                    )
                }
            }
            Spacer(Modifier.height(10.dp))
        }

        if (filteredPosts.isEmpty()) {
            item {
                TikNpEmptyState(
                    title = "No matching videos",
                    subtitle = "Try another creator name, sound, or Nepal hashtag.",
                    actionLabel = "Reset Filters",
                    onAction = {
                        query = ""
                        selectedGenre = "All"
                    }
                )
            }
        } else {
            val rows = filteredPosts.chunked(gridColumns)
            items(rows) { rowPosts ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    rowPosts.forEach { post ->
                        DiscoverPostTile(
                            post = post,
                            onClick = { onOpenVideoDetail(post.id) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                    repeat(gridColumns - rowPosts.size) {
                        Spacer(Modifier.weight(1f))
                    }
                }
            }
        }
            }
        }
    }
}

@Composable
fun DiscoverPostTile(
    post: VideoPost,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = LocalTikNpColors.current
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = colors.bgSecondary,
        modifier = modifier
            .border(1.dp, colors.border, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .testTag("post_tile_${post.id}")
    ) {
        Column {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(0.75f)
            ) {
                Image(
                    painter = painterResource(id = genreCoverRes(post.genreKey)),
                    contentDescription = post.caption,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.72f))))
                )
                Row(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .padding(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(Icons.Filled.PlayArrow, contentDescription = null, tint = Color.White, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.width(2.dp))
                    Text(formatCompactCount(post.viewsCount), color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                }
            }
            Column(modifier = Modifier.padding(10.dp)) {
                Text(
                    text = post.caption,
                    style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Medium),
                    color = colors.textPrimary,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "@${post.creatorUsername}",
                    style = MaterialTheme.typography.labelSmall,
                    color = colors.textSecondary
                )
            }
        }
    }
}

@Composable
fun SectionHeader(
    title: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null
) {
    val colors = LocalTikNpColors.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            color = colors.textPrimary
        )
        if (actionLabel != null && onAction != null) {
            Text(
                text = actionLabel,
                style = MaterialTheme.typography.labelMedium,
                color = colors.accent,
                modifier = Modifier
                    .clickable(onClick = onAction)
                    .padding(4.dp)
            )
        }
    }
}

@Composable
fun HashtagDetailScreen(
    tag: String,
    uiState: TikNpUiState,
    onBack: () -> Unit,
    onOpenVideoDetail: (String) -> Unit
) {
    val colors = LocalTikNpColors.current
    val normalized = if (tag.startsWith("#")) tag else "#$tag"
    val matchingPosts = remember(uiState.publishedPosts, normalized) {
        uiState.publishedPosts.filter { post ->
            post.hashtags.any { it.equals(normalized, ignoreCase = true) } ||
                post.caption.contains(normalized, ignoreCase = true)
        }
    }
    val summary = TikNpSeedData.trendingHashtags.firstOrNull { it.tag.equals(normalized, ignoreCase = true) }

    TikNpResponsiveContainer(maxWidth = 920.dp) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
        ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack, modifier = Modifier.testTag("hashtag_back_button")) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
            }
            Text(normalized, style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
        }

        Surface(
            color = colors.bgSecondary,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 8.dp)
                .border(1.dp, colors.border, RoundedCornerShape(16.dp))
        ) {
            Row(
                modifier = Modifier.padding(16.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(56.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(colors.accent.copy(alpha = 0.16f)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Filled.Tag, contentDescription = null, tint = colors.accent, modifier = Modifier.size(28.dp))
                }
                Spacer(Modifier.width(14.dp))
                Column {
                    Text(normalized, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                    Text(
                        text = "${formatCompactCount(summary?.viewsCount ?: matchingPosts.sumOf { it.viewsCount })} views • ${matchingPosts.size} featured clips",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textSecondary
                    )
                }
            }
        }

        LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (matchingPosts.isEmpty()) {
                item {
                    TikNpEmptyState(
                        title = "No posts for $normalized yet",
                        subtitle = "Create a video with $normalized to be first on the trend!"
                    )
                }
            } else {
                val rows = matchingPosts.chunked(2)
                items(rows) { pair ->
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        pair.forEach { post ->
                            DiscoverPostTile(
                                post = post,
                                onClick = { onOpenVideoDetail(post.id) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        if (pair.size == 1) Spacer(Modifier.weight(1f))
                    }
                }
            }
        }
        }
    }
}

@Composable
fun VideoDetailScreen(
    postId: String,
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenCreatorProfile: (String) -> Unit
) {
    val post = uiState.posts.firstOrNull { it.id == postId }
    val colors = LocalTikNpColors.current
    var showComments by remember { mutableStateOf(false) }

    LaunchedEffect(postId) {
        viewModel.fetchRemoteVideoDetail(postId)
    }

    if (post == null) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(colors.bgPrimary)
                .statusBarsPadding()
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
            }
            TikNpEmptyState(title = "Video unavailable", subtitle = "This video may have been deleted.")
        }
        return
    }

    Box(modifier = Modifier.fillMaxSize().background(Color.Black)) {
        TikNpVideoPlayer(
            videoUri = post.videoUri,
            fallbackCoverRes = genreCoverRes(post.genreKey),
            isActive = !showComments,
            isMuted = false,
            isPausedByUser = false,
            modifier = Modifier.fillMaxSize()
        )

        IconButton(
            onClick = onBack,
            modifier = Modifier
                .statusBarsPadding()
                .padding(12.dp)
                .clip(CircleShape)
                .background(Color.Black.copy(alpha = 0.5f))
                .testTag("video_detail_back")
        ) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = Color.White)
        }

        Row(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.85f))))
                .padding(16.dp),
            verticalAlignment = Alignment.Bottom,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "@${post.creatorUsername}",
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.clickable { onOpenCreatorProfile(post.creatorId) }
                )
                Spacer(Modifier.height(4.dp))
                Text(post.caption, color = Color.White, fontSize = 14.sp)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                IconButton(onClick = { viewModel.toggleLikePost(post.id) }) {
                    Icon(
                        imageVector = if (post.isLiked) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder,
                        contentDescription = "Like",
                        tint = if (post.isLiked) NeonPink else Color.White
                    )
                }
                IconButton(onClick = { showComments = true }) {
                    Icon(Icons.Filled.ChatBubble, contentDescription = "Comments", tint = Color.White)
                }
                IconButton(onClick = { viewModel.toggleSavePost(post.id) }) {
                    Icon(
                        imageVector = if (post.isSaved) Icons.Filled.Bookmark else Icons.Filled.BookmarkBorder,
                        contentDescription = "Save",
                        tint = Color.White
                    )
                }
            }
        }
    }

    if (showComments) {
        CommentsBottomSheet(post = post, viewModel = viewModel, onDismiss = { showComments = false })
    }
}

@Composable
fun SoundDetailScreen(
    soundId: String,
    uiState: TikNpUiState,
    onBack: () -> Unit,
    onOpenVideoDetail: (String) -> Unit,
    onUseSound: (String) -> Unit
) {
    val colors = LocalTikNpColors.current
    val track = uiState.musicTracks.firstOrNull {
        it.id == soundId || it.title.equals(soundId, ignoreCase = true)
    } ?: uiState.musicTracks.firstOrNull()

    val matchingPosts = remember(uiState.publishedPosts, track, soundId) {
        val targetTitle = track?.title ?: soundId
        uiState.publishedPosts.filter { post ->
            post.soundTitle.equals(targetTitle, ignoreCase = true)
        }
    }

    TikNpResponsiveContainer(maxWidth = 920.dp) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
        ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack, modifier = Modifier.testTag("sound_back_button")) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
            }
            Text("Sound", style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
        }

        Surface(
            color = colors.bgSecondary,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 8.dp)
                .border(1.dp, colors.border, RoundedCornerShape(18.dp))
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(64.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(Brush.linearGradient(listOf(NeonPink.copy(alpha = 0.25f), NeonCyan.copy(alpha = 0.2f)))),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Filled.MusicNote, contentDescription = null, tint = colors.accent, modifier = Modifier.size(32.dp))
                    }
                    Spacer(Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = track?.title ?: soundId,
                            style = MaterialTheme.typography.titleMedium,
                            color = colors.textPrimary
                        )
                        Text(
                            text = track?.artist ?: "TikNP Sound",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textSecondary
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "${formatCompactCount(track?.usesCount ?: matchingPosts.size)} videos • ${track?.durationSec ?: 30}s",
                            fontFamily = JetBrainsMonoFontFamily,
                            fontSize = 11.sp,
                            color = NeonCyan
                        )
                    }
                }
                TikNpGradientButton(
                    text = "Use This Sound",
                    icon = Icons.Filled.MusicNote,
                    onClick = { onUseSound(track?.id ?: soundId) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("sound_use_button")
                )
            }
        }

        LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (matchingPosts.isEmpty()) {
                item {
                    TikNpEmptyState(
                        title = "No shorts with this sound yet",
                        subtitle = "Tap \"Use This Sound\" to create the first short!",
                        actionLabel = "Create Short",
                        onAction = { onUseSound(track?.id ?: soundId) }
                    )
                }
            } else {
                val rows = matchingPosts.chunked(2)
                items(rows) { pair ->
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        pair.forEach { post ->
                            DiscoverPostTile(
                                post = post,
                                onClick = { onOpenVideoDetail(post.id) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        if (pair.size == 1) Spacer(Modifier.weight(1f))
                    }
                }
            }
        }
        }
    }
}
