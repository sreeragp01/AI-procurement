class CoreException(Exception):
    """Base exception for all apps.core errors."""
    pass

class TenancyException(CoreException):
    """Raised when tenant boundary is missing or invalid."""
    pass

class CrossTenantAccessError(TenancyException):
    """Raised when an actor attempts to view/modify resources belonging to another tenant."""
    pass

class SecurityException(CoreException):
    """Raised on unauthorized or forbidden actions."""
    pass

class FinancialHardStopException(SecurityException):
    """Raised when AI actor attempts to execute financial disbursement or payment."""
    pass

class ProposalException(CoreException):
    """Base exception for action proposals."""
    pass

class ProposalExpiredError(ProposalException):
    """Raised when attempting to execute an expired action proposal."""
    pass

class ProposalConcurrencyError(ProposalException):
    """Raised when proposal is modified or executed concurrently."""
    pass
