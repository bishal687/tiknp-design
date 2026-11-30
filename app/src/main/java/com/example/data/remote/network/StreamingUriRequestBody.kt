package com.example.data.remote.network

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import okhttp3.MediaType
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody
import okio.BufferedSink
import okio.source
import java.io.File
import java.io.FileInputStream
import java.io.IOException

data class InspectedMediaFile(
    val uri: Uri,
    val fileName: String,
    val mimeType: String,
    val sizeBytes: Long
)

/**
 * Zero-OOM streaming RequestBody reading directly from an Android content:// or file:// Uri
 * in bounded 32KB chunks without buffering the entire MP4 file in heap memory.
 */
class StreamingUriRequestBody(
    private val context: Context,
    private val uri: Uri,
    private val contentType: MediaType,
    private val knownLengthBytes: Long,
    private val onProgress: (Float) -> Unit
) : RequestBody() {

    override fun contentType(): MediaType = contentType

    override fun contentLength(): Long = if (knownLengthBytes > 0L) knownLengthBytes else -1L

    override fun writeTo(sink: BufferedSink) {
        val inputStream = if (uri.scheme == "file" && uri.path != null) {
            FileInputStream(File(uri.path!!))
        } else {
            context.contentResolver.openInputStream(uri)
        } ?: throw IOException("Unable to open video stream for upload")

        inputStream.use { stream ->
            val source = stream.source()
            val buffer = okio.Buffer()
            var totalWritten = 0L
            val chunkSize = 32L * 1024L
            while (true) {
                val read = source.read(buffer, chunkSize)
                if (read == -1L) break
                sink.write(buffer, read)
                totalWritten += read
                if (knownLengthBytes > 0L) {
                    onProgress((totalWritten.toFloat() / knownLengthBytes.toFloat()).coerceIn(0f, 1f))
                }
            }
            if (knownLengthBytes <= 0L) {
                onProgress(1f)
            }
        }
    }

    companion object {
        fun inspect(context: Context, uri: Uri): InspectedMediaFile? {
            if (uri.scheme == "file" && uri.path != null) {
                val f = File(uri.path!!)
                if (!f.exists() || !f.canRead() || f.length() <= 0L) return null
                return InspectedMediaFile(
                    uri = uri,
                    fileName = f.name.ifBlank { "tiknp_short_${System.currentTimeMillis()}.mp4" },
                    mimeType = "video/mp4",
                    sizeBytes = f.length()
                )
            }

            var displayName: String? = null
            var sizeBytes: Long = -1L
            runCatching {
                context.contentResolver.query(
                    uri,
                    arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE),
                    null,
                    null,
                    null
                )?.use { cursor ->
                    if (cursor.moveToFirst()) {
                        val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                        val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                        if (nameIdx >= 0) displayName = cursor.getString(nameIdx)
                        if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) sizeBytes = cursor.getLong(sizeIdx)
                    }
                }
            }

            if (sizeBytes <= 0L) {
                sizeBytes = runCatching {
                    context.contentResolver.openAssetFileDescriptor(uri, "r")?.use { it.length } ?: -1L
                }.getOrDefault(-1L)
            }

            val mimeType = context.contentResolver.getType(uri) ?: "video/mp4"
            if (sizeBytes <= 0L) {
                // Verify stream is readable at least
                val readable = runCatching {
                    context.contentResolver.openInputStream(uri)?.use { it.available() >= 0 } ?: false
                }.getOrDefault(false)
                if (!readable) return null
            }

            return InspectedMediaFile(
                uri = uri,
                fileName = displayName?.takeIf { it.isNotBlank() } ?: "tiknp_short_${System.currentTimeMillis()}.mp4",
                mimeType = mimeType,
                sizeBytes = sizeBytes.coerceAtLeast(1L)
            )
        }

        fun mediaTypeFor(mimeType: String): MediaType =
            runCatching { mimeType.toMediaType() }.getOrElse { "video/mp4".toMediaType() }
    }
}
