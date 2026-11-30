package com.example.data.remote.network

import com.example.data.local.TokenStorage
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.Interceptor
import okhttp3.Response

/**
 * Transport for the `refresh_token` HttpOnly cookie issued by the NestJS AuthController.
 *
 * - On requests whose path ends with `/auth/refresh` and target the NestJS API origin,
 *   attaches `Cookie: refresh_token=<stored value>` so the backend can validate rotation.
 * - On any response from the NestJS API origin, scans `Set-Cookie` headers for
 *   `refresh_token=...` and persists the value into TokenStorage (called after login,
 *   register, refresh, and OAuth exchanges where NestJS sets a new cookie).
 */
class AuthCookieInterceptor(
    private val tokenStorage: TokenStorage,
    private val currentApiOriginProvider: () -> String
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val original = chain.request()
        val apiOriginUrl = currentApiOriginProvider().toHttpUrlOrNull()
        val targetUrl = original.url
        val matchesApiOrigin = apiOriginUrl != null &&
            targetUrl.scheme.equals(apiOriginUrl.scheme, ignoreCase = true) &&
            targetUrl.host.equals(apiOriginUrl.host, ignoreCase = true) &&
            targetUrl.port == apiOriginUrl.port

        val isRefreshEndpoint = targetUrl.encodedPath.endsWith("/auth/refresh")

        var request = original
        if (matchesApiOrigin && isRefreshEndpoint) {
            val refreshToken = tokenStorage.currentRefreshToken()
            if (refreshToken.isNotBlank()) {
                request = original.newBuilder()
                    .header("Cookie", "refresh_token=$refreshToken")
                    .build()
            }
        }

        val response = chain.proceed(request)

        if (matchesApiOrigin) {
            val setCookies = response.headers("Set-Cookie")
            for (cookieHeader in setCookies) {
                val cookieValue = cookieHeader.substringAfter("refresh_token=")
                    .takeIf { it != cookieHeader }
                    ?.substringBefore(";")
                    ?.trim()
                if (!cookieValue.isNullOrBlank()) {
                    val token = cookieValue
                    kotlinx.coroutines.runBlocking { tokenStorage.saveRefreshToken(token) }
                }
            }
        }

        return response
    }
}
