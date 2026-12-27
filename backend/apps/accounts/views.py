from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer

from apps.activity.services import log_activity
from .models import PasswordResetToken
from .permissions import PasswordUpdatedPermission
from .serializers import (
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    ResetPasswordSerializer,
    UserSerializer,
)
from .services import (
    blacklist_all_refresh_tokens,
    create_password_reset_token,
    hash_token,
    issue_jwt_pair,
    revoke_user_tokens,
)

User = get_user_model()


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        tokens = issue_jwt_pair(user)
        log_activity(user, 'USER_LOGIN', f'{user.full_name} signed in to Shadow Works.')

        return Response(
            {
                **tokens,
                'mustChangePassword': user.must_change_password,
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class RefreshTokenView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        raw_refresh = request.data.get('refresh') or request.data.get('refreshToken')
        if not raw_refresh:
            return Response(
                {'message': 'Refresh token is required.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = TokenRefreshSerializer(data={'refresh': raw_refresh})
        try:
            serializer.is_valid(raise_exception=True)
        except (TokenError, InvalidToken):
            return Response(
                {'message': 'Invalid or expired refresh token.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        data = serializer.validated_data
        access = data['access']
        refresh = data.get('refresh', raw_refresh)
        return Response(
            {
                'access': access,
                'refresh': refresh,
                'accessToken': access,
                'refreshToken': refresh,
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        raw_refresh = request.data.get('refresh') or request.data.get('refreshToken')
        revoke_user_tokens(request.user, access_payload=request.auth, raw_refresh=raw_refresh)
        log_activity(request.user, 'USER_LOGOUT', f'{request.user.full_name} signed out of Shadow Works.')
        return Response({'message': 'Successfully signed out.'}, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        user = request.user
        data = serializer.validated_data
        was_forced = user.must_change_password

        with transaction.atomic():
            if user.role == User.Role.ADMIN and was_forced:
                if 'fullName' in data:
                    user.full_name = data['fullName']
                if 'username' in data:
                    user.username = data['username']
                if 'email' in data:
                    user.email = data['email']

            user.set_password(data['newPassword'])
            user.must_change_password = False
            user.save()

            if was_forced:
                blacklist_all_refresh_tokens(user)

            log_activity(
                user,
                'CREDENTIALS_UPDATED' if was_forced else 'PASSWORD_CHANGED',
                f'{user.full_name} updated their password.',
            )

        return Response(
            {
                'message': 'Password updated successfully.',
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class ProfileView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [IsAuthenticated()]
        return [IsAuthenticated(), PasswordUpdatedPermission()]

    def get(self, request):
        return Response({'user': UserSerializer(request.user).data})

    def patch(self, request):
        serializer = ProfileUpdateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = request.user

        user.full_name = data['fullName']
        user.username = data['username']
        user.email = data['email']
        if user.role == User.Role.USER and 'lifeGoal' in data:
            user.life_goal = data['lifeGoal']
        user.save()

        log_activity(user, 'PROFILE_UPDATED', f'{user.full_name} updated their account settings.')
        return Response({'message': 'Account settings saved.', 'user': UserSerializer(user).data})


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'password_reset'

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        identifier = serializer.validated_data['identifier'].strip()

        user = User.objects.filter(
            Q(username__iexact=identifier) | Q(email__iexact=identifier),
            account_status=User.AccountStatus.ACTIVE,
        ).first()

        payload = {
            'message': 'If an active account matches that username or email, password reset instructions have been generated.'
        }

        if user:
            raw_token = create_password_reset_token(user)
            log_activity(
                user,
                'PASSWORD_RESET_REQUESTED',
                f'Password reset requested for {user.full_name}.',
            )
            if settings.DEBUG:
                payload['devResetToken'] = raw_token

        return Response(payload, status=status.HTTP_200_OK)


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'password_reset'

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token_hash = hash_token(serializer.validated_data['token'])
        reset_record = PasswordResetToken.objects.filter(token_hash=token_hash).select_related('user').first()

        if not reset_record or reset_record.used_at or reset_record.expires_at <= timezone.now():
            return Response(
                {'message': 'Reset token is invalid or has expired.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            user = reset_record.user
            user.set_password(serializer.validated_data['newPassword'])
            user.must_change_password = False
            user.save()

            reset_record.used_at = timezone.now()
            reset_record.save(update_fields=['used_at'])
            blacklist_all_refresh_tokens(user)
            log_activity(user, 'PASSWORD_RESET_COMPLETED', 'Password was reset via recovery token.')

        return Response(
            {'message': 'Your password has been reset. You may now sign in.'},
            status=status.HTTP_200_OK,
        )
