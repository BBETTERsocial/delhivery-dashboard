from fastapi import APIRouter

from app.db.redis_client import check_redis
from app.db.session import check_database

router = APIRouter(tags=["health"])


@router.get("/api/healthz")
def healthz() -> dict[str, str]:
    database_status = check_database()
    redis_status = check_redis()
    overall = (
        "healthy"
        if database_status == "ok" and redis_status == "ok"
        else "degraded"
    )

    return {
        "status": overall,
        "database": database_status,
        "redis": redis_status,
    }
