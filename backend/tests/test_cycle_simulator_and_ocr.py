from decimal import Decimal
from django.test import TestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from django.contrib.auth import get_user_model

from apps.procurement.models import Organization, PurchaseRequest, RFQ, PurchaseOrder, GoodsReceipt, Invoice, Payment
from apps.procurement.services.cycle_simulator import simulate_full_procurement_cycle
from apps.quotations.models import Quotation, QuotationItem
from apps.quotations.services import parse_quotation_pdf_ai
from apps.vendors.models import Vendor
from apps.audit.models import AuditEvent

User = get_user_model()

class CycleSimulatorAndOCRTestCase(TestCase):
    def setUp(self):
        self.org = Organization.objects.create(name="Apex Test Organization")
        self.user = User.objects.create_user(email="sim_test@apex.com", password="password123")

    def test_simulate_full_procurement_cycle(self):
        result = simulate_full_procurement_cycle(
            organization=self.org,
            user=self.user,
            item_title="Enterprise AI GPU Server",
            budget=5000000.00,
            quantity=10
        )

        self.assertTrue(result["success"])
        self.assertIn("correlation_id", result)
        correlation_id = result["correlation_id"]

        # 1. PR checks
        pr = PurchaseRequest.objects.get(organization=self.org, request_number=result["steps"][0]["ref"])
        self.assertEqual(pr.status, PurchaseRequest.Status.APPROVED)
        self.assertEqual(pr.total_budget, Decimal("5000000.00"))

        # 2. RFQ & Quotation checks
        rfq = RFQ.objects.get(id=result["steps"][1]["id"])
        self.assertEqual(rfq.status, RFQ.Status.PUBLISHED)
        quotes = Quotation.objects.filter(rfq=rfq)
        self.assertEqual(quotes.count(), 3)

        # 3. Line Items check
        for q in quotes:
            self.assertTrue(q.line_items.count() > 0)

        # 4. PO checks
        po = PurchaseOrder.objects.get(id=result["steps"][4]["id"])
        self.assertEqual(po.status, PurchaseOrder.Status.COMPLETED)
        self.assertTrue(po.total_amount < pr.total_budget)

        # 5. GRN checks
        grn = GoodsReceipt.objects.get(id=result["steps"][5]["id"])
        self.assertEqual(grn.inspection_status, GoodsReceipt.InspectionStatus.PASSED)

        # 6. 3-Way Matched Invoice checks
        inv = Invoice.objects.get(id=result["steps"][6]["id"])
        self.assertEqual(inv.matching_status, Invoice.MatchingStatus.MATCHED)

        # 7. Payment checks
        pay = Payment.objects.get(id=result["steps"][7]["id"])
        self.assertEqual(pay.status, Payment.Status.COMPLETED)
        self.assertEqual(pay.amount_paid, inv.invoice_amount)

        # 8. Audit trail correlation
        audit_events = AuditEvent.objects.filter(correlation_id=correlation_id)
        self.assertGreaterEqual(audit_events.count(), 7)

    def test_parse_quotation_pdf_ai_with_mock_file(self):
        from apps.vendors.models import Category
        from django.utils import timezone
        from datetime import timedelta

        cat, _ = Category.objects.get_or_create(name="Hardware IT", defaults={"code": "HW-IT"})
        vendor = Vendor.objects.create(
            company_name="Vortex Test Labs",
            email="vortex@test.com",
            tax_id="27AABCU9603R1ZM",
            rating=4.8
        )
        pr = PurchaseRequest.objects.create(
            organization=self.org,
            created_by=self.user,
            category=cat,
            title="Office Laptops",
            total_budget=Decimal("500000.00"),
            required_by_date=(timezone.now() + timedelta(days=14)).date()
        )
        rfq = RFQ.objects.create(
            organization=self.org,
            purchase_request=pr,
            status=RFQ.Status.PUBLISHED,
            submission_deadline=(timezone.now() + timedelta(days=7)).date()
        )
        sample_pdf = SimpleUploadedFile("quote_test.pdf", b"%PDF-1.4 Mock Quotation Document Total Price: INR 450,000", content_type="application/pdf")
        quotation = Quotation.objects.create(
            rfq=rfq,
            vendor=vendor,
            document=sample_pdf,
            total_price=Decimal("450000.00")
        )

        res = parse_quotation_pdf_ai(quotation.id)
        self.assertTrue(res["success"])
        self.assertIn("document_hash", res)
        self.assertTrue(res["document_hash"].startswith("sha256:"))

        # Check that QuotationItem rows were created
        self.assertTrue(QuotationItem.objects.filter(quotation=quotation).exists())
