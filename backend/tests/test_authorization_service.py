from decimal import Decimal
from django.test import TestCase
from apps.procurement.models import Organization, Department, PurchaseRequest, WorkflowRule
from apps.vendors.models import Category
from apps.procurement.services.authorization_service import AuthorizationService
from django.contrib.auth import get_user_model

User = get_user_model()

class AuthorizationServiceTestCase(TestCase):
    def setUp(self):
        self.org = Organization.objects.create(name="Delta Manufacturing")
        self.dept = Department.objects.create(organization=self.org, name="Engineering", annual_budget=50000000)
        self.category = Category.objects.create(name="Raw Steel", code="STEEL-01")

        self.manager = User.objects.create_user(
            email="manager@delta.com",
            role=User.Role.PROCUREMENT_MANAGER,
            approval_limit=Decimal("500000.00"),
            password="password"
        )
        self.finance = User.objects.create_user(
            email="finance@delta.com",
            role=User.Role.FINANCE,
            approval_limit=Decimal("5000000.00"),
            password="password"
        )

    def test_manager_approval_within_limit(self):
        pr = PurchaseRequest.objects.create(
            organization=self.org,
            created_by=self.manager,
            category=self.category,
            title="Drill Bits Batch",
            total_budget=Decimal("250000.00"),
            required_by_date="2026-10-01"
        )
        res = AuthorizationService.can_approve(self.manager, self.org, pr)
        self.assertTrue(res["authorized"])

    def test_manager_approval_exceeding_limit_rejected(self):
        pr = PurchaseRequest.objects.create(
            organization=self.org,
            created_by=self.manager,
            category=self.category,
            title="CNC Milling Machinery",
            total_budget=Decimal("1200000.00"),
            required_by_date="2026-10-01"
        )
        res = AuthorizationService.can_approve(self.manager, self.org, pr)
        self.assertFalse(res["authorized"])
        self.assertIn("exceeds", res["reason"])

    def test_finance_approval_for_high_value(self):
        pr = PurchaseRequest.objects.create(
            organization=self.org,
            created_by=self.manager,
            category=self.category,
            title="Industrial Press Unit",
            total_budget=Decimal("1200000.00"),
            required_by_date="2026-10-01"
        )
        res = AuthorizationService.can_approve(self.finance, self.org, pr)
        self.assertTrue(res["authorized"])
