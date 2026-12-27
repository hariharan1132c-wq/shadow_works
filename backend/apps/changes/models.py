from django.conf import settings
from django.db import models


class PersonalChange(models.Model):
    class Status(models.TextChoices):
        IN_PROGRESS = 'In Progress', 'In Progress'
        SUBMITTED = 'Submitted for Verification', 'Submitted for Verification'
        APPROVED = 'Approved / Completed', 'Approved / Completed'
        NEEDS_IMPROVEMENT = 'Needs More Improvement', 'Needs More Improvement'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='personal_changes',
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    started_at = models.DateField()
    notes = models.TextField(blank=True, default='')
    completion_notes = models.TextField(blank=True, default='')
    status = models.CharField(
        max_length=35,
        choices=Status.choices,
        default=Status.IN_PROGRESS,
        db_index=True,
    )
    submitted_at = models.DateTimeField(null=True, blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'changes'
        ordering = ['-updated_at', '-id']

    def __str__(self):
        return f'{self.title} ({self.status})'


class ChangeVerificationHistory(models.Model):
    change = models.ForeignKey(
        PersonalChange,
        on_delete=models.CASCADE,
        related_name='verification_history',
    )
    admin = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verification_actions',
    )
    previous_status = models.CharField(max_length=35)
    new_status = models.CharField(max_length=35)
    feedback = models.TextField(blank=True, default='')
    action_date = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'change_verification_history'
        ordering = ['-action_date', '-id']

    def __str__(self):
        return f'Change {self.change_id}: {self.previous_status} -> {self.new_status}'
