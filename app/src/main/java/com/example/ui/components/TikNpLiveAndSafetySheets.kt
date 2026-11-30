package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.HelpOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.CreatorProfile
import com.example.data.model.SupporterEntry
import com.example.ui.theme.CoinGold
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SupportersBottomSheet(
    supporters: List<SupporterEntry>,
    onDismiss: () -> Unit
) {
    val colors = LocalTikNpColors.current
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = colors.bgSecondary,
        contentColor = colors.textPrimary
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = CoinGold)
                    Spacer(Modifier.width(8.dp))
                    Text("Top Supporters", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                }
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Filled.Close, contentDescription = "Close", tint = colors.textSecondary)
                }
            }
            HorizontalDivider(color = colors.border)
            Spacer(Modifier.height(10.dp))

            if (supporters.isEmpty()) {
                Text(
                    text = "No gifts sent yet in this room. Be the first supporter!",
                    style = MaterialTheme.typography.bodyMedium,
                    color = colors.textSecondary,
                    modifier = Modifier.padding(vertical = 24.dp)
                )
            } else {
                LazyColumn(
                    modifier = Modifier.heightIn(max = 320.dp),
                    contentPadding = PaddingValues(bottom = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    itemsIndexed(supporters) { index, entry ->
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = colors.bgTertiary,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(28.dp)
                                        .clip(CircleShape)
                                        .background(if (index == 0) CoinGold else colors.bgSecondary),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        text = "${index + 1}",
                                        color = if (index == 0) Color.Black else colors.textPrimary,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 12.sp
                                    )
                                }
                                Spacer(Modifier.width(10.dp))
                                CreatorAvatar(displayName = entry.displayName, size = 36.dp)
                                Spacer(Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(entry.displayName, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                                    Text("@${entry.username}", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                                }
                                Text(
                                    text = "${entry.topGiftEmoji} ${entry.coinsContributed} 🪙",
                                    style = MaterialTheme.typography.labelLarge,
                                    color = CoinGold
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ReportBottomSheet(
    targetLabel: String,
    onSubmitReport: (String) -> Unit,
    onDismiss: () -> Unit
) {
    val colors = LocalTikNpColors.current
    val reasons = listOf(
        "Spam or misleading content",
        "Harassment or hate speech",
        "Unsafe or dangerous acts",
        "Copyright / audio infringement",
        "Inappropriate or explicit material"
    )
    var selectedReason by remember { mutableStateOf(reasons.first()) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = colors.bgSecondary,
        contentColor = colors.textPrimary
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 8.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.Flag, contentDescription = null, tint = NeonPink)
                Spacer(Modifier.width(8.dp))
                Text("Report $targetLabel", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
            }
            Spacer(Modifier.height(10.dp))
            reasons.forEach { reason ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .clickable { selectedReason = reason }
                        .padding(vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    RadioButton(
                        selected = selectedReason == reason,
                        onClick = { selectedReason = reason }
                    )
                    Spacer(Modifier.width(6.dp))
                    Text(reason, style = MaterialTheme.typography.bodyMedium, color = colors.textPrimary)
                }
            }
            Spacer(Modifier.height(12.dp))
            Button(
                onClick = {
                    onSubmitReport(selectedReason)
                    onDismiss()
                },
                colors = ButtonDefaults.buttonColors(containerColor = NeonPink),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("submit_report_button")
            ) {
                Text("Submit Report", fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(10.dp))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ConnectionsBottomSheet(
    title: String,
    creators: List<CreatorProfile>,
    onToggleFollow: (String) -> Unit,
    onOpenProfile: (String) -> Unit,
    onOpenChat: (CreatorProfile) -> Unit,
    onDismiss: () -> Unit
) {
    val colors = LocalTikNpColors.current
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = colors.bgSecondary,
        contentColor = colors.textPrimary
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(title, style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Filled.Close, contentDescription = "Close", tint = colors.textSecondary)
                }
            }
            HorizontalDivider(color = colors.border)
            Spacer(Modifier.height(10.dp))

            if (creators.isEmpty()) {
                Text(
                    text = "No creators in this list yet. Explore Discover to connect with Nepal creators!",
                    style = MaterialTheme.typography.bodyMedium,
                    color = colors.textSecondary,
                    modifier = Modifier.padding(vertical = 24.dp)
                )
            } else {
                LazyColumn(
                    modifier = Modifier.heightIn(max = 360.dp),
                    contentPadding = PaddingValues(bottom = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    itemsIndexed(creators, key = { _, c -> c.id }) { _, creator ->
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = colors.bgTertiary,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    onDismiss()
                                    onOpenProfile(creator.id)
                                }
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                CreatorAvatar(
                                    displayName = creator.displayName,
                                    size = 42.dp,
                                    isLive = creator.isLiveNow
                                )
                                Spacer(Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Text(
                                            text = creator.displayName,
                                            style = MaterialTheme.typography.titleSmall,
                                            color = colors.textPrimary
                                        )
                                        if (creator.verified) {
                                            Spacer(Modifier.width(4.dp))
                                            VerifiedBadge()
                                        }
                                    }
                                    Text(
                                        text = "@${creator.username} • ${creator.location}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = colors.textSecondary
                                    )
                                }
                                OutlinedButton(
                                    onClick = {
                                        onDismiss()
                                        onOpenChat(creator)
                                    },
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                    modifier = Modifier.height(36.dp)
                                ) {
                                    Text("Chat", fontSize = 12.sp)
                                }
                                Spacer(Modifier.width(6.dp))
                                Button(
                                    onClick = { onToggleFollow(creator.id) },
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = if (creator.isFollowing) colors.bgSecondary else NeonPink
                                    ),
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                    modifier = Modifier.height(36.dp)
                                ) {
                                    Text(
                                        text = if (creator.isFollowing) "Following" else "Follow",
                                        color = if (creator.isFollowing) colors.textPrimary else Color.White,
                                        fontSize = 12.sp
                                    )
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
fun HelpGuidelinesDialog(onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        icon = { Icon(Icons.Filled.HelpOutline, contentDescription = null, tint = NeonCyan) },
        title = { Text("Help & Community Guidelines") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "TikNP Creator Standards",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    "• Celebrate authentic Nepali culture, travel, comedy, music, and daily life respectfully.\n" +
                        "• Do not post harassment, hate speech, dangerous stunts, or unauthorized copyrighted streams.\n" +
                        "• Use the Flag button on any video or LIVE room to report violations for review.",
                    style = MaterialTheme.typography.bodySmall
                )
                Text(
                    "Coins & Creator Payout Policy",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    "• Wallet top-ups support Khalti & eSewa (NPR).\n" +
                        "• Creators retain 90% of LIVE & video gift coins (10% platform service fee).",
                    style = MaterialTheme.typography.bodySmall
                )
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) {
                Text("Got It")
            }
        }
    )
}
