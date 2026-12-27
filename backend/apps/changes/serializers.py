from rest_framework import serializers
from .models import ChangeVerificationHistory, PersonalChange


class VerificationHistorySerializer(serializers.ModelSerializer):
    admin_name = serializers.SerializerMethodField()

    class Meta:
        model = ChangeVerificationHistory
        fields = [
            'id',
            'change_id',
            'admin_id',
            'admin_name',
            'previous_status',
            'new_status',
            'feedback',
            'action_date',
        ]

    def get_admin_name(self, obj):
        return obj.admin.full_name if obj.admin else None


class ChangeSerializer(serializers.ModelSerializer):
    member_name = serializers.CharField(source='user.full_name', read_only=True)
    member_username = serializers.CharField(source='user.username', read_only=True)
    member_email = serializers.CharField(source='user.email', read_only=True)
    verificationHistory = VerificationHistorySerializer(
        source='verification_history', many=True, read_only=True
    )

    class Meta:
        model = PersonalChange
        fields = [
            'id',
            'user_id',
            'member_name',
            'member_username',
            'member_email',
            'title',
            'description',
            'started_at',
            'notes',
            'completion_notes',
            'status',
            'submitted_at',
            'approved_at',
            'created_at',
            'updated_at',
            'verificationHistory',
        ]


class ChangeWriteSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True, default='', max_length=2500)
    startedAt = serializers.DateField()
    notes = serializers.CharField(required=False, allow_blank=True, default='', max_length=1500)


class BulkChangesWriteSerializer(serializers.Serializer):
    habits = ChangeWriteSerializer(many=True, min_length=1)


class SubmitChangeSerializer(serializers.Serializer):
    completionNotes = serializers.CharField(
        required=False, allow_blank=True, default='', max_length=1500
    )


class ApproveChangeSerializer(serializers.Serializer):
    feedback = serializers.CharField(required=False, allow_blank=True, default='', max_length=1500)


class RequestImprovementSerializer(serializers.Serializer):
    feedback = serializers.CharField(min_length=3, max_length=1500)
