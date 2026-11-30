package com.example.sp500auth.ui.theme

import android.content.Context
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color

/** One set of FINDSCORE colours. The light one is the web's; the dark one keeps its hues on a forest-black paper. */
class Palette(
    val paper: Color, val paperWhite: Color, val sage: Color, val rule: Color, val field: Color,
    val ink: Color, val inkSoft: Color, val accent: Color, val accentPressed: Color, val onAccent: Color,
    val mark: Color, val green: Color, val blue: Color, val amber: Color, val red: Color,
    val zoneRisk: Color, val zoneGrey: Color, val zoneSafe: Color,
    val errorContainer: Color, val onErrorContainer: Color, val dark: Boolean
)

val LightPalette = Palette(
    paper = Color(0xFFF4F1E8), paperWhite = Color(0xFFFFFDF8), sage = Color(0xFFE9EDE1), rule = Color(0xFFD6D7CC),
    field = Color(0xFFAFB7A9), ink = Color(0xFF203B2F), inkSoft = Color(0xFF59665D), accent = Color(0xFF99472F),
    accentPressed = Color(0xFF7E3724), onAccent = Color(0xFFFFFDF8), mark = Color(0xFFEFAF49),
    green = Color(0xFF44715B), blue = Color(0xFF3D6680), amber = Color(0xFF94631A), red = Color(0xFFAF4544),
    zoneRisk = Color(0xFFD99C98), zoneGrey = Color(0xFFE6C88C), zoneSafe = Color(0xFFB2C9A3),
    errorContainer = Color(0xFFFFF4EF), onErrorContainer = Color(0xFF713C38), dark = false
)

val DarkPalette = Palette(
    paper = Color(0xFF111814), paperWhite = Color(0xFF19221D), sage = Color(0xFF233029), rule = Color(0xFF2E3A33),
    field = Color(0xFF4F5F55), ink = Color(0xFFE6ECE3), inkSoft = Color(0xFFA3B0A6), accent = Color(0xFFE08A68),
    accentPressed = Color(0xFFEBA184), onAccent = Color(0xFF1C110C), mark = Color(0xFFEFAF49),
    green = Color(0xFF84C29E), blue = Color(0xFF8DB9D6), amber = Color(0xFFE2B45E), red = Color(0xFFEE8F87),
    zoneRisk = Color(0xFFB0625C), zoneGrey = Color(0xFFB8954A), zoneSafe = Color(0xFF5F8F6B),
    errorContainer = Color(0xFF3A1F1C), onErrorContainer = Color(0xFFF4C2BB), dark = true
)

/**
 * Colours of the active palette. They are snapshot state, so every screen and drawing that reads them
 * is redrawn when the mode changes.
 */
object FindScore {
    var current by mutableStateOf(LightPalette)
        internal set
    val Paper get() = current.paper
    val PaperWhite get() = current.paperWhite
    val Sage get() = current.sage
    val Rule get() = current.rule
    val Field get() = current.field
    val Ink get() = current.ink
    val InkSoft get() = current.inkSoft
    val Terracotta get() = current.accent
    val TerracottaHover get() = current.accentPressed
    val OnAccent get() = current.onAccent
    val Mark get() = current.mark
    /** The access hero stays forest green in both modes. */
    val Hero get() = if (current.dark) Color(0xFF1A2E24) else Color(0xFF203B2F)
    val HeroText = Color(0xFFFFFDF8)
    val HeroSoft = Color(0xFFC4DBD0)
}

enum class ThemeMode(val label: String) { SYSTEM("Sistema"), LIGHT("Claro"), DARK("Oscuro") }

/** The chosen mode, kept on this device only. */
object ThemeSettings {
    private const val FILE = "display_prefs"
    private const val KEY = "theme_mode"
    var mode by mutableStateOf(ThemeMode.SYSTEM)
        private set

    fun load(context: Context) {
        val saved = context.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY, null)
        mode = ThemeMode.entries.firstOrNull { it.name == saved } ?: ThemeMode.SYSTEM
    }

    fun select(context: Context, value: ThemeMode) {
        mode = value
        context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, value.name).apply()
    }
}

@Composable
fun isAppInDarkTheme(): Boolean = when (ThemeSettings.mode) {
    ThemeMode.SYSTEM -> isSystemInDarkTheme()
    ThemeMode.LIGHT -> false
    ThemeMode.DARK -> true
}

private fun scheme(p: Palette): ColorScheme {
    val base = if (p.dark) darkColorScheme() else lightColorScheme()
    return base.copy(
        primary = p.accent, onPrimary = p.onAccent,
        primaryContainer = p.accent.copy(alpha = .16f).compositeOn(p.paperWhite), onPrimaryContainer = p.accent,
        inversePrimary = p.accentPressed,
        secondary = p.ink, onSecondary = p.paper, secondaryContainer = p.sage, onSecondaryContainer = p.ink,
        tertiary = p.green, onTertiary = p.paper, tertiaryContainer = p.green.copy(alpha = .18f).compositeOn(p.paperWhite),
        onTertiaryContainer = p.ink,
        background = p.paper, onBackground = p.ink, surface = p.paper, onSurface = p.ink,
        surfaceVariant = p.sage, onSurfaceVariant = p.inkSoft, surfaceTint = p.paper,
        inverseSurface = p.ink, inverseOnSurface = p.paper,
        error = p.red, onError = p.onAccent, errorContainer = p.errorContainer, onErrorContainer = p.onErrorContainer,
        outline = p.field, outlineVariant = p.rule,
        surfaceBright = p.paperWhite, surfaceDim = p.paper,
        surfaceContainerLowest = p.paperWhite, surfaceContainerLow = p.paperWhite, surfaceContainer = p.paperWhite,
        surfaceContainerHigh = p.sage.copy(alpha = .55f).compositeOn(p.paperWhite), surfaceContainerHighest = p.sage
    )
}

private fun Color.compositeOn(background: Color) = Color(
    red = red * alpha + background.red * (1 - alpha),
    green = green * alpha + background.green * (1 - alpha),
    blue = blue * alpha + background.blue * (1 - alpha))

private val LightScheme = scheme(LightPalette)
private val DarkScheme = scheme(DarkPalette)

@Composable
fun SP500AuthTheme(content: @Composable () -> Unit) {
    val dark = isAppInDarkTheme()
    val palette = if (dark) DarkPalette else LightPalette
    // Published before the content is composed, so every colour read below already uses this palette.
    if (FindScore.current !== palette) FindScore.current = palette
    MaterialTheme(colorScheme = if (dark) DarkScheme else LightScheme, typography = Typography, content = content)
}
