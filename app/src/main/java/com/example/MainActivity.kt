package com.example

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.core.view.WindowCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LiveTv
import androidx.compose.material.icons.filled.Mail
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.CardGiftcard
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.LiveTv
import androidx.compose.material.icons.outlined.Mail
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.windowsizeclass.ExperimentalMaterial3WindowSizeClassApi
import androidx.compose.material3.windowsizeclass.WindowWidthSizeClass
import androidx.compose.material3.windowsizeclass.calculateWindowSizeClass
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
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
import com.example.ui.components.CreateMenuBottomSheet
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
import com.example.ui.screens.SoundDetailScreen
import com.example.ui.screens.SplashGateScreen
import com.example.ui.screens.UserProfileScreen
import com.example.ui.screens.VideoDetailScreen
import com.example.ui.screens.WalletScreen
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.TikNpTheme
import com.example.ui.theme.TikNpThemeMode
import com.example.ui.viewmodel.StartupDestination
import com.example.ui.viewmodel.TikNpViewModel

class MainActivity : ComponentActivity() {
    private val _pendingDeepLink = MutableStateFlow<Uri?>(null)
    private val pendingDeepLink: StateFlow<Uri?> = _pendingDeepLink.asStateFlow()

    @Volatile
    private var isStartupChecking: Boolean = true

    @OptIn(ExperimentalMaterial3WindowSizeClassApi::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        val splashScreen = installSplashScreen()
        splashScreen.setKeepOnScreenCondition { isStartupChecking }
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        _pendingDeepLink.value = intent?.data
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
            val startupDestination by vm.startupDestination.collectAsStateWithLifecycle()
            val deepLinkUri by pendingDeepLink.collectAsStateWithLifecycle()

            LaunchedEffect(startupDestination) {
                isStartupChecking = startupDestination == StartupDestination.CHECKING
            }

            LaunchedEffect(deepLinkUri) {
                val uri = deepLinkUri ?: return@LaunchedEffect
                vm.handlePaymentCallbackUri(uri)
                _pendingDeepLink.value = null
            }

            TikNpTheme(themeMode = TikNpThemeMode.fromKey(uiState.prefs.themeKey)) {
                TikNpAppShell(
                    viewModel = vm,
                    isExpandedWidth = windowSizeClass.widthSizeClass == WindowWidthSizeClass.Expanded
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        intent.data?.let { uri ->
            _pendingDeepLink.value = uri
        }
    }
}

@Composable
private fun TikNpAppShell(
    viewModel: TikNpViewModel,
    isExpandedWidth: Boolean
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val startupDestination by viewModel.startupDestination.collectAsStateWithLifecycle()
    val portStatuses by viewModel.portStatuses.collectAsStateWithLifecycle()
    val colors = LocalTikNpColors.current
    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDest = navBackStackEntry?.destination
    val snackbarHostState = remember { SnackbarHostState() }
    var showMoreSheet by remember { mutableStateOf(false) }
    var showCreateMenuSheet by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        viewModel.toastEvents.collect { message ->
            snackbarHostState.showSnackbar(message)
        }
    }

    LaunchedEffect(Unit) {
        viewModel.sessionExpiredNav.collect {
            showMoreSheet = false
            showCreateMenuSheet = false
            navController.navigate(TikNpRoute.Auth) {
                popUpTo(0) { inclusive = true }
                launchSingleTop = true
            }
        }
    }

    val isSplash = currentDest?.hasRoute<TikNpRoute.Splash>() == true

    LaunchedEffect(startupDestination, isSplash) {
        if (isSplash && startupDestination != StartupDestination.CHECKING) {
            val target = if (startupDestination == StartupDestination.HOME) {
                TikNpRoute.Home
            } else {
                TikNpRoute.Auth
            }
            navController.navigate(target) {
                popUpTo(TikNpRoute.Splash) { inclusive = true }
                launchSingleTop = true
            }
        }
    }

    val isHome = currentDest?.hasRoute<TikNpRoute.Home>() == true
    val isDiscover = currentDest?.hasRoute<TikNpRoute.Discover>() == true
    val isCreate = currentDest?.hasRoute<TikNpRoute.Create>() == true
    val isInbox = currentDest?.hasRoute<TikNpRoute.Inbox>() == true
    val isProfile = currentDest?.hasRoute<TikNpRoute.Profile>() == true
    val isLiveDiscovery = currentDest?.hasRoute<TikNpRoute.LiveDiscovery>() == true
    val isNotifications = currentDest?.hasRoute<TikNpRoute.Notifications>() == true
    val isWallet = currentDest?.hasRoute<TikNpRoute.Wallet>() == true
    val isGiftCatalog = currentDest?.hasRoute<TikNpRoute.GiftCatalog>() == true
    val isSettings = currentDest?.hasRoute<TikNpRoute.Settings>() == true
    val showTopLevelNav = isHome || isDiscover || isCreate || isInbox || isProfile
    val showExpandedRail = showTopLevelNav || isLiveDiscovery || isNotifications || isWallet || isGiftCatalog || isSettings
    val view = LocalView.current
    val useDarkSystemIcons = !colors.isDark && !isHome && !isCreate && !isSplash

    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window ?: return@SideEffect
            val controller = WindowCompat.getInsetsController(window, view)
            controller.isAppearanceLightStatusBars = useDarkSystemIcons
            controller.isAppearanceLightNavigationBars = useDarkSystemIcons
        }
    }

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
        if (isExpandedWidth && showExpandedRail) {
            val railColors = NavigationRailItemDefaults.colors(
                selectedIconColor = if (isHome) NeonPink else colors.accent,
                selectedTextColor = if (isHome) Color.White else colors.textPrimary,
                unselectedIconColor = if (isHome) Color.White.copy(alpha = 0.65f) else colors.textSecondary,
                unselectedTextColor = if (isHome) Color.White.copy(alpha = 0.65f) else colors.textSecondary,
                indicatorColor = (if (isHome) NeonPink else colors.accent).copy(alpha = 0.16f)
            )
            NavigationRail(
                containerColor = if (isHome) Color(0xFF0E0E10) else colors.bgSecondary,
                contentColor = if (isHome) Color.White else colors.textPrimary,
                header = {
                    Box(
                        modifier = Modifier
                            .padding(top = 12.dp, bottom = 6.dp)
                            .size(40.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(Brush.linearGradient(listOf(NeonPink, com.example.ui.theme.ElectricViolet, NeonCyan)))
                            .border(1.dp, Color.White.copy(alpha = 0.25f), RoundedCornerShape(12.dp)),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "NP",
                            color = Color.White,
                            style = MaterialTheme.typography.labelLarge
                        )
                    }
                }
            ) {
                Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                    NavigationRailItem(
                        selected = isHome,
                        onClick = { navigateTopLevel(TikNpRoute.Home) },
                        icon = { Icon(if (isHome) Icons.Filled.Home else Icons.Outlined.Home, contentDescription = "Home") },
                        label = { Text(stringResource(R.string.nav_home)) },
                        colors = railColors,
                        modifier = Modifier.testTag("rail_home")
                    )
                    NavigationRailItem(
                        selected = isDiscover,
                        onClick = { navigateTopLevel(TikNpRoute.Discover) },
                        icon = { Icon(if (isDiscover) Icons.Filled.Explore else Icons.Outlined.Explore, contentDescription = "Discover") },
                        label = { Text(stringResource(R.string.nav_discover)) },
                        colors = railColors,
                        modifier = Modifier.testTag("rail_discover")
                    )
                    NavigationRailItem(
                        selected = isCreate || showCreateMenuSheet,
                        onClick = { showCreateMenuSheet = true },
                        icon = { Icon(Icons.Filled.Add, contentDescription = "Create") },
                        label = { Text(stringResource(R.string.nav_create)) },
                        modifier = Modifier.testTag("rail_create")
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
                        label = { Text(stringResource(R.string.nav_inbox)) },
                        modifier = Modifier.testTag("rail_inbox")
                    )
                    NavigationRailItem(
                        selected = isProfile,
                        onClick = { navigateTopLevel(TikNpRoute.Profile) },
                        icon = { Icon(if (isProfile) Icons.Filled.Person else Icons.Outlined.Person, contentDescription = "Profile") },
                        label = { Text(stringResource(R.string.nav_profile)) },
                        modifier = Modifier.testTag("rail_profile")
                    )
                    HorizontalDivider(
                        color = colors.border.copy(alpha = 0.5f),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                    NavigationRailItem(
                        selected = isLiveDiscovery,
                        onClick = { navController.navigate(TikNpRoute.LiveDiscovery) { launchSingleTop = true } },
                        icon = { Icon(if (isLiveDiscovery) Icons.Filled.LiveTv else Icons.Outlined.LiveTv, contentDescription = "LIVE") },
                        label = { Text("LIVE") },
                        modifier = Modifier.testTag("rail_live")
                    )
                    NavigationRailItem(
                        selected = isNotifications,
                        onClick = { navController.navigate(TikNpRoute.Notifications) { launchSingleTop = true } },
                        icon = {
                            BadgedBox(badge = {
                                if (uiState.unreadNotificationsCount > 0) Badge { Text(uiState.unreadNotificationsCount.toString()) }
                            }) {
                                Icon(if (isNotifications) Icons.Filled.Notifications else Icons.Outlined.Notifications, contentDescription = "Notifications")
                            }
                        },
                        label = { Text("Alerts") },
                        modifier = Modifier.testTag("rail_notifications")
                    )
                    NavigationRailItem(
                        selected = isWallet,
                        onClick = { navController.navigate(TikNpRoute.Wallet) { launchSingleTop = true } },
                        icon = { Icon(if (isWallet) Icons.Filled.AccountBalanceWallet else Icons.Outlined.AccountBalanceWallet, contentDescription = "Wallet") },
                        label = { Text("Wallet") },
                        modifier = Modifier.testTag("rail_wallet")
                    )
                    NavigationRailItem(
                        selected = isGiftCatalog,
                        onClick = { navController.navigate(TikNpRoute.GiftCatalog) { launchSingleTop = true } },
                        icon = { Icon(if (isGiftCatalog) Icons.Filled.CardGiftcard else Icons.Outlined.CardGiftcard, contentDescription = "Gifts") },
                        label = { Text("Gifts") },
                        modifier = Modifier.testTag("rail_gifts")
                    )
                    NavigationRailItem(
                        selected = isSettings,
                        onClick = { navController.navigate(TikNpRoute.Settings) { launchSingleTop = true } },
                        icon = { Icon(if (isSettings) Icons.Filled.Settings else Icons.Outlined.Settings, contentDescription = "Settings") },
                        label = { Text("Settings") },
                        modifier = Modifier.testTag("rail_settings")
                    )
                }
            }
        }

        Scaffold(
            contentWindowInsets = WindowInsets(0, 0, 0, 0),
            snackbarHost = { SnackbarHost(snackbarHostState) },
            bottomBar = {
                if (!isExpandedWidth && showTopLevelNav) {
                    val barBg = if (isHome) Color(0xFF0B0B0F) else colors.bgSecondary
                    val itemColor = if (isHome) Color.White else colors.accent
                    val unselectedColor = if (isHome) Color.White.copy(alpha = 0.62f) else colors.textSecondary
                    val indicatorTint = (if (isHome) NeonPink else colors.accent).copy(alpha = 0.14f)
                    Column(modifier = Modifier.background(barBg)) {
                        HorizontalDivider(
                            color = if (isHome) Color.White.copy(alpha = 0.10f) else colors.border.copy(alpha = 0.7f),
                            thickness = 0.75.dp
                        )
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
                                    selectedTextColor = if (isHome) Color.White else colors.textPrimary,
                                    unselectedIconColor = unselectedColor,
                                    unselectedTextColor = unselectedColor,
                                    indicatorColor = indicatorTint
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
                            selected = isCreate || showCreateMenuSheet,
                            onClick = { showCreateMenuSheet = true },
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
                                selectedTextColor = if (isHome) Color.White else colors.textPrimary,
                                unselectedIconColor = unselectedColor,
                                unselectedTextColor = unselectedColor,
                                indicatorColor = indicatorTint
                            ),
                            modifier = Modifier.testTag("bottom_nav_profile")
                        )
                    }
                    }
                }
            }
        ) { innerPadding ->
            NavHost(
                navController = navController,
                startDestination = TikNpRoute.Splash,
                enterTransition = {
                    fadeIn(animationSpec = tween(220)) + scaleIn(initialScale = 0.985f, animationSpec = tween(220))
                },
                exitTransition = {
                    fadeOut(animationSpec = tween(170))
                },
                popEnterTransition = {
                    fadeIn(animationSpec = tween(210)) + scaleIn(initialScale = 0.985f, animationSpec = tween(210))
                },
                popExitTransition = {
                    fadeOut(animationSpec = tween(170))
                },
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                composable<TikNpRoute.Splash> {
                    SplashGateScreen()
                }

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
                        onOpenSound = { soundId -> navController.navigate(TikNpRoute.SoundDetail(soundId)) },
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
                        onOpenSoundDetail = { id -> navController.navigate(TikNpRoute.SoundDetail(id)) },
                        onOpenVideoDetail = { id -> navController.navigate(TikNpRoute.VideoDetail(id)) }
                    )
                }

                composable<TikNpRoute.Create> { backStackEntry ->
                    val route = backStackEntry.toRoute<TikNpRoute.Create>()
                    CreateScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        initialSoundId = route.initialSoundId,
                        onBack = { navController.popBackStack() },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) },
                        onPublished = { navigateTopLevel(TikNpRoute.Home) },
                        onSavedDraft = { navigateTopLevel(TikNpRoute.Profile) }
                    )
                }

                composable<TikNpRoute.Inbox> {
                    InboxScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onOpenNotifications = { navController.navigate(TikNpRoute.Notifications) },
                        onOpenChat = { id -> navController.navigate(TikNpRoute.ChatThread(id)) },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) }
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
                        onOpenChat = { id -> navController.navigate(TikNpRoute.ChatThread(id)) },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) }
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
                        onOpenRecharge = { navController.navigate(TikNpRoute.CoinRecharge) },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) }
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
                        onOpenCreatorProfile = { id -> navController.navigate(TikNpRoute.UserProfile(id)) },
                        onOpenVideoDetail = { postId -> navController.navigate(TikNpRoute.VideoDetail(postId)) },
                        onOpenLiveRoom = { sessionId -> navController.navigate(TikNpRoute.LiveRoom(sessionId)) }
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
                        onOpenEarnings = { navController.navigate(TikNpRoute.Earnings) },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) }
                    )
                }

                composable<TikNpRoute.CoinRecharge> {
                    CoinRechargeScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) }
                    )
                }

                composable<TikNpRoute.GiftCatalog> {
                    GiftCatalogScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenRecharge = { navController.navigate(TikNpRoute.CoinRecharge) }
                    )
                }

                composable<TikNpRoute.Earnings> {
                    EarningsScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() }
                    )
                }

                composable<TikNpRoute.Studio> {
                    CreatorStudioScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() }
                    )
                }

                composable<TikNpRoute.Settings> {
                    SettingsScreen(
                        uiState = uiState,
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) },
                        onOpenBackend = { navController.navigate(TikNpRoute.BackendCenter) },
                        onSignedOut = {
                            navController.navigate(TikNpRoute.Auth) {
                                popUpTo(0) { inclusive = true }
                                launchSingleTop = true
                            }
                        }
                    )
                }

                composable<TikNpRoute.Auth> {
                    AuthScreen(
                        viewModel = viewModel,
                        onAuthenticated = {
                            if (navController.previousBackStackEntry != null) {
                                navController.popBackStack()
                            } else {
                                navController.navigate(TikNpRoute.Home) {
                                    popUpTo(TikNpRoute.Auth) { inclusive = true }
                                    launchSingleTop = true
                                }
                            }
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
                        onOpenVideoDetail = { postId -> navController.navigate(TikNpRoute.VideoDetail(postId)) },
                        onOpenAuth = { navController.navigate(TikNpRoute.Auth) }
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

                composable<TikNpRoute.SoundDetail> { backStackEntry ->
                    val route = backStackEntry.toRoute<TikNpRoute.SoundDetail>()
                    SoundDetailScreen(
                        soundId = route.soundId,
                        uiState = uiState,
                        onBack = { navController.popBackStack() },
                        onOpenVideoDetail = { postId -> navController.navigate(TikNpRoute.VideoDetail(postId)) },
                        onUseSound = { id -> navController.navigate(TikNpRoute.Create(initialSoundId = id)) }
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

    if (showCreateMenuSheet) {
        CreateMenuBottomSheet(
            isSignedIn = uiState.prefs.isLoggedIn && !uiState.prefs.isGuest,
            onCreateShort = { navController.navigate(TikNpRoute.Create()) },
            onGoLive = { navController.navigate(TikNpRoute.GoLivePreview) },
            onOpenAuth = { navController.navigate(TikNpRoute.Auth) },
            onDismiss = { showCreateMenuSheet = false }
        )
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
