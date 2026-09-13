from apps.ai_engine.governance.action_levels import PAALLevel

# Mapping of AI Action Types to PAAL levels and required confirmation policy
ACTION_POLICIES = {
    'QUERY_SPEND': {
        'level': PAALLevel.LEVEL_0_READ,
        'requires_confirmation': False,
        'allowed_roles': ['ADMIN', 'PROCUREMENT_MANAGER', 'DEPARTMENT_HEAD', 'FINANCE', 'VIEWER']
    },
    'COMPARE_QUOTES': {
        'level': PAALLevel.LEVEL_1_ANALYZE,
        'requires_confirmation': False,
        'allowed_roles': ['ADMIN', 'PROCUREMENT_MANAGER', 'FINANCE']
    },
    'AUDIT_CONTRACT': {
        'level': PAALLevel.LEVEL_1_ANALYZE,
        'requires_confirmation': False,
        'allowed_roles': ['ADMIN', 'PROCUREMENT_MANAGER', 'FINANCE', 'VIEWER']
    },
    'DRAFT_PURCHASE_REQUEST': {
        'level': PAALLevel.LEVEL_2_DRAFT,
        'requires_confirmation': False,
        'allowed_roles': ['ADMIN', 'PROCUREMENT_MANAGER', 'DEPARTMENT_HEAD']
    },
    'INVITE_SUPPLIERS': {
        'level': PAALLevel.LEVEL_3_OPERATIONAL,
        'requires_confirmation': True,
        'allowed_roles': ['ADMIN', 'PROCUREMENT_MANAGER']
    },
    'CREATE_PR_AND_RFQ': {
        'level': PAALLevel.LEVEL_4_COMMITMENT,
        'requires_confirmation': True,
        'allowed_roles': ['ADMIN', 'PROCUREMENT_MANAGER']
    },
    'AWARD_PURCHASE_ORDER': {
        'level': PAALLevel.LEVEL_4_COMMITMENT,
        'requires_confirmation': True,
        'allowed_roles': ['ADMIN', 'PROCUREMENT_MANAGER']
    },
    'EXECUTE_PAYMENT': {
        'level': PAALLevel.LEVEL_5_FINANCIAL,
        'requires_confirmation': True,
        'allowed_roles': []  # STRICTLY FORBIDDEN FOR AI
    }
}
