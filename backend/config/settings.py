from pathlib import Path
from datetime import timedelta
from decouple import config
import secrets

BASE_DIR = Path(__file__).resolve().parent.parent.parent
TIME_ZONE = config('TIME_ZONE', default='America/Lima')

SECRET_KEY = config('SECRET_KEY', default=secrets.token_urlsafe(64))
DEBUG = config('DEBUG', default=False, cast=bool)
ALLOWED_HOSTS = [host.strip() for host in config('ALLOWED_HOSTS', default='localhost,127.0.0.1,10.0.2.2,testserver').split(',') if host.strip()]
FCM_CREDENTIALS_FILE = config('FCM_CREDENTIALS_FILE', default='')
ASSISTANT_API_BASE_URL = config('ASSISTANT_API_BASE_URL', default='')
ASSISTANT_API_KEY = config('ASSISTANT_API_KEY', default='')
ASSISTANT_MODEL = config('ASSISTANT_MODEL', default='')
NOTIFICATION_EMAIL_ENABLED = config('NOTIFICATION_EMAIL_ENABLED', default=False, cast=bool)
NOTIFICATION_ALLOWED_RECIPIENTS = [value.strip().lower() for value in config('NOTIFICATION_ALLOWED_RECIPIENTS', default='').split(',') if value.strip()]

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    'drf_spectacular',
    'api',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'api.middleware.RedisTokenBlacklistMiddleware',
]

ROOT_URLCONF = 'config.urls'

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'CONN_MAX_AGE': config('DB_CONN_MAX_AGE', default=60, cast=int),
        'HOST': config('DB_HOST', default='localhost'),
        'PORT': config('DB_PORT', default='5432'),
        'USER': config('DB_USER', default='sp500_user'),
        'PASSWORD': config('DB_PASSWORD', default='sp500_secure_pass_2024'),
        'NAME': config('DB_NAME', default='sp500_platform'),
    }
}

REDIS_URL = config('REDIS_URL', default='redis://localhost:6379/0')

# Keep Rosales' portable database option without silently replacing PostgreSQL.
USE_POSTGRES = config('USE_POSTGRES', default=True, cast=bool)
if not USE_POSTGRES:
    DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': BASE_DIR / 'db.sqlite3'}}

REST_FRAMEWORK = {
    'EXCEPTION_HANDLER': 'api.observability.exception_handler',
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'api.authentication.SessionJWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
}

SPECTACULAR_SETTINGS = {
    'TITLE': 'S&P 500 Financial Analysis Platform',
    'DESCRIPTION': 'API for financial analysis and S&P 500 simulation with AI',
    'VERSION': '1.0.0',
}

AUTH_USER_MODEL = 'api.User'
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'api.password_validation.StrongPasswordValidator'},
]
PASSWORD_HASHERS = [
    'django.contrib.auth.hashers.BCryptSHA256PasswordHasher',
    'django.contrib.auth.hashers.PBKDF2PasswordHasher',
    'django.contrib.auth.hashers.PBKDF2SHA1PasswordHasher',
    'django.contrib.auth.hashers.Argon2PasswordHasher',
    'django.contrib.auth.hashers.ScryptPasswordHasher',
]

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
    'CHECK_REVOKE_TOKEN': True,
}

PASSWORD_RESET_TIMEOUT = 15 * 60

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

STATIC_URL = '/static/'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

EMAIL_BACKEND = config('EMAIL_BACKEND', default='django.core.mail.backends.console.EmailBackend')
EMAIL_HOST = config('EMAIL_HOST', default='localhost')
EMAIL_PORT = config('EMAIL_PORT', default=587, cast=int)
EMAIL_HOST_USER = config('EMAIL_HOST_USER', default='')
EMAIL_HOST_PASSWORD = config('EMAIL_HOST_PASSWORD', default='')
EMAIL_USE_TLS = config('EMAIL_USE_TLS', default=True, cast=bool)
DEFAULT_FROM_EMAIL = config('DEFAULT_FROM_EMAIL', default='noreply@example.test')
SIMULATED_PRO_PRICE = config('SIMULATED_PRO_PRICE', default='9.90')
SIMULATED_PRO_CURRENCY = config('SIMULATED_PRO_CURRENCY', default='PEN')
SIMULATED_PRO_DAYS = config('SIMULATED_PRO_DAYS', default=30, cast=int)
# Comparaciones diarias del plan Free (Pro no tiene límite).
FREE_DAILY_COMPARISONS = config('FREE_DAILY_COMPARISONS', default=3, cast=int)
PAYMENT_PROVIDER = config('PAYMENT_PROVIDER', default='mercadopago_test')
MERCADOPAGO_ACCESS_TOKEN = config('MERCADOPAGO_ACCESS_TOKEN', default='')
MERCADOPAGO_LOCAL_CHECKOUT = config('MERCADOPAGO_LOCAL_CHECKOUT', default=False, cast=bool)
MERCADOPAGO_WEBHOOK_SECRET = config('MERCADOPAGO_WEBHOOK_SECRET', default='')
MERCADOPAGO_TEST_SELLER_ID = config('MERCADOPAGO_TEST_SELLER_ID', default='')
MERCADOPAGO_TEST_BUYER_EMAIL = config('MERCADOPAGO_TEST_BUYER_EMAIL', default='')
MERCADOPAGO_RETURN_URL = config('MERCADOPAGO_RETURN_URL', default='')
MERCADOPAGO_WEBHOOK_URL = config('MERCADOPAGO_WEBHOOK_URL', default='')
MARKET_DATA_DAILY_LIMIT = config('MARKET_DATA_DAILY_LIMIT', default=100, cast=int)
MARKET_DATA_MIN_INTERVAL = config('MARKET_DATA_MIN_INTERVAL', default=1.0, cast=float)
FRONTEND_URL = config('FRONTEND_URL', default='http://localhost:5173').rstrip('/')

CORS_ALLOWED_ORIGINS = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
]
CORS_ALLOW_CREDENTIALS = True

CELERY_BROKER_URL = config('REDIS_URL', default='redis://localhost:6379/0')
CELERY_RESULT_BACKEND = config('REDIS_URL', default='redis://localhost:6379/0')
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_TIMEZONE = 'UTC'

CACHES = {
    'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'},
    'search_results': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
        'LOCATION': 'sp500-search-results', 'OPTIONS': {'MAX_ENTRIES': 500}},
}
