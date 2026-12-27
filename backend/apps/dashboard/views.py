from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminRole, IsUserRole, PasswordUpdatedPermission
from .services import get_admin_dashboard_data, get_user_dashboard_data


class AdminDashboardView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission, IsAdminRole]

    def get(self, request):
        week_start = request.query_params.get('weekStart')
        return Response(get_admin_dashboard_data(week_start))


class UserDashboardView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission, IsUserRole]

    def get(self, request):
        week_start = request.query_params.get('weekStart')
        return Response(get_user_dashboard_data(request.user, week_start))
