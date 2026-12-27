from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission


class PasswordUpdatedPermission(BasePermission):
    """Block API access until a user updates their temporary password."""

    def has_permission(self, request, view):
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        if user.must_change_password:
            raise PermissionDenied(
                detail={
                    'code': 'MUST_CHANGE_PASSWORD',
                    'message': 'You must update your temporary password before continuing.',
                }
            )
        return True


class IsAdminRole(BasePermission):
    message = 'Access denied: Administrator privileges required.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'ADMIN'
            and request.user.account_status == 'ACTIVE'
        )


class IsUserRole(BasePermission):
    message = 'Access denied: Member privileges required.'

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'USER'
            and request.user.account_status == 'ACTIVE'
        )
