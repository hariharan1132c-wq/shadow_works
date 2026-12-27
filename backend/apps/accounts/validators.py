import re
from django.core.exceptions import ValidationError

PASSWORD_REGEX = re.compile(r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$')
PASSWORD_POLICY_MESSAGE = (
    'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.'
)
USERNAME_REGEX = re.compile(r'^[a-zA-Z0-9._-]+$')


class ShadowWorksPasswordValidator:
    """Enforce Shadow Works password complexity requirements."""

    def validate(self, password, user=None):
        if not PASSWORD_REGEX.match(password or ''):
            raise ValidationError(PASSWORD_POLICY_MESSAGE, code='password_complexity')

    def get_help_text(self):
        return PASSWORD_POLICY_MESSAGE


def validate_strong_password(password: str):
    if not PASSWORD_REGEX.match(password or ''):
        raise ValidationError(PASSWORD_POLICY_MESSAGE)


def validate_username_format(username: str):
    clean = (username or '').strip()
    if len(clean) < 3 or len(clean) > 40:
        raise ValidationError('Username must be between 3 and 40 characters.')
    if not USERNAME_REGEX.match(clean):
        raise ValidationError(
            'Username can only contain letters, numbers, dots, underscores, and hyphens.'
        )
    return clean
