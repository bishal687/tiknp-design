package com.example.ui.screens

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
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.GroupAdd
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MicOff
import androidx.compose.material.icons.filled.PersonRemove
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.CreatorProfile
import com.example.data.model.LiveStageParticipant
import com.example.data.remote.MediaMtxWebRtcEngine
import com.example.ui.components.CreatorAvatar
import com.example.ui.components.TikNpParticipantWebRtcSurface
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.SuccessGreen
import com.example.ui.viewmodel.PendingStageInvite

@Composable
fun MultiGuestStageStrip(
    participants: List<LiveStageParticipant>,
    trackVersions: Map<String, Int>,
    webRtcEngine: MediaMtxWebRtcEngine,
    isHostMode: Boolean,
    onRemoveGuest: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    if (participants.size <= 1) return

    LazyRow(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(horizontal = 2.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        items(participants.take(MediaMtxWebRtcEngine.MAX_STAGE_PARTICIPANTS), key = { it.userId }) { guest ->
            val isHostSeat = guest.role.equals("HOST", ignoreCase = true)
            val trackVersion = trackVersions[guest.userId] ?: 0
            Box(
                modifier = Modifier
                    .width(94.dp)
                    .height(126.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color.Black.copy(alpha = 0.72f))
                    .border(
                        width = 1.2.dp,
                        color = if (isHostSeat) NeonPink.copy(alpha = 0.75f) else NeonCyan.copy(alpha = 0.65f),
                        shape = RoundedCornerShape(14.dp)
                    )
                    .testTag("live_stage_tile_${guest.userId}")
            ) {
                if (!isHostSeat && trackVersion > 0 && !guest.cameraOff) {
                    TikNpParticipantWebRtcSurface(
                        engine = webRtcEngine,
                        participantId = guest.userId,
                        trackVersion = trackVersion,
                        mirror = guest.isLocal,
                        modifier = Modifier.fillMaxSize()
                    )
                } else {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CreatorAvatar(
                            displayName = guest.displayName,
                            size = 44.dp,
                            isLive = true
                        )
                    }
                }

                // Seat index + mute badge
                Row(
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .padding(5.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Surface(
                        color = Color.Black.copy(alpha = 0.68f),
                        shape = RoundedCornerShape(6.dp)
                    ) {
                        Text(
                            text = if (isHostSeat) "HOST" else "#${guest.seatIndex + 1}",
                            fontFamily = JetBrainsMonoFontFamily,
                            fontSize = 9.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (isHostSeat) NeonPink else NeonCyan,
                            modifier = Modifier.padding(horizontal = 5.dp, vertical = 2.dp)
                        )
                    }
                    if (guest.micMuted) {
                        Icon(
                            imageVector = Icons.Filled.MicOff,
                            contentDescription = "Muted",
                            tint = NeonPink,
                            modifier = Modifier
                                .size(14.dp)
                                .clip(CircleShape)
                                .background(Color.Black.copy(alpha = 0.7f))
                                .padding(2.dp)
                        )
                    }
                }

                if (isHostMode && !isHostSeat) {
                    IconButton(
                        onClick = { onRemoveGuest(guest.userId) },
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .size(28.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Close,
                            contentDescription = "Remove guest",
                            tint = Color.White,
                            modifier = Modifier.size(14.dp)
                        )
                    }
                }

                Surface(
                    color = Color.Black.copy(alpha = 0.68f),
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                ) {
                    Text(
                        text = "@${guest.username}",
                        color = Color.White,
                        fontSize = 10.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 3.dp)
                    )
                }
            }
        }
    }
}

@Composable
fun StageInviteBanner(
    invite: PendingStageInvite,
    onAccept: () -> Unit,
    onDecline: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        color = Color(0xFF171A24).copy(alpha = 0.94f),
        shape = RoundedCornerShape(16.dp),
        modifier = modifier
            .fillMaxWidth()
            .border(1.2.dp, NeonCyan.copy(alpha = 0.65f), RoundedCornerShape(16.dp))
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Stage Invite • Seat ${invite.seatIndex + 1}/16",
                    color = NeonCyan,
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp
                )
                Text(
                    text = "@${invite.hostUsername} invited you to co-stream live",
                    color = Color.White,
                    fontSize = 12.sp
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                TextButton(onClick = onDecline) {
                    Text("Decline", color = Color.White.copy(alpha = 0.7f))
                }
                Button(
                    onClick = onAccept,
                    colors = ButtonDefaults.buttonColors(containerColor = NeonPink),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    modifier = Modifier.testTag("live_accept_stage_invite")
                ) {
                    Text("Join Stage", fontSize = 12.sp)
                }
            }
        }
    }
}

@Composable
fun StageRosterDialog(
    participants: List<LiveStageParticipant>,
    maxParticipants: Int,
    invitableCreators: List<CreatorProfile>,
    isHostMode: Boolean,
    isOnStageAsGuest: Boolean,
    onInviteCreator: (String) -> Unit,
    onRemoveGuest: (String) -> Unit,
    onLeaveStage: () -> Unit,
    onDismiss: () -> Unit
) {
    val colors = LocalTikNpColors.current
    val onStageIds = participants.map { it.userId }.toSet()

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Multi-Guest Stage (${participants.size}/$maxParticipants)")
                if (isOnStageAsGuest) {
                    TextButton(onClick = {
                        onLeaveStage()
                        onDismiss()
                    }) {
                        Text("Leave Stage", color = NeonPink)
                    }
                }
            }
        },
        text = {
            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 360.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (participants.isEmpty()) {
                    item {
                        Text(
                            text = "Host is solo on stage. Up to $maxParticipants participants supported via MediaMTX WebRTC.",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textSecondary
                        )
                    }
                } else {
                    items(participants, key = { it.userId }) { guest ->
                        val isHostSeat = guest.role.equals("HOST", ignoreCase = true)
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                                CreatorAvatar(displayName = guest.displayName, size = 34.dp, isLive = true)
                                Spacer(Modifier.width(8.dp))
                                Column {
                                    Text(
                                        text = "${guest.displayName} (@${guest.username})",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = colors.textPrimary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = if (isHostSeat) "Host • Seat 1" else "Co-Host • Seat ${guest.seatIndex + 1}",
                                        fontFamily = JetBrainsMonoFontFamily,
                                        fontSize = 10.sp,
                                        color = if (isHostSeat) NeonPink else SuccessGreen
                                    )
                                }
                            }
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    imageVector = if (guest.micMuted) Icons.Filled.MicOff else Icons.Filled.Mic,
                                    contentDescription = null,
                                    tint = if (guest.micMuted) NeonPink else SuccessGreen,
                                    modifier = Modifier.size(16.dp)
                                )
                                if (isHostMode && !isHostSeat) {
                                    IconButton(onClick = { onRemoveGuest(guest.userId) }) {
                                        Icon(
                                            imageVector = Icons.Filled.PersonRemove,
                                            contentDescription = "Remove participant",
                                            tint = NeonPink,
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                if (isHostMode && participants.size < maxParticipants) {
                    item {
                        HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))
                        Text(
                            text = "Invite Creators (${maxParticipants - participants.size} seats open)",
                            style = MaterialTheme.typography.labelLarge,
                            color = NeonCyan
                        )
                    }
                    val candidates = invitableCreators.filterNot { it.id in onStageIds }.take(8)
                    items(candidates, key = { it.id }) { creator ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .clickable { onInviteCreator(creator.id) }
                                .padding(vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                                CreatorAvatar(displayName = creator.displayName, size = 32.dp)
                                Spacer(Modifier.width(8.dp))
                                Text(
                                    text = "@${creator.username}",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = colors.textPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Surface(
                                color = NeonCyan.copy(alpha = 0.16f),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.Filled.GroupAdd, contentDescription = null, tint = NeonCyan, modifier = Modifier.size(14.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Invite", color = NeonCyan, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("Done") }
        }
    )
}
