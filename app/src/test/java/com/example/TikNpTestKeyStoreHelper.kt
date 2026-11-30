package com.example

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import com.example.data.local.AppDatabase
import com.example.data.local.TikNpPreferences
import com.example.data.local.TokenStorage
import com.example.data.remote.BackendConfig
import com.example.data.remote.MediaMtxWebRtcEngine
import com.example.data.remote.TikNpApiClient
import com.example.data.remote.TikNpEnvironment
import com.example.data.remote.TikNpSocketManager
import com.example.data.remote.TikNpWebSocketClient
import com.example.data.remote.network.TikNpNetworkModule
import com.example.data.repository.TikNpRepository
import okhttp3.mockwebserver.MockWebServer
import java.io.InputStream
import java.io.OutputStream
import java.security.Key
import java.security.KeyStore
import java.security.KeyStoreSpi
import java.security.Provider
import java.security.SecureRandom
import java.security.Security
import java.security.cert.Certificate
import java.security.spec.AlgorithmParameterSpec
import java.util.Collections
import java.util.Date
import java.util.Enumeration
import java.util.concurrent.ConcurrentHashMap
import javax.crypto.KeyGenerator
import javax.crypto.KeyGeneratorSpi
import javax.crypto.SecretKey

/**
 * Installs a lightweight JVM JCA provider for "AndroidKeyStore" under Robolectric so
 * [TokenStorage] AES-256-GCM encryption/decryption executes faithfully without hardware Keystore.
 */
object TikNpTestKeyStoreHelper {
    private val keys = ConcurrentHashMap<String, SecretKey>()

    @Synchronized
    fun installIfMissing() {
        keys.clear()
        val hasProvider = Security.getProvider("AndroidKeyStore") != null
        if (!hasProvider) {
            Security.addProvider(RobolectricAndroidKeyStoreProvider())
        }
    }

    private class RobolectricAndroidKeyStoreProvider :
        Provider("AndroidKeyStore", 1.0, "Robolectric In-Memory AndroidKeyStore") {
        init {
            put("KeyStore.AndroidKeyStore", InMemoryKeyStoreSpi::class.java.name)
            put("KeyGenerator.AES", InMemoryAesKeyGeneratorSpi::class.java.name)
        }
    }

    class InMemoryKeyStoreSpi : KeyStoreSpi() {
        override fun engineGetKey(alias: String?, password: CharArray?): Key? = alias?.let { keys[it] }
        override fun engineGetCertificateChain(alias: String?): Array<Certificate>? = null
        override fun engineGetCertificate(alias: String?): Certificate? = null
        override fun engineGetCreationDate(alias: String?): Date? = if (alias != null && keys.containsKey(alias)) Date(0) else null
        override fun engineSetKeyEntry(alias: String?, key: Key?, password: CharArray?, chain: Array<out Certificate>?) {
            if (alias != null && key is SecretKey) keys[alias] = key
        }
        override fun engineSetKeyEntry(alias: String?, key: ByteArray?, chain: Array<out Certificate>?) = Unit
        override fun engineSetCertificateEntry(alias: String?, cert: Certificate?) = Unit
        override fun engineDeleteEntry(alias: String?) {
            if (alias != null) keys.remove(alias)
        }
        override fun engineAliases(): Enumeration<String> = Collections.enumeration(keys.keys)
        override fun engineContainsAlias(alias: String?): Boolean = alias != null && keys.containsKey(alias)
        override fun engineSize(): Int = keys.size
        override fun engineIsKeyEntry(alias: String?): Boolean = alias != null && keys.containsKey(alias)
        override fun engineIsCertificateEntry(alias: String?): Boolean = false
        override fun engineGetCertificateAlias(cert: Certificate?): String? = null
        override fun engineStore(stream: OutputStream?, password: CharArray?) = Unit
        override fun engineLoad(stream: InputStream?, password: CharArray?) = Unit
        override fun engineGetEntry(alias: String?, protParam: KeyStore.ProtectionParameter?): KeyStore.Entry? {
            val secret = alias?.let { keys[it] } ?: return null
            return KeyStore.SecretKeyEntry(secret)
        }
    }

    class InMemoryAesKeyGeneratorSpi : KeyGeneratorSpi() {
        private var alias: String = "tiknp_auth_aes_gcm_key_v1"
        private var keySize: Int = 256

        override fun engineInit(random: SecureRandom?) = Unit

        override fun engineInit(params: AlgorithmParameterSpec?, random: SecureRandom?) {
            if (params is KeyGenParameterSpec) {
                alias = params.keystoreAlias
                if (params.keySize > 0) keySize = params.keySize
            }
        }

        override fun engineInit(keysize: Int, random: SecureRandom?) {
            if (keysize > 0) keySize = keysize
        }

        override fun engineGenerateKey(): SecretKey {
            val delegate = KeyGenerator.getInstance("AES")
            delegate.init(keySize)
            val generated = delegate.generateKey()
            keys[alias] = generated
            return generated
        }
    }

    fun backendConfigFor(server: MockWebServer): BackendConfig = BackendConfig(
        host = server.hostName,
        useTls = false,
        apiPort = server.port,
        wsPort = server.port,
        webrtcPort = server.port,
        hlsPort = server.port,
        rtspPort = server.port,
        rtmpPort = server.port,
        mediamtxApiPort = server.port,
        minioPort = server.port
    )

    fun buildTestDependencies(
        context: Context,
        db: AppDatabase,
        server: MockWebServer
    ): TestDeps {
        installIfMissing()
        val config = backendConfigFor(server)
        val env = TikNpEnvironment.fromBackendConfig(config)
        val tokenStorage = TokenStorage(context)
        val networkModule = TikNpNetworkModule(tokenStorage, env)
        val apiClient = TikNpApiClient(networkModule)
        val socketManager = TikNpSocketManager(tokenStorage)
        val webSocketClient = TikNpWebSocketClient(socketManager)
        val webRtcEngine = MediaMtxWebRtcEngine(context, networkModule.plainHttpClient)
        val prefs = TikNpPreferences(context)
        val repository = TikNpRepository(db, prefs, tokenStorage)
        return TestDeps(config, tokenStorage, networkModule, apiClient, webSocketClient, webRtcEngine, repository)
    }

    data class TestDeps(
        val config: BackendConfig,
        val tokenStorage: TokenStorage,
        val networkModule: TikNpNetworkModule,
        val apiClient: TikNpApiClient,
        val webSocketClient: TikNpWebSocketClient,
        val webRtcEngine: MediaMtxWebRtcEngine,
        val repository: TikNpRepository
    )
}
