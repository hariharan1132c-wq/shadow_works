from django.contrib.auth import get_user_model

from .models import Notification

User = get_user_model()


def create_notification(
    *,
    recipient,
    title: str,
    message: str,
    notification_type: str,
    actor_name: str = '',
    related_entity_type: str | None = None,
    related_entity_id: int | None = None,
) -> Notification:
    return Notification.objects.create(
        recipient=recipient,
        actor_name=actor_name,
        title=title,
        message=message,
        notification_type=notification_type,
        related_entity_type=related_entity_type,
        related_entity_id=related_entity_id,
    )


def notify_all_admins(
    *,
    title: str,
    message: str,
    notification_type: str,
    actor_name: str = '',
    related_entity_type: str | None = None,
    related_entity_id: int | None = None,
):
    admins = User.objects.filter(role='ADMIN', account_status='ACTIVE')
    notifications = [
        Notification(
            recipient=admin,
            actor_name=actor_name,
            title=title,
            message=message,
            notification_type=notification_type,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id,
        )
        for admin in admins
    ]
    if notifications:
        Notification.objects.bulk_create(notifications)
