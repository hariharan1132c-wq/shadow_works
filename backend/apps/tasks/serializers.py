from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Task

User = get_user_model()


class TaskSerializer(serializers.ModelSerializer):
    assigned_user_id = serializers.IntegerField(read_only=True)
    member_name = serializers.CharField(source='assigned_user.full_name', read_only=True)
    member_username = serializers.CharField(source='assigned_user.username', read_only=True)
    member_email = serializers.CharField(source='assigned_user.email', read_only=True)
    assigned_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            'id',
            'title',
            'description',
            'assigned_user_id',
            'assigned_by',
            'assigned_by_name',
            'member_name',
            'member_username',
            'member_email',
            'priority',
            'category',
            'assignment_date',
            'start_date',
            'deadline',
            'status',
            'progress_notes',
            'completed_at',
            'created_at',
            'updated_at',
        ]

    def get_assigned_by_name(self, obj):
        return obj.assigned_by.full_name if obj.assigned_by else None


class AdminTaskWriteSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    description = serializers.CharField(max_length=2500)
    assignedUserId = serializers.IntegerField()
    priority = serializers.ChoiceField(choices=Task.Priority.choices)
    category = serializers.CharField(max_length=100)
    assignmentDate = serializers.DateField()
    startDate = serializers.DateField()
    deadline = serializers.DateField()

    def validate_assignedUserId(self, value):
        member = User.objects.filter(pk=value, role=User.Role.USER).first()
        if not member:
            raise serializers.ValidationError('Selected member was not found.')
        self._member = member
        return value

    def validate(self, attrs):
        if attrs['deadline'] < attrs['startDate']:
            raise serializers.ValidationError(
                {'deadline': 'Deadline cannot be earlier than the start date.'}
            )
        attrs['member'] = getattr(self, '_member')
        return attrs


class MemberTaskStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=[Task.Status.ASSIGNED, Task.Status.IN_PROGRESS, Task.Status.COMPLETED]
    )
    progressNotes = serializers.CharField(required=False, allow_blank=True, max_length=1000)
