from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from .models import Contract
from .serializers import ContractSerializer
from .services import audit_contract_pdf_ai
from apps.core.viewsets import TenantScopedViewSetMixin

from apps.core.permissions import IsProcurementUser

class ContractViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Contract.objects.all().order_by('-created_at')
    serializer_class = ContractSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes = [IsProcurementUser]

class ContractAuditUploadView(APIView):
    permission_classes = [IsProcurementUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        title = request.data.get('title', 'Master SLA & Hardware Contract')
        vendor_id = request.data.get('vendor')
        document = request.FILES.get('document')

        if not vendor_id:
            return Response({'error': 'vendor ID is required'}, status=status.HTTP_400_BAD_REQUEST)

        from django.db.models import Q
        from apps.vendors.models import Vendor
        if not Vendor.objects.filter(Q(organization=org) | Q(organization__isnull=True), id=vendor_id).exists():
            return Response({'error': 'Vendor not found in your organization.'}, status=status.HTTP_404_NOT_FOUND)

        contract = Contract.objects.create(
            organization=org,
            title=title,
            vendor_id=vendor_id,
            start_date=request.data.get('start_date', '2026-08-01'),
            end_date=request.data.get('end_date', '2027-07-31'),
            value=request.data.get('value', 2500000.00),
            document=document
        )

        # Trigger AI Contract Audit
        audit_res = audit_contract_pdf_ai(contract.id)

        serializer = ContractSerializer(contract)
        return Response({
            'message': 'Contract uploaded and audited with AI successfully',
            'contract': serializer.data,
            'audit_results': audit_res
        }, status=status.HTTP_201_CREATED)
