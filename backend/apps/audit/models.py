import uuid
from django.db import models
from django.conf import settings
from apps.procurement.models import Organization

class AuditEvent(models.Model):
    """
    Unified immutable enterprise audit ledger capturing authentication,
    tenancy, procurement domain actions, and AI governance events.
    """
    class ActorType(models.TextChoices):
        HUMAN = 'HUMAN', 'Human User'
        AI = 'AI', 'AI Agent'
        SYSTEM = 'SYSTEM', 'Automated System Task'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, null=True, blank=True, related_name='audit_events', db_index=True)
    actor_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_events')
    actor_type = models.CharField(max_length=20, choices=ActorType.choices, default=ActorType.HUMAN)
    
    event_type = models.CharField(max_length=100, db_index=True, help_text="e.g. AI_PROPOSAL_CREATED, PR_APPROVED, TENANT_ACCESS_DENIED")
    entity_type = models.CharField(max_length=100, blank=True)
    entity_id = models.CharField(max_length=100, blank=True)
    correlation_id = models.CharField(max_length=100, db_index=True, blank=True)
    
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['organization', 'event_type']),
            models.Index(fields=['correlation_id']),
            models.Index(fields=['timestamp']),
        ]

    def __str__(self):
        return f"[{self.event_type}] by {self.actor_type} ({self.actor_user.email if self.actor_user else 'None'}) @ {self.timestamp}"

    def save(self, *args, **kwargs):
        if not self._state.adding and self.pk:
            from django.core.exceptions import PermissionDenied
            raise PermissionDenied("AuditEvent records are immutable and cannot be updated once written.")
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        from django.core.exceptions import PermissionDenied
        raise PermissionDenied("AuditEvent records are append-only and cannot be deleted.")

