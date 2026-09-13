from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
import re

from apps.procurement.models import Organization, Department, ApprovalRule
from apps.accounts.models import OrganizationMembership

User = get_user_model()

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Production-grade JWT Token Serializer.
    Injects user claims, active organization ID, and startup plan status into JWT token and response body.
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['email'] = user.email
        token['role'] = user.role
        org = user.active_organization
        token['organization_id'] = str(org.id) if org else None
        token['plan_tier'] = org.plan_tier if org else 'TRIAL'
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user
        org = user.active_organization

        # Active memberships
        memberships_data = []
        for m in user.memberships.filter(is_active=True).select_related('organization'):
            memberships_data.append({
                'id': str(m.organization.id),
                'name': m.organization.name,
                'role': m.role,
                'is_default': m.is_default,
                'plan_tier': m.organization.plan_tier,
                'days_left_in_trial': m.organization.days_left_in_trial
            })

        data['user'] = {
            'id': str(user.id),
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'name': f"{user.first_name} {user.last_name}".strip() or user.email,
            'role': user.role,
            'phone': user.phone,
            'organization': {
                'id': str(org.id) if org else None,
                'name': org.name if org else user.organization_name,
                'plan_tier': org.plan_tier if org else 'TRIAL',
                'days_left_in_trial': org.days_left_in_trial if org else 14,
                'max_monthly_spend': float(org.max_monthly_spend) if (org and org.max_monthly_spend) else 5000000.0,
                'is_plan_active': org.is_plan_active if org else True
            } if org else None,
            'organizations': memberships_data
        }
        return data

class UserSerializer(serializers.ModelSerializer):
    organization = serializers.SerializerMethodField()
    organizations = serializers.SerializerMethodField()
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'email', 'first_name', 'last_name', 'name', 'role', 'organization_name', 'phone', 'organization', 'organizations', 'created_at')
        read_only_fields = ('id', 'created_at')

    def get_name(self, obj):
        return f"{obj.first_name} {obj.last_name}".strip() or obj.email

    def get_organization(self, obj):
        org = obj.active_organization
        if not org:
            return None
        return {
            'id': str(org.id),
            'name': org.name,
            'plan_tier': org.plan_tier,
            'days_left_in_trial': org.days_left_in_trial,
            'max_monthly_spend': float(org.max_monthly_spend) if org.max_monthly_spend else 5000000.0,
            'is_plan_active': org.is_plan_active
        }

    def get_organizations(self, obj):
        result = []
        for m in obj.memberships.filter(is_active=True).select_related('organization'):
            result.append({
                'id': str(m.organization.id),
                'name': m.organization.name,
                'role': m.role,
                'is_default': m.is_default,
                'plan_tier': m.organization.plan_tier,
                'days_left_in_trial': m.organization.days_left_in_trial
            })
        return result

class RegisterSerializer(serializers.Serializer):
    """
    Startup SaaS Registration Serializer.
    Validates password strength, provisions new tenant organization with 14-day trial,
    and returns JWT tokens for immediate access.
    """
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
    last_name = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
    company_name = serializers.CharField(max_length=255, required=False, default='Startup Corp')
    role = serializers.ChoiceField(choices=User.Role.choices, default=User.Role.ADMIN)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email address already exists.")
        return normalized

    def validate_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("Password must be at least 8 characters long.")
        if not re.search(r"[A-Za-z]", value):
            raise serializers.ValidationError("Password must contain at least one letter.")
        if not re.search(r"\d", value):
            raise serializers.ValidationError("Password must contain at least one number.")
        return value

    def create(self, validated_data):
        company_name = validated_data.get('company_name', '').strip() or 'Startup Corp'
        role = validated_data.get('role', User.Role.ADMIN)

        # 1. Provision new Organization with 14-Day Free Trial
        org, created = Organization.objects.get_or_create(
            name=company_name,
            defaults={
                'plan_tier': Organization.PlanTier.TRIAL,
                'trial_ends_at': timezone.now() + timedelta(days=14),
                'max_monthly_spend': 5000000.00,
                'is_plan_active': True
            }
        )

        # 2. Provision default Department for the tenant
        Department.objects.get_or_create(
            organization=org,
            name="Procurement & Operations",
            defaults={'annual_budget': 10000000.00}
        )

        # 3. Provision default Procurement Approval Policy for the tenant
        ApprovalRule.objects.get_or_create(
            name="Tier 1 Standard Approval",
            defaults={
                'min_amount': 0.00,
                'max_amount': 500000.00,
                'required_role': 'PROCUREMENT_MANAGER'
            }
        )
        ApprovalRule.objects.get_or_create(
            name="Tier 2 Executive Finance Approval",
            defaults={
                'min_amount': 500000.01,
                'max_amount': 10000000.00,
                'required_role': 'FINANCE'
            }
        )

        # 4. Create User
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            role=role,
            organization_name=org.name,
            phone=validated_data.get('phone', '')
        )

        # 5. Bind User to Organization Membership
        OrganizationMembership.objects.create(
            user=user,
            organization=org,
            role=role,
            is_active=True,
            is_default=True
        )

        # 6. Generate JWT token pair
        refresh = RefreshToken.for_user(user)
        refresh['email'] = user.email
        refresh['role'] = user.role
        refresh['organization_id'] = str(org.id)
        refresh['plan_tier'] = org.plan_tier

        return {
            'user': UserSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'message': f"Account successfully registered for {org.name} with 14-day Growth trial."
        }
