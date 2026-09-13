from decimal import Decimal
from typing import Optional, Any
from apps.procurement.models import WorkflowRule

class ApprovalPolicyEvaluator:
    """
    Pluggable policy evaluator assessing multi-dimensional procurement criteria:
    Department, Role, Purchase Category, Budget Amount, and Stage.
    """
    @classmethod
    def evaluate_approval_eligibility(
        cls,
        user,
        organization,
        amount: Decimal,
        category: Optional[Any] = None,
        department: Optional[Any] = None,
        stage: str = 'MANAGER'
    ) -> dict:
        if not user or not user.is_authenticated:
            return {"eligible": False, "reason": "User is not authenticated."}

        # Admin override
        if user.role == 'ADMIN':
            return {"eligible": True, "reason": "System Administrator authorization."}

        # 1. Custom Workflow Rule evaluation
        active_rules = WorkflowRule.objects.filter(
            organization=organization,
            is_active=True,
            min_amount__lte=amount,
            max_amount__gte=amount
        )
        if category:
            cat_rules = active_rules.filter(category=category)
            if cat_rules.exists():
                active_rules = cat_rules

        for rule in active_rules:
            chain = rule.approval_chain or []
            if user.role in chain:
                return {
                    "eligible": True,
                    "reason": f"Approved under workflow rule '{rule.rule_name}' for role {user.role}."
                }

        # 2. Role-based fallback evaluation
        # Resolve approval limit from user or active membership
        limit = getattr(user, 'approval_limit', Decimal('500000.00'))
        if hasattr(user, 'memberships'):
            membership = user.memberships.filter(organization=organization, is_active=True).first()
            if membership and membership.approval_limit:
                limit = membership.approval_limit

        if user.role == 'DEPARTMENT_HEAD':
            if department and user.department_name != getattr(department, 'name', ''):
                return {"eligible": False, "reason": "User does not belong to the requisition's department."}
            if amount <= limit:
                return {"eligible": True, "reason": "Authorized within Department Head limit."}

        if user.role == 'PROCUREMENT_MANAGER':
            if amount <= limit:
                return {"eligible": True, "reason": "Authorized within Procurement Manager limit."}

        if user.role == 'FINANCE':
            if amount <= limit:
                return {"eligible": True, "reason": "Authorized within Finance Approver limit."}

        return {
            "eligible": False,
            "reason": f"Requisition amount ₹{amount:,.2f} exceeds user approval limit of ₹{limit:,.2f}."
        }
