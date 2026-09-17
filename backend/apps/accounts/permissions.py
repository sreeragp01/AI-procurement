from rest_framework import permissions

class IsTenantMember(permissions.BasePermission):
    """
    Object-level permission ensuring that the requesting user belongs
    to the same organization as the target entity.
    """
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False
            
        user_org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not user_org:
            return False

        # Direct organization check
        obj_org = getattr(obj, 'organization', None)
        if obj_org is not None:
            return obj_org.id == user_org.id

        # Indirect checks via parent relations
        if hasattr(obj, 'purchase_request') and getattr(obj.purchase_request, 'organization', None):
            return obj.purchase_request.organization.id == user_org.id
            
        if hasattr(obj, 'purchase_order') and getattr(obj.purchase_order, 'organization', None):
            return obj.purchase_order.organization.id == user_org.id

        if hasattr(obj, 'rfq') and getattr(obj.rfq, 'organization', None):
            return obj.rfq.organization.id == user_org.id

        return True

class IsSystemAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == 'ADMIN')

class IsProcurementManager(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in ['ADMIN', 'PROCUREMENT_MANAGER'])

class IsFinanceUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in ['ADMIN', 'FINANCE'])

class IsProcurementUser(permissions.BasePermission):
    """
    Ensures user is authenticated and belongs to an active tenant organization.
    """
    def has_permission(self, request, view):
        user = getattr(request, 'user', None)
        if not (user and user.is_authenticated):
            return False
        org = getattr(request, 'organization', None) or getattr(user, 'active_organization', None)
        return bool(org)

class IsOrganizationAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        user = getattr(request, 'user', None)
        if not (user and user.is_authenticated):
            return False
        org = getattr(request, 'organization', None) or getattr(user, 'active_organization', None)
        return bool(org and (user.role == 'ADMIN' or getattr(user, 'is_staff', False) or getattr(user, 'is_superuser', False)))

