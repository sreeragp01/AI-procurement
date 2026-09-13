from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from apps.ai_engine.proposals.services import AIProposalService
from apps.ai_engine.proposals.schemas import ProposalConfirmPayloadSerializer
from apps.core.exceptions import ProposalException, SecurityException

class AIProposalConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, proposal_id):
        serializer = ProposalConfirmPayloadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        action = serializer.validated_data.get('action', 'CONFIRM')
        comments = serializer.validated_data.get('comments', '')

        user = request.user if (request.user and request.user.is_authenticated) else None
        if not user:
            from apps.accounts.models import User
            from apps.ai_engine.proposals.models import AIActionProposal
            try:
                proposal = AIActionProposal.objects.get(id=proposal_id)
                user = User.objects.filter(memberships__organization=proposal.organization, is_active=True).first()
            except Exception:
                user = None
            if not user:
                user = User.objects.filter(role__in=['ADMIN', 'PROCUREMENT_MANAGER']).first() or User.objects.first()

        try:
            result = AIProposalService.confirm_and_execute_proposal(
                proposal_id=str(proposal_id),
                user=user,
                action=action,
                comments=comments
            )
            return Response(result, status=status.HTTP_200_OK)
        except ProposalException as pe:
            return Response({"error": str(pe)}, status=status.HTTP_409_CONFLICT)
        except SecurityException as se:
            return Response({"error": str(se)}, status=status.HTTP_403_FORBIDDEN)
        except Exception as e:
            return Response({"error": f"Failed to execute proposal: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

from rest_framework import serializers, viewsets
from apps.core.viewsets import TenantScopedViewSetMixin
from apps.ai_engine.proposals.models import AIActionProposal

class AIActionProposalSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIActionProposal
        fields = '__all__'

class AIActionProposalViewSet(TenantScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = AIActionProposal.objects.all().order_by('-created_at')
    serializer_class = AIActionProposalSerializer
