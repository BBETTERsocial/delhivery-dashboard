from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.health import router as health_router
from app.api.shipments import router as shipments_router
from app.api.sync import router as sync_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title="Delhivery One Logistics API",
    description="Backend for the Delhivery One Logistics Command Center",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(shipments_router)
app.include_router(sync_router)
