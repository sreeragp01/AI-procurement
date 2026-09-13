from django.urls import path
from .views import (
    AIQuoteCompareView,
    AIContractAuditView,
    AICopilotChatView,
    AIVendorRecommendView,
    AISpendForecastingView,
    AIDuplicateCheckView,
    AIPolicyValidateView,
    AIContractRenewalsView,
    AIDocumentVerifyView
)
from .proposals.views import AIProposalConfirmView, AIActionProposalViewSet
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
router.register(r'proposals', AIActionProposalViewSet, basename='ai-action-proposals')

urlpatterns = [
    path('quote-matrix/<uuid:rfq_id>/', AIQuoteCompareView.as_view(), name='ai-quote-matrix'),
    path('audit-contract-risk/', AIContractAuditView.as_view(), name='ai-contract-audit'),
    path('copilot-chat/', AICopilotChatView.as_view(), name='ai-copilot-chat'),
    path('recommend-vendors/', AIVendorRecommendView.as_view(), name='ai-recommend-vendors'),
    path('spend-forecasting/', AISpendForecastingView.as_view(), name='ai-spend-forecasting'),
    path('duplicate-check/', AIDuplicateCheckView.as_view(), name='ai-duplicate-check'),
    path('policy-validate/<uuid:rfq_id>/', AIPolicyValidateView.as_view(), name='ai-policy-validate'),
    path('contract-renewals/', AIContractRenewalsView.as_view(), name='ai-contract-renewals'),
    path('document-verify/', AIDocumentVerifyView.as_view(), name='ai-document-verify'),
    path('proposals/<uuid:proposal_id>/confirm/', AIProposalConfirmView.as_view(), name='ai-proposal-confirm'),
] + router.urls


