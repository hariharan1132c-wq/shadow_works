from datetime import date, timedelta
from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.activity.models import ActivityLog
from apps.changes.models import PersonalChange
from apps.notifications.models import Notification
from apps.notifications.serializers import NotificationSerializer
from apps.tasks.models import Task
from apps.tasks.services import sync_overdue_tasks

User = get_user_model()
DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']


def get_week_date_window(week_start_param: str | None = None):
    anchor = timezone.localdate()
    if week_start_param:
        try:
            anchor = date.fromisoformat(week_start_param.strip())
        except ValueError:
            pass

    monday = anchor - timedelta(days=anchor.weekday())
    days = [
        {
            'date': (monday + timedelta(days=i)).isoformat(),
            'day': DAY_NAMES[i],
            'date_obj': monday + timedelta(days=i),
        }
        for i in range(7)
    ]
    return days[0]['date_obj'], days[6]['date_obj'], days


def get_admin_dashboard_data(week_start_param: str | None = None) -> dict:
    sync_overdue_tasks()

    total_members = User.objects.filter(role=User.Role.USER).count()
    active_members_count = User.objects.filter(
        role=User.Role.USER, account_status=User.AccountStatus.ACTIVE
    ).count()

    total_assigned_tasks = Task.objects.count()
    completed_tasks = Task.objects.filter(status=Task.Status.COMPLETED).count()
    pending_tasks = Task.objects.filter(
        status__in=[Task.Status.ASSIGNED, Task.Status.IN_PROGRESS, Task.Status.OVERDUE]
    ).count()
    overdue_tasks = Task.objects.filter(status=Task.Status.OVERDUE).count()
    pending_verifications = PersonalChange.objects.filter(
        status=PersonalChange.Status.SUBMITTED
    ).count()

    start_date, end_date, days = get_week_date_window(week_start_param)

    logs_in_range = list(
        ActivityLog.objects.filter(created_at__date__range=(start_date, end_date))
        .select_related('user')
        .values('user_id', 'user__role', 'created_at')
    )

    completed_in_range = list(
        Task.objects.filter(
            status=Task.Status.COMPLETED,
            completed_at__isnull=False,
            completed_at__date__range=(start_date, end_date),
        ).values_list('completed_at', flat=True)
    )

    completed_by_date = {}
    for dt in completed_in_range:
        key = timezone.localtime(dt).date().isoformat()
        completed_by_date[key] = completed_by_date.get(key, 0) + 1

    weekly_activity = []
    for entry in days:
        iso_date = entry['date']
        day_logs = [
            l for l in logs_in_range if timezone.localtime(l['created_at']).date().isoformat() == iso_date
        ]
        unique_active_members = {l['user_id'] for l in day_logs if l['user__role'] == User.Role.USER}
        weekly_activity.append(
            {
                'date': iso_date,
                'day': entry['day'],
                'activeMembers': len(unique_active_members),
                'totalEvents': len(day_logs),
                'completedTasks': completed_by_date.get(iso_date, 0),
            }
        )

    pending_not_overdue = Task.objects.filter(
        status__in=[Task.Status.ASSIGNED, Task.Status.IN_PROGRESS]
    ).count()
    task_overview = [
        {'name': 'Assigned', 'count': total_assigned_tasks},
        {'name': 'Completed', 'count': completed_tasks},
        {'name': 'Pending', 'count': pending_not_overdue},
        {'name': 'Overdue', 'count': overdue_tasks},
    ]

    recent_logs = ActivityLog.objects.select_related('user').all()[:12]
    recent_activity = [
        {
            'id': log.id,
            'activity_type': log.activity_type,
            'description': log.description,
            'created_at': log.created_at.isoformat(),
            'actor_name': log.user.full_name,
            'actor_role': log.user.role,
        }
        for log in recent_logs
    ]

    return {
        'stats': {
            'totalMembers': total_members,
            'activeMembersCount': active_members_count,
            'totalAssignedTasks': total_assigned_tasks,
            'completedTasks': completed_tasks,
            'pendingTasks': pending_tasks,
            'overdueTasks': overdue_tasks,
            'pendingVerifications': pending_verifications,
        },
        'weekRange': {'startDate': start_date.isoformat(), 'endDate': end_date.isoformat()},
        'weeklyActivity': weekly_activity,
        'taskOverview': task_overview,
        'recentActivity': recent_activity,
    }


def get_user_dashboard_data(user, week_start_param: str | None = None) -> dict:
    sync_overdue_tasks()

    total_changes = PersonalChange.objects.filter(user=user).count()
    approved_changes = PersonalChange.objects.filter(
        user=user, status=PersonalChange.Status.APPROVED
    ).count()
    pending_changes = (
        PersonalChange.objects.filter(user=user)
        .exclude(status=PersonalChange.Status.APPROVED)
        .count()
    )
    total_assigned_tasks = Task.objects.filter(assigned_user=user).count()
    completed_tasks = Task.objects.filter(
        assigned_user=user, status=Task.Status.COMPLETED
    ).count()
    overdue_tasks = Task.objects.filter(
        assigned_user=user, status=Task.Status.OVERDUE
    ).count()

    start_date, end_date, days = get_week_date_window(week_start_param)

    user_logs = list(
        ActivityLog.objects.filter(
            user=user, created_at__date__range=(start_date, end_date)
        ).values('created_at', 'activity_type')
    )
    completed_rows = list(
        Task.objects.filter(
            assigned_user=user,
            status=Task.Status.COMPLETED,
            completed_at__isnull=False,
            completed_at__date__range=(start_date, end_date),
        ).values_list('completed_at', flat=True)
    )
    submitted_rows = list(
        PersonalChange.objects.filter(
            user=user,
            submitted_at__isnull=False,
            submitted_at__date__range=(start_date, end_date),
        ).values_list('submitted_at', flat=True)
    )

    completed_by_date = {}
    for dt in completed_rows:
        key = timezone.localtime(dt).date().isoformat()
        completed_by_date[key] = completed_by_date.get(key, 0) + 1

    submitted_by_date = {}
    for dt in submitted_rows:
        key = timezone.localtime(dt).date().isoformat()
        submitted_by_date[key] = submitted_by_date.get(key, 0) + 1

    weekly_activity = []
    for entry in days:
        iso_date = entry['date']
        day_logs = [
            l for l in user_logs if timezone.localtime(l['created_at']).date().isoformat() == iso_date
        ]
        task_updates = sum(1 for l in day_logs if l['activity_type'].startswith('TASK_'))
        done_count = completed_by_date.get(iso_date, 0)
        change_subs = submitted_by_date.get(iso_date, 0)
        weekly_activity.append(
            {
                'date': iso_date,
                'day': entry['day'],
                'taskActivity': task_updates,
                'completedTasks': done_count,
                'changeSubmissions': change_subs,
                'weeklyProgress': task_updates + (done_count * 2) + (change_subs * 2),
            }
        )

    recent_tasks = list(
        Task.objects.filter(assigned_user=user)
        .order_by('-updated_at')[:5]
        .values('id', 'title', 'status', 'priority', 'deadline', 'created_at', 'completed_at')
    )
    recent_changes = list(
        PersonalChange.objects.filter(user=user)
        .order_by('-updated_at')[:5]
        .values('id', 'title', 'status', 'submitted_at', 'approved_at', 'updated_at')
    )
    recent_notifications = NotificationSerializer(
        Notification.objects.filter(recipient=user)[:5], many=True
    ).data

    return {
        'stats': {
            'totalChanges': total_changes,
            'approvedChanges': approved_changes,
            'pendingChanges': pending_changes,
            'totalAssignedTasks': total_assigned_tasks,
            'completedTasks': completed_tasks,
            'overdueTasks': overdue_tasks,
        },
        'weekRange': {'startDate': start_date.isoformat(), 'endDate': end_date.isoformat()},
        'weeklyActivity': weekly_activity,
        'recentActivity': {
            'tasks': recent_tasks,
            'changes': recent_changes,
            'notifications': recent_notifications,
        },
    }
