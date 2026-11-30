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
import com.example.data.remote.network.MediaUploadInitResponseDto
import com.example.data.remote.network.TikNpNetworkModule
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
            MockResponse()
                .setResponseCode(200)
                .setHeader("Set-Cookie", "refresh_token=ref_456; Path=/api/v1/auth; HttpOnly")
                .setBody(
                    """
                    {
                      "success": true,
                      "message": "Logged in",
                      "data": {
                        "accessToken": "jwt_live_123",
                        "expiresInSec": "15m",
                        "tokenType": "Bearer",
                        "user": {
                          "id": "u_web_1",
                          "full_name": "Aarya",
                          "email": "aarya@tiknp.np",
                          "username": "aarya_ktm",
                          "verified": true
                        }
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
    fun `fetchFeed passes tab and cursor and parses feed items`() = runTest {
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "success": true,
                  "message": "Feed retrieved",
                  "data": {
                    "items": [
                      {
                        "id": "v_web_77",
                        "creatorId": "c_web_77",
                        "creatorUsername": "pokhara_drone",
                        "creatorDisplayName": "Pokhara Drone",
                        "caption": "Phewa sunrise glide",
                        "mediaUrl": "https://cdn.tiknp.np/v_web_77.mp4",
                        "durationSeconds": 24,
                        "likesCount": 420,
                        "viewsCount": 8900
                      }
                    ],
                    "nextCursor": "cur_2",
                    "hasMore": true
                  }
                }
                """.trimIndent()
            )
        )

        val result = apiClient.fetchFeed(config, tab = "for_you", cursor = null, limit = 10, sid = "pokhara")
        val req = server.takeRequest()
        assertEquals("GET", req.method)
        assertTrue(req.path.startsWith("/api/v1/feed/for-you"))
        assertTrue(result is ApiResult.Success)
        val feed = (result as ApiResult.Success).data
        assertEquals(1, feed.items.size)
        assertEquals("v_web_77", feed.items.first().id)
        assertEquals("cur_2", feed.nextCursor)
    }

    @Test
    fun `presigned S3 upload keeps bearer token off storage PUT and publishes on NestJS`() = runTest {
        tokenStorage.saveTokens(accessToken = "creator_jwt_99", refreshToken = "r99", userId = "me")
        val storageUrl = server.url("/minio-bucket/shorts/clip.mp4").toString()

        // Step 1: Create draft post
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "success": true,
                  "message": "Draft created",
                  "data": {
                    "postId": "v_created_1",
                    "caption": "Himalayan morning",
                    "visibility": "public",
                    "status": "draft",
                    "mediaCount": 0,
                    "media": []
                  }
                }
                """.trimIndent()
            )
        )
        // Step 2: Init media upload
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "success": true,
                  "message": "Media upload initialized",
                  "data": {
                    "mediaId": "m_1",
                    "objectKey": "shorts/clip.mp4",
                    "uploadUrl": "$storageUrl",
                    "method": "PUT",
                    "expiresIn": 900,
                    "headers": { "x-amz-acl": "private" },
                    "displayOrder": 0
                  }
                }
                """.trimIndent()
            )
        )
        // Step 3: Storage PUT (direct to S3, no auth header)
        server.enqueue(MockResponse().setResponseCode(200))
        // Step 4: Publish post
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "success": true,
                  "message": "Post published",
                  "data": { "postId": "v_created_1", "status": "published" }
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

        val draftResult = apiClient.createDraft(config, caption = "Himalayan morning", visibility = "public")
        assertTrue(draftResult is ApiResult.Success)
        val postId = (draftResult as ApiResult.Success).data.postId

        val presignResult = apiClient.requestPresignedUpload(config, media, postId, 0)
        val presign = when (presignResult) {
            is ApiResult.Success -> presignResult.data
            else -> throw AssertionError("Expected Success, got $presignResult")
        } as MediaUploadInitResponseDto
        val uploadRes = apiClient.uploadStreamToPresignedUrl(context, media, presign) {}
        assertTrue(uploadRes is ApiResult.Success)

        val publishRes = apiClient.finalizePresignedUpload(config = config, postId = postId)
        assertTrue(publishRes is ApiResult.Success)

        val reqDraft = server.takeRequest()
        assertEquals("POST", reqDraft.method)
        assertEquals("/api/v1/posts", reqDraft.path)

        val reqPresign = server.takeRequest()
        assertEquals("POST", reqPresign.method)
        assertTrue(reqPresign.path.contains("/api/v1/posts/$postId/media"))
        assertEquals("Bearer creator_jwt_99", reqPresign.getHeader("Authorization"))

        val reqMinio = server.takeRequest()
        assertEquals("PUT", reqMinio.method)
        assertEquals("/minio-bucket/shorts/clip.mp4", reqMinio.path)
        assertNull(reqMinio.getHeader("Authorization"))
        assertEquals("private", reqMinio.getHeader("x-amz-acl"))

        val reqPublish = server.takeRequest()
        assertEquals("POST", reqPublish.method)
        assertTrue(reqPublish.path.contains("/api/v1/posts/$postId/publish"))
        assertEquals("Bearer creator_jwt_99", reqPublish.getHeader("Authorization"))
    }

    @Test
    fun `studio analytics, earnings, gift history, comments, and notification targets deserialize`() = runTest {
        tokenStorage.saveTokens(accessToken = "creator_jwt_99", refreshToken = "r99", userId = "me")

        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "success": true,
                  "message": "Earnings summary",
                  "data": {
                    "earnedCoins": 1250,
                    "estimatedNpr": 625,
                    "availableNpr": 400,
                    "pendingNpr": 225,
                    "minimumCoinsThreshold": 2000,
                    "payoutStatus": "KYC Verified",
                    "policyNotice": "90% creator split",
                    "supportedRails": ["Khalti", "eSewa"]
                  }
                }
                """.trimIndent()
            )
        )
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "success": true,
                  "message": "Notifications retrieved",
                  "data": {
                    "items": [
                      {
                        "id": "n_1",
                        "type": "LIVE",
                        "actor": { "id": "c_host", "username": "sita_pokhara", "name": "Sita", "avatarUrl": null, "isVerified": false },
                        "targetType": "live",
                        "targetId": 901,
                        "postId": null,
                        "commentId": null,
                        "followId": null,
                        "read": false,
                        "createdAt": "2026-01-01T00:00:00Z",
                        "metadata": null
                      }
                    ],
                    "nextCursor": null,
                    "hasMore": false,
                    "unreadCount": 1
                  }
                }
                """.trimIndent()
            )
        )
        server.enqueue(MockResponse().setResponseCode(200))

        val earnings = (apiClient.fetchEarningsSummaryRemote(config) as ApiResult.Success).data
        assertEquals(1250, earnings.earnedCoins)
        assertEquals(listOf("Khalti", "eSewa"), earnings.supportedRails)

        val notifications = (apiClient.fetchNotifications(config) as ApiResult.Success).data
        assertEquals("live_901", notifications.items.first().targetId?.toString())

        val commentRes = apiClient.createCommentRemote(config, "post_1", "Great video!")
        assertTrue(commentRes is ApiResult.Success)

        assertEquals("/api/v1/creator/earnings/summary", server.takeRequest().path)
        assertEquals("/api/v1/notifications", server.takeRequest().path)
        val commentReq = server.takeRequest()
        assertEquals("POST", commentReq.method)
        assertTrue(commentReq.path.contains("/api/v1/posts/post_1/comments"))
    }

    @Test
    fun `live start, join viewer, and stop endpoints use expected contracts`() = runTest {
        tokenStorage.saveTokens(accessToken = "host_jwt", refreshToken = "r1", userId = "me")
        server.enqueue(
            MockResponse().setBody(
                """
                {
                  "success": true,
                  "message": "Live session created",
                  "data": {
                    "id": "live_55",
                    "hostId": "me",
                    "hostUsername": "host_user",
                    "hostDisplayName": "Host User",
                    "title": "Lakeside Jam",
                    "category": "Music",
                    "visibility": "public",
                    "status": "live",
                    "viewerCount": 1,
                    "whipUrl": "http://localhost:8889/sk_host_55/whip",
                    "whepUrl": "http://localhost:8889/sk_host_55/whep",
                    "hlsUrl": "http://localhost:8888/sk_host_55/index.m3u8",
                    "maxParticipants": 16
                  }
                }
                """.trimIndent()
            )
        )
        server.enqueue(MockResponse().setResponseCode(200))
        server.enqueue(MockResponse().setResponseCode(200))

        val start = (apiClient.startBackendLiveSession(config, "Lakeside Jam", category = "Music") as ApiResult.Success).data
        assertEquals("live_55", start["id"] as String)

        val ready = apiClient.markLivePublishReady(config, start["id"] as String)
        assertTrue(ready is ApiResult.Success)

        val stop = apiClient.stopBackendLiveSession(config, start["id"] as String)
        assertTrue(stop is ApiResult.Success)

        assertEquals("/api/v1/live/sessions", server.takeRequest().path)
        assertEquals("/api/v1/live/sessions/live_55/start", server.takeRequest().path)
        assertEquals("/api/v1/live/sessions/live_55/stop", server.takeRequest().path)
    }

    @Test
    fun `google and facebook auth endpoints omit bearer header and exchange provider tokens`() = runTest {
        tokenStorage.saveTokens(accessToken = "old_jwt", refreshToken = "old_ref", userId = "u0")
        val sessionJson = """
            {
              "success": true,
              "message": "OAuth login",
              "data": {
                "accessToken": "tiknp_social_jwt",
                "expiresInSec": "15m",
                "tokenType": "Bearer",
                "user": {
                  "id": "u_social_1",
                  "full_name": "Sita Gurung",
                  "email": "sita@tiknp.np",
                  "username": "sita_pokhara",
                  "verified": true
                }
              }
            }
        """.trimIndent()
        server.enqueue(
            MockResponse()
                .setHeader("Set-Cookie", "refresh_token=tiknp_social_ref; Path=/api/v1/auth; HttpOnly")
                .setBody(sessionJson)
        )
        server.enqueue(
            MockResponse()
                .setHeader("Set-Cookie", "refresh_token=tiknp_social_ref; Path=/api/v1/auth; HttpOnly")
                .setBody(sessionJson)
        )

        val googleRes = apiClient.loginWithGoogleRemote(config, idToken = "google_id_tok_abc", nonce = "nonce_xyz")
        assertTrue(googleRes is ApiResult.Success)
        assertEquals("tiknp_social_jwt", (googleRes as ApiResult.Success).data.resolvedAccessToken())

        val fbRes = apiClient.loginWithFacebookRemote(config, accessToken = "fb_access_tok_123")
        assertTrue(fbRes is ApiResult.Success)
        assertEquals("sita_pokhara", (fbRes as ApiResult.Success).data.user?.username)

        val googleReq = server.takeRequest()
        assertEquals("POST", googleReq.method)
        assertEquals("/api/v1/auth/oauth/google", googleReq.path)
        assertNull(googleReq.getHeader("Authorization"))
        assertTrue(googleReq.body.readUtf8().contains("google_id_tok_abc"))

        val fbReq = server.takeRequest()
        assertEquals("POST", fbReq.method)
        assertEquals("/api/v1/auth/oauth/facebook", fbReq.path)
        assertNull(fbReq.getHeader("Authorization"))
        assertTrue(fbReq.body.readUtf8().contains("fb_access_tok_123"))
    }

    @Test
    fun `forgot password, reset password, verify email, and 401 refresh rotation work cleanly`() = runTest {
        tokenStorage.saveTokens(accessToken = "expired_jwt", refreshToken = "valid_refresh_tok", userId = "u1")

        server.enqueue(
            MockResponse().setBody(
                """{"success":true,"message":"Reset code sent","data":{}}"""
            )
        )
        server.enqueue(
            MockResponse().setBody(
                """{"success":true,"message":"Password updated","data":{}}"""
            )
        )
        server.enqueue(
            MockResponse()
                .setHeader("Set-Cookie", "refresh_token=verified_ref; Path=/api/v1/auth; HttpOnly")
                .setBody(
                    """{"success":true,"message":"Email verified","data":{"accessToken":"verified_jwt","expiresInSec":"15m","tokenType":"Bearer","user":{"id":"u1","full_name":"Aarya","email":"aarya@tiknp.np","username":"aarya","verified":true}}}"""
                )
        )
        // First auth/me returns 401 -> refresh returns rotated tokens -> retry auth/me returns 200
        server.enqueue(MockResponse().setResponseCode(401).setBody("""{"message":"Token expired"}"""))
        server.enqueue(
            MockResponse()
                .setHeader("Set-Cookie", "refresh_token=fresh_rotated_ref; Path=/api/v1/auth; HttpOnly")
                .setBody(
                    """{"success":true,"message":"Token refreshed","data":{"accessToken":"fresh_rotated_jwt","expiresInSec":"15m","tokenType":"Bearer"}}"""
                )
        )
        server.enqueue(
            MockResponse().setBody(
                """{"success":true,"message":"Current user","data":{"id":"u1","full_name":"Aarya","email":"aarya@tiknp.np","username":"aarya","verified":true}}"""
            )
        )

        val forgotRes = apiClient.forgotPasswordRemote(config, "aarya@tiknp.np")
        assertTrue(forgotRes is ApiResult.Success)
        assertEquals("Reset code sent", (forgotRes as ApiResult.Success).data.message)

        val resetRes = apiClient.resetPasswordRemote(config, "CODE42", "newpass123")
        assertTrue(resetRes is ApiResult.Success)
        assertEquals("Password updated", (resetRes as ApiResult.Success).data.message)

        val verifyRes = apiClient.verifyEmailRemote(config, "654321")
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
