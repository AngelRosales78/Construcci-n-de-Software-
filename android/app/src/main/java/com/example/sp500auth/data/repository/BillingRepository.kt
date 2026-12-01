package com.example.sp500auth.data.repository

import com.example.sp500auth.data.api.AccountBinding
import com.example.sp500auth.util.Resource
import retrofit2.Response
import retrofit2.http.*
import javax.inject.Inject

/**
 * Epic 11 on the shared server (`plans/` and `user/subscription/` routes, provider legacy_demo).
 * Payments are simulated: the card form is validated on the phone and its digits never leave it;
 * the server only receives the request id and the simulated outcome. Responses are mapped to the
 * models the screens already use.
 */
data class PlanFeature(val id: String? = null, val label: String? = null, val included: Boolean? = null)
data class PlanInfo(val id: String? = null, val name: String? = null, val price: String? = null, val popular: Boolean? = null,
    val description: String? = null, val features: List<PlanFeature>? = null)
data class PlansInfo(val schema_version: String? = null, val currency: String? = null, val period: String? = null, val plans: List<PlanInfo>? = null)
data class InvoiceInfo(val number: String? = null, val transaction_id: String? = null, val kind: String? = null, val plan: String? = null,
    val amount: String? = null, val currency: String? = null, val card_brand: String? = null, val card_last4: String? = null,
    val period_start: String? = null, val period_end: String? = null, val created_at: String? = null,
    val emailed: Boolean? = null, val simulated: Boolean? = null)
data class InvoiceList(val schema_version: String? = null, val owner_id: String? = null, val results: List<InvoiceInfo>? = null)
data class PaymentRequest(val request_id: String, val card_number: String, val holder: String,
    val exp_month: Int, val exp_year: Int, val cvc: String)
data class PaymentResult(val schema_version: String? = null, val owner_id: String? = null,
    val invoice: InvoiceInfo? = null, val subscription: AccessInfo? = null)

// Shared-server payloads.
data class ServerPlanFeature(val label: String? = null, val free: Boolean? = null, val pro: Boolean? = null)
data class ServerPlans(val simulated: Boolean? = null, val amount: String? = null, val currency: String? = null,
    val duration_days: Int? = null, val features: List<ServerPlanFeature>? = null,
    val free_daily_comparisons: Int? = null)
data class ServerReceipt(val id: String? = null, val request_id: String? = null, val plan: String? = null, val outcome: String? = null,
    val amount: String? = null, val currency: String? = null, val duration_days: Int? = null, val starts_at: String? = null,
    val ends_at: String? = null, val created_at: String? = null, val email_status: String? = null, val simulated: Boolean? = null)
data class CheckoutBody(val request_id: String, val outcome: String = "approved")
data class CheckoutResult(val receipt: ServerReceipt? = null, val subscription: AccessInfo? = null)
data class SubscriptionHistory(val subscription: AccessInfo? = null, val receipts: List<ServerReceipt>? = null)

interface BillingApi {
    @GET("plans/") suspend fun plans(@Header("Authorization") token: String, @Tag account: AccountBinding): Response<ServerPlans>
    @POST("user/subscription/checkout/") suspend fun pay(@Header("Authorization") token: String, @Body body: CheckoutBody, @Tag account: AccountBinding): Response<CheckoutResult>
    @GET("user/subscription/history/") suspend fun history(@Header("Authorization") token: String, @Tag account: AccountBinding): Response<SubscriptionHistory>
    @GET("user/subscription/receipts/{id}/") suspend fun receipt(@Header("Authorization") token: String, @Path("id") id: String, @Tag account: AccountBinding): Response<ServerReceipt>
    @POST("user/subscription/cancel/") suspend fun cancel(@Header("Authorization") token: String, @Tag account: AccountBinding): Response<AccessInfo>
}

interface BillingSource {
    fun owner(): String?
    suspend fun plans(): Resource<PlansInfo>
    suspend fun pay(request: PaymentRequest): Resource<PaymentResult>
    suspend fun invoices(): Resource<InvoiceList>
    suspend fun invoice(number: String): Resource<InvoiceInfo>
    suspend fun cancel(reason: String, comment: String): Resource<AccessInfo>
}

internal fun validInvoice(invoice: InvoiceInfo?) = invoice != null && !invoice.number.isNullOrBlank() &&
    !invoice.transaction_id.isNullOrBlank() && invoice.amount?.toBigDecimalOrNull() != null && invoice.period_end != null
internal fun validSubscription(info: AccessInfo?, owner: String) = info != null && info.schema_version == "subscription-v1" &&
    info.owner_id == owner && info.plan in setOf("free", "pro") && info.active != null && info.features != null

internal fun ServerPlans.toPlans(): PlansInfo {
    val rows = features.orEmpty()
    val days = duration_days ?: 30
    val freeComparisons = free_daily_comparisons ?: 3
    fun plan(id: String, name: String, price: String?, popular: Boolean, description: String, included: (ServerPlanFeature) -> Boolean?) =
        PlanInfo(id, name, price, popular, description, rows.mapIndexed { index, row ->
            // El servidor limita el comparador de Free por día (comparison_limit); la fila compartida aún lo marca solo para Pro.
            if (row.label.orEmpty().startsWith("Comparador")) {
                val free = id == "free"
                when {
                    free && freeComparisons <= 0 -> PlanFeature("f$index", row.label, false)
                    free -> PlanFeature("f$index", "${row.label}: $freeComparisons ${if (freeComparisons == 1) "comparación" else "comparaciones"} al día", true)
                    else -> PlanFeature("f$index", "${row.label}, sin límite", included(row) == true)
                }
            } else PlanFeature("f$index", row.label, included(row) == true)
        })
    return PlansInfo("plans-v1", currency, "$days días", listOf(
        plan("free", "Free", "0", false, "Para empezar a explorar.") { it.free },
        plan("pro", "Pro", amount, true, "Pago simulado de $days días, sin cargo real.") { it.pro }))
}

/** Approved receipts become invoices; the card brand and last digits come from the phone's own form, never from the server. */
internal fun ServerReceipt.toInvoice(cardBrand: String? = null, last4: String? = null) = InvoiceInfo(
    number = id, transaction_id = request_id ?: id, kind = "subscription", plan = plan ?: "pro", amount = amount, currency = currency,
    card_brand = cardBrand, card_last4 = last4, period_start = starts_at, period_end = ends_at, created_at = created_at,
    emailed = email_status == "sent", simulated = simulated ?: true)

/** The shared server names the end of the paid period `expires_at`. */
internal fun normalizedAccess(info: AccessInfo) = info.copy(period_end = info.period_end ?: info.expires_at)

internal fun brandOf(digits: String) = when {
    digits.startsWith("4") -> "Visa"
    digits.take(2).toIntOrNull() in 51..55 -> "Mastercard"
    digits.startsWith("34") || digits.startsWith("37") -> "American Express"
    else -> "Tarjeta"
}

class BillingRepository @Inject constructor(private val remote: ScopedRemote) : BillingSource {
    private val api = remote.retrofit.create(BillingApi::class.java)
    override fun owner() = remote.owner()

    private fun <T : Any, R : Any> Resource<T>.mapTo(fallback: String, transform: (T) -> R): Resource<R> = when (this) {
        is Resource.Success -> Resource.Success(transform(successData))
        is Resource.Error -> Resource.Error(message ?: fallback)
        else -> Resource.Error(fallback)
    }

    override suspend fun plans() = remote.call({ data: ServerPlans, _ ->
        data.amount?.toBigDecimalOrNull() != null && !data.currency.isNullOrBlank() }) { t, a -> api.plans(t, a) }
        .mapTo("No se pudieron cargar los planes.") { it.toPlans() }

    override suspend fun pay(request: PaymentRequest): Resource<PaymentResult> {
        val digits = request.card_number.filter(Char::isDigit)
        var owner = ""
        return remote.call({ data: CheckoutResult, user -> owner = user
            data.receipt?.outcome == "approved" && validSubscription(data.subscription, user) }) { t, a -> api.pay(t, CheckoutBody(request.request_id), a) }
            .mapTo("No se pudo completar el pago simulado.") {
                PaymentResult("payment-v1", owner, it.receipt!!.toInvoice(brandOf(digits), digits.takeLast(4)), normalizedAccess(it.subscription!!))
            }
    }

    override suspend fun invoices(): Resource<InvoiceList> {
        var owner = ""
        return remote.call({ data: SubscriptionHistory, user -> owner = user
            data.receipts != null && validSubscription(data.subscription, user) }) { t, a -> api.history(t, a) }
            .mapTo("No se pudieron cargar los comprobantes.") { history ->
                InvoiceList("invoices-v1", owner, history.receipts.orEmpty().filter { it.outcome == "approved" }.map { it.toInvoice() })
            }
    }

    override suspend fun invoice(number: String) = remote.call({ data: ServerReceipt, _ ->
        data.id == number && data.outcome == "approved" }) { t, a -> api.receipt(t, number, a) }
        .mapTo("No se encontró el comprobante.") { it.toInvoice() }

    /** The shared server takes no body; the reason chosen on the phone is not sent. */
    override suspend fun cancel(reason: String, comment: String) = remote.call({ data: AccessInfo, owner ->
        validSubscription(data, owner) }) { t, a -> api.cancel(t, a) }
        .mapTo("No se pudo cancelar la renovación.") { normalizedAccess(it) }
}
