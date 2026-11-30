package com.example.sp500auth.ui.auth

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material3.*
import androidx.compose.material3.TabRowDefaults.tabIndicatorOffset
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavController
import com.example.sp500auth.ui.common.BrandHeader
import com.example.sp500auth.ui.common.Eyebrow
import com.example.sp500auth.ui.navigation.NavRoutes
import com.example.sp500auth.ui.theme.Manrope
import com.example.sp500auth.ui.theme.FindScore
import com.example.sp500auth.util.Resource
import com.example.sp500auth.util.biometric.BiometricAuthManager

/** Field colours shared by the access screens: white field, grey-green border, terracotta focus. */
@Composable
internal fun findScoreFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedContainerColor = FindScore.PaperWhite, unfocusedContainerColor = FindScore.PaperWhite,
    focusedBorderColor = FindScore.Terracotta, unfocusedBorderColor = FindScore.Field,
    focusedTextColor = FindScore.Ink, unfocusedTextColor = FindScore.Ink, cursorColor = FindScore.Terracotta,
    focusedPlaceholderColor = FindScore.InkSoft, unfocusedPlaceholderColor = FindScore.InkSoft)

@Composable
private fun FieldLabel(text: String) {
    Text(text, color = FindScore.Ink, style = MaterialTheme.typography.labelMedium, letterSpacing = 0.8.sp)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LoginScreen(
    navController: NavController? = null,
    viewModel: AuthViewModel? = null,
    onLoginSuccess: () -> Unit = {},
    onNavigateToRegister: () -> Unit = {},
    onForgotPassword: () -> Unit = {},
    onBiometricAuth: () -> Unit = {}
) {
    var usernameOrEmail by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var isPasswordVisible by remember { mutableStateOf(false) }

    val context = LocalContext.current

    val loginState = viewModel?.loginState
    LaunchedEffect(loginState) {
        if (loginState is Resource.Success) {
            onLoginSuccess()
            navController?.navigate(NavRoutes.Dashboard.route) {
                popUpTo(NavRoutes.Login.route) { inclusive = true }
            }
        }
    }
    fun launchBiometricPrompt() {
        if (viewModel?.biometricEnabled != true) {
            viewModel?.biometricError("Inicia sesión y activa la huella desde tu perfil.")
            return
        }
        BiometricAuthManager().authenticate(context,
            onSuccess = { viewModel.loginWithBiometrics() },
            onError = { viewModel.biometricError(it) },
            onFailed = { viewModel.biometricError("Huella no reconocida. Inténtalo de nuevo.") })
    }
    fun openRegister() {
        onNavigateToRegister()
        navController?.navigate(NavRoutes.Register.route)
    }
    fun openForgot() {
        onForgotPassword()
        navController?.navigate(NavRoutes.ForgotPassword.route)
    }

    Column(Modifier.fillMaxSize().background(FindScore.Paper).verticalScroll(rememberScrollState())) {
        // Forest-green hero, as the web's access page.
        Column(Modifier.fillMaxWidth().background(FindScore.Hero).statusBarsPadding().padding(horizontal = 24.dp, vertical = 28.dp),
            verticalArrangement = Arrangement.spacedBy(22.dp)) {
            BrandHeader(onDark = true)
            Eyebrow("Empresas en palabras claras", color = FindScore.HeroSoft)
            Text(buildAnnotatedString {
                withStyle(SpanStyle(fontWeight = FontWeight.ExtraBold)) { append("Entiende una empresa. ") }
                withStyle(SpanStyle(fontWeight = FontWeight.Normal, color = androidx.compose.ui.graphics.Color(0xFFD2E4DB))) { append("Pregunta lo que no entiendas.") }
            }, color = FindScore.HeroText, fontFamily = Manrope, fontSize = 30.sp, lineHeight = 37.sp, letterSpacing = (-0.8).sp)
        }

        Column(Modifier.fillMaxWidth().padding(16.dp).navigationBarsPadding().imePadding()) {
            Surface(color = FindScore.PaperWhite, shape = RoundedCornerShape(14.dp), border = BorderStroke(1.dp, FindScore.Rule)) {
                Column(Modifier.padding(horizontal = 20.dp, vertical = 24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Eyebrow("Continúa tu investigación")
                    Text("Bienvenido de nuevo.", style = MaterialTheme.typography.headlineLarge, color = FindScore.Ink)
                    Text("Ingresa a tu cuenta para explorar empresas y retomar tus análisis.", color = FindScore.InkSoft,
                        style = MaterialTheme.typography.bodyMedium)
                    Spacer(Modifier.height(6.dp))

                    // Tabs: the active one is underlined in terracotta.
                    TabRow(selectedTabIndex = 0, containerColor = FindScore.PaperWhite, contentColor = FindScore.Terracotta,
                        indicator = { positions -> TabRowDefaults.SecondaryIndicator(Modifier.tabIndicatorOffset(positions[0]), height = 3.dp, color = FindScore.Terracotta) },
                        divider = { HorizontalDivider(color = FindScore.Rule) }) {
                        Tab(selected = true, onClick = {}, text = { Text("Iniciar sesión", fontWeight = FontWeight.SemiBold) },
                            selectedContentColor = FindScore.Terracotta)
                        Tab(selected = false, onClick = ::openRegister, text = { Text("Crear cuenta", fontWeight = FontWeight.SemiBold) },
                            unselectedContentColor = FindScore.Ink)
                    }
                    Spacer(Modifier.height(10.dp))

                    FieldLabel("USUARIO O CORREO")
                    OutlinedTextField(
                        value = usernameOrEmail,
                        onValueChange = { usernameOrEmail = it },
                        modifier = Modifier.fillMaxWidth(),
                        placeholder = { Text("Tu nombre de usuario") },
                        colors = findScoreFieldColors(),
                        shape = RoundedCornerShape(10.dp),
                        singleLine = true
                    )
                    Spacer(Modifier.height(6.dp))
                    FieldLabel("CONTRASEÑA")
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        modifier = Modifier.fillMaxWidth(),
                        placeholder = { Text("Tu contraseña") },
                        trailingIcon = {
                            TextButton(onClick = { isPasswordVisible = !isPasswordVisible }) {
                                Text(if (isPasswordVisible) "Ocultar" else "Mostrar", color = FindScore.Terracotta,
                                    style = MaterialTheme.typography.labelMedium)
                            }
                        },
                        visualTransformation = if (isPasswordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                        colors = findScoreFieldColors(),
                        shape = RoundedCornerShape(10.dp),
                        singleLine = true
                    )

                    if (loginState is Resource.Error) LoginNotice(loginState.message ?: "No se pudo acceder")
                    if (viewModel?.logoutState is Resource.Error) LoginNotice(viewModel.logoutState.message ?: "Cierre local realizado")
                    Spacer(Modifier.height(8.dp))

                    Button(
                        onClick = { viewModel?.login(usernameOrEmail.trim(), password) },
                        enabled = loginState !is Resource.Loading,
                        modifier = Modifier.fillMaxWidth().height(52.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = FindScore.Terracotta, contentColor = FindScore.OnAccent),
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(if (loginState is Resource.Loading) "Validando…" else "Iniciar sesión", fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
                    }

                    // Biometric login never navigates on cancellation or failure.
                    OutlinedButton(
                        enabled = loginState !is Resource.Loading,
                        onClick = {
                            onBiometricAuth()
                            launchBiometricPrompt()
                        },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(8.dp),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = FindScore.Ink),
                        border = BorderStroke(1.dp, FindScore.Field)
                    ) {
                        Icon(Icons.Default.Fingerprint, contentDescription = "Huella", modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Acceso con Huella Dactilar", fontWeight = FontWeight.SemiBold)
                    }
                    if (viewModel?.biometricEnabled != true) {
                        Text("Para activar la huella: inicia sesión y entra en Mi cuenta → Acceso por huella.",
                            color = FindScore.InkSoft, style = MaterialTheme.typography.bodySmall)
                    }

                    Spacer(Modifier.height(6.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("¿Olvidaste tu contraseña?", color = FindScore.Terracotta, style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.clickable(onClick = ::openForgot).padding(vertical = 8.dp))
                        Text("  |  ", color = FindScore.InkSoft, style = MaterialTheme.typography.bodySmall)
                        Text("Crear cuenta", color = FindScore.Terracotta, style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.clickable(onClick = ::openRegister).padding(vertical = 8.dp))
                    }
                }
            }
            Spacer(Modifier.height(14.dp))
            Text("Tu sesión se valida con el servidor · Información financiera con contexto.", color = FindScore.InkSoft,
                style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(horizontal = 4.dp))
        }
    }
}

/** Error notice as on the web: pale background and a red left rule. */
@Composable
private fun LoginNotice(text: String) {
    Row(Modifier.fillMaxWidth().padding(top = 8.dp).height(IntrinsicSize.Min)
        .background(MaterialTheme.colorScheme.errorContainer, RoundedCornerShape(7.dp))) {
        Box(Modifier.width(3.dp).fillMaxHeight().background(MaterialTheme.colorScheme.error))
        Text(text, color = MaterialTheme.colorScheme.onErrorContainer, style = MaterialTheme.typography.bodyMedium,
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp))
    }
}
