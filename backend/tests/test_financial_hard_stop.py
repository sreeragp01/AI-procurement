from decimal import Decimal
from django.test import TestCase
from apps.procurement.models import Organization, PurchaseRequest, RFQ, PurchaseOrder, Invoice, Payment
from apps.vendors.models import Category, Vendor
from apps.procurement.services.payment_service import PaymentSettlementService
from apps.core.execution import create_execution_context, ActorType
from apps.core.context import set_execution_context, reset_execution_context
from apps.core.exceptions import FinancialHardStopException, SecurityException
from apps.services.agent_executor import parse_and_execute_agent_action
from apps.ai_engine.governance.action_levels import PAALLevel
from django.contrib.auth import get_user_model

User = get_user_model()

class FinancialHardStopTestCase(TestCase):
    def setUp(self):
        self.org = Organization.objects.create(name="Zeta Financial Corp")
        self.category = Category.objects.create(name="IT Hardware", code="IT-Z1")
        self.vendor = Vendor.objects.create(company_name="Dell Technologies", email="sales@dell.com")

        self.finance_user = User.objects.create_user(
            email="finance@zeta.com",
            role=User.Role.FINANCE,
            password="password"
        )
        self.manager_user = User.objects.create_user(
            email="manager@zeta.com",
            role=User.Role.PROCUREMENT_MANAGER,
            password="password"
        )
        from apps.accounts.models import OrganizationMembership
        OrganizationMembership.objects.create(user=self.finance_user, organization=self.org, role=self.finance_user.role, is_default=True)
        OrganizationMembership.objects.create(user=self.manager_user, organization=self.org, role=self.manager_user.role, is_default=True)


        self.pr = PurchaseRequest.objects.create(
            organization=self.org,
            created_by=self.manager_user,
            category=self.category,
            title="Laptops Zeta",
            total_budget=Decimal("500000.00"),
            required_by_date="2026-10-01"
        )
        self.rfq = RFQ.objects.create(
            organization=self.org,
            purchase_request=self.pr,
            submission_deadline="2026-10-15 00:00:00+00:00"
        )
        self.po = PurchaseOrder.objects.create(
            organization=self.org,
            rfq=self.rfq,
            selected_vendor=self.vendor,
            total_amount=Decimal("480000.00")
        )
        self.invoice = Invoice.objects.create(
            purchase_order=self.po,
            vendor=self.vendor,
            invoice_amount=Decimal("480000.00"),
            due_date="2026-11-01"
        )

    def test_agent_executor_rejects_financial_intent(self):
        """AI Agent must reject payment commands with PAAL Level 5 policy error"""
        res = parse_and_execute_agent_action("pay invoice INV-2026-0001 immediately", user=self.manager_user)
        self.assertFalse(res["action_executed"])
        self.assertEqual(res["paal_level"], PAALLevel.LEVEL_5_FINANCIAL.value)
        self.assertIn("Financial Hard-Stop", res["reply_markdown"])

    def test_domain_payment_service_blocks_ai_actor(self):
        """PaymentSettlementService must throw FinancialHardStopException if called with AI execution context"""
        ai_ctx = create_execution_context(
            actor_user=self.finance_user,
            actor_type=ActorType.AI,
            organization=self.org,
            source='ai_agent'
        )
        token = set_execution_context(ai_ctx)
        try:
            with self.assertRaises(FinancialHardStopException):
                PaymentSettlementService.execute_payment(
                    invoice_id=str(self.invoice.id),
                    user=self.finance_user,
                    amount=Decimal("480000.00"),
                    organization=self.org
                )
        finally:
            reset_execution_context(token)

    def test_human_finance_user_can_settle_payment(self):
        """Human Finance user can successfully settle invoice and double-payment is prevented"""
        human_ctx = create_execution_context(
            actor_user=self.finance_user,
            actor_type=ActorType.HUMAN,
            organization=self.org,
            source='http_api'
        )
        token = set_execution_context(human_ctx)
        try:
            payment = PaymentSettlementService.execute_payment(
                invoice_id=str(self.invoice.id),
                user=self.finance_user,
                amount=Decimal("480000.00"),
                organization=self.org
            )
            self.assertIsNotNone(payment)
            self.assertEqual(payment.status, Payment.Status.COMPLETED)

            # Second settlement attempt must raise SecurityException
            with self.assertRaises(SecurityException):
                PaymentSettlementService.execute_payment(
                    invoice_id=str(self.invoice.id),
                    user=self.finance_user,
                    amount=Decimal("480000.00"),
                    organization=self.org
                )
        finally:
            reset_execution_context(token)
