from decimal import Decimal
from django.test import TestCase
from apps.procurement.models import Organization, PurchaseRequest, RFQ
from apps.vendors.models import Category
from apps.accounts.models import OrganizationMembership
from apps.ai_engine.proposals.models import AIActionProposal
from apps.ai_engine.proposals.services import AIProposalService
from apps.core.exceptions import ProposalConcurrencyError
from django.contrib.auth import get_user_model

User = get_user_model()

class PAALProposalsAndLockingTestCase(TestCase):
    def setUp(self):
        self.org = Organization.objects.create(name="Epsilon Enterprises")
        self.category = Category.objects.create(name="IT Hardware & Laptops", code="IT-09")
        self.user = User.objects.create_user(
            email="manager@epsilon.com",
            role=User.Role.PROCUREMENT_MANAGER,
            password="password"
        )
        self.membership = OrganizationMembership.objects.create(
            user=self.user,
            organization=self.org,
            role=User.Role.PROCUREMENT_MANAGER,
            is_default=True
        )

    def test_proposal_lifecycle_and_optimistic_locking(self):
        # 1. Create staged proposal
        payload = {
            "title": "20 MacBook Pro M3 Workstations",
            "budget": 3500000.0,
            "quantity": 20,
            "category_name": "IT Hardware & Laptops",
            "delivery_days": 14,
            "invited_vendor_ids": []
        }
        proposal = AIProposalService.create_proposal(
            action_type="CREATE_PR_AND_RFQ",
            organization=self.org,
            user=self.user,
            payload=payload,
            paal_level="LEVEL_4_COMMITMENT"
        )

        self.assertEqual(proposal.status, AIActionProposal.Status.PENDING)
        self.assertEqual(proposal.version, 1)

        # 2. Confirm and execute
        exec_res = AIProposalService.confirm_and_execute_proposal(
            proposal_id=str(proposal.id),
            user=self.user,
            action="CONFIRM"
        )
        self.assertEqual(exec_res["status"], "EXECUTED")

        # Verify domain entities created
        proposal.refresh_from_db()
        self.assertEqual(proposal.status, AIActionProposal.Status.EXECUTED)
        self.assertEqual(proposal.version, 2)
        
        pr_id = exec_res["created_entities"]["purchase_request_id"]
        rfq_id = exec_res["created_entities"]["rfq_id"]
        self.assertTrue(PurchaseRequest.objects.filter(id=pr_id).exists())
        self.assertTrue(RFQ.objects.filter(id=rfq_id).exists())

        # 3. Concurrency guard: second confirm attempt must raise ProposalConcurrencyError
        with self.assertRaises(ProposalConcurrencyError):
            AIProposalService.confirm_and_execute_proposal(
                proposal_id=str(proposal.id),
                user=self.user,
                action="CONFIRM"
            )
