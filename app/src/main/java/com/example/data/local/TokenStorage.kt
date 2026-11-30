package com.example.data.local

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

private val Context.secureTokenStore: DataStore<Preferences> by preferencesDataStore(name = "tiknp_secure_tokens")

@Serializable
data class AuthSessionTokens(
    val accessToken: String = "",
    val refreshToken: String = "",
    val userId: String = "",
    val expiresAtEpochMs: Long = 0L
) {
    val hasValidAccessToken: Boolean
        get() = accessToken.isNotBlank() && (expiresAtEpochMs == 0L || System.currentTimeMillis() < expiresAtEpochMs - 15_000L)
}

/**
 * Hardware/AndroidKeyStore-backed AES-256-GCM encrypted token storage.
 * Keeps JWT access & refresh tokens out of plaintext SharedPreferences/DataStore.
 */
class TokenStorage(private val context: Context) {

    private object Keys {
        val ENCRYPTED_SESSION = stringPreferencesKey("encrypted_auth_session_v1")
    }

    private val json = Json { ignoreUnknownKeys = true }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val lock = Any()

    private val _tokensFlow = MutableStateFlow(AuthSessionTokens())
    val tokensFlow: StateFlow<AuthSessionTokens> = _tokensFlow.asStateFlow()

    @Volatile
    private var hydrated = false

    init {
        scope.launch { ensureHydrated() }
    }

    suspend fun ensureHydrated() {
        if (hydrated) return
        val prefs = context.secureTokenStore.data.first()
        val blob = prefs[Keys.ENCRYPTED_SESSION]
        if (!blob.isNullOrBlank()) {
            val decrypted = runCatching { decrypt(blob) }.getOrNull()
            val parsed = decrypted?.let { runCatching { json.decodeFromString<AuthSessionTokens>(it) }.getOrNull() }
            if (parsed != null) {
                _tokensFlow.value = parsed
            } else {
                // Corrupted or invalidated KeyStore key -> wipe unreadable ciphertext safely
                context.secureTokenStore.edit { it.remove(Keys.ENCRYPTED_SESSION) }
                _tokensFlow.value = AuthSessionTokens()
            }
        }
        hydrated = true
    }

    fun currentTokens(): AuthSessionTokens = _tokensFlow.value

    fun currentAccessToken(): String = _tokensFlow.value.accessToken

    fun currentRefreshToken(): String = _tokensFlow.value.refreshToken

    suspend fun saveTokens(
        accessToken: String,
        refreshToken: String = _tokensFlow.value.refreshToken,
        userId: String = _tokensFlow.value.userId,
        expiresAtEpochMs: Long = 0L
    ) {
        val next = AuthSessionTokens(
            accessToken = accessToken.trim(),
            refreshToken = refreshToken.trim(),
            userId = userId.trim(),
            expiresAtEpochMs = expiresAtEpochMs
        )
        _tokensFlow.value = next
        hydrated = true
        if (next.accessToken.isBlank() && next.refreshToken.isBlank()) {
            clearTokens()
            return
        }
        val payload = json.encodeToString(next)
        val encrypted = encrypt(payload)
        context.secureTokenStore.edit { prefs ->
            prefs[Keys.ENCRYPTED_SESSION] = encrypted
        }
    }

    /**
     * Updates only the refresh token in place, preserving the current access token.
     * Used by [AuthCookieInterceptor] when NestJS issues a new refresh_token cookie
     * without returning it in the response body.
     */
    suspend fun saveRefreshToken(refreshToken: String) {
        val current = currentTokens()
        val next = AuthSessionTokens(
            accessToken = current.accessToken,
            refreshToken = refreshToken.trim(),
            userId = current.userId,
            expiresAtEpochMs = current.expiresAtEpochMs
        )
        _tokensFlow.value = next
        hydrated = true
        if (next.accessToken.isBlank() && next.refreshToken.isBlank()) {
            clearTokens()
            return
        }
        val payload = json.encodeToString(next)
        val encrypted = encrypt(payload)
        context.secureTokenStore.edit { prefs ->
            prefs[Keys.ENCRYPTED_SESSION] = encrypted
        }
    }

    suspend fun clearTokens() {
        _tokensFlow.value = AuthSessionTokens()
        hydrated = true
        context.secureTokenStore.edit { prefs ->
            prefs.remove(Keys.ENCRYPTED_SESSION)
        }
    }

    private fun getOrCreateKey(): SecretKey {
        synchronized(lock) {
            val keyStore = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
            val existing = (keyStore.getEntry(KEY_ALIAS, null) as? KeyStore.SecretKeyEntry)?.secretKey
            if (existing != null) return existing

            val keyGenerator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
            val spec = KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
            keyGenerator.init(spec)
            return keyGenerator.generateKey()
        }
    }

    private fun encrypt(plaintext: String): String {
        val cipher = Cipher.getInstance(AES_GCM_TRANSFORMATION)
        cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey())
        val iv = cipher.iv
        val ciphertext = cipher.doFinal(plaintext.toByteArray(Charsets.UTF_8))
        val ivB64 = Base64.encodeToString(iv, Base64.NO_WRAP)
        val cipherB64 = Base64.encodeToString(ciphertext, Base64.NO_WRAP)
        return "$ivB64:$cipherB64"
    }

    private fun decrypt(encoded: String): String {
        val parts = encoded.split(":", limit = 2)
        require(parts.size == 2) { "Invalid encrypted token envelope" }
        val iv = Base64.decode(parts[0], Base64.NO_WRAP)
        val ciphertext = Base64.decode(parts[1], Base64.NO_WRAP)
        val cipher = Cipher.getInstance(AES_GCM_TRANSFORMATION)
        cipher.init(Cipher.DECRYPT_MODE, getOrCreateKey(), GCMParameterSpec(128, iv))
        return String(cipher.doFinal(ciphertext), Charsets.UTF_8)
    }

    private companion object {
        const val ANDROID_KEYSTORE = "AndroidKeyStore"
        const val KEY_ALIAS = "tiknp_auth_aes_gcm_key_v1"
        const val AES_GCM_TRANSFORMATION = "AES/GCM/NoPadding"
    }
}
