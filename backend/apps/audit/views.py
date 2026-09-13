from rest_framework import viewsets
from apps.core.viewsets import TenantScopedViewSetMixin
from apps.audit.models import AuditEvent
from apps.audit.serializers import AuditEventSerializer

class AuditEventViewSet(TenantScopedViewSetMixin, viewsets.ReadOnlyModelViewSet):
    queryset = AuditEvent.objects.all().order_by('-timestamp')
    serializer_class = AuditEventSerializer
