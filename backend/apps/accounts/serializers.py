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
        fields = (
            'id', 'email', 'first_name', 'last_name', 'name', 'role', 
            'organization_name', 'department_name', 'approval_limit', 'phone', 
            'organization', 'organizations', 'created_at'
        )
        read_only_fields = ('id', 'email', 'created_at')

    def get_name(self, obj):
        return f"{obj.first_name} {obj.last_name}".strip() or obj.email

    def get_organization(self, obj):
        org = obj.active_organization
        if not org:
            return None
        return {
            'id': str(org.id),
            'name': org.name,
            'domain': org.domain,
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

    def update(self, instance, validated_data):
        instance.first_name = validated_data.get('first_name', instance.first_name)
        instance.last_name = validated_data.get('last_name', instance.last_name)
        instance.phone = validated_data.get('phone', instance.phone)
        instance.department_name = validated_data.get('department_name', instance.department_name)
        
        new_org_name = validated_data.get('organization_name')
        if new_org_name:
            instance.organization_name = new_org_name
            org = instance.active_organization
            if org and instance.role == User.Role.ADMIN:
                org.name = new_org_name
                org.save()

        instance.save()
        return instance

class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, write_only=True, min_length=8)

    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password does not match.")
        return value

    def validate_new_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("Password must be at least 8 characters long.")
        if not re.search(r"[A-Za-z]", value):
            raise serializers.ValidationError("Password must contain at least one letter.")
        if not re.search(r"\d", value):
            raise serializers.ValidationError("Password must contain at least one number.")
        return value

    def save(self, **kwargs):
        user = self.context['request'].user
        user.set_password(self.validated_data['new_password'])
        user.save()
        return user

class UserInviteSerializer(serializers.Serializer):
    email = serializers.EmailField()
    first_name = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
    last_name = serializers.CharField(max_length=100, required=False, allow_blank=True, default='')
    role = serializers.ChoiceField(choices=User.Role.choices, default=User.Role.PROCUREMENT_MANAGER)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')

    def create(self, validated_data):
        import uuid
        request_user = self.context['request'].user
        active_org = getattr(self.context['request'], 'organization', None) or request_user.active_organization
        
        email = validated_data['email'].strip().lower()
        user = User.objects.filter(email__iexact=email).first()
        if not user:
            temp_password = f"Procure@{uuid.uuid4().hex[:6].upper()}!"
            user = User.objects.create_user(
                email=email,
                password=temp_password,
                first_name=validated_data.get('first_name', ''),
                last_name=validated_data.get('last_name', ''),
                role=validated_data.get('role', User.Role.PROCUREMENT_MANAGER),
                organization_name=active_org.name if active_org else request_user.organization_name,
                phone=validated_data.get('phone', '')
            )
        
        if active_org:
            OrganizationMembership.objects.get_or_create(
                user=user,
                organization=active_org,
                defaults={
                    'role': validated_data.get('role', User.Role.PROCUREMENT_MANAGER),
                    'is_active': True,
                    'is_default': True
                }
            )

        return user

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
    company_name = serializers.CharField(max_length=255, required=True)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')

    def validate_company_name(self, value):
        normalized = value.strip()
        if not normalized:
            raise serializers.ValidationError("Company name is required.")
        if Organization.objects.filter(name__iexact=normalized).exists():
            raise serializers.ValidationError(
                "An organization with this company name already exists. "
                "Please ask your organization administrator to invite you to join their team."
            )
        return normalized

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
        company_name = validated_data['company_name']
        # Founding tenant registrant is granted ADMIN role strictly for their new tenant
        role = User.Role.ADMIN

        # 1. Provision new Organization with 14-Day Free Trial
        org = Organization.objects.create(
            name=company_name,
            plan_tier=Organization.PlanTier.TRIAL,
            trial_ends_at=timezone.now() + timedelta(days=14),
            max_monthly_spend=5000000.00,
            is_plan_active=True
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
