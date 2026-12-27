from django.urls import path
from .views import (
    ChangeApproveView,
    ChangeDetailView,
    ChangeListCreateView,
    ChangeRequestImprovementView,
    ChangeSubmitView,
)

urlpatterns = [
    path('', ChangeListCreateView.as_view(), name='change-list-create'),
    path('<int:pk>/', ChangeDetailView.as_view(), name='change-detail'),
    path('<int:pk>/submit/', ChangeSubmitView.as_view(), name='change-submit'),
    path('<int:pk>/approve/', ChangeApproveView.as_view(), name='change-approve'),
    path(
        '<int:pk>/request-improvement/',
        ChangeRequestImprovementView.as_view(),
        name='change-request-improvement',
    ),
]
