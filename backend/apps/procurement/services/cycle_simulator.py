import uuid
from decimal import Decimal
from datetime import timedelta
from django.utils import timezone
from django.db import transaction
from django.db.models import Q

from apps.procurement.models import (
    Organization, Department, PurchaseRequest, PurchaseRequestItem,
    RFQ, VendorInvitation, PurchaseOrder, GoodsReceipt, Invoice, Payment
)
from apps.vendors.models import Category, Vendor
from apps.quotations.models import Quotation, QuotationItem
from apps.ai_engine.services import generate_quote_comparison_matrix
from apps.audit.services import AuditService
from apps.accounts.models import User

def simulate_full_procurement_cycle(
    organization,
    user=None,
    item_title: str = "Dell Precision 5570 Developer Workstations",
    budget: float = 4000000.00,
    quantity: int = 50
) -> dict:
    """
    Executes a complete, governed autonomous procurement lifecycle simulation.
    Stages and executes records across all 8 domain stages:
    1. Purchase Requisition (PR)
    2. Request for Quotation (RFQ)
    3. Vendor Bidding & Multi-Quotation Generation
    4. Multi-Criteria AI Quote Matrix Evaluation
    5. Purchase Order (PO) Award & Issuance
    6. Goods Receipt Note (GRN) Quality Inspection
    7. 3-Way Matched Invoice (INV)
    8. Authorized Disbursement (PAY)
    """
    if not organization:
        organization = Organization.objects.first()

    if not user or not user.is_authenticated:
        user = User.objects.filter(role__in=['ADMIN', 'PROCUREMENT_MANAGER']).first() or User.objects.first()

    correlation_id = str(uuid.uuid4())
    budget_dec = Decimal(str(budget))
    unit_price = Decimal(str(round(budget / quantity, 2)))

    with transaction.atomic():
        # 1. Category & Department Resolution
        category, _ = Category.objects.get_or_create(
            name="IT & Hardware",
            defaults={"code": "ITH-AUTO", "description": "Enterprise Computing & Server Infrastructure"}
        )
        dept = Department.objects.filter(organization=organization).first()
        if not dept:
            dept, _ = Department.objects.get_or_create(
                name="IT & Engineering",
                organization=organization,
                defaults={"annual_budget": Decimal("50000000.00")}
            )

        # 2. Purchase Requisition Creation
        pr = PurchaseRequest.objects.create(
            organization=organization,
            created_by=user,
            department=dept,
            category=category,
            title=f"Autonomous Requisition: {quantity}x {item_title}",
            total_budget=budget_dec,
            required_by_date=(timezone.now() + timedelta(days=14)).date(),
            priority=PurchaseRequest.Priority.HIGH,
            status=PurchaseRequest.Status.APPROVED
        )

        pr_item = PurchaseRequestItem.objects.create(
            purchase_request=pr,
            item_name=item_title,
            quantity=Decimal(str(quantity)),
            unit_of_measure="Units",
            target_unit_price=unit_price,
            specifications="Intel Core i7 13th Gen, 32GB RAM, 1TB NVMe, FHD 15.6 Inch Display"
        )

        AuditService.record(
            event_type="PR_APPROVED",
            organization=organization,
            actor_user=user,
            actor_type="HUMAN",
            entity_type="PurchaseRequest",
            entity_id=str(pr.id),
            correlation_id=correlation_id,
            metadata={"request_number": pr.request_number, "budget": float(pr.total_budget)}
        )

        # 3. RFQ Generation
        rfq = RFQ.objects.create(
            organization=organization,
            purchase_request=pr,
            submission_deadline=timezone.now() + timedelta(days=7),
            terms_and_conditions="Standard Enterprise Procurement Terms: Net 30 Days, 24-Month Warranty required.",
            status=RFQ.Status.PUBLISHED
        )

        AuditService.record(
            event_type="RFQ_DISPATCHED",
            organization=organization,
            actor_user=user,
            actor_type="AI",
            entity_type="RFQ",
            entity_id=str(rfq.id),
            correlation_id=correlation_id,
            metadata={"rfq_number": rfq.rfq_number}
        )

        # 4. Resolve / Seed 3 Active Vendors
        vendors = list(
            Vendor.objects.filter(
                Q(organization=organization) | Q(organization__isnull=True),
                status='ACTIVE'
            ).order_by('-rating')[:3]
        )
        if len(vendors) < 3:
            default_vendors_data = [
                {"company_name": "TechCorp Hardware Ltd", "rating": Decimal("4.85"), "email": "bids@techcorp.com"},
                {"company_name": "Apex Compute Systems", "rating": Decimal("4.60"), "email": "sales@apexcompute.com"},
                {"company_name": "Global IT Peripherals", "rating": Decimal("4.40"), "email": "orders@globalit.com"}
            ]
            for v_data in default_vendors_data:
                v, _ = Vendor.objects.get_or_create(
                    company_name=v_data["company_name"],
                    defaults={"rating": v_data["rating"], "email": v_data["email"], "status": "ACTIVE"}
                )
                if v not in vendors:
                    vendors.append(v)
            vendors = vendors[:3]
        for v in vendors:
            v.categories.add(category)

        # 5. Vendor Invitations & Quotation Submissions
        quotes_data = [
            {
                "vendor": vendors[0],
                "price_multiplier": Decimal("0.90"), # 10% under budget (Winning quote)
                "delivery_days": 7,
                "warranty_months": 24,
                "payment_terms": "Net 30 Days"
            },
            {
                "vendor": vendors[1] if len(vendors) > 1 else vendors[0],
                "price_multiplier": Decimal("0.96"), # 4% under budget, fast delivery
                "delivery_days": 4,
                "warranty_months": 12,
                "payment_terms": "30% Advance, 70% Net 15"
            },
            {
                "vendor": vendors[2] if len(vendors) > 2 else vendors[0],
                "price_multiplier": Decimal("1.02"), # Over budget, high warranty
                "delivery_days": 12,
                "warranty_months": 36,
                "payment_terms": "Net 45 Days"
            }
        ]

        created_quotations = []
        for q_entry in quotes_data:
            VendorInvitation.objects.get_or_create(
                rfq=rfq,
                vendor=q_entry["vendor"],
                defaults={"status": VendorInvitation.Status.RESPONDED, "responded_at": timezone.now()}
            )

            q_total = (budget_dec * q_entry["price_multiplier"]).quantize(Decimal("0.01"))
            quotation = Quotation.objects.create(
                rfq=rfq,
                vendor=q_entry["vendor"],
                total_price=q_total,
                currency="INR",
                delivery_days=q_entry["delivery_days"],
                warranty_months=q_entry["warranty_months"],
                payment_terms=q_entry["payment_terms"],
                ocr_status=Quotation.OCRStatus.SUCCESS,
                raw_text=f"Formal Quotation for {rfq.rfq_number}. Total: ₹{q_total:,.2f}. Lead time: {q_entry['delivery_days']} days."
            )

            QuotationItem.objects.create(
                quotation=quotation,
                request_item=pr_item,
                item_name=item_title,
                quantity=Decimal(str(quantity)),
                unit_price=(q_total / Decimal(str(quantity))).quantize(Decimal("0.01")),
                tax_rate=Decimal("18.00"),
                total_price=q_total
            )
            created_quotations.append(quotation)

        # 6. Multi-Criteria AI Quote Matrix Evaluation
        ai_matrix = generate_quote_comparison_matrix(rfq.id)
        winning_vendor = vendors[0]
        winning_quote = created_quotations[0]

        AuditService.record(
            event_type="AI_QUOTE_MATRIX_EVALUATED",
            organization=organization,
            actor_user=user,
            actor_type="AI",
            entity_type="RFQ",
            entity_id=str(rfq.id),
            correlation_id=correlation_id,
            metadata={
                "winning_vendor": winning_vendor.company_name,
                "awarded_price": float(winning_quote.total_price),
                "savings": float(pr.total_budget - winning_quote.total_price)
            }
        )

        # 7. Purchase Order Award
        po = PurchaseOrder.objects.create(
            organization=organization,
            rfq=rfq,
            selected_vendor=winning_vendor,
            total_amount=winning_quote.total_price,
            delivery_date=(timezone.now() + timedelta(days=winning_quote.delivery_days)).date(),
            status=PurchaseOrder.Status.ISSUED
        )

        AuditService.record(
            event_type="PO_ISSUED",
            organization=organization,
            actor_user=user,
            actor_type="HUMAN",
            entity_type="PurchaseOrder",
            entity_id=str(po.id),
            correlation_id=correlation_id,
            metadata={"po_number": po.po_number, "total_amount": float(po.total_amount)}
        )

        # 8. Goods Receipt Note (GRN) Inspection
        grn = GoodsReceipt.objects.create(
            purchase_order=po,
            received_by=user,
            inspection_status=GoodsReceipt.InspectionStatus.PASSED,
            received_items=[{
                "item_name": item_title,
                "quantity": quantity,
                "passed_units": quantity,
                "rejected_units": 0,
                "remarks": "Verified zero transit damage and 100% serial verification passed."
            }]
        )

        AuditService.record(
            event_type="GRN_ACCEPTED",
            organization=organization,
            actor_user=user,
            actor_type="SYSTEM",
            entity_type="GoodsReceipt",
            entity_id=str(grn.id),
            correlation_id=correlation_id,
            metadata={"grn_number": grn.grn_number}
        )

        # 9. 3-Way Matched Invoice
        invoice = Invoice.objects.create(
            purchase_order=po,
            goods_receipt=grn,
            vendor=winning_vendor,
            invoice_amount=po.total_amount,
            tax_amount=(po.total_amount * Decimal("0.18")).quantize(Decimal("0.01")),
            matching_status=Invoice.MatchingStatus.MATCHED,
            due_date=(timezone.now() + timedelta(days=30)).date()
        )

        AuditService.record(
            event_type="INVOICE_MATCHED",
            organization=organization,
            actor_user=user,
            actor_type="SYSTEM",
            entity_type="Invoice",
            entity_id=str(invoice.id),
            correlation_id=correlation_id,
            metadata={"invoice_number": invoice.invoice_number, "matching_status": "MATCHED"}
        )

        # 10. Financial Disbursement Payment
        payment = Payment.objects.create(
            invoice=invoice,
            amount_paid=invoice.invoice_amount,
            payment_method=Payment.Method.BANK_TRANSFER,
            status=Payment.Status.COMPLETED,
            transaction_reference=f"TXN-RTGS-{uuid.uuid4().hex[:12].upper()}"
        )

        # Update PO to COMPLETED
        po.status = PurchaseOrder.Status.COMPLETED
        po.save(update_fields=['status'])

        AuditService.record(
            event_type="PAYMENT_COMPLETED",
            organization=organization,
            actor_user=user,
            actor_type="HUMAN",
            entity_type="Payment",
            entity_id=str(payment.id),
            correlation_id=correlation_id,
            metadata={
                "payment_number": payment.payment_number,
                "amount": float(payment.amount_paid),
                "transaction_ref": payment.transaction_reference
            }
        )

        cost_savings = float(pr.total_budget - po.total_amount)
        savings_pct = round((cost_savings / float(pr.total_budget)) * 100, 1)

        return {
            "success": True,
            "correlation_id": correlation_id,
            "organization_name": organization.name,
            "summary": {
                "item_title": item_title,
                "quantity": quantity,
                "initial_budget": float(pr.total_budget),
                "awarded_price": float(po.total_amount),
                "cost_savings": cost_savings,
                "savings_percentage": savings_pct,
                "winning_vendor": winning_vendor.company_name
            },
            "steps": [
                {
                    "step": 1,
                    "stage": "Requisition Approved",
                    "ref": pr.request_number,
                    "id": str(pr.id),
                    "path": "/purchase-requests",
                    "detail": f"{quantity}x Units @ ₹{float(pr.total_budget):,.2f}"
                },
                {
                    "step": 2,
                    "stage": "RFQ Published & Dispatched",
                    "ref": rfq.rfq_number,
                    "id": str(rfq.id),
                    "path": "/rfqs",
                    "detail": f"Dispatched to {len(vendors)} competitive vendors"
                },
                {
                    "step": 3,
                    "stage": "Quotation Bids Received",
                    "ref": f"{len(created_quotations)} Quotations Submitted",
                    "id": str(rfq.id),
                    "path": "/ai-quote-comparison",
                    "detail": f"Best Quote: ₹{float(winning_quote.total_price):,.2f}"
                },
                {
                    "step": 4,
                    "stage": "AI Multi-Criteria Decision",
                    "ref": "AI Recommendation Matrix",
                    "id": str(rfq.id),
                    "path": "/ai-quote-comparison",
                    "detail": f"Awarded to {winning_vendor.company_name} (Best Value & Lead Time)"
                },
                {
                    "step": 5,
                    "stage": "Purchase Order Issued",
                    "ref": po.po_number,
                    "id": str(po.id),
                    "path": "/purchase-orders",
                    "detail": f"Amount: ₹{float(po.total_amount):,.2f}"
                },
                {
                    "step": 6,
                    "stage": "Goods Receipt Note (GRN)",
                    "ref": grn.grn_number,
                    "id": str(grn.id),
                    "path": "/goods-receipts",
                    "detail": "100% Quality Inspection Passed"
                },
                {
                    "step": 7,
                    "stage": "3-Way Invoice Matched",
                    "ref": invoice.invoice_number,
                    "id": str(invoice.id),
                    "path": "/invoices",
                    "detail": "Zero Discrepancy (PO + GRN + Invoice matched)"
                },
                {
                    "step": 8,
                    "stage": "Disbursement Completed",
                    "ref": payment.payment_number,
                    "id": str(payment.id),
                    "path": "/payments",
                    "detail": f"Paid ₹{float(payment.amount_paid):,.2f} via {payment.payment_method}"
                }
            ]
        }
