from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from apps.ai_engine.proposals.models import AIActionProposal
from apps.ai_engine.proposals.schemas import CreatePRAndRFQPayloadSerializer
from apps.core.exceptions import ProposalExpiredError, ProposalConcurrencyError, SecurityException
from apps.procurement.services.authorization_service import AuthorizationService
from apps.audit.services import AuditService
from apps.procurement.models import PurchaseRequest, PurchaseRequestItem, RFQ, VendorInvitation
from apps.vendors.models import Category, Vendor
from apps.services.sequence_service import generate_document_number

class AIProposalService:
    @classmethod
    def create_proposal(
        cls,
        action_type: str,
        organization,
        user,
        payload: dict,
        paal_level: str = 'LEVEL_4_COMMITMENT',
        ttl_minutes: int = 30
    ) -> AIActionProposal:
        # 1. Payload Schema Validation
        if action_type == 'CREATE_PR_AND_RFQ':
            serializer = CreatePRAndRFQPayloadSerializer(data=payload)
            serializer.is_valid(raise_exception=True)
            validated_payload = serializer.validated_data
        else:
            validated_payload = payload

        # Convert Decimals to string/float for JSONField storage
        json_payload = {}
        for k, v in validated_payload.items():
            json_payload[k] = float(v) if isinstance(v, Decimal) else v

        expires_at = timezone.now() + timezone.timedelta(minutes=ttl_minutes)

        proposal = AIActionProposal.objects.create(
            organization=organization,
            created_by=user if (user and user.is_authenticated) else None,
            action_type=action_type,
            paal_level=paal_level,
            payload=json_payload,
            status=AIActionProposal.Status.PENDING,
            version=1,
            expires_at=expires_at
        )

        AuditService.record(
            event_type="AI_PROPOSAL_STAGED",
            organization=organization,
            actor_user=user,
            actor_type="AI",
            entity_type="AIActionProposal",
            entity_id=str(proposal.id),
            metadata={"action_type": action_type, "paal_level": paal_level}
        )

        return proposal

    @classmethod
    def confirm_and_execute_proposal(cls, proposal_id: str, user, action: str = 'CONFIRM', comments: str = '') -> dict:
        """
        Confirms or rejects an AI proposal under an atomic transaction with row-level locking.
        Rigidly revalidates tenant boundaries, authorization, and expiry.
        """
        with transaction.atomic():
            try:
                proposal = AIActionProposal.objects.select_for_update().get(id=proposal_id)
            except AIActionProposal.DoesNotExist:
                raise SecurityException("Proposal not found.")

            # 1. Revalidate State & Optimistic Locking
            if proposal.status != AIActionProposal.Status.PENDING:
                raise ProposalConcurrencyError(
                    f"Proposal is already in state '{proposal.status}' and cannot be modified."
                )

            # 2. Expiration Check
            if proposal.is_expired:
                proposal.status = AIActionProposal.Status.EXPIRED
                proposal.save(update_fields=['status'])
                raise ProposalExpiredError("Proposal has expired and cannot be confirmed.")

            # 3. Tenant Boundary Revalidation
            user_org = getattr(user, 'active_organization', None)
            if not user_org or user_org.id != proposal.organization_id:
                raise SecurityException("User does not belong to the organization that owns this proposal.")

            # 4. Role Authorization Revalidation
            auth_check = AuthorizationService.can_create(user, proposal.organization, 'PURCHASE_REQUEST')
            if not auth_check:
                raise SecurityException(f"User '{user.email}' lacks authority to confirm this action.")

            # 5. Handle Rejection
            if action == 'REJECT':
                proposal.status = AIActionProposal.Status.REJECTED
                proposal.rejection_reason = comments
                proposal.confirmed_by = user
                proposal.confirmed_at = timezone.now()
                proposal.version += 1
                proposal.save()

                AuditService.record(
                    event_type="AI_PROPOSAL_REJECTED",
                    organization=proposal.organization,
                    actor_user=user,
                    entity_type="AIActionProposal",
                    entity_id=str(proposal.id),
                    metadata={"reason": comments}
                )
                return {"status": "REJECTED", "proposal_id": str(proposal.id), "message": "Proposal rejected."}

            # 6. Atomic Domain Execution
            payload = proposal.payload
            created_entities = {}

            if proposal.action_type == 'CREATE_PR_AND_RFQ':
                title = payload.get('title', 'AI Requisition')
                budget = Decimal(str(payload.get('budget', '100000.00')))
                qty = payload.get('quantity', 1)
                category_name = payload.get('category_name', 'IT Hardware')
                
                category = Category.objects.filter(name__icontains=category_name).first() or Category.objects.first()
                dept = getattr(user, 'department', None)
                if not dept or getattr(dept, 'organization_id', None) != proposal.organization_id:
                    dept = proposal.organization.departments.first()

                pr = PurchaseRequest.objects.create(
                    organization=proposal.organization,
                    request_number=generate_document_number("PR", proposal.organization),
                    created_by=user,
                    department=dept,
                    category=category,
                    title=title,
                    total_budget=budget,
                    required_by_date=(timezone.now() + timezone.timedelta(days=payload.get('delivery_days', 14))).date(),
                    priority=PurchaseRequest.Priority.HIGH,
                    status=PurchaseRequest.Status.RFQ_CREATED
                )

                PurchaseRequestItem.objects.create(
                    purchase_request=pr,
                    item_name=title,
                    quantity=Decimal(str(qty)),
                    unit_of_measure='Units',
                    target_unit_price=budget / Decimal(str(max(1, qty)))
                )

                rfq = RFQ.objects.create(
                    organization=proposal.organization,
                    rfq_number=generate_document_number("RFQ", proposal.organization),
                    purchase_request=pr,
                    submission_deadline=timezone.now() + timezone.timedelta(days=7),
                    terms_and_conditions="Standard Commercial Terms. Minimum 30 Days Price Validity.",
                    status=RFQ.Status.PUBLISHED
                )

                vendor_ids = payload.get('invited_vendor_ids', [])
                if vendor_ids:
                    vendors = Vendor.objects.filter(id__in=vendor_ids)
                    rfq.invited_vendors.set(vendors)
                    for v in vendors:
                        VendorInvitation.objects.get_or_create(rfq=rfq, vendor=v)

                created_entities = {
                    "purchase_request_id": str(pr.id),
                    "request_number": pr.request_number,
                    "rfq_id": str(rfq.id),
                    "rfq_number": rfq.rfq_number
                }

            # 7. Update Proposal Status to EXECUTED
            proposal.status = AIActionProposal.Status.EXECUTED
            proposal.confirmed_by = user
            proposal.confirmed_at = timezone.now()
            proposal.executed_at = timezone.now()
            proposal.version += 1
            proposal.save()

            AuditService.record(
                event_type="AI_PROPOSAL_EXECUTED",
                organization=proposal.organization,
                actor_user=user,
                entity_type="AIActionProposal",
                entity_id=str(proposal.id),
                metadata=created_entities
            )

            return {
                "status": "EXECUTED",
                "proposal_id": str(proposal.id),
                "created_entities": created_entities,
                "message": "Action proposal confirmed and executed successfully."
            }
