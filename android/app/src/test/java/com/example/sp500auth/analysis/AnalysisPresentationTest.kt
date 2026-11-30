package com.example.sp500auth.analysis

import com.example.sp500auth.data.api.models.*
import com.example.sp500auth.ui.analysis.*
import org.junit.Assert.*
import org.junit.Test

class AnalysisPresentationTest {
    private fun metric(id: String, value: String?, shown: String, unit: String = "ratio", status: String = "available") =
        PillarMetric(id = id, label = id, status = status, value = value, display_value = shown, unit = unit)
    private fun report(vararg scores: Pair<String, String?>) = analysisFixture().let { base ->
        val notes = scores.toMap()
        base.copy(pillars = base.pillars!!.map { it.copy(score = PillarScore(if (notes[it.pillar_id] == null) "unavailable" else "available", notes[it.pillar_id])) })
    }

    @Test fun bandsFollowTheServerLimits() {
        assertEquals(ScoreBand.HIGH, bandOf(75f)); assertEquals(ScoreBand.MID, bandOf(74.9f)); assertEquals(ScoreBand.MID, bandOf(50f))
        assertEquals(ScoreBand.LOW, bandOf(49.9f)); assertEquals(ScoreBand.NONE, bandOf(null))
        assertNull(scoreOf(PillarScore("unavailable", "90"))); assertNull(scoreOf(PillarScore("available", "101"))); assertNull(scoreOf(null))
    }

    @Test fun verdictIsAShortCountFromTheNotes() {
        val mixed = report("liquidity" to "90", "solvency" to "80", "efficiency" to "60", "growth" to "20")
        assertEquals("2 de 4 pilares fuertes", headline(mixed)); assertEquals("1 por vigilar · 1 sin nota", subline(mixed))
        assertEquals(listOf("liquidity", "solvency"), pillarsIn(mixed, ScoreBand.HIGH)); assertEquals(listOf("profitability"), pillarsIn(mixed, ScoreBand.NONE))
        val full = report("liquidity" to "90", "profitability" to "76", "solvency" to "80", "efficiency" to "60", "growth" to "75")
        assertEquals("4 de 5 pilares fuertes", headline(full)); assertEquals("Ninguno débil", subline(full))
        assertEquals("Ningún pilar fuerte", headline(report("growth" to "10", "efficiency" to "20"))); assertEquals("2 por vigilar · 3 sin nota", subline(report("growth" to "10", "efficiency" to "20")))
        assertEquals("sin notas no se inventa una conclusión", "Sin notas suficientes", headline(report())); assertEquals("Sin notas suficientes", headline(analysisFixture()))
    }

    @Test fun plainMeaningKeepsTheServerFigureAndItsSign() {
        assertEquals("Tiene $1,31 por cada $1 que debe pagar pronto", plainMeaning(metric("current_ratio", "1.3100", "1,31")))
        assertEquals("Le quedan $12,50 de cada $100 que vende", plainMeaning(metric("net_margin", "12.5", "12,50", "percent")))
        assertEquals("Pierde $3,20 de cada $100 que vende", plainMeaning(metric("net_margin", "-3.2", "-3,20", "percent")))
        assertEquals("Sus ventas bajaron 4,00 % en un año", plainMeaning(metric("revenue_growth", "-4", "-4,00", "percent")))
        assertEquals("Sus resultados no cubren los intereses", plainMeaning(metric("interest_coverage", "-2", "-2,00")))
        assertNull("patrimonio negativo: la frase sería engañosa", plainMeaning(metric("liabilities_to_equity", "-2", "-2,00")))
        assertNull(plainMeaning(metric("roe", null, "No disponible", status = "unavailable"))); assertNull(plainMeaning(metric("otra", "1", "1,00")))
        allowedMetricIds.forEach { assertNotNull(it, plainMeaning(metric(it, "2", "2,00"))) }
    }

    @Test fun collapsedCardUsesTheFirstAvailableFigureAndOlderServersStillWork() {
        val section = AnalysisSection("liquidity", "texto", listOf("quick_ratio"), metrics = listOf(metric("current_ratio", null, "No disponible", status = "unavailable"), metric("quick_ratio", "0.9", "0,90")))
        assertEquals("quick_ratio", highlight(section)!!.id); assertEquals(1, missingCount(section))
        assertNull(highlight(AnalysisSection("liquidity", "texto"))); assertEquals(5, orderedSections(analysisFixture()).size)
    }

    @Test fun structuredMetricsOfAnotherPillarAreRejected() {
        val base = analysisFixture(); val request = AnalysisRequest(2024, "simple")
        fun with(id: String) = base.copy(pillars = base.pillars!!.map { if (it.pillar_id == "liquidity") it.copy(metrics = listOf(metric(id, "1", "1,00"))) else it })
        assertTrue(validAnalysis(with("current_ratio"), "MSFT", request)); assertFalse(validAnalysis(with("roe"), "MSFT", request))
    }
}
