from enum import Enum

class PAALLevel(str, Enum):
    """
    Procurement AI Action Level (PAAL) Classification.
    Dictates execution boundaries, human confirmation gates, and financial safety.
    """
    LEVEL_0_READ = 'LEVEL_0_READ'               # Read-only queries, summaries, metrics
    LEVEL_1_ANALYZE = 'LEVEL_1_ANALYZE'         # Quote comparisons, contract audits, scoring
    LEVEL_2_DRAFT = 'LEVEL_2_DRAFT'             # Draft PR or RFQ preparation (saved as DRAFT)
    LEVEL_3_OPERATIONAL = 'LEVEL_3_OPERATIONAL' # Staged supplier invitations, vendor status updates
    LEVEL_4_COMMITMENT = 'LEVEL_4_COMMITMENT'   # Publishing RFQs, Awarding Purchase Orders
    LEVEL_5_FINANCIAL = 'LEVEL_5_FINANCIAL'     # Invoice payments, disbursements (FORBIDDEN FOR AI)
