package com.example.data.remote.network

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import retrofit2.HttpException
import java.io.IOException

@Serializable
data class ApiErrorDto(
    val statusCode: Int? = null,
    val message: String? = null,
    val error: String? = null,
    val code: String? = null
)

sealed interface ApiResult<out T> {
    data class Success<T>(val data: T) : ApiResult<T>
    data class HttpError(
        val httpCode: Int,
        val message: String,
        val serverCode: String? = null
    ) : ApiResult<Nothing>
    data object Unauthorized : ApiResult<Nothing>
    data class NetworkError(val cause: Throwable, val message: String) : ApiResult<Nothing>

    val isSuccess: Boolean get() = this is Success

    fun getOrNull(): T? = (this as? Success)?.data
}

suspend inline fun <T> safeApiCall(
    json: Json,
    crossinline block: suspend () -> T
): ApiResult<T> {
    return try {
        ApiResult.Success(block())
    } catch (e: HttpException) {
        if (e.code() == 401) {
            ApiResult.Unauthorized
        } else {
            val rawError = runCatching { e.response()?.errorBody()?.string() }.getOrNull()
            val parsed = rawError?.let { body ->
                runCatching { json.decodeFromString<ApiErrorDto>(body) }.getOrNull()
            }
            ApiResult.HttpError(
                httpCode = e.code(),
                message = parsed?.message?.takeIf { it.isNotBlank() } ?: "Request failed (HTTP ${e.code()})",
                serverCode = parsed?.code ?: parsed?.error
            )
        }
    } catch (e: IOException) {
        ApiResult.NetworkError(
            cause = e,
            message = e.message?.takeIf { it.isNotBlank() } ?: "Network connection unavailable"
        )
    } catch (e: Exception) {
        ApiResult.NetworkError(
            cause = e,
            message = e.message?.takeIf { it.isNotBlank() } ?: "Unexpected client error"
        )
    }
}
