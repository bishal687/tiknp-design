package com.example.ui.screens

import android.content.Intent
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Dns
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.HelpOutline
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Publish
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.data.model.formatCompactCount
import com.example.ui.components.BackendHealthBadge
import com.example.ui.components.ConnectionsBottomSheet
import com.example.ui.components.CreatorAvatar
import com.example.ui.components.HelpGuidelinesDialog
import com.example.ui.components.ThemeSelectorRow
import com.example.ui.components.TikNpAuroraBackdrop
import com.example.ui.components.TikNpEmptyState
import com.example.ui.components.TikNpGlassCard
import com.example.ui.components.TikNpGradientButton
import com.example.ui.components.TikNpResponsiveContainer
import com.example.ui.components.TikNpWordmark
import com.example.ui.components.VerifiedBadge
import com.example.ui.theme.ElectricViolet
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel

@Composable
fun ProfileScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onOpenWallet: () -> Unit,
    onOpenStudio: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenVideoDetail: (String) -> Unit,
    onOpenCreatorProfile: (String) -> Unit,
    onOpenChat: (String) -> Unit,
    onOpenAuth: () -> Unit = {}
) {
    val context = LocalContext.current
    val colors = LocalTikNpColors.current
    var selectedTab by remember { mutableIntStateOf(1) } // 0 = Drafts, 1 = Videos, 2 = Saved, 3 = Liked
    var showEditDialog by remember { mutableStateOf(false) }
    var connectionsMode by remember { mutableStateOf<String?>(null) }

    val tabPosts = remember(uiState.posts, selectedTab) {
        when (selectedTab) {
            0 -> uiState.draftPosts
            1 -> uiState.myPublishedPosts
            2 -> uiState.publishedPosts.filter { it.isSaved }
            else -> uiState.publishedPosts.filter { it.isLiked }
        }
    }

    val totalLikes = remember(uiState.myPublishedPosts) {
        uiState.myPublishedPosts.sumOf { it.likesCount }
    }

    TikNpResponsiveContainer(maxWidth = 840.dp) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding(),
            contentPadding = PaddingValues(bottom = 28.dp)
        ) {
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("@${uiState.prefs.myUsername}", style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
                Row {
                    IconButton(
                        onClick = {
                            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                                type = "text/plain"
                                putExtra(
                                    Intent.EXTRA_TEXT,
                                    "Follow @${uiState.prefs.myUsername} (${uiState.prefs.myDisplayName}) on TikNP!"
                                )
                            }
                            context.startActivity(Intent.createChooser(shareIntent, "Share TikNP Profile"))
                        },
                        modifier = Modifier.testTag("profile_share_icon")
                    ) {
                        Icon(Icons.Filled.Share, contentDescription = "Share profile", tint = colors.textPrimary)
                    }
                    IconButton(onClick = onOpenWallet, modifier = Modifier.testTag("profile_wallet_icon")) {
                        Icon(Icons.Filled.AccountBalanceWallet, contentDescription = "Wallet", tint = colors.textPrimary)
                    }
                    IconButton(onClick = onOpenStudio, modifier = Modifier.testTag("profile_studio_icon")) {
                        Icon(Icons.Filled.BarChart, contentDescription = "Creator Studio", tint = colors.textPrimary)
                    }
                    IconButton(onClick = onOpenSettings, modifier = Modifier.testTag("profile_settings_icon")) {
                        Icon(Icons.Filled.Settings, contentDescription = "Settings", tint = colors.textPrimary)
                    }
                }
            }
        }

        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Box(
                    modifier = Modifier.fillMaxWidth(),
                    contentAlignment = Alignment.BottomCenter
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 42.dp)
                            .height(108.dp)
                            .clip(RoundedCornerShape(24.dp))
                            .background(
                                Brush.linearGradient(
                                    listOf(
                                        NeonPink.copy(alpha = 0.80f),
                                        ElectricViolet.copy(alpha = 0.78f),
                                        NeonCyan.copy(alpha = 0.68f)
                                    )
                                )
                            )
                            .border(1.dp, Color.White.copy(alpha = 0.25f), RoundedCornerShape(24.dp))
                            .padding(14.dp)
                    ) {
                        Text(
                            text = "TikNP Creator • Nepal 🇳🇵",
                            fontFamily = JetBrainsMonoFontFamily,
                            fontSize = 11.sp,
                            color = Color.White.copy(alpha = 0.92f),
                            modifier = Modifier.align(Alignment.TopEnd)
                        )
                    }
                    Box(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(colors.bgPrimary)
                            .border(2.5.dp, Brush.linearGradient(listOf(NeonPink, NeonCyan)), CircleShape)
                            .padding(4.dp)
                    ) {
                        CreatorAvatar(displayName = uiState.prefs.myDisplayName, size = 84.dp)
                    }
                }
                Spacer(Modifier.height(10.dp))
                Text(uiState.prefs.myDisplayName, style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
                Text(uiState.prefs.myLocation, style = MaterialTheme.typography.bodySmall, color = NeonCyan)
                Spacer(Modifier.height(6.dp))
                Text(uiState.prefs.myBio, style = MaterialTheme.typography.bodyMedium, color = colors.textPrimary)
                Spacer(Modifier.height(14.dp))

                TikNpGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceEvenly
                    ) {
                        ProfileStat(
                            value = uiState.followingCreatorIds.size.toString(),
                            label = "Following",
                            modifier = Modifier
                                .clickable { connectionsMode = "Following" }
                                .testTag("profile_following_stat")
                        )
                        ProfileStat(
                            value = "1.2K",
                            label = "Followers",
                            modifier = Modifier
                                .clickable { connectionsMode = "Followers" }
                                .testTag("profile_followers_stat")
                        )
                        ProfileStat(formatCompactCount(totalLikes), "Likes")
                    }
                }

                Spacer(Modifier.height(14.dp))
                if (!uiState.prefs.isLoggedIn || uiState.prefs.isGuest) {
                    TikNpGlassCard(
                        accentGlow = true,
                        modifier = Modifier.padding(bottom = 12.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                                Text("Guest Account", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                                Text("Sign in to sync shorts, followers, coins & studio metrics.", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                            }
                            Button(
                                onClick = onOpenAuth,
                                colors = ButtonDefaults.buttonColors(containerColor = NeonPink),
                                modifier = Modifier.testTag("profile_signin_button")
                            ) {
                                Text("Sign In", color = Color.White, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = { showEditDialog = true },
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                            .testTag("profile_edit_button")
                    ) {
                        Icon(Icons.Filled.Edit, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(stringResource(R.string.profile_edit))
                    }
                    TikNpGradientButton(
                        text = stringResource(R.string.profile_studio),
                        onClick = onOpenStudio,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("profile_studio_button")
                    )
                }
            }
            Spacer(Modifier.height(14.dp))
        }

        item {
            TabRow(selectedTabIndex = selectedTab, containerColor = colors.bgPrimary) {
                Tab(selected = selectedTab == 0, onClick = { selectedTab = 0 }, text = { Text("Drafts (${uiState.draftPosts.size})") })
                Tab(selected = selectedTab == 1, onClick = { selectedTab = 1 }, text = { Text("Videos") })
                Tab(selected = selectedTab == 2, onClick = { selectedTab = 2 }, text = { Text("Saved") })
                Tab(selected = selectedTab == 3, onClick = { selectedTab = 3 }, text = { Text("Liked") })
            }
            Spacer(Modifier.height(10.dp))
        }

        if (tabPosts.isEmpty()) {
            item {
                TikNpEmptyState(
                    title = "Nothing here yet",
                    subtitle = if (selectedTab == 0) "Save drafts in Create to finish editing later." else "Videos you post, save, or like appear here."
                )
            }
        } else if (selectedTab == 0) {
            items(tabPosts, key = { it.id }) { draft ->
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
                        Column(modifier = Modifier.weight(1f)) {
                            Text(draft.caption, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary, maxLines = 2)
                            Text("${draft.soundTitle} • ${draft.genreKey}", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                        }
                        IconButton(onClick = { viewModel.publishDraft(draft.id) }) {
                            Icon(Icons.Filled.Publish, contentDescription = "Publish draft", tint = NeonPink)
                        }
                        IconButton(onClick = { viewModel.deletePost(draft.id) }) {
                            Icon(Icons.Filled.DeleteOutline, contentDescription = "Delete draft", tint = colors.textSecondary)
                        }
                    }
                }
            }
        } else {
            val rows = tabPosts.chunked(2)
            items(rows) { pair ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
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

    if (showEditDialog) {
        var name by remember { mutableStateOf(uiState.prefs.myDisplayName) }
        var handle by remember { mutableStateOf(uiState.prefs.myUsername) }
        var bio by remember { mutableStateOf(uiState.prefs.myBio) }
        var location by remember { mutableStateOf(uiState.prefs.myLocation) }

        AlertDialog(
            onDismissRequest = { showEditDialog = false },
            title = { Text("Edit Profile") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Display Name") }, singleLine = true)
                    OutlinedTextField(value = handle, onValueChange = { handle = it }, label = { Text("Username") }, singleLine = true)
                    OutlinedTextField(value = location, onValueChange = { location = it }, label = { Text("City / Region") }, singleLine = true)
                    OutlinedTextField(value = bio, onValueChange = { bio = it }, label = { Text("Bio") }, maxLines = 3)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        viewModel.updateProfile(caption = bio, visibility = null)
                        showEditDialog = false
                    },
                    modifier = Modifier.testTag("save_profile_dialog_button")
                ) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { showEditDialog = false }) { Text("Cancel") }
            }
        )
    }

    connectionsMode?.let { mode ->
        val list = remember(uiState.creators, mode) {
            if (mode == "Following") uiState.creators.filter { it.isFollowing && !it.isBlocked }
            else uiState.creators.filter { !it.isBlocked }
        }
        ConnectionsBottomSheet(
            title = if (mode == "Following") "Following (${list.size})" else "Followers",
            creators = list,
            onToggleFollow = { creatorId -> viewModel.toggleFollowCreator(creatorId) },
            onOpenProfile = onOpenCreatorProfile,
            onOpenChat = { creator -> viewModel.openChatWithCreator(creator, onOpenChat) },
            onDismiss = { connectionsMode = null }
        )
    }
}

@Composable
private fun ProfileStat(
    value: String,
    label: String,
    modifier: Modifier = Modifier
) {
    val colors = LocalTikNpColors.current
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = modifier.padding(horizontal = 6.dp, vertical = 4.dp)
    ) {
        Text(
            text = value,
            fontFamily = JetBrainsMonoFontFamily,
            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
            color = colors.textPrimary
        )
        Text(label, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
    }
}

@Composable
fun UserProfileScreen(
    creatorId: String,
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenChat: (String) -> Unit,
    onOpenVideoDetail: (String) -> Unit,
    onOpenAuth: () -> Unit = {}
) {
    val colors = LocalTikNpColors.current

    LaunchedEffect(creatorId) {
        viewModel.loadCreatorProfile(creatorId)
    }

    val creator = uiState.creators.firstOrNull { it.id == creatorId }
    val creatorPosts = remember(uiState.publishedPosts, creatorId) {
        uiState.publishedPosts.filter { it.creatorId == creatorId }
    }

    if (creator == null) {
        Column(modifier = Modifier.fillMaxSize().background(colors.bgPrimary).statusBarsPadding()) {
            IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary) }
            TikNpEmptyState(title = "Creator not found", subtitle = "This creator may be blocked or unavailable.")
        }
        return
    }

    TikNpResponsiveContainer(maxWidth = 840.dp) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding(),
            contentPadding = PaddingValues(bottom = 28.dp)
        ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("creator_profile_back")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                }
                Text("@${creator.username}", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                TextButton(onClick = {
                    viewModel.toggleBlockCreator(creator.id, creator.isBlocked)
                    onBack()
                }) {
                    Text(if (creator.isBlocked) "Unblock" else "Block", color = colors.textSecondary)
                }
            }
        }

        item {
            Column(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                CreatorAvatar(displayName = creator.displayName, size = 84.dp, isLive = creator.isLiveNow)
                Spacer(Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(creator.displayName, style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
                    if (creator.verified) {
                        Spacer(Modifier.width(6.dp))
                        VerifiedBadge()
                    }
                }
                Text(creator.location, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                Spacer(Modifier.height(8.dp))
                Text(creator.bio, style = MaterialTheme.typography.bodyMedium, color = colors.textPrimary)
                Spacer(Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                    ProfileStat(formatCompactCount(creator.followingCount), "Following")
                    ProfileStat(formatCompactCount(creator.followersCount), "Followers")
                    ProfileStat(formatCompactCount(creator.likesCount), "Likes")
                }
                Spacer(Modifier.height(14.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Button(
                        onClick = { viewModel.toggleFollowCreator(creator.id) },
                        colors = ButtonDefaults.buttonColors(containerColor = if (creator.isFollowing) colors.bgTertiary else NeonPink),
                        modifier = Modifier.weight(1f).height(46.dp).testTag("creator_follow_button")
                    ) {
                        Text(
                            text = if (creator.isFollowing) "Following" else "Follow",
                            color = if (creator.isFollowing) colors.textPrimary else Color.White,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    OutlinedButton(
                        onClick = { viewModel.openChatWithCreator(creator, onOpenChat) },
                        modifier = Modifier.weight(1f).height(46.dp).testTag("creator_message_button")
                    ) {
                        Text("Message")
                    }
                }
                if (!uiState.prefs.isLoggedIn || uiState.prefs.isGuest) {
                    Spacer(Modifier.height(10.dp))
                    TikNpGlassCard(modifier = Modifier.testTag("creator_signin_banner")) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Sign in to follow creators & send DMs across devices.",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textSecondary,
                                modifier = Modifier.weight(1f).padding(end = 8.dp)
                            )
                            TextButton(onClick = onOpenAuth) {
                                Text("Sign In", color = NeonCyan, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
                Spacer(Modifier.height(16.dp))
            }
        }

        val rows = creatorPosts.chunked(2)
        items(rows) { pair ->
            Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                pair.forEach { post ->
                    DiscoverPostTile(post = post, onClick = { onOpenVideoDetail(post.id) }, modifier = Modifier.weight(1f))
                }
                if (pair.size == 1) Spacer(Modifier.weight(1f))
            }
        }
        }
    }
}

@Composable
fun CreatorStudioScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit
) {
    val colors = LocalTikNpColors.current
    val analyticsState by viewModel.creatorAnalyticsState.collectAsStateWithLifecycle()
    val myPosts = uiState.myPublishedPosts

    LaunchedEffect(uiState.prefs.isLoggedIn, uiState.prefs.isGuest) {
        viewModel.refreshCreatorAnalytics()
    }

    val computedViews = myPosts.sumOf { it.viewsCount }
    val computedLikes = myPosts.sumOf { it.likesCount }
    val displayViews = analyticsState.views7d ?: computedViews
    val displayLikes = analyticsState.totalLikes ?: computedLikes
    val displayCoins = analyticsState.earnedCoins ?: uiState.prefs.creatorEarnedCoins
    val dailySeries = analyticsState.dailyViews

    TikNpResponsiveContainer(maxWidth = 840.dp) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = onBack, modifier = Modifier.testTag("studio_back")) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                    }
                    Text(stringResource(R.string.studio_title), style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
                }
                IconButton(
                    onClick = { viewModel.refreshCreatorAnalytics() },
                    modifier = Modifier.testTag("studio_refresh")
                ) {
                    Icon(Icons.Filled.Refresh, contentDescription = "Refresh analytics", tint = colors.textPrimary)
                }
            }
            if (analyticsState.statusDetail.isNotBlank()) {
                Text(
                    text = analyticsState.statusDetail,
                    style = MaterialTheme.typography.labelSmall,
                    color = if (analyticsState.isServerSynced) NeonCyan else colors.textSecondary,
                    modifier = Modifier.padding(start = 12.dp)
                )
            }
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                WalletStatTile(
                    label = if (analyticsState.views7d != null) "7D Views" else "Total Views",
                    value = formatCompactCount(displayViews),
                    modifier = Modifier.weight(1f)
                )
                WalletStatTile("Likes", formatCompactCount(displayLikes), Modifier.weight(1f))
                WalletStatTile("Gifts", "$displayCoins", Modifier.weight(1f))
            }
        }

        item {
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = colors.bgSecondary,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, colors.border, RoundedCornerShape(18.dp))
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("7-Day Video Views", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                    Spacer(Modifier.height(14.dp))
                    if (dailySeries.isEmpty()) {
                        Text(
                            text = if (uiState.prefs.isLoggedIn && !uiState.prefs.isGuest) {
                                "Daily analytics breakdown is awaiting backend studio metrics (/api/v1/users/me/analytics). Total post views: ${formatCompactCount(computedViews)}."
                            } else {
                                "Sign in to sync 7-day creator analytics from the TikNP backend."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textSecondary
                        )
                    } else {
                        val maxVal = (dailySeries.maxOfOrNull { it.second } ?: 1).coerceAtLeast(1).toFloat()
                        Canvas(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(140.dp)
                        ) {
                            val barWidth = size.width / (dailySeries.size * 2f)
                            dailySeries.forEachIndexed { idx, (_, value) ->
                                val barHeight = (value / maxVal) * (size.height - 16f)
                                val left = idx * (size.width / dailySeries.size) + barWidth * 0.5f
                                drawRoundRect(
                                    brush = Brush.verticalGradient(listOf(NeonPink, NeonCyan)),
                                    topLeft = Offset(left, size.height - barHeight),
                                    size = Size(barWidth, barHeight),
                                    cornerRadius = CornerRadius(12f, 12f)
                                )
                            }
                        }
                        Spacer(Modifier.height(8.dp))
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceAround) {
                            dailySeries.forEach { (day, _) ->
                                Text(day, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                            }
                        }
                    }
                }
            }
        }

        item {
            Text("Published Content Performance", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
        }

        items(myPosts, key = { it.id }) { post ->
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = colors.bgSecondary,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, colors.border, RoundedCornerShape(14.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text(post.caption, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary, maxLines = 1)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${formatCompactCount(post.viewsCount)} views • ${post.likesCount} likes • ${post.commentsCount} comments",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textSecondary
                    )
                }
            }
        }
        }
    }
}

@Composable
fun SettingsScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenAuth: () -> Unit,
    onOpenBackend: () -> Unit,
    onSignedOut: () -> Unit = onOpenAuth
) {
    val context = LocalContext.current
    val colors = LocalTikNpColors.current
    val prefs = uiState.prefs
    val portStatuses by viewModel.portStatuses.collectAsStateWithLifecycle()
    val blockedCreators = remember(uiState.creators) { uiState.creators.filter { it.isBlocked } }
    var showHelpDialog by remember { mutableStateOf(false) }

    TikNpResponsiveContainer(maxWidth = 840.dp) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("settings_back")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                }
                Text(stringResource(R.string.settings_title), style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
            }
        }

        item {
            TikNpGlassCard(
                accentGlow = true,
                onClick = onOpenBackend,
                modifier = Modifier.testTag("settings_backend_card")
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Icon(Icons.Filled.Dns, contentDescription = null, tint = NeonCyan)
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text("Backend & MediaMTX Ports", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                            Text("REST :${prefs.apiPort}, WS :${prefs.wsPort}, WebRTC :${prefs.webrtcPort}, HLS :${prefs.hlsPort}, MinIO :${prefs.minioPort}", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                        }
                    }
                    BackendHealthBadge(
                        host = prefs.backendHost,
                        portStatuses = portStatuses,
                        onClick = onOpenBackend
                    )
                }
            }
        }

        item {
            Text("Theme", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
            Spacer(Modifier.height(8.dp))
            ThemeSelectorRow(selectedKey = prefs.themeKey, onSelect = { viewModel.setTheme(it) })
        }

        item {
            Text("Privacy", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
            Spacer(Modifier.height(6.dp))
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = colors.bgSecondary,
                modifier = Modifier.border(1.dp, colors.border, RoundedCornerShape(16.dp))
            ) {
                Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)) {
                    SettingSwitchRow("Private Account", "Only approved followers can watch your videos", prefs.privateAccount) {
                        viewModel.updatePrivacy(privateAccount = it)
                    }
                    HorizontalDivider(color = colors.border)
                    SettingSwitchRow("Allow Comments", "Let viewers comment on your reels", prefs.allowComments) {
                        viewModel.updatePrivacy(allowComments = it)
                    }
                    HorizontalDivider(color = colors.border)
                    SettingSwitchRow("Allow Duets & Stitch", "Allow creators to remix your audio & clips", prefs.allowDuets) {
                        viewModel.updatePrivacy(allowDuets = it)
                    }
                    HorizontalDivider(color = colors.border)
                    SettingSwitchRow("Activity Status", "Show online indicator in Inbox", prefs.showActivityStatus) {
                        viewModel.updatePrivacy(showActivityStatus = it)
                    }
                }
            }
        }

        item {
            Text("Notifications", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
            Spacer(Modifier.height(6.dp))
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = colors.bgSecondary,
                modifier = Modifier.border(1.dp, colors.border, RoundedCornerShape(16.dp))
            ) {
                Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)) {
                    SettingSwitchRow("Likes & Reactions", "Alert when someone likes your video", prefs.pushLikes) {
                        viewModel.updatePrivacy(pushLikes = it)
                    }
                    HorizontalDivider(color = colors.border)
                    SettingSwitchRow("Comments & Replies", "Alert on new comments", prefs.pushComments) {
                        viewModel.updatePrivacy(pushComments = it)
                    }
                    HorizontalDivider(color = colors.border)
                    SettingSwitchRow("LIVE Broadcasts", "Alert when followed Nepal creators go LIVE", prefs.pushLive) {
                        viewModel.updatePrivacy(pushLive = it)
                    }
                }
            }
        }

        if (blockedCreators.isNotEmpty()) {
            item {
                Text("Blocked Accounts", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                blockedCreators.forEach { creator ->
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("@${creator.username}", color = colors.textPrimary)
                        TextButton(onClick = { viewModel.toggleBlockCreator(creator.id, true) }) { Text("Unblock") }
                    }
                }
            }
        }

        item {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = colors.bgSecondary,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, colors.border, RoundedCornerShape(16.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Account Session", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                    Text(
                        text = if (prefs.isGuest || !prefs.isLoggedIn) "Guest Mode (Sign in to sync)" else "${prefs.myDisplayName} (${prefs.authEmail})",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textSecondary
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = onOpenAuth, modifier = Modifier.weight(1f)) {
                            Text(if (prefs.isGuest || !prefs.isLoggedIn) "Sign In" else "Switch Account")
                        }
                        Button(
                            onClick = {
                                viewModel.signOut(context)
                                onSignedOut()
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = NeonPink),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Sign Out")
                        }
                    }
                }
            }
        }

        item {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = colors.bgSecondary,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, colors.border, RoundedCornerShape(16.dp))
                    .clickable { showHelpDialog = true }
                    .testTag("settings_help_guidelines_card")
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Icon(Icons.Filled.HelpOutline, contentDescription = null, tint = NeonCyan)
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = stringResource(R.string.help_guidelines),
                            style = MaterialTheme.typography.titleSmall,
                            color = colors.textPrimary
                        )
                        Text(
                            text = "Creator safety rules, reporting & 90% gift payout policy",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textSecondary
                        )
                    }
                }
            }
        }
        }
    }

    if (showHelpDialog) {
        HelpGuidelinesDialog(onDismiss = { showHelpDialog = false })
    }
}

@Composable
private fun SettingSwitchRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    val colors = LocalTikNpColors.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(title, style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium), color = colors.textPrimary)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
