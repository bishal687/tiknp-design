package com.example

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeUp
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class TikNpCujRobolectricTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Before
    fun setUp() {
        TikNpTestKeyStoreHelper.installIfMissing()
    }

    private fun waitForTag(tag: String, timeoutMs: Long = 5_000L) {
        composeRule.waitUntil(timeoutMs) {
            composeRule.onAllNodesWithTag(tag, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty()
        }
        composeRule.waitForIdle()
    }

    private fun scrollRootUntilTagVisible(tag: String, maxSwipes: Int = 5) {
        repeat(maxSwipes) {
            if (composeRule.onAllNodesWithTag(tag, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty()) {
                return
            }
            composeRule.onRoot().performTouchInput { swipeUp() }
            composeRule.waitForIdle()
        }
        waitForTag(tag)
    }

    private fun continueAsGuestFromStartupAuth() {
        waitForTag("auth_submit_button")
        composeRule.onNodeWithTag("auth_guest_button").performScrollTo().performClick()
        composeRule.waitForIdle()
        waitForTag("bottom_nav_home")
    }

    @Test
    fun startupResolvesToAuthScreenWithSocialRecoveryTermsAndGuestEntry() {
        waitForTag("auth_submit_button")
        composeRule.onNodeWithTag("auth_email_input").assertIsDisplayed()
        composeRule.onNodeWithTag("auth_password_input").assertIsDisplayed()
        composeRule.onNodeWithTag("auth_google_button").performScrollTo().assertIsDisplayed()
        composeRule.onNodeWithTag("auth_facebook_button").performScrollTo().assertIsDisplayed()
        composeRule.onNodeWithTag("auth_guest_button").performScrollTo().assertIsDisplayed()

        // Switch to Create Account tab and confirm Display Name + @username fields
        composeRule.onNodeWithTag("auth_tab_sign_up").performScrollTo().performClick()
        composeRule.waitForIdle()
        waitForTag("auth_display_name_input")
        composeRule.onNodeWithTag("auth_username_input").assertIsDisplayed()

        // Switch back to Sign In and open Forgot Password sub-flow
        composeRule.onNodeWithTag("auth_tab_sign_in").performScrollTo().performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("auth_forgot_password_button").performScrollTo().performClick()
        composeRule.waitForIdle()
        waitForTag("auth_forgot_email_input")
        composeRule.onNodeWithTag("auth_submode_back").performClick()
        composeRule.waitForIdle()

        // Open Terms & Privacy Policy dialog
        composeRule.onNodeWithTag("auth_terms_button").performScrollTo().performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Terms & Privacy Policy").assertIsDisplayed()
        composeRule.onNodeWithText("Close").performClick()
        composeRule.waitForIdle()

        // Enter Home as Guest
        composeRule.onNodeWithTag("auth_guest_button").performScrollTo().performClick()
        composeRule.waitForIdle()
        waitForTag("bottom_nav_home")
        composeRule.onNodeWithTag("bottom_nav_home").assertIsDisplayed()
    }

    @Test
    fun centralCreateButtonOpensCreateMenuAndRoutesToCreateShortWithStepBack() {
        continueAsGuestFromStartupAuth()
        waitForTag("bottom_nav_create")

        // 1. Tapping central + opens the Create menu modal with both Create Short and Go LIVE
        composeRule.onNodeWithTag("bottom_nav_create").performClick()
        composeRule.waitForIdle()
        waitForTag("create_menu_short_button")
        composeRule.onNodeWithTag("create_menu_short_button").assertIsDisplayed()
        composeRule.onNodeWithTag("create_menu_live_button").assertIsDisplayed()

        // 2. Selecting Create Short enters Step 1/3 (Capture)
        composeRule.onNodeWithTag("create_menu_short_button").performClick()
        composeRule.waitForIdle()
        waitForTag("create_step_0")
        scrollRootUntilTagVisible("create_use_sample_button")
        composeRule.onNodeWithTag("create_use_sample_button").assertIsDisplayed()

        // 3. Advancing to Step 2/3 (Edit & Sound), then tapping Back returns to Step 1/3 before exiting
        composeRule.onNodeWithTag("create_use_sample_button").performClick()
        composeRule.waitForIdle()
        scrollRootUntilTagVisible("create_next_to_publish")
        composeRule.onNodeWithTag("create_next_to_publish").assertIsDisplayed()

        composeRule.onNodeWithTag("create_back_button").performClick()
        composeRule.waitForIdle()
        scrollRootUntilTagVisible("create_use_sample_button")
        composeRule.onNodeWithTag("create_use_sample_button").assertIsDisplayed()

        // 4. Tapping Back from Step 1/3 returns to Feed bottom navigation
        composeRule.onNodeWithTag("create_back_button").performClick()
        composeRule.waitForIdle()
        waitForTag("bottom_nav_home")
        composeRule.onNodeWithTag("bottom_nav_home").assertIsDisplayed()
    }

    @Test
    fun centralCreateMenuRoutesToGoLiveStudioAndBack() {
        continueAsGuestFromStartupAuth()
        waitForTag("bottom_nav_create")

        composeRule.onNodeWithTag("bottom_nav_create").performClick()
        composeRule.waitForIdle()
        waitForTag("create_menu_live_button")

        composeRule.onNodeWithTag("create_menu_live_button").performClick()
        composeRule.waitForIdle()
        waitForTag("go_live_back")
        scrollRootUntilTagVisible("go_live_title_input")
        composeRule.onNodeWithTag("go_live_title_input").assertIsDisplayed()
        scrollRootUntilTagVisible("start_live_broadcast_button")
        composeRule.onNodeWithTag("start_live_broadcast_button").assertIsDisplayed()

        composeRule.onNodeWithTag("go_live_back").performClick()
        composeRule.waitForIdle()
        waitForTag("bottom_nav_home")
        composeRule.onNodeWithTag("bottom_nav_home").assertIsDisplayed()
    }

    @Test
    fun bottomNavigationTraversesDiscoverSoundDetailInboxNotificationsProfileStudioWalletAndAuth() {
        continueAsGuestFromStartupAuth()
        waitForTag("bottom_nav_discover")

        // Discover -> Sound Detail -> Use This Sound -> Create Short -> Back
        composeRule.onNodeWithTag("bottom_nav_discover").performClick()
        composeRule.waitForIdle()
        waitForTag("discover_search_input")
        composeRule.onNodeWithTag("discover_search_input").assertIsDisplayed()
        scrollRootUntilTagVisible("discover_sound_m1")
        composeRule.onNodeWithTag("discover_sound_m1").performClick()
        composeRule.waitForIdle()
        waitForTag("sound_use_button")
        composeRule.onNodeWithTag("sound_use_button").performClick()
        composeRule.waitForIdle()
        waitForTag("create_step_0")
        composeRule.onNodeWithTag("create_back_button").performClick()
        composeRule.waitForIdle()
        waitForTag("sound_back_button")
        composeRule.onNodeWithTag("sound_back_button").performClick()
        composeRule.waitForIdle()

        // Inbox -> Notifications -> Back
        waitForTag("bottom_nav_inbox")
        composeRule.onNodeWithTag("bottom_nav_inbox").performClick()
        composeRule.waitForIdle()
        waitForTag("inbox_activity_banner")
        composeRule.onNodeWithTag("inbox_activity_banner").performClick()
        composeRule.waitForIdle()
        waitForTag("notifications_back")
        composeRule.onNodeWithTag("notifications_back").performClick()
        composeRule.waitForIdle()

        // Profile -> Creator Studio (verify no hardcoded 20.4K) -> Wallet -> Earnings -> Auth
        waitForTag("bottom_nav_profile")
        composeRule.onNodeWithTag("bottom_nav_profile").performClick()
        composeRule.waitForIdle()
        waitForTag("profile_studio_icon")
        composeRule.onNodeWithTag("profile_studio_icon").performClick()
        composeRule.waitForIdle()
        waitForTag("studio_back")
        composeRule.onNodeWithText("20.4K").assertDoesNotExist()
        composeRule.onNodeWithTag("studio_back").performClick()
        composeRule.waitForIdle()

        waitForTag("profile_wallet_icon")
        composeRule.onNodeWithTag("profile_wallet_icon").performClick()
        composeRule.waitForIdle()
        scrollRootUntilTagVisible("wallet_earnings_link")
        composeRule.onNodeWithTag("wallet_earnings_link").performScrollTo().performClick()
        composeRule.waitForIdle()
        waitForTag("earnings_back")
        composeRule.onNodeWithText("Threshold Progress").assertIsDisplayed()
        composeRule.onNodeWithTag("earnings_back").performClick()
        composeRule.waitForIdle()

        waitForTag("wallet_signin_button")
        composeRule.onNodeWithTag("wallet_signin_button").performClick()
        composeRule.waitForIdle()
        waitForTag("auth_submit_button")
        composeRule.onNodeWithText("Create Account").assertIsDisplayed()
    }
}
