from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from .auth import hash_password
from .config import settings
from .database import Base, SessionLocal, engine, get_db
from .models import User
from .routes import auth, blocks, meetings, themes, users

STATIC_DIR = Path(__file__).parent / "static"


def create_default_admin() -> None:
    """Crée un administrateur au premier démarrage, pour pouvoir se connecter."""
    with SessionLocal() as db:
        email = settings.admin_email.strip().lower()
        if db.scalar(select(User).where(User.email == email)) is None:
            db.add(
                User(
                    email=email,
                    full_name="Administrator",
                    hashed_password=hash_password(settings.admin_password),
                    role="admin",
                )
            )
            db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)  # crée les tables si elles n'existent pas
    (Path(settings.storage_dir) / "videos").mkdir(parents=True, exist_ok=True)
    create_default_admin()
    yield


app = FastAPI(title="E-Réunion", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(meetings.router)
app.include_router(blocks.router)
app.include_router(themes.router)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/health/db")
def health_db(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"database": "ok"}


# Page de test (provisoire) : http://localhost:8000/test/
app.mount("/test", StaticFiles(directory=STATIC_DIR, html=True), name="test")
