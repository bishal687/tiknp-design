package com.example.data.remote

import android.content.Context
import com.example.data.remote.network.IceServerDto
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.webrtc.AudioSource
import org.webrtc.AudioTrack
import org.webrtc.Camera2Enumerator
import org.webrtc.CameraVideoCapturer
import org.webrtc.DataChannel
import org.webrtc.DefaultVideoDecoderFactory
import org.webrtc.DefaultVideoEncoderFactory
import org.webrtc.EglBase
import org.webrtc.IceCandidate
import org.webrtc.MediaConstraints
import org.webrtc.MediaStream
import org.webrtc.MediaStreamTrack
import org.webrtc.PeerConnection
import org.webrtc.PeerConnectionFactory
import org.webrtc.RendererCommon
import org.webrtc.RtpReceiver
import org.webrtc.RtpTransceiver
import org.webrtc.SdpObserver
import org.webrtc.SessionDescription
import org.webrtc.SurfaceTextureHelper
import org.webrtc.SurfaceViewRenderer
import org.webrtc.VideoCapturer
import org.webrtc.VideoSource
import org.webrtc.VideoTrack
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume
import kotlin.coroutines.suspendCoroutine

/**
 * Native WebRTC WHIP (Publish) & WHEP (Subscribe) engine for MediaMTX (:8889)
 * with short-lived NestJS publish/viewer token auth, dynamic ICE/TURN servers,
 * authenticated RFC 9725 DELETE teardown, automatic HLS fallback, and up to
 * [MAX_STAGE_PARTICIPANTS] (16) concurrent multi-guest stage tracks.
 */
class MediaMtxWebRtcEngine(
    private val context: Context,
    private val httpClient: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS)
        .readTimeout(10, TimeUnit.SECONDS)
        .build()
) {
    companion object {
        const val MAX_STAGE_PARTICIPANTS = 16
    }

    private data class GuestSubscriber(
        val participantId: String,
        var peerConnection: PeerConnection? = null,
        var videoTrack: VideoTrack? = null,
        var renderer: SurfaceViewRenderer? = null,
        var resourceLocation: String? = null,
        var authToken: String = "",
        var job: Job? = null
    )

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var activeJob: Job? = null

    private var eglBase: EglBase? = null
    private var peerConnectionFactory: PeerConnectionFactory? = null
    private var peerConnection: PeerConnection? = null
    private var videoCapturer: VideoCapturer? = null
    private var surfaceTextureHelper: SurfaceTextureHelper? = null
    private var videoSource: VideoSource? = null
    private var localVideoTrack: VideoTrack? = null
    private var audioSource: AudioSource? = null
    private var localAudioTrack: AudioTrack? = null
    private var remoteVideoTrack: VideoTrack? = null
    private var attachedRenderer: SurfaceViewRenderer? = null

    private var whipResourceLocation: String? = null
    private var activeResourceToken: String = ""
    private var activeFallbackHlsUrl: String? = null
    private var publishReadyNotified = false
    private var iceRestartAttempted = false

    private val guestSubscribers = ConcurrentHashMap<String, GuestSubscriber>()

    private val _connectionState = MutableStateFlow(WebRtcConnectionState.IDLE)
    val connectionState: StateFlow<WebRtcConnectionState> = _connectionState.asStateFlow()

    private val _statusDetail = MutableStateFlow("Ready for MediaMTX WebRTC")
    val statusDetail: StateFlow<String> = _statusDetail.asStateFlow()

    private val _participantTrackVersions = MutableStateFlow<Map<String, Int>>(emptyMap())
    val participantTrackVersions: StateFlow<Map<String, Int>> = _participantTrackVersions.asStateFlow()

    fun attachRenderer(renderer: SurfaceViewRenderer, mirror: Boolean) {
        runCatching {
            ensureFactoryInitialized()
            val ctx = eglBase?.eglBaseContext ?: return
            if (attachedRenderer !== renderer) {
                renderer.init(ctx, null)
                renderer.setScalingType(RendererCommon.ScalingType.SCALE_ASPECT_FILL)
                renderer.setEnableHardwareScaler(true)
                attachedRenderer = renderer
            }
            renderer.setMirror(mirror)
            localVideoTrack?.addSink(renderer)
            remoteVideoTrack?.addSink(renderer)
        }
    }

    fun attachParticipantRenderer(
        participantId: String,
        renderer: SurfaceViewRenderer,
        mirror: Boolean
    ) {
        runCatching {
            ensureFactoryInitialized()
            val ctx = eglBase?.eglBaseContext ?: return
            val sub = guestSubscribers[participantId] ?: return
            if (sub.renderer !== renderer) {
                renderer.init(ctx, null)
                renderer.setScalingType(RendererCommon.ScalingType.SCALE_ASPECT_FILL)
                renderer.setEnableHardwareScaler(true)
                sub.renderer = renderer
            }
            renderer.setMirror(mirror)
            sub.videoTrack?.addSink(renderer)
        }
    }

    fun detachParticipantRenderer(participantId: String, renderer: SurfaceViewRenderer) {
        runCatching {
            val sub = guestSubscribers[participantId]
            sub?.videoTrack?.removeSink(renderer)
            if (sub?.renderer === renderer) {
                sub.renderer = null
            }
            renderer.release()
        }
    }

    fun startWhipPublish(
        whipUrl: String,
        useFrontCamera: Boolean,
        micMuted: Boolean,
        authToken: String,
        iceServers: List<IceServerDto> = emptyList(),
        onPublishConnected: (() -> Unit)? = null
    ) {
        stop()
        activeResourceToken = authToken
        activeFallbackHlsUrl = null
        publishReadyNotified = false
        iceRestartAttempted = false

        activeJob = scope.launch {
            _connectionState.value = WebRtcConnectionState.SIGNALING
            _statusDetail.value = "Authorizing WHIP publish -> $whipUrl"

            val setupOk = runCatching {
                ensureFactoryInitialized()
                createPeerConnection(
                    isPublisher = true,
                    iceServers = iceServers,
                    onConnected = {
                        if (!publishReadyNotified) {
                            publishReadyNotified = true
                            onPublishConnected?.invoke()
                        }
                    }
                )
                startCameraAndAudio(useFrontCamera, micMuted)
            }.isSuccess

            if (!setupOk) {
                _connectionState.value = WebRtcConnectionState.ERROR
                _statusDetail.value = "Camera or audio capture unavailable for WebRTC"
                return@launch
            }

            val pc = peerConnection ?: run {
                _connectionState.value = WebRtcConnectionState.ERROR
                _statusDetail.value = "Failed to initialize WebRTC PeerConnection"
                return@launch
            }

            val offerSdp = createOfferAwait(pc)
            if (offerSdp == null) {
                _connectionState.value = WebRtcConnectionState.ERROR
                _statusDetail.value = "Failed to build WHIP SDP offer"
                return@launch
            }

            setLocalDescriptionAwait(pc, offerSdp)
            delay(350)
            val gatheredSdp = pc.localDescription?.description ?: offerSdp.description

            exchangeSdpWithMediaMtx(whipUrl, gatheredSdp, authToken).onSuccess { (answerSdp, resourceUrl) ->
                whipResourceLocation = resourceUrl
                _connectionState.value = WebRtcConnectionState.ICE_CHECKING
                _statusDetail.value = "WHIP SDP Answer received — checking ICE"
                setRemoteDescriptionAwait(pc, SessionDescription(SessionDescription.Type.ANSWER, answerSdp))
            }.onFailure { err ->
                _connectionState.value = WebRtcConnectionState.ERROR
                _statusDetail.value = "MediaMTX WHIP rejected (${err.message?.take(42) ?: "unreachable"})"
            }
        }
    }

    fun startWhepSubscribe(
        whepUrl: String,
        authToken: String,
        iceServers: List<IceServerDto> = emptyList(),
        fallbackHlsUrl: String? = null
    ) {
        stop()
        activeResourceToken = authToken
        activeFallbackHlsUrl = fallbackHlsUrl?.takeIf { it.isNotBlank() }
        iceRestartAttempted = false

        activeJob = scope.launch {
            _connectionState.value = WebRtcConnectionState.SIGNALING
            _statusDetail.value = "Subscribing WHEP -> $whepUrl"

            val setupOk = runCatching {
                ensureFactoryInitialized()
                val pc = createPeerConnection(
                    isPublisher = false,
                    iceServers = iceServers,
                    onConnected = null
                ) ?: error("No PeerConnection")
                pc.addTransceiver(
                    MediaStreamTrack.MediaType.MEDIA_TYPE_VIDEO,
                    RtpTransceiver.RtpTransceiverInit(RtpTransceiver.RtpTransceiverDirection.RECV_ONLY)
                )
                pc.addTransceiver(
                    MediaStreamTrack.MediaType.MEDIA_TYPE_AUDIO,
                    RtpTransceiver.RtpTransceiverInit(RtpTransceiver.RtpTransceiverDirection.RECV_ONLY)
                )
            }.isSuccess

            if (!setupOk) {
                transitionToHlsOrError("Failed to initialize WebRTC subscriber")
                return@launch
            }

            val pc = peerConnection ?: return@launch
            val offerSdp = createOfferAwait(pc) ?: run {
                transitionToHlsOrError("Failed to create WHEP SDP offer")
                return@launch
            }
            setLocalDescriptionAwait(pc, offerSdp)
            delay(250)
            val gatheredSdp = pc.localDescription?.description ?: offerSdp.description

            exchangeSdpWithMediaMtx(whepUrl, gatheredSdp, authToken).onSuccess { (answerSdp, resourceUrl) ->
                whipResourceLocation = resourceUrl
                _connectionState.value = WebRtcConnectionState.ICE_CHECKING
                _statusDetail.value = "MediaMTX WHEP negotiated — checking ICE"
                setRemoteDescriptionAwait(pc, SessionDescription(SessionDescription.Type.ANSWER, answerSdp))
            }.onFailure { err ->
                transitionToHlsOrError("WHEP unavailable (${err.message?.take(32) ?: "unreachable"})")
            }
        }
    }

    /**
     * Subscribes to an additional co-host / stage guest via MediaMTX WHEP.
     * Supports up to [MAX_STAGE_PARTICIPANTS] (16) total stage participants.
     */
    fun subscribeGuestWhep(
        participantId: String,
        whepUrl: String,
        authToken: String,
        iceServers: List<IceServerDto> = emptyList()
    ) {
        if (participantId.isBlank() || whepUrl.isBlank()) return
        if (!guestSubscribers.containsKey(participantId) && guestSubscribers.size >= MAX_STAGE_PARTICIPANTS) {
            return
        }
        unsubscribeGuest(participantId)

        val holder = GuestSubscriber(participantId = participantId, authToken = authToken)
        guestSubscribers[participantId] = holder
        holder.job = scope.launch {
            val factory = runCatching {
                ensureFactoryInitialized()
                peerConnectionFactory
            }.getOrNull() ?: return@launch

            val rtcConfig = buildRtcConfig(iceServers)
            val pc = factory.createPeerConnection(rtcConfig, object : PeerConnection.Observer {
                override fun onSignalingChange(state: PeerConnection.SignalingState?) {}
                override fun onIceConnectionChange(state: PeerConnection.IceConnectionState?) {}
                override fun onIceConnectionReceivingChange(receiving: Boolean) {}
                override fun onIceGatheringChange(state: PeerConnection.IceGatheringState?) {}
                override fun onIceCandidate(candidate: IceCandidate?) {}
                override fun onIceCandidatesRemoved(candidates: Array<out IceCandidate>?) {}
                override fun onAddStream(stream: MediaStream?) {
                    val track = stream?.videoTracks?.firstOrNull() ?: return
                    holder.videoTrack = track
                    holder.renderer?.let { track.addSink(it) }
                    bumpParticipantTrackVersion(participantId)
                }
                override fun onRemoveStream(stream: MediaStream?) {}
                override fun onDataChannel(dc: DataChannel?) {}
                override fun onRenegotiationNeeded() {}
                override fun onAddTrack(receiver: RtpReceiver?, streams: Array<out MediaStream>?) {
                    val track = receiver?.track() as? VideoTrack ?: return
                    holder.videoTrack = track
                    holder.renderer?.let { track.addSink(it) }
                    bumpParticipantTrackVersion(participantId)
                }
            }) ?: return@launch

            holder.peerConnection = pc
            pc.addTransceiver(
                MediaStreamTrack.MediaType.MEDIA_TYPE_VIDEO,
                RtpTransceiver.RtpTransceiverInit(RtpTransceiver.RtpTransceiverDirection.RECV_ONLY)
            )
            pc.addTransceiver(
                MediaStreamTrack.MediaType.MEDIA_TYPE_AUDIO,
                RtpTransceiver.RtpTransceiverInit(RtpTransceiver.RtpTransceiverDirection.RECV_ONLY)
            )

            val offer = createOfferAwait(pc) ?: return@launch
            setLocalDescriptionAwait(pc, offer)
            delay(250)
            val gatheredSdp = pc.localDescription?.description ?: offer.description
            exchangeSdpWithMediaMtx(whepUrl, gatheredSdp, authToken).onSuccess { (answerSdp, resourceUrl) ->
                holder.resourceLocation = resourceUrl
                setRemoteDescriptionAwait(pc, SessionDescription(SessionDescription.Type.ANSWER, answerSdp))
            }
        }
    }

    fun unsubscribeGuest(participantId: String) {
        val sub = guestSubscribers.remove(participantId) ?: return
        sub.job?.cancel()
        val resUrl = sub.resourceLocation
        val token = sub.authToken
        if (!resUrl.isNullOrBlank()) {
            scope.launch { deleteMediaMtxResource(resUrl, token) }
        }
        runCatching {
            sub.renderer?.let { r ->
                sub.videoTrack?.removeSink(r)
                r.release()
            }
            sub.renderer = null
            sub.videoTrack = null
            sub.peerConnection?.close()
            sub.peerConnection?.dispose()
            sub.peerConnection = null
        }
        _participantTrackVersions.update { it - participantId }
    }

    fun switchToHlsFallback(detail: String = "Switched to MediaMTX HLS fallback") {
        stopMediaStreamOnly()
        _connectionState.value = WebRtcConnectionState.HLS_FALLBACK
        _statusDetail.value = detail
    }

    fun switchCamera() {
        (videoCapturer as? CameraVideoCapturer)?.switchCamera(null)
    }

    fun setMicMuted(muted: Boolean) {
        localAudioTrack?.setEnabled(!muted)
    }

    fun stop() {
        activeJob?.cancel()
        guestSubscribers.keys.toList().forEach { unsubscribeGuest(it) }
        stopMediaStreamOnly()
        activeFallbackHlsUrl = null
        publishReadyNotified = false
        iceRestartAttempted = false
        _connectionState.value = WebRtcConnectionState.DISCONNECTED
    }

    private fun stopMediaStreamOnly() {
        val resource = whipResourceLocation
        val token = activeResourceToken
        whipResourceLocation = null
        activeResourceToken = ""
        if (!resource.isNullOrBlank()) {
            scope.launch { deleteMediaMtxResource(resource, token) }
        }
        runCatching {
            attachedRenderer?.let { r ->
                localVideoTrack?.removeSink(r)
                remoteVideoTrack?.removeSink(r)
                r.release()
            }
            attachedRenderer = null
            videoCapturer?.stopCapture()
            videoCapturer?.dispose()
            videoCapturer = null
            surfaceTextureHelper?.dispose()
            surfaceTextureHelper = null
            localVideoTrack?.dispose()
            localVideoTrack = null
            videoSource?.dispose()
            videoSource = null
            localAudioTrack?.dispose()
            localAudioTrack = null
            audioSource?.dispose()
            audioSource = null
            remoteVideoTrack = null
            peerConnection?.close()
            peerConnection?.dispose()
            peerConnection = null
        }
    }

    private fun deleteMediaMtxResource(resourceUrl: String, token: String) {
        runCatching {
            val req = Request.Builder()
                .url(resourceUrl)
                .apply {
                    if (token.isNotBlank()) {
                        header("Authorization", "Bearer $token")
                    }
                }
                .delete()
                .build()
            httpClient.newCall(req).execute().close()
        }
    }

    private fun transitionToHlsOrError(reason: String) {
        if (!activeFallbackHlsUrl.isNullOrBlank()) {
            _connectionState.value = WebRtcConnectionState.HLS_FALLBACK
            _statusDetail.value = "$reason • Playing HLS fallback"
        } else {
            _connectionState.value = WebRtcConnectionState.ERROR
            _statusDetail.value = reason
        }
    }

    private fun bumpParticipantTrackVersion(participantId: String) {
        _participantTrackVersions.update { map ->
            map + (participantId to ((map[participantId] ?: 0) + 1))
        }
    }

    private fun ensureFactoryInitialized() {
        if (peerConnectionFactory != null) return
        val base = EglBase.create()
        eglBase = base
        PeerConnectionFactory.initialize(
            PeerConnectionFactory.InitializationOptions.builder(context.applicationContext)
                .setEnableInternalTracer(false)
                .createInitializationOptions()
        )
        peerConnectionFactory = PeerConnectionFactory.builder()
            .setVideoEncoderFactory(DefaultVideoEncoderFactory(base.eglBaseContext, true, true))
            .setVideoDecoderFactory(DefaultVideoDecoderFactory(base.eglBaseContext))
            .createPeerConnectionFactory()
    }

    private fun buildRtcConfig(iceServers: List<IceServerDto>): PeerConnection.RTCConfiguration {
        val mapped = iceServers.flatMap { dto ->
            dto.urls.filter { it.isNotBlank() }.map { url ->
                PeerConnection.IceServer.builder(url).apply {
                    if (!dto.username.isNullOrBlank()) setUsername(dto.username)
                    if (!dto.credential.isNullOrBlank()) setPassword(dto.credential)
                }.createIceServer()
            }
        }.ifEmpty {
            listOf(PeerConnection.IceServer.builder("stun:stun.l.google.com:19302").createIceServer())
        }
        return PeerConnection.RTCConfiguration(mapped).apply {
            sdpSemantics = PeerConnection.SdpSemantics.UNIFIED_PLAN
            continualGatheringPolicy = PeerConnection.ContinualGatheringPolicy.GATHER_CONTINUALLY
        }
    }

    private fun createPeerConnection(
        isPublisher: Boolean,
        iceServers: List<IceServerDto>,
        onConnected: (() -> Unit)?
    ): PeerConnection? {
        val factory = peerConnectionFactory ?: return null
        val rtcConfig = buildRtcConfig(iceServers)
        val pc = factory.createPeerConnection(rtcConfig, object : PeerConnection.Observer {
            override fun onSignalingChange(state: PeerConnection.SignalingState?) {}
            override fun onIceConnectionChange(state: PeerConnection.IceConnectionState?) {
                when (state) {
                    PeerConnection.IceConnectionState.CONNECTED,
                    PeerConnection.IceConnectionState.COMPLETED -> {
                        _connectionState.value = WebRtcConnectionState.CONNECTED
                        _statusDetail.value = if (isPublisher) {
                            "Publishing WebRTC WHIP :8889"
                        } else {
                            "Watching WebRTC WHEP :8889"
                        }
                        onConnected?.invoke()
                    }
                    PeerConnection.IceConnectionState.DISCONNECTED -> {
                        if (!iceRestartAttempted) {
                            iceRestartAttempted = true
                            _statusDetail.value = "ICE reconnecting…"
                            runCatching { peerConnection?.restartIce() }
                        } else if (isPublisher) {
                            _connectionState.value = WebRtcConnectionState.ERROR
                            _statusDetail.value = "WHIP ICE disconnected"
                        } else {
                            transitionToHlsOrError("WHEP ICE disconnected")
                        }
                    }
                    PeerConnection.IceConnectionState.FAILED -> {
                        if (isPublisher) {
                            _connectionState.value = WebRtcConnectionState.ERROR
                            _statusDetail.value = "WHIP ICE failed"
                        } else {
                            transitionToHlsOrError("WHEP ICE failed")
                        }
                    }
                    else -> Unit
                }
            }
            override fun onIceConnectionReceivingChange(receiving: Boolean) {}
            override fun onIceGatheringChange(state: PeerConnection.IceGatheringState?) {}
            override fun onIceCandidate(candidate: IceCandidate?) {}
            override fun onIceCandidatesRemoved(candidates: Array<out IceCandidate>?) {}
            override fun onAddStream(stream: MediaStream?) {
                val track = stream?.videoTracks?.firstOrNull() ?: return
                remoteVideoTrack = track
                attachedRenderer?.let { track.addSink(it) }
            }
            override fun onRemoveStream(stream: MediaStream?) {}
            override fun onDataChannel(dc: DataChannel?) {}
            override fun onRenegotiationNeeded() {}
            override fun onAddTrack(receiver: RtpReceiver?, streams: Array<out MediaStream>?) {
                val track = receiver?.track() as? VideoTrack ?: return
                remoteVideoTrack = track
                attachedRenderer?.let { track.addSink(it) }
            }
        })
        peerConnection = pc
        return pc
    }

    private fun startCameraAndAudio(useFrontCamera: Boolean, micMuted: Boolean) {
        val factory = peerConnectionFactory ?: return
        val pc = peerConnection ?: return
        val base = eglBase ?: return

        val enumerator = Camera2Enumerator(context)
        val deviceName = enumerator.deviceNames.firstOrNull { name ->
            if (useFrontCamera) enumerator.isFrontFacing(name) else !enumerator.isFrontFacing(name)
        } ?: enumerator.deviceNames.firstOrNull()
        ?: error("No Camera2 device")

        val capturer = enumerator.createCapturer(deviceName, null) ?: error("Failed to create capturer")
        videoCapturer = capturer

        val texHelper = SurfaceTextureHelper.create("TikNpWebRtcCapture", base.eglBaseContext)
        surfaceTextureHelper = texHelper

        val vSource = factory.createVideoSource(capturer.isScreencast)
        videoSource = vSource
        capturer.initialize(texHelper, context, vSource.capturerObserver)
        capturer.startCapture(720, 1280, 30)

        val vTrack = factory.createVideoTrack("TIKNP_VIDEO", vSource)
        localVideoTrack = vTrack
        attachedRenderer?.let { vTrack.addSink(it) }
        pc.addTrack(vTrack, listOf("tiknp-live"))

        val aSource = factory.createAudioSource(MediaConstraints())
        audioSource = aSource
        val aTrack = factory.createAudioTrack("TIKNP_AUDIO", aSource).apply {
            setEnabled(!micMuted)
        }
        localAudioTrack = aTrack
        pc.addTrack(aTrack, listOf("tiknp-live"))
    }

    private fun exchangeSdpWithMediaMtx(
        endpointUrl: String,
        sdpOffer: String,
        authToken: String
    ): Result<Pair<String, String?>> = runCatching {
        val req = Request.Builder()
            .url(endpointUrl)
            .header("Content-Type", "application/sdp")
            .apply { if (authToken.isNotBlank()) header("Authorization", "Bearer $authToken") }
            .post(sdpOffer.toRequestBody("application/sdp".toMediaType()))
            .build()
        httpClient.newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) error("HTTP ${resp.code}")
            val answer = resp.body?.string().orEmpty()
            if (answer.isBlank()) error("Empty SDP answer")
            val location = resp.header("Location")?.let { loc ->
                if (loc.startsWith("http")) loc else {
                    val base = endpointUrl.substringBefore("://") + "://" + endpointUrl.substringAfter("://").substringBefore("/")
                    "$base$loc"
                }
            }
            answer to location
        }
    }

    private suspend fun createOfferAwait(pc: PeerConnection): SessionDescription? = suspendCoroutine { cont ->
        pc.createOffer(object : SdpObserver {
            override fun onCreateSuccess(sdp: SessionDescription?) = cont.resume(sdp)
            override fun onCreateFailure(error: String?) = cont.resume(null)
            override fun onSetSuccess() {}
            override fun onSetFailure(error: String?) {}
        }, MediaConstraints())
    }

    private suspend fun setLocalDescriptionAwait(pc: PeerConnection, sdp: SessionDescription): Boolean = suspendCoroutine { cont ->
        pc.setLocalDescription(object : SdpObserver {
            override fun onSetSuccess() = cont.resume(true)
            override fun onSetFailure(error: String?) = cont.resume(false)
            override fun onCreateSuccess(sdp: SessionDescription?) {}
            override fun onCreateFailure(error: String?) {}
        }, sdp)
    }

    private suspend fun setRemoteDescriptionAwait(pc: PeerConnection, sdp: SessionDescription): Boolean = suspendCoroutine { cont ->
        pc.setRemoteDescription(object : SdpObserver {
            override fun onSetSuccess() = cont.resume(true)
            override fun onSetFailure(error: String?) = cont.resume(false)
            override fun onCreateSuccess(sdp: SessionDescription?) {}
            override fun onCreateFailure(error: String?) {}
        }, sdp)
    }
}
