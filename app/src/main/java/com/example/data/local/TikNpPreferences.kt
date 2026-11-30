package com.example.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.data.model.UserPreferencesState
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.tikNpDataStore: DataStore<Preferences> by preferencesDataStore(name = "tiknp_prefs")

class TikNpPreferences(private val context: Context) {

    private object Keys {
        val THEME_KEY = stringPreferencesKey("theme_key")
        val IS_LOGGED_IN = booleanPreferencesKey("is_logged_in")
        val IS_GUEST = booleanPreferencesKey("is_guest")
        val AUTH_EMAIL = stringPreferencesKey("auth_email")
        val MY_DISPLAY_NAME = stringPreferencesKey("my_display_name")
        val MY_USERNAME = stringPreferencesKey("my_username")
        val MY_BIO = stringPreferencesKey("my_bio")
        val MY_LOCATION = stringPreferencesKey("my_location")
        val COIN_BALANCE = intPreferencesKey("coin_balance")
        val TOTAL_PURCHASED = intPreferencesKey("total_purchased")
        val TOTAL_SPENT = intPreferencesKey("total_spent")
        val CREATOR_EARNED = intPreferencesKey("creator_earned")
        val HIDE_BALANCE = booleanPreferencesKey("hide_balance")
        val PRIVATE_ACCOUNT = booleanPreferencesKey("private_account")
        val ALLOW_COMMENTS = booleanPreferencesKey("allow_comments")
        val ALLOW_DUETS = booleanPreferencesKey("allow_duets")
        val SHOW_ACTIVITY = booleanPreferencesKey("show_activity")
        val PUSH_LIKES = booleanPreferencesKey("push_likes")
        val PUSH_COMMENTS = booleanPreferencesKey("push_comments")
        val PUSH_FOLLOWERS = booleanPreferencesKey("push_followers")
        val PUSH_LIVE = booleanPreferencesKey("push_live")
        val LANGUAGE = stringPreferencesKey("language")
        val LEGACY_AUTH_TOKEN = stringPreferencesKey("auth_token")
        val BACKEND_HOST = stringPreferencesKey("backend_host")
        val BACKEND_USE_TLS = booleanPreferencesKey("backend_use_tls")
        val API_PORT = intPreferencesKey("api_port")
        val WS_PORT = intPreferencesKey("ws_port")
        val WEBRTC_PORT = intPreferencesKey("webrtc_port")
        val HLS_PORT = intPreferencesKey("hls_port")
        val RTSP_PORT = intPreferencesKey("rtsp_port")
        val RTMP_PORT = intPreferencesKey("rtmp_port")
        val MEDIAMTX_API_PORT = intPreferencesKey("mediamtx_api_port")
        val MINIO_PORT = intPreferencesKey("minio_port")
    }

    val preferencesFlow: Flow<UserPreferencesState> = context.tikNpDataStore.data.map { prefs ->
        UserPreferencesState(
            themeKey = prefs[Keys.THEME_KEY] ?: "dark",
            isLoggedIn = prefs[Keys.IS_LOGGED_IN] ?: false,
            isGuest = prefs[Keys.IS_GUEST] ?: true,
            authEmail = prefs[Keys.AUTH_EMAIL] ?: "",
            myDisplayName = prefs[Keys.MY_DISPLAY_NAME] ?: "Guest Creator",
            myUsername = prefs[Keys.MY_USERNAME] ?: "guest_tiknp",
            myBio = prefs[Keys.MY_BIO] ?: "Sign in to sync your profile, videos & wallet",
            myLocation = prefs[Keys.MY_LOCATION] ?: "Nepal",
            coinBalance = prefs[Keys.COIN_BALANCE] ?: 0,
            totalPurchasedCoins = prefs[Keys.TOTAL_PURCHASED] ?: 0,
            totalSpentCoins = prefs[Keys.TOTAL_SPENT] ?: 0,
            creatorEarnedCoins = prefs[Keys.CREATOR_EARNED] ?: 0,
            hideBalance = prefs[Keys.HIDE_BALANCE] ?: false,
            privateAccount = prefs[Keys.PRIVATE_ACCOUNT] ?: false,
            allowComments = prefs[Keys.ALLOW_COMMENTS] ?: true,
            allowDuets = prefs[Keys.ALLOW_DUETS] ?: true,
            showActivityStatus = prefs[Keys.SHOW_ACTIVITY] ?: true,
            pushLikes = prefs[Keys.PUSH_LIKES] ?: true,
            pushComments = prefs[Keys.PUSH_COMMENTS] ?: true,
            pushFollowers = prefs[Keys.PUSH_FOLLOWERS] ?: true,
            pushLive = prefs[Keys.PUSH_LIVE] ?: true,
            language = prefs[Keys.LANGUAGE] ?: "English (Nepal)",
            backendHost = prefs[Keys.BACKEND_HOST] ?: "10.0.2.2",
            backendUseTls = prefs[Keys.BACKEND_USE_TLS] ?: false,
            apiPort = prefs[Keys.API_PORT] ?: 3001,
            wsPort = prefs[Keys.WS_PORT] ?: 3001,
            webrtcPort = prefs[Keys.WEBRTC_PORT] ?: 8889,
            hlsPort = prefs[Keys.HLS_PORT] ?: 8888,
            rtspPort = prefs[Keys.RTSP_PORT] ?: 8554,
            rtmpPort = prefs[Keys.RTMP_PORT] ?: 1935,
            mediamtxApiPort = prefs[Keys.MEDIAMTX_API_PORT] ?: 9997,
            minioPort = prefs[Keys.MINIO_PORT] ?: 9000
        )
    }

    suspend fun setTheme(themeKey: String) {
        context.tikNpDataStore.edit { it[Keys.THEME_KEY] = themeKey }
    }

    suspend fun toggleHideBalance() {
        context.tikNpDataStore.edit { prefs ->
            prefs[Keys.HIDE_BALANCE] = !(prefs[Keys.HIDE_BALANCE] ?: false)
        }
    }

    suspend fun updateProfile(displayName: String, username: String, bio: String, location: String) {
        context.tikNpDataStore.edit { prefs ->
            prefs[Keys.MY_DISPLAY_NAME] = displayName.trim()
            prefs[Keys.MY_USERNAME] = username.trim().lowercase().replace(" ", "_")
            prefs[Keys.MY_BIO] = bio.trim()
            prefs[Keys.MY_LOCATION] = location.trim()
        }
    }

    suspend fun syncWalletSummary(
        coinBalance: Int,
        totalPurchasedCoins: Int,
        totalSpentCoins: Int,
        creatorEarnedCoins: Int
    ) {
        context.tikNpDataStore.edit { prefs ->
            prefs[Keys.COIN_BALANCE] = coinBalance.coerceAtLeast(0)
            prefs[Keys.TOTAL_PURCHASED] = totalPurchasedCoins.coerceAtLeast(0)
            prefs[Keys.TOTAL_SPENT] = totalSpentCoins.coerceAtLeast(0)
            prefs[Keys.CREATOR_EARNED] = creatorEarnedCoins.coerceAtLeast(0)
        }
    }

    suspend fun updateCoinBalanceFromServer(
        coinBalance: Int,
        totalPurchasedCoins: Int? = null,
        totalSpentCoins: Int? = null,
        creatorEarnedCoins: Int? = null
    ) {
        context.tikNpDataStore.edit { prefs ->
            prefs[Keys.COIN_BALANCE] = coinBalance.coerceAtLeast(0)
            totalPurchasedCoins?.let { prefs[Keys.TOTAL_PURCHASED] = it.coerceAtLeast(0) }
            totalSpentCoins?.let { prefs[Keys.TOTAL_SPENT] = it.coerceAtLeast(0) }
            creatorEarnedCoins?.let { prefs[Keys.CREATOR_EARNED] = it.coerceAtLeast(0) }
        }
    }

    suspend fun updatePrivacy(
        privateAccount: Boolean? = null,
        allowComments: Boolean? = null,
        allowDuets: Boolean? = null,
        showActivityStatus: Boolean? = null,
        pushLikes: Boolean? = null,
        pushComments: Boolean? = null,
        pushFollowers: Boolean? = null,
        pushLive: Boolean? = null,
        language: String? = null
    ) {
        context.tikNpDataStore.edit { prefs ->
            privateAccount?.let { prefs[Keys.PRIVATE_ACCOUNT] = it }
            allowComments?.let { prefs[Keys.ALLOW_COMMENTS] = it }
            allowDuets?.let { prefs[Keys.ALLOW_DUETS] = it }
            showActivityStatus?.let { prefs[Keys.SHOW_ACTIVITY] = it }
            pushLikes?.let { prefs[Keys.PUSH_LIKES] = it }
            pushComments?.let { prefs[Keys.PUSH_COMMENTS] = it }
            pushFollowers?.let { prefs[Keys.PUSH_FOLLOWERS] = it }
            pushLive?.let { prefs[Keys.PUSH_LIVE] = it }
            language?.let { prefs[Keys.LANGUAGE] = it }
        }
    }

    suspend fun setAuthState(
        isLoggedIn: Boolean,
        isGuest: Boolean,
        email: String,
        displayName: String? = null,
        username: String? = null,
        bio: String? = null,
        location: String? = null
    ) {
        context.tikNpDataStore.edit { prefs ->
            prefs[Keys.IS_LOGGED_IN] = isLoggedIn
            prefs[Keys.IS_GUEST] = isGuest
            prefs[Keys.AUTH_EMAIL] = email
            if (!displayName.isNullOrBlank()) {
                prefs[Keys.MY_DISPLAY_NAME] = displayName
            } else if (!isLoggedIn) {
                prefs[Keys.MY_DISPLAY_NAME] = "Guest Creator"
            }
            if (!username.isNullOrBlank()) {
                prefs[Keys.MY_USERNAME] = username
            } else if (!isLoggedIn) {
                prefs[Keys.MY_USERNAME] = "guest_tiknp"
            }
            if (!bio.isNullOrBlank()) {
                prefs[Keys.MY_BIO] = bio
            }
            if (!location.isNullOrBlank()) {
                prefs[Keys.MY_LOCATION] = location
            }
            if (!isLoggedIn) {
                prefs[Keys.COIN_BALANCE] = 0
                prefs[Keys.TOTAL_PURCHASED] = 0
                prefs[Keys.TOTAL_SPENT] = 0
                prefs[Keys.CREATOR_EARNED] = 0
            }
            prefs.remove(Keys.LEGACY_AUTH_TOKEN)
        }
    }

    suspend fun updateBackendConfig(
        host: String,
        useTls: Boolean,
        apiPort: Int,
        wsPort: Int,
        webrtcPort: Int,
        hlsPort: Int,
        rtspPort: Int,
        rtmpPort: Int,
        mediamtxApiPort: Int,
        minioPort: Int
    ) {
        context.tikNpDataStore.edit { prefs ->
            prefs[Keys.BACKEND_HOST] = host.trim().ifBlank { "10.0.2.2" }
            prefs[Keys.BACKEND_USE_TLS] = useTls
            prefs[Keys.API_PORT] = apiPort.coerceIn(1, 65535)
            prefs[Keys.WS_PORT] = wsPort.coerceIn(1, 65535)
            prefs[Keys.WEBRTC_PORT] = webrtcPort.coerceIn(1, 65535)
            prefs[Keys.HLS_PORT] = hlsPort.coerceIn(1, 65535)
            prefs[Keys.RTSP_PORT] = rtspPort.coerceIn(1, 65535)
            prefs[Keys.RTMP_PORT] = rtmpPort.coerceIn(1, 65535)
            prefs[Keys.MEDIAMTX_API_PORT] = mediamtxApiPort.coerceIn(1, 65535)
            prefs[Keys.MINIO_PORT] = minioPort.coerceIn(1, 65535)
        }
    }
}
