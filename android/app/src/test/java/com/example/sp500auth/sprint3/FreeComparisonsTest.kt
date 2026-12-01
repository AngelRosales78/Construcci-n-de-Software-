package com.example.sp500auth.sprint3

import com.example.sp500auth.data.repository.AccessInfo
import com.example.sp500auth.data.repository.ComparisonUsage
import com.example.sp500auth.data.repository.ServerPlanFeature
import com.example.sp500auth.data.repository.ServerPlans
import com.example.sp500auth.data.repository.toPlans
import com.example.sp500auth.data.repository.freeComparisons
import com.example.sp500auth.data.repository.freeComparisonsText
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.Instant

class FreeComparisonsTest {
    private val fresh = Instant.now().plusSeconds(300).toString()
    private fun free(remaining: Int, limit: Int = 3) = AccessInfo(schema_version = "subscription-v1", owner_id = "1", plan = "free",
        active = true, features = emptyList(), valid_until = fresh,
        comparison_usage = ComparisonUsage("free", limit, limit - remaining, remaining, null))

    @Test fun freeAccountWithUsageIsAllowedAndProIsNot() {
        assertNotNull(freeComparisons(free(2)))
        val pro = free(2).copy(plan = "pro", features = listOf("compare"), comparison_usage = ComparisonUsage("pro", null, null, null, null))
        assertNull(freeComparisons(pro))
        assertNull(freeComparisons(free(2).copy(valid_until = "2000-01-01T00:00:00Z")))
        assertNull(freeComparisons(free(2).copy(comparison_usage = null)))
    }

    @Test fun textCountsDownAndInvitesToProWhenExhausted() {
        assertEquals("Plan Free: te quedan 3 de 3 comparaciones hoy.", freeComparisonsText(free(3).comparison_usage!!))
        assertEquals("Plan Free: te queda 1 de 3 comparaciones hoy.", freeComparisonsText(free(1).comparison_usage!!))
        assertEquals("Usaste tus 3 comparaciones gratuitas de hoy. Se renuevan a medianoche.", freeComparisonsText(free(0).comparison_usage!!))
        assertEquals("El plan Free no incluye comparaciones.", freeComparisonsText(free(0, 0).comparison_usage!!))
    }

    @Test fun planScreenShowsTheDailyFreeComparisons() {
        val rows = listOf(ServerPlanFeature("Fichas", true, true),
            ServerPlanFeature("Comparador, rendimiento y conclusión de dos empresas", false, true),
            ServerPlanFeature("PDF comparativo", false, true))
        fun comparator(server: ServerPlans, plan: String) = server.toPlans().plans!!.first { it.id == plan }.features!![1]

        val withLimit = ServerPlans(features = rows, free_daily_comparisons = 3)
        assertEquals(true, comparator(withLimit, "free").included)
        assertEquals("Comparador, rendimiento y conclusión de dos empresas: 3 comparaciones al día", comparator(withLimit, "free").label)
        assertEquals("Comparador, rendimiento y conclusión de dos empresas, sin límite", comparator(withLimit, "pro").label)
        assertEquals(false, withLimit.toPlans().plans!!.first { it.id == "free" }.features!![2].included)
        assertEquals(false, comparator(ServerPlans(features = rows, free_daily_comparisons = 0), "free").included)
    }
}
