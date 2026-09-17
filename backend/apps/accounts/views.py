from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model

from .serializers import (
    UserSerializer, RegisterSerializer, CustomTokenObtainPairSerializer,
    ChangePasswordSerializer, UserInviteSerializer
)
from apps.audit.services import AuditService

User = get_user_model()

class AuthThrottle(AnonRateThrottle):
    rate = '15/minute'

class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Production-grade Login View with rate limiting and audit logging.
    """
    serializer_class = CustomTokenObtainPairSerializer
    throttle_classes = [AuthThrottle]

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == status.HTTP_200_OK:
            email = request.data.get('email', '')
            user = User.objects.filter(email=email).first()
            if user:
                AuditService.record(
                    event_type="USER_LOGIN_SUCCESS",
                    organization=user.active_organization,
                    actor_user=user,
                    actor_type="HUMAN",
                    entity_type="User",
                    entity_id=str(user.id),
                    metadata={"ip": request.META.get('REMOTE_ADDR')}
                )
        return response

class RegisterView(APIView):
    """
    Startup SaaS Registration Endpoint.
    Provisions company, trial plan, default policies, and returns immediate JWT tokens.
    """
    permission_classes = (permissions.AllowAny,)
    throttle_classes = [AuthThrottle]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            result = serializer.save()
            return Response(result, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class UserProfileView(generics.RetrieveUpdateAPIView):
    """
    Authenticated User Profile Endpoint (/api/v1/auth/me/).
    Returns user details, active organization, trial status, and authorized companies.
    """
    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self):
        return self.request.user

    def perform_update(self, serializer):
        user = serializer.save()
        AuditService.record(
            event_type="USER_PROFILE_UPDATED",
            organization=user.active_organization,
            actor_user=user,
            actor_type="HUMAN",
            entity_type="User",
            entity_id=str(user.id),
            metadata={"email": user.email}
        )

class ChangePasswordView(APIView):
    """
    Secure password update endpoint.
    """
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            AuditService.record(
                event_type="USER_PASSWORD_CHANGED",
                organization=request.user.active_organization,
                actor_user=request.user,
                actor_type="HUMAN",
                entity_type="User",
                entity_id=str(request.user.id),
                metadata={"email": request.user.email}
            )
            return Response({'message': 'Password updated successfully.'}, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class LogoutView(APIView):
    """
    Secure Logout View. Revokes refresh token.
    """
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh', None)
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
            return Response({'message': 'Logged out successfully, token revoked.'}, status=status.HTTP_200_OK)
        except Exception:
            return Response({'message': 'Session cleared.'}, status=status.HTTP_200_OK)

from apps.core.permissions import IsProcurementUser

class UserListView(generics.ListCreateAPIView):
    """
    Tenant-scoped user directory and admin-governed colleague invitation.
    """
    serializer_class = UserSerializer
    permission_classes = (IsProcurementUser,)

    def get_queryset(self):
        org = getattr(self.request, 'organization', None) or getattr(self.request.user, 'active_organization', None)
        if not org:
            return User.objects.none()
        return User.objects.filter(memberships__organization=org, memberships__is_active=True).distinct()

    def create(self, request, *args, **kwargs):
        if request.user.role != User.Role.ADMIN and not (request.user.is_staff or request.user.is_superuser):
            return Response(
                {'detail': 'Only organization administrators can invite new members to the tenant.'},
                status=status.HTTP_403_FORBIDDEN
            )
        serializer = UserInviteSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            user = serializer.save()
            AuditService.record(
                event_type="USER_INVITED",
                organization=request.user.active_organization,
                actor_user=request.user,
                actor_type="HUMAN",
                entity_type="User",
                entity_id=str(user.id),
                metadata={"email": user.email, "role": user.role}
            )
            return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

