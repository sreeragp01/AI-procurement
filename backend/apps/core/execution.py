from dataclasses import dataclass, field
from enum import Enum
from typing import Optional, Any
from apps.core.context import get_correlation_id

class ActorType(str, Enum):
    HUMAN = 'HUMAN'
    AI = 'AI'
    SYSTEM = 'SYSTEM'

@dataclass(frozen=True)
class ExecutionContext:
    actor_user: Optional[Any] = None
    actor_type: ActorType = ActorType.HUMAN
    organization: Optional[Any] = None
    correlation_id: str = field(default_factory=get_correlation_id)
    source: str = 'api'

    @property
    def is_ai(self) -> bool:
        return self.actor_type == ActorType.AI

    @property
    def is_human(self) -> bool:
        return self.actor_type == ActorType.HUMAN

def create_execution_context(
    actor_user: Optional[Any] = None,
    actor_type: ActorType = ActorType.HUMAN,
    organization: Optional[Any] = None,
    correlation_id: Optional[str] = None,
    source: str = 'api'
) -> ExecutionContext:
    cid = correlation_id or get_correlation_id()
    return ExecutionContext(
        actor_user=actor_user,
        actor_type=actor_type,
        organization=organization,
        correlation_id=cid,
        source=source
    )
