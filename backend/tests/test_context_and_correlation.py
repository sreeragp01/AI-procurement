import uuid
from django.test import TestCase, RequestFactory
from django.http import HttpResponse
from apps.core.context import (
    get_correlation_id, set_correlation_id, reset_correlation_id,
    get_current_tenant, set_current_tenant, reset_current_tenant
)
from apps.core.middleware import CorrelationIdMiddleware, TenantContextMiddleware
from apps.procurement.models import Organization
from django.contrib.auth import get_user_model

User = get_user_model()

class ContextAndCorrelationTestCase(TestCase):
    def setUp(self):
        self.factory = RequestFactory()
        self.org = Organization.objects.create(name="Acme Corp")
        self.user = User.objects.create_user(email="context_test@acme.com", password="password123")

    def test_correlation_id_context_var(self):
        token = set_correlation_id("test-corr-12345")
        self.assertEqual(get_correlation_id(), "test-corr-12345")
        reset_correlation_id(token)

    def test_tenant_context_var(self):
        token = set_current_tenant(self.org)
        self.assertEqual(get_current_tenant(), self.org)
        reset_current_tenant(token)

    def test_correlation_id_middleware_injects_header(self):
        middleware = CorrelationIdMiddleware(lambda req: HttpResponse("OK"))
        custom_id = str(uuid.uuid4())
        request = self.factory.get('/', HTTP_X_CORRELATION_ID=custom_id)
        
        middleware.process_request(request)
        response = middleware(request)
        
        self.assertEqual(response['X-Correlation-ID'], custom_id)

    def test_correlation_id_middleware_generates_id_if_missing(self):
        middleware = CorrelationIdMiddleware(lambda req: HttpResponse("OK"))
        request = self.factory.get('/')
        
        middleware.process_request(request)
        response = middleware(request)
        
        self.assertTrue(bool(response['X-Correlation-ID']))
