from .models import ActivityLog


def log_activity(user, activity_type: str, description: str) -> ActivityLog:
    """Persist a structured activity audit event."""
    return ActivityLog.objects.create(
        user=user,
        activity_type=activity_type,
        description=description,
    )
