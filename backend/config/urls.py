"""
Main URL Routing for AI Procurement Copilot Backend API.
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse, HttpResponseRedirect

def api_root(request):
    # If accessed from a web browser, redirect to frontend UI on port 3000
    accept = request.META.get('HTTP_ACCEPT', '')
    if 'text/html' in accept:
        return HttpResponseRedirect('http://localhost:3000/login')
    return JsonResponse({
        'service': 'ProcureAI Copilot Backend REST API',
        'status': 'OPERATIONAL',
        'frontend_url': 'http://localhost:3000',
        'login_page': 'http://localhost:3000/login',
        'auth_endpoint': '/api/v1/auth/login/',
        'note': 'Please access the application user interface at http://localhost:3000/login'
    })

def api_v1_root(request):
    accept = request.META.get('HTTP_ACCEPT', '')
    if 'text/html' in accept:
        return HttpResponseRedirect('http://localhost:3000/')
    return JsonResponse({
        'service': 'ProcureAI Copilot REST API v1',
        'status': 'OPERATIONAL',
        'auth_endpoint': '/api/v1/auth/login/',
        'frontend_url': 'http://localhost:3000',
    })

urlpatterns = [
    path('', api_root, name='api_root'),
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

