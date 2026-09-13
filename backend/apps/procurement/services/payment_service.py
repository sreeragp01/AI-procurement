from decimal import Decimal
from django.db import transaction
from apps.procurement.models import Invoice, Payment
from apps.core.exceptions import FinancialHardStopException, SecurityException
from apps.core.context import get_execution_context, get_current_tenant
from apps.audit.services import AuditService
from apps.services.sequence_service import generate_document_number

class PaymentSettlementService:
    """
    Financial Disbursement & Settlement Domain Service.
    Enforces dual-layer AI hard-stop, row-level concurrency locking,
    double-payment protection, and audit ledger tracking.
    """
    @classmethod
    def execute_payment(
        cls,
        invoice_id: str,
        user,
        amount: Decimal,
        payment_method: str = Payment.Method.BANK_TRANSFER,
        transaction_reference: str = '',
        organization = None
    ) -> Payment:
        # 1. DUAL FINANCIAL HARD-STOP (Layer 2 - Domain Service Layer)
        exec_ctx = get_execution_context()
        if exec_ctx and exec_ctx.is_ai:
            raise FinancialHardStopException(
                "Financial settlement is strictly restricted to authorized human Finance personnel. "
                "AI actors are forbidden from executing payments."
            )

        org = organization or get_current_tenant() or getattr(user, 'active_organization', None)

        # 2. Permission Check
        if not user or not user.is_authenticated:
            raise SecurityException("Unauthenticated user cannot authorize payment.")
        if user.role not in ['ADMIN', 'FINANCE']:
            raise SecurityException(f"User role '{user.role}' is not authorized to disburse funds.")

        # 3. Concurrency Protection & Atomic Settlement
        with transaction.atomic():
            try:
                invoice = Invoice.objects.select_for_update().get(id=invoice_id)
            except Invoice.DoesNotExist:
                raise SecurityException("Invoice not found.")

            # Tenant validation
            po = invoice.purchase_order
            if po and po.organization and org and po.organization.id != org.id:
                raise SecurityException("Cross-tenant payment authorization is forbidden.")

            # Double-payment prevention
            existing_completed = Payment.objects.filter(invoice=invoice, status=Payment.Status.COMPLETED).exists()
            if existing_completed:
                raise SecurityException(f"Invoice '{invoice.invoice_number}' is already settled.")

            payment_number = generate_document_number("PAY", po.organization if po else None)

            payment = Payment.objects.create(
                payment_number=payment_number,
                invoice=invoice,
                amount_paid=amount,
                payment_method=payment_method,
                status=Payment.Status.COMPLETED,
                transaction_reference=transaction_reference
            )

            # Record Audit Event
            AuditService.record(
                event_type="PAYMENT_SETTLED",
                organization=po.organization if po else org,
                actor_user=user,
                actor_type="HUMAN",
                entity_type="Payment",
                entity_id=str(payment.id),
                metadata={
                    "payment_number": payment_number,
                    "invoice_number": invoice.invoice_number,
                    "amount": float(amount),
                    "method": payment_method,
                    "ref": transaction_reference
                }
            )

            return payment
