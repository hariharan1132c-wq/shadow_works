from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.accounts.validators import validate_strong_password, validate_username_format

User = get_user_model()


class MemberCreateSerializer(serializers.Serializer):
    fullName = serializers.CharField(max_length=150)
    username = serializers.CharField(max_length=80)
    email = serializers.EmailField()
    temporaryPassword = serializers.CharField(write_only=True, trim_whitespace=False)
    lifeGoal = serializers.CharField(required=False, allow_blank=True, default='', max_length=1000)

    def validate_username(self, value):
        clean = validate_username_format(value)
        if User.objects.filter(username__iexact=clean).exists():
            raise serializers.ValidationError('A user with that Username already exists.')
        return clean

    def validate_email(self, value):
        clean = value.strip().lower()
        if User.objects.filter(email__iexact=clean).exists():
            raise serializers.ValidationError('A user with that Email ID already exists.')
        return clean

    def validate_temporaryPassword(self, value):
        validate_strong_password(value)
        return value


class MemberUpdateSerializer(serializers.Serializer):
    fullName = serializers.CharField(required=False, max_length=150)
    username = serializers.CharField(required=False, max_length=80)
    email = serializers.EmailField(required=False)
    accountStatus = serializers.ChoiceField(choices=['ACTIVE', 'INACTIVE'], required=False)
    lifeGoal = serializers.CharField(required=False, allow_blank=True, max_length=1000)

    def validate_username(self, value):
        clean = validate_username_format(value)
        member = self.context['member']
        if User.objects.filter(username__iexact=clean).exclude(pk=member.pk).exists():
            raise serializers.ValidationError('Username is already in use.')
        return clean

    def validate_email(self, value):
        clean = value.strip().lower()
        member = self.context['member']
        if User.objects.filter(email__iexact=clean).exclude(pk=member.pk).exists():
            raise serializers.ValidationError('Email ID is already in use.')
        return clean
