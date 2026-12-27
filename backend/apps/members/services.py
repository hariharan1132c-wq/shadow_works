from django.contrib.auth import get_user_model
from django.db import transaction

from apps.accounts.serializers import UserSerializer
from apps.accounts.services import blacklist_all_refresh_tokens
from apps.activity.services import log_activity
from apps.notifications.services import notify_all_admins

User = get_user_model()


def create_member(*, admin_user, validated_data: dict) -> User:
    with transaction.atomic():
        member = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            full_name=validated_data['fullName'],
            password=validated_data['temporaryPassword'],
            role=User.Role.USER,
            account_status=User.AccountStatus.ACTIVE,
            must_change_password=True,
            life_goal=validated_data.get('lifeGoal', '').strip(),
        )
        log_activity(
            admin_user,
            'MEMBER_CREATED',
            f'Admin created member account for {member.full_name} (@{member.username}).',
        )
        notify_all_admins(
            actor_name=member.full_name,
            title='New Member Created',
            message=f'{member.full_name} (@{member.username}) was added to Shadow Works.',
            notification_type='MEMBER_CREATED',
            related_entity_type='user',
            related_entity_id=member.id,
        )
    return member


def update_member(*, admin_user, member: User, validated_data: dict) -> User:
    with transaction.atomic():
        if 'fullName' in validated_data:
            member.full_name = validated_data['fullName']
        if 'username' in validated_data:
            member.username = validated_data['username']
        if 'email' in validated_data:
            member.email = validated_data['email']
        if 'accountStatus' in validated_data:
            member.account_status = validated_data['accountStatus']
        if 'lifeGoal' in validated_data:
            member.life_goal = validated_data['lifeGoal']
        member.save()

        if member.account_status == User.AccountStatus.INACTIVE:
            blacklist_all_refresh_tokens(member)

        log_activity(
            admin_user,
            'MEMBER_UPDATED',
            f"Admin updated {member.full_name}'s account ({member.account_status}).",
        )
    return member


def serialize_member_with_stats(member: User) -> dict:
    data = UserSerializer(member).data
    data['stats'] = {
        'totalTasks': getattr(member, 'total_tasks', 0),
        'completedTasks': getattr(member, 'completed_tasks', 0),
        'totalChanges': getattr(member, 'total_changes', 0),
        'approvedChanges': getattr(member, 'approved_changes', 0),
    }
    return data
