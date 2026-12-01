"""Isolated, opt-in cross-backend verification. Never uses the presentation database."""
import os
from config.settings import *

SECRET_KEY = os.environ['SPRING_TEST_SECRET']
test_database = os.environ['SPRING_TEST_DATABASE']
if not test_database.startswith('test_findscore_spring_'):
    raise RuntimeError('La verificación Spring requiere una base test_findscore_spring_.')
DATABASES = {'default': {
    'ENGINE': 'django.db.backends.postgresql',
    'HOST': os.environ.get('SPRING_TEST_DB_HOST', '127.0.0.1'),
    'PORT': os.environ.get('SPRING_TEST_DB_PORT', '55432'),
    'USER': os.environ.get('SPRING_TEST_DB_USER', 'postgres'),
    'PASSWORD': os.environ.get('SPRING_TEST_DB_PASSWORD', ''),
    'NAME': test_database,
}}
REDIS_URL = os.environ.get('SPRING_TEST_REDIS_URL', 'redis://127.0.0.1:56379/14')
CACHES = {alias: {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'spring-test-'+alias} for alias in CACHES}
EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'
NOTIFICATION_EMAIL_ENABLED = False
ALLOWED_HOSTS = ['127.0.0.1', 'localhost', 'testserver']
