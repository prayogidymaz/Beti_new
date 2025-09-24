from django.core.management.base import BaseCommand
from django.conf import settings
from pathlib import Path

TARGETS = [
    "backend/beti_project/settings.py",
    "backend/beti_project/urls.py",
    "backend/orders/urls.py",
    "backend/orders/views.py",
    "backend/orders/serializers.py",
    "backend/orders/models.py",
    "backend/products/models.py",
]

class Command(BaseCommand):
    help = "Dump isi file penting proyek Beti untuk audit"

    def add_arguments(self, parser):
        parser.add_argument(
            "--out",
            default="backend_snapshot.txt",
            help="Nama file output (default: backend_snapshot.txt)",
        )

    def handle(self, *args, **opts):
        out_path = Path(opts["out"])
        base = Path(settings.BASE_DIR).parent  # BASE_DIR = backend/

        lines = []
        lines.append("=" * 80)
        lines.append("Beti Backend Snapshot\n")
        lines.append(f"BASE_DIR: {settings.BASE_DIR}")
        lines.append(f"DEBUG: {getattr(settings, 'DEBUG', None)}")
        lines.append(f"ALLOWED_HOSTS: {getattr(settings, 'ALLOWED_HOSTS', None)}")
        lines.append(f"CORS_ALLOW_ALL_ORIGINS: {getattr(settings, 'CORS_ALLOW_ALL_ORIGINS', None)}")
        lines.append(f"CORS_ALLOW_HEADERS: {getattr(settings, 'CORS_ALLOW_HEADERS', None)}")
        lines.append("=" * 80 + "\n")

        for rel in TARGETS:
            path = base / rel
            lines.append(f"\n--- FILE: {rel} ---\n")
            try:
                text = path.read_text(encoding="utf-8")
            except Exception as e:
                text = f"<<Gagal baca file: {e}>>"
            lines.append(text)
            lines.append("\n" + "-" * 80 + "\n")

        out_path.write_text("\n".join(lines), encoding="utf-8")
        self.stdout.write(self.style.SUCCESS(f"Snapshot ditulis ke: {out_path}"))
