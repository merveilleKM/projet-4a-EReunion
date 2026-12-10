from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Obligatoires (définis dans le .env)
    database_url: str
    secret_key: str

    # Optionnels (valeurs par défaut pour le développement)
    access_token_expire_minutes: int = 480
    storage_dir: str = "/storage"
    max_video_mb: int = 1024
    admin_email: str = "admin@ereunion.local"
    admin_password: str = "admin123"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"


settings = Settings()
