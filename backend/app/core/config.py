from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "AWS Route 53 Console Clone API"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False

    # Security & Auth
    SECRET_KEY: str = "dev-only-insecure-fallback-key-replace-in-env-64-chars-minimum"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REMEMBER_TOKEN_EXPIRE_DAYS: int = 7

    # Cookie config
    COOKIE_NAME: str = "route53_session"
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"
    COOKIE_DOMAIN: str = ""

    # Database
    DATABASE_URL: str = "sqlite:///./data/route53.db"

    # CORS
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Request limits
    MAX_REQUEST_SIZE_BYTES: int = 1048576  # 1 MB

    # Demo user seed defaults
    SEED_DEMO_EMAIL: str = "admin@route53console.local"
    SEED_DEMO_USERNAME: str = "aws-admin"
    SEED_DEMO_PASSWORD: str = "Route53!DemoUser2026"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
