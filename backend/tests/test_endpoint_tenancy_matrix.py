from decimal import Decimal
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework import status
from apps.procurement.models import (
    Organization, Department, PurchaseRequest, PurchaseRequestItem,
    RFQ, VendorInvitation, PurchaseOrder, GoodsReceipt, Invoice, Payment, Notification
)
from apps.vendors.models import Category, Vendor
from apps.quotations.models import Quotation
from apps.contracts.models import Contract
from apps.ai_engine.proposals.models import AIActionProposal
from apps.audit.models import AuditEvent
from apps.accounts.models import OrganizationMembership
from django.contrib.auth import get_user_model

User = get_user_model()

class EndpointTenancyMatrixTestCase(APITestCase):
    """
    Exhaustive endpoint-level test matrix verifying zero cross-tenant leakage across:
    - PurchaseRequest, PurchaseRequestItem, RFQ, VendorInvitation, Quotation,
      PurchaseOrder, GoodsReceipt, Invoice, Payment, Contract, Notification,
      AIActionProposal, AuditEvent.
    Verifies GET, POST, PATCH, and DELETE operations.
    """
    def setUp(self):
        # 1. Create two distinct tenant organizations
        self.org_a = Organization.objects.create(name="Tenant Alpha Corp")
        self.org_b = Organization.objects.create(name="Tenant Beta Ltd")

        self.category = Category.objects.create(name="IT Hardware", code="ITH-TEST")
        self.vendor = Vendor.objects.create(company_name="Hardware Co", email="info@hw.com")

        # 2. Create users for both tenants
        self.user_a = User.objects.create_user(email="alice@alpha.com", password="password123", role=User.Role.PROCUREMENT_MANAGER)
        self.user_b = User.objects.create_user(email="bob@beta.com", password="password123", role=User.Role.PROCUREMENT_MANAGER)

        OrganizationMembership.objects.create(user=self.user_a, organization=self.org_a, is_default=True)
        OrganizationMembership.objects.create(user=self.user_b, organization=self.org_b, is_default=True)

        # 3. Create Tenant B records across all 13 tenant-owned entities
        self.pr_b = PurchaseRequest.objects.create(
            organization=self.org_b,
            created_by=self.user_b,
            category=self.category,
            title="Beta Confidential Requisition",
            total_budget=Decimal("500000.00"),
            required_by_date="2026-11-01"
        )
        self.pri_b = PurchaseRequestItem.objects.create(
            purchase_request=self.pr_b,
            item_name="Beta Secret Item",
            quantity=5,
            target_unit_price=Decimal("100000.00")
        )
        self.rfq_b = RFQ.objects.create(
            organization=self.org_b,
            purchase_request=self.pr_b,
            submission_deadline=timezone.now() + timezone.timedelta(days=7)
        )
        self.invitation_b = VendorInvitation.objects.create(
            rfq=self.rfq_b,
            vendor=self.vendor
        )
        self.quote_b = Quotation.objects.create(
            rfq=self.rfq_b,
            vendor=self.vendor,
            total_price=Decimal("490000.00")
        )
        self.po_b = PurchaseOrder.objects.create(
            organization=self.org_b,
            rfq=self.rfq_b,
            selected_vendor=self.vendor,
            total_amount=Decimal("490000.00")
        )
        self.grn_b = GoodsReceipt.objects.create(
            purchase_order=self.po_b,
            received_by=self.user_b
        )
        self.invoice_b = Invoice.objects.create(
            purchase_order=self.po_b,
            vendor=self.vendor,
            invoice_amount=Decimal("490000.00"),
            due_date="2026-12-01"
        )
        self.payment_b = Payment.objects.create(
            invoice=self.invoice_b,
            amount_paid=Decimal("490000.00")
        )
        self.contract_b = Contract.objects.create(
            organization=self.org_b,
            vendor=self.vendor,
            title="Beta Master Agreement",
            start_date="2026-01-01",
            end_date="2026-12-31",
            value=Decimal("1000000.00")
        )
        self.notif_b = Notification.objects.create(
            organization=self.org_b,
            user=self.user_b,
            title="Beta Alert",
            message="Internal Beta Message"
        )
        self.proposal_b = AIActionProposal.objects.create(
            organization=self.org_b,
            created_by=self.user_b,
            action_type="CREATE_PR_AND_RFQ",
            expires_at=timezone.now() + timezone.timedelta(hours=1)
        )
        self.audit_b = AuditEvent.objects.create(
            organization=self.org_b,
            actor_user=self.user_b,
            event_type="BETA_CONFIDENTIAL_EVENT"
        )

        # Authenticate client as User A (Tenant Alpha)
        self.client.force_authenticate(user=self.user_a)

    def test_get_list_excludes_tenant_b_resources(self):
        """User A must receive zero records belonging to Tenant B across all 13 tenant-owned resources"""
        endpoints = [
            ('/api/v1/procurement/purchase-requests/', str(self.pr_b.id)),
            ('/api/v1/procurement/request-items/', str(self.pri_b.id)),
            ('/api/v1/procurement/rfqs/', str(self.rfq_b.id)),
            ('/api/v1/procurement/vendor-invitations/', str(self.invitation_b.id)),
            ('/api/v1/quotations/', str(self.quote_b.id)),
            ('/api/v1/procurement/purchase-orders/', str(self.po_b.id)),
            ('/api/v1/procurement/goods-receipts/', str(self.grn_b.id)),
            ('/api/v1/procurement/invoices/', str(self.invoice_b.id)),
            ('/api/v1/procurement/payments/', str(self.payment_b.id)),
            ('/api/v1/contracts/', str(self.contract_b.id)),
            ('/api/v1/procurement/notifications/', str(self.notif_b.id)),
            ('/api/v1/ai/proposals/', str(self.proposal_b.id)),
            ('/api/v1/audit/events/', str(self.audit_b.id)),
        ]

        for url, b_id in endpoints:
            response = self.client.get(url)
            self.assertEqual(response.status_code, status.HTTP_200_OK, f"Failed GET for {url}")
            results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
            results_ids = [str(r.get('id', '')) for r in results] if isinstance(results, list) else []
            self.assertNotIn(b_id, results_ids, f"Tenant leakage detected on {url}! B ID {b_id} visible to Tenant A.")

    def test_get_detail_rejects_tenant_b_resources(self):
        """User A attempting to retrieve Tenant B detail across all 13 resources must receive 404 Not Found"""
        endpoints = [
            f'/api/v1/procurement/purchase-requests/{self.pr_b.id}/',
            f'/api/v1/procurement/request-items/{self.pri_b.id}/',
            f'/api/v1/procurement/rfqs/{self.rfq_b.id}/',
            f'/api/v1/procurement/vendor-invitations/{self.invitation_b.id}/',
            f'/api/v1/quotations/{self.quote_b.id}/',
            f'/api/v1/procurement/purchase-orders/{self.po_b.id}/',
            f'/api/v1/procurement/goods-receipts/{self.grn_b.id}/',
            f'/api/v1/procurement/invoices/{self.invoice_b.id}/',
            f'/api/v1/procurement/payments/{self.payment_b.id}/',
            f'/api/v1/contracts/{self.contract_b.id}/',
            f'/api/v1/procurement/notifications/{self.notif_b.id}/',
            f'/api/v1/ai/proposals/{self.proposal_b.id}/',
            f'/api/v1/audit/events/{self.audit_b.id}/',
        ]
        for url in endpoints:
            response = self.client.get(url)
            self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND, f"Leaked detail access on {url}")

    def test_put_rejects_modifying_tenant_b_resources(self):
        """User A attempting to PUT/overwrite Tenant B resources must receive 404 Not Found (or 405 for read-only)"""
        endpoints = [
            (f'/api/v1/procurement/purchase-requests/{self.pr_b.id}/', {'title': 'Hacked PR'}),
            (f'/api/v1/procurement/request-items/{self.pri_b.id}/', {'item_name': 'Hacked Item'}),
            (f'/api/v1/procurement/rfqs/{self.rfq_b.id}/', {'submission_deadline': '2026-12-31T00:00:00Z'}),
            (f'/api/v1/quotations/{self.quote_b.id}/', {'total_price': '10.00'}),
            (f'/api/v1/procurement/purchase-orders/{self.po_b.id}/', {'total_amount': '10.00'}),
            (f'/api/v1/contracts/{self.contract_b.id}/', {'title': 'Hacked Contract'}),
            (f'/api/v1/procurement/notifications/{self.notif_b.id}/', {'title': 'Hacked Notification'}),
            (f'/api/v1/ai/proposals/{self.proposal_b.id}/', {'action_type': 'HACKED'}),
            (f'/api/v1/audit/events/{self.audit_b.id}/', {'event_type': 'HACKED'}),
        ]
        for url, data in endpoints:
            response = self.client.put(url, data, format='json')
            self.assertIn(response.status_code, [status.HTTP_404_NOT_FOUND, status.HTTP_405_METHOD_NOT_ALLOWED],
                          f"Cross-tenant PUT mutation was not rejected on {url}")

    def test_patch_rejects_modifying_tenant_b_resources(self):
        """User A attempting to PATCH Tenant B resources must receive 404 Not Found (or 405 for read-only)"""
        endpoints = [
            (f'/api/v1/procurement/purchase-requests/{self.pr_b.id}/', {'title': 'Tampered PR'}),
            (f'/api/v1/procurement/request-items/{self.pri_b.id}/', {'item_name': 'Tampered Item'}),
            (f'/api/v1/procurement/rfqs/{self.rfq_b.id}/', {'submission_deadline': '2026-12-31T00:00:00Z'}),
            (f'/api/v1/quotations/{self.quote_b.id}/', {'total_price': '99.00'}),
            (f'/api/v1/procurement/purchase-orders/{self.po_b.id}/', {'total_amount': '99.00'}),
            (f'/api/v1/contracts/{self.contract_b.id}/', {'title': 'Tampered Contract'}),
            (f'/api/v1/procurement/notifications/{self.notif_b.id}/', {'title': 'Tampered Notification'}),
            (f'/api/v1/ai/proposals/{self.proposal_b.id}/', {'action_type': 'TAMPERED'}),
            (f'/api/v1/audit/events/{self.audit_b.id}/', {'event_type': 'TAMPERED'}),
        ]
        for url, data in endpoints:
            response = self.client.patch(url, data, format='json')
            self.assertIn(response.status_code, [status.HTTP_404_NOT_FOUND, status.HTTP_405_METHOD_NOT_ALLOWED],
                          f"Cross-tenant PATCH mutation was not rejected on {url}")

        # Verify DB integrity
        self.pr_b.refresh_from_db()
        self.assertEqual(self.pr_b.title, "Beta Confidential Requisition")
        self.contract_b.refresh_from_db()
        self.assertEqual(self.contract_b.title, "Beta Master Agreement")

    def test_delete_rejects_deleting_tenant_b_resources(self):
        """User A attempting to DELETE Tenant B resources must receive 404 Not Found (or 405 for read-only)"""
        endpoints = [
            (f'/api/v1/procurement/purchase-requests/{self.pr_b.id}/', PurchaseRequest, self.pr_b.id),
            (f'/api/v1/procurement/request-items/{self.pri_b.id}/', PurchaseRequestItem, self.pri_b.id),
            (f'/api/v1/procurement/rfqs/{self.rfq_b.id}/', RFQ, self.rfq_b.id),
            (f'/api/v1/quotations/{self.quote_b.id}/', Quotation, self.quote_b.id),
            (f'/api/v1/procurement/purchase-orders/{self.po_b.id}/', PurchaseOrder, self.po_b.id),
            (f'/api/v1/contracts/{self.contract_b.id}/', Contract, self.contract_b.id),
            (f'/api/v1/procurement/notifications/{self.notif_b.id}/', Notification, self.notif_b.id),
            (f'/api/v1/ai/proposals/{self.proposal_b.id}/', AIActionProposal, self.proposal_b.id),
            (f'/api/v1/audit/events/{self.audit_b.id}/', AuditEvent, self.audit_b.id),
        ]
        for url, model_cls, entity_id in endpoints:
            response = self.client.delete(url)
            self.assertIn(response.status_code, [status.HTTP_404_NOT_FOUND, status.HTTP_405_METHOD_NOT_ALLOWED],
                          f"Cross-tenant DELETE was not rejected on {url}")
            # Ensure entity remains in DB
            self.assertTrue(model_cls.objects.filter(id=entity_id).exists(), f"Entity {entity_id} was deleted!")

    def test_post_binds_authenticated_tenant_preventing_spoofing(self):
        """User A creating a resource attempting to inject Tenant B org ID is forced to Tenant A"""
        response = self.client.post(
            '/api/v1/procurement/purchase-requests/',
            {
                'organization': str(self.org_b.id),  # Attempt to inject Tenant B!
                'category': str(self.category.id),
                'title': 'Tenant A New Request',
                'total_budget': '120000.00',
                'required_by_date': '2026-11-01',
                'priority': 'MEDIUM'
            },
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created_id = response.data['id']
        pr = PurchaseRequest.objects.get(id=created_id)
        # MUST be bound to User A's organization, not the injected B
        self.assertEqual(pr.organization_id, self.org_a.id)
        self.assertNotEqual(pr.organization_id, self.org_b.id)

