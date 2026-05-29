from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    APP_NAME: str = "MediConnect"
    DEBUG: bool = False
    VERSION: str = "1.0.0"

    DATABASE_URL: str = "postgresql://postgres:password@db:5432/healthcare_db"

    SECRET_KEY: str = "your-super-secret-key-change-in-production-must-be-at-least-32-chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    OPENAI_API_KEY: Optional[str] = None   # accepts Google Gemini key (AIzaSy...)
    GEMINI_API_KEY: Optional[str] = None   # explicit alias — falls back to OPENAI_API_KEY
    RAZORPAY_KEY_ID: Optional[str] = None
    RAZORPAY_KEY_SECRET: Optional[str] = None

    GOOGLE_CLIENT_ID: Optional[str] = None   # Google OAuth client ID

    # Email (Gmail SMTP)
    EMAIL_HOST: str = "smtp.gmail.com"
    EMAIL_PORT: int = 587
    EMAIL_USERNAME: Optional[str] = None   # your Gmail address
    EMAIL_PASSWORD: Optional[str] = None   # Gmail App Password
    EMAIL_FROM_NAME: str = "MediConnect"

    FRONTEND_URL: str = "http://localhost:3000"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
