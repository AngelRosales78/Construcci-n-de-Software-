package com.example.sp500auth.ui.sprint3

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.*
import androidx.navigation.NavController
import com.example.sp500auth.data.repository.*
import com.example.sp500auth.ui.common.AppColors
import kotlinx.coroutines.delay

@Composable fun AccessObserver(vm: AccessViewModel) {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    DisposableEffect(lifecycle,vm) {
        val observer = LifecycleEventObserver { _, event -> if (event == Lifecycle.Event.ON_RESUME) vm.load() }
        lifecycle.addObserver(observer); onDispose { lifecycle.removeObserver(observer) }
    }
}

/**
 * Pro always passes. With [allowFree], a Free account also passes and sees how many comparisons it has
 * left today; the server enforces the limit. Without it (the comparison PDF) Free sees the Pro preview.
 */
@Composable fun ComparisonAccessGate(nav: NavController, vm: AccessViewModel = hiltViewModel(), allowFree: Boolean = false,
                                     content: @Composable () -> Unit) {
    AccessObserver(vm)
    var tick by remember { mutableStateOf(0) }
    LaunchedEffect(vm.state) { while (true) { delay(1000); tick++ } }
    @Suppress("UNUSED_VARIABLE") val clock = tick
    Column(Modifier.fillMaxSize()) {
    RemoteContent(vm.state, vm::load) { info ->
        val free = freeComparisons(info)
        if (canCompare(info)) content()
        else if (allowFree && free != null) Column(Modifier.fillMaxSize()) {
            Box(Modifier.weight(1f)) { content() }
            FreeComparisonsBanner(free) { nav.navigate("plans") }
        }
        else if (accessFresh(info)) PlanPreview({ nav.navigate("plans") }, { nav.popBackStack() })
        else { Text("El permiso venció. Vuelve a verificar tu plan."); TextButton(onClick = vm::load) { Text("Verificar acceso") } }
    }
    if (vm.state is com.example.sp500auth.util.Resource.Error) TextButton(onClick = { nav.popBackStack() }) { Text("Volver") }
    }
}

/** Free plan strip: comparisons left today and the way to Pro. */
@Composable fun FreeComparisonsBanner(usage: ComparisonUsage, onPlans: () -> Unit) {
    val exhausted = (usage.remaining ?: 0) <= 0
    val tone = if (exhausted) AppColors.Accent else AppColors.Green
    Surface(Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 16.dp, vertical = 8.dp),
        color = tone.copy(alpha = .10f), shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, tone.copy(alpha = .35f))) {
        Row(Modifier.padding(start = 14.dp, end = 6.dp, top = 6.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(freeComparisonsText(usage), Modifier.weight(1f), color = AppColors.Ink,
                style = MaterialTheme.typography.bodyMedium, fontWeight = if (exhausted) FontWeight.SemiBold else FontWeight.Normal)
            TextButton(onClick = onPlans) { Text(if (exhausted) "Pasar a Pro" else "Ver Pro", color = AppColors.Accent, fontWeight = FontWeight.SemiBold) }
        }
    }
}
