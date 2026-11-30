package com.example.data.remote.network

import com.example.data.local.AuthSessionTokens
import com.example.data.local.TokenStorage
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.runBlocking
import okhttp3.Authenticator
import okhttp3.Request
import okhttp3.Response
import okhttp3.Route

fun interface RefreshTokenHandler {
    /**
     * Exchanges the current refresh token with NestJS for fresh tokens.
     * TODO(BLOCKED): Bind exact NestJS refresh endpoint/DTO in Stage 2 once backend contract is supplied.
     */
    suspend fun refresh(refreshToken: String): AuthSessionTokens?
}

/**
 * Single-flight OkHttp Authenticator for 401 token expiration.
 * Uses a synchronization lock + double-checked token compare so concurrent failing requests
 * trigger at most one refresh exchange.
 */
class TokenRefreshAuthenticator(
    private val tokenStorage: TokenStorage
) : Authenticator {

    private val refreshLock = Any()

    @Volatile
    var refreshHandler: RefreshTokenHandler? = null

    private val _sessionExpiredEvents = MutableSharedFlow<Unit>(extraBufferCapacity = 4)
    val sessionExpiredEvents: SharedFlow<Unit> = _sessionExpiredEvents.asSharedFlow()

    override fun authenticate(route: Route?, response: Response): Request? {
        if (responseCount(response) >= MAX_RETRY_COUNT) {
            return null
        }

        val requestToken = response.request.header("Authorization")
            ?.removePrefix("Bearer ")
            ?.trim()
            .orEmpty()
        if (requestToken.isBlank()) {
            return null
        }

        synchronized(refreshLock) {
            val latestToken = tokenStorage.currentAccessToken()
            // Another concurrent request already rotated the token; retry with the fresh one.
            if (latestToken.isNotBlank() && latestToken != requestToken) {
                return response.request.newBuilder()
                    .header("Authorization", "Bearer $latestToken")
                    .build()
            }

            val refreshToken = tokenStorage.currentRefreshToken()
            val handler = refreshHandler
            if (refreshToken.isBlank() || handler == null) {
                runBlocking { tokenStorage.clearTokens() }
                _sessionExpiredEvents.tryEmit(Unit)
                return null
            }

            val refreshed = runCatching {
                runBlocking { handler.refresh(refreshToken) }
            }.getOrNull()

            return if (refreshed != null && refreshed.accessToken.isNotBlank()) {
                runBlocking {
                    tokenStorage.saveTokens(
                        accessToken = refreshed.accessToken,
                        refreshToken = refreshed.refreshToken.ifBlank { refreshToken },
                        userId = refreshed.userId,
                        expiresAtEpochMs = refreshed.expiresAtEpochMs
                    )
                }
                response.request.newBuilder()
                    .header("Authorization", "Bearer ${refreshed.accessToken}")
                    .build()
            } else {
                runBlocking { tokenStorage.clearTokens() }
                _sessionExpiredEvents.tryEmit(Unit)
                null
            }
        }
    }

    private fun responseCount(response: Response): Int {
        var count = 1
        var prior = response.priorResponse
        while (prior != null) {
            count++
            prior = prior.priorResponse
        }
        return count
    }

    private companion object {
        const val MAX_RETRY_COUNT = 2
    }
}
