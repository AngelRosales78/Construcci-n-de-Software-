"""
URL configuration for the authentication API.

Endpoints:
    POST /api/v1/auth/register/          - User registration
    POST /api/v1/auth/token/             - Login (JWT)
    POST /api/v1/auth/refresh/           - Token refresh
    POST /api/v1/auth/logout/            - Logout (blacklist)
    POST /api/v1/auth/password/reset/    - Password reset request
    POST /api/v1/auth/password/reset/confirm/ - Password reset confirm
    PATCH /api/v1/auth/change-password/  - Change password
    GET/PATCH /api/v1/auth/profile/      - User profile
    GET /api/v1/companies/search/        - Company search
    GET/POST /api/v1/companies/history/  - Search history
"""
from django.urls import path
from . import views
from .pillar_views import CompanyPillarsView
from .simulation_views import CompanySimulationView, SimulationDetailView, CompanySimulationDefaultsView
from .analysis_views import CompanyAnalysisView
from .assistant_views import CompanyAssistantView, ComparisonAssistantView
from .access_views import SubscriptionView
from .user_management import AdminUsersView, AdminUserView, UserAvatarView, DeleteOwnAccountView
from .catalog_views import AdminCompaniesView, AdminCompanyView
from .market_views import MarketOperationView, RefreshCompanyView, VerifyCompanyView
from .notification_views import NotificationsView, MarkNotificationsReadView, NotificationPreferencesView
from .monitoring_views import AIUsageView, TariffView, PlanDistributionView, BudgetView, MonthlyRevenueView, ErrorLogsView
from .push_views import PushInstallationsView
from .subscription_views import PlansView, CheckoutView, SubscriptionHistoryView, ReceiptView, CancelSubscriptionView
from .payment_views import PaymentCheckoutView, PaymentStatusView, MercadoPagoWebhookView, MercadoPagoReturnView
from .favorite_views import FavoriteDetailView, FavoritesView
from .comparison_views import CompareCandidatesView, ComparisonView
from .comparison_services import ComparisonHistoryView, ComparisonConclusionView
from .ai_allowance_views import MyAIAllowanceView, AIPlanPolicyView
from .personal_views import TagsView, TagDetailView, FavoriteTagsView, RecentCompaniesView, CompanyVisitView
from .report_views import ReportsView, ReportStatusView, ReportFileView, ReportCancelView

app_name = 'auth'

urlpatterns = [
    path('user/ai-usage/', MyAIAllowanceView.as_view()),
    path('admin/monitoring/ai-limits/', AIPlanPolicyView.as_view()),
    path('companies/<str:ticker>/assistant/', CompanyAssistantView.as_view(), name='company-assistant'),
    path('compare/assistant/', ComparisonAssistantView.as_view(), name='comparison-assistant'),
    path('user/push-installations/', PushInstallationsView.as_view()),
    path('user/push-installations/<uuid:installation_id>/', PushInstallationsView.as_view()),
    path('admin/monitoring/ai/', AIUsageView.as_view()),
    path('admin/monitoring/ai/tariffs/', TariffView.as_view()),
    path('admin/monitoring/plans/', PlanDistributionView.as_view()),
    path('admin/monitoring/budgets/', BudgetView.as_view()),
    path('admin/monitoring/budgets/<str:provider>/', BudgetView.as_view()),
    path('admin/monitoring/subscriptions/', MonthlyRevenueView.as_view()),
    path('admin/monitoring/errors/', ErrorLogsView.as_view()),
    path('admin/monitoring/errors/<int:log_id>/', ErrorLogsView.as_view()),
    path('notifications/', NotificationsView.as_view()),
    path('notifications/mark-read/', MarkNotificationsReadView.as_view()),
    path('user/notification-preferences/', NotificationPreferencesView.as_view()),
    path('admin/companies/verify/', VerifyCompanyView.as_view()),
    path('admin/companies/<int:company_id>/refresh/', RefreshCompanyView.as_view()),
    path('admin/market-operations/<uuid:operation_id>/', MarketOperationView.as_view()),
    path('admin/companies/', AdminCompaniesView.as_view()),
    path('admin/companies/<int:company_id>/', AdminCompanyView.as_view()),
    path('admin/users/', AdminUsersView.as_view()),
    path('admin/users/<int:user_id>/', AdminUserView.as_view()),
    path('auth/profile/avatar/', UserAvatarView.as_view()),
    path('auth/account/', DeleteOwnAccountView.as_view()),
    path('plans/', PlansView.as_view()),
    path('user/subscription/payment-orders/', PaymentCheckoutView.as_view()),
    path('user/subscription/payment-orders/<uuid:order_id>/', PaymentStatusView.as_view()),
    path('payments/mercadopago/webhook/', MercadoPagoWebhookView.as_view()),
    path('payments/mercadopago/return/', MercadoPagoReturnView.as_view()),
    path('user/subscription/checkout/', CheckoutView.as_view()),
    path('user/subscription/history/', SubscriptionHistoryView.as_view()),
    path('user/subscription/receipts/<uuid:receipt_id>/', ReceiptView.as_view()),
    path('user/subscription/cancel/', CancelSubscriptionView.as_view()),
    path('reports/jobs/', ReportsView.as_view()),
    path('reports/jobs/<uuid:job_id>/', ReportStatusView.as_view()),
    path('reports/jobs/<uuid:job_id>/file/', ReportFileView.as_view()),
    path('reports/jobs/<uuid:job_id>/cancel/', ReportCancelView.as_view()),
    path('compare/history/', ComparisonHistoryView.as_view()),
    path('compare/candidates/', CompareCandidatesView.as_view(), name='compare-candidates'),
    path('compare/conclusion/', ComparisonConclusionView.as_view()),
    path('tags/', TagsView.as_view()),
    path('tags/<int:tag_id>/', TagDetailView.as_view()),
    path('favorites/<int:favorite_id>/tags/', FavoriteTagsView.as_view()),
    path('companies/recent/', RecentCompaniesView.as_view()),
    path('companies/<str:ticker>/visits/', CompanyVisitView.as_view()),
    path('compare/', ComparisonView.as_view(), name='comparison'),
    path('favorites/', FavoritesView.as_view(), name='favorites'),
    path('favorites/<int:favorite_id>/', FavoriteDetailView.as_view(), name='favorite-detail'),
    path('user/subscription/', SubscriptionView.as_view(), name='subscription'),
    path('companies/<str:ticker>/simulations/defaults/', CompanySimulationDefaultsView.as_view(), name='simulation-defaults'),
    path('companies/<str:ticker>/analysis/', CompanyAnalysisView.as_view(), name='company-analysis'),
    path('simulations/<uuid:run_id>/', SimulationDetailView.as_view(), name='simulation-detail'),
    path('companies/<str:ticker>/simulations/', CompanySimulationView.as_view(), name='company-simulations'),
    path('companies/<str:ticker>/pillars/', CompanyPillarsView.as_view(), name='company-pillars'),
    path('auth/admin/summary/', views.AdminSummaryView.as_view(), name='admin-summary'),
    # Contrato de Rosales reutilizado; se conservan las rutas anteriores de Magallanes.
    path('auth/register/', views.RegisterView.as_view(), name='web-register'),
    path('auth/token/', views.CustomTokenObtainPairView.as_view(), name='web-token'),
    path('auth/refresh/', views.CustomTokenRefreshView.as_view(), name='web-refresh'),
    path('auth/logout/', views.LogoutView.as_view(), name='web-logout'),
    path('auth/password/reset/', views.PasswordResetRequestView.as_view(), name='web-password-reset'),
    path('auth/password/reset/confirm/', views.PasswordResetConfirmView.as_view(), name='web-reset-confirm'),
    path('auth/profile/', views.UserProfileView.as_view(), name='web-profile'),
    path('auth/change-password/', views.ChangePasswordView.as_view(), name='web-change-password'),
    # HU01_01: Registration
    path('register/', views.RegisterView.as_view(), name='register'),

    # HU01_02: Login
    path('token/', views.CustomTokenObtainPairView.as_view(), name='token'),

    # HU01_05: Token Refresh
    path('refresh/', views.CustomTokenRefreshView.as_view(), name='refresh'),

    # HU01_04: Logout
    path('logout/', views.LogoutView.as_view(), name='logout'),

    # HU01_03: Password Reset
    path('password/reset/', views.PasswordResetRequestView.as_view(), name='password-reset'),
    path('password/reset/confirm/', views.PasswordResetConfirmView.as_view(), name='password-reset-confirm'),

    # Change Password
    path('change-password/', views.ChangePasswordView.as_view(), name='change-password'),

    # User Profile
    path('profile/', views.UserProfileView.as_view(), name='profile'),

    path('search/', views.CompanySearchView.as_view(), name='search'),
    path('search/autocomplete/', views.CompanyAutocompleteView.as_view(), name='autocomplete'),
    path('search/history/', views.SearchHistoryView.as_view(), name='history'),
    path('search/history/clear/', views.SearchHistoryDeleteView.as_view(), name='history-clear'),
    path('search/history/<int:history_id>/', views.SearchHistoryDeleteView.as_view(), name='history-delete'),
    path('companies/history/clear/', views.SearchHistoryDeleteView.as_view(), name='company-history-clear'),
    path('companies/history/<int:history_id>/', views.SearchHistoryDeleteView.as_view(), name='company-history-delete'),

    # HU03_01: Company Search
    path('companies/search/', views.CompanySearchView.as_view(), name='company-search'),

    # HU03_02: Autocomplete
    path('companies/autocomplete/', views.CompanyAutocompleteView.as_view(), name='company-autocomplete'),

    # HU03_03: Sectors List
    path('companies/sectors/', views.CompanySectorsView.as_view(), name='company-sectors'),

    # HU03_05: Search History
    path('companies/history/', views.SearchHistoryView.as_view(), name='search-history'),

    path('companies/<str:ticker>/summary/', views.CompanySummaryView.as_view(), name='company-summary'),

    # HU04_02/03/04: Company Overview
    path('companies/<str:ticker>/overview/', views.CompanyOverviewView.as_view(), name='company-overview'),

    # HU04_04: Company History
    path('companies/<str:ticker>/history/', views.CompanyHistoryView.as_view(), name='company-history'),
]
