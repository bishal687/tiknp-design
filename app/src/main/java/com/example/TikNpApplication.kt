package com.example

import android.app.Application
import com.example.data.local.AppDatabase
import com.example.data.local.TikNpPreferences
import com.example.data.repository.TikNpRepository

class TikNpApplication : Application() {
    val database: AppDatabase by lazy { AppDatabase.getInstance(this) }
    val preferences: TikNpPreferences by lazy { TikNpPreferences(this) }
    val repository: TikNpRepository by lazy { TikNpRepository(database, preferences) }
}
