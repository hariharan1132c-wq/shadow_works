from django.contrib import admin
from django.urls import include, path
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(_request):
    return Response({'status': 'ok', 'service': 'shadow-works-django-api'})


urlpatterns = [
    path('django-admin/', admin.site.urls),
    path('api/v1/health/', health_check, name='api-health'),
    path('api/v1/auth/', include('apps.accounts.urls')),
    path('api/v1/members/', include('apps.members.urls')),
    path('api/v1/tasks/', include('apps.tasks.urls')),
    path('api/v1/changes/', include('apps.changes.urls')),
    path('api/v1/notifications/', include('apps.notifications.urls')),
    path('api/v1/dashboard/', include('apps.dashboard.urls')),
]
