package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AlternateEmail
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MarkEmailRead
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.data.remote.SocialAuthHelper
import com.example.ui.components.TikNpAuroraBackdrop
import com.example.ui.components.TikNpGlassCard
import com.example.ui.components.TikNpGradientButton
import com.example.ui.components.TikNpWordmark
import com.example.ui.theme.ElectricViolet
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.SuccessGreen
import com.example.ui.viewmodel.TikNpViewModel
import com.facebook.CallbackManager
import com.facebook.FacebookCallback
import com.facebook.FacebookException
import com.facebook.login.LoginManager
import com.facebook.login.LoginResult

private enum class AuthPanelMode {
    SIGN_IN,
    SIGN_UP,
    FORGOT_PASSWORD,
    RESET_PASSWORD,
    VERIFY_EMAIL
}

@Composable
fun SplashGateScreen(
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Color(0xFF08090D))
            .drawBehind {
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(NeonPink.copy(alpha = 0.24f), Color.Transparent),
                        center = Offset(size.width * 0.25f, size.height * 0.28f),
                        radius = size.maxDimension * 0.55f
                    )
                )
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(NeonCyan.copy(alpha = 0.20f), Color.Transparent),
                        center = Offset(size.width * 0.78f, size.height * 0.68f),
                        radius = size.maxDimension * 0.52f
                    )
                )
            }
            .testTag("splash_gate_screen"),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(14.dp),
            modifier = Modifier.padding(24.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(84.dp)
                    .clip(RoundedCornerShape(26.dp))
                    .background(Brush.linearGradient(listOf(NeonPink, ElectricViolet, NeonCyan)))
                    .border(1.5.dp, Color.White.copy(alpha = 0.35f), RoundedCornerShape(26.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Filled.PlayArrow,
                    contentDescription = "TikNP emblem",
                    tint = Color.White,
                    modifier = Modifier.size(46.dp)
                )
            }

            Row(verticalAlignment = Alignment.Bottom) {
                Text(
                    text = "Tik",
                    style = MaterialTheme.typography.displaySmall.copy(fontWeight = FontWeight.ExtraBold),
                    color = Color.White
                )
                Text(
                    text = "NP",
                    style = MaterialTheme.typography.displaySmall.copy(fontWeight = FontWeight.ExtraBold),
                    color = NeonPink
                )
            }

            Surface(
                color = Color.White.copy(alpha = 0.08f),
                shape = RoundedCornerShape(999.dp),
                border = BorderStroke(1.dp, NeonCyan.copy(alpha = 0.45f))
            ) {
                Text(
                    text = stringResource(R.string.splash_tagline),
                    style = MaterialTheme.typography.labelMedium.copy(
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 1.6.sp
                    ),
                    color = NeonCyan,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                )
            }

            Spacer(Modifier.height(10.dp))
            CircularProgressIndicator(
                color = NeonPink,
                trackColor = Color.White.copy(alpha = 0.14f),
                strokeWidth = 3.dp,
                modifier = Modifier.size(28.dp)
            )
            Text(
                text = stringResource(R.string.splash_restoring),
                style = MaterialTheme.typography.bodySmall,
                color = Color.White.copy(alpha = 0.68f)
            )
        }
    }
}

@Composable
fun AuthScreen(
    viewModel: TikNpViewModel,
    onAuthenticated: () -> Unit
) {
    val context = LocalContext.current
    val colors = LocalTikNpColors.current
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val authUiState by viewModel.authUiState.collectAsStateWithLifecycle()

    var mode by remember { mutableStateOf(AuthPanelMode.SIGN_IN) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var displayName by remember { mutableStateOf("") }
    var username by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }

    var resetToken by remember { mutableStateOf("") }
    var newPassword by remember { mutableStateOf("") }
    var newPasswordVisible by remember { mutableStateOf(false) }
    var verificationCode by remember { mutableStateOf("") }
    var showLegalDialog by remember { mutableStateOf(false) }

    LaunchedEffect(authUiState.pendingVerificationEmail) {
        val pending = authUiState.pendingVerificationEmail
        if (!pending.isNullOrBlank()) {
            email = pending
            mode = AuthPanelMode.VERIFY_EMAIL
        }
    }

    LaunchedEffect(authUiState.resetRequestedEmail) {
        val requested = authUiState.resetRequestedEmail
        if (!requested.isNullOrBlank() && mode == AuthPanelMode.FORGOT_PASSWORD) {
            email = requested
            mode = AuthPanelMode.RESET_PASSWORD
        }
    }

    if (mode != AuthPanelMode.SIGN_IN && mode != AuthPanelMode.SIGN_UP) {
        BackHandler {
            mode = AuthPanelMode.SIGN_IN
            viewModel.clearAuthNotice()
        }
    }

    val facebookReady = remember(context) {
        SocialAuthHelper.ensureFacebookInitialized(context)
    }

    val launchFacebookLogin = if (facebookReady) {
        rememberFacebookLoginLauncher(
            onSuccessToken = { token ->
                viewModel.signInWithFacebookAccessToken(token, onDone = onAuthenticated)
            },
            onCancelled = {
                viewModel.clearAuthError()
            },
            onError = { message ->
                viewModel.reportAuthError(message)
            }
        )
    } else {
        null
    }

    TikNpAuroraBackdrop(
        modifier = Modifier
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 24.dp),
            contentAlignment = Alignment.Center
        ) {
            TikNpGlassCard(
                accentGlow = true,
                modifier = Modifier.widthIn(max = 460.dp)
            ) {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    TikNpWordmark()
                    Spacer(Modifier.height(10.dp))
                    Surface(
                        color = NeonCyan.copy(alpha = 0.12f),
                        shape = RoundedCornerShape(999.dp),
                        border = BorderStroke(1.dp, NeonCyan.copy(alpha = 0.35f))
                    ) {
                        Text(
                            text = stringResource(R.string.splash_tagline),
                            style = MaterialTheme.typography.labelSmall.copy(
                                fontWeight = FontWeight.Bold,
                                letterSpacing = 1.2.sp
                            ),
                            color = NeonCyan,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                    Spacer(Modifier.height(12.dp))
                    Text(
                        text = stringResource(R.string.auth_headline),
                        style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.ExtraBold),
                        color = colors.textPrimary,
                        textAlign = TextAlign.Center
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = stringResource(R.string.auth_tagline),
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textSecondary,
                        textAlign = TextAlign.Center
                    )
                    Spacer(Modifier.height(16.dp))

                    if (mode == AuthPanelMode.SIGN_IN || mode == AuthPanelMode.SIGN_UP) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(colors.bgTertiary)
                                .border(1.dp, colors.border, RoundedCornerShape(14.dp))
                                .padding(4.dp),
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            listOf(
                                AuthPanelMode.SIGN_IN to "Sign In",
                                AuthPanelMode.SIGN_UP to "Create Account"
                            ).forEach { (tabMode, label) ->
                                val selected = mode == tabMode
                                Surface(
                                    color = if (selected) colors.accent else Color.Transparent,
                                    shape = RoundedCornerShape(10.dp),
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(44.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .clickable {
                                            mode = tabMode
                                            viewModel.clearAuthNotice()
                                        }
                                        .testTag(if (tabMode == AuthPanelMode.SIGN_IN) "auth_tab_sign_in" else "auth_tab_sign_up")
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Text(
                                            text = label,
                                            color = if (selected) Color.White else colors.textSecondary,
                                            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
                                            textAlign = TextAlign.Center
                                        )
                                    }
                                }
                            }
                        }
                    } else {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            IconButton(
                                onClick = {
                                    mode = AuthPanelMode.SIGN_IN
                                    viewModel.clearAuthNotice()
                                },
                                modifier = Modifier.testTag("auth_submode_back")
                            ) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                    contentDescription = stringResource(R.string.action_back),
                                    tint = colors.textPrimary
                                )
                            }
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = when (mode) {
                                    AuthPanelMode.FORGOT_PASSWORD -> "Recover Account"
                                    AuthPanelMode.RESET_PASSWORD -> stringResource(R.string.auth_reset_password)
                                    AuthPanelMode.VERIFY_EMAIL -> stringResource(R.string.auth_verify_email)
                                    else -> ""
                                },
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                color = colors.textPrimary
                            )
                        }
                    }

                    Spacer(Modifier.height(14.dp))

                    AnimatedVisibility(
                        visible = !authUiState.errorMessage.isNullOrBlank(),
                        enter = fadeIn(),
                        exit = fadeOut()
                    ) {
                        Surface(
                            color = NeonPink.copy(alpha = 0.14f),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 12.dp)
                                .border(1.dp, NeonPink.copy(alpha = 0.45f), RoundedCornerShape(12.dp))
                                .testTag("auth_error_banner")
                        ) {
                            Text(
                                text = authUiState.errorMessage.orEmpty(),
                                style = MaterialTheme.typography.bodySmall,
                                color = NeonPink,
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                    }

                    AnimatedVisibility(
                        visible = !authUiState.infoMessage.isNullOrBlank(),
                        enter = fadeIn(),
                        exit = fadeOut()
                    ) {
                        Surface(
                            color = SuccessGreen.copy(alpha = 0.14f),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 12.dp)
                                .border(1.dp, SuccessGreen.copy(alpha = 0.45f), RoundedCornerShape(12.dp))
                                .testTag("auth_info_banner")
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.CheckCircle,
                                    contentDescription = null,
                                    tint = SuccessGreen,
                                    modifier = Modifier.size(18.dp)
                                )
                                Text(
                                    text = authUiState.infoMessage.orEmpty(),
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textPrimary
                                )
                            }
                        }
                    }

                    when (mode) {
                        AuthPanelMode.SIGN_IN, AuthPanelMode.SIGN_UP -> {
                            val isSignUp = mode == AuthPanelMode.SIGN_UP
                            if (isSignUp) {
                                OutlinedTextField(
                                    value = displayName,
                                    onValueChange = {
                                        displayName = it
                                        viewModel.clearAuthError()
                                    },
                                    label = { Text("Display Name") },
                                    leadingIcon = { Icon(Icons.Filled.Person, contentDescription = null) },
                                    singleLine = true,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("auth_display_name_input")
                                )
                                Spacer(Modifier.height(10.dp))
                                OutlinedTextField(
                                    value = username,
                                    onValueChange = {
                                        username = it
                                        viewModel.clearAuthError()
                                    },
                                    label = { Text("Username (e.g. aarav_np)") },
                                    leadingIcon = { Icon(Icons.Filled.AlternateEmail, contentDescription = null) },
                                    singleLine = true,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("auth_username_input")
                                )
                                Spacer(Modifier.height(10.dp))
                            }

                            OutlinedTextField(
                                value = email,
                                onValueChange = {
                                    email = it
                                    viewModel.clearAuthError()
                                },
                                label = { Text("Email") },
                                leadingIcon = { Icon(Icons.Filled.Email, contentDescription = null) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_email_input")
                            )
                            Spacer(Modifier.height(10.dp))

                            OutlinedTextField(
                                value = password,
                                onValueChange = {
                                    password = it
                                    viewModel.clearAuthError()
                                },
                                label = { Text("Password") },
                                leadingIcon = { Icon(Icons.Filled.Lock, contentDescription = null) },
                                trailingIcon = {
                                    IconButton(
                                        onClick = { passwordVisible = !passwordVisible },
                                        modifier = Modifier.testTag("auth_password_toggle")
                                    ) {
                                        Icon(
                                            imageVector = if (passwordVisible) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                                            contentDescription = if (passwordVisible) "Hide password" else "Show password"
                                        )
                                    }
                                },
                                visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_password_input")
                            )

                            if (!isSignUp) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    TextButton(
                                        onClick = {
                                            mode = AuthPanelMode.VERIFY_EMAIL
                                            viewModel.clearAuthNotice()
                                        },
                                        modifier = Modifier.testTag("auth_verify_email_link")
                                    ) {
                                        Text(stringResource(R.string.auth_verify_email), fontSize = 12.sp)
                                    }
                                    TextButton(
                                        onClick = {
                                            mode = AuthPanelMode.FORGOT_PASSWORD
                                            viewModel.clearAuthNotice()
                                        },
                                        modifier = Modifier.testTag("auth_forgot_password_button")
                                    ) {
                                        Text(stringResource(R.string.auth_forgot_password), fontSize = 12.sp)
                                    }
                                }
                            } else {
                                Spacer(Modifier.height(14.dp))
                            }

                            TikNpGradientButton(
                                text = when {
                                    authUiState.isSubmitting -> "Connecting to TikNP API :${uiState.backendConfig.apiPort}…"
                                    isSignUp -> "Create Account"
                                    else -> "Sign In"
                                },
                                enabled = !authUiState.isSubmitting &&
                                    email.isNotBlank() &&
                                    password.isNotBlank() &&
                                    (!isSignUp || displayName.isNotBlank()),
                                onClick = {
                                    viewModel.authenticateUser(
                                        isSignUp = isSignUp,
                                        email = email,
                                        password = password,
                                        displayName = if (isSignUp) displayName else null,
                                        username = if (isSignUp) username else null,
                                        asGuest = false,
                                        onDone = onAuthenticated
                                    )
                                },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_submit_button")
                            )

                            Spacer(Modifier.height(16.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                HorizontalDivider(modifier = Modifier.weight(1f), color = colors.border)
                                Text(
                                    text = "OR",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = colors.textSecondary
                                )
                                HorizontalDivider(modifier = Modifier.weight(1f), color = colors.border)
                            }
                            Spacer(Modifier.height(14.dp))

                            OutlinedButton(
                                enabled = !authUiState.isSubmitting,
                                onClick = {
                                    viewModel.signInWithGoogle(context, onDone = onAuthenticated)
                                },
                                shape = RoundedCornerShape(14.dp),
                                border = BorderStroke(1.dp, colors.border),
                                colors = ButtonDefaults.outlinedButtonColors(
                                    containerColor = colors.bgTertiary,
                                    contentColor = colors.textPrimary
                                ),
                                contentPadding = PaddingValues(horizontal = 16.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp)
                                    .testTag("auth_google_button")
                            ) {
                                SocialProviderBadge(
                                    letter = "G",
                                    bgColor = Color.White,
                                    fgColor = Color(0xFF1F2937)
                                )
                                Spacer(Modifier.width(10.dp))
                                Text(
                                    text = stringResource(R.string.auth_continue_google),
                                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
                                )
                            }

                            Spacer(Modifier.height(10.dp))

                            OutlinedButton(
                                enabled = !authUiState.isSubmitting,
                                onClick = {
                                    if (launchFacebookLogin != null) {
                                        launchFacebookLogin()
                                    } else {
                                        viewModel.reportAuthError(
                                            "Facebook Login requires FACEBOOK_APP_ID and FACEBOOK_CLIENT_TOKEN in the Secrets panel."
                                        )
                                    }
                                },
                                shape = RoundedCornerShape(14.dp),
                                border = BorderStroke(1.dp, Color(0xFF1877F2).copy(alpha = 0.55f)),
                                colors = ButtonDefaults.outlinedButtonColors(
                                    containerColor = Color(0xFF1877F2).copy(alpha = 0.14f),
                                    contentColor = colors.textPrimary
                                ),
                                contentPadding = PaddingValues(horizontal = 16.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp)
                                    .testTag("auth_facebook_button")
                            ) {
                                SocialProviderBadge(
                                    letter = "f",
                                    bgColor = Color(0xFF1877F2),
                                    fgColor = Color.White
                                )
                                Spacer(Modifier.width(10.dp))
                                Text(
                                    text = stringResource(R.string.auth_continue_facebook),
                                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold)
                                )
                            }

                            Spacer(Modifier.height(10.dp))

                            OutlinedButton(
                                enabled = !authUiState.isSubmitting,
                                onClick = {
                                    viewModel.authenticateUser(
                                        isSignUp = false,
                                        email = "",
                                        password = "",
                                        displayName = null,
                                        asGuest = true,
                                        onDone = onAuthenticated
                                    )
                                },
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp)
                                    .testTag("auth_guest_button")
                            ) {
                                Text(stringResource(R.string.auth_continue_guest))
                            }
                        }

                        AuthPanelMode.FORGOT_PASSWORD -> {
                            Text(
                                text = "Enter the email associated with your TikNP account to receive a password reset code.",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textSecondary
                            )
                            Spacer(Modifier.height(12.dp))
                            OutlinedTextField(
                                value = email,
                                onValueChange = {
                                    email = it
                                    viewModel.clearAuthError()
                                },
                                label = { Text("Account Email") },
                                leadingIcon = { Icon(Icons.Filled.Email, contentDescription = null) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_forgot_email_input")
                            )
                            Spacer(Modifier.height(14.dp))
                            TikNpGradientButton(
                                text = if (authUiState.isSubmitting) "Sending Reset Code…" else "Send Reset Code",
                                enabled = !authUiState.isSubmitting && email.isNotBlank(),
                                onClick = {
                                    viewModel.requestPasswordReset(email) {
                                        mode = AuthPanelMode.RESET_PASSWORD
                                    }
                                },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_forgot_submit_button")
                            )
                            Spacer(Modifier.height(8.dp))
                            TextButton(
                                onClick = { mode = AuthPanelMode.RESET_PASSWORD },
                                modifier = Modifier.testTag("auth_have_reset_code_button")
                            ) {
                                Text("Already have a reset code?")
                            }
                        }

                        AuthPanelMode.RESET_PASSWORD -> {
                            OutlinedTextField(
                                value = email,
                                onValueChange = {
                                    email = it
                                    viewModel.clearAuthError()
                                },
                                label = { Text("Account Email") },
                                leadingIcon = { Icon(Icons.Filled.Email, contentDescription = null) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Spacer(Modifier.height(10.dp))
                            OutlinedTextField(
                                value = resetToken,
                                onValueChange = {
                                    resetToken = it
                                    viewModel.clearAuthError()
                                },
                                label = { Text("Reset Token / Code") },
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_reset_token_input")
                            )
                            Spacer(Modifier.height(10.dp))
                            OutlinedTextField(
                                value = newPassword,
                                onValueChange = {
                                    newPassword = it
                                    viewModel.clearAuthError()
                                },
                                label = { Text("New Password") },
                                leadingIcon = { Icon(Icons.Filled.Lock, contentDescription = null) },
                                trailingIcon = {
                                    IconButton(onClick = { newPasswordVisible = !newPasswordVisible }) {
                                        Icon(
                                            imageVector = if (newPasswordVisible) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                                            contentDescription = if (newPasswordVisible) "Hide password" else "Show password"
                                        )
                                    }
                                },
                                visualTransformation = if (newPasswordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_reset_password_input")
                            )
                            Spacer(Modifier.height(14.dp))
                            TikNpGradientButton(
                                text = if (authUiState.isSubmitting) "Updating Password…" else "Update Password",
                                enabled = !authUiState.isSubmitting && email.isNotBlank() && resetToken.isNotBlank() && newPassword.isNotBlank(),
                                onClick = {
                                    viewModel.confirmPasswordReset(email, resetToken, newPassword) {
                                        password = newPassword
                                        resetToken = ""
                                        newPassword = ""
                                        mode = AuthPanelMode.SIGN_IN
                                    }
                                },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_reset_submit_button")
                            )
                        }

                        AuthPanelMode.VERIFY_EMAIL -> {
                            Text(
                                text = "Enter the 6-digit verification code sent to your email address.",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textSecondary
                            )
                            Spacer(Modifier.height(12.dp))
                            OutlinedTextField(
                                value = email,
                                onValueChange = {
                                    email = it
                                    viewModel.clearAuthError()
                                },
                                label = { Text("Email") },
                                leadingIcon = { Icon(Icons.Filled.Email, contentDescription = null) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Spacer(Modifier.height(10.dp))
                            OutlinedTextField(
                                value = verificationCode,
                                onValueChange = {
                                    verificationCode = it
                                    viewModel.clearAuthError()
                                },
                                label = { Text("Verification Code") },
                                leadingIcon = { Icon(Icons.Filled.MarkEmailRead, contentDescription = null) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_verify_code_input")
                            )
                            Spacer(Modifier.height(14.dp))
                            TikNpGradientButton(
                                text = if (authUiState.isSubmitting) "Verifying Email…" else "Verify & Continue",
                                enabled = !authUiState.isSubmitting && email.isNotBlank() && verificationCode.isNotBlank(),
                                onClick = {
                                    viewModel.verifyEmailCode(email, verificationCode, onVerified = onAuthenticated)
                                },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_verify_submit_button")
                            )
                        }
                    }

                    Spacer(Modifier.height(14.dp))
                    Text(
                        text = stringResource(R.string.auth_terms_notice),
                        style = MaterialTheme.typography.bodySmall.copy(textDecoration = TextDecoration.Underline),
                        color = colors.textSecondary,
                        textAlign = TextAlign.Center,
                        modifier = Modifier
                            .clickable { showLegalDialog = true }
                            .padding(vertical = 4.dp)
                            .testTag("auth_terms_button")
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "Auth Gateway: ${uiState.backendConfig.apiBaseUrl()}/api/v1/auth",
                        fontFamily = JetBrainsMonoFontFamily,
                        fontSize = 10.sp,
                        color = NeonCyan,
                        textAlign = TextAlign.Center
                    )
                }
            }
        }
    }

    if (showLegalDialog) {
        AlertDialog(
            onDismissRequest = { showLegalDialog = false },
            title = { Text("Terms & Privacy Policy") },
            text = {
                Text(
                    "By signing in to TikNP, you agree to respect Nepal community guidelines, creator copyright, and anti-spam rules. Authentication tokens are stored locally with Android Keystore AES-256-GCM encryption and verified by the TikNP NestJS backend.",
                    style = MaterialTheme.typography.bodySmall
                )
            },
            confirmButton = {
                TextButton(onClick = { showLegalDialog = false }) {
                    Text("Close")
                }
            }
        )
    }
}

@Composable
private fun SocialProviderBadge(
    letter: String,
    bgColor: Color,
    fgColor: Color
) {
    Box(
        modifier = Modifier
            .size(24.dp)
            .clip(CircleShape)
            .background(bgColor),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = letter,
            color = fgColor,
            fontSize = 14.sp,
            fontWeight = FontWeight.ExtraBold
        )
    }
}

@Composable
private fun rememberFacebookLoginLauncher(
    onSuccessToken: (String) -> Unit,
    onCancelled: () -> Unit,
    onError: (String) -> Unit
): () -> Unit {
    val callbackManager = remember { CallbackManager.Factory.create() }
    val loginManager = remember { LoginManager.getInstance() }

    DisposableEffect(callbackManager, loginManager) {
        val callback = object : FacebookCallback<LoginResult> {
            override fun onSuccess(result: LoginResult) {
                val token = result.accessToken.token
                if (token.isBlank()) {
                    onError("Facebook sign-in returned an empty access token.")
                } else {
                    onSuccessToken(token)
                }
            }

            override fun onCancel() {
                onCancelled()
            }

            override fun onError(error: FacebookException) {
                onError(error.message ?: "Facebook Login failed.")
            }
        }
        loginManager.registerCallback(callbackManager, callback)
        onDispose {
            runCatching { loginManager.unregisterCallback(callbackManager) }
        }
    }

    val launcher = rememberLauncherForActivityResult(
        contract = loginManager.createLogInActivityResultContract(callbackManager)
    ) {
        // Result is dispatched automatically to registered FacebookCallback via callbackManager
    }

    return {
        launcher.launch(listOf("public_profile", "email"))
    }
}
