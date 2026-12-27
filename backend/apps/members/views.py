from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminRole, PasswordUpdatedPermission
from apps.accounts.serializers import UserSerializer
from apps.activity.services import log_activity
from apps.changes.serializers import ChangeSerializer
from apps.tasks.serializers import TaskSerializer
from apps.tasks.services import sync_overdue_tasks
from .serializers import MemberCreateSerializer, MemberUpdateSerializer
from .services import create_member, serialize_member_with_stats, update_member

User = get_user_model()


class MemberListCreateView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission, IsAdminRole]

    def get(self, request):
        sync_overdue_tasks()
        search = (request.query_params.get('search') or '').strip()
        account_status = (request.query_params.get('status') or '').strip().upper()

        qs = User.objects.filter(role=User.Role.USER).annotate(
            total_tasks=Count('assigned_tasks', distinct=True),
            completed_tasks=Count(
                'assigned_tasks',
                filter=Q(assigned_tasks__status='Completed'),
                distinct=True,
            ),
            total_changes=Count('personal_changes', distinct=True),
            approved_changes=Count(
                'personal_changes',
                filter=Q(personal_changes__status='Approved / Completed'),
                distinct=True,
            ),
        )

        if account_status in ('ACTIVE', 'INACTIVE'):
            qs = qs.filter(account_status=account_status)

        if search:
            qs = qs.filter(
                Q(full_name__icontains=search)
                | Q(username__icontains=search)
                | Q(email__icontains=search)
            )

        members = [serialize_member_with_stats(m) for m in qs]
        return Response({'members': members})

    def post(self, request):
        serializer = MemberCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        member = create_member(admin_user=request.user, validated_data=serializer.validated_data)
        return Response(
            {
                'message': 'Member account created successfully.',
                'member': UserSerializer(member).data,
            },
            status=status.HTTP_201_CREATED,
        )


class MemberDetailView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission, IsAdminRole]

    def get(self, request, pk):
        sync_overdue_tasks()
        member = get_object_or_404(User, pk=pk, role=User.Role.USER)
        tasks = member.assigned_tasks.select_related('assigned_user', 'assigned_by').all()
        changes = member.personal_changes.prefetch_related('verification_history__admin').all()
        return Response(
            {
                'member': UserSerializer(member).data,
                'tasks': TaskSerializer(tasks, many=True).data,
                'changes': ChangeSerializer(changes, many=True).data,
            }
        )

    def patch(self, request, pk):
        member = get_object_or_404(User, pk=pk, role=User.Role.USER)
        serializer = MemberUpdateSerializer(
            data=request.data,
            partial=True,
            context={'member': member},
        )
        serializer.is_valid(raise_exception=True)
        updated = update_member(
            admin_user=request.user,
            member=member,
            validated_data=serializer.validated_data,
        )
        return Response(
            {
                'message': 'Member updated successfully.',
                'member': UserSerializer(updated).data,
            }
        )

    def delete(self, request, pk):
        member = get_object_or_404(User, pk=pk, role=User.Role.USER)
        full_name = member.full_name
        username = member.username
        member.delete()
        log_activity(
            request.user,
            'MEMBER_DELETED',
            f'Admin removed member {full_name} (@{username}).',
        )
        return Response({'message': 'Member deleted successfully.'})
