from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed, InvalidToken

from .models import RevokedAccessToken


class ShadowWorksJWTAuthentication(JWTAuthentication):
    """JWT authentication that checks account status and revoked access JTIs."""

    def get_user(self, validated_token):
        jti = validated_token.get('jti')
        if jti and RevokedAccessToken.objects.filter(jti=jti).exists():
            raise InvalidToken('Session has been invalidated. Please sign in again.')

        user = super().get_user(validated_token)
        if user.account_status != 'ACTIVE':
            raise AuthenticationFailed(
                'Your account has been deactivated. Contact the Administrator.',
                code='account_inactive',
            )
        return user
