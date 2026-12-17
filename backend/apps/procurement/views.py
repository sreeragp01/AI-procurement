from datetime import timedelta
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import (
    Organization, Department, PurchaseRequest, PurchaseRequestItem,
    WorkflowRule, ApprovalRule, ApprovalLog, Notification, RFQ,
    VendorInvitation, PurchaseOrder, GoodsReceipt, Invoice, Payment
)
from .serializers import (
    OrganizationSerializer, DepartmentSerializer, PurchaseRequestSerializer,
    PurchaseRequestItemSerializer, WorkflowRuleSerializer, ApprovalRuleSerializer,
    ApprovalLogSerializer, NotificationSerializer, RFQSerializer,
    VendorInvitationSerializer, PurchaseOrderSerializer, GoodsReceiptSerializer,
    InvoiceSerializer, PaymentSerializer
)
from apps.vendors.models import Vendor, Category
from apps.core.viewsets import TenantScopedViewSetMixin
from apps.core.permissions import IsProcurementUser, IsOrganizationAdmin
from apps.procurement.services.approval_service import ApprovalService
from django.core.exceptions import PermissionDenied, ValidationError

class OrganizationViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Organization.objects.all()
    serializer_class = OrganizationSerializer
    permission_classes = [IsProcurementUser]
    http_method_names = ['get', 'patch', 'put', 'head', 'options']

    def get_queryset(self):
        org = self.get_tenant()
        if not org:
            return Organization.objects.none()
        return Organization.objects.filter(id=org.id)

    def update(self, request, *args, **kwargs):
        if getattr(request.user, 'role', None) != 'ADMIN' and not (request.user.is_staff or request.user.is_superuser):
            return Response({'detail': 'Only organization admins can update workspace settings.'}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)

class DepartmentViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsProcurementUser]

class WorkflowRuleViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = WorkflowRule.objects.filter(is_active=True)
    serializer_class = WorkflowRuleSerializer
    permission_classes = [IsProcurementUser]

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsOrganizationAdmin()]
        return [IsProcurementUser()]

class NotificationViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Notification.objects.all().order_by('-created_at')
    serializer_class = NotificationSerializer
    permission_classes = [IsProcurementUser]

    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        notif.is_read = True
        notif.save()
        return Response({'status': 'read'})

class PurchaseRequestViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = PurchaseRequest.objects.all().order_by('-created_at')
    serializer_class = PurchaseRequestSerializer
    permission_classes = [IsProcurementUser]

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        pr = self.get_object()
        user = request.user
        comments = request.data.get('comments', 'Approved by Manager')

        try:
            updated_pr = ApprovalService.approve_purchase_request(pr.id, user, comments=comments)
            msg = f"Purchase Request {updated_pr.request_number} transitioned to {updated_pr.get_status_display()}."
            return Response({'message': msg, 'status': updated_pr.status})
        except PermissionDenied as pe:
            return Response({'error': str(pe)}, status=status.HTTP_403_FORBIDDEN)
        except ValidationError as ve:
            return Response({'error': str(ve)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        pr = self.get_object()
        user = request.user
        comments = request.data.get('comments', 'Rejected by Approver')

        try:
            updated_pr = ApprovalService.reject_purchase_request(pr.id, user, comments=comments)
            return Response({'message': f'Purchase Request {updated_pr.request_number} rejected.', 'status': updated_pr.status})
        except PermissionDenied as pe:
            return Response({'error': str(pe)}, status=status.HTTP_403_FORBIDDEN)
        except ValidationError as ve:
            return Response({'error': str(ve)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='generate-rfq')
    def generate_rfq(self, request, pk=None):
        pr = self.get_object()
        if pr.status != PurchaseRequest.Status.APPROVED:
            return Response({'error': 'Purchase Request must be APPROVED before generating an RFQ'}, status=status.HTTP_400_BAD_REQUEST)

        deadline = timezone.now() + timedelta(days=7)
        rfq = RFQ.objects.create(
            organization=pr.organization,
            purchase_request=pr,
            submission_deadline=deadline,
            terms_and_conditions="Standard 30-day payment terms, GST included, minimum 12-month warranty."
        )

        from django.db.models import Q
        matching_vendors = Vendor.objects.filter(
            Q(organization=pr.organization) | Q(organization__isnull=True),
            categories=pr.category,
            status=Vendor.Status.ACTIVE
        )
        for vendor in matching_vendors:
            VendorInvitation.objects.create(rfq=rfq, vendor=vendor, status=VendorInvitation.Status.INVITED)

        pr.status = PurchaseRequest.Status.RFQ_CREATED
        pr.save()

        rfq_serializer = RFQSerializer(rfq)
        return Response({
            'message': f'RFQ {rfq.rfq_number} generated and sent to {matching_vendors.count()} category vendors.',
            'rfq': rfq_serializer.data
        }, status=status.HTTP_201_CREATED)

class PurchaseRequestItemViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = PurchaseRequestItem.objects.all()
    serializer_class = PurchaseRequestItemSerializer
    permission_classes = [IsProcurementUser]

class ApprovalRuleViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = ApprovalRule.objects.all()
    serializer_class = ApprovalRuleSerializer
    permission_classes = [IsProcurementUser]

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsOrganizationAdmin()]
        return [IsProcurementUser()]

class ApprovalLogViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = ApprovalLog.objects.all().order_by('-timestamp')
    serializer_class = ApprovalLogSerializer
    permission_classes = [IsProcurementUser]

class RFQViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = RFQ.objects.all().order_by('-created_at')
    serializer_class = RFQSerializer
    permission_classes = [IsProcurementUser]

class VendorInvitationViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = VendorInvitation.objects.all().order_by('-invited_at')
    serializer_class = VendorInvitationSerializer
    permission_classes = [IsProcurementUser]

class PurchaseOrderViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = PurchaseOrder.objects.all().order_by('-created_at')
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsProcurementUser]

    @action(detail=True, methods=['post'], url_path='advance-status')
    def advance_status(self, request, pk=None):
        po = self.get_object()
        status_flow = {
            PurchaseOrder.Status.ISSUED: PurchaseOrder.Status.ACKNOWLEDGED,
            PurchaseOrder.Status.ACKNOWLEDGED: PurchaseOrder.Status.IN_TRANSIT,
            PurchaseOrder.Status.IN_TRANSIT: PurchaseOrder.Status.DELIVERED,
            PurchaseOrder.Status.DELIVERED: PurchaseOrder.Status.COMPLETED
        }
        
        if po.status in status_flow:
            po.status = status_flow[po.status]
            po.save()
            return Response({'message': f'PO status updated to {po.get_status_display()}', 'status': po.status})
        else:
            return Response({'message': f'PO is already in final state: {po.get_status_display()}'})

    @action(detail=False, methods=['post'], url_path='create-from-quotation')
    def create_from_quotation(self, request):
        rfq_id = request.data.get('rfq_id')
        vendor_id = request.data.get('vendor_id')
        quotation_id = request.data.get('quotation_id')

        org = self.get_tenant()
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        from django.db import transaction
        from apps.quotations.models import Quotation
        from apps.audit.services import AuditService

        with transaction.atomic():
            try:
                rfq = RFQ.objects.select_for_update().get(id=rfq_id, organization=org)
            except RFQ.DoesNotExist:
                return Response({'error': 'RFQ not found in your organization.'}, status=status.HTTP_404_NOT_FOUND)

            if rfq.status == RFQ.Status.AWARDED:
                return Response({'error': 'This RFQ has already been awarded.'}, status=status.HTTP_400_BAD_REQUEST)

            # Retrieve validated Quotation
            quotation = None
            if quotation_id:
                quotation = Quotation.objects.filter(id=quotation_id, rfq=rfq).first()
            elif vendor_id:
                quotation = Quotation.objects.filter(rfq=rfq, vendor_id=vendor_id).order_by('-created_at').first()

            if not quotation:
                return Response({'error': 'No matching quotation found for this RFQ.'}, status=status.HTTP_404_NOT_FOUND)

            vendor = quotation.vendor
            if not vendor:
                return Response({'error': 'Quotation has no associated vendor.'}, status=status.HTTP_400_BAD_REQUEST)

            # DERIVE total amount from trusted quotation - NEVER trust arbitrary client input!
            trusted_amount = quotation.total_price
            delivery_days = quotation.delivery_days or 5
            delivery_date = timezone.now().date() + timedelta(days=int(delivery_days))

            po = PurchaseOrder.objects.create(
                organization=org,
                rfq=rfq,
                selected_vendor=vendor,
                total_amount=trusted_amount,
                delivery_date=delivery_date,
                status=PurchaseOrder.Status.ISSUED
            )

            rfq.status = RFQ.Status.AWARDED
            rfq.save(update_fields=['status'])

            AuditService.record(
                event_type="PO_CREATED_FROM_QUOTATION",
                organization=org,
                actor_user=request.user,
                actor_type="HUMAN",
                entity_type="PurchaseOrder",
                entity_id=str(po.id),
                metadata={
                    "po_number": po.po_number,
                    "rfq_number": rfq.rfq_number,
                    "vendor": vendor.company_name,
                    "total_amount": float(trusted_amount)
                }
            )

            serializer = PurchaseOrderSerializer(po)
            return Response({
                'message': f'Awarded to {vendor.company_name} and generated PO {po.po_number}',
                'po': serializer.data
            }, status=status.HTTP_201_CREATED)

class GoodsReceiptViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = GoodsReceipt.objects.all().order_by('-received_date')
    serializer_class = GoodsReceiptSerializer
    permission_classes = [IsProcurementUser]

    def perform_create(self, serializer):
        org = self.get_tenant()
        po = serializer.validated_data.get('purchase_order')
        if po and org and po.organization_id != org.id:
            raise PermissionDenied("Purchase order does not belong to your active organization.")
        serializer.save(received_by=self.request.user)

class InvoiceViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Invoice.objects.all().order_by('-created_at')
    serializer_class = InvoiceSerializer
    permission_classes = [IsProcurementUser]

    def perform_create(self, serializer):
        org = self.get_tenant()
        po = serializer.validated_data.get('purchase_order')
        if po and org and po.organization_id != org.id:
            raise PermissionDenied("Purchase order does not belong to your active organization.")
        serializer.save()

class PaymentViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Payment.objects.all().order_by('-payment_date')
    serializer_class = PaymentSerializer
    permission_classes = [IsProcurementUser]

    def create(self, request, *args, **kwargs):
        from decimal import Decimal
        from apps.procurement.services.payment_service import PaymentSettlementService
        from apps.core.exceptions import FinancialHardStopException, SecurityException

        invoice_id = request.data.get('invoice')
        amount_raw = request.data.get('amount_paid')
        method = request.data.get('payment_method', Payment.Method.BANK_TRANSFER)
        tx_ref = request.data.get('transaction_reference', '')

        if not invoice_id or amount_raw is None:
            return Response({'error': 'invoice and amount_paid are required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            payment = PaymentSettlementService.execute_payment(
                invoice_id=invoice_id,
                user=request.user,
                amount=Decimal(str(amount_raw)),
                payment_method=method,
                transaction_reference=tx_ref,
                organization=self.get_tenant()
            )
            return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)
        except FinancialHardStopException as fhe:
            return Response({'error': str(fhe)}, status=status.HTTP_403_FORBIDDEN)
        except SecurityException as se:
            return Response({'error': str(se)}, status=status.HTTP_403_FORBIDDEN)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

from rest_framework.views import APIView
from apps.procurement.services.cycle_simulator import simulate_full_procurement_cycle

class ProcurementSimulationView(APIView):
    permission_classes = [IsOrganizationAdmin]

    def post(self, request):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        item_title = request.data.get('item_title', 'Dell Precision 5570 Developer Workstations')
        budget = float(request.data.get('budget', 4000000.00))
        quantity = int(request.data.get('quantity', 50))

        result = simulate_full_procurement_cycle(
            organization=org,
            user=request.user,
            item_title=item_title,
            budget=budget,
            quantity=quantity
        )
        return Response(result, status=status.HTTP_200_OK)
