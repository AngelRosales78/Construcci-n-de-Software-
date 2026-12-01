"""
Custom User model for the S&P 500 platform.

Uses AbstractUser to extend the default Django user with additional
financial platform fields while leveraging the robust built-in
authentication backend.
"""
from django.contrib.auth.models import AbstractUser
from django.conf import settings
from django.db import models
import uuid
from django.utils import timezone
from .monitoring_models import AITariff, AIUsage, ProviderBudget, BudgetWindow, SystemErrorLog, AIPlanPolicy, AIInteraction
from django.core.validators import MinValueValidator
from decimal import Decimal
from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVector
from django.utils.translation import gettext_lazy as _


class User(AbstractUser):
    """
    Custom user model extending Django's AbstractUser.

    Additional fields specific to the financial platform:
    - phone_number: Optional contact number
    - user_type: Distinguishes between 'retail' and 'institutional' accounts
    - is_verified: Email verification flag
    - last_login_ip: Track login source for security
    - created_at: Timestamp for user lifecycle tracking
    - updated_at: Timestamp for last modification
    """
    USER_TYPE_CHOICES = (
        ('retail', _('Retail Investor')),
        ('institutional', _('Institutional Investor')),
    )

    phone_number = models.CharField(_('phone number'), max_length=20, blank=True, default='')
    user_type = models.CharField(
        _('user type'),
        max_length=20,
        choices=USER_TYPE_CHOICES,
        default='retail'
    )
    is_verified = models.BooleanField(_('email verified'), default=False)
    last_login_ip = models.GenericIPAddressField(_('last login IP'), blank=True, null=True)
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    updated_at = models.DateTimeField(_('updated at'), auto_now=True)
    session_version = models.PositiveBigIntegerField(default=0)
    blocked_reason = models.CharField(max_length=240, blank=True, default='')

    class Meta:
        db_table = 'auth_user'
        verbose_name = _('user')
        verbose_name_plural = _('users')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.username} ({self.get_user_type_display()})"


class AccountPlan(models.Model):
    """Acceso administrativo o de suscripción simulada."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='account_plan')
    plan = models.CharField(max_length=8, choices=[('free', 'Free'), ('pro', 'Pro')], default='free')
    active = models.BooleanField(default=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    auto_renew = models.BooleanField(default=False)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    source_transaction = models.ForeignKey('SubscriptionTransaction', null=True, blank=True, on_delete=models.SET_NULL, related_name='+')


class UserAvatar(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='avatar')
    url = models.CharField(max_length=250, default='/api/v1/auth/profile/avatar/')
    content = models.BinaryField()
    sha256 = models.CharField(max_length=64)
    updated_at = models.DateTimeField(auto_now=True)


class AdministrationEvent(models.Model):
    actor = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='administration_actions')
    subject = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='administration_events')
    action = models.CharField(max_length=40)
    changes = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class SubscriptionTransaction(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, null=True, on_delete=models.SET_NULL)
    request_id = models.UUIDField()
    outcome = models.CharField(max_length=10, choices=[('approved', 'Aprobada'), ('declined', 'Rechazada')])
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3)
    duration_days = models.PositiveIntegerField()
    starts_at = models.DateTimeField(null=True)
    ends_at = models.DateTimeField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    email_status = models.CharField(max_length=12, default='pending')

    class Meta:
        ordering = ['-created_at', '-id']
        constraints = [models.UniqueConstraint(fields=['user', 'request_id'], name='subscription_operation_unique')]


class PaymentOrder(models.Model):
    """Checkout Pro de prueba; no almacena tarjetas ni respuestas completas del proveedor."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, null=True, on_delete=models.SET_NULL)
    request_id = models.UUIDField()
    status = models.CharField(max_length=20, default='new')
    provider_id = models.CharField(max_length=80, null=True, blank=True, unique=True)
    checkout_url = models.URLField(max_length=500, blank=True)
    seller_id = models.CharField(max_length=40)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default='PEN')
    duration_days = models.PositiveIntegerField()
    checkout_payload = models.JSONField(default=dict)
    notification_verified_at = models.DateTimeField(null=True, blank=True)
    receipt = models.OneToOneField(SubscriptionTransaction, null=True, blank=True, on_delete=models.SET_NULL, related_name='payment_order')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user','request_id'], name='payment_request_unique'),
            models.UniqueConstraint(fields=['user'], condition=models.Q(status__in=['new','ready','pending','review']), name='payment_open_user_unique')]
        ordering = ['-created_at','-id']


class PersonalState(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    version = models.PositiveBigIntegerField(default=0)


class FavoriteTag(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    name = models.CharField(max_length=40)
    normalized_name = models.CharField(max_length=160)
    color = models.CharField(max_length=7, default='#158569')
    favorites = models.ManyToManyField('Favorite', related_name='tags', blank=True)

    class Meta:
        ordering = ['normalized_name', 'id']
        constraints = [models.UniqueConstraint(fields=['user', 'normalized_name'], name='tag_owner_name_unique')]


class RecentCompany(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    company = models.ForeignKey('Company', on_delete=models.CASCADE)
    visited_at = models.DateTimeField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'company'], name='recent_owner_company_unique')]


class VisitEvent(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    event_id = models.CharField(max_length=80)
    company = models.ForeignKey('Company', on_delete=models.CASCADE)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'event_id'], name='visit_owner_event_unique')]


class ComparisonAnalysis(models.Model):
    key = models.CharField(max_length=64, primary_key=True)
    response = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)


class ReportJob(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    request_id = models.CharField(max_length=80)
    request = models.JSONField()
    snapshot = models.JSONField()
    status = models.CharField(max_length=12, default='queued')
    progress = models.PositiveSmallIntegerField(default=0)
    metadata = models.JSONField(default=dict)
    message = models.CharField(max_length=400, blank=True)
    content = models.BinaryField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'request_id'], name='report_owner_request_unique')]


class Company(models.Model):
    """
    S&P 500 company model with financial data for analysis.
    """
    SECTOR_CHOICES = (
        ('technology', _('Technology')),
        ('healthcare', _('Healthcare')),
        ('financials', _('Financials')),
        ('consumer_discretionary', _('Consumer Discretionary')),
        ('consumer_staples', _('Consumer Staples')),
        ('industrials', _('Industrials')),
        ('energy', _('Energy')),
        ('materials', _('Materials')),
        ('utilities', _('Utilities')),
        ('real_estate', _('Real Estate')),
        ('communication_services', _('Communication Services')),
    )

    logo_url = models.URLField(blank=True, default='')
    is_active = models.BooleanField(default=True, db_index=True)
    is_pilot = models.BooleanField(default=False, db_index=True)
    description = models.TextField(max_length=3000, blank=True, default='')
    website_url = models.URLField(max_length=500, blank=True, default='')
    catalog_details = models.JSONField(default=dict, blank=True)
    sector_overridden = models.BooleanField(default=False)
    is_index_member = models.BooleanField(default=True)
    identity_source_url = models.URLField(max_length=500, blank=True, default='')
    identity_verified_at = models.DateTimeField(null=True, blank=True)
    latest_price = models.ForeignKey('PriceHistory', null=True, blank=True, on_delete=models.SET_NULL, related_name='+')
    ticker = models.CharField(_('ticker'), max_length=10, unique=True, db_index=True)
    name = models.CharField(_('name'), max_length=200, db_index=True)
    sector = models.CharField(_('sector'), max_length=50, choices=SECTOR_CHOICES, db_index=True)
    market_cap = models.DecimalField(_('market cap'), max_digits=20, decimal_places=2, null=True, blank=True)
    per = models.DecimalField(_('PER'), max_digits=10, decimal_places=2, null=True, blank=True)
    roe = models.DecimalField(_('ROE'), max_digits=10, decimal_places=2, null=True, blank=True)

    working_capital = models.DecimalField(_('working capital'), max_digits=20, decimal_places=2, default=0)
    total_assets = models.DecimalField(_('total assets'), max_digits=20, decimal_places=2, default=0)
    retained_earnings = models.DecimalField(_('retained earnings'), max_digits=20, decimal_places=2, default=0)
    ebit = models.DecimalField(_('EBIT'), max_digits=20, decimal_places=2, default=0)
    total_liabilities = models.DecimalField(_('total liabilities'), max_digits=20, decimal_places=2, default=0)
    sales = models.DecimalField(_('sales'), max_digits=20, decimal_places=2, default=0)
    equity_value = models.DecimalField(_('equity value'), max_digits=20, decimal_places=2, default=0)

    created_at = models.DateTimeField(_('created at'), auto_now_add=True)
    updated_at = models.DateTimeField(_('updated at'), auto_now=True)

    class Meta:
        db_table = 'companies'
        verbose_name = _('company')
        verbose_name_plural = _('companies')
        ordering = ['-market_cap', 'ticker']
        indexes = [
            models.Index(fields=['sector', '-market_cap', 'ticker'], name='company_sector_cap_idx'),
            GinIndex(SearchVector('name', weight='A', config='simple') +
                     SearchVector('ticker', weight='B', config='simple'), name='company_search_gin'),
        ]

    def __str__(self):
        return f"{self.ticker} - {self.name}"


class CatalogRevision(models.Model):
    """Versión compartida por procesos para no reutilizar búsquedas desactualizadas."""
    revision = models.PositiveBigIntegerField(default=0)


class ProviderDailyUsage(models.Model):
    provider = models.CharField(max_length=30)
    day = models.DateField()
    calls = models.PositiveIntegerField(default=0)
    limit = models.PositiveIntegerField()
    last_called_at = models.DateTimeField(null=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['provider', 'day'], name='provider_day_unique')]


class MarketDataOperation(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey(User, null=True, on_delete=models.SET_NULL)
    request_id = models.UUIDField()
    company = models.ForeignKey(Company, null=True, on_delete=models.SET_NULL, related_name='market_updates')
    ticker = models.CharField(max_length=10)
    kind = models.CharField(max_length=10, choices=[('verify', 'Verificar'), ('refresh', 'Actualizar')])
    sector = models.CharField(max_length=50, blank=True)
    status = models.CharField(max_length=12, default='running')
    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True)
    error_code = models.CharField(max_length=40, blank=True)
    message = models.CharField(max_length=350, blank=True)
    result = models.JSONField(default=dict)
    source_url = models.URLField(max_length=500, blank=True)
    response_sha256 = models.CharField(max_length=64, blank=True)
    raw_response = models.BinaryField(null=True)

    class Meta:
        ordering = ['-started_at', '-id']
        constraints = [
            models.UniqueConstraint(fields=['actor', 'request_id'], name='market_actor_request_unique'),
            models.UniqueConstraint(fields=['ticker'], condition=models.Q(status='running'), name='one_running_market_ticker'),
        ]


class Favorite(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='favorites')
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='favorited_by')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-id']
        constraints = [models.UniqueConstraint(fields=['user', 'company'], name='favorite_user_company_unique')]


class NotificationPreferences(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='notification_preferences')
    rating_changes = models.BooleanField(default=True)
    web_enabled = models.BooleanField(default=True)
    email_enabled = models.BooleanField(default=False)
    push_enabled = models.BooleanField(default=False)
    version = models.PositiveBigIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)


class CompanyRatingState(models.Model):
    company = models.OneToOneField(Company, on_delete=models.CASCADE)
    last_valid = models.JSONField(default=dict)
    revision = models.PositiveBigIntegerField(default=0)


class RatingChangeEvent(models.Model):
    company = models.ForeignKey(Company, on_delete=models.CASCADE)
    revision = models.PositiveBigIntegerField()
    before = models.JSONField()
    after = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True)
    is_demo = models.BooleanField(default=False)
    favorite_through_id = models.PositiveBigIntegerField(null=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['company', 'revision', 'is_demo'], name='rating_company_revision_unique')]


class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    event = models.ForeignKey(RatingChangeEvent, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True)
    web_visible = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at', '-id']
        constraints = [models.UniqueConstraint(fields=['user', 'event'], name='notification_user_event_unique')]
        indexes = [models.Index(fields=['user', '-id'], name='notification_user_id_idx')]


class PushInstallation(models.Model):
    installation_id = models.UUIDField(unique=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='push_installations')
    token = models.TextField(unique=True)
    active = models.BooleanField(default=True)
    permission_granted = models.BooleanField(default=True)
    session_id = models.CharField(max_length=64, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class NotificationDelivery(models.Model):
    notification = models.ForeignKey(Notification, on_delete=models.CASCADE, related_name='deliveries')
    channel = models.CharField(max_length=8)
    installation = models.ForeignKey(PushInstallation, null=True, on_delete=models.CASCADE)
    status = models.CharField(max_length=12, default='pending')
    attempts = models.PositiveSmallIntegerField(default=0)
    next_attempt = models.DateTimeField(default=timezone.now)
    lease_until = models.DateTimeField(null=True)
    sent_at = models.DateTimeField(null=True)
    error_code = models.CharField(max_length=40, blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['notification', 'channel', 'installation'], name='notification_channel_device_unique'),
                       models.UniqueConstraint(fields=['notification', 'channel'], condition=models.Q(channel='email'), name='notification_email_unique')]


class SearchHistory(models.Model):
    """
    Stores user search history for quick access.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='search_history')
    query = models.CharField(_('query'), max_length=200)
    created_at = models.DateTimeField(_('created at'), auto_now_add=True)

    class Meta:
        db_table = 'search_history'
        verbose_name = _('search history')
        verbose_name_plural = _('search history')
        ordering = ['-created_at', '-id']
        indexes = [models.Index(fields=['user', '-created_at', '-id'], name='history_user_date_idx')]

    def __str__(self):
        return f"{self.user.username}: {self.query}"


class FinancialMetrics(models.Model):
    field_sources = models.JSONField(default=dict, blank=True)
    company = models.OneToOneField(Company, on_delete=models.CASCADE, related_name='financial_metrics')
    as_of = models.DateField()
    reference_basis = models.CharField(max_length=24, default='reported')
    source_snapshot_sha256 = models.CharField(max_length=64, blank=True, default='')
    altman_reference = models.JSONField(default=dict, blank=True)
    data_diagnostics = models.JSONField(default=dict, blank=True)
    source = models.CharField(max_length=250)
    is_demo = models.BooleanField(default=False)
    market_cap = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)])
    per = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    roe = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    beta = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    dividend_yield = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True, validators=[MinValueValidator(0)])
    working_capital = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    total_assets = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)])
    retained_earnings = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    ebit = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    total_liabilities = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)])
    sales = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)])
    equity_value = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True, validators=[MinValueValidator(0)])

    def clean(self):
        from datetime import date
        from django.core.exceptions import ValidationError
        from django.core.validators import URLValidator
        from django.utils import timezone
        import re
        if self.altman_reference:
            from .altman_reference import validate_reference
            try:
                validate_reference(self.altman_reference)
            except (ValueError, TypeError, KeyError, ArithmeticError) as error:
                raise ValidationError('Referencia Altman inválida.') from error
        if self.reference_basis not in ('reported', 'provider_normalized', 'market_date'):
            raise ValidationError('Base de fecha del resumen no admitida.')
        if self.source_snapshot_sha256 and not re.fullmatch(r'[0-9a-f]{64}', self.source_snapshot_sha256):
            raise ValidationError('Huella del resumen financiero inválida.')
        if self.as_of and self.as_of > timezone.localdate():
            raise ValidationError('La fecha del resumen no puede ser futura.')
        if not isinstance(self.field_sources, dict):
            raise ValidationError('Las fuentes de los indicadores deben ser un objeto.')
        for field, evidence in self.field_sources.items():
            if field not in {'market_cap', 'per', 'roe', 'beta', 'dividend_yield'} or not isinstance(evidence, dict):
                raise ValidationError('Fuente de indicador no admitida.')
            try:
                when = date.fromisoformat(evidence['as_of'])
                URLValidator(schemes=['https'])(evidence['source'])
                if when > timezone.localdate() or not isinstance(evidence['method'], str) or not evidence['method'].strip():
                    raise ValueError('Fecha futura o método ausente.')
            except (KeyError, TypeError, ValueError) as error:
                raise ValidationError('Indique fecha, fuente HTTPS y método de cada indicador.') from error
    class Meta:
        db_table = 'financial_metrics'


class PriceHistory(models.Model):
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='prices')
    date = models.DateField()
    adjusted_close = models.DecimalField(max_digits=18, decimal_places=6, validators=[MinValueValidator(Decimal('0.000001'))])
    volume = models.BigIntegerField(null=True, blank=True, validators=[MinValueValidator(0)])
    currency = models.CharField(max_length=3, default='USD')
    source = models.CharField(max_length=250)
    is_demo = models.BooleanField(default=False)
    class Meta:
        db_table = 'price_history'
        ordering = ['date']
        constraints = [models.UniqueConstraint(fields=['company', 'date'], name='price_company_date_unique')]
        indexes = [models.Index(fields=['company', '-date'], name='price_company_date_idx')]


class AnalysisRecord(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='analyses')
    context_hash = models.CharField(max_length=64, db_index=True)
    context = models.JSONField()
    response = models.JSONField()
    validated = models.BooleanField(default=False)
    validation_reason = models.CharField(max_length=80, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'analysis_records'


class SimulationRun(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='simulations')
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='simulations')
    created_at = models.DateTimeField(auto_now_add=True)
    source_snapshot = models.JSONField()
    result = models.JSONField()

    class Meta:
        db_table = 'simulation_runs'


class AnnualFinancialStatement(models.Model):
    """Componentes anuales separados de la ficha heredada de una sola fecha."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='annual_statements')
    fiscal_year = models.PositiveSmallIntegerField()
    period_start = models.DateField(null=True, blank=True)
    period_end = models.DateField()
    currency = models.CharField(max_length=3, default='USD')
    source_url = models.URLField(max_length=500)
    accession = models.CharField(max_length=40, blank=True, default='')
    filed = models.DateField(null=True, blank=True)
    source_kind = models.CharField(max_length=20, default='sec')
    provenance = models.JSONField(default=dict, blank=True)
    is_demo = models.BooleanField(default=False)
    snapshot_sha256 = models.CharField(max_length=64)
    components = models.JSONField(default=dict)
    inventory_applicable = models.BooleanField(null=True, blank=True, default=None)
    inventory_applicability_note = models.CharField(max_length=250, blank=True, default='')

    class Meta:
        db_table = 'annual_financial_statements'
        ordering = ['-fiscal_year']
        constraints = [models.UniqueConstraint(fields=['company', 'fiscal_year'], name='annual_company_year_unique')]

    def clean(self):
        from .annual_financials import validate_statement
        validate_statement(self)


class ComparisonUsage(models.Model):
    """Comparaciones consumidas por una cuenta Free en un día de Lima; cada par cuenta una vez."""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='comparison_usage')
    date = models.DateField()
    pair = models.CharField(max_length=40)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'date', 'pair'], name='comparison_usage_unique_pair')]
        indexes = [models.Index(fields=['user', 'date'], name='comparison_usage_user_day')]
