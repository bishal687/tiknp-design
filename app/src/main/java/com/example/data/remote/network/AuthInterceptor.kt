package com.example.data.remote.network

import com.example.data.local.TokenStorage
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.Interceptor
import okhttp3.Response

/**
 * Attaches `Authorization: Bearer <accessToken>` ONLY to requests targeting the configured
 * TikNP NestJS API origin (scheme + host + port), preventing accidental token leakage to
 * presigned S3/MinIO URLs, Khalti/eSewa payment pages, or external MediaMTX endpoints.
 */
class AuthInterceptor(
    private val tokenStorage: TokenStorage,
    private val currentApiOriginProvider: () -> String
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val original = chain.request()
        val noAuth = original.header(HEADER_NO_AUTH) == "true"
        val cleanedBuilder = original.newBuilder().removeHeader(HEADER_NO_AUTH)

        if (noAuth || original.header("Authorization") != null) {
            return chain.proceed(cleanedBuilder.build())
        }

        val apiOriginUrl = currentApiOriginProvider().toHttpUrlOrNull()
        val targetUrl = original.url
        val matchesApiOrigin = apiOriginUrl != null &&
            targetUrl.scheme.equals(apiOriginUrl.scheme, ignoreCase = true) &&
            targetUrl.host.equals(apiOriginUrl.host, ignoreCase = true) &&
            targetUrl.port == apiOriginUrl.port

        if (!matchesApiOrigin) {
            return chain.proceed(cleanedBuilder.build())
        }

        val token = tokenStorage.currentAccessToken()
        if (token.isBlank()) {
            return chain.proceed(cleanedBuilder.build())
        }

        val authedRequest = cleanedBuilder
            .header("Authorization", "Bearer $token")
            .build()
        return chain.proceed(authedRequest)
    }

    companion object {
        const val HEADER_NO_AUTH = "X-TikNP-No-Auth"
    }
}
