import uuid
from django.utils.deprecation import MiddlewareMixin
from apps.core.context import (
    set_correlation_id, reset_correlation_id,
    set_current_tenant, reset_current_tenant,
    set_execution_context, reset_execution_context,
    get_correlation_id
)
from apps.core.execution import create_execution_context, ActorType

class CorrelationIdMiddleware(MiddlewareMixin):
    """
    Middleware to extract or generate an end-to-end X-Correlation-ID header.
    Stores correlation ID in ContextVar for request-scoped access.
    """
    def process_request(self, request):
        correlation_id = request.headers.get('X-Correlation-ID', '').strip()
        if not correlation_id:
            correlation_id = str(uuid.uuid4())
        request.correlation_id = correlation_id
        request._cid_token = set_correlation_id(correlation_id)

    def process_response(self, request, response):
        cid = getattr(request, 'correlation_id', None) or get_correlation_id()
        response['X-Correlation-ID'] = cid
        if hasattr(request, '_cid_token'):
            reset_correlation_id(request._cid_token)
        return response

class TenantContextMiddleware(MiddlewareMixin):
    """
    Middleware to resolve and bind the active tenant to the request and ContextVar.
    Also initializes the internal ExecutionContext for the request.
    """
    def process_request(self, request):
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            # Authenticate user from JWT Authorization header or HttpOnly cookie during middleware
            from apps.accounts.authentication import CookieOrHeaderJWTAuthentication
            try:
                auth_result = CookieOrHeaderJWTAuthentication().authenticate(request)
                if auth_result:
                    user, _ = auth_result
                    request.user = user
            except Exception:
                pass

        organization = None
        if user and user.is_authenticated:
            # Anti-spoofing verification: if user specified X-Organization-ID, verify authorized membership
            req_org_id = request.headers.get('X-Organization-ID', '').strip()
            if req_org_id and req_org_id not in ['undefined', 'null', '']:
                membership = user.memberships.filter(organization_id=req_org_id, is_active=True).select_related('organization').first()
                if membership:
                    organization = membership.organization

            if not organization:
                if hasattr(user, 'active_organization') and user.active_organization:
                    organization = user.active_organization
                elif hasattr(user, 'organization') and user.organization:
                    organization = user.organization

        request.organization = organization
        request._tenant_token = set_current_tenant(organization)

        # Initialize internal ExecutionContext for this HTTP request
        exec_ctx = create_execution_context(
            actor_user=user if (user and user.is_authenticated) else None,
            actor_type=ActorType.HUMAN,
            organization=organization,
            correlation_id=getattr(request, 'correlation_id', None),
            source='http_api'
        )
        request.execution_context = exec_ctx
        request._exec_ctx_token = set_execution_context(exec_ctx)

    def process_response(self, request, response):
        if hasattr(request, '_tenant_token'):
            reset_current_tenant(request._tenant_token)
        if hasattr(request, '_exec_ctx_token'):
            reset_execution_context(request._exec_ctx_token)
        return response
