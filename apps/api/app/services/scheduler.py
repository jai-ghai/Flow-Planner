from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from croniter import croniter


class ScheduleService:
    @staticmethod
    def validate_cron(cron_expression: str) -> bool:
        return croniter.is_valid(cron_expression)

    @staticmethod
    def next_run(cron_expression: str, timezone_name: str) -> datetime:
        tz = ZoneInfo(timezone_name)
        now = datetime.now(tz)
        iterator = croniter(cron_expression, now)
        next_local = iterator.get_next(datetime)
        return next_local.astimezone(timezone.utc)
