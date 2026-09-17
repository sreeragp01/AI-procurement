from rest_framework import permissions

class IsProcurementUser(permissions.BasePermission):
    """
    Strict permission ensuring that the user is authenticated
    and belongs to a verified active organization tenant.
    """
    message = "Authentication and an active organization membership are required."

    def has_permission(self, request, view):
        user = getattr(request, 'user', None)
        if not (user and user.is_authenticated):
            return False
        
        # Verify active organization presence
        org = getattr(request, 'organization', None) or getattr(user, 'active_organization', None)
        return bool(org)

class IsOrganizationAdmin(permissions.BasePermission):
    """
    Permission requiring that the user is an administrator
    of their active organization tenant.
    """
    message = "Organization administrator privileges required."

    def has_permission(self, request, view):
        user = getattr(request, 'user', None)
        if not (user and user.is_authenticated):
            return False

        org = getattr(request, 'organization', None) or getattr(user, 'active_organization', None)
        if not org:
            return False

        return bool(user.role == 'ADMIN' or getattr(user, 'is_staff', False) or getattr(user, 'is_superuser', False))
