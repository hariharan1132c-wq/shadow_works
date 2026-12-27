from django.urls import path
from .views import MemberDetailView, MemberListCreateView

urlpatterns = [
    path('', MemberListCreateView.as_view(), name='member-list-create'),
    path('<int:pk>/', MemberDetailView.as_view(), name='member-detail'),
]
