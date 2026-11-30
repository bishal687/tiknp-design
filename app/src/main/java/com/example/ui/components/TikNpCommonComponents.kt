package com.example.ui.components

import android.net.Uri
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.camera.core.CameraSelector
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.video.Quality
import androidx.camera.video.QualitySelector
import androidx.camera.video.Recorder
import androidx.camera.video.VideoCapture
import androidx.camera.view.PreviewView
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.hls.HlsMediaSource
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import com.example.R
import com.example.data.remote.MediaMtxWebRtcEngine
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.TikNpThemeMode
import org.webrtc.SurfaceViewRenderer

@Composable
fun TikNpWordmark(modifier: Modifier = Modifier) {
    val colors = LocalTikNpColors.current
    Row(
        modifier = modifier,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            modifier = Modifier
                .size(32.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(Brush.linearGradient(listOf(NeonPink, com.example.ui.theme.ElectricViolet, NeonCyan)))
                .border(1.dp, Color.White.copy(alpha = 0.28f), RoundedCornerShape(10.dp)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = Icons.Filled.PlayArrow,
                contentDescription = "TikNP emblem",
                tint = Color.White,
                modifier = Modifier.size(19.dp)
            )
        }
        Spacer(Modifier.width(9.dp))
        Row(verticalAlignment = Alignment.Bottom) {
            Text(
                text = "Tik",
                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                color = colors.textPrimary
            )
            Text(
                text = "NP",
                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                color = colors.accent
            )
        }
    }
}

@Composable
fun CreatorAvatar(
    displayName: String,
    size: Dp = 44.dp,
    isLive: Boolean = false,
    accentSeed: Int = 0,
    modifier: Modifier = Modifier
) {
    val palette = listOf(
        listOf(NeonPink, Color(0xFFB388FF)),
        listOf(NeonCyan, Color(0xFF3B82F6)),
        listOf(Color(0xFFFF8A00), NeonPink),
        listOf(Color(0xFF10B981), NeonCyan)
    )
    val grad = palette[kotlin.math.abs(displayName.hashCode() + accentSeed) % palette.size]
    val initials = displayName.split(" ")
        .filter { it.isNotBlank() }
        .take(2)
        .joinToString("") { it.first().uppercase() }
        .ifEmpty { "TN" }

    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        Box(
            modifier = Modifier
                .size(size)
                .then(
                    if (isLive) {
                        Modifier
                            .border(2.dp, Brush.linearGradient(listOf(NeonPink, NeonCyan)), CircleShape)
                            .padding(3.dp)
                    } else {
                        Modifier
                    }
                )
                .clip(CircleShape)
                .background(Brush.linearGradient(grad)),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = initials,
                color = Color.White,
                fontWeight = FontWeight.Bold,
                fontSize = (size.value * 0.36f).sp
            )
        }
        if (isLive) {
            Surface(
                color = NeonPink,
                shape = RoundedCornerShape(4.dp),
                modifier = Modifier.align(Alignment.BottomCenter)
            ) {
                Text(
                    text = "LIVE",
                    color = Color.White,
                    fontSize = 8.sp,
                    fontWeight = FontWeight.ExtraBold,
                    modifier = Modifier.padding(horizontal = 4.dp, vertical = 1.dp)
                )
            }
        }
    }
}

@Composable
fun VerifiedBadge(modifier: Modifier = Modifier) {
    Icon(
        imageVector = Icons.Filled.CheckCircle,
        contentDescription = "Verified creator",
        tint = NeonCyan,
        modifier = modifier.size(15.dp)
    )
}

@Composable
fun TikNpEmptyState(
    title: String,
    subtitle: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val colors = LocalTikNpColors.current
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Image(
            painter = painterResource(id = R.drawable.img_empty_orbit),
            contentDescription = title,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .size(120.dp)
                .clip(CircleShape)
        )
        Spacer(Modifier.height(16.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            color = colors.textPrimary,
            textAlign = TextAlign.Center
        )
        Spacer(Modifier.height(6.dp))
        Text(
            text = subtitle,
            style = MaterialTheme.typography.bodyMedium,
            color = colors.textSecondary,
            textAlign = TextAlign.Center
        )
        if (actionLabel != null && onAction != null) {
            Spacer(Modifier.height(16.dp))
            Button(
                onClick = onAction,
                colors = ButtonDefaults.buttonColors(containerColor = colors.accent),
                modifier = Modifier.testTag("empty_state_action")
            ) {
                Text(actionLabel)
            }
        }
    }
}

@Composable
fun ThemeSelectorRow(
    selectedKey: String,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = LocalTikNpColors.current
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        TikNpThemeMode.entries.forEach { mode ->
            val selected = mode.key == selectedKey
            val swatchColor = when (mode) {
                TikNpThemeMode.DARK -> Color(0xFF121212)
                TikNpThemeMode.LIGHT -> Color(0xFFFFF7F9)
                TikNpThemeMode.GOLDEN_ROSE -> Color(0xFFFDF8F1)
            }
            val accentSwatch = when (mode) {
                TikNpThemeMode.DARK -> NeonPink
                TikNpThemeMode.LIGHT -> Color(0xFFE86A92)
                TikNpThemeMode.GOLDEN_ROSE -> Color(0xFFC08A5E)
            }
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = if (selected) colors.accent.copy(alpha = 0.14f) else colors.bgTertiary,
                modifier = Modifier
                    .weight(1f)
                    .border(
                        width = if (selected) 1.5.dp else 1.dp,
                        color = if (selected) colors.accent else colors.border,
                        shape = RoundedCornerShape(12.dp)
                    )
                    .clickable { onSelect(mode.key) }
                    .testTag("theme_option_${mode.key}")
            ) {
                Column(
                    modifier = Modifier.padding(vertical = 10.dp, horizontal = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Box(
                        modifier = Modifier
                            .size(28.dp)
                            .clip(CircleShape)
                            .background(swatchColor)
                            .border(2.dp, accentSwatch, CircleShape)
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = mode.label,
                        style = MaterialTheme.typography.labelSmall,
                        color = colors.textPrimary,
                        maxLines = 1
                    )
                }
            }
        }
    }
}

@androidx.annotation.OptIn(UnstableApi::class)
@Composable
fun TikNpVideoPlayer(
    videoUri: String?,
    fallbackCoverRes: Int,
    isActive: Boolean,
    isMuted: Boolean,
    isPausedByUser: Boolean,
    playbackSpeed: Float = 1f,
    filterPreset: String = "Original",
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current

    val resolvedUri = remember(videoUri) {
        if (!videoUri.isNullOrBlank()) {
            Uri.parse(videoUri)
        } else {
            Uri.parse("android.resource://${context.packageName}/${R.raw.demo_video}")
        }
    }

    val filterTint = remember(filterPreset) {
        when (filterPreset) {
            "Himalayan Crisp" -> Color(0xFF25F4EE).copy(alpha = 0.12f)
            "Kathmandu Neon" -> Color(0xFFF23868).copy(alpha = 0.16f)
            "Warm Chiya" -> Color(0xFFFFB703).copy(alpha = 0.16f)
            "Monochrome" -> Color(0xFF1A1A1A).copy(alpha = 0.35f)
            else -> Color.Transparent
        }
    }

    Box(modifier = modifier.background(Color.Black)) {
        if (isActive) {
            var isFirstFrameRendered by remember(resolvedUri) { mutableStateOf(false) }
            var forceDisableAudio by remember(resolvedUri) { mutableStateOf(false) }

            val exoPlayer = remember(resolvedUri) {
                ExoPlayer.Builder(context).build().apply {
                    trackSelectionParameters = trackSelectionParameters
                        .buildUpon()
                        .setTrackTypeDisabled(C.TRACK_TYPE_AUDIO, isMuted)
                        .build()
                    val isHls = resolvedUri.toString().contains(".m3u8", ignoreCase = true)
                    if (isHls) {
                        val mediaItem = MediaItem.Builder()
                            .setUri(resolvedUri)
                            .setLiveConfiguration(
                                MediaItem.LiveConfiguration.Builder()
                                    .setMaxPlaybackSpeed(1.04f)
                                    .build()
                            )
                            .build()
                        val hlsSource = HlsMediaSource.Factory(DefaultHttpDataSource.Factory())
                            .createMediaSource(mediaItem)
                        setMediaSource(hlsSource)
                    } else {
                        setMediaItem(MediaItem.fromUri(resolvedUri))
                        repeatMode = Player.REPEAT_MODE_ONE
                    }
                    prepare()
                }
            }

            LaunchedEffect(exoPlayer, isPausedByUser, isMuted, forceDisableAudio, playbackSpeed) {
                val disableAudio = isMuted || forceDisableAudio
                exoPlayer.trackSelectionParameters = exoPlayer.trackSelectionParameters
                    .buildUpon()
                    .setTrackTypeDisabled(C.TRACK_TYPE_AUDIO, disableAudio)
                    .build()
                exoPlayer.volume = if (disableAudio) 0f else 1f
                exoPlayer.setPlaybackSpeed(playbackSpeed)
                exoPlayer.playWhenReady = !isPausedByUser
            }

            DisposableEffect(exoPlayer, lifecycleOwner) {
                val listener = object : Player.Listener {
                    override fun onRenderedFirstFrame() {
                        isFirstFrameRendered = true
                    }

                    override fun onPlayerError(error: PlaybackException) {
                        if (!forceDisableAudio) {
                            forceDisableAudio = true
                            exoPlayer.trackSelectionParameters = exoPlayer.trackSelectionParameters
                                .buildUpon()
                                .setTrackTypeDisabled(C.TRACK_TYPE_AUDIO, true)
                                .build()
                            exoPlayer.volume = 0f
                            exoPlayer.seekToDefaultPosition()
                            exoPlayer.prepare()
                            exoPlayer.playWhenReady = !isPausedByUser
                        }
                    }
                }
                exoPlayer.addListener(listener)
                val observer = LifecycleEventObserver { _, event ->
                    when (event) {
                        Lifecycle.Event.ON_PAUSE -> exoPlayer.pause()
                        Lifecycle.Event.ON_RESUME -> if (!isPausedByUser) exoPlayer.play()
                        else -> Unit
                    }
                }
                lifecycleOwner.lifecycle.addObserver(observer)
                onDispose {
                    lifecycleOwner.lifecycle.removeObserver(observer)
                    exoPlayer.removeListener(listener)
                    exoPlayer.release()
                }
            }

            AndroidView(
                factory = { ctx ->
                    PlayerView(ctx).apply {
                        useController = false
                        resizeMode = AspectRatioFrameLayout.RESIZE_MODE_ZOOM
                        layoutParams = FrameLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                        )
                        player = exoPlayer
                    }
                },
                update = { view ->
                    if (view.player !== exoPlayer) {
                        view.player = exoPlayer
                    }
                },
                modifier = Modifier.fillMaxSize()
            )

            if (!isFirstFrameRendered) {
                Image(
                    painter = painterResource(id = fallbackCoverRes),
                    contentDescription = "Video preview",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }
        } else {
            Image(
                painter = painterResource(id = fallbackCoverRes),
                contentDescription = "Video preview",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
        }

        if (filterTint != Color.Transparent) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(filterTint)
            )
        }

        if (isPausedByUser) {
            Box(
                modifier = Modifier
                    .align(Alignment.Center)
                    .size(64.dp)
                    .clip(CircleShape)
                    .background(Color.Black.copy(alpha = 0.45f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Filled.Pause,
                    contentDescription = "Paused",
                    tint = Color.White,
                    modifier = Modifier.size(34.dp)
                )
            }
        }
    }
}

@Composable
fun TikNpCameraPreview(
    useFrontCamera: Boolean,
    filterPreset: String = "Original",
    enableVideoCapture: Boolean = false,
    onVideoCaptureReady: (VideoCapture<Recorder>?) -> Unit = {},
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    var cameraAvailable by remember { mutableStateOf(true) }
    val previewView = remember {
        PreviewView(context).apply {
            scaleType = PreviewView.ScaleType.FILL_CENTER
            implementationMode = PreviewView.ImplementationMode.COMPATIBLE
        }
    }

    val filterTint = remember(filterPreset) {
        when (filterPreset) {
            "Himalayan Crisp" -> Color(0xFF25F4EE).copy(alpha = 0.14f)
            "Kathmandu Neon" -> Color(0xFFF23868).copy(alpha = 0.18f)
            "Warm Chiya" -> Color(0xFFFFB703).copy(alpha = 0.18f)
            "Monochrome" -> Color(0xFF141414).copy(alpha = 0.40f)
            else -> Color.Transparent
        }
    }

    DisposableEffect(useFrontCamera, enableVideoCapture, lifecycleOwner) {
        val cameraProviderFuture = ProcessCameraProvider.getInstance(context)
        val executor = ContextCompat.getMainExecutor(context)
        var boundProvider: ProcessCameraProvider? = null

        cameraProviderFuture.addListener({
            try {
                val provider = cameraProviderFuture.get()
                boundProvider = provider
                val selector = if (useFrontCamera && provider.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA)) {
                    CameraSelector.DEFAULT_FRONT_CAMERA
                } else if (provider.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA)) {
                    CameraSelector.DEFAULT_BACK_CAMERA
                } else {
                    cameraAvailable = false
                    onVideoCaptureReady(null)
                    return@addListener
                }

                val preview = Preview.Builder().build().apply {
                    surfaceProvider = previewView.surfaceProvider
                }

                provider.unbindAll()
                if (enableVideoCapture) {
                    val recorder = Recorder.Builder()
                        .setQualitySelector(QualitySelector.from(Quality.HD))
                        .build()
                    val videoCapture = VideoCapture.withOutput(recorder)
                    provider.bindToLifecycle(lifecycleOwner, selector, preview, videoCapture)
                    onVideoCaptureReady(videoCapture)
                } else {
                    provider.bindToLifecycle(lifecycleOwner, selector, preview)
                    onVideoCaptureReady(null)
                }
                cameraAvailable = true
            } catch (_: Exception) {
                cameraAvailable = false
                onVideoCaptureReady(null)
            }
        }, executor)

        onDispose {
            boundProvider?.unbindAll()
            onVideoCaptureReady(null)
        }
    }

    Box(modifier = modifier.background(Color.Black)) {
        if (cameraAvailable) {
            AndroidView(
                factory = { previewView },
                modifier = Modifier.fillMaxSize()
            )
        } else {
            Image(
                painter = painterResource(id = R.drawable.img_live_portal),
                contentDescription = "Virtual studio camera stage",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
        }
        if (filterTint != Color.Transparent) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(filterTint)
            )
        }
    }
}

@Composable
fun TikNpWebRtcSurface(
    engine: MediaMtxWebRtcEngine,
    mirror: Boolean,
    filterPreset: String = "Original",
    modifier: Modifier = Modifier
) {
    val filterTint = remember(filterPreset) {
        when (filterPreset) {
            "Himalayan Crisp" -> Color(0xFF25F4EE).copy(alpha = 0.14f)
            "Kathmandu Neon" -> Color(0xFFF23868).copy(alpha = 0.18f)
            "Warm Chiya" -> Color(0xFFFFB703).copy(alpha = 0.18f)
            "Monochrome" -> Color(0xFF141414).copy(alpha = 0.40f)
            else -> Color.Transparent
        }
    }

    Box(modifier = modifier.background(Color.Black)) {
        AndroidView(
            factory = { ctx ->
                SurfaceViewRenderer(ctx).apply {
                    layoutParams = FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                    engine.attachRenderer(this, mirror = mirror)
                }
            },
            update = { renderer ->
                renderer.setMirror(mirror)
            },
            modifier = Modifier.fillMaxSize()
        )
        if (filterTint != Color.Transparent) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(filterTint)
            )
        }
    }
}

@Composable
fun TikNpParticipantWebRtcSurface(
    engine: MediaMtxWebRtcEngine,
    participantId: String,
    trackVersion: Int,
    mirror: Boolean,
    modifier: Modifier = Modifier
) {
    var rendererRef by remember(participantId) { mutableStateOf<SurfaceViewRenderer?>(null) }

    DisposableEffect(participantId, trackVersion) {
        rendererRef?.let { renderer ->
            engine.attachParticipantRenderer(participantId, renderer, mirror)
        }
        onDispose {
            rendererRef?.let { renderer ->
                engine.detachParticipantRenderer(participantId, renderer)
            }
        }
    }

    Box(modifier = modifier.background(Color.Black)) {
        AndroidView(
            factory = { ctx ->
                SurfaceViewRenderer(ctx).apply {
                    layoutParams = FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                    rendererRef = this
                    engine.attachParticipantRenderer(participantId, this, mirror = mirror)
                }
            },
            update = { renderer ->
                renderer.setMirror(mirror)
            },
            modifier = Modifier.fillMaxSize()
        )
    }
}
