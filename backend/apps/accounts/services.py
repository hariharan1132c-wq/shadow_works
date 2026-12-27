import hashlib
import secrets
from datetime import datetime, timedelta, timezone as dt_timezone

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from apps.activity.services import log_activity
from .models import PasswordResetToken, RevokedAccessToken, SystemMeta

User = get_user_model()


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode('utf-8')).hexdigest()


def ensure_initial_admin() -> bool:
    """Create the initial temporary Admin account ONCE from environment variables."""
    if SystemMeta.objects.filter(meta_key='initial_admin_seeded').exists():
        return False

    if User.objects.filter(role=User.Role.ADMIN).exists():
        SystemMeta.objects.get_or_create(
            meta_key='initial_admin_seeded',
            defaults={'meta_value': '1'},
        )
        return False

    with transaction.atomic():
        admin_user = User.objects.create_user(
            username=settings.INITIAL_ADMIN_USERNAME,
            email=settings.INITIAL_ADMIN_EMAIL,
            full_name=settings.INITIAL_ADMIN_NAME,
            password=settings.INITIAL_ADMIN_PASSWORD,
            role=User.Role.ADMIN,
            account_status=User.AccountStatus.ACTIVE,
            must_change_password=True,
            is_staff=True,
            is_superuser=True,
        )
        SystemMeta.objects.create(meta_key='initial_admin_seeded', meta_value='1')
        log_activity(
            admin_user,
            'SYSTEM_INIT',
            'Initial temporary administrator account provisioned.',
        )
    return True


def issue_jwt_pair(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    refresh['role'] = user.role
    access_token = str(refresh.access_token)
    refresh_token = str(refresh)
    return {
        'access': access_token,
        'refresh': refresh_token,
        'accessToken': access_token,
        'refreshToken': refresh_token,
    }


def revoke_user_tokens(user: User, access_payload=None, raw_refresh: str | None = None):
    if access_payload and access_payload.get('jti'):
        exp_ts = access_payload.get('exp')
        expires_at = (
            datetime.fromtimestamp(exp_ts, tz=dt_timezone.utc)
            if exp_ts
            else timezone.now() + timedelta(minutes=15)
        )
        RevokedAccessToken.objects.get_or_create(
            jti=access_payload['jti'],
            defaults={'user': user, 'expires_at': expires_at},
        )

    if raw_refresh:
        try:
            token = RefreshToken(raw_refresh)
            token.blacklist()
        except Exception:
            pass


def blacklist_all_refresh_tokens(user: User):
    for outstanding in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=outstanding)


def create_password_reset_token(user: User) -> str:
    raw_token = secrets.token_hex(20)
    PasswordResetToken.objects.create(
        user=user,
        token_hash=hash_token(raw_token),
        expires_at=timezone.now() + timedelta(minutes=30),
    )
    return raw_token
