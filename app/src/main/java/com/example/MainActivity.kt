package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Mail
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Mail
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.windowsizeclass.ExperimentalMaterial3WindowSizeClassApi
import androidx.compose.material3.windowsizeclass.WindowWidthSizeClass
import androidx.compose.material3.windowsizeclass.calculateWindowSizeClass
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
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.example.ui.components.MoreMenuBottomSheet
import com.example.ui.navigation.TikNpRoute
import com.example.ui.screens.AuthScreen
import com.example.ui.screens.BackendCenterScreen
import com.example.ui.screens.ChatThreadScreen
import com.example.ui.screens.CoinRechargeScreen
import com.example.ui.screens.CreateScreen
import com.example.ui.screens.CreatorStudioScreen
import com.example.ui.screens.DiscoverScreen
import com.example.ui.screens.EarningsScreen
import com.example.ui.screens.FeedScreen
import com.example.ui.screens.GiftCatalogScreen
import com.example.ui.screens.GoLivePreviewScreen
import com.example.ui.screens.HashtagDetailScreen
import com.example.ui.screens.InboxScreen
import com.example.ui.screens.LiveDiscoveryScreen
import com.example.ui.screens.LiveRoomScreen
import com.example.ui.screens.NotificationsScreen
import com.example.ui.screens.ProfileScreen
import com.example.ui.screens.SettingsScreen
import com.example.ui.screens.UserProfileScreen
import com.example.ui.screens.VideoDetailScreen
import com.example.ui.screens.WalletScreen
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.TikNpTheme
import com.example.ui.theme.TikNpThemeMode
import com.example.ui.viewmodel.TikNpViewModel

class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalMaterial3WindowSizeClassApi::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val app = application as TikNpApplication
        setContent {
            val windowSizeClass = calculateWindowSizeClass(this)
            val vm: TikNpViewModel = viewModel(
                factory = TikNpViewModel.Factory(
                    repository = app.repository,
                    apiClient = app.apiClient,
                    webSocketClient = app.webSocketClient,
                    webRtcEngine = app.webRtcEngine
                )
            )
            val uiState by vm.uiState.collectAsStateWithLifecycle()

            TikNpTheme(themeMode = TikNpThemeMode.fromKey(uiState.prefs.themeKey)) {
                TikNpAppShell(
                    viewModel = vm,
                    isExpandedWidth = windowSizeClass.widthSizeClass == WindowWidthSizeClass.Expanded
                )
            }
        }
    }
}

@Composable
private fun TikNpAppShell(
    viewModel: TikNpViewModel,
    isExpandedWidth: Boolean
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val portStatuses by viewModel.portStatuses.collectAsStateWithLifecycle()
    val colors = LocalTikNpColors.current
    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDest = navBackStackEntry?.destination
    val snackbarHostState = remember { SnackbarHostState() }
    var showMoreSheet by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        viewModel.toastEvents.collect { message ->
            snackbarHostState.showSnackbar(message)
        }
    }

    val isHome = currentDest?.hasRoute<TikNpRoute.Home>() == true
    val isDiscover = currentDest?.hasRoute<TikNpRoute.Discover>() == true
    val isCreate = currentDest?.hasRoute<TikNpRoute.Create>() == true
    val isInbox = currentDest?.hasRoute<TikNpRoute.Inbox>() == true
    val isProfile = currentDest?.hasRoute<TikNpRoute.Profile>() == true
    val showTopLevelNav = isHome || isDiscover || isCreate || isInbox || isProfile

    fun navigateTopLevel(route: TikNpRoute) {
        navController.navigate(route) {
            popUpTo(navController.graph.findStartDestination().id) {
                saveState = true
            }
            launchSingleTop = true
            restoreState = true
        }
    }

    Row(modifier = Modifier.fillMaxSize()) {
        if (isExpandedWidth && showTopLevelNav) {
            NavigationRail(
                containerColor = if (isHome) Color(0xFF0E0E10) else colors.bgSecondary,
                contentColor = if (isHome) Color.White else colors.textPrimary
            ) {
                NavigationRailItem(
                    selected = isHome,
                    onClick = { navigateTopLevel(TikNpRoute.Home) },
                    icon = { Icon(if (isHome) Icons.Filled.Home else Icons.Outlined.Home, contentDescription = "Home") },
                    label = { Text(stringResource(R.string.nav_home)) }
                )
                NavigationRailItem(
                    selected = isDiscover,
                    onClick = { navigateTopLevel(TikNpRoute.Discover) },
                    icon = { Icon(if (isDiscover) Icons.Filled.Explore else Icons.Outlined.Explore, contentDescription = "Discover") },
                    label = { Text(stringResource(R.string.nav_discover)) }
                )
                NavigationRailItem(
                    selected = isCreate,
                    onClick = { navigateTopLevel(TikNpRoute.Create) },
                    icon = { Icon(Icons.Filled.Add, contentDescription = "Create") },
                    label = { Text(stringResource(R.string.nav_create)) }
                )
                NavigationRailItem(
                    selected = isInbox,
                    onClick = { navigateTopLevel(TikNpRoute.Inbox) },
                    icon = {
                        BadgedBox(badge = {
                            if (uiState.totalInboxBadge > 0) Badge { Text(uiState.totalInboxBadge.toString()) }
                        }) {
                            Icon(if (isInbox) Icons.Filled.Mail else Icons.Outlined.Mail, contentDescription = "Inbox")
                        }
                    },
                    label = { Text(stringResource(R.string.nav_inbox)) }
                )
                NavigationRailItem(
                    selected = isProfile,
                    onClick = { navigateTopLevel(TikNpRoute.Profile) },
                    icon = { Icon(if (isProfile) Icons.Filled.Person else Icons.Outlined.Person, contentDescription = "Profile") },
                    label = { Text(stringResource(R.string.nav_profile)) }
                )
            }
        }

        Scaffold(
            contentWindowInsets = WindowInsets(0, 0, 0, 0),
            snackbarHost = { SnackbarHost(snackbarHostState) },
            bottomBar = {
                if (!isExpandedWidth && showTopLevelNav) {
                    val barBg = if (isHome) Color(0xFF0C0C0E) else colors.bgSecondary
                    val itemColor = if (isHome) Color.White else colors.textPrimary
                    val unselectedColor = if (isHome) Color.White.copy(alpha = 0.62f) else colors.textSecondary
                    NavigationBar(
                        containerColor = barBg,
                        modifier = Modifier.navigationBarsPadding(),
                        tonalElevation = 0.dp
                    ) {
                        NavigationBarItem(
                            selected = isHome,
                            onClick = { navigateTopLevel(TikNpRoute.Home) },
                            icon = { Icon(if (isHome) Icons.Filled.Home else Icons.Outlined.Home, contentDescription = stringResource(R.string.nav_home)) },
                            label = { Text(stringResource(R.string.nav_home)) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = itemColor,
                                selectedTextColor = itemColor,
                                unselectedIconColor = unselectedColor,
                                unselectedTextColor = unselectedColor,
                                indicatorColor = Color.Transparent
                            ),
                            modifier = Modifier.testTag("bottom_nav_home")
                        )
                        NavigationBarItem(
                            selected = isDiscover,
                            onClick = { navigateTopLevel(TikNpRoute.Discover) },
                            icon = { Icon(if (isDiscover) Icons.Filled.Explore else Icons.Outlined.Explore, contentDescription = stringResource(R.string.nav_discover)) },
                            label = { Text(stringResource(R.string.nav_discover)) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = itemColor,
                                selectedTextColor = itemColor,
                                unselectedIconColor = unselectedColor,
                                unselectedTextColor = unselectedColor,
                                indicatorColor = Color.Transparent
                            ),
                            modifier = Modifier.testTag("bottom_nav_discover")
                        )
                        NavigationBarItem(
                            selected = isCreate,
                            onClick = { navigateTopLevel(TikNpRoute.Create) },
                            icon = {
                                Box(
                                    modifier = Modifier
                                        .size(44.dp, 32.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(Brush.horizontalGradient(listOf(NeonCyan, NeonPink))),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(Icons.Filled.Add, contentDescription = stringResource(R.string.nav_create), tint = Color.White)
                                }
                            },
                            label = { Text(stringResource(R.string.nav_create)) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedTextColor = itemColor,
                                unselectedTextColor = unselectedColor,
                                indicatorColor = Color.Transparent
                            ),
                            modifier = Modifier.testTag("bottom_nav_create")
                        )
                        NavigationBarItem(
                            selected = isInbox,
                            onClick = { navigateTopLevel(TikNpRoute.Inbox) },
                            icon = {
                                BadgedBox(badge = {
                                    if (uiState.totalInboxBadge > 0) {
                                        Badge(containerColor = NeonPink, contentColor = Color.White) {
                                            Text(uiState.totalInboxBadge.toString())
                                        }
                                    }
                                }) {
                                    Icon(if (isInbox) Icons.Filled.Mail else Icons.Outlined.Mail, contentDescription = stringResource(R.string.nav_inbox))
                                }
                            },
                            label = { Text(stringResource(R.string.nav_inbox)) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = itemColor,
                                selectedTextColor = itemColor,
                                unselectedIconColor = unselectedColor,
                                unselectedTextColor = unselectedColor,
                                indicatorColor = Color.Transparent
                            ),
                            modifier = Modifier.testTag("bottom_nav_inbox")
                        )
                        NavigationBarItem(
                            selected = isProfile,
                            onClick = { navigateTopLevel(TikNpRoute.Profile) },
                            icon = { Icon(if (isProfile) Icons.Filled.Person else Icons.Outlined.Person, contentDescription = stringResource(R.string.nav_profile)) },
                            label = { Text(stringResource(R.string.nav_profile)) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = itemColor,
                                selectedTextColor = itemColor,
                                unselectedIconColor = unselectedColor,
                                unselectedTextColor = unselectedColor,
                                indicatorColor = Color.Transparent
                            ),
                            modifier = Modifier.testTag("bottom_nav_profile")
                        )
                    }
                }
            }
        ) { innerPadding ->
            NavHost(
                navController = navController,
                startDestination = TikNpRoute.Home,
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                composable<TikNpRoute.Home> {
                    FeedScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onOpenDiscover = { navigateTopLevel(TikNpRoute.Discover) },
                        onOpenLive = { navController.navigate(TikNpRoute.LiveDiscovery) },
                        onOpenCreatorProfile = { creatorId ->
                            if (creatorId == "me") navigateTopLevel(TikNpRoute.Profile)
                            else navController.navigate(TikNpRoute.UserProfile(creatorId))
                        },
                        onOpenHashtag = { tag -> navController.navigate(TikNpRoute.HashtagDetail(tag)) },
                        onOpenRecharge = { navController.navigate(TikNpRoute.CoinRecharge) },
                        onOpenMoreMenu = { showMoreSheet = true }
                    )
                }

                composable<TikNpRoute.Discover> {
                    DiscoverScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onOpenLiveDiscovery = { navController.navigate(TikNpRoute.LiveDiscovery) },
                        onOpenLiveRoom = { id -> navController.navigate(TikNpRoute.LiveRoom(id)) },
                        onGoLive = { navController.navigate(TikNpRoute.GoLivePreview) },
                        onOpenCreatorProfile = { id -> navController.navigate(TikNpRoute.UserProfile(id)) },
                        onOpenHashtag = { tag -> navController.navigate(TikNpRoute.HashtagDetail(tag)) },
                        onOpenVideoDetail = { id -> navController.navigate(TikNpRoute.VideoDetail(id)) }
                    )
                }

                composable<TikNpRoute.Create> {
                    CreateScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onOpenGoLive = { navController.navigate(TikNpRoute.GoLivePreview) },
                        onPublished = { navigateTopLevel(TikNpRoute.Home) },
                        onSavedDraft = { navigateTopLevel(TikNpRoute.Profile) }
                    )
                }

                composable<TikNpRoute.Inbox> {
                    InboxScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onOpenNotifications = { navController.navigate(TikNpRoute.Notifications) },
                        onOpenChat = { id -> navController.navigate(TikNpRoute.ChatThread(id)) }
                    )
                }

                composable<TikNpRoute.Profile> {
                    ProfileScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onOpenWallet = { navController.navigate(TikNpRoute.Wallet) },
                        onOpenStudio = { navController.navigate(TikNpRoute.Studio) },
                        onOpenSettings = { navController.navigate(TikNpRoute.Settings) },
                        onOpenVideoDetail = { id -> navController.navigate(TikNpRoute.VideoDetail(id)) },
                        onOpenCreatorProfile = { id -> navController.navigate(TikNpRoute.UserProfile(id)) },
                        onOpenChat = { id -> navController.navigate(TikNpRoute.ChatThread(id)) }
                    )
                }

                composable<TikNpRoute.LiveDiscovery> {
                    LiveDiscoveryScreen(
                        uiState = uiState,
                        onBack = { navController.popBackStack() },
                        onRefresh = { viewModel.refreshLiveSessions() },
                        onJoinRoom = { id -> navController.navigate(TikNpRoute.LiveRoom(id)) },
                        onGoLive = { navController.navigate(TikNpRoute.GoLivePreview) }
                    )
                }

                composable<TikNpRoute.LiveRoom> { backStackEntry ->
                    val route = backStackEntry.toRoute<TikNpRoute.LiveRoom>()
                    LiveRoomScreen(
                        sessionId = route.sessionId,
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenRecharge = { navController.navigate(TikNpRoute.CoinRecharge) }
                    )
                }

                composable<TikNpRoute.GoLivePreview> {
                    GoLivePreviewScreen(
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenBackendCenter = { navController.navigate(TikNpRoute.BackendCenter) },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) },
                        onBroadcastStarted = { sessionId ->
                            navController.popBackStack()
                            navController.navigate(TikNpRoute.LiveRoom(sessionId))
                        }
                    )
                }

                composable<TikNpRoute.BackendCenter> {
                    BackendCenterScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() }
                    )
                }

                composable<TikNpRoute.Notifications> {
                    NotificationsScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenCreatorProfile = { id -> navController.navigate(TikNpRoute.UserProfile(id)) }
                    )
                }

                composable<TikNpRoute.ChatThread> { backStackEntry ->
                    val route = backStackEntry.toRoute<TikNpRoute.ChatThread>()
                    ChatThreadScreen(
                        conversationId = route.conversationId,
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() }
                    )
                }

                composable<TikNpRoute.Wallet> {
                    WalletScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenRecharge = { navController.navigate(TikNpRoute.CoinRecharge) },
                        onOpenGifts = { navController.navigate(TikNpRoute.GiftCatalog) },
                        onOpenEarnings = { navController.navigate(TikNpRoute.Earnings) }
                    )
                }

                composable<TikNpRoute.CoinRecharge> {
                    CoinRechargeScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() }
                    )
                }

                composable<TikNpRoute.GiftCatalog> {
                    GiftCatalogScreen(
                        uiState = uiState,
                        onBack = { navController.popBackStack() },
                        onOpenRecharge = { navController.navigate(TikNpRoute.CoinRecharge) }
                    )
                }

                composable<TikNpRoute.Earnings> {
                    EarningsScreen(
                        uiState = uiState,
                        onBack = { navController.popBackStack() }
                    )
                }

                composable<TikNpRoute.Studio> {
                    CreatorStudioScreen(
                        uiState = uiState,
                        onBack = { navController.popBackStack() }
                    )
                }

                composable<TikNpRoute.Settings> {
                    SettingsScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) },
                        onOpenBackend = { navController.navigate(TikNpRoute.BackendCenter) }
                    )
                }

                composable<TikNpRoute.Auth> {
                    AuthScreen(
                        viewModel = viewModel,
                        onAuthenticated = {
                            navController.popBackStack()
                            navigateTopLevel(TikNpRoute.Home)
                        }
                    )
                }

                composable<TikNpRoute.UserProfile> { backStackEntry ->
                    val route = backStackEntry.toRoute<TikNpRoute.UserProfile>()
                    UserProfileScreen(
                        creatorId = route.creatorId,
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenChat = { convId -> navController.navigate(TikNpRoute.ChatThread(convId)) },
                        onOpenVideoDetail = { postId -> navController.navigate(TikNpRoute.VideoDetail(postId)) }
                    )
                }

                composable<TikNpRoute.HashtagDetail> { backStackEntry ->
                    val route = backStackEntry.toRoute<TikNpRoute.HashtagDetail>()
                    HashtagDetailScreen(
                        tag = route.tag,
                        uiState = uiState,
                        onBack = { navController.popBackStack() },
                        onOpenVideoDetail = { postId -> navController.navigate(TikNpRoute.VideoDetail(postId)) }
                    )
                }

                composable<TikNpRoute.VideoDetail> { backStackEntry ->
                    val route = backStackEntry.toRoute<TikNpRoute.VideoDetail>()
                    VideoDetailScreen(
                        postId = route.postId,
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenCreatorProfile = { creatorId ->
                            if (creatorId == "me") navigateTopLevel(TikNpRoute.Profile)
                            else navController.navigate(TikNpRoute.UserProfile(creatorId))
                        }
                    )
                }
            }
        }
    }

    if (showMoreSheet) {
        MoreMenuBottomSheet(
            themeKey = uiState.prefs.themeKey,
            coinBalance = uiState.prefs.coinBalance,
            unreadNotifications = uiState.unreadNotificationsCount,
            backendHost = uiState.prefs.backendHost,
            portStatuses = portStatuses,
            onSelectTheme = { viewModel.setTheme(it) },
            onNavigateLive = { navController.navigate(TikNpRoute.LiveDiscovery) },
            onNavigateGoLive = { navController.navigate(TikNpRoute.GoLivePreview) },
            onNavigateBackend = { navController.navigate(TikNpRoute.BackendCenter) },
            onNavigateNotifications = { navController.navigate(TikNpRoute.Notifications) },
            onNavigateWallet = { navController.navigate(TikNpRoute.Wallet) },
            onNavigateGifts = { navController.navigate(TikNpRoute.GiftCatalog) },
            onNavigateEarnings = { navController.navigate(TikNpRoute.Earnings) },
            onNavigateStudio = { navController.navigate(TikNpRoute.Studio) },
            onNavigateSettings = { navController.navigate(TikNpRoute.Settings) },
            onNavigateAuth = { navController.navigate(TikNpRoute.Auth) },
            onDismiss = { showMoreSheet = false }
        )
    }
}
