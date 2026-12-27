from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework import serializers

from .validators import validate_strong_password, validate_username_format

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    fullName = serializers.CharField(source='full_name', read_only=True)
    accountStatus = serializers.CharField(source='account_status', read_only=True)
    mustChangePassword = serializers.BooleanField(source='must_change_password', read_only=True)
    lifeGoal = serializers.CharField(source='life_goal', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'fullName',
            'username',
            'email',
            'role',
            'accountStatus',
            'mustChangePassword',
            'lifeGoal',
            'createdAt',
            'updatedAt',
        ]


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField(trim_whitespace=True)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        identifier = attrs['identifier'].strip()
        password = attrs['password']

        user = User.objects.filter(
            Q(username__iexact=identifier) | Q(email__iexact=identifier)
        ).first()

        if not user or not user.check_password(password):
            raise serializers.ValidationError('Invalid username/email or password.')

        if user.account_status != User.AccountStatus.ACTIVE:
            raise serializers.ValidationError(
                'Your account has been deactivated. Please contact the Administrator.'
            )

        attrs['user'] = user
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    currentPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    newPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    confirmPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    fullName = serializers.CharField(required=False, allow_blank=False, max_length=150)
    username = serializers.CharField(required=False, allow_blank=False, max_length=80)
    email = serializers.EmailField(required=False, allow_blank=False)

    def validate(self, attrs):
        user = self.context['request'].user
        if not user.check_password(attrs['currentPassword']):
            raise serializers.ValidationError({'currentPassword': 'Current password is incorrect.'})

        if attrs['newPassword'] != attrs['confirmPassword']:
            raise serializers.ValidationError(
                {'confirmPassword': 'New password and confirmation do not match.'}
            )

        validate_strong_password(attrs['newPassword'])

        if user.check_password(attrs['newPassword']):
            raise serializers.ValidationError(
                {'newPassword': 'New password must differ from your current password.'}
            )

        if 'username' in attrs:
            clean_username = validate_username_format(attrs['username'])
            if User.objects.filter(username__iexact=clean_username).exclude(pk=user.pk).exists():
                raise serializers.ValidationError({'username': 'Username is already in use.'})
            attrs['username'] = clean_username

        if 'email' in attrs:
            clean_email = attrs['email'].strip().lower()
            if User.objects.filter(email__iexact=clean_email).exclude(pk=user.pk).exists():
                raise serializers.ValidationError({'email': 'Email ID is already in use.'})
            attrs['email'] = clean_email

        return attrs


class ProfileUpdateSerializer(serializers.Serializer):
    fullName = serializers.CharField(max_length=150)
    username = serializers.CharField(max_length=80)
    email = serializers.EmailField()
    lifeGoal = serializers.CharField(required=False, allow_blank=True, max_length=1000)

    def validate_username(self, value):
        clean = validate_username_format(value)
        user = self.context['request'].user
        if User.objects.filter(username__iexact=clean).exclude(pk=user.pk).exists():
            raise serializers.ValidationError('Username is already taken.')
        return clean

    def validate_email(self, value):
        clean = value.strip().lower()
        user = self.context['request'].user
        if User.objects.filter(email__iexact=clean).exclude(pk=user.pk).exists():
            raise serializers.ValidationError('Email ID is already taken.')
        return clean


class ForgotPasswordSerializer(serializers.Serializer):
    identifier = serializers.CharField(trim_whitespace=True)


class ResetPasswordSerializer(serializers.Serializer):
    token = serializers.CharField(trim_whitespace=True)
    newPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    confirmPassword = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        if attrs['newPassword'] != attrs['confirmPassword']:
            raise serializers.ValidationError(
                {'confirmPassword': 'New password and confirmation do not match.'}
            )
        validate_strong_password(attrs['newPassword'])
        return attrs
