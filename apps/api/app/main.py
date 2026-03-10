from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import OperationalError

from app.api.routes import files, goals, health, integrations, mcp, models, runs, schedules
from app.core.config import get_settings
from app.db.base import Base
from app.db.session import engine
from app.services.storage import StorageService

settings = get_settings()
app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    try:
        Base.metadata.create_all(bind=engine)
    except OperationalError as error:
        message = str(error).lower()
        if "password authentication failed" in message:
            raise RuntimeError(
                "Postgres authentication failed. Check DATABASE_URL credentials in apps/api/.env. "
                "For Docker dev, run: docker compose down -v && docker compose up -d"
            ) from error
        raise
    StorageService.ensure_storage_dir()


app.include_router(health.router, prefix="/api")
app.include_router(goals.router, prefix="/api")
app.include_router(runs.router, prefix="/api")
app.include_router(mcp.router, prefix="/api")
app.include_router(models.router, prefix="/api")
app.include_router(schedules.router, prefix="/api")
app.include_router(files.router, prefix="/api")
app.include_router(integrations.router, prefix="/api")
