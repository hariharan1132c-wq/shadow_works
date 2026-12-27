from django.db import transaction
from django.utils import timezone

from apps.activity.services import log_activity
from apps.notifications.services import create_notification, notify_all_admins
from .models import Task


def sync_overdue_tasks():
    today = timezone.localdate()
    Task.objects.filter(
        status__in=[Task.Status.ASSIGNED, Task.Status.IN_PROGRESS],
        deadline__lt=today,
    ).update(status=Task.Status.OVERDUE, updated_at=timezone.now())


def create_task(*, admin_user, validated_data: dict) -> Task:
    member = validated_data['member']
    today = timezone.localdate()
    initial_status = (
        Task.Status.OVERDUE if validated_data['deadline'] < today else Task.Status.ASSIGNED
    )

    with transaction.atomic():
        task = Task.objects.create(
            title=validated_data['title'].strip(),
            description=validated_data['description'].strip(),
            assigned_user=member,
            assigned_by=admin_user,
            priority=validated_data['priority'],
            category=validated_data['category'].strip(),
            assignment_date=validated_data['assignmentDate'],
            start_date=validated_data['startDate'],
            deadline=validated_data['deadline'],
            status=initial_status,
        )
        log_activity(
            admin_user,
            'TASK_ASSIGNED',
            f'Admin assigned "{task.title}" to {member.full_name}.',
        )
        create_notification(
            recipient=member,
            actor_name=admin_user.full_name,
            title='New Task Assigned',
            message=f'You were assigned "{task.title}" (Due: {task.deadline.isoformat()}).',
            notification_type='TASK_ASSIGNED',
            related_entity_type='task',
            related_entity_id=task.id,
        )
    return task


def admin_update_task(*, admin_user, task: Task, validated_data: dict) -> Task:
    member = validated_data['member']
    today = timezone.localdate()
    next_status = task.status
    if next_status != Task.Status.COMPLETED:
        if validated_data['deadline'] < today:
            next_status = Task.Status.OVERDUE
        elif task.status == Task.Status.OVERDUE:
            next_status = Task.Status.ASSIGNED

    with transaction.atomic():
        task.title = validated_data['title'].strip()
        task.description = validated_data['description'].strip()
        task.assigned_user = member
        task.priority = validated_data['priority']
        task.category = validated_data['category'].strip()
        task.assignment_date = validated_data['assignmentDate']
        task.start_date = validated_data['startDate']
        task.deadline = validated_data['deadline']
        task.status = next_status
        task.save()

        log_activity(
            admin_user,
            'TASK_UPDATED',
            f'Admin updated task "{task.title}" for {member.full_name}.',
        )
    return task


def member_update_task_status(*, member_user, task: Task, validated_data: dict) -> Task:
    requested_status = validated_data['status']
    today = timezone.localdate()
    now = timezone.now()

    previous_status = task.status
    next_status = requested_status
    if requested_status != Task.Status.COMPLETED and task.deadline < today:
        next_status = Task.Status.OVERDUE

    with transaction.atomic():
        task.status = next_status
        if 'progressNotes' in validated_data:
            task.progress_notes = validated_data['progressNotes'].strip()
        if requested_status == Task.Status.COMPLETED:
            task.completed_at = task.completed_at or now
        else:
            task.completed_at = None
        task.save()

        log_activity(
            member_user,
            'TASK_COMPLETED' if requested_status == Task.Status.COMPLETED else 'TASK_PROGRESS_UPDATED',
            (
                f'{member_user.full_name} completed task "{task.title}".'
                if requested_status == Task.Status.COMPLETED
                else f'{member_user.full_name} updated task "{task.title}" to {next_status}.'
            ),
        )

        if requested_status == Task.Status.COMPLETED and previous_status != Task.Status.COMPLETED:
            notify_all_admins(
                actor_name=member_user.full_name,
                title='Task Completed',
                message=f'{member_user.full_name} marked "{task.title}" as Completed.',
                notification_type='TASK_COMPLETED',
                related_entity_type='task',
                related_entity_id=task.id,
            )
    return task
