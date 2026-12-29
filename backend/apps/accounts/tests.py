from datetime import timedelta
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from apps.accounts.services import ensure_initial_admin
from apps.changes.models import ChangeVerificationHistory, PersonalChange
from apps.notifications.models import Notification
from apps.tasks.models import Task

User = get_user_model()


@override_settings(
    INITIAL_ADMIN_NAME='Temp Admin',
    INITIAL_ADMIN_USERNAME='tempadmin',
    INITIAL_ADMIN_EMAIL='tempadmin@shadowworks.local',
    INITIAL_ADMIN_PASSWORD='TempAdmin#2026!',
)
class ShadowWorksAPITests(APITestCase):
    def setUp(self):
        self.client = APIClient()

    def _auth_header(self, token: str):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def _clear_auth(self):
        self.client.credentials()

    def test_full_shadow_works_workflow(self):
        # 1. No public registration route exists
        reg_res = self.client.post(
            '/api/v1/auth/register/',
            {'username': 'publicuser', 'password': 'Password#123'},
            format='json',
        )
        self.assertEqual(reg_res.status_code, status.HTTP_404_NOT_FOUND)

        # 2. Initial temporary Admin created ONLY ONCE
        self.assertTrue(ensure_initial_admin())
        self.assertFalse(ensure_initial_admin())
        call_command('init_admin')
        self.assertEqual(User.objects.filter(role=User.Role.ADMIN).count(), 1)

        # Login with temporary admin credentials
        login_res = self.client.post(
            '/api/v1/auth/login/',
            {'identifier': 'tempadmin', 'password': 'TempAdmin#2026!'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertTrue(login_res.data['mustChangePassword'])
        temp_access = login_res.data['accessToken']

        # Blocked from dashboard until temp password is changed
        self._auth_header(temp_access)
        blocked_res = self.client.get('/api/v1/dashboard/admin/')
        self.assertEqual(blocked_res.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(blocked_res.data['code'], 'MUST_CHANGE_PASSWORD')

        # Update credentials on first login
        change_res = self.client.post(
            '/api/v1/auth/change-password/',
            {
                'currentPassword': 'TempAdmin#2026!',
                'newPassword': 'AdminStrong#2026!',
                'confirmPassword': 'AdminStrong#2026!',
                'fullName': 'Master Admin',
                'username': 'masteradmin',
                'email': 'master@shadowworks.local',
            },
            format='json',
        )
        self.assertEqual(change_res.status_code, status.HTTP_200_OK)
        self.assertFalse(change_res.data['user']['mustChangePassword'])
        self.assertEqual(change_res.data['user']['username'], 'masteradmin')

        # Old temporary credentials no longer work
        self._clear_auth()
        old_login = self.client.post(
            '/api/v1/auth/login/',
            {'identifier': 'tempadmin', 'password': 'TempAdmin#2026!'},
            format='json',
        )
        self.assertEqual(old_login.status_code, status.HTTP_400_BAD_REQUEST)

        # New credentials work via email
        admin_login = self.client.post(
            '/api/v1/auth/login/',
            {'identifier': 'master@shadowworks.local', 'password': 'AdminStrong#2026!'},
            format='json',
        )
        self.assertEqual(admin_login.status_code, status.HTTP_200_OK)
        admin_access = admin_login.data['accessToken']
        admin_refresh = admin_login.data['refreshToken']

        # 3. Admin creates two members (one without optional lifeGoal)
        self._auth_header(admin_access)
        m1_res = self.client.post(
            '/api/v1/members/',
            {
                'fullName': 'Aarav Sharma',
                'username': 'aarav',
                'email': 'aarav@shadowworks.local',
                'temporaryPassword': 'TempMember#2026!',
                'lifeGoal': '',
            },
            format='json',
        )
        self.assertEqual(m1_res.status_code, status.HTTP_201_CREATED)
        member1_id = m1_res.data['member']['id']

        # Duplicate username/email rejected
        dup_res = self.client.post(
            '/api/v1/members/',
            {
                'fullName': 'Duplicate User',
                'username': 'AARAV',
                'email': 'dup@shadowworks.local',
                'temporaryPassword': 'TempMember#2026!',
            },
            format='json',
        )
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

        m2_res = self.client.post(
            '/api/v1/members/',
            {
                'fullName': 'Priya Menon',
                'username': 'priya',
                'email': 'priya@shadowworks.local',
                'temporaryPassword': 'TempMember2#2026!',
            },
            format='json',
        )
        self.assertEqual(m2_res.status_code, status.HTTP_201_CREATED)

        # Member 1 logs in and completes mandatory first-login password change
        self._clear_auth()
        m1_login = self.client.post(
            '/api/v1/auth/login/',
            {'identifier': 'aarav', 'password': 'TempMember#2026!'},
            format='json',
        )
        self.assertEqual(m1_login.status_code, status.HTTP_200_OK)
        self.assertTrue(m1_login.data['mustChangePassword'])
        m1_access = m1_login.data['accessToken']

        self._auth_header(m1_access)
        self.assertEqual(
            self.client.post(
                '/api/v1/auth/change-password/',
                {
                    'currentPassword': 'TempMember#2026!',
                    'newPassword': 'AaravStrong#2026!',
                    'confirmPassword': 'AaravStrong#2026!',
                },
                format='json',
            ).status_code,
            status.HTTP_200_OK,
        )

        # Member 2 logs in and completes first-login password change
        self._clear_auth()
        m2_login = self.client.post(
            '/api/v1/auth/login/',
            {'identifier': 'priya@shadowworks.local', 'password': 'TempMember2#2026!'},
            format='json',
        )
        m2_access = m2_login.data['accessToken']
        self._auth_header(m2_access)
        self.client.post(
            '/api/v1/auth/change-password/',
            {
                'currentPassword': 'TempMember2#2026!',
                'newPassword': 'PriyaStrong#2026!',
                'confirmPassword': 'PriyaStrong#2026!',
            },
            format='json',
        )

        # Role enforcement: Member cannot access Admin endpoints
        self.assertEqual(self.client.get('/api/v1/members/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            self.client.get('/api/v1/dashboard/admin/').status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post('/api/v1/tasks/', {}, format='json').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # 4. Admin assigns tasks (one current, one past deadline to test Overdue tracking)
        today = timezone.localdate()
        yesterday = today - timedelta(days=1)
        self._auth_header(admin_access)
        t1_res = self.client.post(
            '/api/v1/tasks/',
            {
                'title': 'Zero Phone Morning Sprint',
                'description': 'Complete 3 hours of deep work without phone interruptions.',
                'assignedUserId': member1_id,
                'priority': 'High',
                'category': 'Work Productivity',
                'assignmentDate': today.isoformat(),
                'startDate': today.isoformat(),
                'deadline': today.isoformat(),
            },
            format='json',
        )
        self.assertEqual(t1_res.status_code, status.HTTP_201_CREATED)
        task_id = t1_res.data['task']['id']

        t2_res = self.client.post(
            '/api/v1/tasks/',
            {
                'title': 'Overdue Check Task',
                'description': 'Past deadline discipline review.',
                'assignedUserId': member1_id,
                'priority': 'Low',
                'category': 'Time Management',
                'assignmentDate': yesterday.isoformat(),
                'startDate': yesterday.isoformat(),
                'deadline': yesterday.isoformat(),
            },
            format='json',
        )
        self.assertEqual(t2_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(t2_res.data['task']['status'], Task.Status.OVERDUE)

        # Member 2 cannot see Member 1's tasks
        self._auth_header(m2_access)
        m2_tasks = self.client.get('/api/v1/tasks/')
        self.assertEqual(len(m2_tasks.data['tasks']), 0)
        self.assertEqual(
            self.client.patch(
                f'/api/v1/tasks/{task_id}/',
                {'status': 'Completed'},
                format='json',
            ).status_code,
            status.HTTP_404_NOT_FOUND,
        )

        # Member 1 updates task progress to Completed
        self._auth_header(m1_access)
        comp_res = self.client.patch(
            f'/api/v1/tasks/{task_id}/',
            {'status': 'Completed', 'progressNotes': 'Finished without checking phone.'},
            format='json',
        )
        self.assertEqual(comp_res.status_code, status.HTTP_200_OK)
        self.assertEqual(comp_res.data['task']['status'], 'Completed')

        # 5. Personal Changes & Admin Verification Workflow
        ch_res = self.client.post(
            '/api/v1/changes/',
            {
                'title': 'Stop unnecessary mobile usage during working hours',
                'description': 'Keep phone in bag during core work hours.',
                'startedAt': today.isoformat(),
                'notes': 'Using desktop timer instead.',
            },
            format='json',
        )
        self.assertEqual(ch_res.status_code, status.HTTP_201_CREATED)
        change_id = ch_res.data['change']['id']

        # Bulk manual list creation of multiple habits at once without description/notes
        bulk_res = self.client.post(
            '/api/v1/changes/',
            {
                'habits': [
                    {
                        'title': 'Wake up at 6 AM',
                        'startedAt': today.isoformat(),
                    },
                    {
                        'title': 'Zero procrastination on daily standup tasks',
                        'startedAt': today.isoformat(),
                    },
                    {
                        'title': 'No unnecessary phone checks during work',
                        'startedAt': today.isoformat(),
                    },
                ]
            },
            format='json',
        )
        self.assertEqual(bulk_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(bulk_res.data['changes']), 3)
        for item in bulk_res.data['changes']:
            self.client.delete(f"/api/v1/changes/{item['id']}/")

        # Submit for verification
        sub_res = self.client.post(
            f'/api/v1/changes/{change_id}/submit/',
            {'completionNotes': 'Zero personal phone usage for two weeks.'},
            format='json',
        )
        self.assertEqual(sub_res.status_code, status.HTTP_200_OK)
        self.assertEqual(sub_res.data['change']['status'], PersonalChange.Status.SUBMITTED)

        # Member cannot approve their own change
        self.assertEqual(
            self.client.post(f'/api/v1/changes/{change_id}/approve/', {}, format='json').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Member 2 cannot see Member 1's change
        self._auth_header(m2_access)
        self.assertEqual(len(self.client.get('/api/v1/changes/').data['changes']), 0)

        # Admin requests more improvement
        self._auth_header(admin_access)
        req_imp = self.client.post(
            f'/api/v1/changes/{change_id}/request-improvement/',
            {'feedback': 'Track afternoon hours consistently for 5 more days.'},
            format='json',
        )
        self.assertEqual(req_imp.status_code, status.HTTP_200_OK)
        self.assertEqual(
            req_imp.data['change']['status'], PersonalChange.Status.NEEDS_IMPROVEMENT
        )

        # Member 1 resubmits
        self._auth_header(m1_access)
        self.assertEqual(
            self.client.post(
                f'/api/v1/changes/{change_id}/submit/',
                {'completionNotes': 'Afternoon tracking verified clean.'},
                format='json',
            ).status_code,
            status.HTTP_200_OK,
        )

        # Admin approves change
        self._auth_header(admin_access)
        app_res = self.client.post(
            f'/api/v1/changes/{change_id}/approve/',
            {'feedback': 'Great consistency and discipline.'},
            format='json',
        )
        self.assertEqual(app_res.status_code, status.HTTP_200_OK)
        self.assertEqual(app_res.data['change']['status'], PersonalChange.Status.APPROVED)
        self.assertEqual(ChangeVerificationHistory.objects.filter(change_id=change_id).count(), 4)

        # Member cannot delete approved change
        self._auth_header(m1_access)
        del_approved = self.client.delete(f'/api/v1/changes/{change_id}/')
        self.assertEqual(del_approved.status_code, status.HTTP_403_FORBIDDEN)

        # 6. Dashboards & Notifications
        user_dash = self.client.get('/api/v1/dashboard/user/')
        self.assertEqual(user_dash.status_code, status.HTTP_200_OK)
        self.assertEqual(user_dash.data['stats']['totalChanges'], 1)
        self.assertEqual(user_dash.data['stats']['approvedChanges'], 1)
        self.assertEqual(user_dash.data['stats']['totalAssignedTasks'], 2)

        self._auth_header(admin_access)
        admin_dash = self.client.get('/api/v1/dashboard/admin/')
        self.assertEqual(admin_dash.status_code, status.HTTP_200_OK)
        self.assertEqual(admin_dash.data['stats']['totalMembers'], 2)
        self.assertEqual(admin_dash.data['stats']['totalAssignedTasks'], 2)
        self.assertEqual(admin_dash.data['stats']['completedTasks'], 1)
        self.assertEqual(admin_dash.data['stats']['overdueTasks'], 1)

        notif_res = self.client.get('/api/v1/notifications/')
        self.assertEqual(notif_res.status_code, status.HTTP_200_OK)
        self.assertGreater(notif_res.data['unreadCount'], 0)
        first_notif_id = notif_res.data['notifications'][0]['id']
        self.assertEqual(
            self.client.patch(f'/api/v1/notifications/{first_notif_id}/read/').status_code,
            status.HTTP_200_OK,
        )
        self.assertTrue(Notification.objects.get(pk=first_notif_id).is_read)

        # 7. Secure Logout invalidates both access JTI and refresh token
        logout_res = self.client.post(
            '/api/v1/auth/logout/',
            {'refresh': admin_refresh},
            format='json',
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.client.get('/api/v1/dashboard/admin/').status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self._clear_auth()
        self.assertEqual(
            self.client.post(
                '/api/v1/auth/refresh/',
                {'refresh': admin_refresh},
                format='json',
            ).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_health_and_spa_routes(self):
        health_res = self.client.get('/api/v1/health/')
        self.assertEqual(health_res.status_code, status.HTTP_200_OK)
        self.assertEqual(health_res.data['status'], 'ok')

        root_res = self.client.get('/')
        self.assertEqual(root_res.status_code, status.HTTP_200_OK)
        spa_res = self.client.get('/admin/overview')
        self.assertEqual(spa_res.status_code, status.HTTP_200_OK)
