import uuid
from contextvars import ContextVar
from typing import Optional, Any

# ContextVar definitions for request-scoped state
_current_tenant: ContextVar[Optional[Any]] = ContextVar('current_tenant', default=None)
_current_correlation_id: ContextVar[str] = ContextVar('current_correlation_id', default='')
_current_execution_context: ContextVar[Optional[Any]] = ContextVar('current_execution_context', default=None)

def get_current_tenant() -> Optional[Any]:
    return _current_tenant.get()

def set_current_tenant(tenant: Optional[Any]):
    return _current_tenant.set(tenant)

def reset_current_tenant(token):
    _current_tenant.reset(token)

def get_correlation_id() -> str:
    cid = _current_correlation_id.get()
    if not cid:
        cid = str(uuid.uuid4())
        _current_correlation_id.set(cid)
    return cid

def set_correlation_id(correlation_id: str):
    return _current_correlation_id.set(correlation_id)

def reset_correlation_id(token):
    _current_correlation_id.reset(token)

def get_execution_context() -> Optional[Any]:
    return _current_execution_context.get()

def set_execution_context(ctx: Optional[Any]):
    return _current_execution_context.set(ctx)

def reset_execution_context(token):
    _current_execution_context.reset(token)
