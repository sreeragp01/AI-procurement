from decimal import Decimal
from django.db import transaction
from django.core.exceptions import PermissionDenied, ValidationError
from apps.procurement.models import PurchaseRequest, ApprovalLog, Notification
from apps.services.approval_engine import get_required_approval_chain
from apps.audit.services import AuditService

class ApprovalService:
    """
    Centralized, transactionally protected procurement approval service.
    Enforces tenant membership, sequential role verification, approval limits,
    idempotency, and audit trail logging.
    """

    @classmethod
    @transaction.atomic
    def approve_purchase_request(cls, purchase_request_id, approver, comments: str = "Approved") -> PurchaseRequest:
        # 1. Row-level pessimistic locking
        try:
            pr = PurchaseRequest.objects.select_for_update().get(id=purchase_request_id)
        except PurchaseRequest.DoesNotExist:
            raise ValidationError("Purchase Request not found.")

        # 2. Tenant Boundary Validation
        approver_org = getattr(approver, 'active_organization', None)
        if not approver_org or approver_org.id != pr.organization_id:
            raise PermissionDenied("Approver does not belong to the organization that owns this Purchase Request.")

        # 3. State Validation
        allowed_statuses = [
            PurchaseRequest.Status.DRAFT,
            PurchaseRequest.Status.PENDING_MANAGER,
            PurchaseRequest.Status.PENDING_FINANCE,
            PurchaseRequest.Status.PENDING_CIO,
        ]
        if pr.status not in allowed_statuses:
            raise ValidationError(f"Purchase Request cannot be approved in its current state '{pr.status}'.")

        # 4. Resolve Required Approval Chain
        chain = get_required_approval_chain(pr)
        existing_approved_logs = list(pr.approval_logs.filter(action=ApprovalLog.Action.APPROVED).order_by('timestamp'))
        current_stage_idx = len(existing_approved_logs)

        if current_stage_idx >= len(chain):
            pr.status = PurchaseRequest.Status.APPROVED
            pr.save(update_fields=['status'])
            return pr

        required_role = chain[current_stage_idx]

        # 5. Role Eligibility Verification
        is_admin = approver.role == 'ADMIN' or getattr(approver, 'is_staff', False) or getattr(approver, 'is_superuser', False)
        if not is_admin:
            # Map roles to allowed approvers
            role_allowed = False
            if required_role in ['DEPARTMENT_HEAD', 'PROCUREMENT_MANAGER']:
                role_allowed = approver.role in ['DEPARTMENT_HEAD', 'PROCUREMENT_MANAGER']
            elif required_role == 'FINANCE':
                role_allowed = approver.role in ['FINANCE']
            elif required_role in ['CIO', 'CEO']:
                role_allowed = approver.role in ['CIO', 'CEO']
            else:
                role_allowed = approver.role == required_role

            if not role_allowed:
                raise PermissionDenied(
                    f"Current approval stage requires role '{required_role}', but your role is '{approver.role}'."
                )

        # 6. Approval Limit Verification
        approval_limit = getattr(approver, 'approval_limit', None)
        if approval_limit is None:
            approval_limit = Decimal('500000.00')
        else:
            approval_limit = Decimal(str(approval_limit))

        if not is_admin and pr.total_budget > approval_limit:
            raise PermissionDenied(
                f"Requisition total (₹{pr.total_budget:,.2f}) exceeds your authorization limit (₹{approval_limit:,.2f})."
            )

        # 7. Idempotency Check (Prevent duplicate approvals in same step)
        if not is_admin and pr.approval_logs.filter(approver=approver, action=ApprovalLog.Action.APPROVED).exists():
            raise ValidationError("You have already recorded an approval for this Purchase Request.")

        # 8. Record Immutable Approval Log
        ApprovalLog.objects.create(
            purchase_request=pr,
            approver=approver,
            action=ApprovalLog.Action.APPROVED,
            comments=comments
        )

        # 9. Determine Next Stage and Status Transition
        if current_stage_idx + 1 >= len(chain):
            pr.status = PurchaseRequest.Status.APPROVED
            msg = f"Purchase Request {pr.request_number} fully approved across all {len(chain)} stages."
            Notification.objects.create(
                user=pr.created_by,
                organization=pr.organization,
                title=f"Purchase Request {pr.request_number} Fully Approved",
                message=msg,
                notification_type=Notification.Type.APPROVAL_REQUIRED,
                link="/rfqs"
            )
        else:
            next_role = chain[current_stage_idx + 1]
            status_map = {
                'DEPARTMENT_HEAD': PurchaseRequest.Status.PENDING_MANAGER,
                'PROCUREMENT_MANAGER': PurchaseRequest.Status.PENDING_MANAGER,
                'FINANCE': PurchaseRequest.Status.PENDING_FINANCE,
                'CIO': PurchaseRequest.Status.PENDING_CIO,
                'CEO': PurchaseRequest.Status.PENDING_CIO
            }
            pr.status = status_map.get(next_role, PurchaseRequest.Status.PENDING_FINANCE)
            msg = f"Approved stage '{required_role}'. Advancing to '{next_role}' approval."

        pr.save(update_fields=['status'])

        # 10. Audit Ledger Event
        AuditService.record(
            event_type="PR_APPROVED",
            organization=pr.organization,
            actor_user=approver,
            actor_type="HUMAN",
            entity_type="PurchaseRequest",
            entity_id=str(pr.id),
            metadata={
                "request_number": pr.request_number,
                "stage_cleared": required_role,
                "new_status": pr.status,
                "comments": comments
            }
        )

        return pr

    @classmethod
    @transaction.atomic
    def reject_purchase_request(cls, purchase_request_id, approver, comments: str = "Rejected") -> PurchaseRequest:
        try:
            pr = PurchaseRequest.objects.select_for_update().get(id=purchase_request_id)
        except PurchaseRequest.DoesNotExist:
            raise ValidationError("Purchase Request not found.")

        approver_org = getattr(approver, 'active_organization', None)
        if not approver_org or approver_org.id != pr.organization_id:
            raise PermissionDenied("Approver does not belong to the organization that owns this Purchase Request.")

        pr.status = PurchaseRequest.Status.REJECTED
        pr.save(update_fields=['status'])

        ApprovalLog.objects.create(
            purchase_request=pr,
            approver=approver,
            action=ApprovalLog.Action.REJECTED,
            comments=comments
        )

        Notification.objects.create(
            user=pr.created_by,
            organization=pr.organization,
            title=f"Purchase Request {pr.request_number} Rejected",
            message=f"Request '{pr.title}' was rejected by {approver.email}. Reason: {comments}",
            notification_type=Notification.Type.APPROVAL_REQUIRED,
            link="/purchase-requests"
        )

        AuditService.record(
            event_type="PR_REJECTED",
            organization=pr.organization,
            actor_user=approver,
            actor_type="HUMAN",
            entity_type="PurchaseRequest",
            entity_id=str(pr.id),
            metadata={
                "request_number": pr.request_number,
                "reason": comments
            }
        )

        return pr
