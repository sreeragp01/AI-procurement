from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from .models import Quotation, QuotationItem
from .serializers import QuotationSerializer, QuotationItemSerializer
from .services import parse_quotation_pdf_ai
from apps.core.viewsets import TenantScopedViewSetMixin

from apps.core.permissions import IsProcurementUser
from apps.procurement.models import RFQ

class QuotationViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Quotation.objects.all().order_by('-created_at')
    serializer_class = QuotationSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes = [IsProcurementUser]

    def get_queryset(self):
        queryset = super().get_queryset()
        rfq_id = self.request.query_params.get('rfq')
        if rfq_id:
            queryset = queryset.filter(rfq_id=rfq_id)
        return queryset

    def perform_create(self, serializer):
        from django.core.exceptions import PermissionDenied
        org = self.get_tenant()
        rfq = serializer.validated_data.get('rfq')
        if rfq and org and rfq.organization_id != org.id:
            raise PermissionDenied("RFQ does not belong to your active organization.")
        serializer.save()

class QuotationUploadView(APIView):
    permission_classes = [IsProcurementUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        rfq_id = request.data.get('rfq')
        vendor_id = request.data.get('vendor')
        document = request.FILES.get('document')

        if not rfq_id or not vendor_id:
            return Response({'error': 'rfq and vendor IDs are required'}, status=status.HTTP_400_BAD_REQUEST)

        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        if not RFQ.objects.filter(id=rfq_id, organization=org).exists():
            return Response({'error': 'Access denied: RFQ not found in your organization.'}, status=status.HTTP_403_FORBIDDEN)

        quotation, created = Quotation.objects.get_or_create(
            rfq_id=rfq_id,
            vendor_id=vendor_id,
            defaults={
                'total_price': request.data.get('total_price', 3700000.00),
                'delivery_days': request.data.get('delivery_days', 4),
                'warranty_months': request.data.get('warranty_months', 24),
                'payment_terms': request.data.get('payment_terms', '30% Advance, 70% Net 30'),
            }
        )

        if document:
            quotation.document = document
            quotation.save()

        # Trigger AI OCR & Parsing pipeline
        res = parse_quotation_pdf_ai(quotation.id)

        serializer = QuotationSerializer(quotation)
        return Response({
            'message': 'Quotation uploaded and parsed with AI successfully',
            'quotation': serializer.data,
            'ai_extraction': res
        }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
