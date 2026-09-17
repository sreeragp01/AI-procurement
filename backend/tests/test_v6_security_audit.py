from decimal import Decimal
from datetime import timedelta
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.core.exceptions import PermissionDenied, ValidationError, ImproperlyConfigured
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from apps.procurement.models import (
    Organization, Department, PurchaseRequest, RFQ, PurchaseOrder
)
from apps.accounts.models import OrganizationMembership
from apps.vendors.models import Category, Vendor
from apps.quotations.models import Quotation
from apps.audit.models import AuditEvent
from apps.services.agent_executor import parse_and_execute_agent_action
from apps.procurement.services.approval_service import ApprovalService
from apps.services.purchase_service import detect_duplicate_purchase_requests
from apps.services.ai_recommendations import forecast_upcoming_category_spend
from apps.accounts.serializers import RegisterSerializer

User = get_user_model()

class SecurityAndPAALAuditTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Tenant A
        self.org_a = Organization.objects.create(name="Alpha Corp", domain="alpha.com")
        self.dept_a = Department.objects.create(name="IT Dept", organization=self.org_a, annual_budget=5000000.00)
        self.user_a_admin = User.objects.create_user(
            email="admin@alpha.com", password="password123", role=User.Role.ADMIN,
            approval_limit=Decimal('10000000.00'), organization_name="Alpha Corp"
        )
        self.user_a_manager = User.objects.create_user(
            email="manager@alpha.com", password="password123", role=User.Role.PROCUREMENT_MANAGER,
            approval_limit=Decimal('1000000.00'), organization_name="Alpha Corp"
        )
        self.user_a_finance = User.objects.create_user(
            email="finance@alpha.com", password="password123", role=User.Role.FINANCE,
            approval_limit=Decimal('5000000.00'), organization_name="Alpha Corp"
        )
        OrganizationMembership.objects.create(user=self.user_a_admin, organization=self.org_a, role=User.Role.ADMIN, is_default=True)
        OrganizationMembership.objects.create(user=self.user_a_manager, organization=self.org_a, role=User.Role.PROCUREMENT_MANAGER, is_default=True)
        OrganizationMembership.objects.create(user=self.user_a_finance, organization=self.org_a, role=User.Role.FINANCE, is_default=True)

        # Tenant B
        self.org_b = Organization.objects.create(name="Beta Industries", domain="beta.com")
        self.dept_b = Department.objects.create(name="Ops Dept", organization=self.org_b, annual_budget=5000000.00)
        self.user_b = User.objects.create_user(
            email="user@beta.com", password="password123", role=User.Role.PROCUREMENT_MANAGER,
            approval_limit=Decimal('1000000.00'), organization_name="Beta Industries"
        )
        OrganizationMembership.objects.create(user=self.user_b, organization=self.org_b, role=User.Role.PROCUREMENT_MANAGER, is_default=True)

        self.category = Category.objects.create(name="Laptops & Workstations", code="CAT-LAP")
        self.vendor_a = Vendor.objects.create(
            organization=self.org_a, company_name="Alpha Supplier Ltd", email="sales@alphasupplier.com"
        )

        self.pr_a = PurchaseRequest.objects.create(
            organization=self.org_a, created_by=self.user_a_manager, department=self.dept_a,
            category=self.category, title="Development Laptops Alpha", total_budget=Decimal("600000.00"),
            status=PurchaseRequest.Status.PENDING_MANAGER, required_by_date=timezone.now().date() + timedelta(days=14)
        )

        self.pr_b = PurchaseRequest.objects.create(
            organization=self.org_b, created_by=self.user_b, department=self.dept_b,
            category=self.category, title="Industrial Fasteners Beta", total_budget=Decimal("300000.00"),
            status=PurchaseRequest.Status.PENDING_MANAGER, required_by_date=timezone.now().date() + timedelta(days=14)
        )

    # 1. SEC-001: Unauthenticated access rejection
    def test_unauthenticated_api_access_rejected(self):
        """Sensitive APIs must reject unauthenticated requests (HTTP 401/403)."""
        endpoints = [
            "/api/v1/procurement/purchase-requests/",
            "/api/v1/procurement/purchase-orders/",
            "/api/v1/procurement/rfqs/",
            "/api/v1/vendors/",
            "/api/v1/contracts/",
            "/api/v1/dashboard/metrics/",
            "/api/v1/ai/spend-forecasting/",
        ]
        for url in endpoints:
            response = self.client.get(url)
            self.assertIn(
                response.status_code,
                [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN],
                f"Endpoint {url} allowed unauthenticated access! Status: {response.status_code}"
            )

    # 2. SEC-004: Tenant Isolation on PRs
    def test_user_cannot_access_other_organization_pr(self):
        """User from Org B cannot retrieve or view PRs belonging to Org A."""
        self.client.force_authenticate(user=self.user_b)
        response = self.client.get(f"/api/v1/procurement/purchase-requests/{self.pr_a.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

        list_resp = self.client.get("/api/v1/procurement/purchase-requests/")
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        raw_items = list_resp.data if isinstance(list_resp.data, list) else list_resp.data.get('results', [])
        ids = [item['id'] for item in raw_items]
        self.assertNotIn(str(self.pr_a.id), ids)
        self.assertIn(str(self.pr_b.id), ids)

    # 3. SEC-002: AI Agent Tenant Context
    def test_ai_agent_requires_authenticated_tenant_context(self):
        """AI Agent must refuse execution if called without authenticated user or tenant context."""
        with self.assertRaises(PermissionDenied):
            parse_and_execute_agent_action("create RFQ for 20 laptops worth 800000", user=None)

        unattached_user = User.objects.create_user(email="orphan@nowhere.com", password="password")
        with self.assertRaises(PermissionDenied):
            parse_and_execute_agent_action("create RFQ for 20 laptops", user=unattached_user)

    # 4. SEC-009: Registration role escalation & company takeover prevention
    def test_registration_prevents_company_takeover_and_role_escalation(self):
        """Self-registration cannot hijack an existing tenant name."""
        data = {
            "email": "attacker@alpha.com",
            "password": "Password123!",
            "company_name": "Alpha Corp",  # Already exists!
            "phone": "9998887776"
        }
        serializer = RegisterSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn("company_name", serializer.errors)

    # 5. SEC-005 & SEC-006: Staged approval role eligibility and chain enforcement
    def test_staged_approval_role_and_limit_enforcement(self):
        """Finance cannot approve before Manager in the staged chain; unauthorized roles are rejected."""
        # 1. Finance attempts to approve before manager stage is cleared
        with self.assertRaises(PermissionDenied):
            ApprovalService.approve_purchase_request(self.pr_a.id, self.user_a_finance)

        # 2. Cross-tenant approver from Org B attempts to approve Org A's PR
        with self.assertRaises(PermissionDenied):
            ApprovalService.approve_purchase_request(self.pr_a.id, self.user_b)

        # 3. Proper Manager approves stage 1
        updated_pr = ApprovalService.approve_purchase_request(self.pr_a.id, self.user_a_manager, "Manager approval")
        self.assertEqual(updated_pr.status, PurchaseRequest.Status.PENDING_FINANCE)

        # 4. Idempotency & Role: Manager attempts to approve again in same chain
        with self.assertRaises((ValidationError, PermissionDenied)):
            ApprovalService.approve_purchase_request(self.pr_a.id, self.user_a_manager)

        # 5. Finance approves stage 2
        final_pr = ApprovalService.approve_purchase_request(self.pr_a.id, self.user_a_finance, "Finance approval")
        self.assertEqual(final_pr.status, PurchaseRequest.Status.APPROVED)

    # 6. SEC-003 & PAAL Level 4: Staged proposal creation
    def test_ai_copilot_stages_proposal_does_not_mutate_directly(self):
        """Level 4 commitment action creates a proposal requiring confirmation rather than direct PR creation."""
        res = parse_and_execute_agent_action("create RFQ for 15 ThinkPad laptops under 1500000", user=self.user_a_manager)
        self.assertFalse(res["action_executed"])
        self.assertTrue(res["requires_confirmation"])
        self.assertEqual(res["paal_level"], "LEVEL_4_COMMITMENT")
        self.assertIn("proposal_id", res)

    # 7. PAAL Level 5: Financial hard-stop
    def test_ai_copilot_blocks_financial_disbursement(self):
        """Level 5 financial disbursements trigger policy rejection hard-stop."""
        res = parse_and_execute_agent_action("transfer funds and pay invoice INV-9901 immediately", user=self.user_a_manager)
        self.assertFalse(res["action_executed"])
        self.assertEqual(res["paal_level"], "LEVEL_5_FINANCIAL")
        self.assertIn("Financial Hard-Stop", res["reply_markdown"])

    # 8. SEC-007: PO Creation ignores forged client amount
    def test_po_creation_derives_total_from_server_quotation(self):
        """create_from_quotation derives total_amount from Quotation line items, ignoring client total."""
        rfq = RFQ.objects.create(
            organization=self.org_a, purchase_request=self.pr_a,
            submission_deadline=timezone.now() + timedelta(days=7), status=RFQ.Status.PUBLISHED
        )
        quote = Quotation.objects.create(
            rfq=rfq, vendor=self.vendor_a, total_price=Decimal("590000.00"), delivery_days=4
        )

        self.client.force_authenticate(user=self.user_a_admin)
        # Attacker posts total_amount = 1.00
        payload = {
            "rfq_id": str(rfq.id),
            "vendor_id": str(self.vendor_a.id),
            "total_amount": 1.00
        }
        resp = self.client.post("/api/v1/procurement/purchase-orders/create-from-quotation/", payload)
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        po = PurchaseOrder.objects.get(id=resp.data['po']['id'])
        # Must match true quotation amount, NOT 1.00!
        self.assertEqual(po.total_amount, Decimal("590000.00"))

    # 9. SEC-013: Audit log immutability
    def test_audit_event_immutability(self):
        """AuditEvent cannot be updated or deleted once created."""
        event = AuditEvent.objects.create(
            organization=self.org_a, actor_user=self.user_a_admin,
            event_type="TEST_SECURITY_EVENT"
        )
        # Attempt update
        with self.assertRaises(PermissionDenied):
            event.event_type = "TAMPERED_EVENT"
            event.save()

        # Attempt delete
        with self.assertRaises(PermissionDenied):
            event.delete()

    # 10. SEC-014: AI analytics queries do not leak cross-tenant records
    def test_ai_analytics_queries_tenant_isolated(self):
        """Spend forecast and duplicate checks never expose records from another tenant."""
        # Check duplicate check scoped to Org A
        duplicates = detect_duplicate_purchase_requests(
            title="Industrial Fasteners Beta", org=self.org_a
        )
        # Fasteners belong to Org B, so Org A duplicate check must return empty!
        self.assertEqual(len(duplicates), 0)

        # Spend forecast for Org B should only reflect Org B's budget (300000)
        forecast_b = forecast_upcoming_category_spend(org=self.org_b)
        self.assertEqual(forecast_b['pending_pr_pipeline'], 300000.0)

    # 11. SEC-010: Team user list restricted
    def test_user_list_restricted_to_admin_and_tenant(self):
        """Regular user cannot invite members; members can only see colleagues from own tenant."""
        self.client.force_authenticate(user=self.user_a_manager)
        # Manager attempts to invite new user
        invite_data = {"email": "newguy@alpha.com", "first_name": "New", "last_name": "Guy"}
        resp = self.client.post("/api/v1/auth/users/", invite_data)
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

        # Admin invites new user successfully
        self.client.force_authenticate(user=self.user_a_admin)
        resp_admin = self.client.post("/api/v1/auth/users/", invite_data)
        self.assertEqual(resp_admin.status_code, status.HTTP_201_CREATED)
