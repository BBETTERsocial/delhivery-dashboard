from redis import Redis
from redis.exceptions import RedisError

from app.core.config import get_settings

settings = get_settings()

redis_client = Redis.from_url(settings.redis_url, decode_responses=True)


def get_redis() -> Redis:
    return redis_client


def check_redis() -> str:
    try:
        if redis_client.ping():
            return "ok"
        return "error: ping failed"
    except RedisError as exc:
        return f"error: {exc}"
    except Exception as exc:  # noqa: BLE001 — health endpoint should never raise
        return f"error: {exc}"
