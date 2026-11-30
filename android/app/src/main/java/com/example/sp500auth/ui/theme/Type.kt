package com.example.sp500auth.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.example.sp500auth.R

/** Manrope (OFL), a variable font: each weight selects its own instance of the same file. */
@OptIn(ExperimentalTextApi::class)
val Manrope = FontFamily(listOf(400, 500, 600, 700, 800).map { weight ->
    Font(R.font.manrope, FontWeight(weight), variationSettings = FontVariation.Settings(FontVariation.weight(weight)))
})

private fun style(size: Int, line: Int, weight: Int, spacing: Double = 0.0) =
    TextStyle(fontFamily = Manrope, fontWeight = FontWeight(weight), fontSize = size.sp, lineHeight = line.sp, letterSpacing = spacing.sp)

val Typography = Typography(
    displayLarge = style(46, 52, 800, -1.4),
    displayMedium = style(38, 44, 800, -1.1),
    displaySmall = style(32, 38, 800, -0.9),
    headlineLarge = style(28, 34, 800, -0.7),
    headlineMedium = style(25, 31, 700, -0.5),
    headlineSmall = style(22, 28, 700, -0.4),
    titleLarge = style(20, 26, 700, -0.3),
    titleMedium = style(16, 22, 700),
    titleSmall = style(14, 20, 700),
    bodyLarge = style(16, 24, 400),
    bodyMedium = style(14, 21, 400),
    bodySmall = style(12, 18, 400),
    labelLarge = style(14, 20, 600),
    labelMedium = style(12, 16, 600),
    labelSmall = style(11, 15, 700, 0.5)
)
