from apps.ai_engine.governance.action_levels import PAALLevel
from apps.ai_engine.governance.policies import ACTION_POLICIES
from apps.core.exceptions import FinancialHardStopException, SecurityException

class PAALEvaluator:
    """
    Evaluates AI-detected actions against the Procurement AI Action Level (PAAL) policy.
    Enforces human confirmation gates and strictly blocks financial settlements.
    """
    @classmethod
    def evaluate_action(cls, action_type: str, user, organization) -> dict:
        policy = ACTION_POLICIES.get(action_type)
        if not policy:
            return {
                "allowed": False,
                "level": PAALLevel.LEVEL_4_COMMITMENT,
                "requires_confirmation": True,
                "reason": f"Unknown action type '{action_type}'. Defaulting to high-risk confirmation gate."
            }

        level = policy['level']

        # DUAL FINANCIAL HARD-STOP (Level 5)
        if level == PAALLevel.LEVEL_5_FINANCIAL:
            raise FinancialHardStopException(
                "Financial settlements and invoice disbursements are strictly forbidden for AI actors. "
                "Disbursements require direct human Finance authorization."
            )

        # Check role permission
        if user and user.is_authenticated:
            allowed_roles = policy.get('allowed_roles', [])
            if allowed_roles and user.role not in allowed_roles:
                return {
                    "allowed": False,
                    "level": level,
                    "requires_confirmation": True,
                    "reason": f"Role '{user.role}' is not authorized for action '{action_type}'."
                }

        return {
            "allowed": True,
            "level": level,
            "requires_confirmation": policy.get('requires_confirmation', False),
            "reason": "Authorized under PAAL policy."
        }
