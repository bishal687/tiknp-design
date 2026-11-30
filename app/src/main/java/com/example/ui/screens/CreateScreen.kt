package com.example.ui.screens

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.video.FileOutputOptions
import androidx.camera.video.Recorder
import androidx.camera.video.Recording
import androidx.camera.video.VideoCapture
import androidx.camera.video.VideoRecordEvent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Cameraswitch
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.CloudUpload
import androidx.compose.material.icons.filled.FiberManualRecord
import androidx.compose.material.icons.filled.GridOn
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.Publish
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.TextFields
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material.icons.filled.VideoLibrary
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RangeSlider
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.data.model.genreCoverRes
import com.example.data.remote.ShortUploadStage
import com.example.ui.components.TikNpAuroraBackdrop
import com.example.ui.components.TikNpCameraPreview
import com.example.ui.components.TikNpGlassCard
import com.example.ui.components.TikNpGradientButton
import com.example.ui.components.TikNpVideoPlayer
import com.example.ui.theme.AuroraOrange
import com.example.ui.theme.ElectricViolet
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.SuccessGreen
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel
import kotlinx.coroutines.delay
import java.io.File

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CreateScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    initialSoundId: String? = null,
    onBack: () -> Unit = {},
    onOpenAuth: () -> Unit = {},
    onPublished: () -> Unit,
    onSavedDraft: () -> Unit
) {
    val context = LocalContext.current
    val colors = LocalTikNpColors.current
    val uploadProgress by viewModel.uploadProgress.collectAsStateWithLifecycle()

    var currentStep by remember { mutableIntStateOf(0) } // 0 = Capture, 1 = Edit & Sound, 2 = Details & Cover
    var showPublishConfirmation by remember { mutableStateOf(false) }
    var pickedUri by remember { mutableStateOf<Uri?>(null) }
    var useSampleVideo by remember { mutableStateOf(true) }
    var useFrontCamera by remember { mutableStateOf(true) }
    var maxDurationSec by remember { mutableIntStateOf(30) }
    var elapsedSec by remember { mutableIntStateOf(0) }
    var isRecording by remember { mutableStateOf(false) }

    // Camera pro tools
    var showGridOverlay by remember { mutableStateOf(true) }
    var countdownDelaySec by remember { mutableIntStateOf(0) } // 0, 3, 10
    var activeCountdown by remember { mutableIntStateOf(0) }

    var videoCaptureRef by remember { mutableStateOf<VideoCapture<Recorder>?>(null) }
    var activeRecording by remember { mutableStateOf<Recording?>(null) }

    // Edit & Sound state
    var selectedFilter by remember { mutableStateOf("Original") }
    var selectedSpeed by remember { mutableFloatStateOf(1f) }
    var trimRange by remember { mutableStateOf(0f..18f) }
    var textOverlay by remember { mutableStateOf("") }
    var audioMixBalance by remember { mutableFloatStateOf(0.75f) } // 0 = Original mic, 1 = Soundtrack
    var selectedSound by remember(uiState.musicTracks, initialSoundId) {
        val matched = initialSoundId?.let { target ->
            uiState.musicTracks.firstOrNull {
                it.id.equals(target, ignoreCase = true) || it.title.equals(target, ignoreCase = true)
            }
        }
        mutableStateOf(matched ?: uiState.musicTracks.first())
    }

    BackHandler(enabled = currentStep > 0 || showPublishConfirmation) {
        when {
            showPublishConfirmation -> showPublishConfirmation = false
            currentStep > 0 -> currentStep--
        }
    }

    // Details & Cover state
    var caption by remember { mutableStateOf("") }
    var hashtags by remember { mutableStateOf("#TikNP #Nepal #Kathmandu") }
    var selectedGenre by remember { mutableStateOf("lifestyle") }
    var selectedVisibility by remember { mutableStateOf("Public") }
    var selectedCoverStyle by remember { mutableIntStateOf(0) }
    var allowComments by remember { mutableStateOf(true) }
    var allowDuets by remember { mutableStateOf(true) }

    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
        )
    }
    var hasAudioPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        )
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { result ->
        hasCameraPermission = result[Manifest.permission.CAMERA] == true || hasCameraPermission
        hasAudioPermission = result[Manifest.permission.RECORD_AUDIO] == true || hasAudioPermission
    }

    val videoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            pickedUri = uri
            useSampleVideo = false
            currentStep = 1
        }
    }

    LaunchedEffect(isRecording, maxDurationSec) {
        if (isRecording) {
            elapsedSec = 0
            while (isRecording && elapsedSec < maxDurationSec) {
                delay(1000)
                elapsedSec++
            }
            if (isRecording) {
                activeRecording?.stop()
                isRecording = false
            }
        }
    }

    fun startActualRecording() {
        val capture = videoCaptureRef
        if (!hasCameraPermission || capture == null) {
            permissionLauncher.launch(arrayOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO))
            return
        }
        val outFile = File(context.filesDir, "tiknp_short_${System.currentTimeMillis()}.mp4")
        val outputOptions = FileOutputOptions.Builder(outFile).build()
        var pending = capture.output.prepareRecording(context, outputOptions)
        if (hasAudioPermission) {
            pending = pending.withAudioEnabled()
        }
        activeRecording = pending.start(ContextCompat.getMainExecutor(context)) { event ->
            when (event) {
                is VideoRecordEvent.Start -> isRecording = true
                is VideoRecordEvent.Finalize -> {
                    isRecording = false
                    activeRecording = null
                    if (!event.hasError()) {
                        pickedUri = event.outputResults.outputUri
                        useSampleVideo = false
                        currentStep = 1
                    } else {
                        viewModel.showMessage("Recorded preview unavailable on this device — using sample clip")
                        pickedUri = null
                        useSampleVideo = true
                        currentStep = 1
                    }
                }
            }
        }
    }

    LaunchedEffect(activeCountdown) {
        if (activeCountdown > 0) {
            delay(1000)
            if (activeCountdown == 1) {
                activeCountdown = 0
                startActualRecording()
            } else {
                activeCountdown--
            }
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            activeRecording?.stop()
            viewModel.resetUploadProgress()
        }
    }

    fun startOrStopRecording() {
        if (isRecording) {
            activeRecording?.stop()
            activeRecording = null
            isRecording = false
            return
        }
        if (activeCountdown > 0) {
            activeCountdown = 0
            return
        }
        if (!hasCameraPermission || videoCaptureRef == null) {
            permissionLauncher.launch(arrayOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO))
            return
        }
        if (countdownDelaySec > 0) {
            activeCountdown = countdownDelaySec
        } else {
            startActualRecording()
        }
    }

    val genres = listOf("lifestyle", "travel", "music", "food", "comedy", "fashion", "gaming", "technology", "sports")
    val filterPresets = listOf("Original", "Himalayan Crisp", "Kathmandu Neon", "Warm Chiya", "Monochrome")
    val speeds = listOf(0.5f, 1f, 1.5f, 2f)
    val visibilityOptions = listOf("Public", "Friends", "Private")
    val quickTags = listOf("#TikNP", "#Nepal", "#Kathmandu", "#Pokhara", "#Himalayas", "#DanceNP", "#Momo")
    val coverStyles = listOf(
        "Neon Pulse" to listOf(NeonPink, ElectricViolet),
        "Cyan Ice" to listOf(NeonCyan, Color(0xFF3B82F6)),
        "Everest Gold" to listOf(AuroraOrange, NeonPink)
    )

    TikNpAuroraBackdrop(
        contentAlignment = Alignment.TopCenter
    ) {
        LazyColumn(
            modifier = Modifier
                .widthIn(max = 680.dp)
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Studio Header + Back + 3-Step Indicator
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.weight(1f)
                    ) {
                        IconButton(
                            onClick = { if (currentStep > 0) currentStep-- else onBack() },
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .testTag("create_back_button")
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = "Back",
                                tint = colors.textPrimary
                            )
                        }
                        Column {
                            Text(
                                text = stringResource(R.string.create_short_title),
                                style = MaterialTheme.typography.headlineMedium,
                                color = colors.textPrimary
                            )
                            Text(
                                text = "NestJS :${uiState.backendConfig.apiPort} -> Presigned S3 :${uiState.backendConfig.minioPort}",
                                fontFamily = JetBrainsMonoFontFamily,
                                fontSize = 11.sp,
                                color = NeonCyan
                            )
                        }
                    }
                    Surface(
                        color = NeonPink.copy(alpha = 0.16f),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.border(1.dp, NeonPink.copy(alpha = 0.4f), RoundedCornerShape(12.dp))
                    ) {
                        Text(
                            text = "Step ${currentStep + 1}/3",
                            fontFamily = JetBrainsMonoFontFamily,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = NeonPink,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                        )
                    }
                }
                Spacer(Modifier.height(12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("1. Capture", "2. Edit & Sound", "3. Details & Sync").forEachIndexed { idx, label ->
                        FilterChip(
                            selected = currentStep == idx,
                            onClick = { currentStep = idx },
                            label = { Text(label, fontSize = 12.sp) },
                            modifier = Modifier.testTag("create_step_$idx")
                        )
                    }
                }
            }

            if (currentStep == 0) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(356.dp)
                            .clip(RoundedCornerShape(24.dp))
                            .border(
                                width = 1.5.dp,
                                brush = Brush.linearGradient(listOf(NeonPink.copy(alpha = 0.6f), NeonCyan.copy(alpha = 0.6f))),
                                shape = RoundedCornerShape(24.dp)
                            )
                    ) {
                        if (hasCameraPermission) {
                            TikNpCameraPreview(
                                useFrontCamera = useFrontCamera,
                                filterPreset = selectedFilter,
                                enableVideoCapture = true,
                                onVideoCaptureReady = { videoCaptureRef = it },
                                modifier = Modifier.fillMaxSize()
                            )
                        } else {
                            Box(
                                modifier = Modifier
                                    .fillMaxSize()
                                    .background(
                                        Brush.verticalGradient(
                                            listOf(Color(0xFF141225), Color(0xFF0A0A0F))
                                        )
                                    )
                                    .padding(24.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Box(
                                        modifier = Modifier
                                            .size(64.dp)
                                            .clip(CircleShape)
                                            .background(NeonPink.copy(alpha = 0.16f)),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(Icons.Filled.Videocam, contentDescription = null, tint = NeonPink, modifier = Modifier.size(34.dp))
                                    }
                                    Spacer(Modifier.height(12.dp))
                                    Text("Record a Short with CameraX", style = MaterialTheme.typography.titleMedium, color = Color.White)
                                    Spacer(Modifier.height(6.dp))
                                    Text(
                                        "Enable camera & mic to capture HD shorts, or pick any video from Gallery.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = Color.White.copy(alpha = 0.72f),
                                        textAlign = TextAlign.Center
                                    )
                                    Spacer(Modifier.height(14.dp))
                                    TikNpGradientButton(
                                        text = "Enable Camera & Mic",
                                        onClick = {
                                            permissionLauncher.launch(arrayOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO))
                                        },
                                        modifier = Modifier
                                            .width(210.dp)
                                            .testTag("create_grant_camera_button")
                                    )
                                }
                            }
                        }

                        if (showGridOverlay) {
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                val lineColor = Color.White.copy(alpha = 0.22f)
                                drawLine(lineColor, Offset(size.width / 3f, 0f), Offset(size.width / 3f, size.height), strokeWidth = 1.5f)
                                drawLine(lineColor, Offset(size.width * 2f / 3f, 0f), Offset(size.width * 2f / 3f, size.height), strokeWidth = 1.5f)
                                drawLine(lineColor, Offset(0f, size.height / 3f), Offset(size.width, size.height / 3f), strokeWidth = 1.5f)
                                drawLine(lineColor, Offset(0f, size.height * 2f / 3f), Offset(size.width, size.height * 2f / 3f), strokeWidth = 1.5f)
                            }
                        }

                        if (activeCountdown > 0) {
                            Box(
                                modifier = Modifier
                                    .fillMaxSize()
                                    .background(Color.Black.copy(alpha = 0.45f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "$activeCountdown",
                                    color = NeonCyan,
                                    fontSize = 72.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontFamily = JetBrainsMonoFontFamily
                                )
                            }
                        }

                        // Top studio HUD
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp)
                                .align(Alignment.TopCenter),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(color = Color.Black.copy(alpha = 0.62f), shape = RoundedCornerShape(12.dp)) {
                                Text(
                                    text = if (isRecording) "REC ${elapsedSec}s / ${maxDurationSec}s" else "${maxDurationSec}s • $selectedFilter",
                                    fontFamily = JetBrainsMonoFontFamily,
                                    color = if (isRecording) NeonPink else Color.White,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                )
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                IconButton(
                                    onClick = { showGridOverlay = !showGridOverlay },
                                    modifier = Modifier
                                        .minimumInteractiveComponentSize()
                                        .clip(CircleShape)
                                        .background(if (showGridOverlay) NeonCyan.copy(alpha = 0.35f) else Color.Black.copy(alpha = 0.55f))
                                        .testTag("create_grid_toggle")
                                ) {
                                    Icon(Icons.Filled.GridOn, contentDescription = "Toggle composition grid", tint = Color.White, modifier = Modifier.size(18.dp))
                                }
                                IconButton(
                                    onClick = {
                                        countdownDelaySec = when (countdownDelaySec) {
                                            0 -> 3
                                            3 -> 10
                                            else -> 0
                                        }
                                    },
                                    modifier = Modifier
                                        .minimumInteractiveComponentSize()
                                        .clip(CircleShape)
                                        .background(if (countdownDelaySec > 0) NeonPink.copy(alpha = 0.45f) else Color.Black.copy(alpha = 0.55f))
                                        .testTag("create_timer_toggle")
                                ) {
                                    Icon(Icons.Filled.Timer, contentDescription = "Countdown timer", tint = Color.White, modifier = Modifier.size(18.dp))
                                }
                                if (hasCameraPermission) {
                                    IconButton(
                                        onClick = { useFrontCamera = !useFrontCamera },
                                        modifier = Modifier
                                            .minimumInteractiveComponentSize()
                                            .clip(CircleShape)
                                            .background(Color.Black.copy(alpha = 0.55f))
                                            .testTag("create_flip_camera")
                                    ) {
                                        Icon(Icons.Filled.Cameraswitch, contentDescription = "Flip camera", tint = Color.White, modifier = Modifier.size(18.dp))
                                    }
                                }
                            }
                        }

                        if (hasCameraPermission) {
                            Box(
                                modifier = Modifier
                                    .align(Alignment.BottomCenter)
                                    .padding(bottom = 16.dp)
                                    .size(70.dp)
                                    .clip(CircleShape)
                                    .border(4.dp, Color.White, CircleShape)
                                    .background(if (isRecording) Color.Red else NeonPink)
                                    .clickable { startOrStopRecording() }
                                    .testTag("create_record_button"),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = if (isRecording) Icons.Filled.Stop else Icons.Filled.FiberManualRecord,
                                    contentDescription = if (isRecording) "Stop recording" else "Start recording",
                                    tint = Color.White,
                                    modifier = Modifier.size(32.dp)
                                )
                            }
                        }
                    }
                }

                item {
                    TikNpGlassCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Duration & Countdown", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                            Text(
                                text = if (countdownDelaySec == 0) "Timer: Off" else "Timer: ${countdownDelaySec}s",
                                fontFamily = JetBrainsMonoFontFamily,
                                fontSize = 11.sp,
                                color = NeonCyan
                            )
                        }
                        Spacer(Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf(15, 30, 60).forEach { sec ->
                                FilterChip(
                                    selected = maxDurationSec == sec,
                                    onClick = { maxDurationSec = sec },
                                    label = { Text("${sec}s") }
                                )
                            }
                        }
                    }
                }

                item {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        TikNpGradientButton(
                            text = "Pick Video",
                            icon = Icons.Filled.VideoLibrary,
                            gradientColors = listOf(NeonCyan, Color(0xFF3B82F6)),
                            onClick = { videoPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.VideoOnly)) },
                            modifier = Modifier
                                .weight(1f)
                                .testTag("create_pick_video_button")
                        )
                        OutlinedButton(
                            onClick = {
                                pickedUri = null
                                useSampleVideo = true
                                currentStep = 1
                            },
                            modifier = Modifier
                                .weight(1f)
                                .height(50.dp)
                                .testTag("create_use_sample_button")
                        ) {
                            Text("Edit Sample Clip")
                        }
                    }
                }
            } else if (currentStep == 1) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(260.dp)
                            .clip(RoundedCornerShape(22.dp))
                            .border(1.5.dp, colors.border, RoundedCornerShape(22.dp))
                    ) {
                        TikNpVideoPlayer(
                            videoUri = if (useSampleVideo) null else pickedUri?.toString(),
                            fallbackCoverRes = genreCoverRes(selectedGenre),
                            isActive = true,
                            isMuted = false,
                            isPausedByUser = false,
                            playbackSpeed = selectedSpeed,
                            filterPreset = selectedFilter,
                            modifier = Modifier.fillMaxSize()
                        )
                        Surface(
                            color = Color.Black.copy(alpha = 0.65f),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.align(Alignment.TopStart).padding(10.dp)
                        ) {
                            Text(
                                text = "${selectedSpeed}x • $selectedFilter • ${trimRange.start.toInt()}s-${trimRange.endInclusive.toInt()}s",
                                fontFamily = JetBrainsMonoFontFamily,
                                color = Color.White,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                            )
                        }
                        if (textOverlay.isNotBlank()) {
                            Surface(
                                color = NeonPink.copy(alpha = 0.88f),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .align(Alignment.Center)
                                    .padding(16.dp)
                            ) {
                                Text(
                                    text = textOverlay,
                                    color = Color.White,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 16.sp,
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                                )
                            }
                        }
                    }
                }

                item {
                    TikNpGlassCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.AutoAwesome, contentDescription = null, tint = NeonPink, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Visual LUT & Playback Speed", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                        }
                        Spacer(Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            speeds.forEach { spd ->
                                FilterChip(
                                    selected = selectedSpeed == spd,
                                    onClick = { selectedSpeed = spd },
                                    label = { Text("${spd}x") }
                                )
                            }
                        }
                        Spacer(Modifier.height(8.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(filterPresets) { preset ->
                                FilterChip(
                                    selected = selectedFilter == preset,
                                    onClick = { selectedFilter = preset },
                                    label = { Text(preset) }
                                )
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                        OutlinedTextField(
                            value = textOverlay,
                            onValueChange = { textOverlay = it.take(40) },
                            label = { Text("Sticker / Text Overlay") },
                            placeholder = { Text("e.g. Namaste from Pokhara! 🏔️") },
                            leadingIcon = { Icon(Icons.Filled.TextFields, contentDescription = null) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth().testTag("create_text_overlay_input")
                        )
                    }
                }

                item {
                    TikNpGlassCard {
                        Text(
                            "Trim Window: ${trimRange.start.toInt()}s – ${trimRange.endInclusive.toInt()}s",
                            style = MaterialTheme.typography.titleSmall,
                            color = colors.textPrimary
                        )
                        RangeSlider(
                            value = trimRange,
                            onValueChange = { trimRange = it },
                            valueRange = 0f..18f
                        )
                        Spacer(Modifier.height(6.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Original Audio", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                            Text(
                                "Soundtrack ${(audioMixBalance * 100).toInt()}%",
                                fontFamily = JetBrainsMonoFontFamily,
                                fontSize = 11.sp,
                                color = NeonCyan
                            )
                        }
                        Slider(
                            value = audioMixBalance,
                            onValueChange = { audioMixBalance = it },
                            valueRange = 0f..1f
                        )
                    }
                }

                item {
                    Text("Nepal Trending Soundtracks", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                    Spacer(Modifier.height(6.dp))
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(uiState.musicTracks, key = { it.id }) { track ->
                            val selected = selectedSound.id == track.id
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = if (selected) colors.accent.copy(alpha = 0.16f) else colors.bgSecondary,
                                modifier = Modifier
                                    .border(
                                        width = if (selected) 1.5.dp else 1.dp,
                                        color = if (selected) colors.accent else colors.border,
                                        shape = RoundedCornerShape(14.dp)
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

                item {
                    TikNpGradientButton(
                        text = "Next: Details, Cover & Sync",
                        onClick = { currentStep = 2 },
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("create_next_to_publish")
                    )
                }
            } else {
                // Step 3: Cover Style, Metadata & Backend Pipeline Publish
                item {
                    val coverGrad = coverStyles[selectedCoverStyle].second
                    TikNpGlassCard(accentGlow = true) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(84.dp, 112.dp)
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(Brush.linearGradient(coverGrad))
                                    .border(1.dp, Color.White.copy(alpha = 0.35f), RoundedCornerShape(16.dp))
                                    .padding(8.dp),
                                contentAlignment = Alignment.BottomStart
                            ) {
                                Column {
                                    Text(
                                        text = coverStyles[selectedCoverStyle].first,
                                        color = Color.White,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                    if (textOverlay.isNotBlank()) {
                                        Text(
                                            text = textOverlay,
                                            color = Color.White,
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            maxLines = 2
                                        )
                                    }
                                }
                            }
                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("Cover Frame & Summary", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                                Text(
                                    text = "${selectedSpeed}x • $selectedFilter • ${trimRange.start.toInt()}s-${trimRange.endInclusive.toInt()}s",
                                    fontFamily = JetBrainsMonoFontFamily,
                                    fontSize = 11.sp,
                                    color = NeonCyan
                                )
                                Text(
                                    text = "Track: ${selectedSound.title}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textSecondary
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    coverStyles.forEachIndexed { idx, (name, _) ->
                                        FilterChip(
                                            selected = selectedCoverStyle == idx,
                                            onClick = { selectedCoverStyle = idx },
                                            label = { Text(name.split(" ").first(), fontSize = 11.sp) }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    OutlinedTextField(
                        value = caption,
                        onValueChange = { caption = it },
                        label = { Text("Caption") },
                        placeholder = { Text(stringResource(R.string.create_caption_hint)) },
                        minLines = 2,
                        maxLines = 4,
                        modifier = Modifier.fillMaxWidth().testTag("create_caption_input")
                    )
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = hashtags,
                        onValueChange = { hashtags = it },
                        label = { Text("Hashtags") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth().testTag("create_hashtags_input")
                    )
                    Spacer(Modifier.height(8.dp))
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        quickTags.forEach { tag ->
                            Surface(
                                color = colors.bgTertiary,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier
                                    .clickable {
                                        if (!hashtags.contains(tag, ignoreCase = true)) {
                                            hashtags = if (hashtags.isBlank()) tag else "$hashtags $tag"
                                        }
                                    }
                            ) {
                                Text(
                                    text = tag,
                                    color = NeonCyan,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Medium,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                )
                            }
                        }
                    }
                }

                item {
                    Text("Category & Visibility", style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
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

                item {
                    TikNpGlassCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Allow Comments", style = MaterialTheme.typography.bodyMedium, color = colors.textPrimary)
                            Switch(checked = allowComments, onCheckedChange = { allowComments = it })
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Allow Duet & Stitch", style = MaterialTheme.typography.bodyMedium, color = colors.textPrimary)
                            Switch(checked = allowDuets, onCheckedChange = { allowDuets = it })
                        }
                    }
                }

                item {
                    AnimatedVisibility(visible = uploadProgress.stage != ShortUploadStage.IDLE) {
                        val isFailed = uploadProgress.stage == ShortUploadStage.FAILED
                        TikNpGlassCard(accentGlow = true) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    Icons.Filled.CloudUpload,
                                    contentDescription = null,
                                    tint = if (isFailed) NeonPink else NeonCyan,
                                    modifier = Modifier.size(20.dp)
                                )
                                Spacer(Modifier.width(8.dp))
                                Text(
                                    text = uploadProgress.stage.label,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = when {
                                        isFailed -> NeonPink
                                        uploadProgress.stage == ShortUploadStage.SYNCED -> SuccessGreen
                                        else -> colors.textPrimary
                                    }
                                )
                            }
                            Spacer(Modifier.height(8.dp))
                            LinearProgressIndicator(
                                progress = { uploadProgress.progress.coerceIn(0f, 1f) },
                                color = if (isFailed) NeonPink else NeonCyan,
                                trackColor = colors.bgTertiary,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(8.dp)
                                    .clip(RoundedCornerShape(4.dp))
                            )
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = uploadProgress.detail,
                                fontFamily = JetBrainsMonoFontFamily,
                                fontSize = 11.sp,
                                color = if (isFailed) NeonPink else NeonCyan
                            )
                            if (!uploadProgress.errorMessage.isNullOrBlank()) {
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = uploadProgress.errorMessage.orEmpty(),
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textSecondary
                                )
                            }
                        }
                    }
                }

                if (!uiState.prefs.isLoggedIn || uiState.prefs.isGuest) {
                    item {
                        TikNpGlassCard(accentGlow = true) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f).padding(end = 10.dp)) {
                                    Text(
                                        text = "Sign in to publish to TikNP",
                                        style = MaterialTheme.typography.titleSmall,
                                        color = colors.textPrimary
                                    )
                                    Text(
                                        text = "Guest mode saves drafts locally. Sign in to sync videos across Android and Web.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = colors.textSecondary
                                    )
                                }
                                TextButton(
                                    onClick = onOpenAuth,
                                    modifier = Modifier.testTag("create_signin_button")
                                ) {
                                    Text("Sign In", color = NeonCyan, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }

                item {
                    val isBusy = uploadProgress.stage != ShortUploadStage.IDLE &&
                        uploadProgress.stage != ShortUploadStage.FAILED &&
                        uploadProgress.stage != ShortUploadStage.SYNCED
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(top = 4.dp, bottom = 18.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        OutlinedButton(
                            enabled = !isBusy,
                            onClick = {
                                viewModel.publishShortFullPipeline(
                                    context = context,
                                    caption = caption,
                                    hashtagsRaw = hashtags,
                                    sound = selectedSound,
                                    genreKey = selectedGenre,
                                    videoUri = if (useSampleVideo) null else pickedUri,
                                    isDraft = true,
                                    visibility = "Private",
                                    filterPreset = selectedFilter,
                                    playbackSpeed = selectedSpeed,
                                    trimRange = trimRange,
                                    textOverlay = textOverlay,
                                    allowComments = allowComments,
                                    allowDuets = allowDuets,
                                    onComplete = onSavedDraft
                                )
                            },
                            modifier = Modifier.weight(1f).height(50.dp).testTag("create_save_draft_button")
                        ) {
                            Icon(Icons.Filled.Save, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(stringResource(R.string.create_save_draft))
                        }
                        TikNpGradientButton(
                            text = if (isBusy) "Syncing…" else stringResource(R.string.create_publish),
                            icon = Icons.Filled.Publish,
                            enabled = !isBusy,
                            onClick = {
                                viewModel.publishShortFullPipeline(
                                    context = context,
                                    caption = caption,
                                    hashtagsRaw = hashtags,
                                    sound = selectedSound,
                                    genreKey = selectedGenre,
                                    videoUri = if (useSampleVideo) null else pickedUri,
                                    isDraft = false,
                                    visibility = selectedVisibility,
                                    filterPreset = selectedFilter,
                                    playbackSpeed = selectedSpeed,
                                    trimRange = trimRange,
                                    textOverlay = textOverlay,
                                    allowComments = allowComments,
                                    allowDuets = allowDuets,
                                    onComplete = { showPublishConfirmation = true }
                                )
                            },
                            modifier = Modifier.weight(1f).testTag("create_publish_button")
                        )
                    }
                }
            }
        }
    }

    if (showPublishConfirmation) {
        AlertDialog(
            onDismissRequest = {
                showPublishConfirmation = false
                viewModel.resetUploadProgress()
                onPublished()
            },
            title = { Text("Short Published to TikNP!") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = if (caption.isBlank()) "Your Short is now ready in the feed." else "\"$caption\"",
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Text(
                        text = "Visibility: $selectedVisibility • Sound: ${selectedSound.title}",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textSecondary
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        showPublishConfirmation = false
                        viewModel.resetUploadProgress()
                        onPublished()
                    },
                    modifier = Modifier.testTag("create_confirm_view_feed")
                ) {
                    Text("View in Feed")
                }
            },
            dismissButton = {
                TextButton(
                    onClick = {
                        showPublishConfirmation = false
                        viewModel.resetUploadProgress()
                        currentStep = 0
                        pickedUri = null
                        useSampleVideo = true
                        caption = ""
                        textOverlay = ""
                    },
                    modifier = Modifier.testTag("create_confirm_another")
                ) {
                    Text("Create Another")
                }
            }
        )
    }
}
