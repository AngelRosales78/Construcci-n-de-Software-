package com.example.sp500auth.ui.analysis

import com.example.sp500auth.data.api.models.AnalysisResponse
import com.example.sp500auth.data.api.models.AnalysisSection
import com.example.sp500auth.data.api.models.PillarMetric
import com.example.sp500auth.data.api.models.PillarScore
import com.example.sp500auth.ui.pillars.pillarLabels
import java.math.BigDecimal

/** Same limits the server uses for strengths (75 or more) and risks (below 50). */
enum class ScoreBand(val label: String) { HIGH("Fuerte"), MID("Aceptable"), LOW("Débil"), NONE("Sin nota") }

fun scoreOf(score: PillarScore?): Float? = score?.takeIf { it.status == "available" }?.value?.toFloatOrNull()?.takeIf { it in 0f..100f }

fun bandOf(value: Float?): ScoreBand = when {
    value == null -> ScoreBand.NONE
    value >= 75f -> ScoreBand.HIGH
    value < 50f -> ScoreBand.LOW
    else -> ScoreBand.MID
}

/** Pillars always in the same order, whatever the order of the answer. */
fun orderedSections(data: AnalysisResponse): List<AnalysisSection> =
    pillarLabels.keys.mapNotNull { id -> data.pillars.orEmpty().firstOrNull { it.pillar_id == id } }

fun pillarsIn(data: AnalysisResponse, band: ScoreBand): List<String> =
    orderedSections(data).filter { bandOf(scoreOf(it.score)) == band }.mapNotNull { it.pillar_id }

/** The verdict: a short count. The names are already in the chips below it. */
fun headline(data: AnalysisResponse): String {
    val scored = orderedSections(data).count { scoreOf(it.score) != null }
    val strong = pillarsIn(data, ScoreBand.HIGH).size
    return when {
        scored == 0 -> "Sin notas suficientes"
        strong == 0 -> "Ningún pilar fuerte"
        else -> "$strong de $scored pilares fuertes"
    }
}

fun subline(data: AnalysisResponse): String {
    val sections = orderedSections(data); val scored = sections.count { scoreOf(it.score) != null }
    val weak = pillarsIn(data, ScoreBand.LOW).size
    val watch = when { scored == 0 -> "Faltan datos del ejercicio para evaluarlo"; weak == 0 -> "Ninguno débil"; weak == 1 -> "1 por vigilar"; else -> "$weak por vigilar" }
    val missing = sections.size - scored
    return if (scored == 0 || missing == 0) watch else "$watch · $missing sin nota"
}

fun unitSuffix(unit: String?): String = when (unit) { "percent" -> " %"; "days" -> " días"; else -> "" }

fun available(metric: PillarMetric): Boolean = metric.status == "available" && !metric.display_value.isNullOrBlank()

/** What the figure means, in one short sentence. It only rewrites the server's value; it never computes another. */
fun plainMeaning(metric: PillarMetric): String? {
    if (!available(metric)) return null
    val value = metric.value?.let { runCatching { BigDecimal(it) }.getOrNull() } ?: return null
    val shown = metric.display_value!!.trim().removePrefix("-")
    val negative = value.signum() < 0
    return when (metric.id) {
        "current_ratio" -> "Tiene $$shown por cada $1 que debe pagar pronto"
        "quick_ratio" -> "Sin contar inventarios, $$shown por cada $1"
        "roe" -> if (negative) "Pierde $$shown por cada $100 de los accionistas" else "Gana $$shown por cada $100 de los accionistas"
        "roa" -> if (negative) "Pierde $$shown por cada $100 en activos" else "Gana $$shown por cada $100 en activos"
        "net_margin" -> if (negative) "Pierde $$shown de cada $100 que vende" else "Le quedan $$shown de cada $100 que vende"
        "liabilities_to_equity" -> if (negative) null else "Debe $$shown por cada $1 propio"
        "interest_coverage" -> if (negative) "Sus resultados no cubren los intereses" else "Sus resultados cubren $shown veces los intereses"
        "asset_turnover" -> "Vende $$shown por cada $1 en activos"
        "inventory_days" -> "Su inventario tarda $shown días en venderse"
        "revenue_growth" -> if (negative) "Sus ventas bajaron $shown % en un año" else "Sus ventas subieron $shown % en un año"
        "revenue_cagr_3y" -> if (negative) "Sus ventas bajaron $shown % al año en tres años" else "Sus ventas crecieron $shown % al año en tres años"
        else -> null
    }
}

/** The collapsed card shows one figure: the first one available. */
fun highlight(section: AnalysisSection): PillarMetric? = section.metrics.orEmpty().firstOrNull { available(it) }

fun missingCount(section: AnalysisSection): Int = section.metrics.orEmpty().count { it.status == "unavailable" }
