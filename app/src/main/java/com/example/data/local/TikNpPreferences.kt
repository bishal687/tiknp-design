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
    }

    val preferencesFlow: Flow<UserPreferencesState> = context.tikNpDataStore.data.map { prefs ->
        UserPreferencesState(
            themeKey = prefs[Keys.THEME_KEY] ?: "dark",
            isLoggedIn = prefs[Keys.IS_LOGGED_IN] ?: true,
            isGuest = prefs[Keys.IS_GUEST] ?: false,
            authEmail = prefs[Keys.AUTH_EMAIL] ?: "aarav.shrestha@tiknp.np",
            myDisplayName = prefs[Keys.MY_DISPLAY_NAME] ?: "Aarav Shrestha",
            myUsername = prefs[Keys.MY_USERNAME] ?: "aarav_ktm",
            myBio = prefs[Keys.MY_BIO] ?: "Kathmandu storyteller • Travel, momo hunts & mountain beats 🇳🇵",
            myLocation = prefs[Keys.MY_LOCATION] ?: "Kathmandu, Nepal",
            coinBalance = prefs[Keys.COIN_BALANCE] ?: 2450,
            totalPurchasedCoins = prefs[Keys.TOTAL_PURCHASED] ?: 3500,
            totalSpentCoins = prefs[Keys.TOTAL_SPENT] ?: 1050,
            creatorEarnedCoins = prefs[Keys.CREATOR_EARNED] ?: 4820,
            hideBalance = prefs[Keys.HIDE_BALANCE] ?: false,
            privateAccount = prefs[Keys.PRIVATE_ACCOUNT] ?: false,
            allowComments = prefs[Keys.ALLOW_COMMENTS] ?: true,
            allowDuets = prefs[Keys.ALLOW_DUETS] ?: true,
            showActivityStatus = prefs[Keys.SHOW_ACTIVITY] ?: true,
            pushLikes = prefs[Keys.PUSH_LIKES] ?: true,
            pushComments = prefs[Keys.PUSH_COMMENTS] ?: true,
            pushFollowers = prefs[Keys.PUSH_FOLLOWERS] ?: true,
            pushLive = prefs[Keys.PUSH_LIVE] ?: true,
            language = prefs[Keys.LANGUAGE] ?: "English (Nepal)"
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

    suspend fun addPurchasedCoins(coins: Int) {
        context.tikNpDataStore.edit { prefs ->
            val current = prefs[Keys.COIN_BALANCE] ?: 2450
            val purchased = prefs[Keys.TOTAL_PURCHASED] ?: 3500
            prefs[Keys.COIN_BALANCE] = current + coins
            prefs[Keys.TOTAL_PURCHASED] = purchased + coins
        }
    }

    suspend fun spendCoins(coins: Int): Boolean {
        var success = false
        context.tikNpDataStore.edit { prefs ->
            val current = prefs[Keys.COIN_BALANCE] ?: 2450
            if (current >= coins) {
                val spent = prefs[Keys.TOTAL_SPENT] ?: 1050
                prefs[Keys.COIN_BALANCE] = current - coins
                prefs[Keys.TOTAL_SPENT] = spent + coins
                success = true
            }
        }
        return success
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

    suspend fun setAuthState(isLoggedIn: Boolean, isGuest: Boolean, email: String, displayName: String? = null) {
        context.tikNpDataStore.edit { prefs ->
            prefs[Keys.IS_LOGGED_IN] = isLoggedIn
            prefs[Keys.IS_GUEST] = isGuest
            prefs[Keys.AUTH_EMAIL] = email
            if (!displayName.isNullOrBlank()) {
                prefs[Keys.MY_DISPLAY_NAME] = displayName
            }
        }
    }
}
