from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Q

from apps.core.permissions import IsProcurementUser
from apps.procurement.models import RFQ
from apps.vendors.models import Vendor
from .services.quote_comparison import compare_quotes_with_gemini
from .services.contract_analysis import audit_contract_with_gemini
from .services.procurement_chat import process_copilot_chat_with_gemini
from .services.vendor_recommendation import recommend_vendors_with_gemini

class AIQuoteCompareView(APIView):
    permission_classes = [IsProcurementUser]

    def get(self, request, rfq_id):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        if not RFQ.objects.filter(id=rfq_id, organization=org).exists():
            return Response({'error': 'RFQ not found in your organization.'}, status=status.HTTP_404_NOT_FOUND)

        result = compare_quotes_with_gemini(rfq_id)
        return Response(result, status=status.HTTP_200_OK)

class AIContractAuditView(APIView):
    permission_classes = [IsProcurementUser]

    def post(self, request):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        title = request.data.get('title', 'Un-named Contract Document')
        vendor_id = request.data.get('vendor_id', None)

        if vendor_id and not Vendor.objects.filter(Q(organization=org) | Q(organization__isnull=True), id=vendor_id).exists():
            return Response({'error': 'Vendor not found in your authorized supplier directory.'}, status=status.HTTP_404_NOT_FOUND)

        result = audit_contract_with_gemini(title, vendor_id)
        return Response(result, status=status.HTTP_200_OK)

class AICopilotChatView(APIView):
    permission_classes = [IsProcurementUser]

    def post(self, request):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        user_query = request.data.get('query', '')
        if not user_query:
            return Response({'error': 'Query string is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        result = process_copilot_chat_with_gemini(user_query, user=request.user)
        return Response(result, status=status.HTTP_200_OK)

class AIVendorRecommendView(APIView):
    permission_classes = [IsProcurementUser]

    def post(self, request):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        rfq_id = request.data.get('rfq_id')
        if not rfq_id:
            return Response({'error': 'rfq_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        if not RFQ.objects.filter(id=rfq_id, organization=org).exists():
            return Response({'error': 'RFQ not found in your organization.'}, status=status.HTTP_404_NOT_FOUND)

        result = recommend_vendors_with_gemini(rfq_id)
        return Response(result, status=status.HTTP_200_OK)

class AISpendForecastingView(APIView):
    permission_classes = [IsProcurementUser]

    def get(self, request):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        from apps.services.ai_recommendations import forecast_upcoming_category_spend
        result = forecast_upcoming_category_spend(org=org)
        return Response(result, status=status.HTTP_200_OK)

class AIDuplicateCheckView(APIView):
    permission_classes = [IsProcurementUser]

    def post(self, request):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        title = request.data.get('title', '')
        category_id = request.data.get('category_id', None)
        from apps.services.purchase_service import detect_duplicate_purchase_requests
        duplicates = detect_duplicate_purchase_requests(title, category_id, org=org)
        return Response({'duplicates_found': len(duplicates) > 0, 'matches': duplicates}, status=status.HTTP_200_OK)

class AIPolicyValidateView(APIView):
    permission_classes = [IsProcurementUser]

    def get(self, request, rfq_id):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        from apps.services.ai_recommendations import validate_procurement_policy
        try:
            rfq = RFQ.objects.get(id=rfq_id, organization=org)
            res = validate_procurement_policy(rfq)
            return Response(res, status=status.HTTP_200_OK)
        except RFQ.DoesNotExist:
            return Response({'error': 'RFQ not found in your organization.'}, status=status.HTTP_404_NOT_FOUND)

class AIContractRenewalsView(APIView):
    permission_classes = [IsProcurementUser]

    def get(self, request):
        org = getattr(request, 'organization', None) or getattr(request.user, 'active_organization', None)
        if not org:
            return Response({'error': 'Active organization tenant context required.'}, status=status.HTTP_403_FORBIDDEN)

        from apps.services.contract_service import get_expiring_contracts
        contracts = get_expiring_contracts(org=org)
        return Response({'expiring_contracts': contracts}, status=status.HTTP_200_OK)

class AIDocumentVerifyView(APIView):
    permission_classes = [IsProcurementUser]

    def post(self, request):
        from apps.services.document_authenticity import verify_document_originality
        uploaded_file = request.FILES.get('document', None)
        gstin = request.data.get('gstin', '')
        
        file_bytes = uploaded_file.read() if uploaded_file else None
        res = verify_document_originality(file_bytes=file_bytes, vendor_gstin=gstin)
        return Response(res, status=status.HTTP_200_OK)
