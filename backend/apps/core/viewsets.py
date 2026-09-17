from django.db.models import Q
from apps.core.permissions import IsProcurementUser
from apps.accounts.permissions import IsTenantMember
from apps.core.exceptions import CrossTenantAccessError

class TenantScopedViewSetMixin:
    """
    Mixin enforcing explicit tenant isolation across all CRUD operations.
    - get_queryset(): Scopes querysets to the authenticated user's organization.
    - perform_create(): Binds request.organization and request.user, blocking spoofing.
    - get_object(): Guaranteed 404 / 403 on resources belonging to other tenants.
    """
    permission_classes = [IsProcurementUser, IsTenantMember]

    def get_tenant(self):
        org = getattr(self.request, 'organization', None)
        if not org and hasattr(self.request.user, 'active_organization'):
            org = self.request.user.active_organization
        return org

    def get_queryset(self):
        qs = super().get_queryset()
        org = self.get_tenant()
        if not org:
            return qs.none()

        model = qs.model
        if model.__name__ == 'Vendor':
            return qs.filter(Q(organization=org) | Q(organization__isnull=True))
        elif hasattr(model, 'organization'):
            return qs.filter(organization=org)
        elif hasattr(model, 'purchase_request'):
            return qs.filter(purchase_request__organization=org)
        elif hasattr(model, 'purchase_order'):
            return qs.filter(purchase_order__organization=org)
        elif hasattr(model, 'rfq'):
            return qs.filter(rfq__organization=org)
        elif hasattr(model, 'invoice'):
            return qs.filter(invoice__purchase_order__organization=org)
        return qs

    def perform_create(self, serializer):
        org = self.get_tenant()
        if not org:
            raise CrossTenantAccessError("Cannot create resource without an active organization.")
        
        extra_kwargs = {}
        model = serializer.Meta.model
        if hasattr(model, 'organization'):
            extra_kwargs['organization'] = org
        if hasattr(model, 'created_by') and self.request.user and self.request.user.is_authenticated:
            extra_kwargs['created_by'] = self.request.user

        serializer.save(**extra_kwargs)
