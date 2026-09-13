from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model

from .serializers import UserSerializer, RegisterSerializer, CustomTokenObtainPairSerializer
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

class UserListView(generics.ListAPIView):
    """
    Tenant-scoped user listing for team management.
    """
    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        org = getattr(self.request, 'organization', None)
        if not org and hasattr(self.request.user, 'active_organization'):
            org = self.request.user.active_organization
        if org:
            # Users belonging to this organization
            return User.objects.filter(memberships__organization=org, memberships__is_active=True).distinct()
        return User.objects.filter(id=self.request.user.id)
