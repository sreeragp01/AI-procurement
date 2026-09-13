import uuid
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin

class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email address is required.')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.ADMIN)
        return self.create_user(email, password, **extra_fields)

class User(AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        ADMIN = 'ADMIN', 'System Admin'
        PROCUREMENT_MANAGER = 'PROCUREMENT_MANAGER', 'Procurement Manager'
        DEPARTMENT_HEAD = 'DEPARTMENT_HEAD', 'Department Head'
        FINANCE = 'FINANCE', 'Finance Approver'
        VENDOR = 'VENDOR', 'Vendor'
        VIEWER = 'VIEWER', 'Viewer / Auditor'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, max_length=255)
    first_name = models.CharField(max_length=100, blank=True)
    last_name = models.CharField(max_length=100, blank=True)
    role = models.CharField(max_length=30, choices=Role.choices, default=Role.PROCUREMENT_MANAGER)
    organization_name = models.CharField(max_length=255, default='Apex Global Procurement')
    department_name = models.CharField(max_length=100, default='IT & Engineering')
    approval_limit = models.DecimalField(max_digits=12, decimal_places=2, default=500000.00, help_text="Maximum budget approval limit in INR")
    phone = models.CharField(max_length=30, blank=True)
    
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    @property
    def active_organization(self):
        """
        Resolves the active Organization for this user.
        Checks active OrganizationMembership first, falling back to organization_name match.
        """
        membership = self.memberships.filter(is_active=True, is_default=True).select_related('organization').first()
        if membership:
            return membership.organization
        membership = self.memberships.filter(is_active=True).select_related('organization').first()
        if membership:
            return membership.organization
        
        from apps.procurement.models import Organization
        org = Organization.objects.filter(name=self.organization_name).first()
        if not org and self.organization_name:
            org = Organization.objects.first()
        return org

    def __str__(self):
        return f"{self.email} ({self.get_role_display()})"

class OrganizationMembership(models.Model):
    """
    Explicit User <-> Organization membership supporting multi-tenant roles and approval limits.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='memberships')
    organization = models.ForeignKey('procurement.Organization', on_delete=models.CASCADE, related_name='user_memberships')
    role = models.CharField(max_length=30, choices=User.Role.choices, default=User.Role.PROCUREMENT_MANAGER)
    department = models.ForeignKey('procurement.Department', on_delete=models.SET_NULL, null=True, blank=True, related_name='user_memberships')
    approval_limit = models.DecimalField(max_digits=12, decimal_places=2, default=500000.00)
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'organization'], name='unique_user_organization_membership')
        ]
        verbose_name = 'Organization Membership'
        verbose_name_plural = 'Organization Memberships'

    def __str__(self):
        return f"{self.user.email} in {self.organization.name} ({self.get_role_display()})"

class AuditLog(models.Model):
    """
    Enterprise Audit Log Model for compliance and security activity tracking
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=50)
    model_name = models.CharField(max_length=100)
    object_id = models.CharField(max_length=100)
    changes = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"Audit: [{self.action}] {self.model_name} by {self.user.email if self.user else 'System'} at {self.timestamp}"

