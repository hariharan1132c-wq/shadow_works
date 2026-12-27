from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import PasswordUpdatedPermission
from apps.activity.services import log_activity
from .models import Task
from .serializers import AdminTaskWriteSerializer, MemberTaskStatusSerializer, TaskSerializer
from .services import admin_update_task, create_task, member_update_task_status, sync_overdue_tasks


class TaskListCreateView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission]

    def get(self, request):
        sync_overdue_tasks()
        qs = Task.objects.select_related('assigned_user', 'assigned_by').all()

        if request.user.role == 'USER':
            qs = qs.filter(assigned_user=request.user)
        else:
            member_id = request.query_params.get('memberId')
            priority = (request.query_params.get('priority') or '').strip()
            if member_id:
                qs = qs.filter(assigned_user_id=member_id)
            if priority and priority != 'All':
                qs = qs.filter(priority=priority)

        task_status = (request.query_params.get('status') or '').strip()
        search = (request.query_params.get('search') or '').strip()

        if task_status and task_status != 'All':
            qs = qs.filter(status=task_status)
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(category__icontains=search)
                | Q(assigned_user__full_name__icontains=search)
            )

        return Response({'tasks': TaskSerializer(qs, many=True).data})

    def post(self, request):
        if request.user.role != 'ADMIN':
            raise PermissionDenied('Only Administrators can create and assign tasks.')

        serializer = AdminTaskWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        task = create_task(admin_user=request.user, validated_data=serializer.validated_data)
        return Response(
            {
                'message': 'Task assigned successfully.',
                'task': TaskSerializer(task).data,
            },
            status=status.HTTP_201_CREATED,
        )


class TaskDetailView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission]

    def patch(self, request, pk):
        if request.user.role == 'ADMIN':
            task = get_object_or_404(Task, pk=pk)
            serializer = AdminTaskWriteSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            updated = admin_update_task(
                admin_user=request.user,
                task=task,
                validated_data=serializer.validated_data,
            )
            return Response(
                {
                    'message': 'Task updated successfully.',
                    'task': TaskSerializer(updated).data,
                }
            )

        # Member can only update status and progressNotes on their OWN task
        task = get_object_or_404(Task, pk=pk, assigned_user=request.user)
        serializer = MemberTaskStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = member_update_task_status(
            member_user=request.user,
            task=task,
            validated_data=serializer.validated_data,
        )
        return Response(
            {
                'message': 'Task progress updated.',
                'task': TaskSerializer(updated).data,
            }
        )

    def delete(self, request, pk):
        if request.user.role != 'ADMIN':
            raise PermissionDenied('Only Administrators can delete assigned tasks.')

        task = get_object_or_404(Task, pk=pk)
        title = task.title
        task.delete()
        log_activity(request.user, 'TASK_DELETED', f'Admin deleted task "{title}".')
        return Response({'message': 'Task deleted successfully.'})
