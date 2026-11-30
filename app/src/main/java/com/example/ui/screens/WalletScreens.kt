package com.example.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.AddCircle
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.data.model.GiftRarity
import com.example.data.model.PaymentProvider
import com.example.ui.components.TikNpGradientButton
import com.example.ui.components.TikNpResponsiveContainer
import com.example.ui.theme.CoinGold
import com.example.ui.theme.EsewaGreen
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.KhaltiPurple
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.RarityCommon
import com.example.ui.theme.RarityEpic
import com.example.ui.theme.RarityExclusive
import com.example.ui.theme.RarityLegendary
import com.example.ui.theme.RarityRare
import com.example.ui.theme.SuccessGreen
import com.example.ui.theme.WarningAmber
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel

@Composable
fun WalletScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenRecharge: () -> Unit,
    onOpenGifts: () -> Unit,
    onOpenEarnings: () -> Unit,
    onOpenAuth: () -> Unit = {}
) {
    val colors = LocalTikNpColors.current
    var txFilter by remember { mutableStateOf("All") }
    val isSignedIn = uiState.prefs.isLoggedIn && !uiState.prefs.isGuest

    LaunchedEffect(uiState.prefs.isLoggedIn, uiState.prefs.isGuest) {
        if (isSignedIn) {
            viewModel.syncWalletAndTransactions()
        }
    }

    val filteredTx = remember(uiState.transactions, txFilter) {
        when (txFilter) {
            "Coins in" -> uiState.transactions.filter { it.coinDelta > 0 }
            "Coins out" -> uiState.transactions.filter { it.coinDelta < 0 }
            else -> uiState.transactions
        }
    }

    TikNpResponsiveContainer(maxWidth = 760.dp) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding(),
            contentPadding = PaddingValues(bottom = 28.dp)
        ) {
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = onBack, modifier = Modifier.testTag("wallet_back")) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                    }
                    Text(stringResource(R.string.wallet_title), style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
                }
                if (isSignedIn) {
                    IconButton(
                        onClick = { viewModel.syncWalletAndTransactions() },
                        modifier = Modifier.testTag("wallet_refresh_button")
                    ) {
                        Icon(Icons.Filled.Refresh, contentDescription = "Sync Wallet", tint = colors.textPrimary)
                    }
                } else {
                    TextButton(onClick = onOpenAuth, modifier = Modifier.testTag("wallet_signin_button")) {
                        Text("Sign In", color = colors.accent, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Everest Wallet Hero Card
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .clip(RoundedCornerShape(22.dp))
                    .border(
                        1.5.dp,
                        Brush.linearGradient(listOf(CoinGold.copy(alpha = 0.65f), NeonCyan.copy(alpha = 0.55f))),
                        RoundedCornerShape(22.dp)
                    )
            ) {
                Image(
                    painter = painterResource(id = R.drawable.img_wallet_orb),
                    contentDescription = "TikNP Everest Coin Wallet",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.matchParentSize()
                )
                Box(
                    modifier = Modifier
                        .matchParentSize()
                        .background(Brush.verticalGradient(listOf(Color.Black.copy(alpha = 0.52f), Color.Black.copy(alpha = 0.88f))))
                )
                Column(modifier = Modifier.padding(18.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = stringResource(R.string.wallet_balance_label),
                            color = Color.White.copy(alpha = 0.82f),
                            style = MaterialTheme.typography.labelLarge
                        )
                        IconButton(
                            onClick = { viewModel.toggleHideBalance() },
                            modifier = Modifier.testTag("wallet_toggle_hide")
                        ) {
                            Icon(
                                imageVector = if (uiState.prefs.hideBalance) Icons.Filled.Visibility else Icons.Filled.VisibilityOff,
                                contentDescription = "Toggle balance visibility",
                                tint = Color.White
                            )
                        }
                    }
                    Text(
                        text = if (uiState.prefs.hideBalance) "•••••• coins" else "${uiState.prefs.coinBalance} coins",
                        fontFamily = JetBrainsMonoFontFamily,
                        style = MaterialTheme.typography.displaySmall,
                        color = CoinGold
                    )
                    Text(
                        text = if (uiState.prefs.hideBalance) "NPR ••••" else "≈ NPR ${uiState.prefs.coinBalance}",
                        fontFamily = JetBrainsMonoFontFamily,
                        style = MaterialTheme.typography.bodySmall,
                        color = Color.White.copy(alpha = 0.76f)
                    )
                    Spacer(Modifier.height(14.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TikNpGradientButton(
                            text = stringResource(R.string.wallet_recharge),
                            icon = Icons.Filled.AddCircle,
                            onClick = onOpenRecharge,
                            modifier = Modifier
                                .weight(1f)
                                .testTag("wallet_recharge_button")
                        )
                        OutlinedButton(
                            onClick = onOpenGifts,
                            modifier = Modifier
                                .weight(1f)
                                .height(50.dp)
                                .testTag("wallet_gifts_button")
                        ) {
                            Icon(Icons.Filled.CardGiftcard, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Gifts", color = Color.White)
                        }
                    }
                }
            }
            Spacer(Modifier.height(14.dp))
        }

        // Summary Row
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                WalletStatTile("Purchased", "${uiState.prefs.totalPurchasedCoins}", Modifier.weight(1f))
                WalletStatTile("Spent", "${uiState.prefs.totalSpentCoins}", Modifier.weight(1f))
                WalletStatTile(
                    label = "Earned",
                    value = "${uiState.prefs.creatorEarnedCoins}",
                    modifier = Modifier
                        .weight(1f)
                        .clickable(onClick = onOpenEarnings)
                )
            }
            Spacer(Modifier.height(10.dp))
            Surface(
                color = colors.bgSecondary,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .border(1.dp, colors.border, RoundedCornerShape(14.dp))
                    .clickable(onClick = onOpenEarnings)
                    .testTag("wallet_earnings_link")
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.MonetizationOn, contentDescription = null, tint = WarningAmber)
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text("Creator Earnings & Payout Policy", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                            Text("View gift earnings & withdrawal status", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                        }
                    }
                    Text("View", style = MaterialTheme.typography.labelLarge, color = colors.accent)
                }
            }
            Spacer(Modifier.height(16.dp))
        }

        // Transaction Ledger Filters
        item {
            SectionHeader(title = "Transaction Ledger")
            Row(
                modifier = Modifier.padding(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("All", "Coins in", "Coins out").forEach { filter ->
                    FilterChip(
                        selected = txFilter == filter,
                        onClick = { txFilter = filter },
                        label = { Text(filter) }
                    )
                }
            }
            Spacer(Modifier.height(8.dp))
        }

        items(filteredTx, key = { it.id }) { tx ->
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = colors.bgSecondary,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 5.dp)
                    .border(1.dp, colors.border, RoundedCornerShape(14.dp))
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(tx.title, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                        Text(tx.subtitle, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                        Spacer(Modifier.height(2.dp))
                        Text("${tx.createdAtLabel} • ${tx.status}", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                    }
                    val deltaText = when {
                        tx.coinDelta > 0 -> "+${tx.coinDelta} 🪙"
                        tx.coinDelta < 0 -> "${tx.coinDelta} 🪙"
                        else -> "Policy"
                    }
                    val deltaColor = when {
                        tx.coinDelta > 0 -> SuccessGreen
                        tx.coinDelta < 0 -> NeonPink
                        else -> WarningAmber
                    }
                    Text(deltaText, style = MaterialTheme.typography.titleSmall, color = deltaColor)
                }
            }
        }
        }
    }
}

@Composable
fun WalletStatTile(label: String, value: String, modifier: Modifier = Modifier) {
    val colors = LocalTikNpColors.current
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = colors.bgSecondary,
        modifier = modifier.border(1.dp, colors.border, RoundedCornerShape(14.dp))
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Text(label, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
            Spacer(Modifier.height(4.dp))
            Text(value, fontFamily = JetBrainsMonoFontFamily, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
        }
    }
}

@Composable
fun CoinRechargeScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenAuth: () -> Unit = {}
) {
    val colors = LocalTikNpColors.current
    val context = LocalContext.current
    val paymentState by viewModel.paymentUiState.collectAsStateWithLifecycle()
    val isSignedIn = uiState.prefs.isLoggedIn && !uiState.prefs.isGuest
    var selectedPkg by remember(uiState.coinPackages) { mutableStateOf(uiState.coinPackages[1]) }
    var selectedProvider by remember { mutableStateOf(PaymentProvider.KHALTI) }
    var showConfirmDialog by remember { mutableStateOf(false) }

    fun launchCheckoutUrl(url: String) {
        runCatching {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
            context.startActivity(intent)
        }.onFailure {
            viewModel.showMessage("Open checkout in browser: $url")
        }
    }

    TikNpResponsiveContainer(maxWidth = 760.dp) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
        ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack, modifier = Modifier.testTag("recharge_back")) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
            }
            Text(stringResource(R.string.recharge_title), style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
        }

        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (!isSignedIn) {
                item {
                    Surface(
                        color = WarningAmber.copy(alpha = 0.14f),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, WarningAmber.copy(alpha = 0.55f), RoundedCornerShape(14.dp))
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(Icons.Filled.Lock, contentDescription = null, tint = WarningAmber)
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Account Required", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                                Text(
                                    "Sign in with a TikNP account before initiating Khalti or eSewa checkout.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textSecondary
                                )
                            }
                            TextButton(onClick = onOpenAuth, modifier = Modifier.testTag("recharge_signin_button")) {
                                Text("Sign In", color = colors.accent, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            paymentState.errorMessage?.let { err ->
                item {
                    Surface(
                        color = NeonPink.copy(alpha = 0.14f),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, NeonPink.copy(alpha = 0.55f), RoundedCornerShape(14.dp))
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(Icons.Filled.ErrorOutline, contentDescription = null, tint = NeonPink)
                            Text(err, style = MaterialTheme.typography.bodySmall, color = colors.textPrimary, modifier = Modifier.weight(1f))
                            TextButton(onClick = { viewModel.clearPaymentError() }) {
                                Text("Dismiss", color = NeonPink)
                            }
                        }
                    }
                }
            }

            paymentState.successMessage?.let { msg ->
                item {
                    Surface(
                        color = SuccessGreen.copy(alpha = 0.14f),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, SuccessGreen.copy(alpha = 0.55f), RoundedCornerShape(14.dp))
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(Icons.Filled.Verified, contentDescription = null, tint = SuccessGreen)
                            Text(msg, style = MaterialTheme.typography.bodySmall, color = colors.textPrimary, modifier = Modifier.weight(1f))
                            TextButton(onClick = { viewModel.clearPaymentSuccess() }) {
                                Text("OK", color = SuccessGreen)
                            }
                        }
                    }
                }
            }

            val pendingTxId = paymentState.pendingTransactionId
            val pendingProvider = paymentState.pendingProvider
            val pendingPkg = paymentState.pendingPackage
            if (!pendingTxId.isNullOrBlank() && pendingProvider != null && pendingPkg != null) {
                item {
                    Surface(
                        color = colors.bgSecondary,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.5.dp, NeonCyan.copy(alpha = 0.65f), RoundedCornerShape(16.dp))
                            .testTag("pending_payment_card")
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(
                                "Pending ${pendingProvider.displayName} Verification",
                                style = MaterialTheme.typography.titleSmall,
                                color = colors.textPrimary
                            )
                            Text(
                                "Transaction $pendingTxId • ${pendingPkg.coins + pendingPkg.bonusCoins} coins (NPR ${pendingPkg.priceNpr})",
                                fontFamily = JetBrainsMonoFontFamily,
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textSecondary
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = { viewModel.verifyPendingPayment(onVerified = onBack) },
                                    enabled = !paymentState.isVerifying,
                                    colors = ButtonDefaults.buttonColors(containerColor = SuccessGreen),
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("verify_payment_button")
                                ) {
                                    if (paymentState.isVerifying) {
                                        CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp, color = Color.White)
                                        Spacer(Modifier.width(6.dp))
                                    }
                                    Text(if (paymentState.isVerifying) "Verifying…" else "Verify Payment", color = Color.White)
                                }
                                paymentState.pendingPaymentUrl?.let { url ->
                                    OutlinedButton(onClick = { launchCheckoutUrl(url) }) {
                                        Text("Open Checkout")
                                    }
                                }
                                TextButton(onClick = { viewModel.cancelPendingPayment() }) {
                                    Text("Cancel", color = colors.textSecondary)
                                }
                            }
                        }
                    }
                }
            }

            item {
                Text("Select NPR Coin Package", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
            }

            items(uiState.coinPackages, key = { it.id }) { pkg ->
                val isSelected = selectedPkg.id == pkg.id
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = if (isSelected) colors.accent.copy(alpha = 0.14f) else colors.bgSecondary,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(
                            width = if (isSelected) 1.5.dp else 1.dp,
                            color = if (isSelected) colors.accent else colors.border,
                            shape = RoundedCornerShape(16.dp)
                        )
                        .clickable { selectedPkg = pkg }
                        .testTag("coin_package_${pkg.id}")
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("${pkg.coins} Coins", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                                pkg.badge?.let { badge ->
                                    Surface(color = CoinGold.copy(alpha = 0.2f), shape = RoundedCornerShape(8.dp)) {
                                        Text(
                                            text = badge,
                                            color = CoinGold,
                                            style = MaterialTheme.typography.labelSmall,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                                        )
                                    }
                                }
                            }
                            if (pkg.bonusCoins > 0) {
                                Text("+${pkg.bonusCoins} bonus coins included", style = MaterialTheme.typography.bodySmall, color = SuccessGreen)
                            }
                        }
                        Text(
                            text = "NPR ${pkg.priceNpr}",
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                            color = colors.accent
                        )
                    }
                }
            }

            item {
                Spacer(Modifier.height(6.dp))
                Text("Payment Method (Nepal)", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    PaymentProvider.entries.forEach { provider ->
                        val isSelected = selectedProvider == provider
                        val brandColor = if (provider == PaymentProvider.KHALTI) KhaltiPurple else EsewaGreen
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = if (isSelected) brandColor.copy(alpha = 0.18f) else colors.bgSecondary,
                            modifier = Modifier
                                .weight(1f)
                                .border(
                                    width = if (isSelected) 2.dp else 1.dp,
                                    color = if (isSelected) brandColor else colors.border,
                                    shape = RoundedCornerShape(16.dp)
                                )
                                .clickable { selectedProvider = provider }
                                .testTag("provider_${provider.name.lowercase()}")
                        ) {
                            Column(
                                modifier = Modifier.padding(16.dp),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                Icon(Icons.Filled.AccountBalanceWallet, contentDescription = null, tint = brandColor)
                                Spacer(Modifier.height(6.dp))
                                Text(provider.displayName, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                                Text("Server-Verified", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                            }
                        }
                    }
                }
            }

            item {
                Surface(
                    color = colors.bgSecondary,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, colors.border, RoundedCornerShape(14.dp))
                ) {
                    Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.Top) {
                        Icon(Icons.Filled.Info, contentDescription = null, tint = colors.textSecondary, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = stringResource(R.string.recharge_fee_note),
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textSecondary
                        )
                    }
                }
            }
        }

        Button(
            onClick = {
                if (!isSignedIn) onOpenAuth() else showConfirmDialog = true
            },
            enabled = !paymentState.isInitiating && !paymentState.isVerifying,
            colors = ButtonDefaults.buttonColors(
                containerColor = if (selectedProvider == PaymentProvider.KHALTI) KhaltiPurple else EsewaGreen
            ),
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
                .height(52.dp)
                .testTag("recharge_checkout_button")
        ) {
            if (paymentState.isInitiating) {
                CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = Color.White)
                Spacer(Modifier.width(8.dp))
                Text("Initiating ${selectedProvider.displayName}…", fontWeight = FontWeight.Bold)
            } else {
                Text(
                    text = if (isSignedIn) {
                        "Pay NPR ${selectedPkg.priceNpr} via ${selectedProvider.displayName}"
                    } else {
                        "Sign In to Recharge Coins"
                    },
                    fontWeight = FontWeight.Bold
                )
            }
        }
        }
    }

    if (showConfirmDialog) {
        AlertDialog(
            onDismissRequest = { showConfirmDialog = false },
            title = { Text("Confirm ${selectedProvider.displayName} Checkout") },
            text = {
                Text(
                    "Purchasing ${selectedPkg.coins + selectedPkg.bonusCoins} coins for NPR ${selectedPkg.priceNpr}.\n\n" +
                        "NestJS (${uiState.backendConfig.apiBaseUrl()}) will create a ${selectedProvider.displayName} checkout session and credit coins only after gateway verification succeeds."
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        showConfirmDialog = false
                        viewModel.initiateCoinRecharge(selectedPkg, selectedProvider) { url ->
                            launchCheckoutUrl(url)
                        }
                    },
                    modifier = Modifier.testTag("confirm_recharge_dialog")
                ) {
                    Text("Proceed to ${selectedProvider.displayName}")
                }
            },
            dismissButton = {
                TextButton(onClick = { showConfirmDialog = false }) { Text("Cancel") }
            }
        )
    }
}

@Composable
fun GiftCatalogScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit,
    onOpenRecharge: () -> Unit
) {
    val colors = LocalTikNpColors.current
    var tabIndex by remember { mutableIntStateOf(0) }
    var selectedRarity by remember { mutableStateOf<GiftRarity?>(null) }

    LaunchedEffect(uiState.prefs.isLoggedIn, uiState.prefs.isGuest) {
        viewModel.syncEarningsAndGiftHistory()
    }

    val filteredGifts = remember(uiState.giftCatalog, selectedRarity) {
        if (selectedRarity == null) uiState.giftCatalog
        else uiState.giftCatalog.filter { it.rarity == selectedRarity }
    }

    TikNpResponsiveContainer(maxWidth = 840.dp) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
        ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("gifts_back")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                }
                Text("Gift Catalog", style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(
                    onClick = { viewModel.syncEarningsAndGiftHistory() },
                    modifier = Modifier.testTag("gifts_refresh")
                ) {
                    Icon(Icons.Filled.Refresh, contentDescription = "Refresh gifts", tint = colors.textPrimary)
                }
                TextButton(onClick = onOpenRecharge) {
                    Text("${uiState.prefs.coinBalance} 🪙 +", color = CoinGold, fontWeight = FontWeight.Bold)
                }
            }
        }

        TabRow(selectedTabIndex = tabIndex, containerColor = colors.bgPrimary) {
            Tab(selected = tabIndex == 0, onClick = { tabIndex = 0 }, text = { Text("Catalog") })
            Tab(selected = tabIndex == 1, onClick = { tabIndex = 1 }, text = { Text("History (${uiState.giftHistory.size})") })
        }

        if (tabIndex == 0) {
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                item {
                    FilterChip(selected = selectedRarity == null, onClick = { selectedRarity = null }, label = { Text("All") })
                }
                items(GiftRarity.entries) { rarity ->
                    FilterChip(
                        selected = selectedRarity == rarity,
                        onClick = { selectedRarity = rarity },
                        label = { Text(rarity.label) }
                    )
                }
            }
            LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(filteredGifts, key = { it.id }) { gift ->
                    val rarityColor = when (gift.rarity) {
                        GiftRarity.COMMON -> RarityCommon
                        GiftRarity.RARE -> RarityRare
                        GiftRarity.EPIC -> RarityEpic
                        GiftRarity.LEGENDARY -> RarityLegendary
                        GiftRarity.EXCLUSIVE -> RarityExclusive
                    }
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = colors.bgSecondary,
                        modifier = Modifier.border(1.dp, rarityColor.copy(alpha = 0.45f), RoundedCornerShape(16.dp))
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(gift.emoji, fontSize = 32.sp)
                                Surface(color = rarityColor.copy(alpha = 0.18f), shape = RoundedCornerShape(8.dp)) {
                                    Text(
                                        text = gift.rarity.label,
                                        color = rarityColor,
                                        style = MaterialTheme.typography.labelSmall,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                    )
                                }
                            }
                            Spacer(Modifier.height(8.dp))
                            Text(gift.name, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                            Text(gift.description, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            Spacer(Modifier.height(8.dp))
                            Text("${gift.coinCost} coins", style = MaterialTheme.typography.labelLarge, color = CoinGold)
                        }
                    }
                }
            }
        } else {
            LazyColumn(
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(uiState.giftHistory, key = { it.id }) { rec ->
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = colors.bgSecondary,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, colors.border, RoundedCornerShape(14.dp))
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(rec.giftEmoji, fontSize = 26.sp)
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(rec.giftName, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                                Text(
                                    text = if (rec.direction == "sent") "Sent to @${rec.peerUsername}" else "Received from @${rec.peerUsername}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textSecondary
                                )
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text("${rec.coinCost} 🪙", style = MaterialTheme.typography.labelLarge, color = CoinGold)
                                Text(rec.createdAtLabel, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                            }
                        }
                    }
                }
            }
        }
        }
    }
}

@Composable
fun EarningsScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit
) {
    val colors = LocalTikNpColors.current
    val earningsState by viewModel.earningsUiState.collectAsStateWithLifecycle()

    LaunchedEffect(uiState.prefs.isLoggedIn, uiState.prefs.isGuest) {
        viewModel.syncEarningsAndGiftHistory()
    }

    val earnedCoins = earningsState.earnedCoins ?: uiState.prefs.creatorEarnedCoins
    val estimatedNpr = earningsState.estimatedNpr ?: (earnedCoins * 0.5).toInt()
    val rails = earningsState.supportedRails.ifEmpty {
        listOf("Khalti Merchant Settlement (Nepal)", "eSewa Creator Payouts (Nepal)")
    }

    val thresholdProgress = (earnedCoins.toFloat() / earningsState.minimumCoinsThreshold.coerceAtLeast(1).toFloat()).coerceIn(0f, 1f)

    TikNpResponsiveContainer(maxWidth = 760.dp) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("earnings_back")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                }
                Text(stringResource(R.string.earnings_title), style = MaterialTheme.typography.titleLarge, color = colors.textPrimary)
            }
            IconButton(
                onClick = { viewModel.syncEarningsAndGiftHistory() },
                modifier = Modifier.testTag("earnings_refresh")
            ) {
                Icon(Icons.Filled.Refresh, contentDescription = "Refresh earnings", tint = colors.textPrimary)
            }
        }

        Surface(
            color = WarningAmber.copy(alpha = 0.14f),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, WarningAmber.copy(alpha = 0.5f), RoundedCornerShape(16.dp))
        ) {
            Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.Top) {
                Icon(Icons.Filled.Info, contentDescription = null, tint = WarningAmber)
                Spacer(Modifier.width(10.dp))
                Column {
                    Text(
                        text = earningsState.payoutStatus.ifBlank { "Payout Policy Pending" },
                        style = MaterialTheme.typography.titleSmall,
                        color = colors.textPrimary
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = earningsState.policyNotice.ifBlank { stringResource(R.string.earnings_policy_notice) },
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textSecondary
                    )
                }
            }
        }

        Surface(
            color = colors.bgSecondary,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, colors.border, RoundedCornerShape(18.dp))
        ) {
            Column(modifier = Modifier.padding(18.dp)) {
                Text(
                    text = if (earningsState.isServerSynced) "Accumulated Creator Gifts (Synced)" else "Accumulated Creator Gifts",
                    style = MaterialTheme.typography.labelLarge,
                    color = colors.textSecondary
                )
                Spacer(Modifier.height(6.dp))
                Text("$earnedCoins coins", style = MaterialTheme.typography.displaySmall, color = CoinGold)
                Text("Estimated Gross Share: NPR $estimatedNpr", style = MaterialTheme.typography.bodyMedium, color = colors.textPrimary)
                if (earningsState.isServerSynced && (earningsState.availableNpr > 0 || earningsState.pendingNpr > 0)) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "Available: NPR ${earningsState.availableNpr} • Pending: NPR ${earningsState.pendingNpr}",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textSecondary
                    )
                }
                Spacer(Modifier.height(12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = "Threshold Progress",
                        style = MaterialTheme.typography.labelSmall,
                        color = colors.textSecondary
                    )
                    Text(
                        text = "${(thresholdProgress * 100).toInt()}% of ${earningsState.minimumCoinsThreshold} coins",
                        fontFamily = JetBrainsMonoFontFamily,
                        style = MaterialTheme.typography.labelSmall,
                        color = NeonCyan
                    )
                }
                Spacer(Modifier.height(6.dp))
                LinearProgressIndicator(
                    progress = { thresholdProgress },
                    color = CoinGold,
                    trackColor = colors.bgTertiary,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(8.dp)
                        .clip(RoundedCornerShape(4.dp))
                )
            }
        }

        Surface(
            color = colors.bgSecondary,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, colors.border, RoundedCornerShape(18.dp))
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Supported Payout Rails (When Enabled)", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                rails.forEach { rail ->
                    Text("• $rail", style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                }
                Text(
                    text = "• Minimum threshold: ${earningsState.minimumCoinsThreshold} coins",
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.textSecondary
                )
            }
        }
        }
    }
}
