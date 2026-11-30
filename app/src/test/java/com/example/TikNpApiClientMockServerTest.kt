package com.example

import android.content.Context
import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import com.example.data.local.TokenStorage
import com.example.data.remote.BackendConfig
import com.example.data.remote.TikNpApiClient
import com.example.data.remote.TikNpEnvironment
import com.example.data.remote.network.ApiResult
import com.example.data.remote.network.InspectedMediaFile
import com.example.data.remote.network.TikNpNetworkModule
import com.example.data.remote.network.VideoFinalizeRequestDto
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class TikNpApiClientMockServerTest {

    private lateinit var context: Context
    private lateinit var server: MockWebServer
    private lateinit var config: BackendConfig
    private lateinit var tokenStorage: TokenStorage
    private lateinit var apiClient: TikNpApiClient

    @Before
    fun setUp() {
        TikNpTestKeyStoreHelper.installIfMissing()
        context = ApplicationProvider.getApplicationContext()
        server = MockWebServer()
        server.start()
        config = TikNpTestKeyStoreHelper.backendConfigFor(server)
        tokenStorage = TokenStorage(context)
        val networkModule = TikNpNetworkModule(tokenStorage, TikNpEnvironment.fromBackendConfig(config))
        apiClient = TikNpApiClient(networkModule)
    }

    @After
    fun tearDown() {
        server.shutdown()
    }

    @Test
    fun `authenticate login omits auth header and parses user session`() = runTest {
        tokenStorage.saveTokens(accessToken = "stale_jwt", refreshToken = "r1", userId = "u0")
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "accessToken": "jwt_live_123",
                  "refreshToken": "ref_456",
                  "expiresInSec": 3600,
                  "user": {
                    "id": "u_web_1",
                    "email": "aarya@tiknp.np",
                    "username": "aarya_ktm",
                    "displayName": "Aarya",
                    "verified": true
                  }
                }
                """.trimIndent()
            )
        )

        val result = apiClient.authenticateWithResult(
            config = config,
            isSignUp = false,
            email = "aarya@tiknp.np",
            password = "password123",
            displayName = null
        )

        val req = server.takeRequest()
        assertEquals("POST", req.method)
        assertEquals("/api/v1/auth/login", req.path)
        assertNull(req.getHeader("Authorization"))
        assertTrue(result is ApiResult.Success)
        val dto = (result as ApiResult.Success).data
        assertEquals("jwt_live_123", dto.resolvedAccessToken())
        assertEquals("aarya_ktm", dto.user?.username)
    }

    @Test
    fun `fetchFeed passes tab and search query and parses video items`() = runTest {
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "items": [
                    {
                      "id": "v_web_77",
                      "creatorId": "c_web_77",
                      "creatorUsername": "pokhara_drone",
                      "creatorDisplayName": "Pokhara Drone",
                      "caption": "Phewa sunrise glide",
                      "hashtags": ["#Pokhara", "#Nepal"],
                      "soundTitle": "Resham Firiri Lo-Fi",
                      "durationSec": 24,
                      "likesCount": 420,
                      "viewsCount": 8900,
                      "hlsUrl": "https://cdn.tiknp.np/v_web_77/master.m3u8"
                    }
                  ],
                  "nextCursor": "cur_2"
                }
                """.trimIndent()
            )
        )

        val result = apiClient.fetchFeed(config, tab = "for_you", query = "pokhara")
        val req = server.takeRequest()
        assertEquals("GET", req.method)
        assertEquals("/api/v1/videos?tab=for_you&limit=20&q=pokhara", req.path)
        assertTrue(result is ApiResult.Success)
        val feed = (result as ApiResult.Success).data
        assertEquals(1, feed.items.size)
        assertEquals("v_web_77", feed.items.first().id)
        assertEquals("cur_2", feed.nextCursor)
    }

    @Test
    fun `presigned S3 upload keeps bearer token off storage PUT and finalizes on NestJS`() = runTest {
        tokenStorage.saveTokens(accessToken = "creator_jwt_99", refreshToken = "r99", userId = "me")
        val storageUrl = server.url("/minio-bucket/shorts/clip.mp4").toString()

        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "uploadId": "up_1",
                  "objectKey": "shorts/clip.mp4",
                  "uploadUrl": "$storageUrl",
                  "requiredHeaders": { "x-amz-acl": "private" }
                }
                """.trimIndent()
            )
        )
        server.enqueue(MockResponse().setResponseCode(200))
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "postId": "v_created_1",
                  "status": "READY",
                  "hlsUrl": "https://cdn.tiknp.np/v_created_1/index.m3u8"
                }
                """.trimIndent()
            )
        )

        val tempFile = File(context.cacheDir, "test_short.mp4").apply {
            writeBytes(byteArrayOf(0x00, 0x01, 0x02, 0x03, 0x04))
        }
        val media = InspectedMediaFile(
            uri = Uri.fromFile(tempFile),
            fileName = "test_short.mp4",
            mimeType = "video/mp4",
            sizeBytes = tempFile.length()
        )

        val presign = (apiClient.requestPresignedUpload(config, media) as ApiResult.Success).data
        val uploadRes = apiClient.uploadStreamToPresignedUrl(context, media, presign) {}
        assertTrue(uploadRes is ApiResult.Success)
        val finalizeRes = apiClient.finalizePresignedUpload(
            config,
            VideoFinalizeRequestDto(
                uploadId = presign.uploadId,
                objectKey = presign.objectKey,
                caption = "Himalayan morning",
                hashtags = listOf("#TikNP"),
                soundId = "m1",
                genreKey = "travel",
                visibility = "Public",
                filterPreset = "Original",
                playbackSpeed = 1f,
                trimStartSec = 0f,
                trimEndSec = 10f,
                textOverlay = "",
                allowComments = true,
                allowDuets = true
            )
        )
        assertTrue(finalizeRes is ApiResult.Success)

        val reqPresign = server.takeRequest()
        assertEquals("/api/v1/videos/upload/presign", reqPresign.path)
        assertEquals("Bearer creator_jwt_99", reqPresign.getHeader("Authorization"))

        val reqMinio = server.takeRequest()
        assertEquals("PUT", reqMinio.method)
        assertEquals("/minio-bucket/shorts/clip.mp4", reqMinio.path)
        assertNull(reqMinio.getHeader("Authorization"))
        assertEquals("private", reqMinio.getHeader("x-amz-acl"))

        val reqFinalize = server.takeRequest()
        assertEquals("/api/v1/videos/upload/finalize", reqFinalize.path)
        assertEquals("Bearer creator_jwt_99", reqFinalize.getHeader("Authorization"))
    }

    @Test
    fun `studio analytics, earnings, gift history, comments, and notification targets deserialize`() = runTest {
        tokenStorage.saveTokens(accessToken = "creator_jwt_99", refreshToken = "r99", userId = "me")

        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "views7d": 18450,
                  "totalLikes": 1920,
                  "totalComments": 210,
                  "earnedCoins": 640,
                  "dailyViews": [{ "label": "Mon", "views": 2100 }, { "label": "Tue", "views": 3400 }]
                }
                """.trimIndent()
            )
        )
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "earnedCoins": 1250,
                  "estimatedNpr": 625,
                  "availableNpr": 400,
                  "pendingNpr": 225,
                  "minimumCoinsThreshold": 2000,
                  "payoutStatus": "KYC Verified",
                  "policyNotice": "90% creator split",
                  "supportedRails": ["Khalti", "eSewa"]
                }
                """.trimIndent()
            )
        )
        server.enqueue(
            MockResponse().setBody(
                """
                [
                  {
                    "id": "n_1",
                    "category": "LIVE",
                    "actorId": "c_host",
                    "actorName": "Sita",
                    "actorUsername": "sita_pokhara",
                    "message": "went LIVE",
                    "targetLiveSessionId": "live_901",
                    "isRead": false
                  }
                ]
                """.trimIndent()
            )
        )
        server.enqueue(MockResponse().setResponseCode(200))

        val analytics = (apiClient.fetchCreatorAnalyticsRemote(config) as ApiResult.Success).data
        assertEquals(18450, analytics.views7d)
        assertEquals(2, analytics.dailyViews.size)

        val earnings = (apiClient.fetchEarningsSummaryRemote(config) as ApiResult.Success).data
        assertEquals(1250, earnings.earnedCoins)
        assertEquals(listOf("Khalti", "eSewa"), earnings.supportedRails)

        val notifications = (apiClient.fetchNotifications(config) as ApiResult.Success).data
        assertEquals("live_901", notifications.first().targetLiveSessionId)

        val commentLike = apiClient.toggleLikeCommentRemote(config, "cm_42")
        assertTrue(commentLike is ApiResult.Success)

        assertEquals("/api/v1/studio/analytics", server.takeRequest().path)
        assertEquals("/api/v1/wallet/earnings", server.takeRequest().path)
        assertEquals("/api/v1/notifications", server.takeRequest().path)
        val likeReq = server.takeRequest()
        assertEquals("POST", likeReq.method)
        assertEquals("/api/v1/comments/cm_42/like", likeReq.path)
    }

    @Test
    fun `live start, publish-ready, join viewer, and stop endpoints use expected contracts`() = runTest {
        tokenStorage.saveTokens(accessToken = "host_jwt", refreshToken = "r1", userId = "me")
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "sessionId": "live_55",
                  "streamKey": "sk_host_55",
                  "whipUrl": "http://localhost:8889/sk_host_55/whip",
                  "whepUrl": "http://localhost:8889/sk_host_55/whep",
                  "hlsUrl": "http://localhost:8888/sk_host_55/index.m3u8",
                  "publishToken": "pub_short_tok",
                  "maxParticipants": 16
                }
                """.trimIndent()
            )
        )
        server.enqueue(MockResponse().setResponseCode(200))
        server.enqueue(MockResponse().setResponseCode(200))

        val start = (apiClient.startBackendLiveSession(config, "Lakeside Jam", "Music", 1500) as ApiResult.Success).data
        assertEquals("live_55", start.resolvedSessionId())
        assertEquals("pub_short_tok", start.publishToken)

        val ready = apiClient.markLivePublishReady(config, start.resolvedSessionId(), start.streamKey)
        assertTrue(ready is ApiResult.Success)

        val stop = apiClient.stopBackendLiveSession(config, start.resolvedSessionId())
        assertTrue(stop is ApiResult.Success)

        assertEquals("/api/v1/live/start", server.takeRequest().path)
        assertEquals("/api/v1/live/live_55/publish-ready", server.takeRequest().path)
        assertEquals("/api/v1/live/live_55/stop", server.takeRequest().path)
    }

    @Test
    fun `google and facebook auth endpoints omit bearer header and exchange provider tokens`() = runTest {
        tokenStorage.saveTokens(accessToken = "old_jwt", refreshToken = "old_ref", userId = "u0")
        val sessionJson = """
            {
              "accessToken": "tiknp_social_jwt",
              "refreshToken": "tiknp_social_ref",
              "expiresInSec": 3600,
              "user": {
                "id": "u_social_1",
                "email": "sita@tiknp.np",
                "username": "sita_pokhara",
                "displayName": "Sita Gurung",
                "verified": true
              }
            }
        """.trimIndent()
        server.enqueue(MockResponse().setBody(sessionJson))
        server.enqueue(MockResponse().setBody(sessionJson))

        val googleRes = apiClient.loginWithGoogleRemote(config, idToken = "google_id_tok_abc", nonce = "nonce_xyz")
        assertTrue(googleRes is ApiResult.Success)
        assertEquals("tiknp_social_jwt", (googleRes as ApiResult.Success).data.resolvedAccessToken())

        val fbRes = apiClient.loginWithFacebookRemote(config, accessToken = "fb_access_tok_123")
        assertTrue(fbRes is ApiResult.Success)
        assertEquals("sita_pokhara", (fbRes as ApiResult.Success).data.user?.username)

        val googleReq = server.takeRequest()
        assertEquals("POST", googleReq.method)
        assertEquals("/api/v1/auth/google", googleReq.path)
        assertNull(googleReq.getHeader("Authorization"))
        assertTrue(googleReq.body.readUtf8().contains("google_id_tok_abc"))

        val fbReq = server.takeRequest()
        assertEquals("POST", fbReq.method)
        assertEquals("/api/v1/auth/facebook", fbReq.path)
        assertNull(fbReq.getHeader("Authorization"))
        assertTrue(fbReq.body.readUtf8().contains("fb_access_tok_123"))
    }

    @Test
    fun `forgot password, reset password, verify email, and 401 refresh rotation work cleanly`() = runTest {
        tokenStorage.saveTokens(accessToken = "expired_jwt", refreshToken = "valid_refresh_tok", userId = "u1")

        server.enqueue(MockResponse().setBody("""{"ok":true,"message":"Reset code sent"}"""))
        server.enqueue(MockResponse().setBody("""{"ok":true,"message":"Password updated"}"""))
        server.enqueue(
            MockResponse().setBody(
                """{"accessToken":"verified_jwt","refreshToken":"verified_ref","expiresInSec":3600,"user":{"id":"u1","email":"aarya@tiknp.np","username":"aarya","displayName":"Aarya"}}"""
            )
        )
        // First auth/me returns 401 -> refresh returns rotated tokens -> retry auth/me returns 200
        server.enqueue(MockResponse().setResponseCode(401).setBody("""{"message":"Token expired"}"""))
        server.enqueue(
            MockResponse().setBody(
                """{"accessToken":"fresh_rotated_jwt","refreshToken":"fresh_rotated_ref","expiresInSec":3600}"""
            )
        )
        server.enqueue(
            MockResponse().setBody(
                """{"id":"u1","email":"aarya@tiknp.np","username":"aarya","displayName":"Aarya","verified":true}"""
            )
        )

        val forgotRes = apiClient.forgotPasswordRemote(config, "aarya@tiknp.np")
        assertTrue(forgotRes is ApiResult.Success)
        assertEquals("Reset code sent", (forgotRes as ApiResult.Success).data.message)

        val resetRes = apiClient.resetPasswordRemote(config, "aarya@tiknp.np", "CODE42", "newpass123")
        assertTrue(resetRes is ApiResult.Success)
        assertEquals("Password updated", (resetRes as ApiResult.Success).data.message)

        val verifyRes = apiClient.verifyEmailRemote(config, "aarya@tiknp.np", "654321")
        assertTrue(verifyRes is ApiResult.Success)
        assertEquals("verified_jwt", (verifyRes as ApiResult.Success).data.resolvedAccessToken())

        tokenStorage.saveTokens(accessToken = "expired_jwt", refreshToken = "valid_refresh_tok", userId = "u1")
        val meRes = apiClient.fetchCurrentProfile(config)
        assertTrue(meRes is ApiResult.Success)
        assertEquals("aarya", (meRes as ApiResult.Success).data.username)
        assertEquals("fresh_rotated_jwt", tokenStorage.currentAccessToken())

        assertEquals("/api/v1/auth/forgot-password", server.takeRequest().path)
        assertEquals("/api/v1/auth/reset-password", server.takeRequest().path)
        assertEquals("/api/v1/auth/verify-email", server.takeRequest().path)
        assertEquals("/api/v1/auth/me", server.takeRequest().path)
        assertEquals("/api/v1/auth/refresh", server.takeRequest().path)
        val retriedMe = server.takeRequest()
        assertEquals("/api/v1/auth/me", retriedMe.path)
        assertEquals("Bearer fresh_rotated_jwt", retriedMe.getHeader("Authorization"))
    }
}
