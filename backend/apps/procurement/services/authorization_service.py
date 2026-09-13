import logging
from apps.procurement.services.approval_policy import ApprovalPolicyEvaluator
from apps.core.execution import ActorType, ExecutionContext

logger = logging.getLogger(__name__)

class AuthorizationService:
    """
    Unified domain authorization service used by DRF permission classes,
    API views, and the AI Governance PAAL engine.
    """
    @classmethod
    def can_view(cls, user, organization, resource) -> bool:
        if not user or not user.is_authenticated:
            return False
        # Verify tenant boundary
        res_org = getattr(resource, 'organization', None)
        if res_org and organization and res_org.id != organization.id:
            return False
        return True

    @classmethod
    def can_create(cls, user, organization, resource_type: str, data: dict = None) -> bool:
        if not user or not user.is_authenticated:
            return False
        if user.role == 'VIEWER':
            return False
        if resource_type == 'PURCHASE_REQUEST':
            return user.role in ['ADMIN', 'PROCUREMENT_MANAGER', 'DEPARTMENT_HEAD']
        if resource_type == 'RFQ':
            return user.role in ['ADMIN', 'PROCUREMENT_MANAGER']
        if resource_type == 'PURCHASE_ORDER':
            return user.role in ['ADMIN', 'PROCUREMENT_MANAGER', 'FINANCE']
        if resource_type == 'PAYMENT':
            return user.role in ['ADMIN', 'FINANCE']
        return True

    @classmethod
    def can_approve(cls, user, organization, purchase_request) -> dict:
        if not user or not user.is_authenticated:
            return {"authorized": False, "reason": "Unauthenticated."}
        if user.role == 'VIEWER':
            return {"authorized": False, "reason": "Auditors and viewers cannot approve requisitions."}
        if user.role == 'VENDOR':
            return {"authorized": False, "reason": "Vendors cannot approve internal purchase requests."}

        # Check tenant match
        if purchase_request.organization_id != organization.id:
            return {"authorized": False, "reason": "Cross-tenant approval is forbidden."}

        # Evaluate against multi-criteria ApprovalPolicy
        eval_res = ApprovalPolicyEvaluator.evaluate_approval_eligibility(
            user=user,
            organization=organization,
            amount=purchase_request.total_budget,
            category=purchase_request.category,
            department=purchase_request.department,
            stage=purchase_request.status
        )
        return {
            "authorized": eval_res.get("eligible", False),
            "reason": eval_res.get("reason", "")
        }

    @classmethod
    def can_publish_rfq(cls, user, organization, rfq) -> dict:
        if not user or not user.is_authenticated:
            return {"authorized": False, "reason": "Unauthenticated."}
        if user.role not in ['ADMIN', 'PROCUREMENT_MANAGER']:
            return {"authorized": False, "reason": "Only Procurement Managers or Admins can publish RFQs."}
        if rfq.organization_id != organization.id:
            return {"authorized": False, "reason": "Cross-tenant RFQ publication is forbidden."}
        return {"authorized": True, "reason": "Authorized."}

    @classmethod
    def can_award_po(cls, user, organization, quotation) -> dict:
        if not user or not user.is_authenticated:
            return {"authorized": False, "reason": "Unauthenticated."}
        if user.role not in ['ADMIN', 'PROCUREMENT_MANAGER', 'FINANCE']:
            return {"authorized": False, "reason": "Only Procurement Managers or Finance can award POs."}
        return {"authorized": True, "reason": "Authorized."}

    @classmethod
    def can_pay(cls, user, organization, invoice, execution_context: ExecutionContext = None) -> dict:
        # 1. AI Actor Hard-Stop check
        if execution_context and execution_context.is_ai:
            return {
                "authorized": False,
                "reason": "AI actors are strictly forbidden from initiating financial settlements."
            }

        # 2. Human user permission check
        if not user or not user.is_authenticated:
            return {"authorized": False, "reason": "Unauthenticated."}
        if user.role not in ['ADMIN', 'FINANCE']:
            return {"authorized": False, "reason": "Only Finance personnel or Admins can authorize payments."}

        return {"authorized": True, "reason": "Authorized for settlement."}
