package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

enum class TikNpThemeMode(val label: String, val key: String) {
    DARK("Midnight Obsidian", "dark"),
    LIGHT("Blush Daylight", "light"),
    GOLDEN_ROSE("Golden Rose", "pink");

    companion object {
        fun fromKey(key: String): TikNpThemeMode =
            entries.firstOrNull { it.key == key } ?: DARK
    }
}

@Immutable
data class TikNpExtendedColors(
    val bgPrimary: Color,
    val bgSecondary: Color,
    val bgTertiary: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val border: Color,
    val accent: Color,
    val secondaryAccent: Color,
    val isDark: Boolean
)

val LocalTikNpColors = staticCompositionLocalOf {
    TikNpExtendedColors(
        bgPrimary = DarkBgPrimary,
        bgSecondary = DarkBgSecondary,
        bgTertiary = DarkBgTertiary,
        textPrimary = DarkTextPrimary,
        textSecondary = DarkTextSecondary,
        border = DarkBorder,
        accent = NeonPink,
        secondaryAccent = NeonCyan,
        isDark = true
    )
}

private val DarkMaterialColors = darkColorScheme(
    primary = NeonPink,
    onPrimary = Color.White,
    primaryContainer = Color(0xFF3E1522),
    onPrimaryContainer = Color(0xFFFFD9E2),
    secondary = NeonCyan,
    onSecondary = Color(0xFF062022),
    secondaryContainer = Color(0xFF143536),
    onSecondaryContainer = Color(0xFFB7FBF8),
    tertiary = ElectricViolet,
    onTertiary = Color(0xFF1D0D36),
    background = DarkBgPrimary,
    onBackground = DarkTextPrimary,
    surface = DarkBgSecondary,
    onSurface = DarkTextPrimary,
    surfaceVariant = DarkBgTertiary,
    onSurfaceVariant = DarkTextSecondary,
    outline = DarkBorder,
    error = DangerRed
)

private val LightMaterialColors = lightColorScheme(
    primary = NeonPinkLight,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFFFD8E4),
    onPrimaryContainer = Color(0xFF3E0E1F),
    secondary = Color(0xFF0EA5A4),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFCCFBF1),
    onSecondaryContainer = Color(0xFF042F2E),
    tertiary = Color(0xFF8B5CF6),
    onTertiary = Color.White,
    background = LightBgPrimary,
    onBackground = LightTextPrimary,
    surface = LightBgSecondary,
    onSurface = LightTextPrimary,
    surfaceVariant = LightBgTertiary,
    onSurfaceVariant = LightTextSecondary,
    outline = LightBorder,
    error = DangerRed
)

private val GoldenRoseMaterialColors = lightColorScheme(
    primary = RoseAccent,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFF3DFCB),
    onPrimaryContainer = RoseTextPrimary,
    secondary = RoseSecondaryAccent,
    onSecondary = RoseTextPrimary,
    secondaryContainer = Color(0xFFF6EBDC),
    onSecondaryContainer = RoseTextPrimary,
    tertiary = NeonPinkLight,
    onTertiary = Color.White,
    background = RoseBgPrimary,
    onBackground = RoseTextPrimary,
    surface = RoseBgSecondary,
    onSurface = RoseTextPrimary,
    surfaceVariant = RoseBgTertiary,
    onSurfaceVariant = RoseTextSecondary,
    outline = RoseBorder,
    error = DangerRed
)

private val TikNpShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun TikNpTheme(
    themeMode: TikNpThemeMode = TikNpThemeMode.DARK,
    content: @Composable () -> Unit
) {
    val extended = when (themeMode) {
        TikNpThemeMode.DARK -> TikNpExtendedColors(
            bgPrimary = DarkBgPrimary,
            bgSecondary = DarkBgSecondary,
            bgTertiary = DarkBgTertiary,
            textPrimary = DarkTextPrimary,
            textSecondary = DarkTextSecondary,
            border = DarkBorder,
            accent = NeonPink,
            secondaryAccent = NeonCyan,
            isDark = true
        )
        TikNpThemeMode.LIGHT -> TikNpExtendedColors(
            bgPrimary = LightBgPrimary,
            bgSecondary = LightBgSecondary,
            bgTertiary = LightBgTertiary,
            textPrimary = LightTextPrimary,
            textSecondary = LightTextSecondary,
            border = LightBorder,
            accent = NeonPinkLight,
            secondaryAccent = Color(0xFF0EA5A4),
            isDark = false
        )
        TikNpThemeMode.GOLDEN_ROSE -> TikNpExtendedColors(
            bgPrimary = RoseBgPrimary,
            bgSecondary = RoseBgSecondary,
            bgTertiary = RoseBgTertiary,
            textPrimary = RoseTextPrimary,
            textSecondary = RoseTextSecondary,
            border = RoseBorder,
            accent = RoseAccent,
            secondaryAccent = RoseSecondaryAccent,
            isDark = false
        )
    }

    val colorScheme = when (themeMode) {
        TikNpThemeMode.DARK -> DarkMaterialColors
        TikNpThemeMode.LIGHT -> LightMaterialColors
        TikNpThemeMode.GOLDEN_ROSE -> GoldenRoseMaterialColors
    }

    CompositionLocalProvider(LocalTikNpColors provides extended) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = TikNpTypography,
            shapes = TikNpShapes,
            content = content
        )
    }
}
