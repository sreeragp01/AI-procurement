"""
Main URL Routing for AI Procurement Copilot Backend API.
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.db import connection
from django.http import JsonResponse, HttpResponseRedirect

def health_check(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return JsonResponse({'status': 'ok', 'database': 'ok'})
    except Exception as exc:
        return JsonResponse({'status': 'error', 'database': str(exc)}, status=503)

def api_root(request):
    # If accessed from a web browser, redirect to configured frontend UI
    frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')
    accept = request.META.get('HTTP_ACCEPT', '')
    if 'text/html' in accept:
        return HttpResponseRedirect(f'{frontend_url}/login')
    return JsonResponse({
        'service': 'ProcureAI Copilot Backend REST API',
        'status': 'OPERATIONAL',
        'frontend_url': frontend_url,
        'login_page': f'{frontend_url}/login',
        'auth_endpoint': '/api/v1/auth/login/',
        'health_endpoint': '/healthz/',
        'note': f'Please access the application user interface at {frontend_url}/login'
    })

def api_v1_root(request):
    frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')
    accept = request.META.get('HTTP_ACCEPT', '')
    if 'text/html' in accept:
        return HttpResponseRedirect(f'{frontend_url}/')
    return JsonResponse({
        'service': 'ProcureAI Copilot REST API v1',
        'status': 'OPERATIONAL',
        'auth_endpoint': '/api/v1/auth/login/',
        'frontend_url': frontend_url,
    })

urlpatterns = [
    path('', api_root, name='api_root'),
    path('healthz/', health_check, name='healthz'),
    path('api/v1/healthz/', health_check, name='api_v1_healthz'),
    path('admin/', admin.site.urls),
    path('api/v1/auth/', include('apps.accounts.urls')),
    path('api/v1/vendors/', include('apps.vendors.urls')),
    path('api/v1/procurement/', include('apps.procurement.urls')),
    path('api/v1/', api_v1_root, name='api_v1_root'),
    path('api/v1/', include('apps.procurement.urls')),
    path('api/v1/quotations/', include('apps.quotations.urls')),
    path('api/v1/contracts/', include('apps.contracts.urls')),
    path('api/v1/ai/', include('apps.ai_engine.urls')),
    path('api/v1/audit/', include('apps.audit.urls')),
    path('api/v1/dashboard/', include('apps.dashboard.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

