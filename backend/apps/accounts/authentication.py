from django.conf import settings
from rest_framework_simplejwt.authentication import JWTAuthentication

class CookieOrHeaderJWTAuthentication(JWTAuthentication):
    """
    Extends SimpleJWT to inspect both Authorization header (Bearer <token>)
    and secure HttpOnly cookies (access_token).
    """
    def authenticate(self, request):
        # 1. Standard Header check
        header = self.get_header(request)
        if header is not None:
            raw_token = self.get_raw_token(header)
            if raw_token is not None:
                validated_token = self.get_validated_token(raw_token)
                return self.get_user(validated_token), validated_token

        # 2. HttpOnly Cookie fallback
        cookie_token = request.COOKIES.get('access_token')
        if cookie_token:
            validated_token = self.get_validated_token(cookie_token)
            return self.get_user(validated_token), validated_token

        return None
