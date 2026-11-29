package com.example.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.Publish
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.VideoLibrary
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.model.genreCoverRes
import com.example.ui.components.TikNpVideoPlayer
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel

@Composable
fun CreateScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onPublished: () -> Unit,
    onSavedDraft: () -> Unit
) {
    val colors = LocalTikNpColors.current
    var pickedUri by remember { mutableStateOf<Uri?>(null) }
    var useSampleVideo by remember { mutableStateOf(true) }
    var caption by remember { mutableStateOf("") }
    var hashtags by remember { mutableStateOf("#TikNP #Nepal #Kathmandu") }
    var selectedSound by remember(uiState.musicTracks) { mutableStateOf(uiState.musicTracks.first()) }
    var selectedGenre by remember { mutableStateOf("lifestyle") }
    var selectedVisibility by remember { mutableStateOf("Public") }
    var selectedFilter by remember { mutableStateOf("Original") }

    val videoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            pickedUri = uri
            useSampleVideo = false
        }
    }

    val genres = listOf("lifestyle", "travel", "music", "food", "comedy", "fashion", "gaming", "technology", "sports")
    val filterPresets = listOf("Original", "Himalayan Crisp", "Kathmandu Neon", "Warm Chiya", "Monochrome")
    val visibilityOptions = listOf("Public", "Friends", "Private")

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.bgPrimary)
            .statusBarsPadding(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text(
                text = stringResource(R.string.create_title),
                style = MaterialTheme.typography.headlineMedium,
                color = colors.textPrimary
            )
            Text(
                text = "Pick a clip, attach trending Nepali audio, and publish to For You.",
                style = MaterialTheme.typography.bodySmall,
                color = colors.textSecondary
            )
        }

        // Video Preview Card
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(230.dp)
                    .clip(RoundedCornerShape(20.dp))
                    .border(1.dp, colors.border, RoundedCornerShape(20.dp))
            ) {
                TikNpVideoPlayer(
                    videoUri = pickedUri?.toString(),
                    fallbackCoverRes = genreCoverRes(selectedGenre),
                    isActive = true,
                    isMuted = true,
                    isPausedByUser = false,
                    modifier = Modifier.fillMaxSize()
                )
                Surface(
                    color = Color.Black.copy(alpha = 0.62f),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .padding(10.dp)
                ) {
                    Text(
                        text = if (pickedUri != null) "Selected Video • $selectedFilter" else "Sample Clip • $selectedFilter",
                        color = Color.White,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                    )
                }
            }
        }

        // Photo Picker + Sample Buttons (Zero-permission PickVisualMedia)
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Button(
                    onClick = {
                        videoPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.VideoOnly))
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = colors.accent),
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .testTag("create_pick_video_button")
                ) {
                    Icon(Icons.Filled.VideoLibrary, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Pick Video", fontWeight = FontWeight.SemiBold)
                }
                OutlinedButton(
                    onClick = {
                        pickedUri = null
                        useSampleVideo = true
                    },
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .testTag("create_use_sample_button")
                ) {
                    Text(stringResource(R.string.create_use_sample))
                }
            }
        }

        // Filter Presets
        item {
            Text("Visual Preset", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
            Spacer(Modifier.height(6.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(filterPresets) { preset ->
                    FilterChip(
                        selected = selectedFilter == preset,
                        onClick = { selectedFilter = preset },
                        label = { Text(preset) }
                    )
                }
            }
        }

        // Sound Presets
        item {
            Text("Soundtrack", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
            Spacer(Modifier.height(6.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(uiState.musicTracks, key = { it.id }) { track ->
                    val selected = selectedSound.id == track.id
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = if (selected) colors.accent.copy(alpha = 0.16f) else colors.bgSecondary,
                        modifier = Modifier
                            .border(
                                width = if (selected) 1.5.dp else 1.dp,
                                color = if (selected) colors.accent else colors.border,
                                shape = RoundedCornerShape(12.dp)
                            )
                            .clickable { selectedSound = track }
                            .testTag("create_sound_${track.id}")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Filled.MusicNote, contentDescription = null, tint = if (selected) colors.accent else NeonCyan, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Column {
                                Text(track.title, style = MaterialTheme.typography.labelMedium, color = colors.textPrimary)
                                Text(track.artist, style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                            }
                            if (selected) {
                                Spacer(Modifier.width(6.dp))
                                Icon(Icons.Filled.CheckCircle, contentDescription = null, tint = colors.accent, modifier = Modifier.size(16.dp))
                            }
                        }
                    }
                }
            }
        }

        // Caption, Hashtags, Category, Visibility
        item {
            OutlinedTextField(
                value = caption,
                onValueChange = { caption = it },
                label = { Text("Caption") },
                placeholder = { Text(stringResource(R.string.create_caption_hint)) },
                minLines = 2,
                maxLines = 4,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("create_caption_input")
            )
            Spacer(Modifier.height(10.dp))
            OutlinedTextField(
                value = hashtags,
                onValueChange = { hashtags = it },
                label = { Text("Hashtags") },
                singleLine = true,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("create_hashtags_input")
            )
        }

        item {
            Text("Category", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
            Spacer(Modifier.height(6.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(genres) { genre ->
                    FilterChip(
                        selected = selectedGenre == genre,
                        onClick = { selectedGenre = genre },
                        label = { Text(genre.replaceFirstChar { it.uppercase() }) }
                    )
                }
            }
        }

        item {
            Text("Visibility", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
            Spacer(Modifier.height(6.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                visibilityOptions.forEach { vis ->
                    FilterChip(
                        selected = selectedVisibility == vis,
                        onClick = { selectedVisibility = vis },
                        label = { Text(vis) }
                    )
                }
            }
        }

        // Draft / Publish Buttons
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 6.dp, bottom = 18.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedButton(
                    onClick = {
                        viewModel.createOrSavePost(
                            caption = caption,
                            hashtagsRaw = hashtags,
                            sound = selectedSound,
                            genreKey = selectedGenre,
                            videoUri = if (useSampleVideo) null else pickedUri?.toString(),
                            isDraft = true,
                            visibility = "Private",
                            onComplete = onSavedDraft
                        )
                    },
                    modifier = Modifier
                        .weight(1f)
                        .height(50.dp)
                        .testTag("create_save_draft_button")
                ) {
                    Icon(Icons.Filled.Save, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(stringResource(R.string.create_save_draft))
                }
                Button(
                    onClick = {
                        viewModel.createOrSavePost(
                            caption = caption,
                            hashtagsRaw = hashtags,
                            sound = selectedSound,
                            genreKey = selectedGenre,
                            videoUri = if (useSampleVideo) null else pickedUri?.toString(),
                            isDraft = false,
                            visibility = selectedVisibility,
                            onComplete = onPublished
                        )
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = NeonPink),
                    modifier = Modifier
                        .weight(1f)
                        .height(50.dp)
                        .testTag("create_publish_button")
                ) {
                    Icon(Icons.Filled.Publish, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(stringResource(R.string.create_publish), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
