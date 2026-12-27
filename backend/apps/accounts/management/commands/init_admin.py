from django.core.management.base import BaseCommand
from apps.accounts.services import ensure_initial_admin


class Command(BaseCommand):
    help = 'Creates the initial temporary Admin account once from environment variables.'

    def handle(self, *args, **options):
        created = ensure_initial_admin()
        if created:
            self.stdout.write(self.style.SUCCESS('Initial temporary Admin account created.'))
        else:
            self.stdout.write(self.style.WARNING('Initial Admin already provisioned; skipping.'))
