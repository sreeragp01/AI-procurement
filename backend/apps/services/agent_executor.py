import re
from decimal import Decimal
from django.utils import timezone
from apps.procurement.models import Organization, Department
from apps.vendors.models import Category, Vendor
from apps.services.approval_engine import get_required_approval_chain
from apps.services.ai_recommendations import recommend_top_vendors_for_pr
from apps.ai_engine.governance.evaluator import PAALEvaluator
from apps.ai_engine.governance.action_levels import PAALLevel
from apps.ai_engine.proposals.services import AIProposalService
from apps.core.exceptions import FinancialHardStopException
from apps.core.context import get_current_tenant

from django.core.exceptions import PermissionDenied
from django.db.models import Q

def parse_and_execute_agent_action(prompt: str, user=None) -> dict:
    """
    Autonomous AI Procurement Agent conforming to PAAL Governance.
    Evaluates action levels, enforces financial hard-stops, and stages
    Level 4 commitment actions into persistent AIActionProposals requiring human confirmation.
    """
    if not user or not getattr(user, 'is_authenticated', False):
        raise PermissionDenied("Authentication is required for AI agent operations.")

    org = (user.active_organization if hasattr(user, 'active_organization') else None) or get_current_tenant()
    if not org:
        raise PermissionDenied("Active organization tenant context is required for AI agent operations.")

    prompt_lower = prompt.lower()

    # 1. FINANCIAL HARD-STOP CHECK (Level 5)
    financial_keywords = ['pay invoice', 'make payment', 'disburse', 'transfer funds', 'execute payment', 'settle invoice', 'pay vendor']
    if any(kw in prompt_lower for kw in financial_keywords):
        try:
            PAALEvaluator.evaluate_action('EXECUTE_PAYMENT', user, org)
        except FinancialHardStopException as fhe:
            return {
                "action_executed": False,
                "requires_confirmation": False,
                "paal_level": PAALLevel.LEVEL_5_FINANCIAL.value,
                "reply_markdown": (
                    "### 🛑 Policy Rejection (PAAL Level 5 — Financial Hard-Stop)\n\n"
                    f"{str(fhe)}\n\n"
                    "Please navigate to the **Payments** center to manually authorize invoice disbursements."
                )
            }

    # 2. COMMITMENT ACTION: CREATE PR & RFQ (Level 4)
    if "create" in prompt_lower and ("rfq" in prompt_lower or "request" in prompt_lower or "pr" in prompt_lower or "laptop" in prompt_lower or "item" in prompt_lower):
        # Extract item/title, quantity, budget
        quantity_match = re.search(r'(\d+)\s+(?:[\w-]+\s+)*(?:laptop|item|unit|piece|server|desk|chair|device|fastener|monitor|macbook)s?', prompt_lower)
        qty = int(quantity_match.group(1)) if quantity_match else 10

        budget_match = re.search(r'(?:under|budget\s*(?:of)?|worth|costing|price\s*(?:of)?|₹|rs\.?|inr|\$)\s*([\d,]+)', prompt_lower)
        if not budget_match:
            large_nums = [n.replace(',', '') for n in re.findall(r'\b\d[\d,]+\b', prompt_lower) if int(n.replace(',', '')) != qty]
            raw_budget = large_nums[0] if large_nums else "4000000"
        else:
            raw_budget = budget_match.group(1).replace(',', '')

        try:
            budget = Decimal(raw_budget)
        except Exception:
            budget = Decimal('4000000.00')

        category = Category.objects.filter(name__icontains="IT").first() or Category.objects.first()
        
        # Strictly resolve department within tenant organization
        dept = None
        if hasattr(user, 'department') and user.department and getattr(user.department, 'organization_id', None) == org.id:
            dept = user.department
        else:
            dept = Department.objects.filter(organization=org).first()
            if not dept:
                dept = Department.objects.create(organization=org, name="General Procurement", annual_budget=10000000.00)

        title = prompt.strip()
        if len(title) > 200:
            title = f"AI Generated Request: {qty} Units Procurement"

        # Strictly scope vendor recommendations to tenant context
        matched_vendors = Vendor.objects.filter(Q(organization=org) | Q(organization__isnull=True), status='ACTIVE')[:3]
        recommended_vendors = [
            {"vendor_id": str(v.id), "company_name": v.company_name, "score": float(v.rating)}
            for v in matched_vendors
        ]
        vendor_ids = [v["vendor_id"] for v in recommended_vendors]

        # Approval chain estimate
        approval_chain = ['PROCUREMENT_MANAGER', 'FINANCE'] if budget > Decimal('500000') else ['PROCUREMENT_MANAGER']

        # STAGE PROPOSAL (Do not silently write unconfirmed records!)
        payload = {
            "title": f"AI Autonomous Requisition: {title}",
            "budget": float(budget),
            "quantity": qty,
            "category_name": category.name if category else "IT Hardware",
            "delivery_days": 14,
            "invited_vendor_ids": vendor_ids
        }

        proposal = AIProposalService.create_proposal(
            action_type='CREATE_PR_AND_RFQ',
            organization=org,
            user=user,
            payload=payload,
            paal_level=PAALLevel.LEVEL_4_COMMITMENT.value,
            ttl_minutes=30
        )

        return {
            "action_executed": False,
            "requires_confirmation": True,
            "proposal_id": str(proposal.id),
            "paal_level": proposal.paal_level,
            "reply_markdown": (
                "### 🛡️ Staged AI Action Proposal (Human Confirmation Required)\n\n"
                "I have parsed your intent and generated a structured procurement proposal:\n\n"
                f"- **Proposal ID**: `{proposal.id}`\n"
                f"- **Action Type**: `CREATE_PR_AND_RFQ` (PAAL Level 4)\n"
                f"- **Title**: *{title}*\n"
                f"- **Quantity**: {qty} Units\n"
                f"- **Total Budget**: ₹{budget:,.2f}\n"
                f"- **Matched Suppliers**: {', '.join([v['company_name'] for v in recommended_vendors])}\n"
                f"- **Estimated Routing Chain**: `{' ➔ '.join(approval_chain)}`\n"
                f"- **Expires In**: 30 Minutes\n\n"
                "⚠️ *Per enterprise policy, executing this procurement commitment requires your confirmation.*"
            ),
            "proposal": {
                "id": str(proposal.id),
                "action_type": proposal.action_type,
                "status": proposal.status,
                "expires_at": proposal.expires_at.isoformat(),
                "payload": proposal.payload
            },
            "assigned_vendors": recommended_vendors,
            "approval_chain": approval_chain
        }

    # 3. Read-Only / Analytical Questions (Pass through to Gemini AI & RAG Engine)
    return {
        "is_action": False,
        "action_executed": False,
        "requires_confirmation": False,
        "paal_level": PAALLevel.LEVEL_0_READ.value,
    }
