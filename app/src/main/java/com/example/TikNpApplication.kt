package com.example

import android.app.Application
import com.example.data.local.AppDatabase
import com.example.data.local.TikNpPreferences
import com.example.data.local.TokenStorage
import com.example.data.remote.MediaMtxWebRtcEngine
import com.example.data.remote.TikNpApiClient
import com.example.data.remote.TikNpSocketManager
import com.example.data.remote.TikNpWebSocketClient
import com.example.data.remote.network.TikNpNetworkModule
import com.example.data.repository.TikNpRepository

class TikNpApplication : Application() {
    val database: AppDatabase by lazy { AppDatabase.getInstance(this) }
    val preferences: TikNpPreferences by lazy { TikNpPreferences(this) }
    val tokenStorage: TokenStorage by lazy { TokenStorage(this) }
    val networkModule: TikNpNetworkModule by lazy { TikNpNetworkModule(tokenStorage) }
    val apiClient: TikNpApiClient by lazy { TikNpApiClient(networkModule) }
    val socketManager: TikNpSocketManager by lazy { TikNpSocketManager(tokenStorage) }
    val webSocketClient: TikNpWebSocketClient by lazy { TikNpWebSocketClient(socketManager) }
    val webRtcEngine: MediaMtxWebRtcEngine by lazy { MediaMtxWebRtcEngine(this, networkModule.plainHttpClient) }
    val repository: TikNpRepository by lazy { TikNpRepository(database, preferences, tokenStorage) }
}
