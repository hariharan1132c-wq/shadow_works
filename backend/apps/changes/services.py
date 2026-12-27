from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.activity.services import log_activity
from apps.notifications.services import create_notification, notify_all_admins
from .models import ChangeVerificationHistory, PersonalChange


def create_personal_change(*, user, validated_data: dict) -> PersonalChange:
    with transaction.atomic():
        change = PersonalChange.objects.create(
            user=user,
            title=validated_data['title'].strip(),
            description=validated_data.get('description', '').strip(),
            started_at=validated_data['startedAt'],
            notes=validated_data.get('notes', '').strip(),
            status=PersonalChange.Status.IN_PROGRESS,
        )
        log_activity(
            user,
            'CHANGE_CREATED',
            f'{user.full_name} added personal improvement goal "{change.title}".',
        )
    return change


def create_multiple_personal_changes(*, user, habits_data: list[dict]) -> list[PersonalChange]:
    created_changes = []
    with transaction.atomic():
        for item in habits_data:
            change = PersonalChange.objects.create(
                user=user,
                title=item['title'].strip(),
                description=item.get('description', '').strip(),
                started_at=item['startedAt'],
                notes=item.get('notes', '').strip(),
                status=PersonalChange.Status.IN_PROGRESS,
            )
            log_activity(
                user,
                'CHANGE_CREATED',
                f'{user.full_name} added personal improvement goal "{change.title}".',
            )
            created_changes.append(change)
    return created_changes


def update_personal_change(*, change: PersonalChange, validated_data: dict) -> PersonalChange:
    if change.status not in (
        PersonalChange.Status.IN_PROGRESS,
        PersonalChange.Status.NEEDS_IMPROVEMENT,
    ):
        raise ValidationError(f'Cannot edit a change while its status is "{change.status}".')

    change.title = validated_data['title'].strip()
    change.description = validated_data.get('description', '').strip()
    change.started_at = validated_data['startedAt']
    change.notes = validated_data.get('notes', '').strip()
    change.save()
    return change


def submit_change_for_verification(*, user, change: PersonalChange, completion_notes: str = '') -> PersonalChange:
    if change.status == PersonalChange.Status.APPROVED:
        raise ValidationError('This personal change is already approved.')
    if change.status == PersonalChange.Status.SUBMITTED:
        raise ValidationError('This change is already awaiting Admin verification.')

    previous_status = change.status
    now = timezone.now()

    with transaction.atomic():
        change.status = PersonalChange.Status.SUBMITTED
        change.completion_notes = completion_notes.strip()
        change.submitted_at = now
        change.save()

        ChangeVerificationHistory.objects.create(
            change=change,
            admin=None,
            previous_status=previous_status,
            new_status=PersonalChange.Status.SUBMITTED,
            feedback=(
                f'Member note: {completion_notes.strip()}'
                if completion_notes.strip()
                else 'Submitted for Admin verification.'
            ),
        )
        notify_all_admins(
            actor_name=user.full_name,
            title='Change Submitted for Verification',
            message=f'{user.full_name} submitted "{change.title}" for official verification.',
            notification_type='CHANGE_SUBMITTED',
            related_entity_type='change',
            related_entity_id=change.id,
        )
        log_activity(
            user,
            'CHANGE_SUBMITTED',
            f'{user.full_name} submitted "{change.title}" for verification.',
        )
    return change


def approve_personal_change(*, admin_user, change: PersonalChange, feedback: str = '') -> PersonalChange:
    if change.status != PersonalChange.Status.SUBMITTED:
        raise ValidationError(
            'Only changes currently submitted for verification can be approved.'
        )

    previous_status = change.status
    now = timezone.now()
    clean_feedback = feedback.strip()

    with transaction.atomic():
        change.status = PersonalChange.Status.APPROVED
        change.approved_at = change.approved_at or now
        change.save()

        ChangeVerificationHistory.objects.create(
            change=change,
            admin=admin_user,
            previous_status=previous_status,
            new_status=PersonalChange.Status.APPROVED,
            feedback=clean_feedback,
        )
        create_notification(
            recipient=change.user,
            actor_name=admin_user.full_name,
            title='Personal Change Approved',
            message=(
                f'Admin approved your improvement "{change.title}".'
                + (f' Note: {clean_feedback}' if clean_feedback else '')
            ),
            notification_type='CHANGE_APPROVED',
            related_entity_type='change',
            related_entity_id=change.id,
        )
        log_activity(
            admin_user,
            'CHANGE_APPROVED',
            f'Admin approved {change.user.full_name}\'s personal change "{change.title}".',
        )
    return change


def request_change_improvement(*, admin_user, change: PersonalChange, feedback: str) -> PersonalChange:
    if change.status != PersonalChange.Status.SUBMITTED:
        raise ValidationError(
            'Only changes currently submitted for verification can be returned for improvement.'
        )

    previous_status = change.status
    clean_feedback = feedback.strip()

    with transaction.atomic():
        change.status = PersonalChange.Status.NEEDS_IMPROVEMENT
        change.save()

        ChangeVerificationHistory.objects.create(
            change=change,
            admin=admin_user,
            previous_status=previous_status,
            new_status=PersonalChange.Status.NEEDS_IMPROVEMENT,
            feedback=clean_feedback,
        )
        create_notification(
            recipient=change.user,
            actor_name=admin_user.full_name,
            title='More Improvement Requested',
            message=f'Admin requested more improvement on "{change.title}": {clean_feedback}',
            notification_type='CHANGE_NEEDS_IMPROVEMENT',
            related_entity_type='change',
            related_entity_id=change.id,
        )
        log_activity(
            admin_user,
            'CHANGE_RETURNED',
            f'Admin requested further improvement on {change.user.full_name}\'s change "{change.title}".',
        )
    return change
