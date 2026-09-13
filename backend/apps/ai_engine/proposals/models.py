import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone
from apps.procurement.models import Organization

class AIActionProposal(models.Model):
    """
    Persistent database model for staged AI Action Proposals.
    Enforces optimistic locking (version), human-in-the-loop authorization,
    and automatic expiration.
    """
    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending Human Confirmation'
        CONFIRMED = 'CONFIRMED', 'Confirmed by Human'
        EXECUTED = 'EXECUTED', 'Successfully Executed'
        REJECTED = 'REJECTED', 'Rejected by Human'
        EXPIRED = 'EXPIRED', 'Expired (Exceeded TTL)'
        FAILED = 'FAILED', 'Execution Failed'
        CANCELLED = 'CANCELLED', 'Cancelled'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='ai_action_proposals', db_index=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='ai_action_proposals')
    
    action_type = models.CharField(max_length=50, help_text="e.g. CREATE_PR_AND_RFQ, AWARD_PURCHASE_ORDER")
    paal_level = models.CharField(max_length=30, default='LEVEL_4_COMMITMENT')
    payload = models.JSONField(default=dict, help_text="Validated structured action parameters")
    
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    version = models.IntegerField(default=1, help_text="Optimistic concurrency control version number")
    expires_at = models.DateTimeField(db_index=True)
    
    confirmed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='confirmed_ai_proposals')
    confirmed_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)
    correlation_id = models.CharField(max_length=100, db_index=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    executed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', 'status']),
            models.Index(fields=['expires_at']),
        ]

    @property
    def is_expired(self) -> bool:
        return timezone.now() >= self.expires_at

    def __str__(self):
        return f"Proposal {self.action_type} [{self.get_status_display()}] v{self.version} - {self.id}"
