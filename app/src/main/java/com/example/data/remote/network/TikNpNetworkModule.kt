package com.example.data.remote.network

import com.example.BuildConfig
import com.example.data.local.TokenStorage
import com.example.data.remote.TikNpEnvironment
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import retrofit2.http.GET
import retrofit2.http.Headers
import java.util.concurrent.TimeUnit

interface TikNpHealthApi {
    @Headers("${AuthInterceptor.HEADER_NO_AUTH}: true")
    @GET("health")
    suspend fun checkHealth(): Response<JsonElement>
}

class TikNpNetworkModule(
    val tokenStorage: TokenStorage,
    initialEnvironment: TikNpEnvironment = TikNpEnvironment.buildDefault()
) {
    val json: Json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        explicitNulls = false
    }

    @Volatile
    var currentEnvironment: TikNpEnvironment = initialEnvironment
        private set

    val tokenRefreshAuthenticator = TokenRefreshAuthenticator(tokenStorage).apply {
        refreshHandler = RefreshTokenHandler { refreshToken ->
            val dto = authApi(currentEnvironment).refresh(AuthRefreshRequestDto(refreshToken))
            val newAccess = dto.resolvedAccessToken()
            if (newAccess.isBlank()) {
                null
            } else {
                val expiresAt = if (dto.expiresInSec > 0L) {
                    System.currentTimeMillis() + (dto.expiresInSec * 1000L)
                } else {
                    0L
                }
                com.example.data.local.AuthSessionTokens(
                    accessToken = newAccess,
                    refreshToken = dto.refreshToken.ifBlank { refreshToken },
                    userId = dto.user?.id.orEmpty(),
                    expiresAtEpochMs = expiresAt
                )
            }
        }
    }

    private val loggingInterceptor = HttpLoggingInterceptor().apply {
        level = if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.HEADERS else HttpLoggingInterceptor.Level.NONE
        redactHeader("Authorization")
        redactHeader("Cookie")
        redactHeader("Set-Cookie")
        redactHeader("X-Refresh-Token")
    }

    /**
     * Unauthenticated OkHttpClient for presigned S3/MinIO uploads, MediaMTX WHIP/WHEP SDP signaling,
     * and port reachability probes (never injects NestJS Bearer tokens).
     */
    val plainHttpClient: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .addInterceptor(loggingInterceptor)
        .build()

    /**
     * Authenticated OkHttpClient for NestJS REST API calls (/api/v1/...), featuring host-scoped
     * Bearer attachment and synchronized 401 refresh rotation.
     */
    val apiHttpClient: OkHttpClient = plainHttpClient.newBuilder()
        .addInterceptor(AuthInterceptor(tokenStorage) { currentEnvironment.apiOrigin })
        .authenticator(tokenRefreshAuthenticator)
        .build()

    @Volatile
    private var cachedBaseUrl: String = ""

    @Volatile
    private var cachedRetrofit: Retrofit? = null

    fun updateEnvironment(environment: TikNpEnvironment) {
        currentEnvironment = environment
    }

    @Synchronized
    fun retrofit(environment: TikNpEnvironment = currentEnvironment): Retrofit {
        currentEnvironment = environment
        val normalizedBase = if (environment.apiBaseUrl.endsWith("/")) {
            environment.apiBaseUrl
        } else {
            "${environment.apiBaseUrl}/"
        }
        val existing = cachedRetrofit
        if (existing != null && cachedBaseUrl == normalizedBase) {
            return existing
        }
        val created = Retrofit.Builder()
            .baseUrl(normalizedBase)
            .client(apiHttpClient)
            .addConverterFactory(json.asConverterFactory("application/json; charset=UTF-8".toMediaType()))
            .build()
        cachedBaseUrl = normalizedBase
        cachedRetrofit = created
        return created
    }

    fun healthApi(environment: TikNpEnvironment = currentEnvironment): TikNpHealthApi =
        retrofit(environment).create(TikNpHealthApi::class.java)

    fun authApi(environment: TikNpEnvironment = currentEnvironment): TikNpAuthApi =
        retrofit(environment).create(TikNpAuthApi::class.java)

    fun userApi(environment: TikNpEnvironment = currentEnvironment): TikNpUserApi =
        retrofit(environment).create(TikNpUserApi::class.java)

    fun feedApi(environment: TikNpEnvironment = currentEnvironment): TikNpFeedApi =
        retrofit(environment).create(TikNpFeedApi::class.java)

    fun engagementApi(environment: TikNpEnvironment = currentEnvironment): TikNpEngagementApi =
        retrofit(environment).create(TikNpEngagementApi::class.java)

    fun uploadApi(environment: TikNpEnvironment = currentEnvironment): TikNpUploadApi =
        retrofit(environment).create(TikNpUploadApi::class.java)

    fun liveApi(environment: TikNpEnvironment = currentEnvironment): TikNpLiveApi =
        retrofit(environment).create(TikNpLiveApi::class.java)

    fun inboxApi(environment: TikNpEnvironment = currentEnvironment): TikNpInboxApi =
        retrofit(environment).create(TikNpInboxApi::class.java)

    fun walletApi(environment: TikNpEnvironment = currentEnvironment): TikNpWalletApi =
        retrofit(environment).create(TikNpWalletApi::class.java)

    fun moderationApi(environment: TikNpEnvironment = currentEnvironment): TikNpModerationApi =
        retrofit(environment).create(TikNpModerationApi::class.java)
}
