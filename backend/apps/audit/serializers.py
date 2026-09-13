from rest_framework import serializers
from apps.audit.models import AuditEvent

class AuditEventSerializer(serializers.ModelSerializer):
    actor_email = serializers.SerializerMethodField()
    organization_name = serializers.SerializerMethodField()

    class Meta:
        model = AuditEvent
        fields = '__all__'

    def get_actor_email(self, obj):
        if obj.actor_user:
            return obj.actor_user.email
        return obj.actor_type

    def get_organization_name(self, obj):
        if obj.organization:
            return obj.organization.name
        return "Global / System"
