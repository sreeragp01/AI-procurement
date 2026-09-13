from decimal import Decimal
from rest_framework import serializers

class CreatePRAndRFQPayloadSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255)
    budget = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=Decimal('1.00'))
    quantity = serializers.IntegerField(min_value=1, default=1)
    category_name = serializers.CharField(max_length=100, default="IT Hardware")
    delivery_days = serializers.IntegerField(default=14, min_value=1)
    invited_vendor_ids = serializers.ListField(child=serializers.CharField(), required=False, default=list)

class AwardPOPayloadSerializer(serializers.Serializer):
    rfq_id = serializers.UUIDField()
    quotation_id = serializers.UUIDField()
    delivery_date = serializers.DateField(required=False)

class ProposalConfirmPayloadSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=['CONFIRM', 'REJECT'], default='CONFIRM')
    comments = serializers.CharField(required=False, allow_blank=True, default='')
