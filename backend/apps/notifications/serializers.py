from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    recipientId = serializers.IntegerField(source='recipient_id', read_only=True)
    actorName = serializers.CharField(source='actor_name', read_only=True)
    notificationType = serializers.CharField(source='notification_type', read_only=True)
    relatedEntityType = serializers.CharField(source='related_entity_type', read_only=True)
    relatedEntityId = serializers.IntegerField(source='related_entity_id', read_only=True)
    isRead = serializers.BooleanField(source='is_read', read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)

    class Meta:
        model = Notification
        fields = [
            'id',
            'recipientId',
            'actorName',
            'actor_name',
            'title',
            'message',
            'notificationType',
            'notification_type',
            'relatedEntityType',
            'relatedEntityId',
            'isRead',
            'is_read',
            'createdAt',
            'created_at',
        ]
