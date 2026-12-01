package com.example.sp500auth.data.repository

import com.example.sp500auth.data.api.AccountBinding
import com.example.sp500auth.util.Resource
import retrofit2.Response
import retrofit2.http.*
import java.time.Instant
import javax.inject.Inject

data class AccessInfo(val schema_version: String? = null, val owner_id: String? = null, val plan: String? = null,
    val active: Boolean? = null, val features: List<String?>? = null, val valid_until: String? = null,
    // HU11_04: billing period of a paid plan. valid_until only says how long this answer may be trusted.
    val grant_origin: String? = null, val period_start: String? = null, val period_end: String? = null,
    val auto_renew: Boolean? = null, val cancelled_at: String? = null, val price: String? = null, val currency: String? = null,
    // Shared server: end of the paid period.
    val expires_at: String? = null,
    // Free plan: comparisons left today (limit and remaining are null with Pro).
    val comparison_usage: ComparisonUsage? = null)
data class ComparisonUsage(val plan: String? = null, val limit: Int? = null, val used: Int? = null,
    val remaining: Int? = null, val resets_at: String? = null)
/** A Free account may compare a few pairs a day; the server counts them. */
fun freeComparisons(info: AccessInfo): ComparisonUsage? = info.comparison_usage?.takeIf {
    accessFresh(info) && !canCompare(info) && it.plan == "free" && it.limit != null && it.remaining != null }
fun freeComparisonsText(usage: ComparisonUsage): String {
    val limit = usage.limit ?: 0; val left = (usage.remaining ?: 0).coerceIn(0, limit)
    return when {
        limit == 0 -> "El plan Free no incluye comparaciones."
        left == 0 -> "Usaste tus $limit comparaciones gratuitas de hoy. Se renuevan a medianoche."
        left == 1 -> "Plan Free: te queda 1 de $limit comparaciones hoy."
        else -> "Plan Free: te quedan $left de $limit comparaciones hoy."
    }
}
fun accessFresh(info: AccessInfo): Boolean = try { Instant.parse(info.valid_until).isAfter(Instant.now()) } catch (_: Exception) { false }
fun canCompare(info: AccessInfo) = accessFresh(info) && info.plan == "pro" && info.active == true && "compare" in info.features.orEmpty()
interface AccessApi { @GET("user/subscription/") suspend fun get(@Header("Authorization") token: String, @Tag account: AccountBinding): Response<AccessInfo> }
interface AccessSource { fun owner(): String?; suspend fun load(): Resource<AccessInfo> }
class AccessRepository @Inject constructor(private val remote: ScopedRemote) : AccessSource {
    private val api = remote.retrofit.create(AccessApi::class.java)
    override fun owner() = remote.owner()
    override suspend fun load() = remote.call({ data: AccessInfo, owner -> data.schema_version == "subscription-v1" && data.owner_id == owner && data.plan in setOf("free","pro") && data.active != null && data.features != null && accessFresh(data) }) { token, account -> api.get(token,account) }.let { if (it is Resource.Success) Resource.Success(normalizedAccess(it.successData)) else it }
}
