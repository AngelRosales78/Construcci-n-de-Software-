package com.example.sp500auth.data.api.models

/** Proposed Android contract. Only server-validated explanations can be displayed. */
data class AnalysisRequest(val fiscal_year: Int,val level: String)
data class AnalysisValidation(val status: String? = null,val checked_at: String? = null)
/** score, metrics and explanation are optional: an older server only sends the paragraph. */
data class AnalysisSection(val pillar_id: String? = null,val text: String? = null,val metric_ids: List<String>? = null,
    val score: PillarScore? = null,val metrics: List<PillarMetric>? = null,val explanation: String? = null)
data class AnalysisPoint(val text: String? = null,val metric_ids: List<String>? = null)
data class AnalysisSource(val label: String? = null,val url: String? = null)
data class AnalysisResponse(val schema_version: String? = null,val ticker: String? = null,
    val fiscal_year: Int? = null,val level: String? = null,val metrics_version: String? = null,
    val data_as_of: String? = null,val generated_at: String? = null,val period: FiscalPeriod? = null,
    val validation: AnalysisValidation? = null,val summary: List<String>? = null,
    val pillars: List<AnalysisSection>? = null,val strengths: List<AnalysisPoint>? = null,
    val risks: List<AnalysisPoint>? = null,val sources: List<AnalysisSource>? = null, val generation_mode: String? = null,
    val generation_notice: String? = null, val provider: String? = null, val overall_score: PillarScore? = null)
