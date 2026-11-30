package com.example

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import com.example.data.local.AppDatabase
import com.example.data.remote.network.VideoPostDto
import com.example.ui.viewmodel.TikNpViewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class TikNpRepositoryAndViewModelTest {

    private lateinit var context: Context
    private lateinit var db: AppDatabase
    private lateinit var server: MockWebServer
    private lateinit var deps: TikNpTestKeyStoreHelper.TestDeps
    private lateinit var viewModel: TikNpViewModel

    @Before
    fun setUp() {
        context = ApplicationProvider.getApplicationContext()
        db = Room.inMemoryDatabaseBuilder(context, AppDatabase::class.java)
            .allowMainThreadQueries()
            .build()
        server = MockWebServer()
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                val path = request.path.orEmpty()
                return when {
                    path.startsWith("/api/v1/health") -> MockResponse().setResponseCode(200).setBody("""{"ok":true}""")
                    path.startsWith("/api/v1/videos") && request.method == "GET" ->
                        MockResponse().setResponseCode(200).setBody("""{"items":[],"nextCursor":null}""")
                    path.startsWith("/api/v1/live") && request.method == "GET" ->
                        MockResponse().setResponseCode(200).setBody("""[]""")
                    else -> MockResponse().setResponseCode(404).setBody("""{"message":"Not mocked"}""")
                }
            }
        }
        server.start()
        deps = TikNpTestKeyStoreHelper.buildTestDependencies(context, db, server)
        runBlocking {
            deps.repository.updateBackendConfig(
                host = deps.config.host,
                useTls = false,
                apiPort = deps.config.apiPort,
                wsPort = deps.config.wsPort,
                webrtcPort = deps.config.webrtcPort,
                hlsPort = deps.config.hlsPort,
                rtspPort = deps.config.rtspPort,
                rtmpPort = deps.config.rtmpPort,
                mediamtxApiPort = deps.config.mediamtxApiPort,
                minioPort = deps.config.minioPort
            )
            deps.repository.ensureSeeded()
        }
        viewModel = TikNpViewModel(
            repository = deps.repository,
            apiClient = deps.apiClient,
            webSocketClient = deps.webSocketClient,
            webRtcEngine = deps.webRtcEngine
        )
    }

    @After
    fun tearDown() {
        deps.webSocketClient.disconnect()
        deps.webRtcEngine.stop()
        db.close()
        server.shutdown()
    }

    @Test
    fun `remote feed sync synthesizes creator profiles for web creators`() = runBlocking {
        deps.repository.syncFeedFromRemote(
            listOf(
                VideoPostDto(
                    id = "v_web_501",
                    creatorId = "web_creator_501",
                    creatorUsername = "lumbini_lens",
                    creatorDisplayName = "Lumbini Lens",
                    creatorVerified = true,
                    caption = "Peace Pagoda sunset",
                    likesCount = 315,
                    viewsCount = 2400
                )
            )
        )

        val creators = deps.repository.creators.first()
        val resolved = creators.firstOrNull { it.id == "web_creator_501" }
        assertNotNull(resolved)
        assertEquals("lumbini_lens", resolved?.username)
        assertEquals("Lumbini Lens", resolved?.displayName)
        assertTrue(resolved?.verified == true)
    }

    @Test
    fun `toggleLikePost rolls back optimistic state when authenticated API returns 500`() = runBlocking {
        deps.repository.signInAuthenticated(
            email = "creator@tiknp.np",
            displayName = "Creator",
            username = "creator_np",
            accessToken = "jwt_valid",
            refreshToken = "ref_valid",
            userId = "u_me"
        )
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                return when {
                    request.path?.contains("/like") == true -> MockResponse().setResponseCode(500).setBody("""{"message":"Server error"}""")
                    request.path?.startsWith("/api/v1/videos") == true -> MockResponse().setResponseCode(200).setBody("""{"items":[]}""")
                    else -> MockResponse().setResponseCode(200).setBody("""{}""")
                }
            }
        }

        val targetPost = deps.repository.allPosts.first().first()
        val initialLiked = targetPost.isLiked
        val initialCount = targetPost.likesCount

        viewModel.toggleLikePost(targetPost.id)
        delay(300)

        val afterRollback = deps.repository.allPosts.first().first { it.id == targetPost.id }
        assertEquals(initialLiked, afterRollback.isLiked)
        assertEquals(initialCount, afterRollback.likesCount)
    }

    @Test
    fun `notifications sync records explicit post and live deep link targets`() = runBlocking {
        deps.repository.signInAuthenticated(
            email = "creator@tiknp.np",
            displayName = "Creator",
            username = "creator_np",
            accessToken = "jwt_valid",
            refreshToken = "ref_valid",
            userId = "u_me"
        )
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                val path = request.path.orEmpty()
                return when {
                    path == "/api/v1/conversations" -> MockResponse().setResponseCode(200).setBody("[]")
                    path == "/api/v1/notifications" -> MockResponse().setResponseCode(200).setBody(
                        """
                        [
                          {
                            "id": "notif_live_1",
                            "category": "LIVE",
                            "actorId": "c1",
                            "actorName": "Aarav",
                            "actorUsername": "aarav_ktm",
                            "message": "started LIVE",
                            "targetLiveSessionId": "l1",
                            "isRead": false
                          },
                          {
                            "id": "notif_like_2",
                            "category": "LIKES",
                            "actorId": "c2",
                            "actorName": "Sita",
                            "actorUsername": "sita_pokhara",
                            "message": "liked your short",
                            "targetPostId": "p2",
                            "isRead": false
                          }
                        ]
                        """.trimIndent()
                    )
                    path == "/api/v1/studio/analytics" -> MockResponse().setResponseCode(200).setBody(
                        """{"views7d":9400,"totalLikes":810,"totalComments":65,"earnedCoins":320,"dailyViews":[{"label":"Mon","views":1400}]}"""
                    )
                    path == "/api/v1/wallet/gifts/history" -> MockResponse().setResponseCode(200).setBody("[]")
                    path == "/api/v1/wallet/earnings" -> MockResponse().setResponseCode(200).setBody(
                        """{"earnedCoins":320,"estimatedNpr":160,"availableNpr":100,"pendingNpr":60,"minimumCoinsThreshold":2000,"payoutStatus":"Active","policyNotice":"90% creator split","supportedRails":["Khalti"]}"""
                    )
                    path == "/api/v1/users/c_remote_99" -> MockResponse().setResponseCode(200).setBody(
                        """{"id":"c_remote_99","username":"mustang_rider","displayName":"Mustang Rider","bio":"Lo Manthang rides","location":"Mustang","verified":true,"followersCount":4100,"followingCount":80,"likesCount":19000,"isFollowing":true,"isBlocked":false}"""
                    )
                    else -> MockResponse().setResponseCode(200).setBody("""{"items":[]}""")
                }
            }
        }

        // Trigger prefs emission & syncs
        deps.repository.preferences.first { it.isLoggedIn }
        viewModel.uiState.first { it.prefs.isLoggedIn }
        viewModel.syncInboxAndNotifications()
        viewModel.refreshCreatorAnalytics()
        viewModel.syncEarningsAndGiftHistory()
        viewModel.loadCreatorProfile("c_remote_99")
        delay(450)

        val targets = viewModel.notificationTargets.value
        assertEquals("l1", targets["notif_live_1"]?.liveSessionId)
        assertEquals("p2", targets["notif_like_2"]?.postId)

        val analytics = viewModel.creatorAnalyticsState.value
        assertTrue(analytics.isServerSynced)
        assertEquals(9400, analytics.views7d)
        assertEquals(1, analytics.dailyViews.size)

        val earnings = viewModel.earningsUiState.value
        assertTrue(earnings.isServerSynced)
        assertEquals(320, earnings.earnedCoins)
        assertEquals(listOf("Khalti"), earnings.supportedRails)

        val updatedCreators = viewModel.uiState.value.creators
        val remoteCreator = updatedCreators.firstOrNull { it.id == "c_remote_99" }
        assertNotNull(remoteCreator)
        assertEquals("Mustang Rider", remoteCreator?.displayName)
        assertFalse(remoteCreator?.isBlocked ?: true)
    }

    @Test
    fun `startup resolves to AUTH when no tokens exist and to HOME when auth me succeeds`() = runBlocking {
        // Initial setup has no stored tokens -> StartupDestination.AUTH
        val initialDest = viewModel.startupDestination.first { it != com.example.ui.viewmodel.StartupDestination.CHECKING }
        assertEquals(com.example.ui.viewmodel.StartupDestination.AUTH, initialDest)

        // Now persist an existing session and mock GET /api/v1/auth/me returning valid profile
        deps.repository.signInAuthenticated(
            email = "returning@tiknp.np",
            displayName = "Returning",
            username = "returning_np",
            accessToken = "valid_jwt_99",
            refreshToken = "valid_ref_99",
            userId = "u_ret"
        )
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                val path = request.path.orEmpty()
                return when {
                    path == "/api/v1/auth/me" -> MockResponse().setResponseCode(200).setBody(
                        """{"id":"u_ret","email":"returning@tiknp.np","username":"returning_np","displayName":"Returning Creator","bio":"Kathmandu"}"""
                    )
                    path.startsWith("/api/v1/videos") -> MockResponse().setResponseCode(200).setBody("""{"items":[]}""")
                    path.startsWith("/api/v1/live") -> MockResponse().setResponseCode(200).setBody("""[]""")
                    else -> MockResponse().setResponseCode(200).setBody("""[]""")
                }
            }
        }

        val restoredVm = TikNpViewModel(
            repository = deps.repository,
            apiClient = deps.apiClient,
            webSocketClient = deps.webSocketClient,
            webRtcEngine = deps.webRtcEngine
        )
        val restoredDest = restoredVm.startupDestination.first { it != com.example.ui.viewmodel.StartupDestination.CHECKING }
        assertEquals(com.example.ui.viewmodel.StartupDestination.HOME, restoredDest)
        val updatedPrefs = deps.repository.preferences.first()
        assertTrue(updatedPrefs.isLoggedIn)
        assertFalse(updatedPrefs.isGuest)
        assertEquals("Returning Creator", updatedPrefs.myDisplayName)
    }

    @Test
    fun `startup clears tokens and routes to AUTH when auth me and refresh fail with 401`() = runBlocking {
        deps.repository.signInAuthenticated(
            email = "revoked@tiknp.np",
            displayName = "Revoked",
            username = "revoked_np",
            accessToken = "revoked_jwt",
            refreshToken = "revoked_ref",
            userId = "u_rev"
        )
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                val path = request.path.orEmpty()
                return when {
                    path == "/api/v1/auth/me" -> MockResponse().setResponseCode(401).setBody("""{"message":"Unauthorized"}""")
                    path == "/api/v1/auth/refresh" -> MockResponse().setResponseCode(401).setBody("""{"message":"Refresh revoked"}""")
                    else -> MockResponse().setResponseCode(200).setBody("""{"items":[]}""")
                }
            }
        }

        val revokedVm = TikNpViewModel(
            repository = deps.repository,
            apiClient = deps.apiClient,
            webSocketClient = deps.webSocketClient,
            webRtcEngine = deps.webRtcEngine
        )
        val dest = revokedVm.startupDestination.first { it != com.example.ui.viewmodel.StartupDestination.CHECKING }
        assertEquals(com.example.ui.viewmodel.StartupDestination.AUTH, dest)
        assertEquals("", deps.tokenStorage.currentAccessToken())
        assertFalse(deps.repository.preferences.first().isLoggedIn)
    }

    @Test
    fun `facebook token exchange and password reset update auth state and session`() = runBlocking {
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                val path = request.path.orEmpty()
                return when (path) {
                    "/api/v1/auth/forgot-password" -> MockResponse().setResponseCode(200).setBody("""{"ok":true,"message":"Code emailed"}""")
                    "/api/v1/auth/reset-password" -> MockResponse().setResponseCode(200).setBody("""{"ok":true,"message":"Password reset complete"}""")
                    "/api/v1/auth/facebook" -> MockResponse().setResponseCode(200).setBody(
                        """{"accessToken":"fb_session_jwt","refreshToken":"fb_ref","expiresInSec":3600,"user":{"id":"u_fb","email":"fb@tiknp.np","username":"fb_creator","displayName":"FB Creator"}}"""
                    )
                    else -> MockResponse().setResponseCode(200).setBody("""{"items":[]}""")
                }
            }
        }

        var resetSent = false
        viewModel.requestPasswordReset("fb@tiknp.np") { resetSent = true }
        delay(250)
        assertTrue(resetSent)
        assertEquals("Code emailed", viewModel.authUiState.value.infoMessage)

        var fbDone = false
        viewModel.signInWithFacebookAccessToken("meta_token_77") { fbDone = true }
        delay(300)
        assertTrue(fbDone)
        assertEquals("fb_session_jwt", deps.tokenStorage.currentAccessToken())
        assertEquals("fb_creator", deps.repository.preferences.first().myUsername)
    }
}
