package com.example.data.remote

import android.content.Context
import android.content.MutableContextWrapper
import android.util.Base64
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.example.BuildConfig
import com.facebook.FacebookSdk
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException
import java.security.SecureRandom

sealed interface GoogleSignInCredentialResult {
    data class Success(val idToken: String, val nonce: String) : GoogleSignInCredentialResult
    data object Cancelled : GoogleSignInCredentialResult
    data class Error(val message: String) : GoogleSignInCredentialResult
}

object SocialAuthHelper {

    fun configuredGoogleWebClientId(): String =
        BuildConfig.GOOGLE_WEB_CLIENT_ID.trim()
            .takeIf { it.isNotBlank() && !it.startsWith("YOUR_", ignoreCase = true) }
            .orEmpty()

    fun configuredFacebookAppId(): String =
        BuildConfig.FACEBOOK_APP_ID.trim()
            .takeIf { it.isNotBlank() && !it.startsWith("YOUR_", ignoreCase = true) }
            .orEmpty()

    fun configuredFacebookClientToken(): String =
        BuildConfig.FACEBOOK_CLIENT_TOKEN.trim()
            .takeIf { it.isNotBlank() && !it.startsWith("YOUR_", ignoreCase = true) }
            .orEmpty()

    fun isGoogleConfigured(): Boolean = configuredGoogleWebClientId().isNotBlank()

    fun isFacebookConfigured(): Boolean =
        configuredFacebookAppId().isNotBlank() && configuredFacebookClientToken().isNotBlank()

    fun generateSecureRandomNonce(byteLength: Int = 32): String {
        val randomBytes = ByteArray(byteLength)
        SecureRandom().nextBytes(randomBytes)
        return Base64.encodeToString(randomBytes, Base64.NO_WRAP or Base64.URL_SAFE or Base64.NO_PADDING)
    }

    suspend fun requestGoogleIdToken(
        activityContext: Context,
        webClientId: String = configuredGoogleWebClientId()
    ): GoogleSignInCredentialResult {
        if (webClientId.isBlank()) {
            return GoogleSignInCredentialResult.Error(
                "Google Sign-In requires GOOGLE_WEB_CLIENT_ID in Secrets and backend POST /api/v1/auth/google."
            )
        }
        val nonce = generateSecureRandomNonce()
        val option = GetSignInWithGoogleOption.Builder(serverClientId = webClientId)
            .setNonce(nonce)
            .build()
        val request = GetCredentialRequest.Builder()
            .addCredentialOption(option)
            .build()
        val credentialManager = CredentialManager.create(activityContext)
        val mutableContext = MutableContextWrapper(activityContext)
        return try {
            val response = credentialManager.getCredential(
                context = mutableContext,
                request = request
            )
            val credential = response.credential
            if (credential is CustomCredential &&
                credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
            ) {
                val googleCredential = GoogleIdTokenCredential.createFrom(credential.data)
                val idToken = googleCredential.idToken
                if (idToken.isBlank()) {
                    GoogleSignInCredentialResult.Error("Google returned an empty ID token.")
                } else {
                    GoogleSignInCredentialResult.Success(idToken = idToken, nonce = nonce)
                }
            } else {
                GoogleSignInCredentialResult.Error("Unexpected credential type from Google Credential Manager.")
            }
        } catch (_: GetCredentialCancellationException) {
            GoogleSignInCredentialResult.Cancelled
        } catch (_: NoCredentialException) {
            GoogleSignInCredentialResult.Error("No Google account available on this device.")
        } catch (e: GoogleIdTokenParsingException) {
            GoogleSignInCredentialResult.Error("Failed to parse Google ID token: ${e.message ?: "Invalid format"}")
        } catch (e: GetCredentialException) {
            GoogleSignInCredentialResult.Error(e.message ?: "Google Credential Manager sign-in failed.")
        }
    }

    suspend fun clearGoogleCredentialState(context: Context) {
        runCatching {
            CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
        }
    }

    @Synchronized
    fun ensureFacebookInitialized(context: Context): Boolean {
        val appId = configuredFacebookAppId()
        val clientToken = configuredFacebookClientToken()
        if (appId.isBlank() || clientToken.isBlank()) return false
        return runCatching {
            if (!FacebookSdk.isInitialized()) {
                FacebookSdk.setApplicationId(appId)
                FacebookSdk.setClientToken(clientToken)
                FacebookSdk.sdkInitialize(context.applicationContext)
            }
            true
        }.getOrDefault(false)
    }
}
