package com.example.ui.screens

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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CloudDone
import androidx.compose.material.icons.filled.Dns
import androidx.compose.material.icons.filled.Hub
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Sensors
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R
import com.example.data.remote.BackendConfig
import com.example.data.remote.PortHealthStatus
import com.example.data.remote.TikNpEnvironment
import com.example.data.remote.TikNpEnvironmentMode
import com.example.ui.components.TikNpGlassCard
import com.example.ui.components.TikNpGradientButton
import com.example.ui.theme.ElectricViolet
import com.example.ui.theme.JetBrainsMonoFontFamily
import com.example.ui.theme.LocalTikNpColors
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonPink
import com.example.ui.theme.SuccessGreen
import com.example.ui.theme.WarningAmber
import com.example.ui.viewmodel.TikNpUiState
import com.example.ui.viewmodel.TikNpViewModel

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun BackendCenterScreen(
    uiState: TikNpUiState,
    viewModel: TikNpViewModel,
    onBack: () -> Unit
) {
    val colors = LocalTikNpColors.current
    val portStatuses by viewModel.portStatuses.collectAsStateWithLifecycle()
    val isProbing by viewModel.isProbingPorts.collectAsStateWithLifecycle()
    val wsConnected by viewModel.wsConnected.collectAsStateWithLifecycle()
    val socketState by viewModel.socketState.collectAsStateWithLifecycle()
    val webRtcState by viewModel.webRtcState.collectAsStateWithLifecycle()

    val savedConfig = uiState.backendConfig
    var hostInput by remember(savedConfig.host) { mutableStateOf(savedConfig.host) }
    var useTls by remember(savedConfig.useTls) { mutableStateOf(savedConfig.useTls) }
    var apiPortInput by remember(savedConfig.apiPort) { mutableStateOf(savedConfig.apiPort.toString()) }
    var wsPortInput by remember(savedConfig.wsPort) { mutableStateOf(savedConfig.wsPort.toString()) }
    var webrtcPortInput by remember(savedConfig.webrtcPort) { mutableStateOf(savedConfig.webrtcPort.toString()) }
    var hlsPortInput by remember(savedConfig.hlsPort) { mutableStateOf(savedConfig.hlsPort.toString()) }
    var rtspPortInput by remember(savedConfig.rtspPort) { mutableStateOf(savedConfig.rtspPort.toString()) }
    var rtmpPortInput by remember(savedConfig.rtmpPort) { mutableStateOf(savedConfig.rtmpPort.toString()) }
    var mediamtxApiPortInput by remember(savedConfig.mediamtxApiPort) { mutableStateOf(savedConfig.mediamtxApiPort.toString()) }
    var minioPortInput by remember(savedConfig.minioPort) { mutableStateOf(savedConfig.minioPort.toString()) }

    fun sanitizedPort(raw: String, fallback: Int): Int =
        raw.filter { it.isDigit() }.toIntOrNull()?.takeIf { it in 1..65535 } ?: fallback

    fun sanitizedHost(raw: String): String =
        raw.trim()
            .removePrefix("https://")
            .removePrefix("http://")
            .substringBefore("/")
            .substringBefore(":")
            .ifBlank { "10.0.2.2" }

    fun buildEditedConfig(): BackendConfig = BackendConfig(
        host = sanitizedHost(hostInput),
        useTls = useTls,
        apiPort = sanitizedPort(apiPortInput, 3001),
        wsPort = sanitizedPort(wsPortInput, 3001),
        webrtcPort = sanitizedPort(webrtcPortInput, 8889),
        hlsPort = sanitizedPort(hlsPortInput, 8888),
        rtspPort = sanitizedPort(rtspPortInput, 8554),
        rtmpPort = sanitizedPort(rtmpPortInput, 1935),
        mediamtxApiPort = sanitizedPort(mediamtxApiPortInput, 9997),
        minioPort = sanitizedPort(minioPortInput, 9000)
    )

    val onlineCount = portStatuses.count { it.isReachable }
    val totalCount = if (portStatuses.isEmpty()) 8 else portStatuses.size

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.bgPrimary),
        contentAlignment = Alignment.TopCenter
    ) {
        LazyColumn(
            modifier = Modifier
                .widthIn(max = 680.dp)
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(
                            onClick = onBack,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .testTag("backend_back_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = colors.textPrimary)
                        }
                        Column {
                            Text(
                                text = stringResource(R.string.backend_center_title),
                                style = MaterialTheme.typography.titleLarge,
                                color = colors.textPrimary
                            )
                            Text(
                                text = "REST • WebSocket • MediaMTX WebRTC/HLS/RTMP • MinIO",
                                style = MaterialTheme.typography.labelSmall,
                                color = colors.textSecondary
                            )
                        }
                    }
                    Surface(
                        color = if (onlineCount > 0) SuccessGreen.copy(alpha = 0.16f) else NeonCyan.copy(alpha = 0.16f),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text(
                            text = "$onlineCount/$totalCount UP",
                            fontFamily = JetBrainsMonoFontFamily,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (onlineCount > 0) SuccessGreen else NeonCyan,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        )
                    }
                }
            }

            // Cluster Overview Hero Card
            item {
                TikNpGlassCard(accentGlow = true) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Box(
                                    modifier = Modifier
                                        .size(38.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(Brush.linearGradient(listOf(NeonPink, ElectricViolet))),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(Icons.Filled.Hub, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                                }
                                Spacer(Modifier.width(10.dp))
                                Column {
                                    Text("TikNP Multi-Port Mesh", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                                    Text(
                                        text = "${savedConfig.host} (${if (savedConfig.useTls) "TLS" else "Cleartext HTTP/WS"})",
                                        fontFamily = JetBrainsMonoFontFamily,
                                        fontSize = 11.sp,
                                        color = NeonCyan
                                    )
                                }
                            }
                            Spacer(Modifier.height(10.dp))
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                StatusPill(
                                    label = "Socket.IO :${savedConfig.wsPort} ${socketState.label}",
                                    color = if (wsConnected) SuccessGreen else WarningAmber
                                )
                                StatusPill(
                                    label = "WebRTC: ${webRtcState.label}",
                                    color = if (webRtcState.name == "CONNECTED") SuccessGreen else NeonCyan
                                )
                            }
                        }
                    }
                    Spacer(Modifier.height(14.dp))
                    TikNpGradientButton(
                        text = if (isProbing) "Probing all 8 ports…" else stringResource(R.string.backend_probe_all),
                        icon = if (isProbing) null else Icons.Filled.Refresh,
                        enabled = !isProbing,
                        gradientColors = listOf(NeonPink, ElectricViolet),
                        onClick = { viewModel.probeBackendPorts() },
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("backend_probe_all_button")
                    )
                    if (isProbing) {
                        Spacer(Modifier.height(10.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.Center,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp, color = NeonCyan)
                            Spacer(Modifier.width(8.dp))
                            Text("Running parallel HTTP, REST v3 & TCP socket probes…", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                        }
                    }
                }
            }

            // Host & Port Config Card
            item {
                TikNpGlassCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.Dns, contentDescription = null, tint = NeonCyan, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Server Host & Port Map", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                    }
                    Spacer(Modifier.height(8.dp))
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        TikNpEnvironmentMode.entries.forEach { presetMode ->
                            val preset = TikNpEnvironment.presetConfig(presetMode)
                            FilterChip(
                                selected = hostInput.trim() == preset.host && useTls == preset.useTls,
                                onClick = {
                                    hostInput = preset.host
                                    useTls = preset.useTls
                                    apiPortInput = preset.apiPort.toString()
                                    wsPortInput = preset.wsPort.toString()
                                    webrtcPortInput = preset.webrtcPort.toString()
                                    hlsPortInput = preset.hlsPort.toString()
                                },
                                label = { Text(presetMode.label, fontSize = 11.sp) }
                            )
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = hostInput,
                        onValueChange = { hostInput = it },
                        label = { Text("Backend Host / Domain") },
                        singleLine = true,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("backend_host_input")
                    )
                    Spacer(Modifier.height(8.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .clickable { useTls = !useTls }
                            .padding(vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.Security, contentDescription = null, tint = NeonCyan, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Column {
                                Text("Use TLS (HTTPS / WSS)", style = MaterialTheme.typography.bodyMedium, color = colors.textPrimary)
                                Text("Disable for local Docker / emulator bridges", style = MaterialTheme.typography.labelSmall, color = colors.textSecondary)
                            }
                        }
                        Switch(checked = useTls, onCheckedChange = { useTls = it })
                    }
                    Spacer(Modifier.height(8.dp))

                    // 2-column grid of all 8 backend ports
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            PortInputField("REST API", apiPortInput, { apiPortInput = it }, Modifier.weight(1f), "port_api_input")
                            PortInputField("WebSocket", wsPortInput, { wsPortInput = it }, Modifier.weight(1f), "port_ws_input")
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            PortInputField("MediaMTX WebRTC", webrtcPortInput, { webrtcPortInput = it }, Modifier.weight(1f), "port_webrtc_input")
                            PortInputField("MediaMTX HLS", hlsPortInput, { hlsPortInput = it }, Modifier.weight(1f), "port_hls_input")
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            PortInputField("MediaMTX RTSP", rtspPortInput, { rtspPortInput = it }, Modifier.weight(1f), "port_rtsp_input")
                            PortInputField("MediaMTX RTMP", rtmpPortInput, { rtmpPortInput = it }, Modifier.weight(1f), "port_rtmp_input")
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            PortInputField("MediaMTX Ctrl", mediamtxApiPortInput, { mediamtxApiPortInput = it }, Modifier.weight(1f), "port_mtx_ctrl_input")
                            PortInputField("MinIO S3", minioPortInput, { minioPortInput = it }, Modifier.weight(1f), "port_minio_input")
                        }
                    }

                    Spacer(Modifier.height(14.dp))
                    TikNpGradientButton(
                        text = "Save Ports & Re-Probe",
                        icon = Icons.Filled.Save,
                        gradientColors = listOf(NeonCyan, Color(0xFF3B82F6)),
                        onClick = { viewModel.updateBackendConfig(buildEditedConfig()) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("backend_save_ports_button")
                    )
                }
            }

            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Sensors, contentDescription = null, tint = NeonPink, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Live Port Telemetry (All 8 Services)", style = MaterialTheme.typography.titleMedium, color = colors.textPrimary)
                }
            }

            if (portStatuses.isEmpty()) {
                item {
                    TikNpGlassCard {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.CloudDone, contentDescription = null, tint = NeonCyan)
                            Spacer(Modifier.width(10.dp))
                            Text("Tap \"Probe All Ports\" above to test all 8 backend & MediaMTX services.", style = MaterialTheme.typography.bodyMedium, color = colors.textSecondary)
                        }
                    }
                }
            } else {
                items(portStatuses, key = { it.id }) { status ->
                    PortDiagnosticCard(status)
                }
            }
        }
    }
}

@Composable
private fun PortInputField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    tag: String
) {
    OutlinedTextField(
        value = value,
        onValueChange = { next -> onValueChange(next.filter { it.isDigit() }.take(5)) },
        label = { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
        modifier = modifier.testTag(tag)
    )
}

@Composable
private fun StatusPill(label: String, color: Color) {
    Surface(
        color = color.copy(alpha = 0.14f),
        shape = RoundedCornerShape(10.dp),
        modifier = Modifier.border(1.dp, color.copy(alpha = 0.35f), RoundedCornerShape(10.dp))
    ) {
        Text(
            text = label,
            fontFamily = JetBrainsMonoFontFamily,
            fontSize = 11.sp,
            color = color,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
        )
    }
}

@Composable
private fun PortDiagnosticCard(status: PortHealthStatus) {
    val colors = LocalTikNpColors.current
    val stateColor = if (status.isReachable) SuccessGreen else WarningAmber
    TikNpGlassCard(accentGlow = status.isReachable) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                Box(
                    modifier = Modifier
                        .size(10.dp)
                        .clip(CircleShape)
                        .background(stateColor)
                )
                Spacer(Modifier.width(10.dp))
                Column {
                    Text(status.serviceName, style = MaterialTheme.typography.titleSmall, color = colors.textPrimary)
                    Text(
                        text = status.endpointUrl,
                        fontFamily = JetBrainsMonoFontFamily,
                        fontSize = 11.sp,
                        color = NeonCyan,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
            Spacer(Modifier.width(8.dp))
            Surface(
                color = colors.bgTertiary,
                shape = RoundedCornerShape(8.dp)
            ) {
                Text(
                    text = ":${status.port} • ${status.protocol}",
                    fontFamily = JetBrainsMonoFontFamily,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    color = colors.textPrimary,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                )
            }
        }
        Spacer(Modifier.height(6.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = status.detail,
                fontFamily = JetBrainsMonoFontFamily,
                fontSize = 11.sp,
                color = if (status.isReachable) SuccessGreen else colors.textSecondary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f)
            )
            Text(
                text = if (status.isReachable) "ONLINE (${status.latencyMs ?: 0}ms)" else "STANDBY",
                fontFamily = JetBrainsMonoFontFamily,
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold,
                color = stateColor
            )
        }
    }
}
