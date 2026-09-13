from decimal import Decimal
from django.test import TestCase
from django.db import IntegrityError
from apps.procurement.models import Organization, PurchaseRequest, Department
from apps.vendors.models import Category
from apps.accounts.models import OrganizationMembership
from django.contrib.auth import get_user_model

User = get_user_model()

class TenancyAndMembershipTestCase(TestCase):
    def setUp(self):
        self.org_a = Organization.objects.create(name="Tenant Alpha Corp")
        self.org_b = Organization.objects.create(name="Tenant Beta Ltd")
        self.category = Category.objects.create(name="Office Equipment", code="OFF-01")
        
        self.user_a = User.objects.create_user(email="alice@alpha.com", password="password123")
        self.user_b = User.objects.create_user(email="bob@beta.com", password="password123")

        # Create memberships
        self.membership_a = OrganizationMembership.objects.create(
            user=self.user_a,
            organization=self.org_a,
            role=User.Role.PROCUREMENT_MANAGER,
            is_default=True
        )
        self.membership_b = OrganizationMembership.objects.create(
            user=self.user_b,
            organization=self.org_b,
            role=User.Role.PROCUREMENT_MANAGER,
            is_default=True
        )

    def test_membership_uniqueness_constraint(self):
        """Duplicate membership for the same user and organization must raise IntegrityError"""
        with self.assertRaises(IntegrityError):
            OrganizationMembership.objects.create(
                user=self.user_a,
                organization=self.org_a,
                role=User.Role.FINANCE
            )

    def test_user_active_organization_property(self):
        """User active_organization resolves to default active membership"""
        self.assertEqual(self.user_a.active_organization, self.org_a)
        self.assertEqual(self.user_b.active_organization, self.org_b)

    def test_explicit_for_tenant_queryset_isolation(self):
        """TenantQuerySet.for_tenant(org) strictly isolates tenant records"""
        pr_a = PurchaseRequest.objects.create(
            organization=self.org_a,
            created_by=self.user_a,
            category=self.category,
            title="Alpha Projector Supplies",
            total_budget=Decimal("50000.00"),
            required_by_date="2026-10-01"
        )
        pr_b = PurchaseRequest.objects.create(
            organization=self.org_b,
            created_by=self.user_b,
            category=self.category,
            title="Beta Server Blades",
            total_budget=Decimal("150000.00"),
            required_by_date="2026-10-01"
        )

        alpha_prs = PurchaseRequest.objects.for_tenant(self.org_a)
        beta_prs = PurchaseRequest.objects.for_tenant(self.org_b)

        self.assertIn(pr_a, alpha_prs)
        self.assertNotIn(pr_b, alpha_prs)
        self.assertIn(pr_b, beta_prs)
        self.assertNotIn(pr_a, beta_prs)
