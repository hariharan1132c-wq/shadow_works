from django.db.models import Case, IntegerField, Q, Value, When
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminRole, IsUserRole, PasswordUpdatedPermission
from .models import PersonalChange
from .serializers import (
    ApproveChangeSerializer,
    BulkChangesWriteSerializer,
    ChangeSerializer,
    ChangeWriteSerializer,
    RequestImprovementSerializer,
    SubmitChangeSerializer,
)
from .services import (
    approve_personal_change,
    create_multiple_personal_changes,
    create_personal_change,
    request_change_improvement,
    submit_change_for_verification,
    update_personal_change,
)


class ChangeListCreateView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission]

    def get(self, request):
        qs = (
            PersonalChange.objects.select_related('user')
            .prefetch_related('verification_history__admin')
            .all()
        )

        if request.user.role == 'USER':
            qs = qs.filter(user=request.user)
        else:
            member_id = request.query_params.get('memberId')
            if member_id:
                qs = qs.filter(user_id=member_id)
            qs = qs.annotate(
                priority_order=Case(
                    When(status=PersonalChange.Status.SUBMITTED, then=Value(1)),
                    When(status=PersonalChange.Status.NEEDS_IMPROVEMENT, then=Value(2)),
                    When(status=PersonalChange.Status.IN_PROGRESS, then=Value(3)),
                    When(status=PersonalChange.Status.APPROVED, then=Value(4)),
                    default=Value(5),
                    output_field=IntegerField(),
                )
            ).order_by('priority_order', '-updated_at')

        change_status = (request.query_params.get('status') or '').strip()
        search = (request.query_params.get('search') or '').strip()
        if change_status and change_status != 'All':
            qs = qs.filter(status=change_status)
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(user__full_name__icontains=search)
            )

        return Response({'changes': ChangeSerializer(qs, many=True).data})

    def post(self, request):
        if request.user.role != 'USER':
            raise PermissionDenied('Only members can create personal improvement changes.')

        if isinstance(request.data, list) or 'habits' in request.data:
            raw_payload = {'habits': request.data} if isinstance(request.data, list) else request.data
            serializer = BulkChangesWriteSerializer(data=raw_payload)
            serializer.is_valid(raise_exception=True)
            created = create_multiple_personal_changes(
                user=request.user,
                habits_data=serializer.validated_data['habits'],
            )
            count = len(created)
            return Response(
                {
                    'message': f'{count} personal {"habit" if count == 1 else "habits"} added.',
                    'changes': ChangeSerializer(created, many=True).data,
                },
                status=status.HTTP_201_CREATED,
            )

        serializer = ChangeWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        change = create_personal_change(
            user=request.user,
            validated_data=serializer.validated_data,
        )
        return Response(
            {
                'message': 'Personal change created.',
                'change': ChangeSerializer(change).data,
            },
            status=status.HTTP_201_CREATED,
        )


class ChangeDetailView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission, IsUserRole]

    def patch(self, request, pk):
        change = get_object_or_404(PersonalChange, pk=pk, user=request.user)
        serializer = ChangeWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = update_personal_change(
            change=change,
            validated_data=serializer.validated_data,
        )
        return Response(
            {
                'message': 'Personal change updated.',
                'change': ChangeSerializer(updated).data,
            }
        )

    def delete(self, request, pk):
        change = get_object_or_404(PersonalChange, pk=pk, user=request.user)
        if change.status == PersonalChange.Status.APPROVED:
            return Response(
                {
                    'message': 'Approved changes and their verification history are permanently preserved and cannot be deleted.'
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        change.delete()
        return Response({'message': 'Personal change removed.'})


class ChangeSubmitView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission, IsUserRole]

    def post(self, request, pk):
        change = get_object_or_404(PersonalChange, pk=pk, user=request.user)
        serializer = SubmitChangeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = submit_change_for_verification(
            user=request.user,
            change=change,
            completion_notes=serializer.validated_data.get('completionNotes', ''),
        )
        return Response(
            {
                'message': 'Submitted for Admin verification.',
                'change': ChangeSerializer(updated).data,
            }
        )


class ChangeApproveView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission, IsAdminRole]

    def post(self, request, pk):
        change = get_object_or_404(
            PersonalChange.objects.select_related('user'), pk=pk
        )
        serializer = ApproveChangeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = approve_personal_change(
            admin_user=request.user,
            change=change,
            feedback=serializer.validated_data.get('feedback', ''),
        )
        return Response(
            {
                'message': 'Change officially approved and marked as completed.',
                'change': ChangeSerializer(updated).data,
            }
        )


class ChangeRequestImprovementView(APIView):
    permission_classes = [IsAuthenticated, PasswordUpdatedPermission, IsAdminRole]

    def post(self, request, pk):
        change = get_object_or_404(
            PersonalChange.objects.select_related('user'), pk=pk
        )
        serializer = RequestImprovementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = request_change_improvement(
            admin_user=request.user,
            change=change,
            feedback=serializer.validated_data['feedback'],
        )
        return Response(
            {
                'message': 'Feedback sent to member for further improvement.',
                'change': ChangeSerializer(updated).data,
            }
        )
