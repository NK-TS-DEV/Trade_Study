from celery import Celery
from celery.schedules import crontab

from app.core.config import settings

celery_app = Celery(
    "trade_and_study",
    broker=settings.REDIS_URL.get_secret_value(),
    backend=settings.REDIS_URL.get_secret_value(),
    include=["app.modules.coins.tasks"],
)

celery_app.conf.update(
    timezone="UTC",
    enable_utc=True,
    task_ignore_result=True,
    beat_schedule={
        "sync-top-coins": {
            "task": "app.modules.coins.tasks.sync_top_coins_task",
            "schedule": crontab(minute="*/5"),
            "kwargs": {"limit": 100, "convert": "USD"},
            "options": {"expires": 240},
        },
    },
)
