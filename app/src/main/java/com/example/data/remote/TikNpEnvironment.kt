package com.example.data.remote

import com.example.BuildConfig

enum class TikNpEnvironmentMode(val label: String) {
    DEV_EMULATOR("Dev Emulator (10.0.2.2)"),
    DEV_LAN("Dev LAN"),
    STAGING("Staging"),
    PROD("Production")
}

/**
 * Centralized environment descriptor for the shared TikNP platform:
 * - NestJS REST API & Socket.IO share port 3001 in local dev (/api/v1)
 * - MediaMTX WebRTC (WHIP/WHEP) on 8889 and HLS on 8888
 */
data class TikNpEnvironment(
    val mode: TikNpEnvironmentMode,
    val apiBaseUrl: String,
    val apiOrigin: String,
    val socketUrl: String,
    val mediaMtxWebRtcBaseUrl: String,
    val mediaMtxHlsBaseUrl: String,
    val useTls: Boolean
) {
    companion object {
        fun buildDefault(): TikNpEnvironment {
            val mode = when (BuildConfig.TIKNP_ENV.lowercase()) {
                "prod", "production" -> TikNpEnvironmentMode.PROD
                "staging" -> TikNpEnvironmentMode.STAGING
                else -> TikNpEnvironmentMode.DEV_EMULATOR
            }
            val apiBase = ensureTrailingSlash(BuildConfig.DEFAULT_API_BASE_URL)
            val apiOrigin = apiBase
                .removeSuffix("/")
                .removeSuffix("/api/v1")
                .removeSuffix("/")
            return TikNpEnvironment(
                mode = mode,
                apiBaseUrl = apiBase,
                apiOrigin = apiOrigin,
                socketUrl = BuildConfig.DEFAULT_SOCKET_URL.trimEnd('/'),
                mediaMtxWebRtcBaseUrl = BuildConfig.DEFAULT_MEDIAMTX_WEBRTC_URL.trimEnd('/'),
                mediaMtxHlsBaseUrl = BuildConfig.DEFAULT_MEDIAMTX_HLS_URL.trimEnd('/'),
                useTls = apiBase.startsWith("https://", ignoreCase = true)
            )
        }

        fun fromBackendConfig(config: BackendConfig): TikNpEnvironment {
            val mode = when {
                config.useTls && config.host.contains("staging", ignoreCase = true) -> TikNpEnvironmentMode.STAGING
                config.useTls -> TikNpEnvironmentMode.PROD
                config.host == "10.0.2.2" || config.host == "127.0.0.1" -> TikNpEnvironmentMode.DEV_EMULATOR
                else -> TikNpEnvironmentMode.DEV_LAN
            }
            val apiOrigin = config.apiBaseUrl().trimEnd('/')
            return TikNpEnvironment(
                mode = mode,
                apiBaseUrl = "$apiOrigin/api/v1/",
                apiOrigin = apiOrigin,
                socketUrl = config.socketBaseUrl(),
                mediaMtxWebRtcBaseUrl = config.webrtcBaseUrl().trimEnd('/'),
                mediaMtxHlsBaseUrl = config.hlsBaseUrl().trimEnd('/'),
                useTls = config.useTls
            )
        }

        fun presetConfig(mode: TikNpEnvironmentMode, lanHost: String = "192.168.1.100"): BackendConfig = when (mode) {
            TikNpEnvironmentMode.DEV_EMULATOR -> BackendConfig(
                host = "10.0.2.2",
                useTls = false,
                apiPort = 3001,
                wsPort = 3001
            )
            TikNpEnvironmentMode.DEV_LAN -> BackendConfig(
                host = lanHost.trim().ifBlank { "192.168.1.100" },
                useTls = false,
                apiPort = 3001,
                wsPort = 3001
            )
            TikNpEnvironmentMode.STAGING -> BackendConfig(
                host = "staging-api.tiknp.np",
                useTls = true,
                apiPort = 443,
                wsPort = 443,
                webrtcPort = 443,
                hlsPort = 443
            )
            TikNpEnvironmentMode.PROD -> BackendConfig(
                host = "api.tiknp.np",
                useTls = true,
                apiPort = 443,
                wsPort = 443,
                webrtcPort = 443,
                hlsPort = 443
            )
        }

        private fun ensureTrailingSlash(url: String): String =
            if (url.endsWith("/")) url else "$url/"
    }
}
