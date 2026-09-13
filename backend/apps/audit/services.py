import logging
from typing import Optional, Any
from apps.audit.models import AuditEvent
from apps.core.context import get_correlation_id, get_current_tenant, get_execution_context

logger = logging.getLogger(__name__)

class AuditService:
    """
    Centralized auditing service for compliance, security events,
    domain lifecycle transitions, and AI actions.
    """
    @classmethod
    def record(
        cls,
        event_type: str,
        organization: Optional[Any] = None,
        actor_user: Optional[Any] = None,
        actor_type: str = 'HUMAN',
        entity_type: str = '',
        entity_id: str = '',
        correlation_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        metadata: Optional[dict] = None
    ) -> AuditEvent:
        try:
            # Resolve defaults from request ContextVar if not passed explicitly
            cid = correlation_id or get_correlation_id()
            org = organization or get_current_tenant()
            exec_ctx = get_execution_context()

            if exec_ctx:
                if not actor_user:
                    actor_user = exec_ctx.actor_user
                if actor_type == 'HUMAN' and exec_ctx.is_ai:
                    actor_type = 'AI'
                if not org:
                    org = exec_ctx.organization

            event = AuditEvent.objects.create(
                organization=org,
                actor_user=actor_user if (actor_user and actor_user.is_authenticated) else None,
                actor_type=actor_type,
                event_type=event_type,
                entity_type=entity_type,
                entity_id=str(entity_id),
                correlation_id=cid,
                ip_address=ip_address,
                metadata=metadata or {}
            )
            return event
        except Exception as e:
            logger.error(f"Failed to record AuditEvent for {event_type}: {e}")
            return None
