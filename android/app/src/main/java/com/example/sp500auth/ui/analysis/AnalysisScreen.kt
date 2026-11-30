package com.example.sp500auth.ui.analysis

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.TrendingUp
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavController
import com.example.sp500auth.data.api.models.AnalysisResponse
import com.example.sp500auth.data.api.models.AnalysisSection
import com.example.sp500auth.data.api.models.PillarMetric
import com.example.sp500auth.ui.common.*
import com.example.sp500auth.ui.pillars.pillarLabels
import com.example.sp500auth.util.Resource

private val pillarIcons = mapOf("liquidity" to Icons.Default.WaterDrop, "profitability" to Icons.Default.Payments,
    "solvency" to Icons.Default.Shield, "efficiency" to Icons.Default.Speed, "growth" to Icons.AutoMirrored.Filled.TrendingUp)

private fun bandColor(band: ScoreBand): Color = when (band) {
    ScoreBand.HIGH -> AppColors.Green
    ScoreBand.MID -> AppColors.Amber
    ScoreBand.LOW -> AppColors.Red
    ScoreBand.NONE -> AppColors.Muted
}

@Composable
fun AnalysisScreen(nav: NavController, ticker: String, year: Int, vm: AnalysisViewModel = hiltViewModel()) {
    LaunchedEffect(ticker, year) { vm.load(ticker, year) }
    Column(Modifier.fillMaxSize().background(AppColors.Background).statusBarsPadding().navigationBarsPadding()
        .verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        ScreenHeader("Informe FY$year", ticker, { nav.popBackStack() }, ticker)
        LevelToggle(vm.requestedLevel, vm.state !is Resource.Loading) { vm.load(ticker, year, it) }
        val data = vm.lastValid
        val state = vm.state
        if (state is Resource.Loading) LoadingCard(data != null)
        if (state is Resource.Error) ErrorCard(state.message.orEmpty()) { vm.load(ticker, year) }
        if (data != null) {
            if (data.level != vm.requestedLevel && state !is Resource.Loading)
                Text("Se muestra el informe ${if (data.level == "simple") "sencillo" else "técnico"}, el último válido.",
                    style = MaterialTheme.typography.bodySmall, color = AppColors.Muted)
            AnalysisReport(data)
        } else if (state !is Resource.Loading && state !is Resource.Error)
            Text("Análisis no disponible. La app no genera una respuesta de ejemplo.", color = AppColors.Muted)
    }
}

/** Verdict first, then five collapsed pillars; the legal and technical text stays one tap away. */
@Composable
internal fun AnalysisReport(data: AnalysisResponse) {
    var open by rememberSaveable(data.ticker, data.fiscal_year) { mutableStateOf<String?>(null) }
    var details by rememberSaveable { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        VerdictCard(data, onInfo = { details = true }, onPillar = { open = it })
        orderedSections(data).forEach { section ->
            PillarCard(section, data.level == "technical", data.generation_mode == "ai", open == section.pillar_id) {
                open = if (open == section.pillar_id) null else section.pillar_id
            }
        }
        OutlinedButton(onClick = { details = true }, modifier = Modifier.fillMaxWidth()) {
            Icon(Icons.Default.Info, null, Modifier.size(18.dp)); Spacer(Modifier.width(8.dp)); Text("Fuentes y detalles del informe")
        }
        Text("Nota académica del proyecto. No es una recomendación de inversión.", style = MaterialTheme.typography.labelSmall,
            color = AppColors.Muted, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
    }
    if (details) DetailsSheet(data) { details = false }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun VerdictCard(data: AnalysisResponse, onInfo: () -> Unit, onPillar: (String) -> Unit) {
    val overall = scoreOf(data.overall_score)
    val strong = pillarsIn(data, ScoreBand.HIGH); val weak = pillarsIn(data, ScoreBand.LOW)
    AppCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            if (data.generation_mode == "ai") StatusPill("✦ Con IA local", AppColors.Green) else StatusPill("Automático · sin IA", AppColors.Muted)
            Spacer(Modifier.weight(1f))
            IconButton(onClick = onInfo) { Icon(Icons.Default.Info, "Detalles del informe", tint = AppColors.Muted) }
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            ScoreRing(overall, data.overall_score?.display_value)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(headline(data), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Text(subline(data), style = MaterialTheme.typography.bodyMedium, color = AppColors.Muted)
            }
        }
        if (strong.isNotEmpty() || weak.isNotEmpty()) {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                strong.forEach { SignalChip(it, ScoreBand.HIGH, onPillar) }
                weak.forEach { SignalChip(it, ScoreBand.LOW, onPillar) }
            }
        }
    }
}

@Composable
private fun SignalChip(id: String, band: ScoreBand, onPillar: (String) -> Unit) {
    val color = bandColor(band); val name = pillarLabels[id].orEmpty()
    Surface(onClick = { onPillar(id) }, color = color.copy(alpha = .14f), shape = RoundedCornerShape(50),
        modifier = Modifier.heightIn(min = 36.dp).semantics { contentDescription = "$name: ${if (band == ScoreBand.HIGH) "fortaleza" else "a vigilar"}. Ver detalle" }) {
        Row(Modifier.padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Icon(if (band == ScoreBand.HIGH) Icons.Default.CheckCircle else Icons.Default.Warning, null, Modifier.size(16.dp), tint = color)
            Text(name, color = color, style = MaterialTheme.typography.labelLarge)
        }
    }
}

@Composable
private fun ScoreRing(value: Float?, shown: String?) {
    val color = bandColor(bandOf(value))
    val sweep by animateFloatAsState((value ?: 0f) / 100f * 360f, tween(700), label = "score")
    Box(Modifier.size(92.dp).clearAndSetSemantics {
        contentDescription = if (value == null) "Puntaje general no disponible" else "Puntaje general $shown de 100"
    }, contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize().padding(5.dp)) {
            val stroke = Stroke(9.dp.toPx(), cap = StrokeCap.Round)
            drawArc(AppColors.Line, -90f, 360f, false, Offset.Zero, Size(size.width, size.height), style = stroke)
            if (value != null) drawArc(color, -90f, sweep, false, Offset.Zero, Size(size.width, size.height), style = stroke)
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value?.let { Math.round(it).toString() } ?: "—", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = color)
            Text(if (value == null) "sin nota" else "de 100", style = MaterialTheme.typography.labelSmall, color = AppColors.Muted)
        }
    }
}

@Composable
private fun PillarCard(section: AnalysisSection, technical: Boolean, ai: Boolean, open: Boolean, onToggle: () -> Unit) {
    val value = scoreOf(section.score); val band = bandOf(value); val color = bandColor(band)
    val name = pillarLabels[section.pillar_id] ?: "Pilar"
    val summary = highlight(section)?.let { metric ->
        if (technical) "${metric.label}: ${metric.display_value}${unitSuffix(metric.unit)}" else plainMeaning(metric) ?: "${metric.label}: ${metric.display_value}${unitSuffix(metric.unit)}"
    }
    Surface(shape = RoundedCornerShape(12.dp), color = AppColors.Panel, modifier = Modifier.fillMaxWidth()) {
        Column {
            Row(Modifier.fillMaxWidth().clickable(onClickLabel = if (open) "Ocultar detalle" else "Ver detalle", onClick = onToggle)
                .semantics { stateDescription = if (open) "Abierto" else "Cerrado" }.padding(14.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                IconBadge(pillarIcons[section.pillar_id] ?: Icons.Default.Analytics, color)
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(name, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                        Text(if (value == null) band.label else "${Math.round(value)} · ${band.label}", color = color, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                    }
                    if (value != null) Box(Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(50)).background(AppColors.Line)) {
                        Box(Modifier.fillMaxWidth((value / 100f).coerceIn(.02f, 1f)).fillMaxHeight().clip(RoundedCornerShape(50)).background(color))
                    }
                    if (!open && summary != null) Text(summary, style = MaterialTheme.typography.bodySmall, color = AppColors.Muted)
                }
                Icon(if (open) Icons.Default.ExpandLess else Icons.Default.ExpandMore, null, tint = AppColors.Muted)
            }
            AnimatedVisibility(open) { PillarDetail(section, technical, ai) }
        }
    }
}

@Composable
private fun IconBadge(icon: ImageVector, color: Color) {
    Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(color.copy(alpha = .14f)), contentAlignment = Alignment.Center) {
        Icon(icon, null, Modifier.size(22.dp), tint = color)
    }
}

@Composable
private fun PillarDetail(section: AnalysisSection, technical: Boolean, ai: Boolean) {
    Column(Modifier.padding(start = 14.dp, end = 14.dp, bottom = 14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        val metrics = section.metrics.orEmpty()
        // An older server only sends the paragraph.
        if (metrics.isEmpty()) Text(section.text.orEmpty(), style = MaterialTheme.typography.bodyMedium)
        metrics.filter { available(it) }.forEach { MetricRow(it, technical) }
        val missing = metrics.filterNot { available(it) }
        if (technical) missing.forEach { metric ->
            Text("${metric.label}: ${metric.explanation ?: "No disponible."}", style = MaterialTheme.typography.bodySmall, color = AppColors.Muted)
        } else if (missing.isNotEmpty())
            Text(if (missing.size == 1) "1 indicador sin datos suficientes o no aplicable." else "${missing.size} indicadores sin datos suficientes o no aplicables.",
                style = MaterialTheme.typography.bodySmall, color = AppColors.Muted)
        if (ai && !section.explanation.isNullOrBlank()) Surface(color = AppColors.Green.copy(alpha = .08f), shape = RoundedCornerShape(12.dp)) {
            Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("✦ Qué mide, según la IA", style = MaterialTheme.typography.labelMedium, color = AppColors.Green, fontWeight = FontWeight.Bold)
                Text(section.explanation, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
private fun MetricRow(metric: PillarMetric, technical: Boolean) {
    Surface(color = AppColors.Inner, shape = RoundedCornerShape(12.dp)) {
        Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                val meaning = if (technical) metric.formula_display else plainMeaning(metric)
                Text(metric.label.orEmpty(), style = MaterialTheme.typography.labelMedium, color = AppColors.Muted)
                if (meaning != null) Text(meaning, style = MaterialTheme.typography.bodySmall)
            }
            Text("${metric.display_value}${unitSuffix(metric.unit)}", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun LoadingCard(keepsReport: Boolean) = AppCard {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        CircularProgressIndicator(Modifier.size(26.dp), color = AppColors.Green, strokeWidth = 3.dp)
        Column(Modifier.weight(1f)) {
            Text("Preparando el informe…", fontWeight = FontWeight.SemiBold)
            Text(if (keepsReport) "Mientras tanto puedes ver el anterior." else "La primera vez puede tardar alrededor de medio minuto.", style = MaterialTheme.typography.bodySmall, color = AppColors.Muted)
        }
    }
}

@Composable
private fun ErrorCard(message: String, onRetry: () -> Unit) = AppCard {
    Text(message, color = AppColors.Red)
    Button(onClick = onRetry) { Text("Reintentar") }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DetailsSheet(data: AnalysisResponse, onClose: () -> Unit) {
    ModalBottomSheet(onDismissRequest = onClose, containerColor = AppColors.Panel, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
        Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 28.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Detalles del informe", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            data.generation_notice?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
            data.summary.orEmpty().forEach { Text(it, style = MaterialTheme.typography.bodySmall, color = AppColors.Muted) }
            HorizontalDivider(color = AppColors.Line)
            DetailLine("Periodo", "${data.period?.start} a ${data.period?.end}")
            DetailLine("Datos al", data.data_as_of.orEmpty())
            DetailLine("Metodología", data.metrics_version.orEmpty())
            data.provider?.let { DetailLine("Motor de IA", it) }
            DetailLine("Comprobación", if (data.validation?.status == "passed") "Superada" else data.validation?.status.orEmpty())
            DetailLine("Generado", data.generated_at.orEmpty().take(16).replace('T', ' '))
            HorizontalDivider(color = AppColors.Line)
            Text("Fuentes", fontWeight = FontWeight.Bold)
            data.sources.orEmpty().forEach { SourceLink(it.url, it.label ?: it.url) }
        }
    }
}

@Composable
private fun DetailLine(label: String, value: String) = Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
    Text(label, style = MaterialTheme.typography.bodySmall, color = AppColors.Muted)
    Text(value, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.End, modifier = Modifier.weight(1f))
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun LevelToggle(level: String?, enabled: Boolean, onLevel: (String) -> Unit) {
    val levels = listOf("simple" to "Sencillo", "technical" to "Técnico")
    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
        levels.forEachIndexed { index, (value, label) ->
            SegmentedButton(selected = level == value, onClick = { onLevel(value) }, enabled = enabled,
                colors = SegmentedButtonDefaults.colors(activeContainerColor = AppColors.Green.copy(alpha = .18f), activeContentColor = AppColors.Green,
                    activeBorderColor = AppColors.Line, inactiveBorderColor = AppColors.Line, inactiveContainerColor = Color.Transparent),
                shape = SegmentedButtonDefaults.itemShape(index, levels.size)) { Text(label) }
        }
    }
}
