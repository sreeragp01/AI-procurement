from django.db import models
from apps.core.exceptions import TenancyException

class TenantQuerySet(models.QuerySet):
    """
    QuerySet providing explicit tenant isolation helpers.
    Explicitly call .for_tenant(org) to scope queries to an organization.
    """
    def for_tenant(self, organization):
        if not organization:
            return self.none()
        org_id = getattr(organization, 'id', organization)
        return self.filter(organization_id=org_id)

class TenantManager(models.Manager.from_queryset(TenantQuerySet)):
    """
    Base manager providing explicit .for_tenant(org) method.
    Does NOT silently filter .all() to preserve clarity in administrative and batch tasks.
    """
    def get_queryset(self):
        return TenantQuerySet(self.model, using=self._db)

    def for_tenant(self, organization):
        return self.get_queryset().for_tenant(organization)
