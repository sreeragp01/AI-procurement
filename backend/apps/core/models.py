import uuid
from django.db import models
from apps.core.managers import TenantManager

class TenantBaseModel(models.Model):
    """
    Abstract base model for all tenant-owned entities.
    Enforces UUID primary key, organization foreign key, and timestamp indexing.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(
        'procurement.Organization',
        on_delete=models.PROTECT,
        related_name='%(app_label)s_%(class)s_records',
        db_index=True
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = TenantManager()

    class Meta:
        abstract = True
