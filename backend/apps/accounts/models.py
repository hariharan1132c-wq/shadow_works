from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    """Custom manager for Shadow Works users with ADMIN and USER roles."""

    def create_user(self, username, email, full_name, password=None, **extra_fields):
        if not username:
            raise ValueError('Username is required.')
        if not email:
            raise ValueError('Email is required.')
        if not full_name:
            raise ValueError('Full name is required.')

        normalized_email = self.normalize_email(email).lower()
        clean_username = username.strip()

        extra_fields.setdefault('role', User.Role.USER)
        extra_fields.setdefault('account_status', User.AccountStatus.ACTIVE)
        extra_fields.setdefault('must_change_password', True)

        user = self.model(
            username=clean_username,
            email=normalized_email,
            full_name=full_name.strip(),
            **extra_fields,
        )
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, username, email, full_name, password=None, **extra_fields):
        extra_fields['role'] = User.Role.ADMIN
        extra_fields['account_status'] = User.AccountStatus.ACTIVE
        extra_fields['is_staff'] = True
        extra_fields['is_superuser'] = True
        extra_fields.setdefault('must_change_password', False)
        return self.create_user(username, email, full_name, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        ADMIN = 'ADMIN', 'ADMIN'
        USER = 'USER', 'USER'

    class AccountStatus(models.TextChoices):
        ACTIVE = 'ACTIVE', 'ACTIVE'
        INACTIVE = 'INACTIVE', 'INACTIVE'

    full_name = models.CharField(max_length=150)
    username = models.CharField(max_length=80, unique=True)
    email = models.EmailField(max_length=255, unique=True)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.USER, db_index=True)
    account_status = models.CharField(
        max_length=10,
        choices=AccountStatus.choices,
        default=AccountStatus.ACTIVE,
        db_index=True,
    )
    must_change_password = models.BooleanField(default=True)
    life_goal = models.TextField(blank=True, default='')

    # Django admin compatibility flags (permissions remain strictly role-based)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = 'username'
    REQUIRED_FIELDS = ['email', 'full_name']

    class Meta:
        db_table = 'users'
        ordering = ['-created_at', '-id']

    def save(self, *args, **kwargs):
        self.email = (self.email or '').strip().lower()
        self.username = (self.username or '').strip()
        self.full_name = (self.full_name or '').strip()
        self.is_active = self.account_status == self.AccountStatus.ACTIVE
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.full_name} (@{self.username}) [{self.role}]'


class SystemMeta(models.Model):
    meta_key = models.CharField(max_length=100, primary_key=True)
    meta_value = models.TextField()
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'system_meta'


class RevokedAccessToken(models.Model):
    jti = models.CharField(max_length=128, unique=True, db_index=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='revoked_access_tokens')
    expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'revoked_access_tokens'


class PasswordResetToken(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='password_reset_tokens')
    token_hash = models.CharField(max_length=128, unique=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'password_reset_tokens'
